/* W316（P1，12/03 Windows Claude 1）：Pikafish 團隊 12/03 回信同意 iPhone 版、署名照開發者 11/17 原信提議——
   原信寫關於頁會列「Pikafish (GPL-3.0) — https://pikafish.org」，但關於頁中英文只連 GitHub，沒有 pikafish.org。
   檢查：「關於與開源授權」的引擎介紹那一句，中文（05-settings.js aboutLicSheet、07x4-lobbysafe.js 覆寫版）、
   英文（07x4-lobbysafe.js）都用 L() 連到 https://pikafish.org，而且就在「開源引擎 Pikafish」後面（不是別段順手提到）。
   用法 node --test xiangqi-lab/tools/test-w316-pikafish-credit-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const ST = rd("05-settings.js"), LS = rd("07x4-lobbysafe.js");
const LINK = '${L("https://pikafish.org","pikafish.org")}';

/* 取出某個函式開頭到下一個頂層 function／if 之間的原始碼 */
function block(src, head) {
  const i = src.indexOf(head);
  assert.ok(i >= 0, "找不到 " + head);
  const rest = src.slice(i + head.length), j = rest.search(/\n(function |if\(typeof )/);
  return head + (j < 0 ? rest : rest.slice(0, j));
}

test("〔原始碼〕05-settings.js 的 aboutLicSheet：中文引擎介紹緊接著連到 pikafish.org", () => {
  const b = block(ST, "function aboutLicSheet(){");
  assert.ok(b.includes("const L=(u,t)=>"), "aboutLicSheet 裡要有 L()");
  assert.ok(b.includes("開源引擎 Pikafish（官網 " + LINK + "，版本 Pikafish-2026-09-06）"), "引擎介紹那一句要帶 pikafish.org 連結");
});

test("〔原始碼〕07x4-lobbysafe.js 覆寫版的關於頁：中文、英文引擎介紹都連到 pikafish.org", () => {
  const b = block(LS, "if(typeof aboutLicSheet===\"function\"&&!aboutLicSheet.__xq){");
  assert.ok(/L=\(u,t\)=>/.test(b), "覆寫版裡要有 L()");
  assert.ok(b.includes("開源引擎 Pikafish（官網 " + LINK + "，版本 Pikafish-2026-09-06）"), "中文要帶 pikafish.org 連結");
  assert.ok(b.includes("open-source engine Pikafish (" + LINK + ", version Pikafish-2026-09-06)"), "英文要帶 pikafish.org 連結");
});

test("〔原始碼〕pikafish.org 連結只在關於頁的引擎介紹出現（中文 2、英文 1），網址是 https", () => {
  assert.equal(ST.split(LINK).length - 1, 1, "05-settings.js 剛好一處");
  assert.equal(LS.split(LINK).length - 1, 2, "07x4-lobbysafe.js 中英各一處");
  assert.ok(!/http:\/\/pikafish\.org/.test(ST + LS), "不能用 http");
});
