// 12/20 #842 驗收發現：經典站選棋盤風格「跟著朝代」時，parkLook 給的 LOOK.img 是棋盤風格畫的 SVG（data:image/svg+xml），
//   寫實棋席的 drawLocalBoard 不收，掉回舊棋盤：河界固定寫「楚 河 漢 界」、翻面不對調，跟平面不一致。
// 驗法：從 park3d.js 取出 drawLocalBoard 那一句判斷，做成函式實跑：棋盤風格產生的 SVG 要走寫實棋盤；自訂 png／網址、自選風格照舊不走。
//   最後一項改壞驗證：拿掉放行 SVG 的那一段要紅。
// 用法：node source/run-tests.js test-classic-river-flip-1220.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const P3 = fs.readFileSync(path.join(__dirname, "..", "src", "park3d.js"), "utf8").replace(/\r\n/g, "\n");
const SVG_OK = "||/^data:image\\/svg\\+xml/.test(LOOK.img)";
function cond(src) {
  const m = src.match(/if\((\(!theme\|\|theme==="auto"\|\|theme==="wood3d"\)&&\(.*?\))\)\{window\.XQRealSalon\.board\(/);
  assert.ok(m, "找不到 drawLocalBoard 的寫實棋盤判斷");
  return new Function("theme", "LOOK", "return " + m[1]);
}
function check(src) {
  const f = cond(src), svg = "data:image/svg+xml;charset=utf-8,%3Csvg%3E";
  assert.equal(f("auto", { img: svg }), true, "經典＋跟著朝代（棋盤風格 SVG）要走寫實棋盤");
  assert.equal(f(undefined, { img: svg }), true, "預設風格產生的 SVG 要走寫實棋盤");
  assert.equal(f("auto", { img: "data/boards/tang.webp" }), true);
  assert.equal(f("auto", {}), true);
  assert.equal(f("auto", { img: "data:image/png;base64,xx" }), false, "其他 data: 圖片照舊不走");
  assert.equal(f("auto", { img: "https://x/y.png" }), false, "網址照舊不走");
  assert.equal(f("jade", { img: svg }), false, "自選棋盤風格照舊不走");
}
test("寫實棋席：經典站「跟著朝代」的 SVG 棋盤也走寫實棋盤（河界才會照平面翻面），自選與其他圖照舊", () => check(P3));
test("改壞驗證：拿掉放行 SVG 那段要紅", () => {
  assert.ok(P3.includes(SVG_OK), "改壞點找不到");
  const bad = P3.replace(SVG_OK, "");
  let red = false; try { check(bad) } catch (e) { red = true; console.log("改壞「拿掉 SVG 放行」→ 紅：" + e.message.split("\n")[0]) }
  assert.ok(red, "拿掉後檢查沒紅");
});
