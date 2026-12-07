// W261（12/07）iPhone TestFlight 建置 8 實機：登入成功後，開頭畫面的「☁ 保存你的進度」卡片（.acc-card）還一直留著。
//   修正：acctRepaint 在登入狀態下把 .acc-card 拿掉。這裡用 vm 跑 m/07m6-acct.js 的真程式：
//   ① 開頭畫面出卡片 → 登入成功 → 卡片被拿掉；② 登入失敗（伺服器回 500）卡片要留著；③ 改壞驗證：拿掉這段修正，①要判失敗。
// 用法：node source/run-tests.js test-w261-title-card-1207.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07m6-acct.js"), "utf8").replace(/\r\n/g, "\n")
  .replace(/const XQ_ACCT_URL="[^"]*";/, () => 'const XQ_ACCT_URL="https://acct.test";');
const FIX = 'try{if(acctGet())document.querySelectorAll(".acc-card").forEach(x=>x.remove())}catch(e){}';
const tick = () => new Promise(r => setImmediate(r));

function phone(loginStatus, S) {
  const ls = new Map(), toasts = [], cards = [];
  const store = { get(k, d) { const v = ls.get("m_" + k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set("m_" + k, JSON.stringify(v)) } };
  /* 很小的假 DOM：只做卡片要用到的部分 */
  const el = () => { const e = { style: {}, children: [], className: "", innerHTML: "", dataset: {}, parent: null,
    append(...xs) { xs.forEach(x => { x.parent = e; e.children.push(x); if (x.className === "acc-card") cards.push(x) }) },
    remove() { if (e.parent) e.parent.children = e.parent.children.filter(y => y !== e); const i = cards.indexOf(e); if (i >= 0) cards.splice(i, 1) },
    querySelector: q => (q === ".acc-card" ? e.children.find(x => x.className === "acc-card") || null : null), querySelectorAll: () => [], closest: () => null }; return e };
  const body = el();
  const document = { getElementById: () => null, querySelector: () => null, querySelectorAll: q => (q === ".acc-card" ? cards.slice() : []), head: { append() {} }, createElement: el, addEventListener() {} };
  const plugin = { signInApple: async () => ({ idToken: "TOK", code: "C" }), signInGoogle: async () => ({ idToken: "TOK", code: "C" }) };
  const fetch = async (u, o) => { const p = u.replace("https://acct.test", ""); const [st, j] = p === "/v1/login" ? [loginStatus, loginStatus === 200 ? { session: "S1", expiresAt: Date.now() + 864e5, uid: "u", hasSave: false } : {}] : p === "/v1/save" ? [200, { version: 1 }] : [404, {}];
    return { status: st, ok: st < 300, json: async () => j } };
  const ctx = vm.createContext({ console, TextEncoder, TextDecoder, crypto: crypto.webcrypto, fetch, store, document,
    XF_DROP: [], XQSave: { dump: () => ({}), load() {} }, navigator: { onLine: true }, location: { origin: "x", pathname: "/" },
    window: { Capacitor: { getPlatform: () => "ios", Plugins: { XQAuth: plugin } } },
    setTimeout: () => 0, setInterval: () => 0, addEventListener() {},
    xfGamesAll: async () => ({}), slotAll: async () => ({}), xfB64: () => "", xfZip: async u => u,
    legendState: () => ({ n: 1 }), xpInfo: () => ({ L: 1 }), journey: () => null, meInfo: () => ({ id: "d" }),
    modal() {}, toast: t => toasts.push(t), esc: s => String(s), vibrate() {}, indexedDB: undefined });
  ctx.window.CompressionStream = undefined;
  vm.runInContext(S || SRC, ctx);
  return { ctx, body, cards, toasts, run: x => vm.runInContext(x, ctx) };
}
async function scenario(st, S) {
  const P = phone(st, S); P.ctx.__b = P.body; P.run("acctTitleCard(__b)");
  assert.equal(P.cards.length, 1, "還沒登入、沒選過訪客：開頭畫面要有卡片");
  await P.run("acctLogin('apple')"); for (let i = 0; i < 6; i++) await tick();
  return P;
}

test("① 登入成功後，開頭畫面的「保存你的進度」卡片被拿掉", async () => {
  assert.equal(SRC.split(FIX).length - 1, 1, "修正那一行要在 07m6-acct.js 裡");
  const P = await scenario(200);
  assert.ok(P.toasts.some(t => /已用 Apple 登入/.test(t)), "有登入成功的提示");
  assert.equal(P.cards.length, 0, "登入後卡片不能再留著");
  P.run("acctTitleCard(__b)"); assert.equal(P.cards.length, 0, "登入後重畫開頭畫面也不再加卡片");
});

test("② 登入沒成功（伺服器回 500），卡片要留著讓玩家再按", async () => {
  const P = await scenario(500);
  assert.ok(P.toasts.some(t => /登入沒有成功/.test(t)));
  assert.equal(P.cards.length, 1);
});

test("③ 改壞驗證：拿掉修正那一行，①要判卡片還在", async () => {
  assert.equal(SRC.split(FIX).length - 1, 1, "改壞驗證換不到修正那一行");
  const bad = SRC.replace(FIX, () => "");
  assert.notEqual(bad, SRC, "改壞後原始碼要跟原本不同");
  const P = await scenario(200, bad);
  assert.equal(P.cards.length, 1, "沒有修正時卡片會留著（＝12/07 實機看到的情形）");
});
