// 12/08 P3 英文版面小修（iMac Claude 1）：只動英文（html[lang^=en]），中文不變；樣式加在 m/00-util.js 的 TAP44_CSS。
//   ① 開頭畫面背景輪播引文（#xqTitle .ld-qt）英文字級縮到中文約六成、淡一點、限行數，窄螢幕或矮螢幕只留 2 行、不顯示出處、引文區往上。
//   ② 頂欄時辰鐘下的船程小字（.clk-sm .clk-sl>span、.clk-ss）英文不再被 07i18n 的 ellipsis 截掉：可以換兩行，選擇器帶 #topbar 蓋過 07i18n 那條。
//   ③ 千秋石盤（#/journey/park）英文朝代石頭：兩個中文字的朝代英文名（Three Kingdoms、Five Dynasties）縮字、置中，不擠出圓外。
// 檢查：新規則存在、全部掛在 html[lang^=en] 底下、字級和權重比得過原本的規則；含改壞驗證。不開瀏覽器。
// 用法：node source/run-tests.js test-p3-en-layout-1208.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = p => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", p), "utf8").replace(/\r\n/g, "\n");
const UTIL = M("m/00-util.js"), CSS = M("m.css"), I18N = M("m/07i18n.js");

/* 取 00-util.js 的 TAP44_CSS 樣板字串 */
function tap44(src) {
  const i = src.indexOf("const TAP44_CSS=`"); assert.ok(i >= 0, "找不到 TAP44_CSS");
  const j = src.indexOf("`;", i); assert.ok(j > i, "TAP44_CSS 沒有結尾");
  return src.slice(i + 17, j);
}
/* 把 CSS 拆成 [選擇器, 宣告, 媒體條件]（只處理一層 @media，夠用） */
function rules(css) {
  const out = [], re = /@media([^{]*)\{((?:[^{}]*\{[^{}]*\})*)\s*\}|([^{}@]+)\{([^{}]*)\}/g; let m;
  while ((m = re.exec(css))) {
    if (m[1] != null) { const inner = /([^{}]+)\{([^{}]*)\}/g; let n; while ((n = inner.exec(m[2]))) out.push([n[1].trim(), n[2], m[1].trim()]) }
    else out.push([m[3].trim(), m[4], ""]);
  }
  return out;
}
/* 簡易權重：#id、.class／[attr]／:pseudo、元素 */
function spec(sel) {
  const s = sel.replace(/:(not|is|has)\(/g, "("), id = (s.match(/#[\w-]+/g) || []).length;
  const cls = (s.match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) || []).length;
  const el = (s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:[\w-]+/g, " ").match(/(^|[\s>+~(])[a-z][\w-]*/gi) || []).length;
  return id * 10000 + cls * 100 + el;
}
const decl = (body, prop) => { const m = new RegExp("(?:^|;)\\s*" + prop + ":([^;]+)").exec(body); return m ? m[1].trim() : null };
const pick = (R, sub, media) => R.filter(([s, , md]) => s.split(",").some(x => x.includes(sub)) && (media == null || md === media));
/* clamp(a,b,c) 取最大值（px） */
const maxPx = v => { const m = /clamp\(\s*([\d.]+)px\s*,[^,]+,\s*([\d.]+)px\s*\)/.exec(v); return m ? +m[2] : parseFloat(v) };

function check(src) {
  const T = tap44(src), R = rules(T);
  /* 新加的英文規則：選擇器全部要掛在 html[lang^=en] 底下（中文不能變） */
  const mine = R.filter(([s, , md]) => md !== "(max-width:340px)" && /#xqTitle \.ld-|\.clk-sm|\.era-c/.test(s));   /* 340 寬那條是 11/17 的舊規則（中英共用），不算 */
  assert.ok(mine.length >= 8, "新規則不齊，只找到 " + mine.length + " 條");
  for (const [s] of mine) for (const x of s.split(",")) assert.match(x.trim(), /^html\[lang\^=en\] /, "沒掛英文條件，中文也會變：" + x);

  /* ① 引文字級：英文最大不超過中文（m.css .ld-qt clamp 最大 34px）的 60%，而且限行數 */
  const zh = /\.ld-qt\{font:700 clamp\(22px,6\.4vw,34px\)/.test(CSS); assert.ok(zh, "m.css 中文引文字級變了，這支測試要跟著看");
  const qt = pick(R, "#xqTitle .ld-qt", "")[0]; assert.ok(qt, "缺英文引文規則");
  assert.ok(maxPx(decl(qt[1], "font-size")) <= 34 * 0.6, "英文引文字級太大：" + decl(qt[1], "font-size"));
  assert.ok(+decl(qt[1], "opacity") < 1, "英文引文要淡一點");
  assert.equal(decl(qt[1], "-webkit-line-clamp"), "3", "英文引文最多 3 行");
  const nar = R.filter(([s, , md]) => md.includes("max-width:480px") && s.includes(".ld-"));
  assert.ok(nar.some(([s, b]) => s.endsWith(".ld-qt") && decl(b, "-webkit-line-clamp") === "2"), "窄螢幕英文引文只留 2 行");
  assert.ok(nar.some(([s, b]) => s.endsWith(".ld-src") && decl(b, "display") === "none"), "窄螢幕英文不顯示出處");
  assert.ok(nar.some(([s, b]) => s.endsWith(".ld-q") && /3vh/.test(decl(b, "top") || "")), "窄螢幕英文引文區往上移");
  /* 英文規則的權重要比得過 00-util 原本 340 寬那條 #xqTitle .ld-qt */
  assert.ok(spec(qt[0]) > spec("#xqTitle .ld-qt"), "權重不夠蓋過原本的 #xqTitle .ld-qt");

  /* ② 船程小字：英文可以換行、不出刪節號，權重高過 07i18n 那條 ellipsis */
  const ell = /html\[lang=en\] \.clk-sm \.clk-sl>span,html\[lang=en\] \.clk-sm \.clk-ss\{[^}]*text-overflow:ellipsis/.exec(I18N);
  assert.ok(ell, "07i18n 那條 ellipsis 不見了（或改了寫法），這支測試要跟著看");
  const sl = pick(R, ".clk-sl>span", "")[0]; assert.ok(sl, "缺英文船程規則");
  assert.equal(decl(sl[1], "white-space"), "normal", "英文船程要能換行");
  assert.equal(decl(sl[1], "text-overflow"), "clip", "英文船程不能出刪節號");
  assert.equal(decl(sl[1], "overflow"), "visible", "英文船程不能被切");
  assert.ok(sl[0].split(",").some(x => x.includes(".clk-ss")), "在船上那句（.clk-ss）也要能換行");
  for (const x of sl[0].split(",")) assert.ok(spec(x) > spec("html[lang=en] .clk-sm .clk-sl>span"), "權重不夠蓋過 07i18n：" + x);

  /* ③ 千秋石盤朝代石：英文兩字朝代縮字（比中文 .two 的 22px 小）、置中，不准任意斷字 */
  assert.ok(/\.era-c span\.two\{font-size:22px\}/.test(CSS), "m.css 中文 .two 字級變了，這支測試要跟著看");
  const two = pick(R, ".era-c span.two", "")[0]; assert.ok(two, "缺英文朝代石規則");
  assert.ok(parseFloat(decl(two[1], "font-size")) <= 15, "英文朝代石字級太大：" + decl(two[1], "font-size"));
  assert.equal(decl(two[1], "text-align"), "center");
  assert.notEqual(decl(two[1], "overflow-wrap"), "anywhere", "不能把 Kingdoms 斷成 Kingdom s");
  const lb = pick(R, ".era-c b", "")[0]; assert.ok(lb && decl(lb[1], "text-align") === "center", "石頭下的英文全名要置中");
  return true;
}

test("〔原始碼〕英文開頭引文、頂欄船程、千秋石盤朝代石的新樣式都在，而且只對英文", () => {
  assert.equal(check(UTIL), true);
});

test("〔原始碼〕改壞驗證：拿掉或改壞任一條都要被抓到", () => {
  const T = tap44(UTIL), bad = [
    ["引文字級改回 34px", "font-size:clamp(14px,3.6vw,19px)", "font-size:clamp(14px,3.6vw,34px)"],
    ["窄螢幕不限 2 行", "-webkit-line-clamp:2}", "-webkit-line-clamp:3}"],
    ["引文區不往上", "html[lang^=en] #xqTitle .ld-q{top:max(3vh,", "html[lang^=en] #xqTitle .ld-q{top:max(7vh,"],
    ["船程拿掉 #topbar（權重輸給 07i18n）", "html[lang^=en] #topbar .clk-sm .clk-sl>span", "html[lang^=en] .clk-sm .clk-sl>span"],
    ["船程照舊刪節號", "text-overflow:clip;font-size:9.5px", "text-overflow:ellipsis;font-size:9.5px"],
    ["朝代石字級改回 22px", "html[lang^=en] .era-c span.two{font-size:14px", "html[lang^=en] .era-c span.two{font-size:22px"],
    ["朝代石規則沒掛英文條件", "html[lang^=en] .era-c b{", ".era-c b{"],
  ];
  for (const [nm, a, b] of bad) {
    assert.equal(T.split(a).length - 1, 1, "改壞換不到（" + nm + "）：" + a);
    const broken = UTIL.replace(a, () => b);
    assert.notEqual(broken, UTIL, "改壞沒套上：" + nm);
    assert.throws(() => check(broken), undefined, "改壞沒被抓到：" + nm);
  }
});
