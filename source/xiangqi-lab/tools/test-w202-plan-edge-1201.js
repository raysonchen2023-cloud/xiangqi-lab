/* W202（外部審核第 16 項；12/1 開發者選單）：古戰場軍師三策「第幾次選對」決定開局優勢，守城、讓子五個難度都不同。
   用真的 data/canju/battles2.json 跑 07g-battle.js 的 battleHoldCfg／battleOddsCfg／battleEdge，再用假畫面實際跑 battleCouncil 選錯、選對；
   07c-canju.js 的送提示抽出 hint／acts 判斷實跑。
   用法 node --test xiangqi-lab/tools/test-w202-plan-edge-1201.js */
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
const plan = (c, o) => ({ battlePlan: { [era(c)]: { [c.id]: o && typeof o === "object" && "miss" in o && !("v" in o) ? { ...o, v: 2 } : o } } });   /* W288①：W202 起寫入的紀錄帶 v:2；沒帶 v 的舊紀錄另由 test-w288-battle-edge-v2-1202 鎖 */
/* 假畫面：記按鈕的 onclick，按第 j 個選項 */
async function council(x, c) {
  const btn = c.flag.opts.map((o, j) => ({ dataset: { o: String(j) }, disabled: false, classList: { remove() { } } })), rp = { innerHTML: "", querySelector: () => ({}), scrollIntoView() { } };
  const v = { className: "", innerHTML: "", isConnected: true, querySelector: (q) => q === "#btRp" ? rp : q === "#btCB" ? { append() { } } : null, querySelectorAll: () => btn };
  x.battleCouncil(v, era(c), 0, c, B); await new Promise((r) => setTimeout(r, 0)); return { v, rp, pick: (ok, n) => btn[c.flag.opts.map((o, j) => j).filter((j) => !!c.flag.opts[j].ok === ok)[n || 0]].onclick() };
}
const cfg = (x, c) => mode(c) === "hold" ? x.x("battleHoldCfg") : x.x("battleOddsCfg");

test("守城 53 場、讓子 24 場：沒有軍師加成時，五個難度的設定都不同", () => {
  const x = load(); let h = 0, o = 0;
  for (const c of Object.values(B.eras).flat()) { const m = mode(c); if (m === "puzzle") continue; m === "hold" ? h++ : o++;
    const s = new Set(); for (let d = 1; d <= 5; d++) { x.D = d; const r = cfg(x, c)(B, c); s.add(m === "hold" ? r.n + "/" + r.ai : [...r.rm].sort() + "/" + r.lv) }
    assert.equal(s.size, 5, c.id + " 五檔有重複") }
  assert.equal(h, 53); assert.equal(o, 24);
});

test("19 場旗艦 × 五檔 × 第一、二、三次選對：讓子電腦 -1／照舊／+1 級（第 1 級改還一個兵），守城 -2／照舊／+2 步，換難度仍然都不同", () => {
  assert.equal(FLAG.length, 19); const N = { puzzle: 0, odds: 0, hold: 0 };
  for (const c of FLAG) { const m = mode(c); N[m]++; if (m === "puzzle") continue; const base = load(), sig = { 0: new Set(), 1: new Set(), 2: new Set() };
    for (let d = 1; d <= 5; d++) { base.D = d; const r0 = cfg(base, c)(B, c);
      for (const miss of [0, 1, 2]) { const x = load(plan(c, { at: 1, miss })); x.D = d; const r = cfg(x, c)(B, c), e = miss === 0 ? 1 : miss === 2 ? -1 : 0;
        if (m === "hold") { assert.equal(r.n, r0.n - 2 * e, c.id + " 難度 " + d + " miss " + miss); assert.equal(r.ai, r0.ai); assert.equal(r.fen, r0.fen) }
        else if (e > 0 && r0.lv === 1) { assert.equal(r.lv, 1); assert.equal(r.rm.length, r0.rm.length - 1, c.id + " 還一個兵"); assert.ok(r0.rm.filter((q) => !r.rm.includes(q)).every((q) => /^[acegi]3$/.test(q))); assert.match(r.cut, /一個兵/) }
        else { assert.equal(r.lv, r0.lv - e, c.id + " 難度 " + d + " miss " + miss); assert.deepEqual([...r.rm], [...r0.rm]) }
        sig[miss].add(m === "hold" ? r.n + "/" + r.ai : [...r.rm].sort() + "/" + r.lv) } }
    for (const q of [0, 1, 2]) assert.equal(sig[q].size, 5, c.id + " miss " + q + " 五檔有重複") }
  assert.deepEqual(N, { puzzle: 12, odds: 4, hold: 3 });
});

test("舊存檔（沒有 miss、空的、壞的）和不是旗艦的場次：照原樣", () => {
  const c = FLAG.find((q) => mode(q) === "odds"), x0 = load(), r0 = cfg(x0, c)(B, c);
  for (const o of [{ at: 1 }, null, 7, { at: 1, miss: "x" }]) { const x = load(plan(c, o)); assert.equal(cfg(x, c)(B, c).lv, r0.lv); assert.equal(x.x("battleEdgeTxt")(c, B), "") }
  const n = Object.values(B.eras).flat().find((q) => mode(q) === "odds" && !q.flag), x = load(plan(n, { at: 1, miss: 0 })); assert.equal(x.x("battleEdge")(n), 0);
});

test("實際選：第一次就選對記 0；選錯一次、兩次記 1、2；離開再回來選錯次數不歸零；之後重選不改第一次的結果", async () => {
  for (const c of [FLAG.find((q) => mode(q) === "odds"), FLAG.find((q) => mode(q) === "hold"), FLAG.find((q) => mode(q) === "puzzle")]) {
    for (const w of [0, 1, 2]) { const x = load(), p = await council(x, c); for (let j = 0; j < w; j++) p.pick(false, j);
      assert.equal(x.mem.battlePlan, undefined); p.pick(true);
      assert.equal(x.mem.battlePlan[era(c)][c.id].miss, w, c.id); assert.equal(p.rp.innerHTML.includes("第一次就選對"), w === 0); assert.equal(p.rp.innerHTML.includes("錯過時機"), w === 2 && mode(c) !== "puzzle") }
    { const x = load(); (await council(x, c)).pick(false, 0); const p2 = await council(x, c); p2.pick(true); assert.equal(x.mem.battlePlan[era(c)][c.id].miss, 1, "離開再回來不歸零") }
    { const x = load(plan(c, { at: 1, miss: 2 })), p = await council(x, c); p.pick(true); const E = x.mem.battlePlan[era(c)][c.id]; assert.equal(E.miss, 2, "重選不改"); assert.ok(E.last > 0);
      const y = load(plan(c, { at: 1, miss: 0 })), q = await council(y, c); assert.ok(q.v.innerHTML.includes("第一次就選對")); assert.ok(q.v.innerHTML.includes("btSkip")) }
  }
});

test("讓子場第 1 級還一個兵：選完重畫開局棋盤", async () => {
  const c = FLAG.find((q) => mode(q) === "odds"), x = load(); x.D = 1; const p = await council(x, c); p.pick(true);
  assert.equal(x.drawn.length, 2); assert.notEqual(x.drawn[0], x.drawn[1]); assert.ok(p.rp.innerHTML.includes("還你一個兵"));
});

test("〔混合〕殘局題送 1 次提示：不花提示棋、不算用了提示棋；只送一次；沒有優勢就照舊扣", () => {
  const body = cut(CJ, "  const gift=()=>", "  /* 卡關主動提示"), bat = cut(SRC, "return{id:pk[i],rk:\"cjRunB\"", "head:P=>"); assert.ok(bat.includes("gift:battleEdge(c)>0"));
  const go = (XM, n) => { const x = vm.createContext({ XM, R: { hl: 1, path: [], hm: 0 }, used: 0, busy: false, node: {}, step: 0, me: "r", P: {}, hk: null, key: () => "a0a1", sq: () => [0, 1], cjSx() { }, save() { }, acts() { }, draw() { }, note() { }, stat() { }, toast() { }, cjTask: () => "", hintTxt: () => "", hintInfo: () => ({ full: false }), useHint: () => { x.used++; return { full: false } }, Math });
    vm.runInContext(body, x); for (let j = 0; j < n; j++) vm.runInContext("hint()", x); return x };
  let x = go({ gift: true }, 1); assert.equal(x.used, 0); assert.ok(!x.R.hintUsed); assert.equal(x.R.gift, 1); assert.equal(x.R.hl, 2);
  x = go({ gift: true }, 2); assert.equal(x.used, 1); assert.equal(x.R.hintUsed, true);
  x = go({ gift: false }, 1); assert.equal(x.used, 1); assert.equal(x.R.hintUsed, true); assert.equal(x.R.gift, undefined);
  x = go(null, 1); assert.equal(x.used, 1);
  assert.ok(/perfect=!R\.ans&&R\.mist===0&&!R\.hintUsed&&!R\.gift/.test(CJ), "用了軍師提示不算完美");
});
