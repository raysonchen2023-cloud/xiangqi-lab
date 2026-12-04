/* W322（12/04）自訂殘局題第二步：畫面接線〔原始碼〕。
   鎖的事：m.html 有組進 10f-cpz.js（12/04 本機實測抓到漏組，cpzMake／CpzPlay 全是 undefined）、局面還原頁的「出成題目」入口
   有 typeof 防護且局面不合法時停用、#/pz 與 #/pz/make 路由、網址被改過時只顯示固定字串、看過答案時分享文字不說「解開了」。
   每條檢查都配一份改壞的原始碼，確認檢查會抓到。 */
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const M = path.join(__dirname, "..", "..", "xiangqi-db");
const rd = f => fs.readFileSync(path.join(M, f), "utf8");
const HTML = rd("m.html"), COACH = rd("m/10d-coach.js"), SHELL = rd("m/02-shell.js"), CPZ = rd("m/10f-cpz.js");

const chk = {
  include: s => (s.match(/^\/\/#include m\/10f-cpz\.js$/gm) || []).length === 1,
  entry: s => /typeof cpzMake==="function"\?'<button id="prPz">/.test(s) && /#prPz"\);if\(z\)z\.disabled=!ck\.ok/.test(s) && /if\(ck\.ok\)cpzMake\(b,side\)/.test(s),
  route: s => /\/\^pz\(\\\?\|\$\)\/\.test\(p\[0\]\|\|""\)&&typeof CpzPlay==="function"/.test(s) && /CpzPlay\(v,p\[0\]==="pz"\?p\[1\]\|\|"":""\)/.test(s),
  answer: s => /const txt=R\.ans\?`朋友出的象棋題，[^`]*你解得開嗎？`:`我解開了朋友出的象棋題/.test(s) && /\$\{R\.ans\?"把這題分享出去":"分享成績"\}/.test(s),
  badUrl: s => s.includes("題目網址不完整或被改過，打不開這一題。"),
};

test("〔原始碼〕① m.html 只組進一次 10f-cpz.js", () => {
  assert.ok(chk.include(HTML));
  assert.ok(!chk.include(HTML.replace("//#include m/10f-cpz.js\n", "")), "改壞：拿掉 include 要抓到");
});

test("〔原始碼〕② 局面還原頁入口：沒有 cpzMake 就不出按鈕；局面不合法時停用；按下才呼叫 cpzMake", () => {
  assert.ok(chk.entry(COACH));
  assert.ok(!chk.entry(COACH.replace('typeof cpzMake==="function"?', 'true?')), "改壞：拿掉 typeof 防護要抓到");
  assert.ok(!chk.entry(COACH.replace("z.disabled=!ck.ok", "z.disabled=false")), "改壞：不合法也能按要抓到");
});

test("〔原始碼〕③ #/pz 和 #/pz/make 路由有 typeof 防護", () => {
  assert.ok(chk.route(SHELL));
  assert.ok(!chk.route(SHELL.replace('&&typeof CpzPlay==="function"', "")), "改壞：拿掉防護要抓到");
});

test("〔原始碼〕④ 看過答案：分享文字不說「解開了」，按鈕改成「把這題分享出去」", () => {
  assert.ok(chk.answer(CPZ));
  assert.ok(!chk.answer(CPZ.replace("R.ans?`朋友出的象棋題，", "false?`朋友出的象棋題，")), "改壞：看答案也寫解開了要抓到");
});

test("〔原始碼〕⑤ 網址被改過時只顯示固定字串", () => {
  assert.ok(chk.badUrl(CPZ));
  assert.ok(!chk.badUrl(CPZ.replace("題目網址不完整或被改過", "題目網址")), "改壞：拿掉提示要抓到");
});
