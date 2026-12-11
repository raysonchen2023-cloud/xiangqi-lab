// 12/11 版面盤查（接練功房「宗師之境」那一案）：標題跟另一段放同一行的 9 處，窄螢幕標題被擠成兩行、或右邊那段超出外框。
// 規則（AGENTS.md「版面」）：標題 flex:none＋nowrap，整列 flex-wrap:wrap，旁邊那段 margin-left:auto＋min-width:0＋text-wrap:balance；
// 英文標題可能比外框寬，html[lang=en] 下標題改 flex:0 1 auto＋white-space:normal＋min-width:0（照 07m5-family.js .fm-row）。
// 9 處：①設定→關於「背景下載」（09b-preload.js preStatRow）②棋譜庫讀懂地圖每一行 ③每月變化（04-stats.js）
//       ④千秋盃對陣表輪次標題 ⑤千秋擂主碑（06c-cup.js）⑥線上大廳「正在對戰」（02-shell.js 原始碼不動，m.css 用 data-sec="live" 套）——④⑤⑥ 是 .sec-t＋雲遊圖例
//       ⑦大百科 .cx-h（07i-codex.js）⑧一盞茶前幾天的題 .dq-past（07dq-daily.js）⑨星淵遠征星塵列 .bt-dust（07bht-td.js）
// ①～⑥ 用 m.css 的共用 .fx-tl／.fx-t／.fx-s（英文例外照慣例寫在 07i18n.js 的 I18N_CSS，m.css 不放英文規則）；全站 .sec-t 不改（只有加了 fx-tl 的列才套）。
// ⑦⑧⑨ 改各自檔裡的 CSS。擂主碑標題包成 span 後變成單獨一段字，07i18n.js 補「🪨 千秋擂主碑」的英文。
// 實際版面另在無頭 Chrome 量過 320／375／390／430／768 寬、中英文（PR 描述有數字）；這支只能比對原始碼。
// 用法：node source/run-tests.js test-flex-title-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const DB = path.join(__dirname, "..", "..", "xiangqi-db");
const rd = f => fs.readFileSync(path.join(DB, f), "utf8").replace(/\r\n/g, "\n");
const F = { css: rd("m.css"), en: rd("m/07i18n.js"), pre: rd("m/09b-preload.js"), st: rd("m/04-stats.js"), cup: rd("m/06c-cup.js"), sh: rd("m/02-shell.js"),
  cx: rd("m/07i-codex.js"), dq: rd("m/07dq-daily.js"), td: rd("m/07bht-td.js") };
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
/* 取某個選擇器的宣告：選擇器前面要是 }、換行、引號或逗號，後面接 { 或逗號（選擇器清單裡的一個），同一選擇器出現多次就合併，拆成 {屬性: 值}。
   JS 字串裡的 \" 先還原成 " */
function rule(S0, sel) {
  const S = S0.replace(/\\"/g, '"'), out = {}; let i = 0, n = 0;
  for (;;) { i = S.indexOf(sel, i); if (i < 0) break; const c = i ? S[i - 1] : "\n", e = S[i + sel.length];
    if (!"}\n\",".includes(c) || (e !== "{" && e !== ",")) { i++; continue }
    const k0 = S.indexOf("{", i), j = S.indexOf("}", k0); if (S.slice(i, k0).includes("}")) { i++; continue } n++;
    S.slice(k0 + 1, j).split(";").forEach(d => { const k = d.indexOf(":"); if (k > 0) out[d.slice(0, k).trim()] = d.slice(k + 1).trim() }); i = j }
  assert.ok(n > 0, "找不到 CSS 規則：" + sel);
  return out;
}
/* 一組「標題列」規則：row＝整列、t＝標題、s＝旁邊那段（可省略，例如按鈕另外檢查）、en＝英文標題 */
function checkSet(S, row, t, s, en, SE = S) {
  const r = rule(S, row), a = rule(S, t);
  assert.equal(r["flex-wrap"], "wrap", row + "：整列要能換行，旁邊那段放不下就整段換到下一行");
  assert.equal(a.flex, "none", t + "：標題不能被旁邊那段擠縮");
  assert.equal(a["white-space"], "nowrap", t + "：中文標題不能折成兩行");
  if (s) { const b = rule(S, s);
    assert.equal(b["margin-left"], "auto", s + "：放得下時靠右");
    assert.equal(b["min-width"], "0", s + "：要能縮，不能把整列撐寬");
    assert.equal(b["text-wrap"], "balance", s + "：換到下一行時平均分行");
    assert.notEqual(b["white-space"], "nowrap", s + "：旁邊那段不能設不折行，不然窄螢幕會超出框") }
  const e = rule(SE, en);
  assert.equal(e.flex, "0 1 auto", en + "：英文標題比外框寬時要能縮");
  assert.equal(e["white-space"], "normal", en + "：英文長標題要能換行，不能撐破外框");
  assert.equal(e["min-width"], "0", en + "：英文標題要能縮到外框內");
}
const checkShared = (S, E = F.en) => checkSet(S, ".fx-tl", ".fx-tl>.fx-t", ".fx-tl>.fx-s", "html[lang=en] .fx-tl>.fx-t", E);
/* 從原始檔切出某一列的樣板（從 a 所在的那個 <div 到第一個 </div>） */
function tpl(S, a) { const i = S.indexOf(a); assert.ok(i >= 0, "找不到樣板：" + a); return S.slice(S.lastIndexOf("<div", i), S.indexOf("</div>", i) + 6) }
function checkInline(f) {
  const pre = tpl(f.pre, "背景下載</span>"), map = tpl(f.st, "${ic} ${nm}</b>"), mon = tpl(f.st, "📈 每月變化</small>");
  for (const [nm, h] of [["①背景下載", pre], ["②讀懂地圖", map], ["③每月變化", mon]]) {
    assert.match(h, /class="row fx-tl"/, nm + "：整列要加 fx-tl");
    assert.match(h, /^<div[^>]*>\s*<(span|b|small) class="[^"]*\bfx-t\b/, nm + "：第一段（標題）要加 fx-t");
    assert.match(h, /class="[^"]*\bfx-s\b/, nm + "：旁邊那段要加 fx-s");
    assert.doesNotMatch(h, /white-space:nowrap/, nm + "：行內樣式不能再寫不折行（會蓋掉英文例外、讓右段超出框）");
  }
  const br = tpl(f.cup, "${esc(CUP_RN[r])}"), hall = tpl(f.cup, "🪨 千秋擂主碑"), live = tpl(f.sh, 'data-sec="live"');
  for (const [nm, h] of [["④對陣表輪次", br], ["⑤千秋擂主碑", hall], ["⑥正在對戰", live]]) {
    if (nm === "⑥正在對戰") { assert.match(h, /^<div class="sec-t" data-sec="live">\$\{ETIMG\([^)]*\)\} 正在對戰/, nm + "：照 test-r24-1117 的原始碼不動（標題不包標籤），CSS 用 data-sec 套"); continue }
    assert.match(h, /class="sec-t fx-tl"/, nm + "：有雲遊圖例的 .sec-t 要加 fx-tl");
    assert.match(h, /<span class="fx-t">[^<]*(<|\$\{esc)/, nm + "：標題文字要包一層 span.fx-t，CSS 才套得到");
  }
  assert.match(f.cup, /function cloudLegend\(on\)\{return on\?'<span class="cloudleg fx-s">/, "雲遊圖例要加 fx-s：放得下靠右、放不下換下一行");
  /* ⑥ 線上大廳：標題是圖示後面沒包標籤的字（匿名 flex 項目），整列不折行＋可換行；圖例 .fx-s 靠右；英文整列可折行 */
  const L = '.sec-t[data-sec="live"]', lv = rule(f.css, L), ls = rule(f.css, L + ">.fx-s"), le = rule(f.en, 'html[lang=en] ' + L);
  assert.equal(lv["flex-wrap"], "wrap", "⑥正在對戰：整列要能換行，圖例放不下就換下一行");
  assert.equal(lv["white-space"], "nowrap", "⑥正在對戰：中文標題不能折成兩行");
  assert.equal(ls["margin-left"], "auto", "⑥正在對戰：圖例放得下時靠右");
  assert.equal(ls["text-wrap"], "balance", "⑥正在對戰：圖例換行時平均分");
  assert.equal(le["white-space"], "normal", "⑥正在對戰：英文標題要能換行");
}

test("〔原始碼〕①m.css 共用標題列 .fx-tl：整列換行、標題不縮不折、旁段靠右可縮；07i18n 英文標題可換行、擂主碑有英文", () => {
  checkShared(F.css);
  assert.match(F.en, /"🪨 千秋擂主碑":"[^"]+"/, "擂主碑標題包成 span 後是單獨一段字，要有英文");
});

test("〔原始碼〕②全站 .sec-t 沒有被改成換行（只有加了 fx-tl 的列才套）", () => {
  const s = rule(F.css, ".sec-t");
  assert.ok(!("flex-wrap" in s), "全站 .sec-t 不能加 flex-wrap，別處標題列的行為會跟著變");
  assert.equal(s["justify-content"], "space-between");
});

test("〔原始碼〕③背景下載、讀懂地圖、每月變化、對陣表、擂主碑、正在對戰六處都套上（正在對戰用 data-sec）", () => checkInline(F));

test("〔原始碼〕④大百科 .cx-h、一盞茶 .dq-past、星淵 .bt-dust 各自的 CSS", () => {
  checkSet(F.cx, ".cx-h", ".cx-h>b", ".cx-h>span", "html[lang=en] .cx-h>b");
  checkSet(F.dq, ".dq-past button", ".dq-past button>.dq-pt", ".dq-past button>.dq-ps", "html[lang=en] .dq-past button>.dq-pt");
  assert.match(F.dq, /<span class="dq-pt">#\$\{dqNo\(k\)\}/, "前幾天的題：題號那段要加 dq-pt");
  assert.match(F.dq, /<span class="muted dq-ps">/, "前幾天的題：右邊狀態要加 dq-ps");
  checkSet(F.td, ".bt-dust", ".bt-dust>span:first-child", null, "html[lang=en] .bt-dust>span:first-child");
  const b = rule(F.td, ".bt-dust .btn");
  assert.equal(b.flex, "none", "天賦按鈕不能縮（按鈕字不截）");
  assert.match(b.margin || "", /^0 0 0 auto$/, "天賦按鈕放得下時靠右");
});

test("〔原始碼〕⑤改壞驗證：拿掉標題不折行、拿掉整列換行、拿掉英文例外、每月變化右段加回不折行，都要被抓到", () => {
  const c1 = F.css.replace(".fx-tl>.fx-t{flex:none;white-space:nowrap}", ".fx-tl>.fx-t{flex:none}");
  assert.notEqual(c1, F.css, "改壞驗證換不到（標題不折行）");
  assert.throws(() => checkShared(c1), /折成兩行/);
  const c2 = swap(F.css, '.fx-tl,.sec-t[data-sec="live"]{flex-wrap:wrap;', '.fx-tl,.sec-t[data-sec="live"]{');
  assert.throws(() => checkShared(c2), /換到下一行/);
  const c3 = swap(F.en, "html[lang=en] .fx-tl>.fx-t{", "html[lang=en] .fx-tl>.fx-x{");
  assert.throws(() => checkShared(F.css, c3), /找不到 CSS 規則：html\[lang=en\]/);
  const s4 = swap(F.st, '<span class="fx-s" style="text-align:right">${spark}', '<span class="fx-s" style="white-space:nowrap">${spark}');
  assert.throws(() => checkInline({ ...F, st: s4 }), /③每月變化.*不折行/);
  const s5 = swap(F.css, '.sec-t[data-sec="live"]{white-space:nowrap}', "");
  assert.throws(() => checkInline({ ...F, css: s5 }), /⑥正在對戰：中文標題不能折成兩行/);
  const x6 = swap(F.cx, ".cx-h>b{font-size:15.5px;flex:none;white-space:nowrap}", ".cx-h>b{font-size:15.5px}");
  assert.throws(() => checkSet(x6, ".cx-h", ".cx-h>b", ".cx-h>span", "html[lang=en] .cx-h>b"), /標題不能被旁邊那段擠縮/);
  console.log("改壞 6 種都有被抓到（對照組：原檔 ①③④ 通過）");
});
