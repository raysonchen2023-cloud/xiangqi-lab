// 12/11 開發者 iPhone 截圖：開頭畫面最下面的「☁ 帳號・刪除帳號」比上面三顆窄、往內縮（左右兩邊都圈起來）。
// 原因：07m6-acct.js 的 acctCss 給 #accTitle 另外寫了 max-width:360px、margin:14px auto 0，id 的權重蓋過 m.css 的 .xqt-b>.btn{width:100%}；
//   畫面寬過 360（iPhone 15 Pro Max 430 寬起）就縮成 360 置中，上面又多空一截。登入卡 .acc-card 也是同一種寫法（max-width:360px＋auto）。
// 驗：①帳號鈕、登入卡不另外限寬、不另外加上下邊距，跟同一排按鈕一樣由 .xqt-b 排 ②m.css 的 .xqt-b 仍是格線、按鈕仍佔滿寬 ③改壞驗證
// 用法：node source/run-tests.js test-acct-title-width-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const DB = path.join(__dirname, "..", "..", "xiangqi-db");
const rd = f => fs.readFileSync(path.join(DB, f), "utf8").replace(/\r\n/g, "\n");
const ACCT = rd("m/07m6-acct.js"), CSS = rd("m.css");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 取出 acctCss 注入的整段樣式字串 */
function acctStyle(src) {
  const i = src.indexOf("function acctCss("); assert.ok(i >= 0, "找不到 acctCss");
  const a = src.indexOf("s.textContent=`", i), b = src.indexOf("`;document.head.append(s)", a);
  assert.ok(a > 0 && b > a, "找不到 acctCss 的樣式字串"); return src.slice(a + 15, b);
}
/* 一條選擇器的宣告（只看不在 @media 裡的那條） */
function rule(css, sel) {
  const out = []; let at = 0;
  for (;;) { const i = css.indexOf(sel + "{", at); if (i < 0) break; at = i + 1;
    const prev = css[i - 1]; if (prev && !/[}\s]/.test(prev)) continue;
    out.push(css.slice(i + sel.length + 1, css.indexOf("}", i))) }
  return out;
}
/* 回傳發現的問題；空陣列＝通過 */
function check(acct, css) {
  const S = acctStyle(acct), bad = [];
  for (const sel of ["#accTitle", ".acc-card"]) for (const d of rule(S, sel)) {
    if (/(^|;)\s*max-width\s*:/.test(d)) bad.push(sel + " 另外限寬：" + d);
    if (/(^|;)\s*width\s*:/.test(d)) bad.push(sel + " 另外寫寬度：" + d);
    if (/(^|;)\s*margin(-top|-bottom)?\s*:\s*(?!0(;|$))/.test(d)) bad.push(sel + " 另外加邊距：" + d);
  }
  const box = rule(css, ".xqt-b"); if (!box.some(d => /display:grid/.test(d) && /gap:/.test(d))) bad.push("m.css 的 .xqt-b 不是格線或沒有間距");
  const btn = rule(css, ".xqt-b>.btn"); if (!btn.some(d => /width:100%/.test(d))) bad.push("m.css 的 .xqt-b>.btn 沒有佔滿寬");
  if (!/className="acc-card"/.test(acct) || !/e\.id="accTitle";e\.className="btn ghost"/.test(acct)) bad.push("帳號卡或帳號鈕不見了（要改測試）");
  return bad;
}

test("① 帳號鈕、登入卡跟同一排按鈕一樣寬、一樣間距", () => { assert.deepEqual(check(ACCT, CSS), []) });

test("② 帳號鈕是放進開頭畫面的 .xqt-b（跟其他按鈕同一個格線）", () => {
  assert.match(ACCT, /TITLE\.querySelector\("\.xqt-b"\)/);
  assert.match(ACCT, /e\.onclick=\(\)=>\{vibrate\(6\);acctPanel\(\)\};b\.append\(e\)/);
});

test("③ 改壞驗證：改回原本寫法、或拿掉 m.css 的排版，都要抓到", () => {
  const S = acctStyle(ACCT), cases = [
    ["#accTitle 限寬 360", swap(ACCT, S, S + "\n#accTitle{display:block;width:100%;max-width:360px;min-height:44px;margin:14px auto 0}"), CSS, /#accTitle 另外限寬/],
    ["#accTitle 只加上邊距", swap(ACCT, S, S + "\n#accTitle{margin-top:14px}"), CSS, /#accTitle 另外加邊距/],
    ["登入卡限寬 360", swap(ACCT, ".acc-card{margin:0;", ".acc-card{margin:0;max-width:360px;"), CSS, /\.acc-card 另外限寬/],
    ["登入卡 auto 置中", swap(ACCT, ".acc-card{margin:0;", ".acc-card{margin:14px auto 0;"), CSS, /\.acc-card 另外加邊距/],
    ["m.css 按鈕不佔滿", ACCT, swap(CSS, ".xqt-b>.btn{width:100%;", ".xqt-b>.btn{"), /沒有佔滿寬/],
    ["m.css 不是格線", ACCT, swap(CSS, ".xqt-b{display:grid;", ".xqt-b{display:block;"), /不是格線/],
  ];
  for (const [what, a, c, re] of cases) { const bad = check(a, c); console.log("  改壞：" + what + " → " + (bad.join("；") || "沒抓到"));
    assert.ok(bad.some(x => re.test(x)), "改壞沒抓到：" + what) }
});
