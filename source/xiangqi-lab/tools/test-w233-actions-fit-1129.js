// W233（11/28 iMac Claude 2 建置號 3 iPad 驗收，P3）：11 吋 iPad 橫向、3D 同桌右欄的按鈕列，「新局」兩個字擠成直排兩行。
// 原因：橫向矮螢幕（m.css「(max-height:620px),(orientation:landscape) and (max-height:820px)」）按鈕改成橫排，
//   3D 右欄 6 顆（翻轉、新局、提和、認輸、擺盤、合作）時每顆只剩 54px（瀏覽器 1180×820 實測）；主按鈕「新局」的紅圓圈 30px＋間距 4px＋兩個字 23px＝57px，放不下就換行。
// 修法：同一條規則裡主按鈕圓圈改成 24px（跟其他按鈕的圖示一樣寬），24＋4＋23＝51px。直向（圓圈 42px、上下排）不動。
// 這支從 m.css 實際解析那條媒體查詢裡的數值來算，不是比對字串。用法 node --test xiangqi-lab/tools/test-w233-actions-fit-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const CSS = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m.css"), "utf8").replace(/\r\n/g, "\n");
const MQ = "@media (max-height:620px),(orientation:landscape) and (max-height:820px){";
const SLOT = 54;   /* 11 吋 iPad 橫向、3D 右欄 6 顆按鈕時每顆的寬度（px） */

/* 取出一個 @media 區塊（數大括號），回區塊內文 */
function block(css, head) {
  const i = css.indexOf(head); assert.ok(i >= 0, "找不到媒體查詢 " + head);
  let d = 0, j = i + head.length - 1;
  for (; j < css.length; j++) { if (css[j] === "{") d++; else if (css[j] === "}") { d--; if (!d) break } }
  return css.slice(i + head.length, j);
}
/* 規則 sel 的宣告（完全相同的選擇器、最後一條算數）；回 {屬性: 值} */
function rule(body, sel) {
  const re = new RegExp("(?:^|[}\\s])" + sel.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}", "g");
  let m, last = null; while ((m = re.exec(body))) last = m[1];
  assert.ok(last != null, "找不到規則 " + sel);
  return Object.fromEntries(last.split(";").filter(Boolean).map((d) => { const k = d.indexOf(":"); return [d.slice(0, k).trim(), d.slice(k + 1).trim()] }));
}
const px = (v) => { const m = /^(\d+(?:\.\d+)?)px$/.exec(String(v)); assert.ok(m, "要是 px：" + v); return +m[1] };

test("橫向矮螢幕：主按鈕圓圈＋間距＋兩個字放得進 54px，「新局」不換行", () => {
  const B = block(CSS, MQ), btn = rule(B, ".actions button"), pri = rule(B, ".actions button.pri .ic");
  assert.equal(btn["flex-direction"], "row", "這條規則是橫排（圖示在字左邊），寬度才會不夠");
  const need = px(pri.width) + px(btn.gap) + 2 * px(btn["font-size"]);
  assert.ok(need <= SLOT, `主按鈕要 ${need}px，右欄每顆只有 ${SLOT}px`);
  assert.equal(px(pri.width), px(pri.height), "圓圈要正圓"); assert.equal(px(pri["border-radius"]) * 2, px(pri.width), "圓角是半徑");
});

test("一般按鈕的圖示也放得進（每顆都是圖示＋間距＋兩個字）", () => {
  const B = block(CSS, MQ), btn = rule(B, ".actions button"), ic = rule(B, ".actions button .ic");
  assert.ok(px(ic["font-size"]) * 1.4 + px(btn.gap) + 2 * px(btn["font-size"]) <= SLOT, "一般圖示（約 font-size×1.4 寬）");
});

test("直向（媒體查詢外）的大圓圈 42px、上下排照舊，沒被一起改小", () => {
  const top = CSS.slice(0, CSS.indexOf(MQ));
  const pri = rule(top, ".actions button.pri .ic"), btn = rule(top, ".actions button");
  assert.equal(pri.width, "42px"); assert.equal(btn["flex-direction"], "column");
});
