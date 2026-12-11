// 12/11 開發者回報（iPhone 截圖）：練功房「選難度」分組標題「宗師之境」被右邊說明小字擠成「宗師之／境」兩行。
// 修法（07z5-cpuroom.js 的 .cr-pick .cr-sec h4）：標題不折行（flex:none＋nowrap），整列可換行；說明放得下留在右邊，放不下整段換到下一行，兩行平均分。
// 驗：①分組標題那一列可以換行、標題不縮也不折行 ②說明小字可以縮、靠右、平均分行 ③三種分組列（難度、掌櫃、棋風）都用同一個 h4＞span＋small 結構
//     ④改壞驗證：拿掉標題不折行、拿掉整列換行，①要被抓到
// 實際版面另在無頭 Chrome 量過 320～768 寬、中英文 77 個標題（PR 描述有數字）；這支只能比對原始碼。
// 用法：node source/run-tests.js test-cr-pick-title-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07z5-cpuroom.js"), "utf8").replace(/\r\n/g, "\n");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
/* 取某個選擇器的宣告（同一選擇器出現多次就合併），拆成 {屬性: 值} */
function rule(S, sel) {
  const out = {}; let i = 0, n = 0;
  for (;;) { i = S.indexOf(sel + "{", i); if (i < 0) break; const j = S.indexOf("}", i); n++;
    S.slice(i + sel.length + 1, j).split(";").forEach(d => { const k = d.indexOf(":"); if (k > 0) out[d.slice(0, k).trim()] = d.slice(k + 1).trim() }); i = j }
  assert.ok(n > 0, "找不到 CSS 規則：" + sel);
  return out;
}
function checkTitle(S) {
  const h = rule(S, ".cr-pick .cr-sec h4"), sp = rule(S, ".cr-pick .cr-sec h4>span");
  assert.equal(h.display, "flex", "分組標題列要是 flex");
  assert.equal(h["flex-wrap"], "wrap", "說明太長時整段換到下一行，不能硬塞同一行把標題擠扁");
  assert.equal(sp.flex, "none", "標題不能被說明擠縮");
  assert.equal(sp["white-space"], "nowrap", "標題「宗師之境」不能折成兩行");
}

test("〔原始碼〕①分組標題列可以換行，標題不縮、不折行", () => checkTitle(SRC));

test("〔原始碼〕②說明小字可以縮、靠右、換行時平均分", () => {
  const s = rule(SRC, ".cr-pick .cr-sec h4 small");
  assert.equal(s["min-width"], "0", "小字要能縮，不能把整列撐寬");
  assert.equal(s["margin-left"], "auto", "放得下時靠右");
  assert.equal(s["text-wrap"], "balance", "換到下一行時兩行平均，不留一個字掉到第二行");
  assert.ok(!("white-space" in s) || s["white-space"] !== "nowrap", "小字不能設不折行，不然窄螢幕會超出框");
});

test("〔原始碼〕③難度、掌櫃、棋風三種分組列都是 h4＞span＋small", () => {
  const n = (SRC.match(/<h4><span>/g) || []).length;
  assert.equal(n, 3, "應有 3 處分組標題（難度分組、笑面掌櫃、棋風），實際 " + n);
  assert.equal((SRC.match(/<h4><span>.*?<\/span><small/g) || []).length, 3, "每處標題後面都要接說明 small，CSS 才套得到");
});

test("〔原始碼〕④改壞驗證：拿掉標題不折行、拿掉整列換行，①都要抓到", () => {
  const bad1 = swap(SRC, ".cr-pick .cr-sec h4>span{flex:none;white-space:nowrap}", "");
  assert.throws(() => checkTitle(bad1), /找不到 CSS 規則/);
  const bad2 = swap(SRC, "display:flex;flex-wrap:wrap;align-items:baseline", "display:flex;align-items:baseline");
  assert.throws(() => checkTitle(bad2), /換到下一行/);
  const bad3 = swap(SRC, ".cr-pick .cr-sec h4>span{flex:none;white-space:nowrap}", ".cr-pick .cr-sec h4>span{flex:none}");
  assert.throws(() => checkTitle(bad3), /折成兩行/);
  console.log("改壞 3 種都有被抓到（對照組：原檔 ① 通過）");
});
