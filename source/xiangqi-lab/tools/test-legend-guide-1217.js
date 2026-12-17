// 12/17 W498（PA086）石桌往事第一集第 17 回「指導棋」：說明寫「前 20 回合不准將死、全局吃子不超過 6 顆、還要在覆盤時指出他錯的那一步」，
//   以前 journeyGameEnd 只看輸贏，資料也只有一步 play，14 回合將死或吃 14 顆子照樣零失誤過關，也沒有覆盤。
//   修法（只改 07-legend.js；data/park-legend.json 跟發布走，發布時照 output/release-data/W498_W478_park-legend_patch.md 改）：
//   ① play 的 rule 新增 noMateWithin（前幾回合內贏＝沒過）、maxCaptures（吃子超過＝沒過）、maxCaptures3（三星上限，超過算一次失誤）；
//   ② 新步驟 review 覆盤（lvReview，jLevel 的 run 接上）：讀過關那盤棋（R.lg），從對手的三步裡指出他錯的那一步（lvReviewPick：走完後我方下一手吃到最值錢的子）；
//   ③ LV_FIX1／lvFix：資料還沒改之前，載入 h17 時補上 rule 和 review（資料改好後什麼都不動）。
// 驗法：vm 跑 07-legend.js 原文（journeyGameEnd、lvRuleMiss、lvCaps、lvReviewPick、LV_FIX1、lvFix、lvReview），真的 core.js、真的第 17 回資料。
// 用法：node source/run-tests.js test-legend-guide-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
const DATA = JSON.parse(fs.readFileSync(path.join(ROOT, "xiangqi-lab", "site", "data", "park-legend.json"), "utf8"));
const G17 = DATA.chapters[16].game;

function code(src) {
  const L = src.split("\n"), at = (p) => { const i = L.findIndex((x) => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
  const iP = at("function lvLastPiece("), iJ = at("function Journey(");
  return [L[at("const jRunGet=")], L.slice(at("function lvBoard("), at("function lvBoard(") + 2).join("\n"),
    L[at("const lvSq=")], L[at("const prevOwn=")], L.slice(iP, iJ).join("\n")].join("\n");
}
function load(src) {
  const C = C0, mem = {}, toasts = [];
  const store = { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } };
  const ctx = { console, Promise, Math, Date, JSON, window: { XQCore: C }, XQCore: C, store, esc: (s) => String(s), vibrate() {}, toast: (t) => toasts.push(t), addXP() {},
    stillHere: (ms, f) => f(), actionBar() {}, setTimeout };
  vm.createContext(ctx); vm.runInContext(code(src) + ";this.F={journeyGameEnd,lvReviewPick,lvFix,lvCaps,lvReview,jRunGet}", ctx);
  return { F: ctx.F, store, toasts, ctx };
}
/* 造一盤紅方（玩家）贏的棋：紅方走 nRed 步、其中前 nCap 步用車一路吃子（a6、c6、e6、g6、i6 的卒，i9 車，h9 馬，g9 象），其餘走帥；黑方來回走砲 */
const CAPS = ["a0a6", "a6c6", "c6e6", "e6g6", "g6i6", "i6i9", "i9h9", "h9g9"];
function game(nRed, nCap) {
  const C = C0, mv = [];
  for (let k = 0; k < nRed; k++) {
    mv.push(k < nCap ? CAPS[k] : (k - nCap) % 2 === 0 ? "e0e1" : "e1e0");
    if (k < nRed - 1) mv.push(k % 2 === 0 ? "b7b6" : "b6b7");
  }
  let b = C.parseFen(C.START); const moves = [];
  for (const u of mv) { const f = C.parseSq(u.slice(0, 2)), t = C.parseSq(u.slice(2)); moves.push({ f, t, by: C.sideOf(b[f]) }); b = C.make(b, f, t) }
  return { id: "g1", human: "r", start: C.fen(C.parseFen(C.START), "r").split(" ")[0], moves, result: { w: "r" }, mv };
}
/* 開一盤第 17 回的對局步驟結束：jPending 照 jLevel 的 play() 記（rule 取自補過的資料），回傳結束後的 jRun 和吐司 */
function finish(T, st, rule) {
  T.store.set("jRun", { id: "h17", k: 0, miss: 0, hint: false });
  T.store.set("jPending", { id: "h17", game: st.id, lvp: { goal: "win", limit: 0, timer: 0, blind: false, opp: null, step: 0, rule: rule || null } });
  T.F.journeyGameEnd(st);
  return { R: T.store.get("jRun", null), toast: T.toasts[T.toasts.length - 1] || "" };
}
const fixed = (src) => load(src).F.lvFix({ id: "h17", n: 17 }, G17);

test("第 17 回載入時補上規則與覆盤：play 帶 noMateWithin 20、maxCaptures 6、maxCaptures3 4，最後一步是 review", () => {
  const G = fixed(LEG), P = G.steps.find((z) => z.t === "play");
  assert.ok(P && P.rule, "play 要有 rule");
  assert.deepEqual([P.rule.noMateWithin, P.rule.maxCaptures, P.rule.maxCaptures3], [20, 6, 4]);
  assert.equal(G.steps[G.steps.length - 1].t, "review");
  assert.equal(G17.steps.length, 1, "不改到快取的原始資料");
  const T = load(LEG), again = T.F.lvFix({ id: "h17", n: 17 }, G);
  assert.equal(JSON.stringify(again), JSON.stringify(G), "資料已經有了就不再動（發布改好資料後這段什麼都不做）");
  const b2 = { steps: [{ t: "play" }] };
  assert.equal(T.F.lvFix({ id: "b2h17", n: 17, book: 2 }, b2), b2, "第二集不受影響");
});

test("14 回合將死（吃 3 顆）：不算過，留在對局這一步，吐司說第 14 回合就將死了", () => {
  const T = load(LEG), P = fixed(LEG).steps.find((z) => z.t === "play");
  const r = finish(T, game(14, 3), P.rule);
  assert.equal(r.R.k, 0, "不能進到下一步");
  assert.equal(r.R.lose, 1);
  assert.match(r.toast, /第 14 回合就將死了/);
});

test("吃 8 顆子（25 回合才將死）：不算過；吃 3 顆、25 回合：過，留下棋譜給覆盤、沒失誤", () => {
  let T = load(LEG); const P = fixed(LEG).steps.find((z) => z.t === "play");
  let r = finish(T, game(25, 8), P.rule);
  assert.equal(r.R.k, 0); assert.match(r.toast, /吃了 8 顆子/);
  assert.equal(r.R.miss, 0, "沒過的那盤不另記三星失誤（#809 預驗）");
  T = load(LEG); r = finish(T, game(25, 3), P.rule);
  assert.equal(r.R.k, 1, "過了"); assert.equal(r.R.miss, 0);
  assert.ok(r.R.lg && r.R.lg.mv.length === 49 && r.R.lg.me === "r", "留下整盤 ICCS 給覆盤");
});

test("吃 5 顆（超過三星的 4 顆、沒超過 6 顆）：過，但算一次失誤", () => {
  const T = load(LEG), P = fixed(LEG).steps.find((z) => z.t === "play");
  const r = finish(T, game(25, 5), P.rule);
  assert.equal(r.R.k, 1); assert.equal(r.R.miss, 1);
});

test("覆盤找錯步：對手走完、我方下一手吃到車的那一步就是答案；三個選項照先後排、都是對手的著法", () => {
  const T = load(LEG), g = game(25, 8), P = T.F.lvReviewPick(g.start, g.mv, "r");
  assert.equal(P.ans, 9, "第 10 手（黑砲退回）之後紅車吃 i9 黑車");
  const opts = [...P.opts];
  assert.equal(opts.length, 3); assert.ok(opts.includes(9));
  assert.deepEqual(opts, opts.slice().sort((a, b) => a - b));
  for (const i of opts) assert.equal(i % 2, 1, "都是黑方的著法");
  const q = T.F.lvReviewPick(g.start, game(25, 0).mv, "r");
  assert.equal(q.ans, 47, "整盤沒吃子：算最後一步（讓我將死的那一步）");
});

/* review 步驟的畫面：替身 DOM，#lvO 的按鈕照 innerHTML 生出來 */
function reviewRun(src, lg) {
  const T = load(src), C = C0, els = {}, acts = [], X = { miss: 0, next: 0, fail: "", back: 0 };
  const mk = () => ({ textContent: "", innerHTML: "", style: {}, classList: { toggle() {}, add() {}, remove() {} }, append() {}, after() {}, insertAdjacentHTML() {} });
  const get = (q) => els[q] || (els[q] = mk());
  let src0 = null, btns = [];
  const all = () => { const h = get("#lvO").innerHTML; if (h !== src0) { src0 = h; btns = [...h.matchAll(/data-k="(\d+)">([^<]*)</g)].map((m) => ({ dataset: { k: m[1] }, text: m[2], disabled: false, classList: { toggle() {}, add() {}, remove() {} } })) } return btns };
  const v = { isConnected: true, querySelector: (q) => { const m = /^#lvO \[data-k="(\d+)"\]$/.exec(q); return m ? all()[+m[1]] || null : get(q) }, querySelectorAll: (q) => (q === "#lvO [data-k]" ? all() : []) };
  T.ctx.actionBar = (el, a) => acts.push(a);
  const X0 = ({ v, bd: { draw() {} }, boardPage() {}, stop() {}, next: () => X.next++, miss: () => X.miss++, failCard: (m) => { X.fail = m }, setTap() {}, setInc() {}, useHint() {}, flag() {}, sflag() {},
    lastGame: () => lg, backToPlay: () => X.back++ });
  T.F.lvReview(X0, fixed(src).steps.find((z) => z.t === "review"));
  return { X, all, acts, get };
}

test("覆盤步驟：先指錯一步算一次失誤、那顆按鈕停用；再指對就能繼續", () => {
  const g = game(25, 8), lg = { fen: g.start, mv: g.mv, me: "r" };
  const r = reviewRun(LEG, lg), B = r.all();
  assert.equal(B.length, 3);
  const k = B.findIndex((b) => /第 5 回合/.test(b.text)), w = k === 0 ? 1 : 0;
  assert.ok(k >= 0, "答案是第 5 回合黑方那一步：" + B.map((b) => b.text).join("／"));
  B[w].onclick(); r.acts[r.acts.length - 1][0][3]();
  assert.equal(r.X.miss, 1); assert.equal(B[w].disabled, true); assert.equal(r.X.next, 0);
  B[k].onclick(); r.acts[r.acts.length - 1][0][3]();
  assert.match(r.get("#stat").textContent, /✔/);
  r.acts[r.acts.length - 1][0][3]();
  assert.equal(r.X.next, 1); assert.equal(r.X.miss, 1);
});

test("覆盤步驟：那盤棋沒留下來（更新前下的）就退回對局那一步，不能直接過", () => {
  const r = reviewRun(LEG, null);
  assert.equal(r.X.back, 1); assert.match(r.X.fail, /再下一盤/); assert.equal(r.X.next, 0);
});

test("改壞驗證：拿掉 noMateWithin、maxCaptures 的判定（改回 main 版只看輸贏），14 回合將死、吃 8 顆都照樣過關", () => {
  const a = "const ok=!early&&!capBad&&(";
  assert.equal(LEG.split(a).length, 2, "改壞點要剛好出現一次");
  const bad = LEG.replace(a, "const ok=(");
  console.log("改壞：journeyGameEnd 的 ok 拿掉 !early&&!capBad");
  const P = fixed(bad).steps.find((z) => z.t === "play");
  assert.equal(finish(load(bad), game(14, 3), P.rule).R.k, 1, "改壞後 14 回合將死照樣過");
  assert.equal(finish(load(bad), game(25, 8), P.rule).R.k, 1, "改壞後吃 8 顆照樣過");
});

test("改壞驗證：拿掉 LV_FIX1 的 h17（資料沒改時就是 main 版），沒有 rule 也沒有覆盤，14 回合將死照樣過", () => {
  const a = "h17:G=>{";
  assert.equal(LEG.split(a).length, 2, "改壞點要剛好出現一次");
  const bad = LEG.replace(a, "h17x:G=>{");
  console.log("改壞：LV_FIX1 的 h17 改名，載入第 17 回不再補資料");
  const G = fixed(bad), P = G.steps.find((z) => z.t === "play");
  assert.equal(P.rule, undefined); assert.ok(!G.steps.some((z) => z.t === "review"));
  assert.equal(finish(load(bad), game(14, 3), P.rule).R.k, 1);
});
