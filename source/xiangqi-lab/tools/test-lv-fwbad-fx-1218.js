// 12/18（#814 預驗時 iMac Claude 2 發現，main 也有，P3）：關卡規定最後一將用某子（第 35 回「第一百盤」要用兵），用俥將死時這一步不算過，
//   畫面卻照樣跳「絕殺・你贏了」殺棋動畫。修法：07-legend.js 加 lvFwBad(st)（jPending 還在時照關卡規則算；journeyGameEnd 判到用錯子時記下這盤代號，
//   因為 08b 先跑 journeyGameEnd 清掉 jPending 才放動畫）；08b 結果段的 killFx、棋盤層特效（o.fx）都先問它。
// 驗法：vm 跑 07-legend.js 從 lvLastPiece 到 Journey 的原文，lvPlayOf 照原文接 store；08b 兩處原始碼比對。
// 用法：node source/run-tests.js test-lv-fwbad-fx-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const LEG = rd("xiangqi-db/m/07-legend.js"), B8 = rd("xiangqi-db/m/08b-cpugame.js");
const L = LEG.split("\n"), at = p => { const i = L.findIndex(x => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
const PLAYOF = L[at("function lvPlayOf(")];
function load(src) {
  const S = src.split("\n"), a = S.findIndex(x => x.startsWith("function lvLastPiece(")), b = S.findIndex(x => x.startsWith("function Journey("));
  const store = {}, R = { id: "b2h35", k: 1, miss: 0 };
  const ctx = { console, window: { XQCore: C0 }, XQCore: C0, store: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v } },
    jRunGet: () => R, jRunSet() {}, addXP() {}, stillHere() {}, toast() {}, setTimeout() {} };
  vm.createContext(ctx); vm.runInContext(S.slice(a, b).join("\n") + "\n" + PLAYOF + ";this.lvFwBad=lvFwBad;this.journeyGameEnd=journeyGameEnd", ctx);
  return { ctx, store };
}
const FEN = "4k4/9/4P4/9/9/9/9/9/9/R3K4";
function game(o) {
  const { ctx, store } = load(o.src || LEG);
  store.jPending = { id: "b2h35", game: "g1", lvp: { goal: "win", limit: 30, step: 1, rule: { finishWith: { piece: "P", ...(o.starOnly ? { starOnly: true } : {}), msg: "必須用兵將死。" } } } };
  const mv = o.pawn ? { f: 22, t: 13, by: "r" } : { f: 81, t: 72, by: "r" };
  const st = { id: "g1", human: "r", journey: "b2h35", start: FEN, moves: [mv], result: { w: o.lose ? "b" : "r", why: "將死" } };
  return { ctx, store, st };
}
test("用俥將死（規定用兵）：結算前、journeyGameEnd 清掉 jPending 之後，lvFwBad 都說用錯子", () => {
  const g = game({});
  assert.equal(g.ctx.lvFwBad(g.st), true, "結算前（棋盤層特效那時）");
  g.ctx.journeyGameEnd(g.st); assert.equal(g.store.jPending, null, "重現條件：jPending 已清掉");
  assert.equal(g.ctx.lvFwBad(g.st), true, "結算後（08b 結果段放動畫那時）");
  assert.equal(g.ctx.lvFwBad({ ...g.st, id: "g2" }), false, "別盤不受影響");
});
test("不擋的照舊：用兵將死、只影響三星的 starOnly、輸了、一般對局", () => {
  for (const o of [{ pawn: true }, { starOnly: true }, { lose: true }]) { const g = game(o); assert.equal(g.ctx.lvFwBad(g.st), false, JSON.stringify(o)); g.ctx.journeyGameEnd(g.st); assert.equal(g.ctx.lvFwBad(g.st), false, JSON.stringify(o) + " 結算後") }
  const g = game({}); g.store.jPending = null; assert.equal(g.ctx.lvFwBad(g.st), false, "沒有關卡紀錄");
});
test("〔原始碼〕08b：結果段的 killFx、棋盤層特效都先問 lvFwBad；原本釘住的字串不動（用錯子時 k＝-1，後面照舊不放）", () => {
  assert.ok(B8.includes('k=typeof lvFwBad==="function"&&lvFwBad(st)?-1:st.board.indexOf(loser==="r"?"K":"k");if(k>=0&&!(typeof bhMateFx==="function"&&bhMateFx(st,k))){MODAL_HOLD'), "結果段 killFx");
  assert.ok(B8.includes('check:st.check,fx:!(st.result&&typeof lvFwBad==="function"&&lvFwBad(st))};'), "棋盤層特效");
  assert.ok(B8.includes('if(st.result.w&&/將死|困斃/.test(st.result.why||"")&&!(typeof blzSkip==="function"&&blzSkip("killFx"))){const loser='), "test-blitz、test-premove-online3d 釘住的字串");
});
test("〔原始碼〕08b 石桌往事結算：用錯子將死不開「你贏了！」，改開「這一步沒過」；英文有對應", () => {
  const A = 'if(win&&typeof lvFwBad==="function"&&lvFwBad(st)){modal(`<div class="em">🎴</div><h2>這一步沒過</h2>';
  assert.equal(B8.split(A).length, 2, "結算視窗那一句");
  assert.ok(B8.indexOf(A) < B8.indexOf('        const NR=parkNpcOf(st);'), "在一般「你贏了！」視窗之前");
  const I = rd("xiangqi-db/m/07i18n.js");
  for (const k of ["這一步沒過", "最後一將用錯了子，這一步不算過。"]) assert.ok(I.includes('"' + k + '":"'), "英文：" + k);
});
test("改壞驗證：journeyGameEnd 不記這盤代號，結算後又放絕殺", () => {
  const A = "    if(fwBad)LV_FWBAD=String(st.id);\n";
  assert.equal(LEG.split(A).length, 2, "改後的寫法要找得到");
  const g = game({ src: LEG.replace(A, "") }); g.ctx.journeyGameEnd(g.st);
  const r = g.ctx.lvFwBad(g.st); console.log("  改壞：拿掉記代號 → 結算後 lvFwBad＝" + r); assert.equal(r, false);
});
