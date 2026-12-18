// 12/18 W346（PA050）星槎偏航按「接受」打星門圍城：07sg2 sg2Drift 用 gsvStart(…,force＝true)，jStart 看到 force 就直接開新局，
//   手上沒下完的那一盤石桌往事類對局（驛站、園子、掌門、踢館、守中宮，共用一張棋桌）不問就沒了。
//   修法（07bhg gsvStart）：偏航開局（sessionStorage bhDrift＝1）不帶 force，跟選關出戰一樣先跳「還有一盤沒下完：繼續那一盤／放棄，開新的／取消」；
//   按取消＝不接這場：清偏航記號、照常回星槎停靠（07bh bhReturn → shipDockCover 那一站）。偏航打完按「再打一次」那盤已分出勝負，照舊直接開。
// 驗法：vm 跑 07bhg-gatesiege、07sg2-siege2、07-legend（jRnd～jRedoKeep 那一段）原文＋07bh 的 bhReturn 原文；/play/state、/play/new 用最小替身
//   （照 play-audit R3 drift-overwrite.js）。sg2Drift 的兩處 gsvStart 照舊帶 true（test-siege2.js 比對那一句原文），所以改在 gsvStart 判斷。
//   改壞驗證：拿掉 gsvStart 那句「偏航不帶 force」，偏航按接受要變回不問、桌上直接換成星門圍城，並印出改壞後的結果。
// 用法：node source/run-tests.js test-drift-ask-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, "xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "切不到 " + a); return s.slice(i, j) };
const SRC = { gs: rd("07bhg-gatesiege.js"), s2: rd("07sg2-siege2.js"), lg: rd("07-legend.js"), bh: rd("07bh-blackhole.js") };
const FIX = 'if(dr&&force===true)force=false;';

function world(o, patch) {
  o = o || {};
  const ST = {}, SS = {}, toasts = [], modals = [], docks = [], news = []; let gid = 0;
  let play = o.empty ? { id: null, journey: null, result: null, moves: [], others: [] }
    : { id: "old1", journey: "inn:zm_screen", human: "b", result: null, moves: Array.from({ length: 30 }, (_, i) => ({ by: i % 2 ? "b" : "r" })), others: [] };
  const el = () => ({ remove() {}, addEventListener() {}, querySelector() { return null }, querySelectorAll() { return [] }, classList: { add() {}, remove() {}, toggle() {}, contains() { return false } }, style: {}, dataset: {}, append() {}, after() {}, isConnected: true, setAttribute() {} });
  const ctx = { console: { log() {}, warn() {}, error() {} }, JSON, Math, Date, Object, Array, String, Number, Promise, Set, Map,
    store: { get: (k, d) => (k in ST ? JSON.parse(ST[k]) : d), set: (k, v) => { ST[k] = JSON.stringify(v) } }, toast: (t) => toasts.push(String(t)), esc: (s) => String(s), vibrate() {}, addXP() {},
    setTimeout: (f) => { try { f() } catch (e) {} return 0 }, clearTimeout() {}, requestAnimationFrame() { return 0 },
    sessionStorage: { getItem: (k) => (k in SS ? SS[k] : null), setItem: (k, v) => { SS[k] = String(v) }, removeItem: (k) => { delete SS[k] } },
    location: { hash: "#/adventure" }, ROUTE_N: 1, jRetTake() {}, jRetDrop() {}, jName: (j) => (j === "inn:zm_screen" ? "屏風馬門掌門" : j),
    modal: (h, btns) => { modals.push({ h: String(h), btns: btns || [] }); return null }, ptyHas: () => true, ptySquad: () => null,
    shipDockCover: (k) => docks.push(k), BHX_FD: { back: "回來了" },
    api: async (p, b) => { if (p === "/play/state") return JSON.parse(JSON.stringify(play)); if (p === "/play/new") { news.push(b); const start = b.lv.fen; const P = { id: "g" + (++gid), journey: b.journey, human: b.human, start, board: C.parseFen(start), turn: "r", result: null, moves: [], pos: [], others: [] }; P.td = ctx.window.XQ_TD.boot(b.td, P, C); play = P; return P } throw new Error(p) } };
  ctx.window = { XQCore: C, XQ_TD: { boot() { throw new Error("舊塔防") } }, addEventListener() {}, dispatchEvent() {} };
  ctx.document = { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], createElement: el, head: { append() {} }, body: el(), addEventListener() {}, dispatchEvent() {} };
  vm.createContext(ctx);
  vm.runInContext((patch ? patch(SRC.gs) : SRC.gs) + "\n" + SRC.s2 + "\n" + cut(SRC.lg, "const jRnd=", "function jRedoRec(") + "\n" + cut(SRC.bh, "function bhReturn(", "\n/*") +
    "\n;this.X={GSV,SG2G,gsvProg,gsvStart:(...a)=>gsvStart(...a),sg2Drift,sg2DriftOk,sg2ResDrift};", ctx);
  ctx.store.set("gsv", { mv: ctx.X.GSV.MODE, c: { 37: { w: 1 } }, h: {}, sk: {}, g: [] });
  if (!o.empty) ctx.store.set("jPending", { id: "inn:zm_screen", game: "old1" });
  return { ctx, X: ctx.X, ST, SS, toasts, modals, docks, news, get play() { return play }, set play(v) { play = v } };
}
const tick = async () => { for (let i = 0; i < 4; i++) await new Promise((r) => setImmediate(r)) };
const ask = (W) => W.modals.find((m) => /沒下完/.test(m.h));
const labels = (m) => Array.from(m.btns, (b) => b[0]);
async function click(m, i) { const f = m.btns[i][1]; if (typeof f === "function") await f(); await tick() }
async function drift(patch, o) { const W = world(o, patch); const ok = W.X.sg2Drift("han", true); await tick(); assert.equal(ok, true, "偏航開得了"); return W }

test("〔行為〕手上有一盤沒下完（掌門局 30 手）：偏航按接受先問「繼續那一盤／放棄，開新的／取消」，桌上不動", async () => {
  const W = await drift();
  const M = ask(W); assert.ok(M, "要跳「還有一盤沒下完」");
  assert.match(M.h, /屏風馬門掌門/); assert.deepEqual(labels(M), ["⏳ 繼續那一盤", "放棄，開新的", "取消"]);
  assert.equal(W.news.length, 0, "還沒選不開新局"); assert.equal(W.play.id, "old1"); assert.equal(W.play.moves.length, 30);
  assert.deepEqual(JSON.parse(W.ST.jPending), { id: "inn:zm_screen", game: "old1" });
});

test("〔行為〕放棄，開新的＝開星門圍城；繼續那一盤＝回原本那盤", async () => {
  { const W = await drift(); await click(ask(W), 1);
    assert.equal(W.news.length, 1); assert.match(W.play.journey, /^bh:gs\d+$/); assert.equal(W.ctx.location.hash, "#/journey/play");
    assert.equal(W.SS.bhDrift, "1", "偏航記號留著（結算主按鈕是星槎回航）"); assert.equal(W.X.sg2ResDrift("han", true), true); }
  { const W = await drift(); await click(ask(W), 0);
    assert.equal(W.news.length, 0); assert.equal(W.play.id, "old1"); assert.equal(W.ctx.location.hash, "#/journey/play"); }
});

test("〔行為〕按取消＝不接這場：清偏航記號、回星槎、出那一站的停靠封面（第一次必定偏航只有接受鈕也不會卡住）", async () => {
  const W = await drift(); assert.equal(JSON.parse(W.ST.bhRet).cover, true, "開局前寫了要補停靠的回航記號");
  await click(ask(W), 2);
  assert.equal(W.news.length, 0, "沒開新局"); assert.equal(W.play.id, "old1", "舊盤還在");
  assert.equal(W.SS.bhDrift, undefined, "偏航記號清掉"); assert.equal(W.ctx.location.hash, "#/adventure", "回星槎頁");
  assert.deepEqual(W.docks, ["han"], "出那一站（漢）的停靠封面"); assert.equal(JSON.parse(W.ST.bhRet), null, "回航記號用掉");
});

test("〔行為〕新玩家第一次必定偏航（主線還沒開，sg2Drift 走序章那一句）：一樣先問，按取消照常停靠", async () => {
  const W = world(); W.ctx.store.set("gsv", { mv: W.X.GSV.MODE, c: {}, h: {}, sk: {}, g: [] });
  assert.equal(W.X.SG2G.ORD.some((n) => !W.X.SG2G.lockWhy(W.X.gsvProg ? W.X.gsvProg() : {}, n, false, null)), false, "主線一關都還沒開");
  assert.equal(W.X.sg2Drift("han", true), true); await tick();
  const M = ask(W); assert.ok(M, "要問"); await click(M, 2);
  assert.equal(W.play.id, "old1"); assert.deepEqual(W.docks, ["han"]); assert.equal(W.SS.bhDrift, undefined);
});

test("〔照舊〕手上沒有沒下完的盤：偏航按接受直接開；偏航打完按「再打一次」也直接開（不問）", async () => {
  const W = await drift(null, { empty: true });
  assert.equal(ask(W), undefined); assert.equal(W.news.length, 1); assert.match(W.play.journey, /^bh:gs\d+$/);
  const n = W.play.td.lv; W.play.result = { w: "r", why: "將死" }; W.modals.length = 0;
  W.X.gsvStart(n, "han", true, null, true, 0, W.play.td.diff); await tick();
  assert.equal(ask(W), undefined, "再打一次不問"); assert.equal(W.news.length, 2, "再打一次開新的一盤");
});

test("〔改壞驗證〕拿掉「偏航不帶 force」（照 main）：偏航按接受變回不問、桌上直接換成星門圍城", async () => {
  const unfix = (s) => { assert.equal(s.split(FIX).length, 2, "改壞點要剛好出現一次"); return s.replace(FIX, "") };
  const W = await drift(unfix);
  console.log("  改壞（偏航照舊 force）：詢問視窗", W.modals.length, "個｜桌上", W.play.id + "／" + W.play.journey + "／" + W.play.moves.length + " 手");
  assert.equal(ask(W), undefined, "改壞後不問"); assert.notEqual(W.play.id, "old1", "改壞後舊盤被蓋掉"); assert.match(W.play.journey, /^bh:gs\d+$/);
});
