// W261（12/04）帳號登入・網頁前端（m/07m6-acct.js）。用 vm 跑整個模組的真程式，假的 store／localStorage／XQSave／fetch／彈窗。
//   a 網址常數空的＝功能不出現（12/05 起正式值已填，測試先把常數換回空的）：不掛設定那一節、開頭畫面不加卡片、不呼叫 fetch。
//   b 登入：交給平台的是 SHA-256(nonce)、交給 Worker 的是原文；記下 session；雲端沒存檔就上傳；兒童模式不呼叫 /v1/*。
//   c 同步：內容沒變不傳；409 出比較卡；401 安靜變回沒登入；session 不進雲端存檔、也不進換手機轉移碼（XF_DROP）。
//   d 套用雲端存檔：XQSave.load 會清掉本機所有鍵，寫回的資料裡要保留 m_acct（不然一套用就被登出）。
// 最後一項是改壞驗證：把修正換回原寫法，同一套情境要判失敗。
// 用法：node source/run-tests.js test-w261-acct-web-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
/* 12/05 #569 開放登入入口後，07m6-acct.js 的網址、Apple／Google 用戶端常數已經填上；這裡先換回空的，「功能關著」那幾項照樣有東西測，其他情境再各自填測試值 */
const SRC0 = rd("07m6-acct.js").replace(/const XQ_ACCT_URL="[^"]*";/, () => 'const XQ_ACCT_URL="";').replace(/const ACCT_APPLE_SID="[^"]*",ACCT_GOOGLE_CID="[^"]*";/, () => 'const ACCT_APPLE_SID="",ACCT_GOOGLE_CID="";'), URL = "https://acct.test", SRC = SRC0.replace('const XQ_ACCT_URL="";', 'const XQ_ACCT_URL="' + URL + '";');
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
const tick = () => new Promise(r => setImmediate(r));
const sha = s => crypto.createHash("sha256").update(s).digest("hex");

/* 一支假手機：opt.plat＝"ios"/"android"/"web"、opt.plugin＝XQAuth 外掛（true＝Apple、Google 都有；"apple"＝只有 signInApple，同 iOS 第 3 期 #517）、
   opt.plugErr＝外掛 reject 的代碼（busy／canceled／failed）、opt.viaNative＝外掛掛在 XQNative.plug 而不是 Capacitor.Plugins、opt.kid、opt.api＝(method,path,body,headers)=>[status, json] */
function phone(opt, S) {
  opt = opt || {};
  const ls = new Map(Object.entries(opt.ls || { "m_xp": "5", xq_me: '{"id":"dev1","name":"甲"}' })), calls = [], modals = [], toasts = [], loads = [], signIns = [];
  const localStorage = { get length() { return ls.size }, key: i => [...ls.keys()][i], getItem: k => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, String(v)), removeItem: k => ls.delete(k) };
  const store = { get(k, d) { const v = ls.get("m_" + k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set("m_" + k, JSON.stringify(v)) } };
  if (opt.kid) store.set("fmCfg", { kid: true });
  const XQSave = { dump() { const o = {}; for (const [k, v] of ls) o[k] = v; return o }, load(o, done) { ls.clear(); for (const k in o) ls.set(k, o[k]); loads.push(o); if (done) done() } };
  const fetch = async (u, o) => { const p = u.replace(URL, ""), body = o.body ? JSON.parse(o.body) : null; calls.push({ m: o.method, p, body, auth: o.headers.Authorization || "" });
    const [st, j] = (opt.api || (() => [500, {}]))(o.method, p, body, o.headers); return { status: st, ok: st >= 200 && st < 300, json: async () => j } };
  const mk = fn => async a => { signIns.push(Object.assign({ fn }, a)); if (opt.plugErr !== undefined) { const e = new Error(opt.plugErr || "nonceHash 要是 64 碼 hex"); if (opt.plugErr) e.code = opt.plugErr; throw e } return { idToken: "TOK", code: "CODE" } };
  const plugin = opt.plugin ? Object.assign({ signInApple: mk("signInApple") }, opt.plugin === "apple" ? {} : { signInGoogle: mk("signInGoogle") }) : null;
  const ctx = vm.createContext({
    console, TextEncoder, TextDecoder, crypto: crypto.webcrypto, fetch, localStorage, store, XQSave,
    XF_DROP: ["xq_net", "m_srvDelReq", "xq_netBind", "m_srvKey"],
    navigator: { onLine: true }, location: { origin: "https://x.test", pathname: "/", replace() {}, reload() {} },
    window: { Capacitor: opt.plat && opt.plat !== "web" ? { getPlatform: () => opt.plat, Plugins: plugin && !opt.viaNative ? { XQAuth: plugin } : {} } : undefined,
      XQNative: plugin && opt.viaNative ? { plug: n => (n === "XQAuth" ? plugin : null) } : undefined },
    document: { getElementById: () => null, querySelector: () => null, head: { append() {} }, createElement: () => ({ style: {} }), addEventListener() {} },
    setTimeout: (f) => 0, setInterval: () => 0, addEventListener() {},
    xfGamesAll: async () => ({}), slotAll: async () => ({ 1: { v: 1 } }), xfGamesPut: async () => {}, slotPutAll: async () => {},
    xfB64: u => Buffer.from(u).toString("base64"), xfUnB64: b => Uint8Array.from(Buffer.from(b, "base64")), xfZip: async u => u,
    xfLocalize: (d, id) => { const o = Object.assign({}, d); ctx.XF_DROP.forEach(k => { delete o[k] }); return { data: o, id } },
    meInfo: () => ({ id: "dev1" }), legendState: () => ({ n: 7 }), xpInfo: () => ({ L: 4 }), journey: () => (opt.noLocal ? null : { c: "x" }),
    modal: (h, b) => modals.push({ h, b }), toast: t => toasts.push(t), esc: s => String(s), vibrate() {}, indexedDB: undefined,
  });
  ctx.window.CompressionStream = undefined;
  vm.runInContext(S || SRC, ctx);
  return { ctx, ls, store, calls, modals, toasts, loads, signIns };
}
const run = (P, expr) => vm.runInContext(expr, P.ctx);

test("a：網址常數空的（功能關著）＝acctOn 是 false、不出現任何登入方式、同步直接略過不呼叫 fetch", async () => {
  const P = phone({ plat: "ios", plugin: true }, SRC0);
  assert.equal(run(P, "acctOn()"), false);
  assert.equal(run(P, "acctReady()"), false);
  assert.equal(await run(P, "acctSync('force')"), "skip");
  assert.equal(P.calls.length, 0);
});

test("a：m.html 把 07m6-acct.js 組在 07m5-family.js 後面、07s2-setmap.js 前面；設定房間 smLock 由 07m6 插 sec:#acSet（07s2 不動）", () => {
  const html = fs.readFileSync(path.join(M, "..", "m.html"), "utf8"), i5 = html.indexOf("m/07m5-family.js"), i6 = html.indexOf("m/07m6-acct.js"), is = html.indexOf("m/07s2-setmap.js");
  assert.ok(i5 > 0 && i6 > i5 && is > i6, "載入順序");
  assert.ok(!rd("07s2-setmap.js").includes("acSet"), "07s2 不動（既有測試逐字比對 smLock）");
  const src = rd("07m6-acct.js"), f = src.slice(src.indexOf("function acctSmLock(){"), src.indexOf("\n", src.indexOf("function acctSmLock(){")));
  const SM_EP = { smLock: ["sec:#axmSw", "btn:#sh", "btn:#a2h", "sec:#fmSet", "title:隱私", "btn:#aLic", "title:進階"] };
  const fn = new Function("SM_EP", f + ";return acctSmLock");
  assert.equal(fn(SM_EP)(), true);
  assert.deepEqual(SM_EP.smLock, ["sec:#axmSw", "btn:#sh", "btn:#a2h", "sec:#fmSet", "sec:#acSet", "title:隱私", "btn:#aLic", "title:進階"]);
  assert.equal(fn(SM_EP)(), false, "第二次不重複插");
  assert.equal(SM_EP.smLock.filter(x => x === "sec:#acSet").length, 1);
  assert.match(src, /setTimeout\(acctSmLock,0\)/);
});

test("b：登入方式照平台排順序；原生沒有外掛、網頁沒有用戶端 ID 都不顯示", () => {
  assert.deepEqual([...run(phone({ plat: "ios", plugin: true }), "acctProviders()")], ["apple", "google"]);
  assert.deepEqual([...run(phone({ plat: "android", plugin: true }), "acctProviders()")], ["google", "apple"]);
  assert.deepEqual([...run(phone({ plat: "ios", plugin: false }), "acctProviders()")], []);
  assert.deepEqual([...run(phone({ plat: "ios", plugin: "apple" }), "acctProviders()")], ["apple"], "iOS 第 3 期外掛只有 signInApple：只列 Apple");
  assert.deepEqual([...run(phone({ plat: "ios", plugin: "apple", viaNative: true }), "acctProviders()")], ["apple"], "外掛掛在 XQNative.plug 也找得到");
  assert.deepEqual([...run(phone({ plat: "web" }), "acctProviders()")], []);
  const W = phone({ plat: "web" }, SRC.replace('const ACCT_APPLE_SID="",ACCT_GOOGLE_CID="";', 'const ACCT_APPLE_SID="sid",ACCT_GOOGLE_CID="";'));
  assert.deepEqual([...run(W, "acctProviders()")], ["apple"]);
});

test("b：登入時交給平台 SHA-256(nonce)、交給 Worker 原文；記下 session；雲端沒存檔就上傳一次", async () => {
  const P = phone({ plat: "ios", plugin: true, api: (m, p) => p === "/v1/login" ? [200, { session: "S1", expiresAt: Date.now() + 864e5, uid: "u".repeat(64), hasSave: false }] : p === "/v1/save" && m === "PUT" ? [200, { version: 1, updatedAt: 1 }] : [404, {}] });
  await run(P, "acctLogin('apple')"); for (let i = 0; i < 5; i++) await tick();
  const login = P.calls.find(c => c.p === "/v1/login");
  assert.ok(login, "有呼叫 /v1/login");
  assert.equal(login.body.provider, "apple"); assert.equal(login.body.platform, "ios"); assert.equal(login.body.id_token, "TOK");
  assert.match(login.body.nonce, /^[0-9a-f]{32}$/);
  assert.equal(P.signIns[0].fn, "signInApple", "照 #517 的方法名呼叫");
  assert.equal(P.signIns[0].nonceHash, sha(login.body.nonce), "平台拿到的是原文的 SHA-256");
  assert.equal(login.body.code, "CODE", "外掛回的 code 要交給 Worker（換 refresh token，刪帳號時撤銷）");
  const a = P.store.get("acct");
  assert.equal(a.session, "S1"); assert.equal(a.provider, "apple");
  const put = P.calls.find(c => c.m === "PUT");
  assert.ok(put, "雲端沒存檔就上傳"); assert.equal(put.auth, "Bearer S1"); assert.equal(put.body.baseVersion, 0);
  assert.deepEqual({ ...put.body.summary }, { story: 7, level: 4 });
  assert.equal(P.store.get("acct").version, 1);
});

test("b：外掛 reject busy／canceled／failed（#517 的三種代碼）各自給提示，不呼叫 /v1/login", async () => {
  /* "" ＝沒有代碼（#517 的 nonceHash 格式錯：只有中文 message）：當 failed，不把原文給玩家看 */
  for (const [err, msg] of [["busy", "上一次登入還沒結束，等一下再試"], ["canceled", "登入取消了"], ["failed", "登入沒有成功，請再試一次"], ["", "登入沒有成功，請再試一次"]]) {
    const P = phone({ plat: "ios", plugin: "apple", plugErr: err, api: () => [200, {}] });
    await run(P, "acctLogin('apple')"); for (let i = 0; i < 5; i++) await tick();
    assert.equal(P.signIns.length, 1, err + "：有叫外掛");
    assert.equal(P.calls.filter(c => c.p === "/v1/login").length, 0, err + "：不呼叫 /v1/login");
    assert.ok(P.toasts.includes(msg), err + " 要提示「" + msg + "」，實際：" + JSON.stringify(P.toasts));
  }
});

test("改壞驗證：code 不交給 Worker、錯誤代碼不分辨，都要抓得到", async () => {
  const okApi = (m, p) => p === "/v1/login" ? [200, { session: "S1", expiresAt: Date.now() + 864e5, uid: "u", hasSave: true }] : [404, {}];
  const B1 = swap(SRC, ",code?{code}:{})", ",{})");
  const P1 = phone({ plat: "ios", plugin: "apple", api: okApi }, B1);
  await run(P1, "acctLogin('apple')"); for (let i = 0; i < 5; i++) await tick();
  assert.equal((P1.calls.find(c => c.p === "/v1/login") || { body: {} }).body.code, undefined, "改壞後 Worker 拿不到 code（上面那項的斷言會抓到）");
  const B2 = swap(SRC, 'c==="busy"?"上一次登入還沒結束，等一下再試":', "");
  const P2 = phone({ plat: "ios", plugin: "apple", plugErr: "busy", api: okApi }, B2);
  await run(P2, "acctLogin('apple')"); for (let i = 0; i < 5; i++) await tick();
  assert.ok(!P2.toasts.includes("上一次登入還沒結束，等一下再試"), "改壞後 busy 不再有專屬提示（上面那項會抓到）");
});

test("b：兒童模式＝acctReady 是 false、登入與同步都不呼叫 /v1/*（帳號保留）", async () => {
  const P = phone({ plat: "ios", plugin: true, kid: true, api: () => [200, {}] });
  P.store.set("acct", { provider: "apple", uid: "u", session: "S1", expiresAt: Date.now() + 864e5, version: 1, hash: "" });
  assert.equal(run(P, "acctReady()"), false);
  await run(P, "acctLogin('apple')");
  assert.equal(await run(P, "acctSync('force')"), "skip");
  assert.equal(await run(P, "acctPull()"), "skip");
  assert.equal(P.calls.length, 0);
  assert.equal(P.store.get("acct").session, "S1", "帳號保留");
});

function loggedIn(api, extra) { const P = phone(Object.assign({ plat: "ios", plugin: true, api }, extra)); P.store.set("acct", { provider: "apple", uid: "u", session: "S1", expiresAt: Date.now() + 864e5, lastSync: 0, version: 3, hash: "" }); return P }

/* #526 預驗（Windows Claude 2）：XF_DROP 只在新手機 xfLocalize 才套用，舊手機上傳的那份還帶著 m_acct（含 session）。上傳端 xf4Upload 也要拿掉。 */
const SAVE = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "05b-save.js"), "utf8");
function chkUp(src) {
  const i = src.indexOf("async function xf4Upload("), j = src.indexOf("\nasync function ", i + 1);
  assert.ok(i >= 0, "找得到 xf4Upload");
  const body = src.slice(i, j < 0 ? undefined : j), d = body.indexOf("const dump=XQSave.dump();"), z = body.indexOf("JSON.stringify({v:2,at:Date.now(),data:dump");
  assert.ok(d >= 0 && z > d, "找得到取資料和打包那兩處");
  assert.ok(body.slice(d, z).includes("delete dump.m_acct;"), "上傳前要拿掉 m_acct（session 不離開這支手機）");
}
test("〔原始碼〕c：換手機轉移碼的上傳端（xf4Upload）就拿掉 m_acct，不只靠新手機的 XF_DROP", () => {
  chkUp(SAVE);
  assert.throws(() => chkUp(SAVE.replace("delete dump.m_acct;", "")), "改壞驗證：拿掉那一句要抓得到");
});

test("c：雲端存檔不帶 session（m_acct）；m_acct 也加進 XF_DROP，換手機轉移碼不帶走", async () => {
  const P = loggedIn((m) => m === "PUT" ? [200, { version: 4, updatedAt: 1 }] : [404, {}]);
  assert.ok(run(P, "XF_DROP.includes('m_acct')"));
  await run(P, "acctSync('force')");
  const put = P.calls.find(c => c.m === "PUT"); assert.ok(put);
  assert.match(put.body.data, /^j1:/);
  const D = JSON.parse(put.body.data.slice(3));
  assert.equal(D.data.m_acct, undefined, "雲端存檔裡不能有 session");
  assert.equal(D.data.m_xp, "5", "進度照樣帶");
  assert.ok(!put.body.data.includes("S1"));
});

test("c：內容沒變不再上傳；有變才傳，baseVersion 帶這支手機記得的版本", async () => {
  const P = loggedIn((m) => m === "PUT" ? [200, { version: 4, updatedAt: 1 }] : [404, {}]);
  assert.equal(await run(P, "acctSync('tick')"), "ok");
  assert.equal(P.calls.filter(c => c.m === "PUT").length, 1);
  assert.equal(P.calls[0].body.baseVersion, 3);
  assert.equal(await run(P, "acctSync('tick')"), "same");
  assert.equal(P.calls.filter(c => c.m === "PUT").length, 1, "沒變就不傳");
  P.ls.set("m_xp", "6");
  assert.equal(await run(P, "acctSync('tick')"), "ok");
  assert.equal(P.calls.filter(c => c.m === "PUT").length, 2);
  assert.equal(P.calls[1].body.baseVersion, 4);
});

test("c：409（雲端比較新）出比較卡，三顆鈕；按「用這支手機的」帶雲端版本再 PUT 一次", async () => {
  let n = 0;
  const P = loggedIn((m, p, body) => { if (m !== "PUT") return [404, {}]; n++; return n === 1 ? [409, { error: "conflict", version: 5, updatedAt: 1, summary: { story: 9, level: 6 } }] : [200, { version: 6, updatedAt: 2 }] });
  assert.equal(await run(P, "acctSync('force')"), "conflict");
  assert.equal(P.modals.length, 1);
  assert.match(P.modals[0].h, /故事第 9 回/); assert.match(P.modals[0].h, /故事第 7 回/);
  assert.deepEqual([...P.modals[0].b.map(x => x[0].replace(/（.*$/, ""))], ["用雲端的", "用這支手機的", "先不要"]);
  await P.modals[0].b[1][1]();
  const puts = P.calls.filter(c => c.m === "PUT");
  assert.equal(puts.length, 2); assert.equal(puts[1].body.baseVersion, 5);
  assert.equal(P.store.get("acct").version, 6);
});

test("c：帶 session 的請求收到 401＝安靜變回沒登入，不跳彈窗", async () => {
  const P = loggedIn(() => [401, { error: "bad_session" }]);
  await run(P, "acctSync('force')");
  assert.equal(P.store.get("acct", null), null);
  assert.equal(P.modals.length, 0);
});

test("c：開 App 讀雲端：雲端版本比較新才出比較卡，一樣就不問；同一次開 App 只問一次", async () => {
  const P = loggedIn((m) => m === "GET" ? [200, { version: 8, updatedAt: 1, summary: { story: 1, level: 1 }, data: "j1:{}" }] : [404, {}]);
  assert.equal(await run(P, "acctPull()"), "newer"); assert.equal(P.modals.length, 1);
  await run(P, "acctPull()"); assert.equal(P.modals.length, 1, "同一次開 App 不重複問");
  const Q = loggedIn((m) => m === "GET" ? [200, { version: 3, updatedAt: 1, summary: {}, data: "j1:{}" }] : [404, {}]);
  assert.equal(await run(Q, "acctPull()"), "same"); assert.equal(Q.modals.length, 0);
});

test("d：套用雲端存檔時保留這支手機的 m_acct（版本換成雲端的），其他鍵照雲端的", async () => {
  const P = loggedIn(() => [404, {}]);
  const cloud = "j1:" + JSON.stringify({ v: 2, at: 1, data: { m_xp: "99", xq_me: '{"id":"old"}' }, slots: {}, games: {} });
  await run(P, `acctApply(${JSON.stringify(cloud)},8)`);
  assert.equal(P.loads.length, 1);
  assert.equal(P.ls.get("m_xp"), "99");
  const a = P.store.get("acct"); assert.ok(a, "套用完還是登入狀態"); assert.equal(a.session, "S1"); assert.equal(a.version, 8);
});

test("d：刪除帳號要按兩次確認，成功就清掉本機 session、本機進度保留", async () => {
  const P = loggedIn((m, p) => m === "DELETE" && p === "/v1/account" ? [200, { deleted: true }] : [404, {}]);
  run(P, "acctDelete()");
  assert.equal(P.modals.length, 1);
  assert.equal(P.calls.length, 0, "第一次確認還不能送");
  const origST = P.ctx.setTimeout; P.ctx.setTimeout = f => f();
  P.modals[0].b[0][1]();
  assert.equal(P.modals.length, 2);
  await P.modals[1].b[0][1]();
  P.ctx.setTimeout = origST;
  assert.equal(P.calls[0].m, "DELETE");
  assert.equal(P.store.get("acct", null), null);
  assert.equal(P.ls.get("m_xp"), "5");
});

test("改壞驗證：拿掉保留 m_acct、拿掉 XF_DROP、交給平台改成原文 nonce、拿掉兒童模式檢查，同一套情境都要判失敗", async () => {
  /* ① 套用時不保留 m_acct → 套用完被登出 */
  const B1 = swap(SRC, "if(a)L.data.m_acct=", "if(false)L.data.m_acct=");
  const P1 = phone({ plat: "ios", plugin: true }, B1); P1.store.set("acct", { provider: "apple", session: "S1", expiresAt: Date.now() + 864e5, version: 3 });
  await vm.runInContext(`acctApply(${JSON.stringify("j1:" + JSON.stringify({ v: 2, data: { m_xp: "1" }, slots: {}, games: {} }))},8)`, P1.ctx);
  assert.equal(P1.store.get("acct", null), null, "改壞後應該被登出（測試抓得到）");
  /* ② 不加進 XF_DROP → 雲端存檔帶到 session */
  const B2 = swap(SRC, 'try{XF_DROP.push("m_acct")}catch(e){}', "");
  const P2 = phone({ plat: "ios", plugin: true, api: (m) => m === "PUT" ? [200, { version: 4 }] : [404, {}] }, B2);
  P2.store.set("acct", { provider: "apple", session: "S1", expiresAt: Date.now() + 864e5, version: 3 });
  await vm.runInContext("acctSync('force')", P2.ctx);
  assert.ok(P2.calls[0].body.data.includes("S1"), "改壞後雲端存檔帶到 session（測試抓得到）");
  /* ③ 交給平台原文 nonce → 跟 Worker 拿到的一樣 */
  const B3 = swap(SRC, "await P[ACCT_FN[prov]]({nonceHash:nh})", "await P[ACCT_FN[prov]]({nonceHash:raw})");
  const P3 = phone({ plat: "ios", plugin: true, api: (m, p) => p === "/v1/login" ? [401, {}] : [404, {}] }, B3);
  await vm.runInContext("acctLogin('apple')", P3.ctx);
  assert.equal(P3.signIns[0].nonceHash, P3.calls[0].body.nonce, "改壞後平台拿到原文（測試抓得到）");
  /* ④ 拿掉兒童模式檢查 → 兒童模式也會呼叫 */
  const B4 = swap(SRC, "if(!acctOn()||acctKid()||ACCT_BUSY||!acctLive())return\"skip\";if(typeof navigator", "if(!acctOn()||ACCT_BUSY||!acctLive())return\"skip\";if(typeof navigator");
  const P4 = phone({ plat: "ios", plugin: true, kid: true, api: () => [200, { version: 4 }] }, B4);
  P4.store.set("acct", { provider: "apple", session: "S1", expiresAt: Date.now() + 864e5, version: 3 });
  await vm.runInContext("acctSync('force')", P4.ctx);
  assert.ok(P4.calls.length > 0, "改壞後兒童模式也呼叫（測試抓得到）");
});
