// 12/16 開發者看了一手千秋說「玩法莫名其妙」，選單選「先藏入口，改成象棋玩法」：三國戰役清單上的試玩入口先藏起來，網址照舊能開。
// 驗法：vm 跑 07g-battle.js 入口那一句的原文，確認產生的入口連結 display:none、aria-hidden，網址 #/battle/yishou/0 不變；附改壞驗證。
// 用法：node source/run-tests.js test-yishou-hidden-1216.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const BT = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07g-battle.js"), "utf8").replace(/\r\n/g, "\n");
/* 切出 list() 裡「三國才有的試玩入口」那一段三元式，照原文求值 */
function entry(src, k) {
  const a = src.indexOf('(k==="sanguo"&&typeof YishouGo==="function"?'), b = src.indexOf(':"")', a);
  assert.ok(a > 0 && b > a, "找不到試玩入口那一句");
  return vm.runInNewContext(src.slice(a, b + 4), { k, YishouGo() {}, btgEn: () => false });
}
test("三國清單的一手千秋入口藏起來（display:none、aria-hidden），網址不變；其他朝代沒有入口", () => {
  const h = entry(BT, "sanguo");
  assert.match(h, /href="#\/battle\/yishou\/0"/);
  assert.match(h, /style="display:none"/);
  assert.match(h, /aria-hidden="true"/);
  assert.equal(entry(BT, "han"), "");
});
test("改壞驗證：入口改回看得見的樣式，就抓得到", () => {
  const a = 'style="display:none" aria-hidden="true"';
  assert.equal(BT.split(a).length, 2, "改壞點要剛好出現一次");
  const h = entry(BT.replace(a, 'style="text-decoration:none;font-weight:800"'), "sanguo");
  assert.doesNotMatch(h, /display:none/);
});
