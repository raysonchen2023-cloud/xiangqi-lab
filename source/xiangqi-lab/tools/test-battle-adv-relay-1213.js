/* 古戰場改版第 2 期（12/13）：07-legend.js relay 自由段的「每步判定」掛鉤（g.watch）接上 07g-battle.js 的 btg2Watch。
   用真的 core.js 走子、真的 07-legend.js jStepsB2 relay、真的 07g 第 2 期程式在 vm 跑；引擎用假的（電腦照規則挑一步、裁判照劇本回分數）：
   ① 優勢判勝：裁判連兩次 +700 → 敵軍潰退、完勝、出「繼續」；② 走滿步數只有 +100 → 兩軍相持、這一段重來；
   ③ 殿後：電腦吃掉護送子 → 這一段重來；藍框一直標出護送子和目標格；④ 殿後撐滿、最後 −300 → 殿後成功、小勝；⑤ 沒有 watch 的自由段（守城）行為不變；
   ⑥ 中斷接續：存檔帶判定狀態（護送子位置、連續次數、最後評分），接回來照舊；⑦ 改壞驗證：拿掉「電腦走完也告訴判定」，③要抓不到。
   用法 node source/run-tests.js test-battle-adv-relay-1213.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "..");
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(ROOT, "core.js")].find((f) => fs.existsSync(f));
const XQ = require(CORE);
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const LEG = M("07-legend.js"), G7 = M("07g-battle.js");
const cut = (s, a, b, keepEnd) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, keepEnd ? j + b.length : j) };
const RET = "return{judge,audit,simul,arrange,relay,duet,tapPt,place,grad}}";
const legSrc = (L) => [cut(L, "const B2_CN=", "\n"), cut(L, "function jStepsB2(X){", RET, 1), cut(L, "function lvBoard(", "\n/* ")].join("\n");
const G2 = cut(G7, "/* ---------- 古戰場改版第 2 期", "/* ---------- 第 2 期到這裡");
const tick = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 1)) };   // relay 開頭用 setTimeout，要用計時器等（只用 setImmediate 會比它先跑完）

function rig(o) {
  const els = {}, ctx = { cps: (o.cps || []).slice(), board: null, tap: null, acts: null, fail: null, si: null };
  const el = (q) => els[q] || (els[q] = { textContent: "", innerHTML: "", insertAdjacentHTML() { } });
  const x = vm.createContext({
    window: { XQCore: XQ }, console, Object, Array, JSON, Math, String, Promise, Set, Map, isFinite,
    setTimeout: (f) => setTimeout(f, 0), esc: (s) => String(s), vibrate() { }, diffNow: () => o.diff || 1, btgEn: () => false,
    actionBar: (box, items) => { ctx.acts = items },
    b2Eng: async (b, turn) => { const L = XQ.legal(b, turn); if (!L.length) return null;
      const hit = o.hunt != null && L.find(([, t]) => t === ctx.guardSq()); if (hit) return { f: hit[0], t: hit[1] };
      const q = L.find(([, t]) => !b[t]) || L[0]; return { f: q[0], t: q[1] } },
    XQEngine: { search: async () => { const v = ctx.cps.shift(); return v == null ? { nopv: true, lines: [] } : { lines: [{ v, mate: null }] } } },
    b2EvalBar: () => ""
  });
  vm.runInContext((o.leg || legSrc(LEG)) + "\n" + G2, x);
  const v = { isConnected: true, querySelector: (q) => el(q) };
  const X = { v, bd: { draw: (b, op) => { ctx.board = b; ctx.opts = op } }, boardPage() { }, stop() { }, next: () => { ctx.next = true }, failCard: (m) => { ctx.fail = m },
    miss() { }, useHint() { }, setTap: (f) => { ctx.tap = f }, siSet: (s) => { ctx.si = JSON.parse(JSON.stringify(s)) }, siGet: () => o.resume || null };
  ctx.W = o.watch ? vm.runInContext(`btg2Watch(${JSON.stringify(o.watch.mode)},${JSON.stringify(o.watch.cfg)},"r",null)`, x) : null;
  ctx.guardSq = () => ctx.W ? ctx.W.S.guard : -1;
  const seg = { who: "you", name: "你", n: o.n, keep: o.keep || [], opp: { ai: 3 }, ...(ctx.W ? { watch: ctx.W } : {}) };
  ctx.run = () => vm.runInContext("jStepsB2", x)(X).relay({ start: { fen: o.fen || XQ.START, turn: o.turn || "r" }, human: "r", segs: [seg] });
  ctx.stat = () => el("#stat").textContent;
  /* 玩家走一步：避開護送子，挑一步不吃子的合法著 */
  ctx.my = async () => { assert.ok(ctx.tap, "輪到你走時要能點"); const L = XQ.legal(ctx.board, "r").filter(([f]) => f !== ctx.guardSq()); const q = L.find(([, t]) => !ctx.board[t]) || L[0]; ctx.tap(q[0]); ctx.tap(q[1]); await tick() };
  return ctx;
}
const RFEN = (g) => `r3k4/9/9/9/9/9/${g}/9/9/3K5 b`;   // 黑車 a9、黑將 e9、紅帥 d0；g＝第 3 行（紅兵＝護送子）

test("優勢判勝：裁判連兩次 +700 → 敵軍潰退、第 2 步＝完勝，出「繼續」", async () => {
  const c = rig({ n: 4, cps: [700, 700], watch: { mode: "adv", cfg: { n: 4, depth: 10 } } }); c.run(); await tick();
  await c.my(); assert.equal(c.W.S.end, null); await c.my();
  assert.equal(c.W.S.end, "win"); assert.equal(c.W.S.g, 3); assert.match(c.stat(), /敵軍潰退/); assert.equal(c.fail, null); assert.equal(c.acts && c.acts[0][0], "next");
});
test("優勢判勝：走滿步數最後只有 +100 → 兩軍相持、這一段重來", async () => {
  const c = rig({ n: 2, cps: [100, 100], watch: { mode: "adv", cfg: { n: 2, depth: 10 } } }); c.run(); await tick();
  await c.my(); await c.my(); assert.equal(c.W.S.end, null, "重來後判定狀態歸零"); assert.match(c.fail || "", /相持/);
});
test("殿後：電腦吃掉護送子 → 這一段重來", async () => {
  const g = XQ.parseSq("a3"), c = rig({ n: 4, hunt: 1, fen: RFEN("P8"), turn: "b", cps: [-400, -400, -400, -400], watch: { mode: "rear", cfg: { n: 4, guard: g, goal: -1, depth: 10 } } });
  c.run(); await tick(); assert.match(c.fail || "", /護送的子被吃了/);
});
test("殿後：撐滿 2 步、最後 −300 → 殿後成功、小勝", async () => {
  const g = XQ.parseSq("i3"), c = rig({ n: 2, fen: RFEN("8P"), turn: "b", cps: [-300, -300], watch: { mode: "rear", cfg: { n: 2, guard: g, goal: -1, depth: 10 } } });
  c.run(); await tick(); await c.my(); await c.my();
  assert.equal(c.fail, null, String(c.fail)); assert.deepEqual([c.W.S.end, c.W.S.g, c.W.S.why], ["win", 2, "held"]); assert.match(c.stat(), /殿後成功/);
});
test("殿後：棋盤一直用藍框標出護送子和目標格（走子、選子之後也在）", async () => {
  const g = XQ.parseSq("i3"), goal = XQ.parseSq("i5"), c = rig({ n: 4, fen: RFEN("8P"), turn: "b", cps: [-300, -300, -300], watch: { mode: "rear", cfg: { n: 4, guard: g, goal, depth: 10 } } });
  c.run(); await tick(); assert.deepEqual([...(c.opts.hint || [])].sort(), [g, goal].sort(), "電腦走完、輪到你時要框出來");
  const L = XQ.legal(c.board, "r").find(([f]) => f !== g); c.tap(L[0]); assert.ok((c.opts.hint || []).includes(g) && c.opts.sel === L[0], "選子時也要在");
  c.tap(L[1]); await tick(); assert.ok((c.opts.hint || []).includes(g), "走完、電腦回應後也要在");
});
test("沒有 watch 的自由段（守城）行為不變：走滿步數＝這一段撐過了", async () => {
  const c = rig({ n: 1 }); c.run(); await tick(); await c.my(); assert.equal(c.fail, null); assert.match(c.stat(), /這一段撐過了/);
});
test("中斷接續：存檔帶判定狀態，接回來照舊", async () => {
  const c = rig({ n: 4, cps: [700], watch: { mode: "adv", cfg: { n: 4, depth: 10 } } }); c.run(); await tick(); await c.my();
  const fr = c.si && c.si.fr; assert.ok(fr && fr.w, "自由段存檔要帶 w"); assert.deepEqual([fr.n, fr.w.s, fr.w.l], [1, 1, 700]);
  const d = rig({ n: 4, cps: [700], resume: c.si, watch: { mode: "adv", cfg: { n: 4, depth: 10 } } }); d.run(); await tick();
  assert.deepEqual([d.W.S.n, d.W.S.streak, d.W.S.last], [1, 1, 700], "接回來步數、連續次數、最後評分都還在"); await d.my(); assert.equal(d.W.S.end, "win", "接回來再一次 +700 就算連兩次");
});
test("改壞驗證：拿掉「電腦走完也告訴判定」，護送子被吃就抓不到", async () => {
  const a = 'if(W&&W.feed){const E=W.feed({t:"move",f:m.f,to:m.t,mine:false});if(E)return wend(E)}';
  assert.ok(LEG.includes(a), "改壞的那段要在"); const bad = LEG.replace(a, "");
  const g = XQ.parseSq("a3"), c = rig({ leg: legSrc(bad), n: 4, hunt: 1, fen: RFEN("P8"), turn: "b", cps: [-400, -400], watch: { mode: "rear", cfg: { n: 4, guard: g, goal: -1, depth: 10 } } });
  c.run(); await tick(); assert.equal(c.fail, null, "改壞版不該抓到護送子被吃");
});
