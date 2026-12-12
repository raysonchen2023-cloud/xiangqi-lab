// 12/12 開發者手機截圖（練功房・選難度）：
//   「點了某一級之後就會收起，這操作方式不順，應該多一個確定按鈕」「為什麼顏色沒有一致」（登堂入室、宗師之境兩卷淡掉）。
// 修法（07z5-cpuroom.js crPick）：點級數、棋風、掌櫃真功夫只先選起來（亮框），換級數時棋風那段跟著換；按底下「確定」才存、才收起。
//   建議先贏前一卷的分組不再淡掉（拿掉 .cr-sec.dim 的 opacity），只留「可以直接選，建議先贏過前一卷」小字。
// 驗：①點級數、點掌櫃真功夫不收起、不存 ②「確定」存級數、真功夫、棋風再收起 ③分組不淡掉 ④改壞驗證
// 實際點選在 PR 預覽站另外看過（PR 描述有截圖）；這支比對原始碼。
// 用法：node source/run-tests.js test-cr-pick-confirm-1212.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07z5-cpuroom.js"), "utf8").replace(/\r\n/g, "\n");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
function pick(S) { const i = S.indexOf("function crPick("); assert.ok(i >= 0, "找不到 crPick"); const j = S.indexOf("\nfunction ", i + 10); return S.slice(i, j < 0 ? S.length : j) }
function handler(P, sel) { const i = P.indexOf(sel); assert.ok(i >= 0, "找不到 " + sel); const j = P.indexOf("x.onclick=", i) >= 0 && P.indexOf("x.onclick=", i) - i < 80 ? P.indexOf("x.onclick=", i) : P.indexOf(".onclick=", i); return P.slice(j, P.indexOf("});", j) + 3) }
function check(S) {
  const P = pick(S);
  const lv = handler(P, 'b.querySelectorAll("[data-l]")');
  assert.ok(!/closeSheet\(/.test(lv), "點級數不能直接收起");
  assert.ok(!/store\.set\("cpuLevel"/.test(lv), "點級數只先選起來，按確定才存");
  const zx = handler(P, 'b.querySelector("[data-zx]")');
  assert.ok(!/closeSheet\(/.test(zx) && !/store\.set\("zgX"/.test(zx), "點掌櫃真功夫也只先選起來");
  assert.ok(P.includes('id="crOk"'), "面板底下要有確定按鈕");
  const ok = P.slice(P.indexOf('querySelector("#crOk").onclick'));
  assert.ok(/store\.set\("cpuLevel",L\)/.test(ok) && /store\.set\("zgX",X\)/.test(ok) && /store\.set\("cpuSty",Y\)/.test(ok), "確定要存級數、真功夫、棋風");
  assert.ok(/closeSheet\(\);crPaint\(P\)/.test(ok), "確定後收起並重畫練功房");
  assert.ok(!/\.cr-sec\.dim\{opacity/.test(S), "分組不再淡掉，顏色一致");
}
test("〔原始碼〕①②③點了先選起來、按確定才存才收起、分組顏色一致", () => check(SRC));
test("〔改壞驗證〕點級數又直接收起、存檔，或分組又淡掉，都要被抓到", () => {
  const bad = [
    ["點級數直接收起", swap(SRC, "sty()});\n    {const z", "closeSheet()});\n    {const z")],
    ["沒有確定按鈕", swap(SRC, '<div class="cr-ok"><button type="button" id="crOk">確定</button></div>', "")],
    ["分組又淡掉", swap(SRC, ".cr-pick{display:grid;gap:10px}", ".cr-pick{display:grid;gap:10px}.cr-pick .cr-sec.dim{opacity:.5}")],
    ["確定沒存棋風", swap(SRC, 'store.set("cpuSty",Y)', "0")],
  ];
  for (const [nm, S] of bad) { assert.notEqual(S, SRC, nm + "：改壞沒套上"); assert.throws(() => check(S), nm + "：沒被抓到"); console.log("改壞有被抓到：" + nm) }
});
