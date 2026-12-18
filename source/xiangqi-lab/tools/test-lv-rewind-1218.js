// 12/18 W497 剩下的（玩法盤查 PA079）：石桌往事第二集第 35 回「第一百盤」關卡資料寫 finishWith:{piece:"P",rewind:3}，
//   說明是「用車、馬完成最後一將不算：棋盤停在將死那一刻，提示必須用兵將死，從三步前重下」；以前只做到「這一步沒過、回關卡重下」。
//   修法：07-legend.js 的 lvRewindPlan／lvRewindGo：照這一盤開局時記的開法（jRedo），退回你倒數第 3 步之前的局面重開，限步扣掉已走的步數；
//   沒有開法紀錄（重新整理過）照舊回關卡。
// 驗法：vm 跑 07-legend.js 從 lvLastPiece 到 Journey 的原文（跟 test-legend-qq-fair-1216d 同一段），jRedoRec、jStart 換成替身。
// 用法：node source/run-tests.js test-lv-rewind-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
const lines = (src) => src.split("\n");
const at = (L, p) => { const i = L.findIndex((x) => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
function endCode(src) { const L = lines(src), a = at(L, "function lvLastPiece("), b = at(L, "function Journey("); return L.slice(a, b).join("\n") }
const FEN = "4k4/9/4P4/9/9/9/9/9/9/R3K4";
/* 你（紅）走 4 步：俥 a0→a1→a2→a3→a4（最後一將用俥）；黑將 e9↔d9 來回 */
const MV = [[81, 72, "r"], [4, 3, "b"], [72, 63, "r"], [3, 4, "b"], [63, 54, "r"], [4, 3, "b"], [54, 45, "r"]].map(([f, t, by]) => ({ f, t, by }));
const B0 = { human: "r", level: 6, journey: "b2h35", lv: { fen: FEN, turn: "r", remove: [], noPerpetual: false } };
function runEnd(src, opt) {
  const store = {}, R = { id: "b2h35", k: 1, miss: 0 }, toasts = [], starts = [], loc = { hash: "#/journey/play" };
  store.jPending = { id: "b2h35", game: "g1", lvp: { goal: "win", limit: 30, step: 1, blind: true, peek: 3, inc: { k: 1, at: 5 }, rule: { finishWith: { piece: "P", rewind: 3, msg: "必須用兵將死。" } } } };
  const ctx = { console, window: { XQCore: C0 }, XQCore: C0, location: loc, store: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v } },
    jRunGet: () => R, jRunSet: () => {}, addXP() {}, stillHere: (ms, f, ok) => { if (!ok || ok()) f() }, toast: (t) => toasts.push(t), setTimeout: (f) => f(),
    jRedoRec: (st) => (opt.noRec ? null : { game: st.id, j: st.journey, b: JSON.parse(JSON.stringify(B0)), x: {} }),
    jStart: (id, b, go, force) => { starts.push({ id, b, force }); store.jPending = { id, game: "g2" }; go(true) } };
  vm.createContext(ctx); vm.runInContext(endCode(src) + ";this.journeyGameEnd=journeyGameEnd", ctx);
  const mv = opt.lastPawn ? MV.slice(0, -1).concat([{ f: 22, t: 13, by: "r" }]) : MV;
  ctx.journeyGameEnd({ id: "g1", human: "r", journey: "b2h35", start: FEN, moves: mv, result: { w: "r" } });
  return { R, toasts, starts, store, loc };
}

test("用俥完成最後一將：提示必須用兵、從 3 步前重下；新的一盤從你倒數第 3 步之前的局面開始，限步扣掉已走的 1 步", () => {
  const r = runEnd(LEG, {});
  assert.equal(r.R.k, 1, "這一步不能算過");
  assert.ok(r.toasts.some((t) => t.includes("必須用兵將死") && t.includes("從 3 步前重下")), r.toasts.join("；"));
  assert.equal(r.starts.length, 1, "要重開一盤");
  let b = C0.parseFen(FEN); for (const m of MV.slice(0, 2)) b = C0.make(b, m.f, m.t);
  const want = C0.fen(b, "r").split(" ")[0], S = r.starts[0];
  assert.equal(S.id, "b2h35"); assert.equal(S.force, true);
  assert.equal(S.b.lv.fen, want, "退回的局面"); assert.equal(S.b.lv.turn, "r"); assert.equal(JSON.stringify(S.b.lv.remove), "[]");
  assert.equal(S.b.level, 6, "對手強度照原本的開法"); assert.equal(S.b.human, "r");
  const L = r.store.jPending.lvp;
  assert.ok(L && L.rule && L.rule.finishWith.rewind === 3, "新的一盤照樣帶這一步的規則"); assert.equal(L.limit, 29); assert.equal(L.blind, true); assert.equal(L.inc, undefined, "一炷香進度不帶");
  assert.equal(r.loc.hash, "#/journey/play");
});
test("用兵將死照樣過關、不重開；沒有開法紀錄（重新整理過）照舊回關卡再試", () => {
  const g = runEnd(LEG, { lastPawn: true });
  assert.equal(g.R.k, 2); assert.equal(g.starts.length, 0);
  const n = runEnd(LEG, { noRec: true });
  assert.equal(n.R.k, 1); assert.equal(n.starts.length, 0);
  assert.ok(n.toasts.some((t) => t.includes("必須用兵將死") && t.includes("回到關卡再試一次")), n.toasts.join("；"));
});
test("走不到 3 步就用俥將死：從開局重下", () => {
  const store0 = runEnd(LEG, {}); assert.ok(store0.starts.length);
  const src = LEG;
  const L = lines(src), a = at(L, "function lvLastPiece("), b = at(L, "function Journey(");
  const ctx = { console, window: { XQCore: C0 }, store: { get: () => null, set() {} } };
  vm.createContext(ctx); vm.runInContext(L.slice(a, b).join("\n") + ";this.plan=lvRewindPlan", ctx);
  ctx.jRedoRec = () => ({ b: JSON.parse(JSON.stringify(B0)) }); ctx.jStart = () => {};
  const p = ctx.plan({ id: "g1", human: "r", start: FEN, moves: MV.slice(-3) }, { lvp: { limit: 30 } }, 3);
  assert.equal(p.k, 0); assert.equal(p.b.lv.fen, FEN); assert.equal(p.lvp.limit, 30);
});
test("改壞驗證：拿掉重開計畫（rwX 一律 null），用俥將死又只回關卡", () => {
  const A = "const rwX=fwBad?lvRewindPlan(st,P,+fw.rewind||0):null;";
  assert.equal(LEG.split(A).length, 2, "改後的寫法要找得到");
  const r = runEnd(LEG.replace(A, "const rwX=null;"), {});
  console.log("  改壞：rwX 一律 null → 重開 " + r.starts.length + " 次");
  assert.equal(r.starts.length, 0);
});
