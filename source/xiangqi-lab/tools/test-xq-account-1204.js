// 12/04 W261 第 1 期：帳號綁定 Worker xq-account（tools/xq-account/worker.js，API v1 見 issue #310）。
// 不連網、不用 wrangler：用 node 內建 WebCrypto 自己產 RSA 金鑰簽 id_token、假的 JWKS／Apple 端點、記憶體版 R2（照 R2 的 onlyIf 條件寫入），直接呼叫 Worker 的 fetch。
// 用法：node --test xiangqi-lab/tools/test-xq-account-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { pathToFileURL } = require("url");
const DIR = path.join(__dirname, "xq-account");
const SRC = fs.readFileSync(path.join(DIR, "worker.js"), "utf8");
let W;
const load = async () => W || (W = await import(pathToFileURL(path.join(DIR, "worker.js")).href));

const b64u = b => Buffer.from(b).toString("base64url");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
const T0 = Date.UTC(2026, 11, 4, 3, 0, 0);

/* 記憶體版 R2：get 回 { json(), etag, httpEtag }；put 支援 onlyIf 的 If-Match／If-None-Match:*，條件不符回 null；delete 收字串或陣列。
   跟真的 R2 一樣：If-Match 只收加引號的 etag（httpEtag），沒引號的直接丟錯（12/10 W369：舊假 R2 收沒引號的，正式站第二次同步起都 500 卻測不出來） */
function memR2() {
  const m = new Map(); let n = 0;
  return {
    m,
    async get(k) { const v = m.get(k); return v ? { etag: v.etag, httpEtag: '"' + v.etag + '"', async json() { return JSON.parse(v.body); } } : null; },
    async put(k, body, opt) {
      const c = opt && opt.onlyIf, cur = m.get(k);
      if (c) { const im = c.get("If-Match"), inm = c.get("If-None-Match");
        if (im && !/^"[^"]*"$/.test(im)) throw new TypeError("Invalid ETag in if-match header");
        if (im && (!cur || '"' + cur.etag + '"' !== im)) return null;
        if (inm === "*" && cur) return null; }
      m.set(k, { body: String(body), etag: "e" + (++n) }); return { key: k };
    },
    async delete(ks) { for (const k of [].concat(ks)) m.delete(k); },
  };
}

let RSA, KID = "k1", EC;
async function keys() {
  if (!RSA) RSA = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  if (!EC) EC = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" });
}
function idToken(claims, opt = {}) {
  const h = b64u(JSON.stringify({ alg: opt.alg || "RS256", kid: opt.kid || KID }));
  const p = b64u(JSON.stringify(claims));
  const sig = crypto.sign("sha256", Buffer.from(h + "." + p), opt.key || RSA.privateKey);
  return h + "." + p + "." + b64u(sig);
}
function mkEnv(over = {}) {
  let t = T0;
  const calls = [];
  const jwk = RSA.publicKey.export({ format: "jwk" });
  const env = {
    SAVES: memR2(), SESSION_SECRET: "s".repeat(40), UID_PEPPER: "p".repeat(40),
    APPLE_AUDS: "com.raysonchen.xiangqiqianqiu,com.raysonchen.xiangqiqianqiu.signin", APPLE_BUNDLE_ID: "com.raysonchen.xiangqiqianqiu", APPLE_SERVICES_ID: "com.raysonchen.xiangqiqianqiu.signin",
    APPLE_TEAM_ID: "TEAM123456", APPLE_KEY_ID: "KEY1234567", APPLE_P8: EC.privateKey.export({ type: "pkcs8", format: "pem" }),
    GOOGLE_AUDS: "gweb.apps.googleusercontent.com",
    ALLOW_ORIGINS: "https://raysonchen2023-cloud.github.io,capacitor://localhost",
    AUTH_RETURNS: JSON.stringify({ web: "https://raysonchen2023-cloud.github.io/xiangqi-lab/", ios: "xqqianqiu://auth" }),
    NOW: () => t, tick(ms) { t += ms; }, calls,
    FETCH: async (url, init) => {
      calls.push({ url, init });
      if (/auth\/keys|oauth2\/v3\/certs/.test(url)) return new Response(JSON.stringify({ keys: [{ ...jwk, kid: KID, alg: "RS256", use: "sig" }] }), { status: 200 });
      if (/appleid\.apple\.com\/auth\/token/.test(url)) return new Response(JSON.stringify({ refresh_token: "rt-" + new URLSearchParams(init.body).get("code") }), { status: 200 });
      if (/appleid\.apple\.com\/auth\/revoke/.test(url)) return new Response("", { status: 200 });
      return new Response("", { status: 404 });
    },
    ...over,
  };
  return env;
}
const NONCE = "0123456789abcdef0123456789abcdef";
const claims = (o = {}) => ({ iss: "https://appleid.apple.com", aud: "com.raysonchen.xiangqiqianqiu", sub: "001234.abcdef", iat: T0 / 1000, exp: T0 / 1000 + 600, nonce: sha(NONCE), email: "FAKE-RELAY-ADDRESS", ...o });
async function call(env, method, p, body, hdr = {}) {
  const w = await load();
  const init = { method, headers: { "CF-Connecting-IP": "1.2.3.4", ...hdr } };
  if (body !== undefined) { init.body = typeof body === "string" ? body : JSON.stringify(body); if (typeof body !== "string") init.headers["Content-Type"] = "application/json"; }
  const r = await w.default.fetch(new Request("https://xq-account.example.workers.dev" + p, init), env);
  const txt = await r.text();
  let j = null; try { j = JSON.parse(txt); } catch {}
  return { status: r.status, j, h: r.headers };
}
const login = (env, o = {}, extra = {}) => call(env, "POST", "/v1/login", { provider: "apple", id_token: idToken(claims(o)), nonce: NONCE, platform: "ios", ...extra });
const bearer = s => ({ Authorization: "Bearer " + s });

test.beforeEach(async () => { await keys(); (await load()).__test.reset(); });

test("首頁健康檢查；沒設 SESSION_SECRET／UID_PEPPER／R2 時回 503 not_configured，不會用空金鑰簽 token", async () => {
  await keys();
  assert.deepEqual((await call(mkEnv(), "GET", "/")).j, { ok: true, api: "v1" });
  for (const over of [{ SESSION_SECRET: "" }, { SESSION_SECRET: "short" }, { UID_PEPPER: undefined }, { SAVES: undefined }]) {
    const r = await login(mkEnv(over));
    assert.equal(r.status, 503, JSON.stringify(Object.keys(over)));
    assert.equal(r.j.error, "not_configured");
  }
  assert.equal((await call(mkEnv(), "GET", "/v1/nope")).status, 404);
  assert.equal((await call(mkEnv(), "GET", "/v1/login")).status, 405);
});

test("Apple 登入成功：uid＝SHA-256(apple:sub＋pepper)、30 天工作階段、沒存檔時 hasSave false；R2 不存 sub、email", async () => {
  const env = mkEnv();
  const r = await login(env);
  assert.equal(r.status, 200, JSON.stringify(r.j));
  assert.equal(r.j.uid, sha("apple:001234.abcdef" + "p".repeat(40)));
  assert.equal(r.j.expiresAt, T0 + 30 * 24 * 3600 * 1000);
  assert.equal(r.j.hasSave, false);
  assert.ok(!("save" in r.j));
  assert.match(r.j.session, /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);
  const stored = [...env.SAVES.m.values()].map(v => v.body).join("\n");
  assert.ok(!stored.includes("001234.abcdef") && !stored.includes("FAKE-RELAY-ADDRESS"), "R2 不能存 sub 或 email：" + stored);
  /* 同一個人再登入：同一個 uid、帳號紀錄不重建（gen 不變，舊工作階段照樣能用） */
  const r2 = await login(env);
  assert.equal(r2.j.uid, r.j.uid);
  assert.equal((await call(env, "GET", "/v1/save", undefined, bearer(r.j.session))).status, 404);
});

test("id_token 任一項不對都回 401 bad_token：nonce、aud、iss、過期、未來簽發、簽章、alg、kid、少 sub；Google 沒設 aud 也一律不收", async () => {
  const env = mkEnv();
  const other = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 });
  const bad = [
    ["nonce 是原文不是雜湊", idToken(claims({ nonce: NONCE }))],
    ["nonce 對不上", idToken(claims({ nonce: sha("ffff") }))],
    ["aud 是別的 App", idToken(claims({ aud: "com.evil.app" }))],
    ["iss 不對", idToken(claims({ iss: "https://evil.example" }))],
    ["過期超過 60 秒", idToken(claims({ exp: T0 / 1000 - 61 }))],
    ["簽發時間在未來", idToken(claims({ iat: T0 / 1000 + 3600 }))],
    ["別把鑰匙簽的", idToken(claims(), { key: other.privateKey })],
    ["alg 不是 RS256", idToken(claims(), { alg: "HS256" })],
    ["不認得的 kid", idToken(claims(), { kid: "zzz" })],
    ["少 sub", idToken(claims({ sub: "" }))],
    ["竄改內容（簽章對不上）", (() => { const [h, , s] = idToken(claims()).split("."); return h + "." + b64u(JSON.stringify(claims({ sub: "someone-else" }))) + "." + s; })()],
    ["不是 JWT", "abc"],
  ];
  const w = await load();
  for (const [why, tok] of bad) {
    w.__test.reset();   /* 每種壞 token 各算一次頻率，不讓第 11 次被 429 擋掉 */
    const r = await call(env, "POST", "/v1/login", { provider: "apple", id_token: tok, nonce: NONCE, platform: "ios" });
    assert.equal(r.status, 401, why + "：" + JSON.stringify(r.j));
    assert.equal(r.j.error, "bad_token", why);
  }
  w.__test.reset();
  /* 過期 59 秒還在容許誤差內 */
  assert.equal((await login(env, { exp: T0 / 1000 - 59 })).status, 200);
  /* Google：aud 對、iss 兩種寫法都收；GOOGLE_AUDS 空的時候一律 401 */
  const g = o => call(env, "POST", "/v1/login", { provider: "google", id_token: idToken(claims({ iss: "accounts.google.com", aud: "gweb.apps.googleusercontent.com", sub: "g1", ...o })), nonce: NONCE, platform: "web" });
  assert.equal((await g()).status, 200);
  assert.equal((await g({ iss: "https://accounts.google.com" })).status, 200);
  const env2 = mkEnv({ GOOGLE_AUDS: "" });
  const r = await call(env2, "POST", "/v1/login", { provider: "google", id_token: idToken(claims({ iss: "accounts.google.com", aud: "gweb.apps.googleusercontent.com" })), nonce: NONCE, platform: "web" });
  assert.equal(r.status, 401);
  /* 格式錯回 400：provider、platform、nonce 不是 hex 或太短 */
  for (const body of [{ provider: "fb", id_token: "a", nonce: NONCE, platform: "ios" }, { provider: "apple", id_token: "a", nonce: NONCE, platform: "pc" }, { provider: "apple", id_token: "a", nonce: "xyz", platform: "ios" }, { provider: "apple", id_token: "a", nonce: "abcd", platform: "ios" }])
    assert.equal((await call(env, "POST", "/v1/login", body)).status, 400, JSON.stringify(body));
  assert.equal((await call(env, "POST", "/v1/login", "not json")).status, 400);
});

test("存檔：沒有 404 → 第一次 baseVersion 0 → 版本遞增；基準舊了回 409 附雲端版本與摘要；再登入時帶存檔摘要、不帶內容", async () => {
  const env = mkEnv();
  const s = (await login(env)).j.session;
  const H = bearer(s);
  assert.deepEqual((await call(env, "GET", "/v1/save", undefined, H)).j, { error: "no_save" });
  env.tick(1000);
  let r = await call(env, "PUT", "/v1/save", { baseVersion: 0, summary: { story: 12, level: 7 }, data: "PACK1" }, H);
  assert.deepEqual(r.j, { version: 1, updatedAt: T0 + 1000 });
  r = await call(env, "PUT", "/v1/save", { baseVersion: 0, summary: { story: 1, level: 1 }, data: "OLD" }, H);
  assert.equal(r.status, 409);
  assert.deepEqual(r.j, { error: "conflict", version: 1, updatedAt: T0 + 1000, summary: { story: 12, level: 7 } });
  env.tick(1000);
  r = await call(env, "PUT", "/v1/save", { baseVersion: 1, summary: { story: 13, level: 7 }, data: "PACK2" }, H);
  assert.deepEqual(r.j, { version: 2, updatedAt: T0 + 2000 });
  r = await call(env, "GET", "/v1/save", undefined, H);
  assert.deepEqual(r.j, { version: 2, updatedAt: T0 + 2000, summary: { story: 13, level: 7 }, data: "PACK2" });
  const l = await login(env);
  assert.equal(l.j.hasSave, true);
  assert.deepEqual(l.j.save, { version: 2, updatedAt: T0 + 2000, summary: { story: 13, level: 7 } });
  /* 格式錯：baseVersion 不是整數、summary 不是數字、data 空的 */
  for (const body of [{ baseVersion: "2", summary: {}, data: "x" }, { baseVersion: 2, summary: { story: "12" }, data: "x" }, { baseVersion: 2, summary: {}, data: "" }, { baseVersion: -1, summary: {}, data: "x" }])
    assert.equal((await call(env, "PUT", "/v1/save", body, H)).status, 400, JSON.stringify(body));
});

test("兩支手機同時上傳：讀到同一版後，R2 條件寫入只讓先到的成功，後到的回 409（不會蓋掉）", async () => {
  const env = mkEnv();
  const H = bearer((await login(env)).j.session);
  await call(env, "PUT", "/v1/save", { baseVersion: 0, summary: { story: 1 }, data: "A" }, H);
  /* 模擬：Worker 讀完雲端版本之後、寫入之前，另一支手機先寫進去了 */
  const realGet = env.SAVES.get.bind(env.SAVES);
  let once = true;
  env.SAVES.get = async k => { const o = await realGet(k); if (once && k.startsWith("s/")) { once = false; await env.SAVES.put(k, JSON.stringify({ version: 2, updatedAt: 9, summary: { story: 9 }, data: "OTHER" })); } return o; };
  const r = await call(env, "PUT", "/v1/save", { baseVersion: 1, summary: { story: 2 }, data: "MINE" }, H);
  assert.equal(r.status, 409, JSON.stringify(r.j));
  assert.equal(r.j.version, 2);
  env.SAVES.get = realGet;
  assert.equal((await call(env, "GET", "/v1/save", undefined, H)).j.data, "OTHER");
});

test("超過 2 MB 回 413 too_large（看 Content-Length，也看實際長度）", async () => {
  const env = mkEnv();
  const H = bearer((await login(env)).j.session);
  const big = "x".repeat(2 * 1024 * 1024);
  const r = await call(env, "PUT", "/v1/save", { baseVersion: 0, summary: {}, data: big }, H);
  assert.equal(r.status, 413);
  assert.equal(r.j.error, "too_large");
  assert.equal((await call(env, "PUT", "/v1/save", { baseVersion: 0, summary: {}, data: "x".repeat(1024 * 1024) }, H)).status, 200);
});

test("工作階段：沒帶、亂帶、改過內容、別的密鑰簽的、過 30 天都回 401", async () => {
  const env = mkEnv();
  const s = (await login(env)).j.session;
  const [body, sig] = s.split(".");
  const forged = b64u(JSON.stringify({ ...JSON.parse(Buffer.from(body, "base64url")), u: "f".repeat(64) }));
  const otherSig = b64u(crypto.createHmac("sha256", "o".repeat(40)).update(body).digest());
  for (const [why, h] of [["沒帶", {}], ["亂帶", bearer("abc")], ["改 uid", bearer(forged + "." + sig)], ["別的密鑰", bearer(body + "." + otherSig)], ["不是 Bearer", { Authorization: "Basic " + s }]])
    assert.equal((await call(env, "GET", "/v1/save", undefined, h)).status, 401, why);
  env.tick(30 * 24 * 3600 * 1000 - 1);
  assert.equal((await call(env, "GET", "/v1/save", undefined, bearer(s))).status, 404, "30 天內還能用");
  env.tick(2);
  assert.equal((await call(env, "GET", "/v1/save", undefined, bearer(s))).status, 401, "過 30 天");
});

test("刪帳號：Apple 用授權碼換到的 refresh token 會被撤銷，存檔與帳號紀錄都刪掉；舊工作階段（含同一毫秒重新登入）失效", async () => {
  const env = mkEnv();
  const l = await login(env, {}, { code: "AUTHCODE" });
  const H = bearer(l.j.session);
  const tokenCall = env.calls.find(c => /auth\/token/.test(c.url));
  assert.ok(tokenCall, "登入帶 code 時要去 Apple 換 refresh token");
  const tf = new URLSearchParams(tokenCall.init.body);
  assert.equal(tf.get("client_id"), "com.raysonchen.xiangqiqianqiu", "iPhone 原生用 bundle id");
  assert.equal(tf.get("grant_type"), "authorization_code");
  await call(env, "PUT", "/v1/save", { baseVersion: 0, summary: { story: 1 }, data: "A" }, H);
  const r = await call(env, "DELETE", "/v1/account", undefined, H);
  assert.deepEqual(r.j, { deleted: true, revoked: true });
  const rv = env.calls.find(c => /auth\/revoke/.test(c.url));
  const rf = new URLSearchParams(rv.init.body);
  assert.equal(rf.get("token"), "rt-AUTHCODE");
  assert.equal(rf.get("token_type_hint"), "refresh_token");
  assert.equal(env.SAVES.m.size, 0, "R2 要清空：" + [...env.SAVES.m.keys()]);
  assert.equal((await call(env, "GET", "/v1/save", undefined, H)).status, 401);
  /* 同一毫秒重新登入：新帳號、沒存檔；舊 token 照樣不能用 */
  const l2 = await login(env);
  assert.equal(l2.j.hasSave, false);
  assert.equal((await call(env, "GET", "/v1/save", undefined, H)).status, 401, "舊工作階段不能接到新帳號");
  assert.equal((await call(env, "GET", "/v1/save", undefined, bearer(l2.j.session))).status, 404);
  /* Android／網頁走 Services ID；Google 帳號刪除時 revoked 是 null（沒有要撤銷的） */
  await login(env, { sub: "web-user", aud: "com.raysonchen.xiangqiqianqiu.signin" }, { code: "C2", platform: "web" });
  assert.equal(new URLSearchParams(env.calls.filter(c => /auth\/token/.test(c.url)).pop().init.body).get("client_id"), "com.raysonchen.xiangqiqianqiu.signin");
  const g = await call(env, "POST", "/v1/login", { provider: "google", id_token: idToken(claims({ iss: "accounts.google.com", aud: "gweb.apps.googleusercontent.com", sub: "g1" })), nonce: NONCE, platform: "web" });
  assert.deepEqual((await call(env, "DELETE", "/v1/account", undefined, bearer(g.j.session))).j, { deleted: true, revoked: null });
});

test("Apple client_secret 是 ES256 JWT：kid、iss＝Team ID、sub＝client id、aud＝appleid、5 分鐘效期，用 .p8 的公鑰驗得過", async () => {
  const env = mkEnv();
  const w = await load();
  const jwt = await w.__test.appleClientSecret(env, "com.raysonchen.xiangqiqianqiu");
  const [h, p, s] = jwt.split(".");
  assert.deepEqual(JSON.parse(Buffer.from(h, "base64url")), { alg: "ES256", kid: "KEY1234567" });
  const pl = JSON.parse(Buffer.from(p, "base64url"));
  assert.deepEqual(pl, { iss: "TEAM123456", iat: T0 / 1000, exp: T0 / 1000 + 300, aud: "https://appleid.apple.com", sub: "com.raysonchen.xiangqiqianqiu" });
  assert.equal(Buffer.from(s, "base64url").length, 64, "JWS 的 ES256 簽章是 r||s 共 64 bytes");
  assert.ok(crypto.verify("sha256", Buffer.from(h + "." + p), { key: EC.publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url")));
});

test("CORS 只回允許的來源；預檢不允許的來源回 403", async () => {
  const env = mkEnv();
  let r = await call(env, "GET", "/", undefined, { Origin: "capacitor://localhost" });
  assert.equal(r.h.get("access-control-allow-origin"), "capacitor://localhost");
  r = await call(env, "GET", "/", undefined, { Origin: "https://evil.example" });
  assert.equal(r.h.get("access-control-allow-origin"), null);
  r = await call(env, "OPTIONS", "/v1/save", undefined, { Origin: "https://raysonchen2023-cloud.github.io" });
  assert.equal(r.status, 204);
  assert.match(r.h.get("access-control-allow-headers"), /Authorization/);
  assert.equal((await call(env, "OPTIONS", "/v1/save", undefined, { Origin: "https://evil.example" })).status, 403);
});

test("網頁登入回呼（Apple、Google）：state 的鍵在清單裡才轉回 https 或 xqqianqiu://auth，資料放 # 後面；不在清單、亂寫 state、別的網址回 400", async () => {
  const env = mkEnv();
  const form = o => new URLSearchParams({ id_token: "IDT", code: "CODE", ...o }).toString();
  let r = await call(env, "POST", "/v1/apple/callback", form({ state: "web.abcdefgh12" }), { "Content-Type": "application/x-www-form-urlencoded" });
  assert.equal(r.status, 303);
  const loc = r.h.get("location");
  assert.ok(loc.startsWith("https://raysonchen2023-cloud.github.io/xiangqi-lab/#"), loc);
  const f = new URLSearchParams(loc.split("#")[1]);
  assert.equal(f.get("id_token"), "IDT"); assert.equal(f.get("code"), "CODE"); assert.equal(f.get("state"), "web.abcdefgh12");
  for (const st of ["evil.abcdefgh12", "web", "web.short", "__proto__.abcdefgh12", ""])
    assert.equal((await call(env, "POST", "/v1/apple/callback", form({ state: st }))).status, 400, st);
  for (const bad of ["http://insecure.example/", "xqqianqiu://evil", "xqqianqiu://auth#x", "javascript:alert(1)", "https://a.example/ x"]) {
    const e = mkEnv({ AUTH_RETURNS: JSON.stringify({ web: bad }) });
    assert.equal((await call(e, "POST", "/v1/apple/callback", form({ state: "web.abcdefgh12" }))).status, 400, "只轉回 https 或 xqqianqiu://auth：" + bad);
  }
  /* iPhone 的 Google 登入：系統登入視窗 → Google form_post 打回 /v1/google/callback → 轉成 xqqianqiu://auth#...（沒有 code 就不帶 code） */
  r = await call(env, "POST", "/v1/google/callback", new URLSearchParams({ id_token: "GIDT", state: "ios.abcdefgh12" }).toString(), { "Content-Type": "application/x-www-form-urlencoded" });
  assert.equal(r.status, 303);
  const g = r.h.get("location");
  assert.ok(g.startsWith("xqqianqiu://auth#"), g);
  const gf = new URLSearchParams(g.split("#")[1]);
  assert.equal(gf.get("provider"), "google"); assert.equal(gf.get("id_token"), "GIDT"); assert.equal(gf.get("code"), null);
  assert.equal((await call(env, "GET", "/v1/google/callback")).status, 405);
});

test("頻率限制：同一個 IP 一分鐘第 11 次登入回 429，過一分鐘恢復", async () => {
  const env = mkEnv();
  for (let i = 0; i < 10; i++) assert.equal((await login(env)).status, 200, "第 " + (i + 1) + " 次");
  assert.equal((await login(env)).status, 429);
  env.tick(60001);
  assert.equal((await login(env)).status, 200);
});

test("〔原始碼〕倉庫裡沒有金鑰：worker.js、wrangler.toml 不含私鑰、SESSION_SECRET／UID_PEPPER／APPLE_P8 的值", () => {
  const toml = fs.readFileSync(path.join(DIR, "wrangler.toml"), "utf8");
  for (const [name, s] of [["worker.js", SRC], ["wrangler.toml", toml]]) {
    assert.ok(!/-----BEGIN [A-Z ]*PRIVATE KEY-----/.test(s), name + " 有私鑰");
    assert.ok(!/^\s*(SESSION_SECRET|UID_PEPPER|APPLE_P8|APPLE_KEY_ID)\s*=/m.test(s), name + " 把 secret 寫成明文設定");
    assert.ok(!/\r/.test(s), name + " 有 CR");
  }
  assert.match(toml, /bucket_name = "xq-saves"/);
});
