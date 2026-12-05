// 12/05 開發者回報：漢朝還沒解小梅那題（xs-han-0），去青石園跟幻影棋客下完棋就跳「駱躍梅加入了！」。
// 原因：還沒補播的加入卡（store ptyJoinPend）不跟存檔格走、開新旅程也不清，補播（ptyJoinFlush）時也不看現在的隊伍，
// 上一趟（或別格存檔）留下的那筆，換到安全頁就照播過場、出加入卡。
// 修法（m/07pty-party.js、m/05b-save.js）：補播與出卡前先對隊伍（ptyJoinLive：真的已加入、加入卡還沒看過才留）；新旅程 ptyFresh 清掉佇列；ptyJoinPend 加進 JOURNEY_KEYS。
// 用法：node source/run-tests.js test-pty-stale-join-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const SRC0 = rd("xiangqi-db/m/07pty-party.js"), SAVE0 = rd("xiangqi-db/m/05b-save.js");

/* 跟 test-party-core.js 的 world 同一個做法：只載 07pty，store 用 Map，計時器排進陣列手動跑；另外記 modal 與過場 pjcPlay */
function world(o, SRC) {
  o = o || {}; SRC = SRC || SRC0;
  const S = new Map(Object.entries(o.store || {}).map(([k, v]) => [k, JSON.parse(JSON.stringify(v))]));
  const cards = [], cuts = [], timers = [];
  const c = { console, Math, JSON, Date, setTimeout: (f) => { timers.push(f); return timers.length }, location: { hash: o.hash || "#/adventure" },
    store: { get: (k, d) => S.has(k) ? JSON.parse(JSON.stringify(S.get(k))) : d, set: (k, v) => { S.set(k, v == null ? v : JSON.parse(JSON.stringify(v))) } },
    window: { dispatchEvent: () => {} }, Event: function (t) { this.type = t }, document: { querySelector: () => null, getElementById: () => null },
    WX_CHARS: { x_swordboy: { n: "齊轍", pc: "俥", sx: "m" }, x_miaogirl: { n: "駱躍梅", pc: "傌", sx: "f" }, x_shuai: { n: "沈方庭", pc: "帥", sx: "m" }, x_shi: { n: "鐵連城", pc: "仕", sx: "m" } },
    shipDockList: () => S.get("shipDock") || [], shipFront: () => { const D = S.get("shipDock") || []; return D[D.length - 1] || null },
    shipRec: (k, id) => ((S.get("shipSolved") || {})[k] || {})[id] || null, esc: (x) => String(x),
    modal: (h) => cards.push(h), PJC_SC: { han: 1, sanguo: 1 }, pjcPlay: (k, L, go) => { cuts.push([k, L.slice()]); go() } };
  vm.createContext(c);
  vm.runInContext("let ROUTE_N=0;\n" + SRC + "\n;this.PTY=PTY;this.route=()=>{ROUTE_N++};", c);
  c.xpInfo = () => ({ L: 6 });
  const run = () => { let n = 0; while (timers.length) { timers.shift()(); assert.ok(++n < 1000, "計時器沒有停") } };
  return { c, S, cards, cuts, run };
}
const fresh = (W) => W.c.PTY.fresh(0);
const J = (x) => JSON.parse(JSON.stringify(x));
const ghost = { k: "han", L: ["x_miaogirl"], cut: true, at: 1 };   /* 上一趟留下、還沒補播的那筆（有過場） */
const st = (W0, extra) => Object.assign({ journey: { c: "x_swordboy" }, party: W0, shipDock: ["classic", "qin", "han"], shipAt: "classic" }, extra || {});
const P0 = (() => { const W = world(); return J(fresh(W)) })();

test("開發者情境：新旅程停在漢朝、沒解 xs-han-0，存檔留著上一趟的加入卡 → 回到安全頁補播時不播過場、不出「駱躍梅加入了！」、小梅沒加入、那筆丟掉", () => {
  const W = world({ store: st(P0, { ptyJoinPend: [ghost] }), hash: "#/adventure" });
  W.c.ptyJoinFlush(); W.run();
  assert.equal(W.cuts.length, 0, "不播小梅的過場");
  assert.equal(W.cards.length, 0, "不出加入卡");
  assert.equal(W.c.ptyHas("x_miaogirl"), false, "小梅沒加入");
  assert.deepEqual(W.S.get("ptyJoinPend"), [], "那筆丟掉，不會下一頁又冒出來");
});

test("直接叫 ptyJoinCard 也一樣：沒加入的人不出卡；已加入、加入卡看過的人不重出", () => {
  const W = world({ store: st(P0) });
  W.c.ptyJoinCard(["x_miaogirl"]); assert.equal(W.cards.length, 0, "沒加入不出卡");
  W.c.ptyJoin("x_miaogirl", "ship"); const P = W.S.get("party"); P.seen.x_miaogirl = 1; W.S.set("party", P);
  W.c.ptyJoinCard(["x_miaogirl"]); assert.equal(W.cards.length, 0, "看過的不重出");
});

test("正常的延後補播照舊：解開 xs-han-0 後換頁 → 記進佇列 → 安全頁補播一次過場和加入卡，之後不再出", () => {
  const W = world({ store: st(P0, { shipDock: ["classic", "qin", "han"] }), hash: "#/ship/han" });
  W.c.ptyOnSolve("han", "xs-han-0"); W.c.location.hash = "#/cpu"; W.c.route(); W.run();
  assert.ok(W.c.ptyHas("x_miaogirl"), "解開就加入");
  assert.equal(W.cards.length, 0); assert.equal(W.S.get("ptyJoinPend").length, 1, "換頁記進佇列");
  W.c.location.hash = "#/adventure"; W.c.ptyJoinFlush(); W.run();
  assert.equal(W.cuts.length, 1, "補播過場一次"); assert.deepEqual(J(W.cuts[0]), ["han", ["x_miaogirl"]]);
  assert.equal(W.cards.length, 1); assert.match(W.cards[0], /駱躍梅加入了！/);
  W.c.ptyJoinFlush(); W.run(); assert.equal(W.cards.length, 1, "不重出");
});

test("佇列裡一筆假的、一筆真的：跳過假的，只補播真的那位", () => {
  const P = J(P0); const W0 = world({ store: st(P) }); W0.c.ptyJoin("x_shuai", "ship"); W0.c.ptyJoin("x_shi", "ship");
  const W = world({ store: st(W0.S.get("party"), { ptyJoinPend: [ghost, { k: "sanguo", L: ["x_shuai", "x_shi", "x_miaogirl"], cut: false, at: 2 }] }) });
  W.c.ptyJoinFlush(); W.run();
  assert.equal(W.cards.length, 1); assert.match(W.cards[0], /沈方庭、鐵連城加入了！/); assert.doesNotMatch(W.cards[0], /駱躍梅/);
  assert.deepEqual(W.S.get("ptyJoinPend"), []);
});

test("開新旅程（ptyFresh）清掉還沒補播的加入卡", () => {
  const W = world({ store: st(P0, { ptyJoinPend: [ghost] }) });
  W.c.ptyFresh(); assert.deepEqual(W.S.get("ptyJoinPend"), []);
});

test("〔原始碼〕ptyJoinPend 跟著存檔格走：JOURNEY_KEYS 有 m_ptyJoinPend（另一行 push，不動清單字面）", () => {
  const s = SAVE0.slice(SAVE0.indexOf("const JOURNEY_KEYS="), SAVE0.indexOf("const JK="));
  assert.match(s, /JOURNEY_KEYS\.push\("m_ptyJoinPend"\)/);
});

test("改壞驗證：三處修正各自拿掉，至少一項上面的情境要失敗", () => {
  const cut = (a, b, label) => { assert.ok(SRC0.includes(a), "找不到要改壞的原文：" + label); const s = SRC0.replace(a, b); assert.notEqual(s, SRC0); return s };
  /* ① 補播不對隊伍 */
  const m1 = cut("const y=Q.shift(),L=ptyJoinLive(y&&y.L);if(L.length)", "const y=Q.shift(),L=(y&&y.L)||[];if(L.length)", "補播對隊伍");
  { const W = world({ store: st(P0, { ptyJoinPend: [ghost] }) }, m1); W.c.ptyJoinFlush(); W.run(); console.log("改壞①：過場", W.cuts.length, "卡", W.cards.length); assert.ok(W.cuts.length > 0, "改壞①要被抓到（會播假的過場）") }
  /* ② 出卡不對隊伍 */
  const m2 = cut("function ptyJoinCard(L){L=ptyJoinLive(L);if(typeof modal!==\"function\"||!L.length)return;", "function ptyJoinCard(L){if(typeof modal!==\"function\"||!L||!L.length)return;", "出卡對隊伍");
  { const W = world({ store: st(P0) }, m2); W.c.ptyJoinCard(["x_miaogirl"]); console.log("改壞②：卡", W.cards.length); assert.equal(W.cards.length, 1, "改壞②要被抓到") }
  /* ③ 新旅程不清佇列 */
  const m3 = cut('ptySave(P);try{store.set("ptyJoinPend",[])}catch(e){}return P}', "ptySave(P);return P}", "新旅程清佇列");
  { const W = world({ store: st(P0, { ptyJoinPend: [ghost] }) }, m3); W.c.ptyFresh(); console.log("改壞③：佇列", W.S.get("ptyJoinPend").length); assert.equal(W.S.get("ptyJoinPend").length, 1, "改壞③要被抓到") }
  /* 對照組：原檔三項都對 */
  { const W = world({ store: st(P0, { ptyJoinPend: [ghost] }) }); W.c.ptyJoinFlush(); W.run(); W.c.ptyJoinCard(["x_miaogirl"]); W.c.ptyFresh(); assert.equal(W.cuts.length + W.cards.length, 0) }
});
