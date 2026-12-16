// 12/17 W499（PA087）第二集第 33 回「白首聯枰」第 3 步（duet，玩家先走、沒有鎖定的第一步）：進到這一步時棋盤沒有重畫，
//   畫面停在上一步（猜著法）的局面卻寫「輪到你」；關掉 App 再接回來則是空棋盤，要先點一下棋盤才看得到真正的盤面。
//   根因：07-legend.js duet() 只有 mv() 會呼叫 draw()；有 lock 的回（第 11 回）靠 lock 那一步畫出來，搭檔先走的回（第 7 回）要等搭檔走完才畫，
//   玩家先走又沒有 lock 的回（第 33 回第 3 步）就一次都不畫。
//   修法：lock 走完後、開始輪流前一律先 draw() 一次。
// 驗法：照 test-duet-incense-race-1216b.js 的做法，把 07-legend.js 的 B2_CN、b2Eng、jStepsB2、lvBoard 原文放進 vm，棋盤元件換成只記錄 draw() 的替身。
// 用法：node source/run-tests.js test-duet-entry-draw-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
/* 第二集第 33 回第 3 步（data/park-legend2.json chapters[32].game.steps[2]）的設定：玩家執黑先走、沒有 lock */
const S33 = { t: "duet", say: "", start: { fen: "2rk1a1r1/4a4/1c4C2/p7p/7c1/3p2p2/Pn4P1P/R5N2/4C2R1/2BAKAB2", turn: "b" }, side: "b", partner: { name: "白映紅", ai: 5, first: false }, opp: { name: "朱晉楨", ai: 6 }, limit: 0, timer: 0, goal: "win", sync: { star: 12 }, undo: 1 };
/* 第二集第 11 回第 2 步：有 lock（對照組，原本就會畫） */
const S11 = { t: "duet", say: "", start: null, side: "r", partner: { name: "白映紅", ai: 5, first: true }, opp: { name: "孫家雙杰", ai: 4 }, lock: ["h2e2"], limit: 80, timer: 0, goal: "win", sync: { star: 10 }, noBlockRook: true };
function code(src) {
  const L = src.split("\n"), at = (p) => { const i = L.findIndex((x) => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
  const iB = at("const B2_CN="), iE = at("async function b2Eng("), iS = at("function jStepsB2("), iT = at("/* 三星的機器判定"), iL = at("function lvBoard(");
  return [L[iB], L.slice(iE, iE + 5).join("\n"), L.slice(iS, iT).join("\n"), L.slice(iL, iL + 3).join("\n")].join("\n");
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
/* 開一個 duet 步驟：回傳「進場當下（同步）畫了幾次」、「等到輪到玩家時畫了什麼」 */
async function enter(src, step) {
  const C = Object.assign({}, C0, { pickMove: (r) => r.best });
  const el = () => ({ textContent: "", innerHTML: "", style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: () => el(), querySelectorAll: () => [], append() {}, prepend() {}, after() {}, insertAdjacentHTML() {}, remove() {}, isConnected: true });
  let onTap = null; const draws = [];
  const v = { isConnected: true, querySelector: () => el(), querySelectorAll: () => [] };
  const ctx = { console, Promise, Math, Date, window: { XQCore: C }, XQCore: C, esc: (s) => String(s), vibrate() {}, toast() {}, actionBar() {}, stuckNudge() {}, STUCK_N: 3, gradBuddy: () => ({}), gradCss() {}, gradFx() {},
    setTimeout: (f, ms) => setTimeout(f, (+ms || 0) / 10),
    XQEngine: { search: async ({ fen }) => { const [b, t] = fen.split(" "), bd = C.parseFen(b), Lg = C.legal(bd, t === "b" ? "b" : "r"); if (!Lg.length) throw new Error("no move"); const mv = C.iccs(Lg[0][0], Lg[0][1]); return { best: mv, lines: [{ mv, pv: [mv] }] } } },
    lvIncense: () => ({ stop() {} }) };
  vm.createContext(ctx); vm.runInContext(code(src) + ";this.jStepsB2=jStepsB2", ctx);
  const bd = { draw(b) { draws.push(C.fen(b, "r").split(" ")[0]) } };
  const X = { v, bd, boardPage() {}, stop() { onTap = null }, next() {}, miss() {}, failCard() {}, setTap: (f) => { onTap = f }, setInc() {}, useHint() {}, flag() {}, sflag() {} };
  ctx.jStepsB2(X).duet(JSON.parse(JSON.stringify(step)));
  const sync = draws.length;
  for (let i = 0; i < 300 && !onTap; i++) await sleep(10);
  const atTurn = draws.slice();
  v.isConnected = false;
  return { sync, atTurn, tapReady: !!onTap };
}

test("第 33 回第 3 步（玩家先走、沒有 lock）：進場當下就畫出這一步指定的局面", async () => {
  const r = await enter(LEG, S33);
  assert.ok(r.tapReady, "要輪到玩家");
  assert.equal(r.sync, 1, "進場當下要畫一次（實際 " + r.sync + " 次）");
  assert.equal(r.atTurn[0], S33.start.fen, "畫的是這一步指定的局面");
  assert.equal(r.atTurn[r.atTurn.length - 1], S33.start.fen, "輪到玩家時棋盤就是指定局面，玩家還沒動");
});

test("對照：第 11 回第 2 步（有 lock）進場照舊畫出 lock 那一步後的局面", async () => {
  const r = await enter(LEG, S11);
  assert.ok(r.sync >= 1, "有 lock 的回進場要畫");
  const C = C0, b = C.make(C.parseFen(C.START), C.parseSq("h2"), C.parseSq("e2"));
  assert.equal(r.atTurn[0], C.fen(b, "r").split(" ")[0], "第一次畫的是走完 lock（h2e2）的局面");
});

test("改壞驗證：拿掉進場那一次 draw()（改回 main 版），第 33 回第 3 步進場一次都不畫", async () => {
  const a = "draw();note(st.say||\"\");lamp();setTimeout(loop,500);";
  assert.equal(LEG.split(a).length, 2, "改壞點要剛好出現一次");
  const bad = LEG.replace(a, "note(st.say||\"\");lamp();setTimeout(loop,500);");
  assert.notEqual(bad, LEG);
  console.log("改壞：拿掉 duet() 進場的 draw()");
  const r = await enter(bad, S33);
  assert.ok(r.tapReady);
  assert.equal(r.sync, 0);
  assert.equal(r.atTurn.length, 0, "改壞後輪到玩家時棋盤一次都沒畫（空棋盤／停在上一步）");
});
