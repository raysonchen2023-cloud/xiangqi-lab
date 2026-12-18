// 12/18 W346（玩法盤查 PA009）勾陳・亂陣局的排法不能讓先走的一方第一步就白吃子：
//   原本 gxShuffleFen 的 90 種排法裡 72 種紅方第一步就有 +300 分以上（第二排的子跟對面同一路只隔空格，車吃車、炮隔子打車馬，淨賺一子）。
//   修法：m/07gx-galaxy.js 抽出排法後用 core 的走法產生器檢查（gxShuffleOk）：任一方第一步的吃子，照「雙方輪流用最便宜的子吃回這一格」算，
//   淨賺超過一個兵就照同一個 rnd 重抽，最多 GX_SHUFFLE_TRIES 次；都不行或沒有 core 就退回第一次抽到的排法。
// 驗法：core 用 xiangqi-referee.js 現場組（照 build-site.js 的組法）；07gx-galaxy.js 原文切出 GX_SHUFFLE_TRIES～gxShuffleRaw 放進 vm。
//   測試自己另寫一份「最便宜的子輪流吃回」來核對，不沿用被測的那一份。
// 用法：node source/run-tests.js test-gx-shuffle-fair-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const TOOLS = __dirname, LAB = path.join(TOOLS, ".."), ROOT = path.join(LAB, "..");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const REF_PATH = path.join(ROOT, "xiangqi-referee.js");
const GX = rd(path.join(ROOT, "xiangqi-db", "m", "07gx-galaxy.js"));
const BS = rd(path.join(TOOLS, "build-site.js"));
const BS_CORE = BS.slice(0, BS.indexOf('if(process.argv.includes("--core-only"))')).replace(/^#!.*\n/, "");
assert.ok(BS_CORE.length > 1000 && BS_CORE.includes("const core="), "build-site.js 找不到組 core 的那一段");
const core = new Function("require", "__dirname", "process", BS_CORE + ";return core;")(require, TOOLS, { argv: [] });
const cctx = { module: { exports: null } }; vm.createContext(cctx);
vm.runInContext(core + ";module.exports=XQCore;", cctx, { filename: "core.js" });
const C = cctx.module.exports;
function loadGx(src, withCore) {
  const i = src.indexOf("const GX_SHUFFLE_TRIES="), j = src.indexOf("\nconst gxIccs=", i);
  assert.ok(i >= 0 && j > i, "07gx-galaxy.js 找不到 GX_SHUFFLE_TRIES～gxShuffleRaw");
  const ctx = { Math, String, window: withCore ? { XQCore: C } : {} }; vm.createContext(ctx);
  vm.runInContext(src.slice(i, j) + "\nthis.X={gxShuffleFen,gxShuffleOk,gxShuffleRaw,GX_SHUFFLE_TRIES};", ctx, { filename: "07gx-galaxy.js" });
  return ctx.X;
}
const rng = seed => { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296 } };
/* 測試自己的核對：side 先走，第一步每一個吃子，雙方輪流用最便宜的子吃回這一格，算淨賺幾分（VAL：車 9、炮 4.5、馬 4、兵 1） */
const V = p => C.VAL[p.toUpperCase()];
function gainAfter(b, t, s) { const caps = C.legal(b, s).filter(([, y]) => y === t).sort((a, c) => V(b[a[0]]) - V(b[c[0]])); if (!caps.length) return 0; const f = caps[0][0]; return Math.max(0, V(b[t]) - gainAfter(C.make(b, f, t), t, C.opp(s))) }
function bestFirstGain(fen) { const b = C.parseFen(fen.split(" ")[0]); let g = 0, mv = ""; for (const s of ["r", "b"]) for (const [f, t] of C.legal(b, s)) if (b[t]) { const x = V(b[t]) - gainAfter(C.make(b, f, t), t, C.opp(s)); if (x > g) { g = x; mv = s + ":" + C.iccs(f, t) } } return { g, mv } }
const BAD = "crbakabcn/9/1r5n1/p1p1p1p1p/9/9/P1P1P1P1P/1R5N1/9/CRBAKABCN";   /* 盤查原例：b2b7 吃車，淨賺一車 */

test("盤查原例（紅 b2b7 吃車、對方吃回後再吃回淨賺一車）被擋下", () => {
  const X = loadGx(GX, true);
  assert.ok(bestFirstGain(BAD).g >= 9, "原例第一步淨賺一車");
  assert.equal(X.gxShuffleOk(BAD), false);
});
test("抽 800 次：每一種排法第一步的吃子淨賺都不超過一個兵；不同排法至少 5 種；局面合法、32 子、沒有一開局被將", () => {
  const X = loadGx(GX, true), R = rng(20261218), seen = new Set();
  for (let k = 0; k < 800; k++) {
    const f = X.gxShuffleFen(R); seen.add(f);
  }
  for (const f of seen) {
    const b = C.parseFen(f), r = bestFirstGain(f);
    assert.ok(r.g <= 1, f + " 第一步淨賺 " + r.g + "（" + r.mv + "）");
    assert.equal(b.filter(Boolean).length, 32); assert.equal(C.inCheck(b, "r"), false); assert.equal(C.inCheck(b, "b"), false);
  }
  assert.ok(seen.size >= 5, "不同排法只有 " + seen.size + " 種");
});
test("確定性：同一個種子抽出來的序列一模一樣", () => {
  const X = loadGx(GX, true), a = rng(7), b = rng(7);
  for (let k = 0; k < 50; k++) assert.equal(X.gxShuffleFen(a), X.gxShuffleFen(b));
});
test("不會無窮迴圈：rnd 一直回同一個值也會停（最多 GX_SHUFFLE_TRIES 次），都不行就退回第一次抽到的排法", () => {
  const X = loadGx(GX, true);assert.equal(X.GX_SHUFFLE_TRIES, 200);
  for (const v of [0, 0.5, 0.999]) {
    let calls = 0; const r = () => { calls++; return v };
    const f = X.gxShuffleFen(r);assert.ok(calls <= X.GX_SHUFFLE_TRIES * 5, "rnd 被叫了 " + calls + " 次");
    assert.equal(f, X.gxShuffleRaw(() => v), "退回（或就是）第一次抽到的排法");
  }
});
test("沒有 core（舊的單機頁、測試 vm）：照原本一抽就用，跟 gxShuffleRaw 同一個結果", () => {
  const X = loadGx(GX, false), a = rng(99), b = rng(99);
  for (let k = 0; k < 20; k++) assert.equal(X.gxShuffleFen(a), X.gxShuffleRaw(b));
  assert.equal(X.gxShuffleOk(BAD), true);
});
test("改壞驗證：把「淨賺超過一個兵就重抽」的門檻拿掉，抽出來的排法就有第一步白吃子的", () => {
  const NEW = "V(b[t])-see(C.make(b,f,t),t,s===\"r\"?\"b\":\"r\")>1)return false";
  assert.equal(GX.split(NEW).length, 2, "改後的寫法要剛好一處");
  const MUT = GX.replace(NEW, "V(b[t])-see(C.make(b,f,t),t,s===\"r\"?\"b\":\"r\")>99)return false");
  console.log("# 改壞：gxShuffleOk 的門檻 >1 換成 >99（等於不擋）");
  const X = loadGx(MUT, true), R = rng(20261218);let worst = 0;
  for (let k = 0; k < 300; k++) worst = Math.max(worst, bestFirstGain(X.gxShuffleFen(R)).g);
  assert.ok(worst >= 4, "改壞版應該抽得到第一步淨賺一個大子的排法（實得 " + worst + "）");
});
