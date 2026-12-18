// 12/18 W346（玩法盤查 PA090）07-legend.js 兩個步驟類型沒讀資料裡的設定：
//   ①兩手一方 duet() 沒讀 st.undo：第二集第 33 回第 3 步 undo＝1，走錯一步收不回來，只能輸掉整盤重下。
//   ②接香 relay() 沒讀 st.timer：第二集第 20 回兩關 timer＝90，沒有香、沒有時間限制（說明寫有香）。
//   修法：duet 輪到你走時出「悔棋（剩 N）」鈕，退回你上一步之前（連同後面搭檔、對手走的），最多 st.undo 次；
//         relay 自由段輪到你走就點一炷 st.timer 秒的香，燒完記一次「慢了」並替你走一步。
// 驗法：照 test-duet-incense-race-1216b.js，把 07-legend.js 的 B2_CN、b2Eng、jStepsB2、lvBoard 原文放進 vm；引擎用固定挑步的替身、香條用手動觸發的替身、計時縮成 1/10。
// 用法：node source/run-tests.js test-duet-undo-relay-timer-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
function code(src) {
  const L = src.split("\n"), at = (p) => { const i = L.findIndex((x) => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
  const iB = at("const B2_CN="), iE = at("async function b2Eng("), iS = at("function jStepsB2("), iT = at("/* 三星的機器判定"), iL = at("function lvBoard(");
  return [L[iB], L.slice(iE, iE + 5).join("\n"), L.slice(iS, iT).join("\n"), L.slice(iL, iL + 3).join("\n")].join("\n");
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function rig(src) {
  const C = Object.assign({}, C0, { pickMove: (r) => r.best });
  const el = () => ({ textContent: "", innerHTML: "", style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: () => el(), querySelectorAll: () => [], append() {}, prepend() {}, after() {}, insertAdjacentHTML() {}, remove() {}, isConnected: true });
  const R = { incCb: null, onTap: null, inc: null, acts: [], draws: [], log: [], incN: 0 };
  const v = { isConnected: true, querySelector: () => el(), querySelectorAll: () => [] };
  const ctx = { console, Promise, Math, Date, window: { XQCore: C }, XQCore: C, esc: (s) => String(s), vibrate() {}, toast: (t) => R.log.push("toast:" + t), actionBar: (h, a) => { R.acts = a || [] }, stuckNudge() {}, STUCK_N: 3, gradBuddy: () => ({}), gradCss() {}, gradFx() {},
    setTimeout: (f, ms) => setTimeout(f, (+ms || 0) / 10),
    XQEngine: { search: async ({ fen }) => { const [b, t] = fen.split(" "), bd = C.parseFen(b), side = t === "b" ? "b" : "r", Lg = C.legal(bd, side); if (!Lg.length) throw new Error("no move"); const [f, to] = Lg[side === "b" ? Lg.length - 1 : Lg.length >> 1], mv = C.iccs(f, to); return { best: mv, lines: [{ mv, pv: [mv] }] } } },
    lvIncense: (host, sec, done) => { R.incN++; R.sec = sec; R.incCb = done; return { stop() { R.incCb = null } } } };
  vm.createContext(ctx); vm.runInContext(code(src) + ";this.jStepsB2=jStepsB2", ctx);
  const bd = { draw(b) { const fen = C.fen(b, "r").split(" ")[0]; if (!R.draws.length || R.draws[R.draws.length - 1] !== fen) R.draws.push(fen) } };
  const X = { v, bd, boardPage() {}, stop() { if (R.inc) { R.inc.stop(); R.inc = null } R.onTap = null }, next() { R.log.push("next") }, miss: (w) => R.log.push("miss:" + (w || "")), failCard: (m) => R.log.push("fail:" + m), setTap: (f) => { R.onTap = f }, setInc: (i) => { R.inc = i }, useHint() {}, flag: (k, x) => R.log.push("flag:" + k + "=" + x), sflag() {}, siGet: () => null, siSet() {} };
  R.S = ctx.jStepsB2(X); R.C = C; R.v = v; R.cur = () => R.draws[R.draws.length - 1];
  return R;
}
const waitFor = async (fn, what) => { for (let i = 0; i < 300; i++) { if (fn()) return; await sleep(10) } assert.fail("等不到：" + what) };
/* 第二集第 33 回第 3 步的設定（chapters[32].game.steps[2]），say 拿掉 */
const DUET = { t: "duet", say: "", start: { fen: "2rk1a1r1/4a4/1c4C2/p7p/7c1/3p2p2/Pn4P1P/R5N2/4C2R1/2BAKAB2", turn: "b" }, side: "b", partner: { name: "白映紅", ai: 5, first: false }, opp: { name: "朱晉楨", ai: 6 }, limit: 0, timer: 0, goal: "win", sync: { star: 12 }, undo: 1 };
async function duet(src) {
  const R = rig(src); R.S.duet(JSON.parse(JSON.stringify(DUET)));
  await waitFor(() => R.onTap, "第一次輪到玩家");
  const btn0 = R.acts.find((a) => a[0] === "undo");
  const before = R.cur(), C = R.C, b = C.parseFen(before), [f, t] = C.legal(b, "b")[0];
  R.onTap(f); await sleep(5); R.onTap(t);
  await waitFor(() => R.onTap && R.cur() !== before && R.draws.length >= 3, "玩家走完、對手回完一步");
  const after = R.cur(), btn = R.acts.find((a) => a[0] === "undo");
  if (btn) { btn[3](); await sleep(80) }
  const back = R.cur(), btn2 = R.acts.find((a) => a[0] === "undo");
  R.v.isConnected = false;
  return { btn0: !!btn0, btn: btn && btn[2], back, before, after, btn2: !!btn2, log: R.log };
}
test("兩手一方 undo＝1：一開始沒東西可悔；走一步後出「悔棋（剩 1）」，按下回到走之前的局面，用完就不再出", async () => {
  const r = await duet(LEG);
  assert.equal(r.btn0, false, "還沒走就沒有悔棋鈕");
  assert.equal(r.btn, "悔棋（剩 1）");
  assert.notEqual(r.after, r.before);
  assert.equal(r.back, r.before, "悔棋回到玩家走之前的局面（連同對手接著走的）");
  assert.equal(r.btn2, false, "只有一次，用完不再出");
  assert.ok(r.log.includes("flag:undo=1"), "記下用了悔棋");
});
/* 第二集第 20 回第 1 關的設定（chapters[19].game.steps[0]），say 拿掉 */
const RELAY = { t: "relay", say: "", start: { fen: "3a1kb2/7P1/4b2Cr/9/N8/2cR5/7p1/9/9/3K5", turn: "r" }, human: "r", lastSq: "d4", timer: 90, segs: [{ who: "you", mode: "free", n: 6 }] };
async function relay(src) {
  const R = rig(src); R.S.relay(JSON.parse(JSON.stringify(RELAY)));
  await waitFor(() => R.onTap, "輪到玩家");
  await sleep(30);
  const lit = !!R.incCb, sec = R.sec, before = R.cur();
  if (R.incCb) { R.incCb(); await waitFor(() => R.cur() !== before, "香燒完替走一步") }
  const moved = R.cur() !== before, C = R.C;
  const redMoved = moved && C.legal(C.parseFen(before), "r").some(([a, z]) => C.fen(C.make(C.parseFen(before), a, z), "r").split(" ")[0] === R.draws[R.draws.indexOf(before) + 1]);
  R.v.isConnected = false;
  return { lit, sec, redMoved, log: R.log };
}
test("接香 timer＝90：輪到你走就點一炷 90 秒的香；燒完記一次「慢了」，替你走一步紅棋", async () => {
  const r = await relay(LEG);
  assert.equal(r.lit, true, "輪到你走時有香"); assert.equal(r.sec, 90);
  assert.ok(r.log.includes("miss:慢了"));
  assert.equal(r.redMoved, true, "替你走的是紅方的合法一步");
});
test("改壞驗證：duet 不讀 undo、relay 不點香", async () => {
  const U = "const UN=Math.max(0,+st.undo||0),hist=[];", T = "frv();stat(`第 ${si+1} 段・你走（${n}／${n0} 步）`);icArm()};";
  for (const a of [U, T]) assert.equal(LEG.split(a).length, 2, "改後的寫法要剛好一處：" + a);
  const d = await duet(LEG.replace(U, "const UN=0,hist=[];"));
  const r = await relay(LEG.replace(T, "frv();stat(`第 ${si+1} 段・你走（${n}／${n0} 步）`)};"));
  console.log("  改壞後：duet 悔棋鈕＝" + (d.btn || "沒有") + "；relay 有香＝" + r.lit);
  assert.equal(d.btn, undefined); assert.equal(r.lit, false);
});
