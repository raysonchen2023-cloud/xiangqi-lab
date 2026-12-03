/* 12/03 W283 上線前 W74（Play 0947-mini 讀正式 CDN）千秋盃頁讀取失敗：data/inkfx/layers/sui_2_bg.webp 本機 404。
   07k-inkfx 的分層圖以前用 decode() 等：第一次 404 就整組移除，00-util 換去 CDN 重抓的那一次沒人等。改用 ifxLayerWait。
   檢查（實跑 07k 裡的 ifxLayerWait，元素用 Node 的 EventTarget 假造；00-util 的全域監聽在 window 捕獲階段先跑，這裡照那個順序：先設 cdnTry、再發元素的 error）：
   ① 直接載好 → 過；② 已經載好（complete＋naturalWidth）→ 立刻過；③ 本機 404、00-util 換去 CDN、CDN 載好 → 過（以前會失敗）；
   ④ 本機 404、00-util 沒換（不是 data/ 或已經試過）→ 失敗；⑤ 本機 404、換去 CDN 也 404 → 失敗；⑥ layers() 確實改用 ifxLayerWait；⑦ 改壞驗證
   用法 node --test xiangqi-lab/tools/test-inkfx-layer-cdn-1203.js（或 node source/run-tests.js test-inkfx-layer-cdn-1203.js） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07k-inkfx.js"), "utf8");

function load(src) {
  const a = src.indexOf("function ifxLayerWait("), b = src.indexOf("\n", a);
  assert.ok(a > 0, "找不到 ifxLayerWait");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(src.slice(a, b) + ";this.f=ifxLayerWait", ctx);
  return ctx.f;
}
class Img extends EventTarget { constructor() { super(); this.complete = false; this.naturalWidth = 0; this.dataset = {}; } }
const fire = (e, t) => e.dispatchEvent(new Event(t));
const settle = (p) => p.then(() => "過", () => "失敗");
const tick = () => new Promise((r) => setImmediate(r));

async function run(f, steps) {
  const e = new Img(), p = settle(f(e));
  for (const s of steps) { await tick(); s(e); }
  return Promise.race([p, tick().then(tick).then(() => "還在等")]);
}
const cdnErr = (e) => { e.dataset.cdnTry = "1"; fire(e, "error"); };   /* 00-util 先換 src、設 cdnTry，元素自己的 error 才跑 */

test("①～⑤ 各種載入情況", async () => {
  const f = load(SRC);
  assert.equal(await run(f, [(e) => fire(e, "load")]), "過", "① 直接載好");
  { const e = new Img(); e.complete = true; e.naturalWidth = 640; assert.equal(await settle(f(e)), "過", "② 已載好"); }
  assert.equal(await run(f, [cdnErr, (e) => fire(e, "load")]), "過", "③ 本機 404、CDN 載好");
  assert.equal(await run(f, [(e) => fire(e, "error")]), "失敗", "④ 沒換去 CDN");
  assert.equal(await run(f, [cdnErr, (e) => fire(e, "error")]), "失敗", "⑤ CDN 也 404");
});

test("⑥ layers() 等圖層用 ifxLayerWait，不再用 decode()", () => {
  const i = SRC.indexOf("  layers(C,f){"), j = SRC.indexOf("\n  ", SRC.indexOf("Promise.all(lays", i));
  const body = SRC.slice(i, j < 0 ? undefined : j);
  assert.match(body, /Promise\.all\(lays\.map\(ifxLayerWait\)\)/);
  assert.doesNotMatch(body, /e\.decode\?e\.decode\(\)/);
});

test("⑦ 改壞驗證：拿掉「等 CDN 那一次」，③ 就會失敗", async () => {
  const bad = SRC.replace('if(n===1&&e.dataset&&e.dataset.cdnTry==="1")return;', "");
  assert.notEqual(bad, SRC, "改壞有套上");
  assert.equal(await run(load(bad), [cdnErr, (e) => fire(e, "load")]), "失敗");
});
