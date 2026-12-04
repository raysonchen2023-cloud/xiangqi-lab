// 12/04 P1 新玩家卡在黑洞底幕（#bhxBk z 8990＋body.xq-exit，PR 預覽站回報；正式站同樣重現）：
//   邀局卡「星樞棋局・序局」開著時換了頁（返回鍵、上一頁），02-shell route() 把沒有 .keep 的視窗全拿掉，bhxGo 沒機會跑，底幕永遠蓋著；
//   按了「入局」但 jStart 讀不到對局（/play/state、/play/new 失敗只跳 toast、不叫 go）也一樣卡住。
//   修法在 m/07bh-blackhole.js bhxInvWatch／bhxInvTick／bhxInvArm：底幕還在、序局還沒進場時重開邀局卡；已在別的對局頁就拿掉底幕。
// 不開瀏覽器：vm 載入真的 bhxIntro、bhxGo 和看門函式，假的計時器、假的 DOM、假的 jStart（模擬讀取失敗、成功）。
// 用法：node --test xiangqi-lab/tools/test-bhx-exit-stuck-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const BH = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07bh-blackhole.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (a, b) => { const i = BH.indexOf(a), j = BH.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a); return BH.slice(i, BH.indexOf("\n", j) + 1) };
/* bhxIntro、bhxGo、BHX_CAM、看門函式（到 bhxInvArm 那一行為止） */
const CODE = cut("function bhxIntro(){", "function bhxInvArm(){");

function kit(o) {
  o = o || {};
  let now = 0; const T = [];
  const S = { bk: true, modals: [], hash: "#/adventure", hold: 0, toasts: [], back: [], reveal: 0, starts: 0 };
  const store = new Map();
  const ctx = {
    console, Date: { now: () => now },
    setTimeout: (f, ms) => { T.push({ at: now + (ms || 0), f }); return T.length },
    requestIdleCallback: () => {}, requestAnimationFrame: () => {},
    document: {
      getElementById: id => id === "bhxBk" && S.bk ? {} : null,
      querySelector: q => q === ".modal.prolog" ? (S.modals.find(m => /\bprolog\b/.test(m.cls)) || null) : q === ".modal" ? (S.modals[0] || null) : null,
    },
    location: { get hash() { return S.hash }, set hash(v) { S.hash = v; S.modals = S.modals.filter(m => /\bkeep\b/.test(m.cls)) } },   /* 換頁＝02-shell route() 拿掉沒有 .keep 的視窗 */
    get MODAL_HOLD() { return S.hold },
    OP: {}, opVol() {}, opPlay() {}, bhxPreImg() {}, bhxPreFetch() {}, bhxPreParse() {}, esc: s => String(s), BHX_TXT: { start: "來者", open: "落子" },
    modal: (html, buttons, cls) => { const m = { html, buttons, cls: cls || "" }; S.modals.push(m); return m },
    toast: s => S.toasts.push(s), bhxBack: v => { S.back.push(v); if (!v) S.bk = false }, bhxReveal: () => { S.reveal++ },
    store: { get: (k, d) => store.has(k) ? store.get(k) : d, set: (k, v) => store.set(k, v) },
    BHX_ID: "bh:xu", BHX_FEN: "x", ROUTE_N: 1, jPlayOk: () => true, bhBell() {}, PARK: null,
    jStart: (id, b, go) => { S.starts++; if (o.jStart) o.jStart(go, S) },
  };
  vm.createContext(ctx);
  vm.runInContext("var BHX_W=0;\n" + CODE, ctx);
  const run = s => vm.runInContext(s, ctx);
  const advance = ms => { const end = now + ms; for (;;) { T.sort((a, b) => a.at - b.at); if (!T.length || T[0].at > end) break; const t = T.shift(); now = t.at; t.f() } now = end };
  const press = () => { const m = S.modals.find(x => /\bprolog\b/.test(x.cls)); assert.ok(m, "邀局卡在"); S.modals.splice(S.modals.indexOf(m), 1); m.buttons[0][1]() };   /* modal() 按鈕：先拿掉視窗再叫 fn */
  return { S, T, run, advance, press, invites: () => S.modals.filter(m => /\bprolog\b/.test(m.cls)).length };
}

test("bhxInvWatch：邀局卡不見就重開；按了入局 12 秒沒進場、沒有別的視窗才重開；已在對局頁拿掉底幕；底幕沒了、視窗排隊中都不動", () => {
  const W = kit().run("bhxInvWatch");
  assert.equal(W({ st: 1, bk: true, inv: true }), "");
  assert.equal(W({ st: 1, bk: true, inv: false }), "show");
  assert.equal(W({ st: 1, bk: true, inv: false, hold: true }), "", "視窗排隊中（MODAL_HOLD）先等");
  assert.equal(W({ st: 1, bk: false, inv: false }), "", "底幕已經拿掉＝正常結束");
  assert.equal(W({ st: 2, bk: true, ms: 11999 }), "");
  assert.equal(W({ st: 2, bk: true, ms: 12000 }), "show");
  assert.equal(W({ st: 2, bk: true, ms: 30000, modal: true }), "", "jStart 跳的「繼續那一盤／放棄」視窗還開著：等玩家選");
  assert.equal(W({ st: 2, bk: true, ms: 12000, play: true }), "drop", "去了別的對局頁：拿掉底幕");
  assert.equal(W({ st: 0, bk: true }), ""); assert.equal(W(null), "");
});

test("邀局卡開著時換頁（返回鍵）把它拿掉：0.5 秒內重開一張，不會永遠只剩黑洞底幕", () => {
  const K = kit({ jStart: go => go(true) });
  K.run("bhxIntro()"); assert.equal(K.invites(), 1);
  K.run('location.hash="#/"');   /* 上一頁 → route() 清掉視窗 */
  assert.equal(K.invites(), 0);
  K.advance(600);
  assert.equal(K.invites(), 1, "邀局卡重開了");
  assert.ok(K.S.bk, "底幕照舊蓋著（不露出首頁）");
  K.press(); assert.equal(K.S.starts, 1); assert.equal(K.S.hash, "#/journey/play"); assert.equal(K.S.reveal, 1, "進場後交給 bhxReveal（最多 15 秒）");
  assert.equal(K.run("BHX_INV"), null);
  K.advance(60000); assert.equal(K.invites(), 0, "進場以後不再重開"); assert.equal(K.T.length, 0, "看門計時器停了");
});

test("視窗排隊中（MODAL_HOLD）時不重開；排隊結束、邀局卡還是不見才重開", () => {
  const K = kit();
  K.run("bhxIntro()"); K.S.hold = 5000; K.run('location.hash="#/"');
  K.advance(3000); assert.equal(K.invites(), 0);
  K.advance(3000); assert.equal(K.invites(), 1);
});

test("按了入局但 jStart 讀不到對局（假的 jStart 不叫 go，像 /play/state 失敗）：12 秒後重開邀局卡＋提示；再按一次成功就進場", () => {
  let fail = true;
  const K = kit({ jStart: (go, S) => { if (fail) { S.toasts.push("讀取失敗"); return } go(true) } });
  K.run("bhxIntro()"); K.press(); assert.equal(K.S.starts, 1); assert.equal(K.invites(), 0);
  K.advance(11000); assert.equal(K.invites(), 0, "12 秒內先等");
  K.advance(1600); assert.equal(K.invites(), 1, "重開邀局卡"); assert.ok(K.S.toasts.some(s => s.includes("再按一次「入局」")));
  assert.ok(K.S.bk, "底幕還在，沒露出首頁");
  fail = false; K.press(); assert.equal(K.S.starts, 2); assert.equal(K.S.reveal, 1); assert.equal(K.S.hash, "#/journey/play");
  K.advance(60000); assert.equal(K.invites(), 0); assert.equal(K.T.length, 0);
});

test("jStart 跳出別的視窗在問（繼續那一盤／放棄）：不疊邀局卡；玩家去了那一盤（別的對局頁）就拿掉底幕", () => {
  const K = kit({ jStart: (go, S) => { S.modals.push({ cls: "", buttons: [] }) } });
  K.run("bhxIntro()"); K.press();
  K.advance(30000); assert.equal(K.invites(), 0, "別的視窗開著，不疊");
  K.run('location.hash="#/journey/play"');   /* 按「⏳ 繼續那一盤」：換頁、視窗清掉，go 沒被叫 */
  K.advance(600); assert.deepEqual(K.S.back, [false]); assert.equal(K.S.bk, false, "底幕拿掉了");
  assert.equal(K.T.length, 0);
});

test("底幕正常拿掉後看門計時器就停（不會一直跑）", () => {
  const K = kit();
  K.run("bhxIntro()"); K.S.bk = false;
  K.advance(600); assert.equal(K.T.length, 0); assert.equal(K.run("BHX_INV"), null);
});
