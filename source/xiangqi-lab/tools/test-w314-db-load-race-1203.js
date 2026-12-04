// W314（P3，PDCA）棋譜庫快速切冊：先點「特級大師對局」（載入慢）再點「妙棋精選」，特級大師晚到後不能蓋掉畫面資料。
// 做法：用 vm 跑 10-db.js 的 Library（假 DOM、可控的 api），照玩家的點法：開特級大師 → 還沒回來就點妙棋精選 → 妙棋先回來 → 特級大師才回來（成功／失敗兩種），
// 之後打字搜尋，看筆數那行與清單是不是還是妙棋精選的。另含改壞驗證：換回原本「先指定 data 才檢查換冊」的寫法要紅。
// 用法：node --test xiangqi-lab/tools/test-w314-db-load-race-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "10-db.js"), "utf8").replace(/\r\n/g, "\n");
const END = "\n  return{}}\n";

function El(tag) {
  const e = {
    tag, children: [], _h: "", hidden: false, textContent: "", value: "", dataset: {}, style: {}, className: "", isConnected: true,
    scrollTop: 0, scrollLeft: 0, offsetLeft: 0, offsetWidth: 0, clientWidth: 300, disabled: false,
    classList: { toggle() {}, add() {}, remove() {} },
    append(...x) { e.children.push(...x) }, remove() { e.isConnected = false }, focus() {}, scrollIntoView() {},
    getBoundingClientRect: () => ({ top: 0, bottom: 0 }),
    querySelector: () => null, querySelectorAll: () => [],
  };
  Object.defineProperty(e, "innerHTML", { get: () => e._h, set: (s) => { e._h = String(s); e.children = [] } });
  Object.defineProperty(e, "firstChild", { get: () => El("div") });
  return e;
}

/* 跑一次 Library。api 的每個請求都由測試決定何時回、成功或失敗 */
function boot(src) {
  const a = src.indexOf("const libState="), b = src.indexOf(END, src.indexOf("function Library(")) + END.length;
  assert.ok(a > 0 && b > a, "找得到 libState 到 Library 結尾");
  const pend = [], mem = {}, ids = {};
  const v = El("view");
  v.querySelector = (s) => (ids[s] = ids[s] || El(s));
  const ctx = {
    console, Promise, setTimeout, Math, JSON, String, Array, Object, Set, Number, encodeURIComponent,
    store: { get: (k, d) => (k in mem ? mem[k] : d), set: (k, val) => { mem[k] = val } },
    setTop() {}, setTabs() {}, toast() {}, vibrate() {}, route() {}, sheet() {}, closeSheet() {}, confirmBox() {}, oppTw: (x) => x,
    esc: (s) => String(s), DEVREMOTE: () => false, OFF: false, window: {}, location: { hash: "#/db" },
    XQ_BIOS: () => Promise.resolve({}),
    document: { createElement: (t) => El(t) },
    api: (u) => new Promise((ok, ng) => pend.push({ u, ok, ng })),
  };
  vm.createContext(ctx);
  vm.runInContext(src.slice(a, b) + "\nthis.__lib=libState;", ctx);
  ctx.Library(v, "gmgames");
  return { ctx, v, pend, el: (s) => v.querySelector(s) };
}
const tick = async () => { for (let i = 0; i < 8; i++) await new Promise((r) => setImmediate(r)) };
const BOOKS = [{ key: "gmgames", name: "特級大師對局", count: 3, synced: true }, { key: "brilliant", name: "妙棋精選", count: 1 }];
const ITEMS = {
  gmgames: { items: [{ id: "g1", name: "甲" }, { id: "g2", name: "乙" }, { id: "g3", name: "丙" }] },
  brilliant: { items: [{ id: "b1", name: "妙一" }] },
};
const req = (pend, u) => { const i = pend.findIndex((p) => p.u === u); assert.ok(i >= 0, "應該發出請求 " + u + "（實際：" + pend.map((p) => p.u).join("、") + "）"); return pend.splice(i, 1)[0] };

/* 玩家點法：開特級大師 → 點妙棋精選 → 妙棋先回 → 特級大師晚到（late＝"ok" 或 "ng"）→ 打字搜尋 */
async function race(src, late) {
  const B = boot(src);
  req(B.pend, "/db/books").ok(BOOKS); await tick();
  const slow = req(B.pend, "/db/items?c=gmgames");
  const btn = B.el("#cols").children.find((x) => x.dataset.c === "brilliant");
  assert.ok(btn, "冊子列有妙棋精選的按鈕");
  btn.onclick(); await tick();
  req(B.pend, "/db/items?c=brilliant").ok(ITEMS.brilliant); await tick();
  const before = { cnt: B.el("#cnt").textContent, n: B.el("#items").children.length };
  if (late === "ok") slow.ok(ITEMS.gmgames); else slow.ng(new Error("網路逾時"));
  await tick();
  const q = B.el("#q"); q.value = "妙"; q.oninput(); await tick();
  return { B, before, after: { cnt: B.el("#cnt").textContent, n: B.el("#items").children.length, items: B.el("#items")._h, c: B.ctx.__lib.c } };
}

test("對照：只開一冊時，筆數那行與清單照常顯示（測試的假 DOM 走得到 filter）", async () => {
  const B = boot(SRC);
  req(B.pend, "/db/books").ok(BOOKS); await tick();
  req(B.pend, "/db/items?c=gmgames").ok(ITEMS.gmgames); await tick();
  assert.equal(B.el("#cnt").textContent, "共 3 局");
  assert.equal(B.el("#items").children.length, 3);
});

test("特級大師晚到（成功）：妙棋精選的資料不被蓋掉，之後搜尋仍是妙棋精選", async () => {
  const r = await race(SRC, "ok");
  assert.equal(r.before.cnt, "共 1 局");
  assert.equal(r.after.c, "brilliant", "標籤停在妙棋精選");
  assert.equal(r.after.cnt, "找到 1 局・共 1 局", "筆數要是妙棋精選的 1 局，不是特級大師的 3 局");
  assert.equal(r.after.n, 1);
});

test("特級大師晚到（失敗）：不在妙棋精選的畫面蓋上錯誤訊息，搜尋照常", async () => {
  const r = await race(SRC, "ng");
  assert.equal(r.after.c, "brilliant");
  assert.doesNotMatch(r.after.items, /網路逾時/, "晚到那一冊的錯誤不能顯示在別冊的畫面");
  assert.equal(r.after.cnt, "找到 1 局・共 1 局");
  assert.equal(r.after.n, 1);
});

test("改壞驗證：換回「先指定 data 才檢查換冊」，兩種晚到都抓得到", async () => {
  const FIX = 'let got;try{got=await api("/db/items?c="+encodeURIComponent(c))}catch(e){if(libState.c!==c)return;data=null;empty("⚠",esc(e.message));return}\n    if(libState.c!==c)return;data=got;';
  assert.ok(SRC.includes(FIX), "修正那段在原始碼裡（找不到就是被改過，先看 10-db.js load()）");
  const OLD = 'try{data=await api("/db/items?c="+encodeURIComponent(c))}catch(e){data=null;empty("⚠",esc(e.message));return}\n    if(libState.c!==c)return;';
  const bad1 = SRC.replace(FIX, () => OLD);
  const bad2 = SRC.replace("catch(e){if(libState.c!==c)return;data=null;", "catch(e){data=null;");
  const bad3 = SRC.replace("if(libState.c!==c)return;data=got;", "data=got;if(libState.c!==c)return;");
  for (const [nm, bad] of [["整段換回原本寫法", bad1], ["失敗時不檢查換冊", bad2], ["先指定再檢查", bad3]]) assert.notEqual(bad, SRC, nm + "：改壞要真的改到");
  /* 不吞例外：改壞版也要能照玩家點法走完，紅的原因只能是畫面資料錯 */
  const red = async (bad, late) => { const r = await race(bad, late); return !(r.after.cnt === "找到 1 局・共 1 局" && r.after.n === 1 && !/網路逾時/.test(r.after.items)) };
  assert.equal(await red(bad1, "ok"), true, "整段換回：晚到成功要紅");
  assert.equal(await red(bad1, "ng"), true, "整段換回：晚到失敗要紅");
  assert.equal(await red(bad2, "ng"), true, "失敗時不檢查換冊：晚到失敗要紅");
  assert.equal(await red(bad2, "ok"), false, "失敗時不檢查換冊：晚到成功不受影響（確認判定不是一律紅）");
  assert.equal(await red(bad3, "ok"), true, "先指定再檢查：晚到成功要紅");
});
