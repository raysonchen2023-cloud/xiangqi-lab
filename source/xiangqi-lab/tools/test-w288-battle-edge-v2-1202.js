/* W288①（12/2 子代理核對屬實，P3）：W202（#355）之前的程式，重進同一場、選對時用 Math.min 把 miss 壓成 0，舊存檔的 miss 不可信，會被當成「第一次就選對」→ 只會變簡單。
   修法：W202 起寫入的紀錄帶 v:2，battleEdge 只認 v:2；沒帶 v 的舊紀錄不加不減。用真的 data/canju/battles2.json 跑 07g-battle.js（載入方式同 test-w202-plan-edge-1201）。
   用法 node --test xiangqi-lab/tools/test-w288-battle-edge-v2-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json"))) || path.join(__dirname, "..", "site");
const B = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "battles2.json"), "utf8"));
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const SRC = M("07g-battle.js"), CJ = M("07c-canju.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const CODE = [cut(SRC, "const battleNumKey=", "const battleTitleOf=").replace(/const battleTitleOf=[\s\S]*/, ""), cut(SRC, "const battleMode=", "\n"), cut(SRC, "const BATTLE_PLAN_OK=", "/* 打完這一場"),
  cut(SRC, "function battleHoldCfg", "const battleKeepTxt="), cut(SRC, "function battleCouncil(", "/* 殘局題的開局")].join("\n");
const FLAG = Object.values(B.eras).flat().filter((c) => c.flag), mode = (c) => (c.play && c.play.t) || "puzzle";

function load(save) {
  const mem = { ...(save || {}) }, drawn = [];
  const x = vm.createContext({
    D: 3, diffNow: () => x.D, BTL_Y_ON: true, BTL_NUM: (q) => /^\d+$/.test(String(q)), store: { get: (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d, set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    esc: (s) => String(s == null ? "" : s), setTop() { }, setTabs() { }, vibrate() { }, battleMig() { }, battlePicks: () => Promise.resolve(), battleFight() { }, battleCouncilPos: () => null,
    battleStartPos: (BB, k, i, c) => ({ b: x.battleOddsCfg && mode(c) === "odds" ? x.battleOddsCfg(BB, c).rm.join() : "hold", flip: false }), Board: () => ({ svg: {}, draw: (b) => drawn.push(b) }), console, Date, Promise, Math, JSON
  });
  vm.runInContext(CODE, x); x.mem = mem; x.drawn = drawn; x.x = (js) => vm.runInContext(js, x); return x;
}
const era = (c) => c.id.replace(/_\d+$/, "");
const plan = (c, o) => ({ battlePlan: { [era(c)]: { [c.id]: o } } });
/* 假畫面：記按鈕的 onclick，按第 j 個選項 */
async function council(x, c) {
  const btn = c.flag.opts.map((o, j) => ({ dataset: { o: String(j) }, disabled: false, classList: { remove() { } } })), rp = { innerHTML: "", querySelector: () => ({}), scrollIntoView() { } };
  const v = { className: "", innerHTML: "", isConnected: true, querySelector: (q) => q === "#btRp" ? rp : q === "#btCB" ? { append() { } } : null, querySelectorAll: () => btn };
  x.battleCouncil(v, era(c), 0, c, B); await new Promise((r) => setTimeout(r, 0)); return { v, rp, pick: (ok, n) => btn[c.flag.opts.map((o, j) => j).filter((j) => !!c.flag.opts[j].ok === ok)[n || 0]].onclick() };
}
const cfg = (x, c) => mode(c) === "hold" ? x.x("battleHoldCfg") : x.x("battleOddsCfg");

test("沒帶 v 的舊紀錄（W202 之前寫的）：miss 0／1／2 都不加不減，也不顯示「第一次就選對」", () => {
  for (const c of FLAG) { const pz = mode(c) === "puzzle", r0 = pz ? null : cfg(load(), c)(B, c);
    for (const miss of [0, 1, 2]) { const x = load(plan(c, { at: 1, miss })); assert.equal(x.x("battleEdge")(c), 0, c.id + " miss " + miss);
      if (!pz) assert.deepEqual(JSON.stringify(cfg(x, c)(B, c)), JSON.stringify(r0), c.id); assert.equal(x.x("battleEdgeTxt")(c, B), "") } }
});

test("對照組：帶 v:2 的紀錄照 W202 規則（0＝+1、2＝-1）", () => {
  const c = FLAG.find((q) => mode(q) !== "puzzle");
  assert.equal(load(plan(c, { at: 1, miss: 0, v: 2 })).x("battleEdge")(c), 1);
  assert.equal(load(plan(c, { at: 1, miss: 2, v: 2 })).x("battleEdge")(c), -1);
  assert.equal(load(plan(c, { at: 1, miss: 0, v: 1 })).x("battleEdge")(c), 0, "別的版本號不算");
});

test("實際選對寫入的新紀錄帶 v:2；舊紀錄重選只更新 last，不補 v（舊的 miss 照樣不可信）", async () => {
  const c = FLAG.find((q) => mode(q) === "odds");
  { const x = load(), p = await council(x, c); p.pick(true); const E = x.mem.battlePlan[era(c)][c.id]; assert.equal(E.v, 2); assert.equal(E.miss, 0); assert.equal(x.x("battleEdge")(c), 1) }
  { const x = load(plan(c, { at: 1, miss: 0 })), p = await council(x, c); p.pick(true); const E = x.mem.battlePlan[era(c)][c.id]; assert.equal(E.v, undefined); assert.ok(E.last > 0); assert.equal(x.x("battleEdge")(c), 0) }
});
