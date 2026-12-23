// 12/24 建置 29 驗收（W526）：iPad 橫向走過幾頁後開帳號面板，內容整片空白；6 次有 4 次。
// 原因：iPhone、iPad 上捲動區是系統的捲動元件，面板剛出現的頭幾格才建立；這時設 scrollTop，系統會漏掉、留在 0，網頁卻以為捲到了，只畫目標附近。
// 修法：scrollWhenShown 等捲動區真的畫過幾格再捲；xqSheet、帳號段、故事回看、大師小傳、人物年表都走它。
// 驗：用假的系統捲動元件（出現後前 3 格設的捲動會漏掉）跑真的 xqSheet，系統位置要跟網頁一樣；附改壞驗證。
// 用法：node source/run-tests.js test-panel-scroll-1224.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const read = f => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const UTIL = read("00-util.js"), WALK = read("07w-shipwalk.js"), ACCT = read("07m6-acct.js");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
const cut = (S, re, n) => { const m = S.match(re); assert.ok(m, "找不到 " + n); return m[0] };

/* 假畫面：虛擬時鐘、每格 ms；面板打開後前 3 格，系統的捲動元件還沒建好，設的 scrollTop 只有網頁自己記得 */
function stage(util, walk, ms) {
  let now = 0, seq = 0, raf = [], frames = 1e9; const q = [];
  const later = (f, d) => { q.push([now + (d || 0), ++seq, f]); return seq };
  const mk = () => { const c = new Set(), kids = {};
    return { isConnected: true, dataset: {}, style: {}, setAttribute() {}, append() {}, remove() {}, addEventListener() {}, contains: x => x && x.box === kids[".xqs-b"],
      classList: { add: k => { if (k === "open" && !c.has(k)) frames = 0; c.add(k) }, remove: k => c.delete(k), contains: k => c.has(k), toggle() {} },
      querySelector: s => kids[s] || (kids[s] = s === ".xqs-b" ? box() : mk()), querySelectorAll: () => [], getBoundingClientRect: () => ({ top: 0, width: 500 }) } };
  const box = () => { const b = mk(); let web = 0; b.sys = 0; b.contains = x => x && x.box === b; b.getBoundingClientRect = () => ({ top: 150, width: 500 });
    Object.defineProperty(b, "scrollTop", { get: () => web, set: v => { web = v; if (frames >= 3) b.sys = v } }); return b };
  const ctx = vm.createContext({ document: { createElement: mk, addEventListener() {}, body: {}, documentElement: {} }, performance: { now: () => now }, setTimeout: later, clearTimeout() {},
    requestAnimationFrame: f => { raf.push(f) }, MutationObserver: class { observe() {} disconnect() {} }, xqSheetCss() {}, xqSheetDup() {}, getComputedStyle: () => ({ overflowY: "visible" }), window: { innerHeight: 1032 } });
  vm.runInContext(cut(util, /function scrollWhenShown\([^\n]*\n/, "scrollWhenShown") + cut(walk, /function xqSheet\(v,o\)\{[\s\S]*?\n  return S\}/, "xqSheet"), ctx);
  const S = vm.runInContext("xqSheet({append(){}},{t:'設定'})", ctx);
  const run = t => { const end = now + t; let nf = now + ms;
    while (now < end) { q.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
      if (q.length && q[0][0] <= Math.min(nf, end)) { const x = q.shift(); now = Math.max(now, x[0]); x[2](); continue }
      now = nf; nf += ms; if (now > end) break; frames++; const r = raf; raf = []; r.forEach(f => f(now)) } };
  /* 帳號段在內容的 1308，面板捲動區頂端在 150 */
  const ac = { box: S.b, parentElement: S.b, closest: s => s === ".xqs" ? { _S: S } : null, getBoundingClientRect: () => ({ top: 1308 - S.b.scrollTop, width: 480 }) };
  return { S, run, ac, ctx, b: S.b };
}
const same = (b, want) => { assert.equal(b.scrollTop, want, "網頁這邊要捲到目標"); assert.equal(b.sys, want, "系統的捲動位置跟網頁不一樣，畫面會空白") };
const GOAL = 1308 - 150 - 6;

/* 帳號面板的真實順序：先打開（要捲到最上面），約 100ms 後要捲到帳號段 */
function acct(util, walk, ms) { const x = stage(util, walk, ms); x.S.open(null, "系統・隱私・家長"); x.run(100); x.S.go(x.ac); x.run(3000); return x }

test("①電腦順（16ms 一格）和很忙（160ms 一格）時，帳號面板都捲到帳號段，系統位置跟網頁一樣", () => {
  for (const ms of [16, 160, 400]) same(acct(UTIL, WALK, ms).b, GOAL);
});
test("②直接打開到某一段、關掉再開都要對；面板已經開著時照舊很快就捲", () => {
  for (const ms of [16, 160]) {
    const x = stage(UTIL, WALK, ms); x.S.open(x.ac); x.run(3000); same(x.b, GOAL);
    x.S.close(); x.run(500); x.S.open(null); x.run(3000); same(x.b, 0);
    x.S.go(x.ac); x.run(60); same(x.b, GOAL);
  }
});
test("③帳號段的補捲（400、900、1500ms）在面板裡走面板自己的捲動，不直接設 scrollTop", () => {
  const src = cut(ACCT, /const hard=c=>\{[\s\S]*?\}catch\(e\)\{\}\};/, "補捲");
  const go = S => { const x = stage(UTIL, WALK, 160); x.S.open(null); x.run(100); x.ctx.c = x.ac; vm.runInContext("{" + S + "hard(c)}", x.ctx); x.run(3000); return x.b };
  same(go(src), GOAL);
  assert.throws(() => same(go(swap(src, "if(X&&X._S){X._S.go(c);return}", "")), GOAL), /不一樣|捲到目標/);
});
test("④同寫法的地方都等畫出來再捲：故事回看、大師小傳、人物年表", () => {
  assert.match(read("07mnv-mainvn.js"), /scrollWhenShown\(ol,\(\)=>\{ol\.scrollTop=ol\.scrollHeight\}\)/);
  assert.match(read("10b-libmap.js"), /scrollWhenShown\(b,\(\)=>\{try\{on\.scrollIntoView/);
  assert.match(read("07-legend.js"), /scrollWhenShown\(s,\(\)=>\{s\.scrollTop=keep\[0\]/);
});
test("⑤改壞驗證：打開就捲、只等時間不數格、只數格不等時間，①都要抓到", () => {
  const all = (u, w) => { for (const ms of [16, 160, 400]) same(acct(u, w, ms).b, GOAL) };
  all(UTIL, WALK);
  assert.throws(() => all(UTIL, swap(WALK, "if(rdy)setTimeout(f,40);else wait=f}", "setTimeout(f,40)}")), /不一樣/);
  assert.throws(() => all(swap(UTIL, "++n>=4&&performance.now()-t0>=320", "performance.now()-t0>=320"), WALK), /不一樣/);
  const x = stage(swap(UTIL, "++n>=4&&performance.now()-t0>=320", "++n>=4"), WALK, 16); x.S.open(x.ac); x.run(150);
  assert.notEqual(x.b.scrollTop, 0, "對照：拿掉時間條件會提早捲");
  const y = stage(UTIL, WALK, 16); y.S.open(y.ac); y.run(150); assert.equal(y.b.scrollTop, 0, "開啟動畫（0.25 秒）還沒完不能捲");
  console.log("改壞 4 種都有被抓到（對照組：原檔 ①②③ 通過）");
});
