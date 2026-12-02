// 11/30 W121-8（真人視角第二輪，11/25 報告 output/human-eye/W121_第二輪報告.md）：提示（.toast）固定在底部 bottom 90px，
//   ①確認框開著時會蓋住框裡的主按鈕（大廳斷網時「沒有網路了」蓋住安全須知「我知道了」、取暱稱「確定」）；
//   ②場景頁左下的出口（.ex-spot「↩ 回…」）和小帥泡泡也在底部，三個疊在一起。
//   修法：m.css 加一條——有確認框（body 直屬 .modal）或頁面有出口（#view .ex-spot）時，提示改到上方（避開頂欄）。
//   畫面證據（內建瀏覽器 402×874，預覽站 1beee2a0＋這條規則）：首頁沒確認框時提示照舊在底部 y745～784；開了確認框移到 y100～136，
//   不蓋「知道了」y543～587；大廳斷網時提示 y100～136，不蓋左下出口 y781～809、取暱稱「確定」y750～800、頂欄（有離線牌子時高 87）。
// 只比對 CSS（Node 排不了版）：規則在、選擇器對、位置是上方且避開頂欄、原本的 z-index 規則沒被拿掉、底部的預設照舊。用法：node --test xiangqi-lab/tools/test-w121-toast-place-1130.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", ".."), CSS = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m.css"), "utf8").replace(/\r\n/g, "\n");
/* 去掉註解，免得比對到註解裡的字 */
const C = CSS.replace(/\/\*[\s\S]*?\*\//g, "");
const rulesFor = (sel) => [...C.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter((m) => m[1].split(",").map((s) => s.trim()).includes(sel)).map((m) => m[2]);
const decl = (body, prop) => { const m = new RegExp("(?:^|;)\\s*" + prop.replace(/-/g, "\\-") + "\\s*:\\s*([^;]+)").exec(body); return m ? m[1].trim() : null };

test("有確認框開著時，提示改到上方、離頂端至少避開頂欄（不蓋框裡的主按鈕）", () => {
  const R = rulesFor("body:has(> .modal) > .toast"); assert.ok(R.length >= 1, "找得到 body:has(> .modal) > .toast 的規則");
  const pos = R.find((b) => decl(b, "top")); assert.ok(pos, "有一條設定 top");
  assert.equal(decl(pos, "bottom"), "auto", "bottom 要取消，不然 top、bottom 同時生效會被撐高");
  const px = +((/(\d+)px\)?\s*$/.exec(decl(pos, "top")) || [])[1]); assert.ok(px >= 90, "離頂端至少 90px（頂欄 63，時辰鐘模式有離線牌子時 87）");
  assert.ok(R.some((b) => decl(b, "z-index") === "9995"), "原本把提示抬到確認框上面的 z-index 規則還在");
});

test("頁面有出口（場景頁）時，提示同樣改到上方，不壓到左下的出口和小帥泡泡", () => {
  const R = rulesFor("body:has(#view .ex-spot) > .toast"); assert.ok(R.length >= 1, "找得到 body:has(#view .ex-spot) > .toast 的規則");
  const b = R.find((x) => decl(x, "top")); assert.ok(b && decl(b, "bottom") === "auto");
});

test("其他頁面照舊：.toast 預設還是在底部", () => {
  const R = rulesFor(".toast"); assert.ok(R.some((b) => /^calc\(90px \+ var\(--safeB\)\)$/.test(decl(b, "bottom") || "")), ".toast 預設 bottom:calc(90px + var(--safeB))");
  assert.ok(!R.some((b) => decl(b, "top")), "預設規則不設 top");
});
