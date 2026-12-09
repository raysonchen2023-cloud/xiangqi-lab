// 12/10 iOS 建置 12 驗收（iMac Claude 2，iPad 13 吋橫向）：點首頁「☁ 帳號」，面板打開了卻停在最上面，帳號段在下面約 1100pt。
// 原因：面板還在打開的動畫中就用 smooth 捲，捲動沒生效。修法：捲完 400、900、1500ms 各看一次，帳號段不在畫面上半部就直接設捲動層的 scrollTop。
// 驗：①smooth 捲動沒生效時，補捲會把帳號段捲到捲動層頂端 ②已經在畫面內就不動 ③改壞驗證（拿掉補捲）
// 用法：node source/run-tests.js test-acct-scroll-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07m6-acct.js"), "utf8").replace(/\r\n/g, "\n");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 只抽 acctOpenSet 那一段來跑：假的捲動層（.xqs-b）裡放 #acSet，位置跟驗收時一樣（視窗高 1032，帳號段在 1308） */
function run(S, opt) {
  const m = S.match(/function acctOpenSet\(\)\{[\s\S]*?\n  location\.hash="#\/settings";go\(\)\}/);
  assert.ok(m, "找不到 acctOpenSet");
  const timers = [], intervals = [];
  const box = { scrollTop: 0, scrollHeight: 4000, clientHeight: 1032, parentElement: null, getBoundingClientRect: () => ({ top: 0, width: 480 }) };
  const body = {}; box.parentElement = body;
  const smooth = opt.smoothWorks;
  const ac = { parentElement: box, getBoundingClientRect: () => ({ top: opt.top - box.scrollTop, width: 480 }),
    scrollIntoView(o) { if (!o || o.behavior !== "smooth" || smooth) box.scrollTop = opt.top - 0 } };
  const ctx = vm.createContext({
    sessionStorage: { setItem() {} }, location: { hash: "#/settings" },
    document: { getElementById: id => id === "acSet" ? ac : id === "smLock" ? { click() {} } : null, body, documentElement: { clientHeight: 1032 } },
    window: { innerHeight: 1032 }, getComputedStyle: e => ({ overflowY: e === box ? "auto" : "visible" }),
    setInterval: f => { intervals.push(f); return intervals.length }, clearInterval() {}, setTimeout: (f, ms) => { timers.push([ms, f]); return timers.length },
  });
  vm.runInContext(m[0] + ";acctOpenSet()", ctx);
  intervals[0]();                                   /* 第一次輪詢就找到 #acSet */
  timers.sort((a, b) => a[0] - b[0]).forEach(([, f]) => f());
  return { box, timers };
}

test("①smooth 沒生效（橫向 iPad 驗收時的情況）：補捲把帳號段捲到捲動層頂端", () => {
  const r = run(SRC, { top: 1308, smoothWorks: false });
  assert.deepEqual(r.timers.map(t => t[0]), [400, 900, 1500], "捲完要在 400、900、1500ms 各看一次");
  assert.equal(r.box.scrollTop, 1308 - 8, "要直接設 scrollTop，帳號段頂端留 8pt");
});

test("②smooth 有生效：帳號段已在畫面上半部，補捲不動它", () => {
  const r = run(SRC, { top: 1308, smoothWorks: true });
  assert.equal(r.box.scrollTop, 1308, "已經捲到就不要再動");
});

test("③改壞驗證：拿掉補捲，①要被抓到", () => {
  const bad = swap(SRC, '[400,900,1500].forEach(ms=>setTimeout(()=>{const d=document.getElementById("acSet");if(d&&!seen(d))hard(d)},ms))', "");
  assert.throws(() => assert.equal(run(bad, { top: 1308, smoothWorks: false }).box.scrollTop, 1300), /./);
  const bad2 = swap(SRC, "p.scrollTop+=c.getBoundingClientRect().top-p.getBoundingClientRect().top-8;return", "return");
  assert.throws(() => assert.equal(run(bad2, { top: 1308, smoothWorks: false }).box.scrollTop, 1300), /./);
  console.log("改壞 2 種都有被抓到（對照組：原檔 ①② 通過）");
});
