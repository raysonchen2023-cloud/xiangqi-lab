// 12/13 玩法盤查 PA068（P1）、PA070、PA072、PA073：有指定起始局面或特殊規則的關卡，下到一半按「＋ 新局 → ⚔ 重下這一盤」
//   （守中宮輸了按結果視窗「再下一盤 ›」也一樣），以前開出來的是執紅的標準開局、預設級數，下贏了卻照代號記成這一關過了。
//   修法（m/07-legend.js）：jStart 開新局時把開局參數和 jPending 多帶的標記（lvp、jhg）記成 jRedo；jRedo(st) 照原樣重開，
//   沒辦法安全重開的回 null（畫面不給這顆鍵）；章回棋路對局步驟的盤沒帶 lvp＝不算過關。08b 的兩顆按鈕都改走 jRedo。
// 驗法：真的 local.js（對局伺服器）＋畫面端原文（05b、07-legend、07gxd、07gx、07z9c、黑洞類）放進 vm，假引擎（不回著法，電腦一直在想）。
//   每種關卡照原入口開局 → 按重下 → 比對：送給 /play/new 的開局參數一樣（只差航行難度 dx）、局面／執哪一方／級數／塔防規則一樣、jPending 標記一樣、是新的一盤。
// 改壞驗證：最後一組把修正一處一處拿掉（印出改了哪裡），對應的檢查都要紅。
// 用法：node source/run-tests.js test-redo-keep-level-1213.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const MDIR = "xiangqi-db/m/";
const FILES = ["05b-save.js", "07-legend.js", "07gxd-daily.js", "07gx-galaxy.js", "07z9c-screen.js", "07bh-blackhole.js", "07bht-td.js", "07bhtl-tdlearn.js", "07bhg-gatesiege.js", "07sg2-siege2.js"];
const SRC = Object.fromEntries(FILES.map((f) => [f, rd(MDIR + f)]));
const EXP = ["jStart", "jRedo", "jStages", "jStars", "journeyGameEnd", "gxdOmenGo", "gxStart", "jhScrGuardStart", "jhScrGuardOf", "JH_SCR_GUARD", "bhtdStart", "bhtdRaid", "gsvStart", "bhtlStart", "gxdDate"];
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞的目標要剛好出現一次：" + a.slice(0, 60)); return s.replace(a, () => b) };

/* 沙盒的計時器：縮短等待；10 秒以上的（引擎逾時重試等）不跑；unref＝測完不會被一直在想的電腦、重畫迴圈拖住不結束 */
function later(fn, ms, cap) { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, Math.min(+ms || 0, cap)); if (t && t.unref) t.unref(); return t }
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); return {} }, delete(k) { data.delete(k); return {} } }; t.objectStore = () => st; setImmediate(() => setImmediate(() => t.oncomplete && t.oncomplete())); return t } }; r.onsuccess && r.onsuccess() }); return r } } }
/* 對局伺服器：真的 local.js；引擎永遠在想（不回著法），所以開局後的局面就是起始局面 */
function server() {
  const m = new Map(), ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON,
    setTimeout: (fn, ms) => later(fn, ms, 2), clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k), key: (i) => [...m.keys()][i] ?? null, get length() { return m.size } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: (s) => Buffer.from(s, "base64").toString("binary"),
    XQEngine: { ready: true, search: () => new Promise(() => {}), abort() {} } };
  ctx.window = ctx; ctx.self = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(LOCAL, ctx);
  return { ctx, api: async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b))) };
}
/* 畫面端：m/*.js 原文接在一起放進 with(G)；沒載到的全域給「什麼都吞」的假物件 */
function stub(name) { const f = function () { return undefined }; return new Proxy(f, { get: (t, k) => k === Symbol.toPrimitive ? () => "" : k === "then" ? undefined : k === "length" ? 0 : k === "name" ? name : stub(name + "." + String(k)), apply: () => undefined, construct: () => ({}) }) }
function boot(patch, init) {
  const S = server(), mem = new Map(Object.entries(init || {}).map(([k, v]) => [k, JSON.stringify(v)])), news = [], toasts = [];
  const store = { get: (k, d) => (mem.has(k) ? JSON.parse(mem.get(k)) : d), set: (k, v) => { mem.set(k, JSON.stringify(v)) } };
  const mkEl = () => ({ textContent: "", innerHTML: "", style: { setProperty() {} }, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {}, contains: () => false }, append() {}, prepend() {}, remove() {}, setAttribute() {}, getAttribute: () => null, addEventListener() {}, insertAdjacentHTML() {}, querySelector: () => null, querySelectorAll: () => [] });
  const base = { console: { log() {}, warn() {}, error() {} }, Math, JSON, Date, Promise, Object, Array, String, Number, Boolean, RegExp, Error, Map, Set, Symbol, parseInt, parseFloat, isNaN, isFinite, Intl, encodeURIComponent, decodeURIComponent, undefined: undefined, NaN: NaN, Infinity: Infinity,
    setTimeout: (f, ms) => later(f, ms, 3), clearTimeout, setInterval: () => 0, clearInterval() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true, requestAnimationFrame: (f) => later(f, 1, 1), cancelAnimationFrame() {},
    Event: class { constructor(t) { this.type = t } },
    store, location: { hash: "#/journey/play" }, toast: (t) => { toasts.push(String(t)) }, modal() {}, sheet() {}, closeSheet() {}, esc: (s) => String(s == null ? "" : s), vibrate() {}, stillHere: (ms, fn, ok) => { try { if (!ok || ok()) fn() } catch (e) {} },
    api: (u, b) => { if (u === "/play/new") news.push(JSON.parse(JSON.stringify(b || {}))); return S.api(u, b) }, XQCore: C,
    navKey: () => "/journey/play", DEVMODE: () => false, parkNpcLv: () => 3, bhLevel: () => 8, shipDocked: () => new Array(9).fill(1), jhL: (a) => a, addXP() {}, jPlayOk: () => false, opPlay() {}, opVol() {},
    document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: () => mkEl(), head: mkEl(), body: mkEl(), documentElement: mkEl(), addEventListener() {}, hidden: false } };
  base.window = base; base.globalThis = base;
  const G = new Proxy(base, { has: () => true, get: (t, k) => { if (k === Symbol.unscopables) return undefined; if (k in t) return t[k]; if (typeof k === "symbol") return undefined; return stub(String(k)) }, set: (t, k, v) => { t[k] = v; return true } });
  const code = "with(G){" + FILES.map((f) => (patch && patch[f] ? patch[f](SRC[f]) : SRC[f])).join("\n;\n") + "\n;OUT({" + EXP.map((n) => `get ${n}(){return typeof ${n}==="undefined"?undefined:${n}}`).join(",") + "})}";
  let X = null; base.OUT = (o) => { X = o }; const c = { G }; vm.createContext(c); vm.runInContext(code, c);
  /* 黑洞塔防：local.js 開局帶 td 時用 window.XQ_TD（07bht-td.js 定的那一份，07sg2／07bhg 會再包一層） */
  Object.defineProperty(S.ctx, "XQ_TD", { get: () => base.XQ_TD, configurable: true });
  return { X, S, store, news, toasts };
}
const tick = (ms) => new Promise((r) => setTimeout(r, ms || 30));
const noDx = (b) => { const o = JSON.parse(JSON.stringify(b)); delete o.dx; return o };
const jp = (E) => E.store.get("jPending", null);
const ext = (P) => { const o = {}; for (const k of Object.keys(P || {})) if (k !== "id" && k !== "game") o[k] = P[k]; if (o.lvp) delete o.lvp.inc; return o };

/* 共用：照原入口開局（start）→ 輪到自己就先走一手（模擬下到一半）→ 按重下（jRedo）→ 比對。res＝先認輸再按（結果視窗的「再下一盤」） */
async function redoSame(E, start, opt) {
  opt = opt || {};
  await start(E.X); await tick(60);
  let g0 = await E.S.api("/play/state");
  assert.ok(g0.journey, "照原入口開不了局");
  const b0 = E.news[E.news.length - 1], P0 = jp(E);
  assert.equal(P0 && P0.game, g0.id, "開局後 jPending 指著這一盤");
  if (g0.turn === g0.human && g0.legal && g0.legal.length) { await E.S.api("/play/move", { f: g0.legal[0][0], t: g0.legal[0][1] }); await tick(20); g0 = await E.S.api("/play/state") }   /* 下到一半：輪到自己就先走一手 */
  if (opt.forget) E.store.set("jRedo", null);   /* 模擬重新整理：開法紀錄不在 */
  if (opt.res) { g0 = await E.S.api("/play/resign", {}); E.X.journeyGameEnd(g0) }
  const n0 = E.news.length, rf = E.X.jRedo(g0);
  if (opt.none) { assert.equal(rf, null, "這一盤不該給重下鍵（照標準開局會被記成這一關）"); return }
  assert.equal(typeof rf, "function", "要有重下鍵");
  await rf(); await tick(80);
  const g1 = await E.S.api("/play/state"), b1 = E.news[E.news.length - 1], P1 = jp(E);
  assert.equal(E.news.length, n0 + 1, "重下要開一盤新的");
  assert.ok(!g1.result && !g1.moves.some((m) => m.by === g1.human), "是新的一盤（還沒分出勝負、自己還沒走）");
  assert.equal(g1.journey, g0.journey, "同一關的代號");
  assert.deepEqual(noDx(b1), noDx(b0), "送給 /play/new 的開局參數要一樣（指定局面、執哪一方、級數、讓子、塔防設定）");
  assert.equal(g1.start || "", g0.start || "", "起始局面一樣（不是標準開局）");
  assert.equal(g1.human, g0.human, "執哪一方一樣");
  assert.equal(g1.level, g0.level, "電腦級數一樣");
  assert.equal(!!g1.td, !!g0.td, "塔防規則一樣");
  assert.ok(P1 && P1.game === g1.id && P1.id === g1.journey, "jPending 指著新的一盤");
  if (!opt.res) assert.deepEqual(ext(P1), ext(P0), "jPending 多帶的標記（lvp、jhg）一樣");
  return { g0, g1, P0, P1 };
}

/* ---------- 章回棋路對局步驟（PA068）：照關卡頁「開始對局」（07-legend.js jLevel play() 的 jStart 參數與回呼） ---------- */
const H07 = { human: "b", goal: "survive", limit: 30, ai: 2, start: { fen: "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C4NC1/9/RNBAKAB1R", turn: "r" }, step: 2 };
const lvStart = (st, id) => (X) => X.jStart(id, { human: st.human === "b" ? "b" : "r", level: Math.max(1, Math.min(8, st.ai || 3)), journey: id, lv: { fen: st.start.fen, turn: st.start.turn, remove: [], noPerpetual: false } }, () => {
  const P = X.__store.get("jPending", null); if (P) { P.lvp = { goal: st.goal, limit: st.limit, timer: 0, blind: false, opp: null, step: st.step, rule: null, inc: { k: "x" } }; X.__store.set("jPending", P) } }, true);
function lvBoot(patch) { const E = boot(patch, { diff: 2, xp: 0 }); E.X.__store = E.store; return E }

test("章回棋路對局步驟（第 7 回：執黑、指定局面、撐過 30 步）下到一半重下：同一局面、執黑、同一級、jPending 仍帶 lvp", async () => {
  const E = lvBoot(), id = E.X.jStages()[6].id;
  const r = await redoSame(E, lvStart(H07, id));
  assert.equal(r.g1.start, H07.start.fen); assert.equal(r.g1.human, "b");
  assert.equal(r.P1.lvp.step, 2); assert.equal(r.P1.lvp.goal, "survive"); assert.equal(r.P1.lvp.inc, undefined, "上一盤的一炷香進度不帶");
});
test("章回棋路對局步驟：開法紀錄不在（重新整理過）或已分出勝負，不給重下鍵，不會退回標準開局", async () => {
  { const E = lvBoot(), id = E.X.jStages()[6].id; await redoSame(E, lvStart(H07, id), { forget: true, none: true }) }
  { const E = lvBoot(), id = E.X.jStages()[2].id; await redoSame(E, lvStart({ ...H07, human: "r", goal: "win", limit: 10, ai: 6, start: { fen: "4k4/4a4/5P3/9/9/9/9/9/9/3K5", turn: "r" }, step: 0 }, id), { res: true, none: true }) }
});
test("章回棋路對局步驟：沒帶 lvp 的盤（標準開局）下贏，不算整回過關、不收子", async () => {
  const E = lvBoot(), s = E.X.jStages()[6];
  await E.X.jStart(s.id, { human: "r", level: 6, journey: s.id }, () => {}, true); await tick(40);
  const g = await E.S.api("/play/state"), mv = Array.from({ length: 30 }, (_, i) => ({ f: 0, t: 1, by: i % 2 ? "b" : "r" }));
  E.X.journeyGameEnd({ ...g, result: { w: g.human, why: "將死" }, moves: mv });
  assert.equal(E.X.jStars()[s.id] || 0, 0, "這一回不能收子");
  assert.ok(E.toasts.some((t) => t.includes("不算過關")), "要說這盤不算：" + E.toasts.join("｜"));
});

/* ---------- 今日異象／自由擺陣（PA070） ---------- */
/* 12/14：日期原本寫死 2026-12-13，過了那天 gxdAgain 會當成「今天的異象換了」改開觀星臺面板（沙盒沒有那顆鈕就報錯），main 從 12/14 起紅燈 → 改用遊戲自己的 gxdDate() 拿「今天」 */
const OMEN = (X) => ({ date: X.gxdDate(), fen: "2bakab2/9/ccc1cc1c1/p1p1p1p1p/9/9/P1PR1RP1P/B7B/4A4/R1BAKABN1 w", title: "今日異象：測試" });
test("今日異象下到一半重下：還是今天的異象陣容、同一級", async () => {
  const E = boot(null, { diff: 2, xp: 0 });
  const r = await redoSame(E, (X) => X.gxdOmenGo(OMEN(X)));
  assert.equal(r.g1.journey, "gxd:" + E.X.gxdDate()); assert.ok(String(r.g1.start).startsWith("2bakab2/9/ccc1cc1c1"), "起始局面是異象：" + r.g1.start);
});
test("今日異象：開法紀錄不在時改走觀星臺自己的重開（gxdAgain），還是同一個陣容", async () => {
  const E = boot(null, { diff: 2, xp: 0 });
  const r = await redoSame(E, (X) => X.gxdOmenGo(OMEN(X)), { forget: true });
  assert.ok(String(r.g1.start).startsWith("2bakab2/9/ccc1cc1c1"));
});

/* ---------- 十三星系（PA073）：紫淵（指定局面）、權星（讓雙車）、第十四顆（執黑、電腦照你的開局走） ---------- */
const GX9 = ["ziyuan", "taisu", "tianyuan", "yaoguang", "kaiyang", "yuxiu", "quanxing", "gouchen", "beichen"];
const gxInit = (id) => { const seal = {}; for (const k of GX9) { if (k === id) break; seal[k] = { at: 1, n: 1, t: 1 } } if (id === "mirror") for (const k of GX9) seal[k] = { at: 1, n: 1, t: 1 }; return { diff: 2, xp: 0, bhCount: 1, gxSeal: seal } };
for (const id of ["ziyuan", "quanxing", "mirror"]) test(`十三星系「${id}」下到一半重下：同一個起始局面／讓子／執哪一方`, async () => {
  const E = boot(null, gxInit(id));
  const r = await redoSame(E, (X) => X.gxStart(id, false, "std"));
  assert.equal(r.g1.journey, "gx:" + id);
  if (id === "mirror") assert.equal(r.g1.human, "b", "第十四顆執黑");
  else assert.notEqual(r.g1.start || "", "", "不是標準開局");
});
test("十三星系：開法紀錄不在時改走星系自己的重開（gxStart(id,true)），還是同一個局面", async () => {
  const E = boot(null, gxInit("ziyuan"));
  const r = await redoSame(E, (X) => X.gxStart("ziyuan", false, "std"), { forget: true });
  assert.notEqual(r.g1.start || "", "");
});

/* ---------- 屏風馬門・雙馬守中宮（PA072）：下到一半重下、輸了按結果視窗「再下一盤 ›」、重新整理過 ---------- */
for (const [nm, opt] of [["下到一半重下", {}], ["認輸後按「再下一盤 ›」", { res: true }], ["開法紀錄不在時（重新整理過）", { forget: true }]]) test(`守中宮${nm}：中炮過河車對屏風馬的局面、執黑、jPending 帶 jhg（會判守住）`, async () => {
  const E = boot(null, { diff: 2, xp: 0 });
  const r = await redoSame(E, (X) => X.jhScrGuardStart(), opt);
  assert.equal(r.g1.start, E.X.JH_SCR_GUARD.fen); assert.equal(r.g1.human, "b");
  assert.deepEqual(r.P1.jhg, { limit: E.X.JH_SCR_GUARD.limit }); assert.ok(E.X.jhScrGuardOf(r.g1), "新的一盤是守中宮盤");
});

/* ---------- 黑洞類（PA073）：陣地戰第 1 關、星淵急襲、星門圍城、陣地戰教學 ---------- */
const BH = {
  "黑洞陣地戰第 1 關（bh:td1）": [{}, (X) => X.bhtdStart(1, "classic", true, [], "go")],
  "星淵急襲（bh:rd）": [{ bhtd: { c: { 1: { w: 1 } }, sk: {} } }, (X) => X.bhtdRaid("classic", true, [])],
  "星門圍城（bh:gs31）": [{}, (X) => X.gsvStart(31, "classic", true, null, false, 0, 1)],
  "陣地戰教學（bh:tl）": [{}, (X) => X.bhtlStart("classic", true)],
};
for (const [nm, [init, go]] of Object.entries(BH)) test(`${nm}下到一半重下：同一關的局面與塔防規則；重新整理過就不給重下鍵`, async () => {
  { const E = boot(null, { diff: 2, xp: 0, cpuLevel: 2, ...init }); const r = await redoSame(E, go); assert.ok(r.g1.td, "要帶塔防規則"); assert.notEqual(r.g1.start || "", "", "不是標準開局") }
  { const E = boot(null, { diff: 2, xp: 0, cpuLevel: 2, ...init }); await redoSame(E, go, { forget: true, none: true }) }
});

/* ---------- 一般的盤照舊（不受影響） ---------- */
test("一般的盤照舊：黑洞星樞棋局（bh:classic）、園子重下還是同一位對手的標準開局（jAgain）", async () => {
  const E = lvBoot();
  for (const [j, b] of [["bh:classic", { human: "r", lx: 8, journey: "bh:classic" }], ["park", { human: "r", level: 3, journey: "park" }]]) {
    await E.X.jStart(j, b, () => {}, true); await tick(40);
    const g = await E.S.api("/play/state"), n0 = E.news.length, rf = E.X.jRedo(g);
    assert.equal(typeof rf, "function", j + " 要有重下鍵"); await rf(); await tick(60);
    const g1 = await E.S.api("/play/state");
    assert.equal(E.news.length, n0 + 1); assert.equal(g1.journey, j); assert.equal(g1.start || "", "", j + " 照舊是標準開局"); assert.equal(g1.level, g.level, j + " 同一級");
  }
});

/* ---------- 08b 的兩顆按鈕接到 jRedo ---------- */
const CG = rd(MDIR + "08b-cpugame.js");
function wiring(cg) {
  const a = cg.indexOf("function jNewSheet(){"), b = cg.indexOf("\n  function ", a + 10), ns = cg.slice(a, b);
  assert.ok(a > 0 && b > a, "找不到 jNewSheet");
  assert.match(ns, /rdo=jRedo\(st\)/, "新局選單用 jRedo 決定重下");
  assert.match(ns, /\["⚔ 重下這一盤",\(\)=>\{shownResult=null;sel=-1;jRedoRun\(rdo\)\}\]/, "「⚔ 重下這一盤」走 jRedo");
  assert.ok(!/jAgain\(st\)|jPlay\(s0,true\)/.test(ns), "新局選單不再直接叫 jAgain／jPlay");
  const r = cg.indexOf('if(MODE==="journey"){const j=st.journey,s0=jFindStage(j);'), r2 = cg.indexOf('"res");return}', cg.indexOf("return again?resBtns(again,bk):resBtns(bk)", r)), rs = cg.slice(r, r2);
  assert.ok(r > 0 && r2 > r, "找不到石桌往事的結果視窗");
  assert.match(rs, /rdo=jRedo\(st\),again=rdo\?/, "結果視窗的再下一盤用 jRedo，沒有就不給");
  assert.ok(!/jAgain\(st\)|jPlay\(s0,true\)/.test(rs), "結果視窗不再直接叫 jAgain／jPlay");
}
test("〔原始碼〕08b 新局選單「⚔ 重下這一盤」、石桌往事結果視窗「再下一盤 ›」都走 jRedo；沒有重下就不給這顆鍵", () => { wiring(CG) });

/* ---------- 改壞驗證：把修正一處一處拿掉，對應的檢查要紅 ---------- */
const MUT = [
  ["jStart 不記開法（拿掉 jRedoKeep）", { "07-legend.js": (s) => swap(s, "go(true);jRedoKeep(id,b,s.id,go)}", "go(true)}") }, (P) => redoSame(lvBoot(P), lvStart(H07, "h07"))],
  ["jRedo 退回舊做法（一律 jAgain 標準開局）", { "07-legend.js": (s) => swap(s, "function jRedo(st){if(!st)return null;", "function jRedo(st){return()=>jAgain(st);") }, (P) => redoSame(boot(P, { diff: 2, xp: 0 }), (X) => X.jhScrGuardStart())],
  ["jRedoGo 不補 jPending 標記、也不叫原本的回呼", { "07-legend.js": (s) => swap(s, "if(typeof base===\"function\")return base(fresh);location.hash", "location.hash").replace("let ch=false;for(const k of Object.keys(x))", "let ch=false;for(const k of [])") }, (P) => redoSame(boot(P, { diff: 2, xp: 0 }), (X) => X.jhScrGuardStart())],
  ["守中宮的重開不帶 force（重新整理過時接著舊盤，不是重下）", { "07z9c-screen.js": (s) => swap(s, "},500)},!!force)}", "},500)})}") }, (P) => redoSame(boot(P, { diff: 2, xp: 0 }), (X) => X.jhScrGuardStart(), { forget: true })],
  ["黑洞類沒有開法紀錄時退回標準開局", { "07-legend.js": (s) => swap(s, "if(j===\"jh:guard:screen\"&&typeof jhScrGuardStart===\"function\")return()=>jhScrGuardStart(true);\n    return null}", "if(j===\"jh:guard:screen\"&&typeof jhScrGuardStart===\"function\")return()=>jhScrGuardStart(true);\n    return()=>jAgain(st)}") }, (P) => redoSame(boot(P, { diff: 2, xp: 0, cpuLevel: 2 }), BH["黑洞陣地戰第 1 關（bh:td1）"][1], { forget: true, none: true })],
  ["結算拿掉對局步驟的保險（標準開局下贏照樣收子）", { "07-legend.js": (s) => swap(s, "if(s.t===\"lv\"){stillHere(", "if(false){stillHere(") }, async (P) => {
    const E = lvBoot(P), s = E.X.jStages()[6]; await E.X.jStart(s.id, { human: "r", level: 6, journey: s.id }, () => {}, true); await tick(40);
    const g = await E.S.api("/play/state"); E.X.journeyGameEnd({ ...g, result: { w: g.human, why: "將死" }, moves: Array.from({ length: 30 }, (_, i) => ({ f: 0, t: 1, by: i % 2 ? "b" : "r" })) });
    assert.equal(E.X.jStars()[s.id] || 0, 0) }],
];
for (const [nm, patch, run] of MUT) test("改壞驗證：" + nm + " → 要被抓到", async () => {
  console.log("  改壞：" + nm + "（改 " + Object.keys(patch).join("、") + "）");
  for (const [f, fn] of Object.entries(patch)) assert.notEqual(fn(SRC[f]), SRC[f], "改壞要真的改到 " + f);   /* 改壞點不存在時 swap 會在這裡紅，不會被當成「抓到」 */
  await run(null);   /* 對照組：沒改壞的原文要過 */
  await assert.rejects(() => Promise.resolve().then(() => run(patch)), "改壞了卻沒被抓到：" + nm);
});
test("〔原始碼〕改壞驗證：08b 新局選單改回舊的 jPlay／jAgain → 接線檢查要紅", () => {
  const bad = swap(CG, "[...(rdo?[[\"⚔ 重下這一盤\",()=>{shownResult=null;sel=-1;jRedoRun(rdo)}]]:[]),", "[[\"⚔ 重下這一盤\",()=>{shownResult=null;sel=-1;if(s0)jPlay(s0,true);else jAgain(st).then(render).catch(e=>toast(e.message))}],");
  console.log("  改壞：08b jNewSheet 的重下鍵改回 if(s0)jPlay(s0,true);else jAgain(st)");
  assert.throws(() => wiring(bad));
});
