/* 12/09 建置 11 驗收（iMac Claude 2，P3）：帳號區「上次同步：…」「上次同步失敗：…（代碼 401）」在手機系統中文、App 切英文時翻不到。
   原因：07m6-acct.js 的 acctWhen 用 toLocaleString() 照系統語言排時間，排出「2026/12/9 下午5:27:49」，07i18n 的正則只認數字和 AM/PM。
   驗：①英文時 acctWhen 一定是 en-US 格式（AM／PM、沒有中文），而且那兩行用 07i18n 真的 I18N 正則翻得到
       ②中文時是 zh-TW 格式（上午／下午）③沒有時間＝「—」④改壞驗證：換回 toLocaleString()（系統語言），要抓到
   用 vm 跑 07m6-acct.js 裡真的 acctWhen；系統語言用 Intl 預設，故意在 vm 裡把 Date.prototype.toLocaleString 沒給語系時換成 zh-TW，模擬中文系統。
   用法：node source/run-tests.js test-acct-when-en-1209.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const ACCT = M("07m6-acct.js"), I18N = M("07i18n.js");
const cutFn = (src, name) => { const i = src.indexOf("function " + name + "("); assert.ok(i >= 0, "找不到 " + name); const j = src.indexOf("\n", i); return src.slice(i, j) };
const T = Date.UTC(2026, 11, 9, 9, 27, 49);
function when(lang, src = ACCT) {
  const c = { i18nLang: () => lang };
  vm.createContext(c);
  /* 模擬手機系統是中文：沒指定語系的 toLocaleString 一律排成 zh-TW */
  vm.runInContext("const _tl=Date.prototype.toLocaleString;Date.prototype.toLocaleString=function(l,o){return _tl.call(this,l===undefined?'zh-TW':l,Object.assign({timeZone:'Asia/Taipei'},o||{}))};" + cutFn(src, "acctWhen") + "\nthis.w=(t)=>acctWhen(t);", c);
  return (t) => String(c.w(t));
}
/* 07i18n 裡「上次同步」那兩條正則（照原文切出來，不另寫一份） */
const PAT = I18N.split("\n").filter((l) => /^\s*\[\/\^上次同步/.test(l)).map((l) => l.trim().replace(/,\s*(\/\*.*)?$/, ""));
const tr = (s) => { for (const p of PAT) { const [re, f] = vm.runInNewContext("[" + p + "]")[0]; const m = String(s).match(re); if (m) return f(m) } return null };

test("① 英文：en-US 格式（AM／PM、沒有中文），「上次同步」兩行翻得到", () => {
  assert.equal(PAT.length, 2, "07i18n 要有「上次同步」「上次同步失敗」兩條正則");
  const s = when("en")(T);
  assert.match(s, /\b(AM|PM)\b/); assert.ok(!/[一-鿿]/.test(s), "英文不能有中文：" + s);
  assert.equal(tr("上次同步：" + s), "Last sync: " + s);
  assert.equal(tr("上次同步失敗：" + s + "（代碼 401）"), "Last sync failed: " + s + " (code 401)");
});
test("② 中文：zh-TW 格式（上午／下午）；③ 沒有時間＝「—」", () => {
  assert.match(when("zh")(T), /[上下]午/);
  assert.equal(when("en")(0), "—"); assert.equal(when("zh")(null), "—");
});
test("④ 改壞驗證：acctWhen 換回 toLocaleString()（照系統語言），英文那項要抓到", () => {
  const bad = ACCT.replace(/function acctWhen\(t\)\{[^\n]*/, 'function acctWhen(t){return+t>0?new Date(+t).toLocaleString():"—"}');
  assert.notEqual(bad, ACCT, "改壞有套上");
  const s = when("en", bad)(T);
  assert.match(s, /[上下]午/, "改壞版本在中文系統排出中文時間：" + s);
  assert.equal(tr("上次同步失敗：" + s + "（代碼 401）"), null, "改壞版本翻不到");
});
