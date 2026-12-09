// 12/10 P3 雜項（iMac Claude 2）：中文窄螢幕版面兩處。
//   ① 頂欄時辰鐘下的船程小字（⛵ 秦・第 1 天・大雪）中文在 375 寬被切掉尾巴（首頁星晷框 160 寬，小字那格 96、字要 109）→
//      07w8-shichen.js 的 .clk-sm .clk-sl>span 改成可以換行（keep-all，只在「・」和空白後斷），中文「第 N 天」用不斷行空白；英文那段不動。
//   ② 驛路文牒標題列在 393 寬，「📜 開源授權」「🔒 隱私說明」兩顆按鈕的字折成兩行 → 00-util.js TAP44_CSS：寬 ≤480 按鈕不換行、字小一點，改由標題換行。
// 檢查：樣式和字串都在、權重蓋得過按鈕的行內樣式（!important）、英文那段沒被改到；含改壞驗證。不開瀏覽器。
// 用法：node source/run-tests.js test-p3-zh-narrow-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = p => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", p), "utf8").replace(/\r\n/g, "\n");
const UTIL = M("m/00-util.js"), W8 = M("m/07w8-shichen.js"), SET = M("m/05-settings.js"), LS = M("m/07x4-lobbysafe.js");

function tap44(src) {
  const i = src.indexOf("const TAP44_CSS=`"); assert.ok(i >= 0, "找不到 TAP44_CSS");
  const j = src.indexOf("`;", i); assert.ok(j > i, "TAP44_CSS 沒有結尾");
  return src.slice(i + 17, j);
}
/* 取某個 @media 條件底下的整段內容（只處理一層，夠用） */
function media(css, cond) {   /* 同一個條件可能有好幾段（別人的規則也用 480），全部接起來 */
  const k = "@media (" + cond + "){", out = []; let i = css.indexOf(k);
  while (i >= 0) { let d = 1, p = i + k.length; for (; p < css.length && d > 0; p++) { if (css[p] === "{") d++; else if (css[p] === "}") d-- }
    out.push(css.slice(i + k.length, p - 1)); i = css.indexOf(k, p) }
  return out.length ? out.join("\n") : null;
}
const body = (css, sel) => { const i = css.indexOf(sel + "{"); if (i < 0) return null; return css.slice(i + sel.length + 1, css.indexOf("}", i)) };

function checkShip(w8) {
  /* ① 船程那行可以換行、keep-all，不再 nowrap */
  const b = body(w8, ".clk-sm .clk-sl>span"); assert.ok(b != null, "07w8 找不到 .clk-sm .clk-sl>span 的樣式");
  assert.match(b, /white-space:normal/, "船程那行要能換行");
  assert.match(b, /word-break:keep-all/, "要 keep-all，不然會把「大雪」拆成兩行");
  assert.doesNotMatch(b, /nowrap/, "船程那行還是 nowrap");
  /* 中文「第 N 天」用不斷行空白；英文那段（T(...)）照舊一般空白，字典才對得上 */
  assert.ok(w8.includes(':(day?`⛵ ${clkEraZh()}第\\u00a0${day}\\u00a0天`:"⛵ 還沒登船")+(tm?"・"+tm:"")'), "中文船程「第 N 天」沒改用不斷行空白");
  assert.ok(w8.includes('L[0].textContent=EN?T(day?`⛵ ${clkEraZh()}第 ${day} 天`:"⛵ 還沒登船")'), "英文船程那段被改到了");
  return true;
}
function checkPass(util) {
  /* ② 文牒標題列：寬 ≤480 兩顆按鈕不換行，行內樣式的 padding、字級要用 !important 才蓋得過 */
  const T = tap44(util), m = media(T, "max-width:480px"); assert.ok(m, "缺 ≤480 的文牒標題列規則");
  const btn = body(m, ".hq-h .xq-hq-lic,.hq-h .xq-hq-pv"); assert.ok(btn != null, "缺兩顆按鈕的規則");
  assert.match(btn, /white-space:nowrap/, "按鈕字要不換行");
  assert.match(btn, /padding:[^;]*!important/, "padding 要 !important（按鈕是行內樣式）");
  assert.match(btn, /font-size:[\d.]+px!important/, "字級要 !important（按鈕是行內樣式）");
  const fs1 = parseFloat(/font-size:([\d.]+)px/.exec(btn)[1]); assert.ok(fs1 < 15, "按鈕字級沒有比原本 15px 小");
  const tt = body(m, ".hq-h>span:first-child"); assert.ok(tt != null, "缺標題可以縮、可以換行的規則");
  assert.match(tt, /min-width:0/, "標題要能縮（min-width:0），不然把按鈕擠到換行");
  assert.match(tt, /word-break:keep-all/, "標題在「・」後面斷，不把「換手機」拆開");
  assert.ok(media(T, "max-width:360px") && media(T, "max-width:360px").includes(".hq-h .xq-hq-lic,.hq-h .xq-hq-pv{"), "缺 ≤360 再收一點的規則");
  /* 兩顆按鈕本來的行內樣式還是 15px（如果改了，這支測試要跟著看） */
  assert.ok(SET.includes('b.className="xq-hq-lic"') && /xq-hq-lic[\s\S]{0,400}font:800 15px/.test(SET), "05-settings 開源授權鈕的樣式變了，這支測試要跟著看");
  assert.ok(LS.includes('b.className="xq-hq-pv"') && /xq-hq-pv[\s\S]{0,400}font:800 15px/.test(LS), "07x4 隱私說明鈕的樣式變了，這支測試要跟著看");
  /* 這幾條不准掛語言條件以外的東西：中英文都要套 */
  assert.ok(/(^|[}\n])\.hq-h \.xq-hq-lic,\.hq-h \.xq-hq-pv\{/.test(m), "文牒標題列的規則中英都要套，不能掛語言條件");
  return true;
}

test("〔原始碼〕中文船程可換行、「第 N 天」不拆開；英文那段沒動", () => { assert.equal(checkShip(W8), true) });
test("〔原始碼〕文牒標題列窄螢幕兩顆按鈕不換行", () => { assert.equal(checkPass(UTIL), true) });

test("〔原始碼〕改壞驗證：拿掉或改壞任一條都要被抓到", () => {
  const bad = [
    ["船程改回 nowrap", W8, checkShip, ".clk-sm .clk-sl>span{display:block;white-space:normal;", ".clk-sm .clk-sl>span{display:block;white-space:nowrap;"],
    ["船程拿掉 keep-all", W8, checkShip, "white-space:normal;word-break:keep-all;line-height:1.15}", "white-space:normal;line-height:1.15}"],
    ["中文第 N 天改回一般空白", W8, checkShip, "第\\u00a0${day}\\u00a0天", "第 ${day} 天"],
    ["英文那段也改成不斷行空白", W8, checkShip, 'T(day?`⛵ ${clkEraZh()}第 ${day} 天`', 'T(day?`⛵ ${clkEraZh()}第\\u00a0${day}\\u00a0天`'],
    ["按鈕可以換行", UTIL, checkPass, ".hq-h .xq-hq-pv{white-space:nowrap;", ".hq-h .xq-hq-pv{white-space:normal;"],
    ["按鈕字級沒 !important", UTIL, checkPass, "font-size:13.5px!important}", "font-size:13.5px}"],
    ["標題不能縮", UTIL, checkPass, ".hq-h>span:first-child{flex:1 1 auto;min-width:0;", ".hq-h>span:first-child{flex:1 1 auto;"],
    ["拿掉 ≤360 那條", UTIL, checkPass, "@media (max-width:360px){.hq-h{", "@media (max-width:359px){.hq-h{"],
  ];
  for (const [nm, src, fn, a, b] of bad) {
    assert.equal(src.split(a).length - 1, 1, "改壞換不到（" + nm + "）：" + a);
    const broken = src.replace(a, () => b);
    assert.notEqual(broken, src, "改壞沒套上：" + nm);
    assert.throws(() => fn(broken), undefined, "改壞沒被抓到：" + nm);
  }
});
