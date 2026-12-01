// W199（12/2）：原生 iPad 的窄視窗（375 寬）安全區上緣 75px，頂欄已經在視窗鈕下面，W126 多留的 76px 把「晉級賽／練功房」擠到切字。
// 解析 m.css 最後一條 xq-ipcompat 頂欄內距，照 CSS clamp／calc 的意思實算。用法 node --test xiangqi-lab/tools/test-w199-ipcompat-safe-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const CSS = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m.css"), "utf8").replace(/\r\n/g, "\n").replace(/\/\*[\s\S]*?\*\//g, "");

/* 同一個選擇器、都有 !important，後面的蓋前面的：取最後一條，算出指定安全區上緣時的左內距 */
function padLeft(css, safeT) {
  const all = [...css.matchAll(/html\.xq-ipcompat body #topbar\{padding-left:([^}]*?)!important\}/g)];
  assert.ok(all.length > 0, "m.css 有 xq-ipcompat 的頂欄內距");
  const v = all[all.length - 1][1].trim();
  const m = v.match(/^clamp\((\d+)px,calc\(\((\d+)px - var\(--safeT\)\)\*(\d+)\),(\d+)px\)$/);
  if (!m) { assert.match(v, /^\d+px$/, "看不懂的寫法：" + v); return parseFloat(v) }
  const [lo, at, k, hi] = m.slice(1).map(Number);
  return Math.max(lo, Math.min((at - safeT) * k, hi));
}

test("原生 iPad 視窗（安全區上緣 75px）頂欄左邊只留 6px；相容視窗（上緣 0～59px）照舊留 76px", () => {
  for (const t of [70, 75, 90]) assert.equal(padLeft(CSS, t), 6, "上緣 " + t);
  for (const t of [0, 20, 24, 47, 59]) assert.equal(padLeft(CSS, t), 76, "上緣 " + t);
});

test("改壞驗證：只剩 W126 那條、門檻拿掉，都判得出來", () => {
  const i = CSS.lastIndexOf("html.xq-ipcompat body #topbar{");
  const old = CSS.slice(0, i) + CSS.slice(CSS.indexOf("}", i) + 1);
  assert.equal(padLeft(old, 75), 76, "拿掉 W199 那條，375 寬又會擠");
  const bad = CSS.replace("(70px - var(--safeT))", "(170px - var(--safeT))");
  assert.notEqual(bad, CSS, "有改到");
  assert.equal(padLeft(bad, 75), 76, "門檻改大就不退回");
});

test("W199 那條寫在最外層，不在 @media 裡；--safeT 就是安全區上緣", () => {
  const i = CSS.lastIndexOf("html.xq-ipcompat body #topbar{");
  assert.equal(CSS.slice(0, i).split("{").length, CSS.slice(0, i).split("}").length);
  assert.match(CSS, /--safeT:env\(safe-area-inset-top\)/);
});
