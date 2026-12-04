// 12/05 開發者 iPhone 截圖：名冊頁最下面露出一條後面的場景（大廳的門）。
// 原因：底欄（雲霧手卷）藏起來時，xqBars 把 --xqB 設成 safe-area-bottom（iPhone 約 34px），
// 滿版圖的面板用 bottom:var(--xqB)，停在 safe-area 上緣，底下那一條透出後面的頁。
// 修法：xqBars 另外設 --xqBF（有底欄＝底欄高，沒有底欄＝0），名冊、通關、書架、條款四個滿版面板改用 bottom:var(--xqBF,var(--xqB))；
// 條款面板是文字，加 padding-bottom 把內容讓出 safe-area。
// 用法：node source/run-tests.js test-roster-bottom-strip-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const PANELS = [["07x3-rostermap.js", ".lm-dw.mf-pn{"], ["07s4-passmap.js", ".hq-pn{"], ["10c-deskmap.js", ".lb-pn.sj-pn{"], ["07y4-termsmap.js", ".tb-pn{position:fixed"]];
function ruleOf(src, head) { const i = src.indexOf(head); if (i < 0) return null; return src.slice(i, src.indexOf("}", i) + 1); }
function checkBars(src) {
  const i = src.indexOf("function xqBars(");
  if (i < 0) return ["找不到 xqBars"];
  const body = src.slice(i, src.indexOf("}catch(e){}}", i));
  return /setProperty\("--xqBF",Math\.round\(vis\(b\)\?B:0\)\+"px"\)/.test(body) ? [] : ["xqBars 沒設 --xqBF（沒底欄要是 0）"];
}
function checkPanel(src, head, text) {
  const r = ruleOf(src, head), bad = [];
  if (!r) return ["找不到 " + head];
  if (!/bottom:var\(--xqBF,var\(--xqB,0px\)\)/.test(r)) bad.push(head + " 下緣沒用 --xqBF");
  if (text && !/padding-bottom:calc\(var\(--xqB,0px\) - var\(--xqBF,var\(--xqB,0px\)\)\)/.test(r)) bad.push(head + " 文字面板沒讓出 safe-area");
  return bad;
}
test("xqBars 設 --xqBF：有底欄＝底欄高、沒底欄＝0", () => { assert.deepEqual(checkBars(rd("07w-shipwalk.js")), []); });
for (const [f, h] of PANELS) test(f + " 滿版面板貼到底（不露出後面的場景）", () => { assert.deepEqual(checkPanel(rd(f), h, f.startsWith("07y4")), []); });
test("改壞驗證：退回 --xqB、--xqBF 一律等於 B、條款拿掉讓位，都抓得到", () => {
  const sw = rd("07w-shipwalk.js"), sw2 = sw.replace("vis(b)?B:0", "B");
  assert.notEqual(sw2, sw, "改壞沒套上"); assert.ok(checkBars(sw2).length > 0, "--xqBF＝B 沒抓到");
  for (const [f, h] of PANELS) {
    const s = rd(f), r = ruleOf(s, h), s2 = s.replace(r, r.replace("bottom:var(--xqBF,var(--xqB,0px))", "bottom:var(--xqB,0px)"));
    assert.notEqual(s2, s, f + "：改壞沒套上"); assert.ok(checkPanel(s2, h, false).length > 0, f + "：退回 --xqB 沒抓到");
  }
  const t = rd("07y4-termsmap.js"), r = ruleOf(t, ".tb-pn{position:fixed"), t2 = t.replace(r, r.replace(/padding-bottom:calc\([^;]*\)\);/, ""));
  assert.notEqual(t2, t, "條款改壞沒套上"); assert.ok(checkPanel(t2, ".tb-pn{position:fixed", true).length > 0, "條款拿掉讓位沒抓到");
});
