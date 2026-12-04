/* W330（12/03 Windows Claude 1 預驗 #436 時看到）：英文介面「我的開局」——
   ① 中局著法紙籤是 SVG，SVG 裡的字在 07i18n 的跳過名單裡，「中局著法・還沒有評過等」「正招 x%・次好 y%・失誤 z%」一直是中文；
   ② 04-stats 的「還沒有評過等的中局著法。」「還沒有評過等的對局。下完一盤…棋力五邊形。」字典沒收，整句留中文。
   檢查：實跑 07z3 的 kj2SlipSVG（英文、繁中各一次，沒資料、有資料各一次）；實跑 07i18n 的 i18nText 翻 04-stats 的原句。
   用法 node --test xiangqi-lab/tools/test-w330-slip-en-1203.js（或 node source/run-tests.js test-w330-slip-en-1203.js） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const CJK = /[㐀-鿿豈-﫿]/;

/* 07z3 只取紙籤兩個函式出來跑，i18nLang 由外面給 */
function slip(lang) {
  const S = fs.readFileSync(path.join(M, "07z3-openmap.js"), "utf8");
  const a = S.indexOf("function kj2SlipEn("), b = S.indexOf("function kj2SlipSVG("), e = S.indexOf("\n/*", b);
  assert.ok(a > 0 && b > a && e > b, "找不到 kj2SlipEn／kj2SlipSVG");
  const ctx = { i18nLang: () => lang }; vm.createContext(ctx);
  vm.runInContext(S.slice(a, e) + ";this.f=kj2SlipSVG", ctx);
  return ctx.f;
}
const texts = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);

test("① 英文介面：紙籤沒資料、有資料都沒有中文字", () => {
  const f = slip("en");
  const t0 = texts(f({})), t1 = texts(f({ g: 6, o: 3, b: 1 }));
  assert.deepEqual(t0, ["Middlegame moves · not rated yet"]);
  assert.equal(t1.length, 1); assert.ok(!CJK.test(t1[0]), t1[0]);
  assert.match(t1[0], /Good 60% · Second-best 30% · Mistakes 10%/);
});

test("② 繁中介面：紙籤照舊", () => {
  const f = slip("zh");
  assert.deepEqual(texts(f({})), ["中局著法・還沒有評過等"]);
  assert.deepEqual(texts(f({ g: 6, o: 3, b: 1 })), ["正招 60%・次好 30%・失誤 10%"]);
});

test("③ i18nLang 不存在（載入順序）也不會壞，當繁中", () => {
  const S = fs.readFileSync(path.join(M, "07z3-openmap.js"), "utf8");
  const a = S.indexOf("function kj2SlipEn("), b = S.indexOf("function kj2SlipSVG("), e = S.indexOf("\n/*", b);
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(S.slice(a, e) + ";this.f=kj2SlipSVG", ctx);
  assert.deepEqual(texts(ctx.f({})), ["中局著法・還沒有評過等"]);
});

test("④ 04-stats 沒有評過等的兩句，i18nText 整句翻成英文（取 04-stats 原句，不是寫死）", () => {
  const SRC = fs.readFileSync(path.join(M, "07i18n.js"), "utf8");
  const i = SRC.indexOf("#I18N-PURE-BEGIN"), j = SRC.indexOf("/* #I18N-PURE-END */");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(SRC.slice(SRC.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx, { filename: "07i18n.js" });
  const ST = fs.readFileSync(path.join(M, "04-stats.js"), "utf8");
  const s1 = (ST.match(/>(還沒有評過等的中局著法。)</) || [])[1], s2 = (ST.match(/>(還沒有評過等的對局。[^<]*)</) || [])[1];
  assert.ok(s1 && s2, "04-stats 裡找不到這兩句（原句改了要跟著改字典）");
  for (const s of [s1, s2]) {
    const en = ctx.R.i18nText(s);
    assert.ok(en && !CJK.test(en), s + " → " + en);
  }
  assert.match(ctx.R.i18nText(s2), /strength pentagon/);
});

test("⑤ 改壞驗證：拿掉語言判斷，英文介面又出現中文（測試真的會紅）", () => {
  const S = fs.readFileSync(path.join(M, "07z3-openmap.js"), "utf8");
  const bad = S.replace('return i18nLang()==="en"', "return false");
  assert.notEqual(bad, S, "改壞有套上");
  const a = bad.indexOf("function kj2SlipEn("), b = bad.indexOf("function kj2SlipSVG("), e = bad.indexOf("\n/*", b);
  const ctx = { i18nLang: () => "en" }; vm.createContext(ctx);
  vm.runInContext(bad.slice(a, e) + ";this.f=kj2SlipSVG", ctx);
  assert.ok(CJK.test(texts(ctx.f({}))[0]));
});
