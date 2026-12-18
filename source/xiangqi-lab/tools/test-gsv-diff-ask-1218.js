// 12/18 W346（PA049）星門圍城：同一關下到一半離開，回選關改選別的難度（或按了借將）再按出戰，以前直接接回原本那一盤，
//   難度、借將都沒照選的來，畫面也沒說明（對局代號 J＝"bh:gs"+關號不含難度，jStart 同一個代號就接著下）。
//   修法：07bhg gsvStart 給 jStart 第 5 個參數 ex＝{ask, cancel}；ask＝gsvAsk：手上那盤的難度（目前這盤 st.td.diff，收著的那盤看 jRedo 記的開法）
//   跟這次選的不一樣、或這次借了將（07sgbr SGBR_ARM 標了 go），就回要問的話；07-legend jStart 同代號時先跳「接著下原本那盤（易）／放棄，照這次選的重開／取消」。
//   一樣的難度、沒借將照舊接著下；取消＝回航記號（bhRet）照原本的。
// 驗法：vm 跑 07bhg-gatesiege、07sg2-siege2、07bhg-elite、07-legend（jSlotMsg～jRedoKeep 那一段）、07sgbr-borrow 原文；/play/state、/play/new 用最小替身（照 play-audit R3 sg2-flow.js）。
//   改壞驗證：把 gsvStart 給 jStart 的 ex 拿掉（照 main），改選難再出戰要變回「沒有視窗、接回易的那一盤」，並印出改壞後的結果。
// 用法：node source/run-tests.js test-gsv-diff-ask-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, "xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "切不到 " + a); return s.slice(i, j) };
const SRC = { gs: rd("07bhg-gatesiege.js"), s2: rd("07sg2-siege2.js"), el: rd("07bhg-elite.js"), lg: rd("07-legend.js"), br: rd("07sgbr-borrow.js"), i18n: rd("07i18n.js") };
const ALL = ["x_swordboy", "x_miaogirl", "x_spiritgirl", "x_shi", "x_shuai", "x_martialgirl", "x_bing"];
const PC = { R: "x_swordboy", N: "x_miaogirl", B: "x_spiritgirl", A: "x_shi", K: "x_shuai", C: "x_martialgirl", P: "x_bing" };

function world(joined, patch) {
  const ST = {}, toasts = [], modals = [], news = []; let gid = 0, play = { journey: null, result: null, moves: [], others: [] };
  const el = () => ({ remove() {}, addEventListener() {}, querySelector() { return null }, querySelectorAll() { return [] }, classList: { add() {}, remove() {}, toggle() {}, contains() { return false } }, style: {}, dataset: {}, append() {}, after() {}, isConnected: true, setAttribute() {} });
  const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Math, Date, Object, Array, String, Number, Promise, Set, Map,
    store: { get: (k, d) => (k in ST ? JSON.parse(ST[k]) : d), set: (k, v) => { ST[k] = JSON.stringify(v) } }, toast: (t) => toasts.push(String(t)), addXP() {}, esc: (s) => String(s), vibrate() {},
    setTimeout: () => 0, clearTimeout() {}, requestAnimationFrame() { return 0 }, sessionStorage: { getItem() { return null }, setItem() {}, removeItem() {} },
    location: { hash: "#/guanxing" }, ROUTE_N: 1, jRetTake() {}, jRetDrop() {}, jName: (j) => "星門圍城・" + j, modal: (h, btns) => { modals.push({ h: String(h), btns: btns || [] }); return null },
    ptyHas: (c) => joined.includes(c), ptyL: () => 12, ptyLook: () => "x_swordboy", PTY: { ORDER: Object.values(PC) },
    ptySquad: () => { const o = {}; for (const pc in PC) o[pc] = joined.includes(PC[pc]) ? { ck: PC[pc], L: 12 } : { ck: PC[pc], L: 6, wood: 1 }; return o },
    oscGet: () => ({}), OSC: { act: (o, c) => (c === "x_swordboy" ? "central" : "") }, rkSids: () => ["central"], rkGot() {}, rkLayers: (sid) => [{ key: "mz_" + sid }],
    api: async (p, b) => { if (p === "/play/state") return JSON.parse(JSON.stringify(play)); if (p === "/play/new") { news.push(b); const start = b.lv.fen; const P = { id: "g" + (++gid), journey: b.journey, human: b.human, start, board: C.parseFen(start), turn: "r", result: null, moves: [], pos: [], others: [] }; P.td = ctx.window.XQ_TD.boot(b.td, P, C); play = P; return P } throw new Error(p) } };
  ctx.window = { XQCore: C, XQ_TD: { boot() { throw new Error("舊塔防") } }, addEventListener() {}, dispatchEvent() {} };
  ctx.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: el, head: { append() {} }, body: el(), addEventListener() {}, dispatchEvent() {} };
  ctx.store.set("mz_central", { gong: 10 }); ctx.rkBal = (sid) => ctx.store.get("mz_" + sid, { gong: 0 }).gong || 0;
  const gs = patch ? patch(SRC.gs) : SRC.gs;
  vm.createContext(ctx);
  vm.runInContext(gs + "\n" + SRC.s2 + "\n" + SRC.el + "\n" + cut(SRC.lg, "const jRnd=", "function jRedoRec(") + "\n" + SRC.br +
    "\n;this.X={GSV,SG2G,gsvStart:(...a)=>gsvStart(...a),gsvProg,sgbrArm,arm:()=>SGBR_ARM};", ctx);
  return { ctx, X: ctx.X, ST, toasts, modals, news, get play() { return play }, set play(v) { play = v }, gong: () => ctx.rkBal("central") };
}
const tick = () => new Promise((r) => setImmediate(r));
const ask = (W) => W.modals.find((m) => /沒下完/.test(m.h));
const labels = (m) => Array.from(m.btns, (b) => b[0]);
async function click(m, i) { const f = m.btns[i][1]; if (typeof f === "function") await f(); await tick(); await tick() }
/* 第一關（序章以外的第一個主線關）用「易」開一盤、走一步離開，再用 d2 出戰 */
async function scene(d2, patch) {
  const W = world(ALL, patch), n = W.X.SG2G.ORD[0];
  W.ctx.store.set("gsv", { mv: W.X.GSV.MODE, c: { 37: { w: 1 } }, h: {}, sk: {}, g: [] });
  W.X.gsvStart(n, "han", false, null, false, 0, 1); await tick(); await tick();
  const g1 = W.play.id; assert.equal(W.play.td.diff, 1, "第一盤是易"); W.play.moves.push({ f: 0, t: 1, by: "r" });
  W.modals.length = 0; const n0 = W.news.length;
  W.X.gsvStart(n, "han", false, null, false, 0, d2); await tick(); await tick();
  return { W, n, g1, n0 };
}

test("〔行為〕同一關下到一半（易）、改選難再出戰：先問「接著下原本那盤（易）／放棄，照這次選的重開／取消」", async () => {
  const { W, g1, n0 } = await scene(3);
  const M = ask(W); assert.ok(M, "要跳詢問視窗");
  assert.match(M.h, /原本那盤是「易」；這次選的是「難」。/);
  assert.deepEqual(labels(M), ["⏳ 接著下原本那盤（易）", "放棄，照這次選的重開", "取消"]);
  assert.equal(W.news.length, n0, "還沒選之前不開新局"); assert.equal(W.play.id, g1);
});

test("〔行為〕選「放棄，照這次選的重開」＝照難開新的一盤；選「接著下」＝原本那盤（易）；取消＝不開、回航記號照原本的", async () => {
  { const { W, g1, n0 } = await scene(3); await click(ask(W), 1);
    assert.equal(W.news.length, n0 + 1, "開了新的一盤"); assert.notEqual(W.play.id, g1); assert.equal(W.play.td.diff, 3, "照新選的難"); }
  { const { W, g1, n0 } = await scene(3); await click(ask(W), 0);
    assert.equal(W.news.length, n0, "沒開新局"); assert.equal(W.play.id, g1); assert.equal(W.play.td.diff, 1); assert.equal(W.ctx.location.hash, "#/journey/play", "回到原本那盤"); }
  { const { W, g1, n0 } = await scene(3); const R0 = { k: "tang", cover: true, at: 5, first: false };
    W.ctx.store.set("bhRet", R0); W.modals.length = 0; W.X.gsvStart(W.X.SG2G.ORD[0], "han", false, null, false, 0, 3); await tick(); await tick();
    assert.equal(W.ctx.store.get("bhRet").k, "han", "問之前照舊先寫新的回航記號");
    await click(ask(W), 2); assert.equal(W.news.length, n0, "取消不開新局"); assert.equal(W.play.id, g1);
    assert.deepEqual(W.ctx.store.get("bhRet"), R0, "取消：回航記號（欠著的停靠）照原本的"); }
});

test("〔照舊〕同樣的難度再出戰：不問、直接接著下原本那盤", async () => {
  const { W, g1, n0 } = await scene(1);
  assert.equal(ask(W), undefined); assert.equal(W.news.length, n0); assert.equal(W.play.id, g1);
});

test("〔行為〕收著的那一盤（目前桌上是別種對局）：看 jRedo 記的難度，改選中也先問", async () => {
  const W = world(ALL), n = W.X.SG2G.ORD[0], J = "bh:gs" + n;
  W.ctx.store.set("gsv", { mv: W.X.GSV.MODE, c: { 37: { w: 1 } }, h: {}, sk: {}, g: [] });
  W.ctx.store.set("jRedo", { game: "g9", j: J, b: { td: { diff: 1 } }, x: {}, t: 1 });
  W.play = { id: "c1", journey: null, result: null, moves: [{ by: "r" }], others: [{ kind: "journey", journey: J, n: 4 }] };
  W.X.gsvStart(n, "han", false, null, false, 0, 2); await tick(); await tick();
  const M = ask(W); assert.ok(M, "要問"); assert.match(M.h, /原本那盤是「易」；這次選的是「中」。/);
  await click(M, 1); assert.equal(W.news.length, 1); assert.equal(W.play.td.diff, 2, "照中重開");
});

test("〔行為〕強敵關：舊盤沒借將，這次按了借將再出戰＝先問；重開才借到、扣 3 點，接著下不借不扣", async () => {
  const run = async (pick) => {
    const W = world(["x_swordboy"]), n = W.X.SG2G.ORD[4];
    W.ctx.store.set("gsv", { mv: W.X.GSV.MODE, c: Object.fromEntries([37].concat(W.X.SG2G.ORD.slice(0, 4)).map((k) => [k, { w: 1 }])), h: {}, sk: {}, g: [] });
    W.X.gsvStart(n, "han", false, null, false, 0, 2); await tick(); await tick();
    const g1 = W.play.id; assert.equal(W.play.td.bor || null, null); W.play.moves.push({ f: 0, t: 1, by: "r" }); W.modals.length = 0;
    const a = W.X.sgbrArm(n); assert.ok(a.ok, "借得到：" + JSON.stringify(a));
    W.X.gsvStart(n, "han", false, null, false, 0, 2); await tick(); await tick();
    const M = ask(W); assert.ok(M, "按了借將要問"); assert.match(M.h, /原本那盤是「中」；這次選的是「中」，還借了將。/); assert.match(M.h, /借將只算重開的那一盤/);
    await click(M, pick); return { W, g1 };
  };
  { const { W, g1 } = await run(1); assert.notEqual(W.play.id, g1); assert.ok(W.play.td.bor && W.play.td.bor.sid === "central", "重開那一盤借到弟子"); assert.equal(W.gong(), 7, "扣 3 點"); }
  { const { W, g1 } = await run(0); assert.equal(W.play.id, g1); assert.equal(W.play.td.bor || null, null); assert.equal(W.gong(), 10, "接著下不扣"); }
});

test("〔行為〕新加的字有英文（07i18n 內建字典＋句型）", () => {
  const a = SRC.i18n.indexOf("#I18N-PURE-BEGIN"), b = SRC.i18n.indexOf("/* #I18N-PURE-END */"), ctx = {};
  vm.createContext(ctx); vm.runInContext(SRC.i18n.slice(SRC.i18n.indexOf("\n", a) + 1, b) + ";this.T=i18nText", ctx);
  const CJK = /[㐀-鿿]/;
  for (const s of ["⏳ 接著下原本那盤（易）", "⏳ 接著下原本那盤", "放棄，照這次選的重開", "原本那盤是「易」；這次選的是「難」。", "原本那盤是「中」；這次選的是「中」，還借了將。", "這次選的是「難」，還借了將。", "借將只算重開的那一盤；接著下原本那盤不借將，也不扣門派貢獻。"]) {
    const t = ctx.T(s); assert.ok(t && !CJK.test(t), s + " → " + t);
  }
});

test("〔改壞驗證〕gsvStart 不給 jStart ex（照 main）：改選難再出戰變回不問、悄悄接回易的那一盤", async () => {
  const FIX = '},!!force,ex)}';
  const unfix = (s) => { assert.equal(s.split(FIX).length, 2, "改壞點要剛好出現一次"); return s.replace(FIX, "},!!force)}") };
  const { W, g1, n0 } = await scene(3, unfix);
  console.log("  改壞（gsvStart 不帶 ex）：詢問視窗", W.modals.length, "個｜桌上", W.play.id, "難度", W.play.td.diff, "｜新開局", W.news.length - n0);
  assert.equal(ask(W), undefined, "改壞後不問"); assert.equal(W.play.id, g1); assert.equal(W.play.td.diff, 1, "改壞後接回易的那一盤");
});
