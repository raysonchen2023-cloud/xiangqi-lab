// W63（P1，12/02 開發者「duo早就上市,馬上修正」）iPhone Duo 內螢幕（951×669 橫放）：
// 寬版對局頁（m.css 的 landscape＋min-width:900px＋min-height:600px，.view.fixed:has(> #bbox)）左右內距原本寫死 12px，
// 蓋掉通用的安全區規則；Duo 內螢幕右邊要讓 84pt 給時間、Wi-Fi，「第 3 級」難度晶片被蓋住、點右半會打開控制中心。
// 改成 12px 加上 env(safe-area-inset-left／right)；iPad 橫放安全區是 0，畫面不變。
// 用法：node --test xiangqi-lab/tools/test-w63-duo-safe-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const CSS = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m.css"), "utf8").replace(/\r\n/g, "\n");
/* 取出寬版媒體查詢那一段裡「.view.fixed:has(> #bbox){…}」的宣告 */
function wideRule(css) {
  const i = css.indexOf("@media (orientation:landscape) and (min-width:900px) and (min-height:600px){");
  if (i < 0) return null;
  const k = css.indexOf(".view.fixed:has(> #bbox){", i);
  if (k < 0) return null;
  const e = css.indexOf("}", k);
  return css.slice(k, e + 1);
}
function padOf(rule, side) { const m = new RegExp("padding-" + side + ":([^;}]+)").exec(rule || ""); return m ? m[1].trim() : null; }
function check(css) {
  const r = wideRule(css), bad = [];
  if (!r) return ["找不到寬版對局頁那條規則"];
  for (const s of ["left", "right"]) {
    const v = padOf(r, s);
    if (!v) bad.push(s + " 沒有內距");
    else if (!new RegExp("env\\(safe-area-inset-" + s + "\\b").test(v)) bad.push(s + " 內距沒加安全區：" + v);
    else if (!/12px/.test(v)) bad.push(s + " 內距少了原本的 12px：" + v);
  }
  return bad;
}
test("寬版對局頁左右內距＝12px＋安全區（Duo 內螢幕右邊讓出時間、Wi-Fi；iPad 安全區 0 不變）", () => {
  assert.deepEqual(check(CSS), []);
});
test("改壞驗證：寫死 12px、只加右邊、拿掉 12px，都抓得到", () => {
  const r = wideRule(CSS), cases = [
    ["寫死 12px（main 原本的寫法）", (c) => c.replace(r, r.replace(/padding-left:[^;}]+/, "padding-left:12px").replace(/padding-right:[^;}]+/, "padding-right:12px"))],
    ["只有右邊加安全區", (c) => c.replace(r, r.replace(/padding-left:[^;}]+/, "padding-left:12px"))],
    ["拿掉 12px 只剩安全區", (c) => c.replace(r, r.replace(/padding-right:[^;}]+/, "padding-right:env(safe-area-inset-right,0px)"))],
  ];
  for (const [nm, f] of cases) { const c2 = f(CSS); assert.notEqual(c2, CSS, nm + "：改壞沒套上"); assert.ok(check(c2).length > 0, nm + "：沒抓到"); }
});
