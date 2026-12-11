// 12/12 開發者「把楔子的功能拿掉，太多餘和沒意義」（m/07mnq-mainquest.js 開關 MNQ_C1_ON＝false、m/07stq-starter.js、m/07bh-blackhole.js）
//   ① 下一步：領完授印禮不再帶去楔子三段（vm 實跑 mnqNextOf），沒贏過＝去贏第一盤
//   ② 七星授印禮：禮單沒有「楔子・河圖初渡」、沒有「⛵ 開始楔子」鈕，只剩「收下」；收下照樣發禮（vm 實跑 mnqGift，假 DOM）
//   ③ 萬一有人叫 mnqChapter("classic")：什麼都不播、也不跳「即將開放」；首頁按鈕（stqHome）不寫楔子、更多玩法清單沒有「看楔子」
//   ④〔原始碼〕開關是 false；設定 → 聲音 → 氛圍的「🎬 再看楔子」跟著開關；黑洞大更新說明不再提楔子
// 用法：node source/run-tests.js test-prelude-off-1212.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8");
const MNQ = rd("07mnq-mainquest.js"), STQ = rd("07stq-starter.js"), BH = rd("07bh-blackhole.js");

/* 假 DOM：記下加進 body 的元素、按鈕 */
class El {
  constructor(t) { this.tag = t; this.children = []; this.innerHTML = ""; this.id = ""; this.attrs = {}; this.classList = { add() {}, remove() {} }; this.parent = null; this.q = {}; }
  setAttribute(k, v) { this.attrs[k] = v; }
  append(...c) { for (const x of c) { x.parent = this; this.children.push(x); } }
  remove() { this.removed = true; }
  addEventListener() {}
  querySelector(s) { if (s[0] !== "#") return null; const id = s.slice(1); if (!this.innerHTML.includes('id="' + id + '"')) return null; return this.q[id] || (this.q[id] = { focus() {}, onclick: null }); }
  querySelectorAll() { return []; }
}
function load(state, env) {
  const mem = { mnq: state || {} }, body = new El("body"), toasts = [], calls = [];
  const ctx = {
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)); } },
    esc: (s) => String(s), localStorage: { getItem: () => null }, location: { hostname: "example.org", hash: "#/" },
    document: { getElementById: () => null, createElement: (t) => new El(t), head: { append() {} }, body },
    requestAnimationFrame: (f) => f(), setTimeout: (f) => { try { f(); } catch (e) {} return 0; }, clearTimeout() {},
    sheet() {}, closeSheet() {}, toast: (t) => toasts.push(t), vibrate() {}, CODEX: [], console,
    mnfPlay: (...a) => calls.push(["mnfPlay", a]), mnfSfx() {}
  };
  vm.createContext(ctx);
  vm.runInContext(MNQ, ctx, { filename: "07mnq-mainquest.js" });
  if (env) vm.runInContext("mnqEnv=()=>(" + JSON.stringify(env) + ")", ctx);
  return { ctx, mem, body, toasts, calls };
}
const J = (x) => JSON.parse(JSON.stringify(x));

test("① 領完授印禮，下一步不再帶去楔子；沒贏過＝去贏第一盤", () => {
  const { ctx } = load();
  assert.equal(vm.runInContext("MNQ_C1_ON", ctx), false, "楔子開關要是關的");
  const E = { hasChar: true, firstWin: false, home: "", at: "" };
  assert.deepEqual(J(ctx.mnqNextOf({ seg: {}, gift: { a6: {} }, lamp: {} }, E)), { k: "gift", g: "a1", t: "七星授印" }, "還沒領授印禮：照舊先領");
  const n = J(ctx.mnqNextOf({ seg: {}, gift: { a1: 1, a6: {} }, lamp: {} }, E));
  assert.notEqual(n.k, "film", "不再帶去楔子：" + JSON.stringify(n));
  assert.deepEqual(n, { k: "cpu", t: "贏第一盤" });
  const half = J(ctx.mnqNextOf({ seg: { c1o: 1 }, gift: { a1: 1, a6: {} }, lamp: {} }, E));
  assert.notEqual(half.k, "film", "看過一段的舊玩家也不再接著看");
});

test("② 七星授印禮：禮單沒有楔子、沒有「開始楔子」鈕，只剩「收下」；禮照樣發", () => {
  const T = load({}, { hasChar: true, firstWin: false, home: "classic", at: "", homeLabel: "經典" });
  T.ctx.mnqGift("a1");
  const o = T.body.children.find((x) => x.id === "mnqGf");
  assert.ok(o, "授印禮有出來");
  assert.ok(!/楔子|河圖初渡/.test(o.innerHTML), "禮單、按鈕都不提楔子");
  assert.ok(!o.innerHTML.includes('id="mnqGf1"'), "沒有第二顆主按鈕");
  assert.ok(o.innerHTML.includes('id="mnqGf2"') && o.innerHTML.includes("收下"), "只剩「收下」");
  for (const s of ["稱號「雲河新使」", "提示棋 ×5", "圖鑑入門卷"]) assert.ok(o.innerHTML.includes(s), "禮單照舊有：" + s);
  o.q.mnqGf2.onclick();
  assert.ok(T.mem.mnq.gift && T.mem.mnq.gift.a1, "收下後記為已領");
  assert.equal(T.calls.length, 0, "收下不會開楔子電影");
});

test("③ mnqChapter(\"classic\") 什麼都不播也不跳「即將開放」；首頁按鈕、更多玩法沒有楔子", () => {
  const T = load({ gift: { a1: 1, a6: {} } });
  T.ctx.mnqChapter("classic"); T.ctx.mnqChapter();
  assert.deepEqual(T.calls, [], "不播楔子電影");
  assert.deepEqual(T.toasts, [], "不跳「這一章即將開放」");
  /* 07stq 首頁按鈕：抽 stqC1／stqHome，跟 07mnq 同一個沙盒 */
  const a = STQ.indexOf("function stqC1("), b = STQ.indexOf("\nfunction stqHomeGo(", a);
  assert.ok(a > 0 && b > a, "找得到 stqC1、stqHome");
  vm.runInContext("const STQ_ON=true;const stqSt0=()=>({st:'done'});" + STQ.slice(a, b) + ";this.H=stqHome;this.C1=stqC1;", T.ctx);
  assert.equal(T.ctx.C1(), null, "首頁不寫「📖 楔子」");
  assert.deepEqual(J(T.ctx.H()), { k: "more", t: "更多玩法" });
  const more = STQ.slice(STQ.indexOf("function stqMore("), STQ.indexOf("function stqAuto("));
  assert.match(more, /let c1="";try\{if\(\(typeof MNQ_C1_ON==="undefined"\|\|MNQ_C1_ON\)&&/, "更多玩法的「看楔子」跟著開關");
});

test("④〔原始碼〕開關關著；設定的重看跟著開關；黑洞大更新說明不再提楔子", () => {
  assert.ok(MNQ.includes("const MNQ_C1_ON=false;"));
  assert.ok(MNQ.includes("ch=MNQ_C1_ON&&!!(S.gift.a1||lit||"), "設定 → 聲音 → 氛圍的「🎬 再看楔子」跟著開關");
  assert.ok(MNQ.includes('function mnqChapter(era){era=era||"classic";if(era==="classic"&&!MNQ_C1_ON)return;'));
  assert.ok(!BH.includes("楔子"), "黑洞大更新說明不提楔子");
});
