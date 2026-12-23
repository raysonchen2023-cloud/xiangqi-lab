// W261 第 1 期：帳號綁定 Worker xq-account（API v1，格式見 issue #310 留言 7398957333、7399221317）
// 帳號紀錄 a/<uid>.json 只有 provider、建立時間、gen（每次建帳號換一個亂數，刪帳號後舊工作階段全部失效），Apple 另存 refresh token 供刪帳號時撤銷。
// 做的事：用 Apple／Google 的 id_token 換本服務的工作階段 token，存取一份雲端存檔（R2 bucket xq-saves），刪帳號時一併撤銷 Apple token。
// 不存任何個資：帳號只用 uid＝SHA-256(provider:sub＋UID_PEPPER)，不存 email、名字；存檔內容是前端「換手機打包」的字串，原樣存放。
// 部署（要開發者的 Cloudflare 帳號）：
//   wrangler secret put SESSION_SECRET   （32 bytes 以上亂數，簽工作階段 token）
//   wrangler secret put UID_PEPPER       （32 bytes 以上亂數，算 uid；換掉等於所有帳號重來，不要換）
//   wrangler secret put APPLE_P8         （Sign in with Apple Key 的 .p8 全文，只放這裡，不進倉庫）
//   wrangler secret put APPLE_KEY_ID
//   wrangler deploy
// 測試：node --test source/xiangqi-lab/tools/test-xq-account-1204.js
import { clubRoute, clubAdmin, clubForget, clubPurge, clubSweep } from "./club.js";   /* W520 棋社（預設關，CLUB_ON="1" 才有） */
const enc = new TextEncoder();
const MAX_BODY = 2 * 1024 * 1024;          /* PUT /v1/save 整個請求上限 2 MB，超過回 413 */
const MAX_SMALL = 16 * 1024;               /* 登入等小請求上限 */
const SESSION_MS = 30 * 24 * 3600 * 1000;  /* 工作階段 30 天 */
const SKEW_S = 60;                          /* id_token 時間容許誤差（秒） */
const PROVIDERS = {
  apple: { jwks: "https://appleid.apple.com/auth/keys", iss: ["https://appleid.apple.com"], auds: "APPLE_AUDS" },
  google: { jwks: "https://www.googleapis.com/oauth2/v3/certs", iss: ["https://accounts.google.com", "accounts.google.com"], auds: "GOOGLE_AUDS" },
};
const PLATFORMS = new Set(["ios", "android", "web"]);

/* ---------- 小工具 ---------- */
const hex = buf => Array.from(new Uint8Array(buf), x => x.toString(16).padStart(2, "0")).join("");
const sha256hex = async s => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
function b64uToBytes(s) {
  if (typeof s !== "string" || !/^[A-Za-z0-9_-]*$/.test(s)) throw new Error("b64u");
  s = s.replace(/-/g, "+").replace(/_/g, "/"); while (s.length % 4) s += "=";
  const bin = atob(s), u = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
  return u;
}
function bytesToB64u(u8) { let s = ""; for (const x of new Uint8Array(u8)) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); }
const b64uJson = s => JSON.parse(new TextDecoder().decode(b64uToBytes(s)));
const list = v => String(v || "").split(",").map(x => x.trim()).filter(Boolean);
const now = env => (env && typeof env.NOW === "function" ? env.NOW() : Date.now());   /* 測試用假時鐘 */

/* ---------- 回應與 CORS ---------- */
function cors(req, env) {
  const o = req.headers.get("Origin");
  if (!o || !list(env.ALLOW_ORIGINS).includes(o)) return {};
  return { "Access-Control-Allow-Origin": o, "Vary": "Origin" };
}
function json(req, env, status, obj, extra) {
  return new Response(JSON.stringify(obj), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(req, env), ...(extra || {}) } });
}
const err = (req, env, status, code, more) => json(req, env, status, { error: code, ...(more || {}) });

/* ---------- 頻率限制（每個執行個體各自算，盡力而為；正式擋量另靠 Cloudflare 規則） ---------- */
const RL = new Map();
function limited(key, max, env) {
  const t = now(env), w = RL.get(key);
  if (RL.size > 5000) for (const [k, v] of RL) if (t - v.t > 60000) RL.delete(k);
  if (!w || t - w.t > 60000) { RL.set(key, { t, n: 1 }); return false; }
  w.n++; return w.n > max;
}

/* ---------- 讀請求本文（有上限） ---------- */
async function readBody(req, max) {
  const cl = Number(req.headers.get("Content-Length") || 0);
  if (cl > max) return { tooLarge: true };
  const buf = await req.arrayBuffer();
  if (buf.byteLength > max) return { tooLarge: true };
  return { text: new TextDecoder().decode(buf) };
}
async function readJson(req, max) {
  const b = await readBody(req, max);
  if (b.tooLarge) return b;
  try { const v = JSON.parse(b.text); return v && typeof v === "object" && !Array.isArray(v) ? { v } : { bad: true }; } catch { return { bad: true }; }
}

/* ---------- id_token 驗證（RS256＋JWKS） ---------- */
const JWKS = new Map();   /* url → { at, keys } */
async function jwk(env, url, kid) {
  const f = env.FETCH || fetch;
  for (let round = 0; round < 2; round++) {
    let c = JWKS.get(url);
    if (!c || round === 1 || now(env) - c.at > 3600000) {
      const r = await f(url, { headers: { Accept: "application/json" } });
      if (!r.ok) throw new Error("jwks " + r.status);
      const j = await r.json();
      c = { at: now(env), keys: Array.isArray(j.keys) ? j.keys : [] };
      JWKS.set(url, c);
    }
    const k = c.keys.find(x => x && x.kid === kid && x.kty === "RSA");
    if (k) return k;
  }
  return null;
}
async function verifyIdToken(env, provider, token, rawNonce) {
  const P = PROVIDERS[provider];
  const auds = list(env[P.auds]);
  if (!auds.length) return null;   /* 還沒設這個平台的 aud，一律不收 */
  const parts = typeof token === "string" ? token.split(".") : [];
  if (parts.length !== 3) return null;
  let h, p;
  try { h = b64uJson(parts[0]); p = b64uJson(parts[1]); } catch { return null; }
  if (!h || h.alg !== "RS256" || typeof h.kid !== "string") return null;
  const k = await jwk(env, P.jwks, h.kid);
  if (!k) return null;
  const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: k.n, e: k.e, alg: "RS256", ext: true }, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
  let sig;
  try { sig = b64uToBytes(parts[2]); } catch { return null; }
  const ok = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, sig, enc.encode(parts[0] + "." + parts[1]));
  if (!ok) return null;
  const t = Math.floor(now(env) / 1000);
  if (!P.iss.includes(p.iss)) return null;
  const aud = Array.isArray(p.aud) ? p.aud : [p.aud];
  if (!aud.some(a => auds.includes(a))) return null;
  if (typeof p.exp !== "number" || p.exp + SKEW_S < t) return null;
  if (typeof p.iat === "number" && p.iat - SKEW_S > t) return null;
  if (typeof p.sub !== "string" || !p.sub) return null;
  /* nonce：前端給 Apple／Google 的是 SHA-256(原始 nonce) 的 hex，給這裡的是原始 nonce */
  if (typeof p.nonce !== "string" || p.nonce !== await sha256hex(rawNonce)) return null;
  return p;
}

/* ---------- 工作階段 token（無狀態：內容＋HMAC；帳號刪掉或重建後舊 token 失效） ---------- */
const hmacKey = env => crypto.subtle.importKey("raw", enc.encode(env.SESSION_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign", "verify"]);
async function issueSession(env, uid, provider, gen) {
  const t = now(env), body = bytesToB64u(enc.encode(JSON.stringify({ u: uid, p: provider, g: gen, i: t, e: t + SESSION_MS })));
  const sig = await crypto.subtle.sign("HMAC", await hmacKey(env), enc.encode(body));
  return { session: body + "." + bytesToB64u(sig), expiresAt: t + SESSION_MS };
}
async function auth(req, env) {
  const m = /^Bearer ([A-Za-z0-9_-]+)\.([A-Za-z0-9_-]+)$/.exec(req.headers.get("Authorization") || "");
  if (!m) return null;
  let sig, s;
  try { sig = b64uToBytes(m[2]); } catch { return null; }
  if (!await crypto.subtle.verify("HMAC", await hmacKey(env), sig, enc.encode(m[1]))) return null;
  try { s = b64uJson(m[1]); } catch { return null; }
  if (!s || typeof s.u !== "string" || !/^[0-9a-f]{64}$/.test(s.u) || typeof s.e !== "number" || s.e <= now(env)) return null;
  const acct = await getJson(env, "a/" + s.u + ".json");
  if (!acct || typeof acct.gen !== "string" || s.g !== acct.gen) return null;   /* 刪過帳號再登入會換新的 gen：舊 token 不能再用 */
  return { uid: s.u, acct, iat: s.i };
}

/* ---------- R2 ---------- */
async function getJson(env, key) { const o = await env.SAVES.get(key); return o ? await o.json() : null; }
const saveMeta = s => ({ version: s.version, updatedAt: s.updatedAt, summary: s.summary });

/* ---------- Apple：用授權碼換 refresh token、刪帳號時撤銷 ---------- */
function pemToDer(pem) { return b64uToBytes(String(pem).replace(/-----[^-]+-----/g, "").replace(/\s+/g, "").replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "")); }
async function appleClientSecret(env, clientId) {
  const key = await crypto.subtle.importKey("pkcs8", pemToDer(env.APPLE_P8), { name: "ECDSA", namedCurve: "P-256" }, false, ["sign"]);
  const t = Math.floor(now(env) / 1000);
  const head = bytesToB64u(enc.encode(JSON.stringify({ alg: "ES256", kid: env.APPLE_KEY_ID })));
  const body = bytesToB64u(enc.encode(JSON.stringify({ iss: env.APPLE_TEAM_ID, iat: t, exp: t + 300, aud: "https://appleid.apple.com", sub: clientId })));
  const sig = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, enc.encode(head + "." + body));   /* WebCrypto 回 r||s，正是 JWS 要的格式 */
  return head + "." + body + "." + bytesToB64u(sig);
}
const appleConfigured = env => !!(env.APPLE_P8 && env.APPLE_KEY_ID && env.APPLE_TEAM_ID);
async function appleForm(env, url, form) {
  const f = env.FETCH || fetch;
  return f(url, { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams(form).toString() });
}
async function appleExchange(env, code, clientId) {
  if (!appleConfigured(env) || typeof code !== "string" || !code || code.length > 2048) return null;
  try {
    const r = await appleForm(env, "https://appleid.apple.com/auth/token", { client_id: clientId, client_secret: await appleClientSecret(env, clientId), code, grant_type: "authorization_code" });
    if (!r.ok) return null;
    const j = await r.json();
    return typeof j.refresh_token === "string" && j.refresh_token ? j.refresh_token : null;
  } catch { return null; }
}
async function appleRevoke(env, acct) {
  if (!acct.appleRefresh || !acct.appleClientId || !appleConfigured(env)) return null;
  try {
    const r = await appleForm(env, "https://appleid.apple.com/auth/revoke", { client_id: acct.appleClientId, client_secret: await appleClientSecret(env, acct.appleClientId), token: acct.appleRefresh, token_type_hint: "refresh_token" });
    return r.ok;
  } catch { return false; }
}

/* ---------- 各路由 ---------- */
async function login(req, env) {
  const ip = req.headers.get("CF-Connecting-IP") || "?";
  if (limited("login:" + ip, 10, env)) return err(req, env, 429, "rate_limited");
  const b = await readJson(req, MAX_SMALL);
  if (b.tooLarge) return err(req, env, 413, "too_large");
  if (b.bad) return err(req, env, 400, "bad_request");
  const { provider, id_token, nonce, platform, code } = b.v;
  if (!PROVIDERS[provider] || !PLATFORMS.has(platform) || typeof nonce !== "string" || !/^[0-9a-f]{32,128}$/.test(nonce)) return err(req, env, 400, "bad_request");
  let claims;
  try { claims = await verifyIdToken(env, provider, id_token, nonce); } catch { return err(req, env, 502, "upstream"); }
  if (!claims) return err(req, env, 401, "bad_token");
  const uid = await sha256hex(provider + ":" + claims.sub + env.UID_PEPPER);
  const key = "a/" + uid + ".json";
  let acct = await getJson(env, key), dirty = false;
  if (!acct) { acct = { provider, since: now(env), gen: hex(crypto.getRandomValues(new Uint8Array(8))) }; dirty = true; }
  if (provider === "apple" && code) {
    const clientId = platform === "ios" ? env.APPLE_BUNDLE_ID : env.APPLE_SERVICES_ID;
    const rt = await appleExchange(env, code, clientId);
    if (rt) { acct.appleRefresh = rt; acct.appleClientId = clientId; dirty = true; }
  }
  if (dirty) await env.SAVES.put(key, JSON.stringify(acct), { httpMetadata: { contentType: "application/json" } });
  const s = await issueSession(env, uid, provider, acct.gen);
  const save = await getJson(env, "s/" + uid + ".json");
  return json(req, env, 200, { session: s.session, expiresAt: s.expiresAt, uid, hasSave: !!save, ...(save ? { save: saveMeta(save) } : {}) });
}

async function getSave(req, env, a) {
  if (limited("save:" + a.uid, 30, env)) return err(req, env, 429, "rate_limited");
  const s = await getJson(env, "s/" + a.uid + ".json");
  if (!s) return err(req, env, 404, "no_save");
  return json(req, env, 200, { ...saveMeta(s), data: s.data });
}

function okSummary(s) {
  if (!s || typeof s !== "object" || Array.isArray(s)) return false;
  const ks = Object.keys(s);
  return ks.length <= 10 && ks.every(k => k.length <= 32 && typeof s[k] === "number" && Number.isFinite(s[k]));
}
async function putSave(req, env, a) {
  if (limited("save:" + a.uid, 30, env)) return err(req, env, 429, "rate_limited");
  const b = await readJson(req, MAX_BODY);
  if (b.tooLarge) return err(req, env, 413, "too_large");
  if (b.bad) return err(req, env, 400, "bad_request");
  const { baseVersion, summary, data } = b.v;
  if (!Number.isInteger(baseVersion) || baseVersion < 0 || !okSummary(summary) || typeof data !== "string" || !data) return err(req, env, 400, "bad_request");
  const key = "s/" + a.uid + ".json";
  const cur = await env.SAVES.get(key);
  const curJ = cur ? await cur.json() : null;
  const curVer = curJ ? curJ.version : 0;
  if (baseVersion !== curVer) return err(req, env, 409, "conflict", curJ ? saveMeta(curJ) : { version: 0 });
  const next = { version: curVer + 1, updatedAt: now(env), summary, data };
  /* 兩支手機同時上傳：只有基準沒變的那一支寫得進去，另一支照 409 處理。
     If-Match 要用加引號的 httpEtag：真的 R2 收到沒引號的 etag 會丟「Invalid ETag in if-match header」，第二次以後的同步都變 500（12/10 W369） */
  const cond = new Headers(cur ? { "If-Match": cur.httpEtag } : { "If-None-Match": "*" });
  const put = await env.SAVES.put(key, JSON.stringify(next), { onlyIf: cond, httpMetadata: { contentType: "application/json" } });
  if (!put) { const again = await getJson(env, key); return err(req, env, 409, "conflict", again ? saveMeta(again) : { version: 0 }); }
  return json(req, env, 200, { version: next.version, updatedAt: next.updatedAt });
}

async function deleteAccount(req, env, a) {
  if (limited("del:" + a.uid, 5, env)) return err(req, env, 429, "rate_limited");
  const club = env.CLUB_DB ? await clubForget(env, a, now(env)) : null;   /* W520：先留待辦，下面清棋社資料失敗時由每小時的 scheduled 補做；沒綁 D1 就完全照舊 */
  const revoked = await appleRevoke(env, a.acct);   /* 不是 Apple 帳號或沒換到 refresh token 時是 null */
  await env.SAVES.delete(["s/" + a.uid + ".json", "a/" + a.uid + ".json"]);
  if (club) await clubPurge(env, club, now(env));   /* 不丟錯、最多等 4 秒，回應內容不變 */
  return json(req, env, 200, { deleted: true, revoked });
}

/* 網頁登入回呼：Apple（Android、網頁版）、Google（iPhone 的系統登入視窗、Android、網頁版）都用 form_post 打回這裡。
   state 寫成「鍵.亂數」，鍵要在 AUTH_RETURNS 清單裡；只轉回 https 網址或 App 的 xqqianqiu://auth（iPhone 系統登入視窗接這個）。
   資料放在 # 後面，不會進任何伺服器紀錄；這裡不驗 id_token（前端拿去 /v1/login 才驗）。 */
function okReturn(to) { return typeof to === "string" && (/^https:\/\/[^\s#]+$/.test(to) || /^xqqianqiu:\/\/auth(\/[^\s#]*)?$/.test(to)); }
async function formCallback(req, env, provider) {
  const b = await readBody(req, MAX_SMALL);
  if (b.tooLarge) return err(req, env, 413, "too_large");
  const f = new URLSearchParams(b.text || "");
  const state = f.get("state") || "", idt = f.get("id_token") || "", code = f.get("code") || "";
  let returns = {};
  try { returns = JSON.parse(env.AUTH_RETURNS || "{}"); } catch { returns = {}; }
  const m = /^([a-z0-9_-]{1,32})\.([A-Za-z0-9_-]{8,128})$/.exec(state);
  const to = m && Object.prototype.hasOwnProperty.call(returns, m[1]) ? returns[m[1]] : null;
  if (!okReturn(to)) return err(req, env, 400, "bad_state");
  if (!idt || idt.length > 8192 || code.length > 2048) return err(req, env, 400, "bad_request");
  const frag = new URLSearchParams({ provider, id_token: idt, ...(code ? { code } : {}), state }).toString();
  return new Response(null, { status: 303, headers: { Location: to + "#" + frag, "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

const configured = env => !(!env.SAVES || !env.SESSION_SECRET || String(env.SESSION_SECRET).length < 32 || !env.UID_PEPPER || String(env.UID_PEPPER).length < 32);
const KIT = { json, err, auth, readJson, limited, now };
export async function handle(req, env) {
  const u = new URL(req.url), path = u.pathname, method = req.method;
  if (method === "OPTIONS") {
    const c = cors(req, env);
    if (!c["Access-Control-Allow-Origin"]) return new Response(null, { status: 403 });
    return new Response(null, { status: 204, headers: { ...c, "Access-Control-Allow-Methods": "GET, PUT, POST, DELETE", "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Max-Age": "600" } });
  }
  if (path === "/" && method === "GET") return json(req, env, 200, { ok: true, api: "v1" });
  if (env.CLUB_ADMIN_KEY && path.startsWith("/v1/club/admin/")) { const r = await clubAdmin(req, env, path, KIT); if (r) return r; }   /* 檢舉管理：棋社關著也能用；沒設密鑰就跟沒有一樣 */
  if (env.CLUB_ON === "1" && path.startsWith("/v1/club/")) return configured(env) ? clubRoute(req, env, path, KIT) : err(req, env, 503, "not_configured");
  const routes = { "/v1/login": ["POST"], "/v1/save": ["GET", "PUT"], "/v1/account": ["DELETE"], "/v1/apple/callback": ["POST"], "/v1/google/callback": ["POST"] };
  if (!routes[path]) return err(req, env, 404, "not_found");
  if (!routes[path].includes(method)) return err(req, env, 405, "method_not_allowed");
  if (!configured(env)) return err(req, env, 503, "not_configured");
  if (path === "/v1/login") return login(req, env);
  if (path === "/v1/apple/callback") return formCallback(req, env, "apple");
  if (path === "/v1/google/callback") return formCallback(req, env, "google");
  const a = await auth(req, env);
  if (!a) return err(req, env, 401, "unauthorized");
  if (path === "/v1/save") return method === "GET" ? getSave(req, env, a) : putSave(req, env, a);
  return deleteAccount(req, env, a);
}

export default {
  async fetch(req, env) {
    try { return await handle(req, env); }
    catch { return new Response(JSON.stringify({ error: "server" }), { status: 500, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...cors(req, env) } }); }
  },
  async scheduled(ev, env) { await clubSweep(env, now(env)); },   /* W520：沒綁 D1 就什麼都不做 */
};

/* 只給測試用：清快取與頻率計數 */
export const __test = { reset() { JWKS.clear(); RL.clear(); }, appleClientSecret, sha256hex };
