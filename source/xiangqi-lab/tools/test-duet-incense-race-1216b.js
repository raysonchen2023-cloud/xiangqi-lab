// 12/16 W487（PA035）第二集第 11 回「兩手一方」（duet，限時 25 秒）：香燒完的那一秒玩家剛好落子，程式替走的那一步也照樣落下，同一方連走兩步、盤面走樣。
//   根因：07-legend.js duet() 的香燒完回呼先 await b2Eng（至少 0.9～1.3 秒）才落子，這段時間沒有鎖棋盤，回來也不看盤面是不是還是原來那個。
//   修法：香燒完當場 busy＋X.setTap(null)；替走的一步回來時盤面變了就作廢。
// 驗法：照盤查重現腳本（duet-race.js）的做法，把 07-legend.js 的 B2_CN、b2Eng、jStepsB2、lvBoard 原文放進 vm，
//   引擎用固定挑步的替身、香條用手動觸發的替身、計時縮成 1/10；香燒完後 20 毫秒玩家點一步，逐次核對每一次盤面變動都是「輪到的那一方」的合法一步。
// 用法：node source/run-tests.js test-duet-incense-race-1216b.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
/* 第二集第 11 回第 2 步（data/park-legend2.json chapters[10].game.steps[1]）的設定 */
const STEP = { t: "duet", say: "", start: null, side: "r", partner: { name: "白映紅", ai: 5, first: true }, opp: { name: "孫家雙杰", ai: 4 }, lock: ["h2e2"], limit: 80, timer: 25, goal: "win", sync: { star: 10 }, noBlockRook: true, slowLimit: 5 };
function code(src) {
  const L = src.split("\n"), at = (p) => { const i = L.findIndex((x) => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
  const iB = at("const B2_CN="), iE = at("async function b2Eng("), iS = at("function jStepsB2("), iT = at("/* 三星的機器判定"), iL = at("function lvBoard(");
  return [L[iB], L.slice(iE, iE + 5).join("\n"), L.slice(iS, iT).join("\n"), L.slice(iL, iL + 3).join("\n")].join("\n");
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function race(src) {
  const C = Object.assign({}, C0, { pickMove: (r) => r.best });
  const el = () => ({ textContent: "", innerHTML: "", style: {}, classList: { toggle() {}, add() {}, remove() {} }, querySelector: () => el(), querySelectorAll: () => [], append() {}, prepend() {}, after() {}, insertAdjacentHTML() {}, remove() {}, isConnected: true });
  let incCb = null, onTap = null, inc = null; const draws = [], log = [];
  const v = { isConnected: true, querySelector: () => el(), querySelectorAll: () => [] };
  const ctx = { console, Promise, Math, Date, window: { XQCore: C }, XQCore: C, esc: (s) => String(s), vibrate() {}, toast: (t) => log.push("toast:" + t), actionBar() {}, stuckNudge() {}, STUCK_N: 3, gradBuddy: () => ({}), gradCss() {}, gradFx() {},
    setTimeout: (f, ms) => setTimeout(f, (+ms || 0) / 10),   /* 計時縮成 1/10：b2Eng 的 0.9～1.3 秒變 90～130 毫秒 */
    XQEngine: { search: async ({ fen }, opt) => { const [b, t] = fen.split(" "), bd = C.parseFen(b), side = t === "b" ? "b" : "r", Lg = C.legal(bd, side); if (!Lg.length) throw new Error("no move");
      const L1 = C.LEVELS[0], isL1 = opt && ((L1.movetime && opt.movetime === L1.movetime) || (L1.depth && opt.depth === L1.depth)); const [f, to] = Lg[isL1 ? 0 : side === "b" ? Lg.length - 1 : Lg.length >> 1], mv = C.iccs(f, to); return { best: mv, lines: [{ mv, pv: [mv] }] } } },
    lvIncense: (host, sec, done) => { incCb = done; return { stop() { incCb = null } } } };
  vm.createContext(ctx); vm.runInContext(code(src) + ";this.jStepsB2=jStepsB2", ctx);
  const bd = { draw(b) { const fen = C.fen(b, "r").split(" ")[0]; if (!draws.length || draws[draws.length - 1].fen !== fen) draws.push({ fen, b: b.slice() }) } };
  const X = { v, bd, boardPage() {}, stop() { if (inc) { inc.stop(); inc = null } onTap = null }, next() { log.push("next") }, miss: (w) => log.push("miss:" + (w || "")), failCard: (m) => log.push("fail:" + m), setTap: (f) => { onTap = f }, setInc: (i) => { inc = i }, useHint() {}, flag() {}, sflag() {} };
  ctx.jStepsB2(X).duet(JSON.parse(JSON.stringify(STEP)));
  for (let i = 0; i < 200 && !(incCb && onTap); i++) await sleep(10);
  assert.ok(incCb && onTap, "沒等到玩家的回合");
  const b0 = draws[draws.length - 1].b, Lg = C.legal(b0, "r"), [f, t] = Lg[Lg.length - 1];
  incCb();                                         /* 香燒完 */
  await sleep(20);                                 /* 0.2 秒（縮成 20 毫秒）後玩家自己走一步 */
  const tapped = !!onTap; if (onTap) { const tp = onTap; tp(f); tp(t) }
  await sleep(1500); v.isConnected = false;         /* 讓後面的搭檔、對手都走完，再收掉 */
  let turn = "r", prev = C.parseFen(C.START), n = 0; const bad = [], nm = { r: "紅", b: "黑" };
  for (const d of draws) { const cur = d.b; if (cur.every((x, k) => x === prev[k])) continue; n++;
    const hit = (s) => C.legal(prev, s).find(([a, z]) => C.make(prev, a, z).every((x, k) => x === cur[k]));
    const m = hit(turn); if (m) { turn = turn === "r" ? "b" : "r" } else bad.push(`第 ${n} 次落子不是${nm[turn]}方的合法一步（${d.fen}）`);
    prev = cur }
  return { bad, n, tapped, log };
}

test("香燒完當場鎖住棋盤：玩家在替走算出來之前點棋不會落子，每一次盤面變動都是輪到的那一方的一步", async () => {
  const r = await race(LEG);
  assert.equal(r.tapped, false, "香燒完後棋盤要鎖住（不收點擊）");
  assert.deepEqual(r.bad, [], r.bad.join("；"));
  assert.ok(r.n >= 3, "替走的那一步和之後對手的一步都有走（實際 " + r.n + " 次落子）");
  assert.ok(r.log.includes("miss:慢了"), "照舊記一次「慢了」");
});

test("改壞驗證：拿掉香燒完的鎖（07-legend.js 改回 main 版那一句），玩家剛好落子就同一方連走兩步", async () => {
  const a = "if(busy||pos.turn!==side)return;busy=true;X.setTap(null);sel=-1;";
  assert.equal(LEG.split(a).length, 2, "改壞點要剛好出現一次");
  let bad = LEG.replace(a, "");
  bad = bad.replace("busy=false;if(!alive())return;if(m&&pos===p0&&C.legal(pos.b,pos.turn).some(([f,t])=>f===m.f&&t===m.t))", "if(m)");
  assert.notEqual(bad, LEG);
  console.log("改壞：拿掉香燒完的 busy／setTap(null) 與盤面檢查");
  const r = await race(bad);
  assert.equal(r.tapped, true);
  assert.ok(r.bad.length > 0, "改壞後應該出現不合規則的盤面變動");
});
