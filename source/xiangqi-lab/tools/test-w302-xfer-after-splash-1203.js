// W302（12/3）：換手機時舊機冷開機讀到回條，「進度已經轉到新手機」提示在開頭畫面（body.xqt-on）或載入畫面（#preov）還開著時就跳出，兩層疊在一起不好讀。
// 修法：05b-save.js xf2Moved 等兩個都關掉才跳。用 vm 跑 05b-save.js 真的 xf2Watch／xf2Moved，假的 document、計時器、xf2Check。
// 用法：node source/run-tests.js test-w302-xfer-after-splash-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const S = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "05b-save.js"), "utf8").replace(/\r\n/g, "\n");
const i = S.indexOf("let XF2_T=null;"), j = S.indexOf("if(typeof xfUpload===\"function\"", i);
assert.ok(i > 0 && j > i, "切不到 xf2Watch 那一段");
const SRC = S.slice(i, j);
assert.ok(SRC.includes("function xf2Moved(") && SRC.includes("function xf2Watch("), "這一段要有 xf2Moved 和 xf2Watch");
const GUARD = 'if(busy){setTimeout(()=>xf2Moved(at),1500);return}';

/* splash：{title, preov} 開頭畫面、載入畫面是否開著（測試中途可改）；計時器手動推進 */
function make(src, splash) {
  const store = new Map([["xq_xfOut", JSON.stringify({ id: "cb702089d20e3ff141e2", ah: "129e8b9d", exp: Date.now() + 600e3 })]]);
  const modals = [], timers = [];
  const document = {
    body: { classList: { contains: (c) => c === "xqt-on" && !!splash.title } },
    getElementById: (id) => (id === "preov" && splash.preov ? {} : null),
  };
  const c = vm.createContext({ JSON, Date, Promise, document,
    window: { XQNet: {} },
    localStorage: { getItem: (k) => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) },
    setTimeout: (f, ms) => { timers.push({ f, ms }); return timers.length }, clearTimeout: () => {},
    xf4KidOff: () => false, fmtAt: () => "12/3 09:00",
    xf2Check: async () => { store.delete("xq_xfOut"); return { st: "moved", at: 1764723600000 } },
    modal: (html, btns) => { modals.push(html); return {} } });
  vm.runInContext(src + "\n;this.xf2Watch=xf2Watch;", c);
  /* 推進一個排著的計時器 */
  const tick = () => { const t = timers.shift(); if (t) t.f(); return !!t };
  return { c, modals, timers, tick };
}
const flush = () => new Promise((r) => setImmediate(r));

async function coldOpen(src, splash) {
  const x = make(src, splash); x.c.xf2Watch(); await flush(); return x;
}

test("開頭畫面還開著（body.xqt-on）：讀到回條先不跳；關掉後只跳一次", async () => {
  const sp = { title: true }, x = await coldOpen(SRC, sp);
  assert.equal(x.modals.length, 0, "開頭畫面開著時不能跳");
  x.tick(); x.tick(); assert.equal(x.modals.length, 0, "還沒關就繼續等");
  sp.title = false; x.tick();
  assert.equal(x.modals.length, 1, "關掉後跳一次"); assert.match(x.modals[0], /進度已經轉到新手機/); assert.match(x.modals[0], /12\/3 09:00/);
  assert.equal(x.timers.length, 0, "跳過之後不再排計時器"); x.tick(); assert.equal(x.modals.length, 1, "不會重複跳");
});

test("載入畫面（#preov）還開著：一樣等關掉才跳", async () => {
  const sp = { preov: true }, x = await coldOpen(SRC, sp);
  assert.equal(x.modals.length, 0); assert.equal(x.timers[0].ms, 1500);
  sp.preov = false; x.tick(); assert.equal(x.modals.length, 1);
});

test("沒有開頭畫面：照舊馬上跳", async () => {
  const x = await coldOpen(SRC, {});
  assert.equal(x.modals.length, 1); assert.equal(x.timers.length, 0);
});

test("讀不到畫面狀態（沒有 document）：當成沒有開頭畫面，照舊馬上跳、不卡住", async () => {
  const x = make(SRC, {}); x.c.document = undefined; x.c.xf2Watch(); await flush();
  assert.equal(x.modals.length, 1); assert.equal(x.timers.length, 0);
});

test("改壞驗證：拿掉「等開頭畫面關掉」，提示又疊在開頭畫面上（原版對照組照樣等）", async () => {
  assert.ok(SRC.includes(GUARD), "原版要有這段等待");
  const bad = SRC.replace(GUARD, "");
  assert.notEqual(bad, SRC, "要真的拿掉那一段");
  console.log("改壞：從 xf2Moved 拿掉 " + GUARD);
  const b = await coldOpen(bad, { title: true });
  assert.equal(b.modals.length, 1, "這就是 W302 的樣子：開頭畫面還在就跳");
  const g = await coldOpen(SRC, { title: true });
  assert.equal(g.modals.length, 0, "原版對照組：開頭畫面還在就不跳");
});
