// 12/17 W478（PA007）石桌往事第一集第 30 回「賈半步的殘局」第 2 步（puzzle 兩題）：這一回玩家執黑（「這次你坐在攤主那邊，執黑」、
//   「紅方每試一種殺法，你都要找出唯一的解救」），資料卻是 turn:"r"、line:[紅方試殺, 黑方解]，玩家要替紅方走俥一平六、傌九退七，
//   真正的解（士5退4、象5進3）被程式自動走掉。
//   修法（只改 07-legend.js；data/park-legend.json 跟發布走，發布時照 output/release-data/W498_W478_park-legend_patch.md 改）：
//   LV_FIX1.h30 在載入時把紅方試殺放進 auto（自動走），line 只留黑方的解；puzzle() 有 auto 時把最後一手自動走的著法亮出來（last）。
// 驗法：vm 跑 07-legend.js 原文（jLevel 裡的 puzzle()、lvBoard、lvSq、LV_FIX1、lvFix），真的 core.js、真的第 30 回資料，替身點棋盤。
// 用法：node source/run-tests.js test-legend-jia-puzzle-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "xiangqi-lab", "site", "data", "park-legend.json"), "utf8"));
const G30 = DATA.chapters[29].game;

function code(src) {
  const L = src.split("\n"), at = (p) => { const i = L.findIndex((x) => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
  const iP = at("  function puzzle(st){"), iQ = at("  /* ---- 對局");
  const iF = at("const LV_FIX1="), iG = at("function lvFix(");
  return ["let onTap=null;", L.slice(iP, iQ).join("\n"), L.slice(at("function lvBoard("), at("function lvBoard(") + 2).join("\n"), L[at("const lvSq=")], L[at("const prevOwn=")],
    L.slice(iF, iG + 1).join("\n"), L[at("function lvWinAlt(")], L[at("const LV_WIN_TX=")]].join("\n");
}
/* 跑第 30 回第 2 步：taps＝玩家每題要點的兩格（選子、落點）；回傳每題開始時的狀態列、解出幾題、有沒有過這一步 */
function run(src, taps) {
  const C = C0, els = {}, out = { stat: [], last: [], miss: 0, next: 0, fail: "" }; let acts = [];
  const mk = () => ({ textContent: "", innerHTML: "", style: {}, classList: { toggle() {}, add() {}, remove() {} }, append() {}, after() {} });
  const v = { isConnected: true, querySelector: (q) => els[q] || (els[q] = mk()), querySelectorAll: () => [] };
  const ctx = { console, Math, JSON, window: { XQCore: C }, store: { get: (k, d) => d, set() {} }, esc: String, vibrate() {}, toast() {}, setTimeout,
    v, bd: { draw: (b, o) => out.last.push(o && o.last) }, boardPage() {}, siGet: () => null, siSet() {}, stop() {}, R: { hint: false }, save() {}, hintLabel: () => "提示", useHint: () => null,
    next: () => out.next++, failCard: (m) => { out.fail = m }, miss: () => out.miss++, actionBar: (el, a) => { acts = a }, stuckNudge() {}, STUCK_N: 3 };
  vm.createContext(ctx); vm.runInContext(code(src) + ";this.F={puzzle,lvFix,tap:x=>onTap&&onTap(x)}", ctx);
  const G = ctx.F.lvFix({ id: "h30", n: 30 }, G30), st = G.steps[1];
  ctx.F.puzzle(st);
  for (const [a, b] of taps) {
    out.stat.push(els["#stat"].textContent);
    ctx.F.tap(C.parseSq(a)); ctx.F.tap(C.parseSq(b));
    const nx = acts.find((x) => x[0] === "next"); if (!nx) break; nx[3]();
  }
  out.G = G; return out;
}
const BLACK = [["e8", "d9"], ["e7", "c5"]];

test("第 30 回第 2 步：載入時紅方試殺放進 auto，line 只留黑方的解", () => {
  const C = C0, G = run(LEG, []).G, it = G.steps[1].items;
  assert.deepEqual(it.map((x) => [...x.auto]), [["i9d9"], ["a6c5"]]);
  assert.deepEqual(it.map((x) => [...x.line]), [["e8d9"], ["e7c5"]]);
  assert.equal(G30.steps[1].items[0].line.length, 2, "不改到快取的原始資料");
  for (const x of it) {   /* 走完 auto 輪到黑方、黑方被將軍，line 那一步合法而且解掉將軍 */
    let b = C.parseFen(x.start.fen); const [f, t] = [C.parseSq(x.auto[0].slice(0, 2)), C.parseSq(x.auto[0].slice(2))]; b = C.make(b, f, t);
    assert.ok(C.inCheck(b, "b"));
    const u = x.line[0], m = [C.parseSq(u.slice(0, 2)), C.parseSq(u.slice(2))];
    assert.ok(C.legal(b, "b").some(([p, q]) => p === m[0] && q === m[1]), "黑方的解合法：" + u);
    assert.ok(!C.inCheck(C.make(b, m[0], m[1]), "b"), "走完解掉將軍：" + u);
  }
});

test("玩家執黑解兩題：狀態列寫黑方走、亮出紅方剛試的那一手，點士5退4、象5進3 都算解出、這一步過關", () => {
  const C = C0, r = run(LEG, BLACK);
  assert.deepEqual(r.stat, ["第 1／2 題・黑方走", "第 2／2 題・黑方走"]);
  const L0 = r.last[0];
  assert.ok(L0 && L0.f === C.parseSq("i9") && L0.t === C.parseSq("d9"), "第 1 題一開始就亮出俥一平六");
  assert.equal(r.miss, 0); assert.equal(r.next, 1, "兩題都解出＝這一步過"); assert.equal(r.fail, "");
});

test("資料已經改好（items 本來就有 auto）：lvFix 不再動", () => {
  const ctx = { console, JSON, window: { XQCore: C0 } }; vm.createContext(ctx);
  const L = LEG.split("\n"), at = (p) => L.findIndex((x) => x.startsWith(p));
  vm.runInContext([L[at("const prevOwn=")], L.slice(at("const LV_FIX1="), at("function lvFix(") + 1).join("\n")].join("\n") + ";this.f=lvFix", ctx);
  const G1 = ctx.f({ id: "h30", n: 30 }, G30), G2 = ctx.f({ id: "h30", n: 30 }, G1);
  assert.equal(JSON.stringify(G2), JSON.stringify(G1));
});

test("改壞驗證：拿掉 LV_FIX1 的 h30（資料沒改時就是 main 版），玩家變成紅方、點黑方的解不會過", () => {
  const a = "h30:G=>{";
  assert.equal(LEG.split(a).length, 2, "改壞點要剛好出現一次");
  const bad = LEG.replace(a, "h30x:G=>{");
  console.log("改壞：LV_FIX1 的 h30 改名，載入第 30 回不再把紅方試殺放進 auto");
  const r = run(bad, BLACK);
  assert.equal(r.stat[0], "第 1／2 題・紅方走", "main 版要玩家替紅方走");
  assert.equal(r.next, 0, "點黑方的解過不了");
});
