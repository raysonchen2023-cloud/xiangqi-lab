// 12/13 開發者選單「取名後當場補送一筆」：玩家登記原本只在開 App 第 8 秒送，新玩家那時還沒名字，管理頁出現「（沒取名）」。
// 05-settings.js 新增 rpn 段：第 8 秒記下「代號｜對外名字｜段位」，之後每 20 秒比一次，變了就叫 reportPlayer 補送。
// 這支用 vm 載入真正的 rpn 段＋真正的 reportPlayer（其餘用假的），驗：
//   ① 第 8 秒前不動、沒變不送、取名後送一次、同一組值不重送
//   ② 對外名字（稱號）、段位、裝置代號變了也會補送
//   ③ reportPlayer 出錯不會卡住；送的過程中又變了，等送完下一輪再補
//   ④ 送不出去（離線）同一組值不會每 20 秒再排一筆；兒童模式、關登記照舊不送
// 用法：node source/run-tests.js test-rpn-name-report-1213.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "../../xiangqi-db");
const SET = fs.readFileSync(path.join(DB, "m/05-settings.js"), "utf8").replace(/\r\n/g, "\n");
function cut(src, a, b, name, inclEnd) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + name); return src.slice(i, inclEnd ? j + b.length : j) }
const RPN = cut(SET, "/* 12/13 開發者選單「取名後當場補送一筆」", "setInterval(rpnTick,20000);", "05-settings.js rpn 段", true);
const REPORT = cut(SET, "async function reportPlayer(){", "\nsetTimeout(()=>{flushFeedback();reportPlayer()},8000);", "05-settings.js reportPlayer");
const tick = () => new Promise(r => setImmediate(r));

/* 只載 rpn 段，reportPlayer 用假的計次 */
function lite(over) {
  const C = { me: { id: "a1b2c3", name: "" }, pub: "", rating: { rank: "新手", pts: 0, w: 0, l: 0, d: 0 }, calls: 0, timers: [], intervals: [], hold: null, fail: false };
  const ctx = { console, Promise,
    setTimeout: (f, ms) => { C.timers.push({ f, ms }); return C.timers.length }, setInterval: (f, ms) => { C.intervals.push({ f, ms }); return C.intervals.length },
    meInfo: () => C.me, XQNet: { rating: () => C.rating },
    reportPlayer: () => { C.calls++; if (C.fail) return Promise.reject(new Error("壞了")); if (C.hold) return C.hold.p; return Promise.resolve() } };
  ctx.window = ctx; ctx.window.XQ_PUBNAME = () => C.pub; Object.assign(ctx, over || {});
  vm.createContext(ctx); vm.runInContext(RPN, ctx, { filename: "05-settings.js(rpn)" });
  C.ctx = ctx; C.base = () => C.timers.find(t => t.ms === 8000).f(); C.run = async () => { const r = C.intervals[0].f(); await r; await tick() };
  return C;
}

test("排程：第 8 秒記基準、每 20 秒比一次", () => {
  const C = lite();
  assert.ok(C.timers.some(t => t.ms === 8000), "第 8 秒記基準");
  assert.equal(C.intervals.length, 1); assert.equal(C.intervals[0].ms, 20000, "每 20 秒");
});

test("① 第 8 秒前不動；沒變不送；取名後送一次；同一組值不重送", async () => {
  const C = lite();
  C.me.name = "小明"; await C.run(); assert.equal(C.calls, 0, "還沒記基準不送（開 App 那筆由原本第 8 秒的 reportPlayer 送）");
  C.me.name = ""; C.base(); await C.run(); assert.equal(C.calls, 0, "沒變不送");
  C.me.name = "棋友A1B2"; await C.run(); assert.equal(C.calls, 1, "取名後補送");
  await C.run(); await C.run(); assert.equal(C.calls, 1, "同一組值不再叫");
  C.me.name = "小明"; await C.run(); assert.equal(C.calls, 2, "再改名再送");
});

test("② 對外名字（稱號）、段位、裝置代號變了也補送", async () => {
  const C = lite(); C.me.name = "小明"; C.base();
  C.pub = "江湖遊俠"; await C.run(); assert.equal(C.calls, 1, "選了稱號");
  C.me.name = "小華"; await C.run(); assert.equal(C.calls, 1, "有稱號時自己取的名字不對外，不送");
  C.rating = { rank: "九級", pts: 20, w: 1, l: 0, d: 0 }; await C.run(); assert.equal(C.calls, 2, "段位變了");
  C.rating = { rank: "九級", pts: 40, w: 2, l: 0, d: 0 }; await C.run(); assert.equal(C.calls, 2, "只是分數變、段位沒變不送");
  C.me = { id: "ffff00", name: "小華" }; await C.run(); assert.equal(C.calls, 3, "裝置代號換了");
});

test("②' 沒有大廳（XQNet、稱號都沒有）也照樣比名字", async () => {
  const C = lite({ XQNet: undefined }); delete C.ctx.window.XQ_PUBNAME;
  C.base(); C.me.name = "小明"; await C.run(); assert.equal(C.calls, 1);
});

test("③ reportPlayer 出錯不卡住；送的過程中又變了，送完下一輪再補", async () => {
  const C = lite(); C.base();
  C.fail = true; C.me.name = "甲"; await C.run(); assert.equal(C.calls, 1, "出錯也只叫一次");
  C.fail = false; await C.run(); assert.equal(C.calls, 1, "同一組值出錯後不重叫（送失敗的由 fbQueue 補送）");
  let done; C.hold = { p: new Promise(r => { done = r }) };
  C.me.name = "乙"; C.intervals[0].f(); await tick(); assert.equal(C.calls, 2, "改名開始送");
  C.me.name = "丙"; C.intervals[0].f(); await tick(); assert.equal(C.calls, 2, "送的過程中不疊第二筆");
  done(); C.hold = null; await tick(); await tick();
  await C.run(); assert.equal(C.calls, 3, "送完下一輪補上最新的名字");
});

/* 真的 reportPlayer：sendRecord 用假的，看實際送幾筆 */
function full(cfg) {
  const S = new Map(), SENT = [];
  const C = { me: { id: "a1b2c3", name: "" }, online: true, timers: [], intervals: [] };
  const ctx = { console, Promise, Object, Date, JSON, Array, String, RegExp,
    setTimeout: (f, ms) => { C.timers.push({ f, ms }); return 1 }, setInterval: (f, ms) => { C.intervals.push({ f, ms }); return 1 },
    OFF: true, FEEDBACK_FORM: { action: "https://example.invalid/form" }, navigator: { webdriver: false }, location: { hostname: "xiangqi.example" },
    store: { get: (k, d) => S.has(k) ? S.get(k) : d, set: (k, v) => S.set(k, v) },
    fnTest: () => false, setNat: () => false, fmNetOff: () => !!(cfg && cfg.kid), useSummary: () => "",
    meInfo: () => C.me, XQNet: { rating: () => ({ rank: "新手", pts: 0, w: 0, l: 0, d: 0 }) },
    feedbackInfo: async () => ({ id: C.me.id, name: C.me.name, rank: "新手 0分（0勝0負0和）", ver: "v", dev: "Android・瀏覽器・390x800", page: "#/", role: "玩家" }),
    sendRecord: async r => { SENT.push(J(r)); return C.online } };
  ctx.window = ctx;
  vm.createContext(ctx); vm.runInContext(REPORT + "\n" + RPN, ctx, { filename: "05-settings.js(reportPlayer+rpn)" });
  C.S = S; C.SENT = SENT; C.ctx = ctx;
  C.open = async () => { await vm.runInContext("reportPlayer()", ctx); C.timers.find(t => t.ms === 8000).f() };
  C.run = async () => { await C.intervals[0].f(); await tick(); await tick() };
  return C;
}
const J = x => JSON.parse(JSON.stringify(x));

test("④ 真的 reportPlayer：開 App 送一筆沒名字的，取名後補一筆有名字的", async () => {
  const C = full(); await C.open();
  assert.equal(C.SENT.length, 1); assert.equal(C.SENT[0].name, "", "開 App 時還沒名字");
  await C.run(); assert.equal(C.SENT.length, 1, "沒變不送");
  C.me.name = "棋友A1B2"; await C.run();
  assert.equal(C.SENT.length, 2, "取名後補送"); assert.equal(C.SENT[1].name, "棋友A1B2"); assert.equal(C.SENT[1].type, "👤 玩家");
  await C.run(); await C.run(); assert.equal(C.SENT.length, 2, "之後不重送");
});

test("④ 離線送不出去：同一組值不會每 20 秒再送一筆", async () => {
  const C = full(); await C.open(); C.online = false;
  C.me.name = "小明"; await C.run(); assert.equal(C.SENT.length, 2, "改名試送一次（失敗的由 sendRecord 放進 fbQueue）");
  await C.run(); await C.run(); await C.run(); assert.equal(C.SENT.length, 2, "不會每輪再排一筆");
});

test("④ 兒童模式、關掉玩家登記：取名也不送", async () => {
  const K = full({ kid: true }); await K.open(); K.me.name = "小明"; await K.run(); assert.equal(K.SENT.length, 0, "兒童模式不送");
  const O = full(); O.S.set("repOff", true); await O.open(); O.me.name = "小明"; await O.run(); assert.equal(O.SENT.length, 0, "關掉登記不送");
});
