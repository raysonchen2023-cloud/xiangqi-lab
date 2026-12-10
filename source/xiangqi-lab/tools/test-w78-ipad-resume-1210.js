// W78（12/10，建置 16 的 iPad Air 4 實機，iPadOS 26.2）：切到別的 App 再回來，整頁停在 1.673 倍（820／490），開頭畫面破版，「還原大小」也救不回。
// 修法：iOS App 一開就把 viewport 的最大倍數固定在 1（m/07x-zoom.js zmNatLock）。網頁版、Android 不動。
// 這支在 vm 裡跑 07x 整份，看載入後 viewport 變成什麼；系統夾住倍數的效果只有實機驗得到（原版 6 輪壞 5 輪，修正後 8 輪都正常）。
// 用法：node --test xiangqi-lab/tools/test-w78-ipad-resume-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07x-zoom.js"), "utf8").replace(/\r\n/g, "\n");
const VP = "width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no";
function load(win, content, src) {
  let c = content, writes = 0; const timers = [];
  const meta = { getAttribute: k => k === "content" ? c : null, setAttribute(k, v) { assert.equal(k, "content"); writes++; c = v } };
  const vv = { scale: 1, addEventListener() { } };
  const ctx = vm.createContext({
    window: Object.assign({ visualViewport: vv }, win), addEventListener() { }, setTimeout: f => { timers.push(f); return 1 }, requestAnimationFrame() { },
    document: { addEventListener() { }, querySelector: s => s === 'meta[name="viewport"]' && content !== null ? meta : null, querySelectorAll: () => [] }
  });
  vm.runInContext(src || SRC, ctx);
  return { ctx, vv, get c() { return c }, get writes() { return writes }, run() { while (timers.length) timers.shift()() } };
}
const cap = p => ({ XQ_NATIVE: true, Capacitor: { getPlatform: () => p } });

test("W78 iOS App：載入 07x 後 viewport 最大倍數固定在 1，原本的設定都還在，只寫一次；再呼叫不重複加", () => {
  const e = load(cap("ios"), VP);
  assert.equal(e.c, VP + ",maximum-scale=1"); assert.equal(e.writes, 1);
  assert.equal(e.ctx.zmNatLock(), false); assert.equal(e.c, VP + ",maximum-scale=1");
});

test("W78 iOS App：「還原大小」、回首頁那條救援跑完，最大倍數還是鎖著，不會被換掉", () => {
  const e = load(cap("ios"), VP); e.vv.scale = 1.673;
  e.ctx.zmFixAll(true); e.run();
  assert.equal(e.c, VP + ",maximum-scale=1");
});

test("W78 網頁版、Android 不動 viewport：網頁的「還原大小」照舊暫時加 maximum-scale 再換回", () => {
  for (const [nm, w] of [["網頁", {}], ["網頁（XQ_NATIVE=false）", { XQ_NATIVE: false, Capacitor: { getPlatform: () => "web" } }], ["Android", cap("android")], ["沒有 Capacitor", { XQ_NATIVE: true }]]) {
    const e = load(w, VP); assert.equal(e.c, VP, nm); assert.equal(e.writes, 0, nm);
  }
  const e = load({}, VP); e.vv.scale = 1.8;
  assert.equal(e.ctx.zmVVReset(), true); assert.equal(e.c, VP + ",maximum-scale=1"); e.run(); assert.equal(e.c, VP);
});

test("W78 找不到 viewport、getPlatform 丟錯都不會讓 07x 載入失敗", () => {
  assert.equal(load(cap("ios"), null).ctx.zmNatLock(), false);
  const e = load({ XQ_NATIVE: true, Capacitor: { getPlatform() { throw new Error("x") } } }, VP);
  assert.equal(e.c, VP); assert.equal(typeof e.ctx.zmAttach, "function");
});

test("W78 改壞驗證：拿掉載入時那一行呼叫，iOS App 的 viewport 就不會鎖", () => {
  const bad = SRC.replace("\nzmNatLock();\n", "\n"); assert.notEqual(bad, SRC, "改壞有套上");
  assert.equal(load(cap("ios"), VP, bad).c, VP);
});
