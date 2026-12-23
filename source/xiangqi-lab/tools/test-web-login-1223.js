// 12/23 開發者 iPhone（Chrome）截圖：網頁版按登入一律顯示「登入取消了」。用 vm 跑 07m6-acct.js 真程式，假的 AppleID／sessionStorage／location。
//   a Apple：登入鈕畫出來就先載元件、備好 nonce；按下的同一個手勢（同步）就開視窗；nonce 每次一組，交給 Worker 的是原文。
//   b 失敗分開講：玩家取消、視窗被擋、視窗關掉、元件載不到、沒網路、內建瀏覽器、不是正式網址。
//   c Google 與「改在這一頁登入」：整頁轉到官方登入頁，回呼用帳號伺服器現成的 /v1/<provider>/callback；回來時 state 要對、只用一次。
//   d 00-util.js 一開機就把網址裡的憑證收走；e 兒童模式、沒網路、預覽站、原生版不載元件；f 提示不蓋按鈕。
// 用法：node source/run-tests.js test-web-login-1223.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("07m6-acct.js"), UTIL = rd("00-util.js"), HOME = "https://raysonchen2023-cloud.github.io/xiangqi-lab/";
const sha = s => crypto.createHash("sha256").update(s).digest("hex"), tick = async (n = 12) => { for (let i = 0; i < n; i++) { await new Promise(r => setImmediate(r)); while (HASH.n) await new Promise(r => setImmediate(r)) } };
/* 雜湊在別的執行緒算，機器忙時會比固定輪數晚回來（12/23 CI 誤判 3 項）：頁面用的 digest 記數，tick 等到算完才往下走 */
const HASH = { n: 0, slow: 0 }, webcrypto = { getRandomValues: a => crypto.webcrypto.getRandomValues(a), randomUUID: () => crypto.webcrypto.randomUUID(),
  subtle: { digest: async (...a) => { HASH.n++; try { if (HASH.slow) await new Promise(r => setTimeout(r, HASH.slow)); return await crypto.webcrypto.subtle.digest(...a) } finally { HASH.n-- } } } };
const CHROME_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.0.0 Mobile/15E148 Safari/604.1";

/* o.js＝"ok"（元件載得到）／"fail"／"hang"；o.apple＝signIn 的結果（函式）；o.back＝轉頁回來的那一段；o.ss＝sessionStorage 內容；o.plat／o.plugin＝原生 */
function page(o = {}, src = SRC) {
  const ls = new Map(), ss = new Map(Object.entries(o.ss || {})), P = { scripts: [], toasts: [], modals: [], calls: [], inits: [], opens: [], went: [], signIns: [], gesture: false, ss, ls };
  const store = { get: (k, d) => ls.has(k) ? ls.get(k) : d, set: (k, v) => ls.set(k, v) };
  if (o.kid) store.set("fmCfg", { kid: true });
  const url = new URL(o.url || HOME);
  const ctx = vm.createContext({
    console, URL, URLSearchParams, TextEncoder, TextDecoder, crypto: webcrypto, store, XF_DROP: [], Date, Promise, Map,
    navigator: { onLine: o.offline ? false : true, userAgent: o.ua || CHROME_IOS },
    location: { origin: url.origin, pathname: url.pathname, hash: o.hash || "#/", assign: u => P.went.push(u) },
    sessionStorage: { getItem: k => ss.has(k) ? ss.get(k) : null, setItem: (k, v) => ss.set(k, String(v)), removeItem: k => ss.delete(k) },
    setTimeout: (f, ms) => { if (ms === 0) setImmediate(f); return 0 }, clearTimeout() {}, setInterval: () => 0, addEventListener() {},
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], addEventListener() {}, createElement: () => ({ style: {}, remove() {} }),
      head: { append(s) { if (!s.src) { P.css = s.textContent; return } P.scripts.push(s.src);
        if (o.js === "hang") return;
        setImmediate(() => { if (o.js === "fail") return s.onerror(); ctx.window.AppleID = ctx.AppleID = AppleID; s.onload() }) } } },
    fetch: async (u, q) => { P.calls.push({ p: new URL(u).pathname, body: q.body ? JSON.parse(q.body) : null }); return u.endsWith("/v1/login") ? { status: 200, json: async () => ({ session: "S1", uid: "u", expiresAt: Date.now() + 9e6, hasSave: false }) } : { status: 404, json: async () => ({}) } },
    toast: t => P.toasts.push(t), modal: (h, b) => { P.modals.push({ h, b }); return null }, esc: String, vibrate() {}, XQSave: { dump: () => ({}) }, xfGamesAll: async () => ({}), slotAll: async () => ({}), xfB64: () => "", xfZip: async u => u,
  });
  const AppleID = { auth: { init: c => P.inits.push(c), signIn: () => { P.opens.push({ gesture: P.gesture, nonce: P.inits.at(-1).nonce }); return (o.apple || (() => Promise.resolve({ authorization: { id_token: "TOK", code: "CODE" } })))() } } };
  ctx.window = { Capacitor: o.plat ? { getPlatform: () => o.plat, Plugins: { XQAuth: { signInApple: async a => { P.signIns.push(a); if (o.plugErr) throw Object.assign(new Error("x"), { code: o.plugErr }); return { idToken: "NT", code: "NC" } } } } } : undefined };
  if (o.back !== undefined) ctx.ACCT_BACK = o.back;
  vm.runInContext(src, ctx);
  const btns = ["apple", "google"].map(p => ({ dataset: { acc: p } }));
  P.root = { querySelectorAll: s => s === "[data-acc]" ? btns : [], querySelector: () => btns[0] };
  P.ctx = ctx;
  P.show = () => { ctx.__root = P.root; vm.runInContext("acctWire(__root)", ctx) };
  /* 真的手勢只在按下的那一刻有效：onclick 同步跑完就收回 */
  P.tap = p => { P.gesture = true; try { btns.find(b => b.dataset.acc === p).onclick() } finally { P.gesture = false } };
  P.press = (i, t) => { const b = P.modals[i].b.find(x => x[0] === t); P.gesture = true; try { return b[1]() } finally { P.gesture = false } };
  return P;
}
const q = u => Object.fromEntries(new URL(u).searchParams);

test("a：登入鈕畫出來就先載 Apple 元件；按下的同一個手勢內開視窗，Worker 收到的是 nonce 原文", async () => {
  const P = page(); P.show(); await tick();
  assert.deepEqual(P.scripts, ["https://appleid.cdn-apple.com/appleauth/static/jsapi/appleid/1/en_US/appleid.auth.js"], "只載 Apple 元件一次，不載 Google 的");
  P.tap("apple");
  assert.equal(P.opens.length, 1, "按下時同步就開視窗"); assert.equal(P.opens[0].gesture, true);
  await tick();
  const L = P.calls.find(c => c.p === "/v1/login").body;
  assert.equal(P.opens[0].nonce, sha(L.nonce)); assert.match(L.nonce, /^[0-9a-f]{32}$/);
  assert.deepEqual([L.provider, L.id_token, L.code, L.platform], ["apple", "TOK", "CODE", "web"]);
  assert.equal(P.ls.get("acct").session, "S1"); assert.equal(P.inits[0].redirectURI, HOME);
});

test("a：nonce 每次登入換一組，第二次按也在手勢內", async () => {
  const P = page({ apple: () => Promise.reject({ error: "user_cancelled_authorize" }) }); P.show(); await tick(); P.tap("apple"); await tick(); P.tap("apple"); await tick();
  assert.equal(P.opens.length, 2); assert.ok(P.opens.every(x => x.gesture)); assert.notEqual(P.opens[0].nonce, P.opens[1].nonce); assert.equal(P.scripts.length, 1);
});

test("b：取消、被擋、關掉、其他失敗各講各的；又按一次時前一個視窗不出聲；都不呼叫 /v1/login", async () => {
  for (const [code, toast, head] of [["user_cancelled_authorize", "登入取消了"], ["popup_blocked_by_browser", null, "登入視窗被瀏覽器擋住了"], ["popup_closed_by_user", null, "登入視窗關掉了"], ["invalid_request", "登入沒有成功，請再試一次"], ["user_trigger_new_signin_flow"]]) {
    const P = page({ apple: () => Promise.reject({ error: code }) }); P.show(); await tick(); P.tap("apple"); await tick();
    assert.deepEqual(P.toasts, toast ? [toast] : [], code); assert.equal(P.modals.length, head ? 1 : 0, code);
    if (head) assert.ok(P.modals[0].h.includes(head), code);
    assert.ok(![...P.toasts, ...P.modals.map(m => m.h)].join("").includes("_"), code + "：不把錯誤代碼給玩家看"); assert.equal(P.calls.length, 0);
  }
  const P = page({ apple: () => { throw new Error("raw english error") } }); P.show(); await tick(); P.tap("apple"); await tick(); assert.deepEqual(P.toasts, ["登入沒有成功，請再試一次"]);
});

test("b：元件載不到寫連不上 Apple，下一次會重新載；還沒載好就按＝整頁轉去登入", async () => {
  const P = page({ js: "fail" }); P.show(); await tick(); P.tap("apple"); await tick();
  assert.match(P.modals[0].h, /連不上 Apple 的登入服務/); assert.equal(P.scripts.length, 2, "失敗的那次不算載好"); assert.deepEqual(P.toasts, []);
  P.press(0, "改在這一頁登入"); await tick(); assert.ok(P.went[0].startsWith("https://appleid.apple.com/auth/authorize?"));
  const H = page({ js: "hang" }); H.show(); H.tap("apple"); await tick(); assert.equal(H.modals.length, 0); assert.equal(H.went.length, 1);
});

test("b／e：沒網路、內建瀏覽器、預覽站：各自說明，不載元件、不轉頁", async () => {
  for (const [o, re] of [[{ offline: true }, /沒有網路/], [{ ua: CHROME_IOS.replace("CriOS/143.0.0.0", "") + " Line/14.1" }, /這個瀏覽器不能登入[^]*Safari/], [{ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148" }, /這個瀏覽器不能登入/], [{ url: "https://x.xiangqi-pr-preview.pages.dev/" }, /這個網址不能登入/], [{ url: "http://localhost:8080/" }, /這個網址不能登入/]])
    for (const p of ["apple", "google"]) {
      const P = page(o); P.show(); await tick(); assert.deepEqual(P.scripts, []); P.tap(p); await tick();
      assert.match([...P.toasts, ...P.modals.map(m => m.h)].join(""), re); assert.deepEqual(P.went, []); assert.equal(P.opens.length, 0);
    }
  const K = page({ kid: true }); K.show(); await tick(); K.tap("apple"); await tick(); assert.deepEqual([K.scripts, K.went, K.calls], [[], [], []]);
});

test("c：Google 整頁轉到官方登入頁，參數跟 Android 同一條路；原始 nonce 只留在 sessionStorage", async () => {
  const P = page({ hash: "#/settings" }); P.show(); await tick(); P.tap("google"); await tick();
  const u = P.went[0], x = q(u), w = JSON.parse(P.ss.get("xqAcctWeb"));
  assert.ok(u.startsWith("https://accounts.google.com/o/oauth2/v2/auth?"));
  assert.deepEqual([x.response_type, x.response_mode, x.scope, x.redirect_uri], ["id_token", "form_post", "openid", "https://xq-account.preview-w36.workers.dev/v1/google/callback"]);
  assert.match(x.state, /^web\.[A-Za-z0-9_-]{8,128}$/, "Worker 的 state 格式"); assert.equal(x.nonce, sha(w.raw)); assert.equal(w.st, x.state); assert.equal(w.h, "#/settings"); assert.ok(!u.includes(w.raw));
});

const REC = (o = {}) => ({ xqAcctWeb: JSON.stringify(Object.assign({ p: "google", raw: "ab".repeat(16), st: "web.abcdefgh12", at: Date.now(), h: "#/" }, o)) });
test("c：轉回來 state 對得上才登入，用完就刪；對不上、過期、沒有紀錄都不送", async () => {
  const B = "provider=google&id_token=GT&state=web.abcdefgh12";
  const P = page({ back: B, ss: REC() }); await tick(20);
  assert.equal(P.calls[0].p, "/v1/login"); assert.deepEqual([P.calls[0].body.provider, P.calls[0].body.id_token, P.calls[0].body.nonce], ["google", "GT", "ab".repeat(16)]);
  assert.equal(P.ss.has("xqAcctWeb"), false); assert.equal(P.ls.get("acct").session, "S1");
  for (const ss of [{}, REC({ st: "web.zzzzzzzz99" }), REC({ p: "apple" }), REC({ at: Date.now() - 31 * 60000 })]) { const N = page({ back: B, ss }); await tick(20); assert.equal(N.calls.length, 0); assert.deepEqual(N.toasts, ["登入沒有成功，請再試一次"]) }
  const K = page({ back: B, ss: REC(), kid: true }); await tick(20); assert.equal(K.calls.length, 0);
});

test("d：00-util.js 最先收走網址裡的憑證，網址換回登入前那一頁；一般網址不動", () => {
  const i = UTIL.indexOf("let ACCT_BACK=null;"), j = UTIL.indexOf("\n", UTIL.indexOf("try{", i)); assert.ok(i > 0);
  assert.ok(!UTIL.slice(0, i).replace(/\/\*[^]*?\*\//g, "").includes("location"), "前面沒有人先讀網址");
  const run = (hash, w) => { let to = null; const f = new Function("location", "sessionStorage", "history", UTIL.slice(i, j) + ";return ACCT_BACK"); const b = f({ hash, pathname: "/xiangqi-lab/", search: "" }, { getItem: () => w || null }, { state: null, replaceState: (s, t, u) => { to = u } }); return [b, to] };
  assert.deepEqual(run("#provider=google&id_token=GT&state=web.a", '{"h":"#/settings"}'), ["provider=google&id_token=GT&state=web.a", "/xiangqi-lab/#/settings"]);
  assert.equal(run("#provider=apple&id_token=T", '{"h":"javascript:1"}')[1], "/xiangqi-lab/#/");
  assert.deepEqual(run("#/cpu"), [null, null]); assert.deepEqual(run("#connect=abc"), [null, null]);
});

test("e：原生 App 照舊走外掛：不載元件、不轉頁，三種失敗代碼的提示不變", async () => {
  for (const [plugErr, t] of [["busy", "上一次登入還沒結束，等一下再試"], ["canceled", "登入取消了"], ["failed", "登入沒有成功，請再試一次"], [null, "✔ 已用 Apple 登入"]]) {
    const P = page({ plat: "ios", plugErr, url: "http://127.0.0.1:47821/" }); P.show(); await tick(); P.tap("apple"); await tick();
    assert.equal(P.signIns.length, 1); assert.match(P.signIns[0].nonceHash, /^[0-9a-f]{64}$/); assert.deepEqual(P.toasts, [t]); assert.deepEqual([P.scripts, P.went, P.modals], [[], [], []]);
  }
});

test("e：Google 品牌樣式只加在網頁版，原生的鈕不變", () => {
  const css = o => { const P = page(o); vm.runInContext("acctCss()", P.ctx); return P.css }, W = css(), N = css({ plat: "ios" });
  assert.match(W, /\.acc-b\.google::before[^]*%23EA4335/); assert.ok(!N.includes("EA4335")); assert.ok(W.startsWith(N), "原生的樣式一個字都不變");
});

test("f：提示碰到按鈕就移到最近的空處，沒碰到就不動", () => {
  const i = UTIL.indexOf("function toastSpot("), f = new Function(UTIL.slice(i, UTIL.indexOf("\nfunction toastDodge(", i)) + ";return toastSpot")();
  assert.equal(f(700, 40, 800, []), 700); assert.equal(f(700, 40, 800, [{ t: 100, b: 200, w: 50 }]), 700);
  const obs = [{ t: 500, b: 560, w: 90 }, { t: 620, b: 760, w: 90 }], y = f(700, 40, 800, obs);
  assert.ok(obs.every(o => y + 40 <= o.t || y >= o.b), "實際 " + y); assert.ok(y >= 560);
  assert.match(UTIL, /toastFit\(t\);toastDodge\(t\);/);
});

test("英文：這次新增的每一句都有翻譯", () => {
  const dic = rd("07i18n.js"), say = [...SRC.slice(SRC.indexOf("const ACCT_JS="), SRC.indexOf("async function acctLogin(")).matchAll(/(?:toast|acctWebAsk)\("([^"]+)"(?:,"([^"]+)")?\)|<h2>([^<$]+)<\/h2><p>([^<$]+)<\/p>|\[\["([^"]+)"|\["(先不要)"/g)].flatMap(m => m.slice(1).filter(Boolean));
  assert.ok(say.length >= 14, "抓到 " + say.length + " 句"); for (const s of new Set(say)) assert.ok(dic.includes(JSON.stringify(s) + ":"), "沒有英文：" + s);
});
