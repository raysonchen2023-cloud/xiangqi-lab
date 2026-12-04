// W26（12/03）：Android 模擬器上，開頭畫面的「繼續」點了沒反應。
//   真因：m/09b-preload.js 的 preloadAll() 先 await 抓 data/preload.json、再 await 開快取，之後才蓋上下載畫面 #preov；
//   這 2～3 秒開頭畫面已經畫好、「繼續」看得到，玩家一點，下載畫面隨後蓋上來吃掉點擊；淡出的 0.4 秒內透明的 #preov 也照樣吃點擊。
//   修法：下載畫面在第一個 await 之前就蓋上（清單或快取打不開時先拿掉再放行）；m.css 的 #preov.out 加 pointer-events:none。
// 這支把 09b-preload.js 的預載段原樣切出來放進 vm，給假的 DOM、假的 fetch、假的快取、虛擬時鐘實跑：
//   ① 清單還沒抓回來，下載畫面就已經在畫面上（行為）
//   ② 清單抓不到、快取打不開：下載畫面拿掉、首批放行（行為）
//   ③ 清單卡住超過 4 秒，按「先進去逛」不會出錯（preEnd 跟著提前，不會撞到還沒宣告的常數）（行為）
//   ④ 正常路徑：首批下載完，下載畫面照樣淡出、移除（行為）
//   ⑤ 改壞驗證：把 ovMake() 挪回 await 之後，①一定要抓得到（行為）
//   ⑥ 淡出中的下載畫面不吃點擊（原始碼）
// 用法：node --test xiangqi-lab/tools/test-w26-preov-first-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const UTIL = rd(path.join(ROOT, "xiangqi-db/m/00-util.js")), PRE = rd(path.join(ROOT, "xiangqi-db/m/09b-preload.js")), CSS = rd(path.join(ROOT, "xiangqi-db/m.css"));
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, "找不到：" + a.slice(0, 40)); const j = s.indexOf(b, i); assert.ok(j > i, "找不到：" + b.slice(0, 40)); return s.slice(i, j) };
const PRE_SRC = cut(PRE, "const PRE_KEY=", "setTimeout(()=>{try{preloadAll()");
const BGP_SRC = cut(UTIL, "const BGP=", "const $=s=>");
const flush = async (n = 6) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)) };
const LIST = { v: "t1", items: [["data/icons/ui_a.webp", 1000, "a1", 0], ["data/loading/ld01.webp", 2000, "a3", 0], ["data/boards/classic.webp", 4000, "b1", "classic"]] };

/* 假的手機：o.list＝清單（"hang"＝一直不回、"fail"＝抓不到）；o.cacheFail＝快取打不開 */
function phone(o = {}) {
  let now = 1e6, seq = 0, firstOk = false;
  const timers = new Map(), store = new Map(), cache = new Map();
  const addT = (fn, ms) => { const id = ++seq; timers.set(id, { fn, t: now + Math.max(0, +ms || 0) }); return id };
  class El {
    constructor(tag) { this.tag = tag; this.style = {}; this.dataset = {}; this.kids = []; this.parent = null; this.cls = new Set(); this.textContent = ""; this.hidden = false; this.id = ""; this.q = {} }
    get classList() { const c = this.cls; return { add: (...a) => a.forEach((x) => c.add(x)), remove: (...a) => a.forEach((x) => c.delete(x)), contains: (x) => c.has(x), toggle: (x, f) => ((f === undefined ? !c.has(x) : f) ? c.add(x) : c.delete(x)) } }
    set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)) } get className() { return [...this.cls].join(" ") }
    set innerHTML(v) { this._html = v; this.kids = []; this.q = {} } get innerHTML() { return this._html || "" }
    get firstChild() { return this.querySelector("*") }
    querySelector(s) { if (!this.q[s]) { this.q[s] = new El("x"); this.q[s].parent = this } return this.q[s] }
    querySelectorAll(s) { return [this.querySelector(s + "#1"), this.querySelector(s + "#2")] }
    append(...a) { for (const e of a) { e.parent = this; this.kids.push(e) } }
    remove() { if (this.parent) this.parent.kids = this.parent.kids.filter((x) => x !== this); this.parent = null }
    setAttribute() { } addEventListener() { }
  }
  const find = (e, id) => { for (const k of e.kids) { if (k.id === id) return k; const r = find(k, id); if (r) return r } return null };
  const D = { hidden: false, visibilityState: "visible", head: new El("head"), body: new El("body"), createElement: (t) => new El(t), getElementById: (id) => find(D.body, id),
    querySelector: () => null, querySelectorAll: () => [], addEventListener() { }, fonts: { add() { } } };
  const base = "http://t/app/", rel = (u) => String(u).replace(base, "").replace(/\?.*$/, "");
  const ctx = {
    console, URL, Math, JSON, Object, Array, String, Number, Set, Map, Promise, Error, RegExp, isFinite, AbortController,
    Date: class extends Date { static now() { return now } }, performance: { now: () => now - 1e6 },
    setTimeout: (f, ms) => addT(f, ms), clearTimeout: (id) => timers.delete(id), setInterval: (f, ms) => addT(f, ms), clearInterval: (id) => timers.delete(id),
    addEventListener() { }, document: D, navigator: { onLine: true, connection: { saveData: false, effectiveType: "4g", addEventListener() { } } }, location: { hash: "#/", href: base },
    sessionStorage: { getItem: () => null, removeItem() { } }, localStorage: { getItem: () => null }, matchMedia: () => ({ matches: true }), innerWidth: 390,
    store: { get: (k, d) => (store.has(k) ? JSON.parse(store.get(k)) : d), set: (k, v) => store.set(k, JSON.stringify(v)) },
    OFF: true, keepAwake() { }, psetBoard: () => false, parkLoad: () => Promise.resolve(), loadScript: () => Promise.resolve(),
    Image: class { set src(v) { this._s = v } decode() { return Promise.resolve() } }, FontFace: undefined,
    caches: { open: async () => { if (o.cacheFail) throw Error("快取打不開"); return { keys: async () => [...cache.keys()].map((url) => ({ url })), match: async (u) => (cache.has(u) ? { headers: { get: () => null } } : undefined), put: async (u) => { cache.set(u, 1) }, delete: async (u) => cache.delete(u) } } },
    fetch: (u) => {
      if (rel(u) === "data/preload.json") {
        if (o.list === "hang") return new Promise(() => { });
        if (o.list === "fail") return Promise.reject(Error("離線"));
        return Promise.resolve({ ok: true, json: async () => JSON.parse(JSON.stringify(o.list || LIST)) });
      }
      return new Promise((ok) => addT(() => ok({ ok: true, status: 200, headers: { get: () => null }, clone() { return this } }), 200));
    }
  };
  vm.createContext(ctx); vm.runInContext("this.window=this;", ctx);
  vm.runInContext(BGP_SRC + ";", ctx);
  vm.runInContext((o.src || PRE_SRC) + "\n;this.__P={PRE,preloadAll};", ctx);
  ctx.PRE_FIRST.then(() => { firstOk = true });
  const run = async (ms) => {
    const end = now + ms;
    while (now < end) {
      now = Math.min(end, now + 10);
      for (; ;) {
        let best = null; for (const [id, x] of timers) if (x.t <= now && (!best || x.t < best[1].t)) best = [id, x];
        if (!best) break; timers.delete(best[0]); try { best[1].fn() } catch (e) { } await flush(2);
      }
      await flush(2);
    }
  };
  return { ctx, P: ctx.__P, run, D, ov: () => D.getElementById("preov"), firstOk: () => firstOk };
}

test("① 清單還沒抓回來，下載畫面就已經蓋上（開頭畫面的「繼續」不會先露出來給人點）", async () => {
  const H = phone({ list: "hang" });
  const p = H.P.preloadAll();   /* 不等：同步段跑完就檢查 */
  assert.ok(H.ov(), "呼叫 preloadAll 的同步段就要有 #preov");
  assert.ok(!H.ov().classList.contains("out"), "不是淡出中");
  await H.run(3000);
  assert.ok(H.ov(), "清單卡住 3 秒，下載畫面還在");
  assert.equal(H.firstOk(), false, "清單沒回來，首批不放行");
  void p;
});

test("② 清單抓不到：下載畫面拿掉、首批放行", async () => {
  const H = phone({ list: "fail" });
  H.P.preloadAll(); assert.ok(H.ov(), "先蓋上");
  await H.run(500);
  assert.equal(H.ov(), null, "抓不到清單，下載畫面要拿掉");
  assert.equal(H.firstOk(), true, "首批放行");
});

test("② 快取打不開：下載畫面拿掉、首批放行", async () => {
  const H = phone({ cacheFail: true });
  H.P.preloadAll(); assert.ok(H.ov(), "先蓋上");
  await H.run(500);
  assert.equal(H.ov(), null, "快取打不開，下載畫面要拿掉");
  assert.equal(H.firstOk(), true, "首批放行");
});

test("③ 清單卡住超過 4 秒，按「先進去逛」不出錯、畫面拿掉、首批放行", async () => {
  const H = phone({ list: "hang" });
  H.P.preloadAll(); const ov = H.ov();
  await H.run(4500);
  const k = ov.querySelector(".pre-skip");
  assert.equal(k.hidden, false, "4 秒後「先進去逛」出現");
  assert.equal(typeof k.onclick, "function", "按鈕有綁點擊");
  assert.doesNotThrow(() => k.onclick(), "清單還沒回來時按下不能出錯（preEnd 要先宣告）");
  assert.equal(H.ov(), null, "下載畫面拿掉");
  await H.run(50);
  assert.equal(H.firstOk(), true, "首批放行");
});

test("④ 正常路徑：首批下載完，下載畫面淡出後移除", async () => {
  const H = phone({});
  H.P.preloadAll(); assert.ok(H.ov(), "先蓋上");
  await H.run(5000);
  assert.equal(H.P.PRE.first, true, "首批好了");
  assert.equal(H.firstOk(), true, "首批放行");
  assert.equal(H.ov(), null, "下載畫面已移除");
});

test("⑤ 改壞驗證：ovMake() 挪回 await 之後，①要抓得到", async () => {
  const fetchLine = PRE_SRC.split("\n").find((s) => s.includes('fetch("data/preload.json"'));
  assert.ok(fetchLine, "找得到抓清單那行");
  assert.ok(PRE_SRC.indexOf("};ovMake();") >= 0 && PRE_SRC.indexOf("};ovMake();") < PRE_SRC.indexOf(fetchLine), "現在 ovMake() 在抓清單之前");
  const bad = PRE_SRC.replace("};ovMake();", "};").replace(fetchLine, fetchLine + "\n  ovMake();");
  assert.notEqual(bad, PRE_SRC);
  const H = phone({ list: "hang", src: bad });
  H.P.preloadAll();
  assert.equal(H.ov(), null, "改壞版：同步段結束時沒有下載畫面（就是 W26 的形狀）");
  await H.run(3000);
  assert.equal(H.ov(), null, "改壞版：清單卡住時一直沒有下載畫面，開頭畫面整個露出來");
});

test("〔原始碼〕⑥ 淡出中的下載畫面不吃點擊：#preov.out 有 pointer-events:none", () => {
  const m = CSS.match(/#preov\.out\{([^}]*)\}/);
  assert.ok(m, "m.css 有 #preov.out 規則");
  assert.match(m[1], /pointer-events:\s*none/, "#preov.out 要有 pointer-events:none");
});
