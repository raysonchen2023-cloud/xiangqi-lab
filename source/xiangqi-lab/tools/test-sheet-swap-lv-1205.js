// 12/05 開發者 iPhone 錄影：仙人指路門「指路奇岩・探路猜陣勢」換難度時，整張卡片先收下去再彈上來。
// 原因：七個門派小遊戲（宮炮、騎馬、防宮、列炮、順炮、飛相、仙人）換難度、篩法「換一題」都寫成 closeSheet() 再 250ms 後重開。
// 修法：00-util.js 加 sheetRe(開卡片的函式)，卡片開著時新卡片直接放在原位（不收起、不彈出）；這八處改用它。
// 用法：node source/run-tests.js test-sheet-swap-lv-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const GAMES = [["07z9d-gongpao.js", "jhGongOpen"], ["07z9f-qima.js", "jhQimaOpen"], ["07z9g-fanggong.js", "jhFanggongOpen"], ["07z9h-liepao.js", "jhLiepaoOpen"], ["07z9i-shunpao.js", "jhShunpaoOpen"], ["07z9j-feixiang.js", "jhFeixiangOpen"], ["07z9k-xianren.js", "jhXianrenOpen"]];
function cut(src, head) { const i = src.indexOf(head); if (i < 0) return null; let d = 0, j = src.indexOf("{", i); for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}" && --d === 0) return src.slice(i, k + 1); } return null; }
function checkGame(src, fn) {
  const bad = [];
  if (!src.includes(`sheetRe(()=>${fn}(x.dataset.lv))`)) bad.push(fn + " 換難度沒用 sheetRe");
  if (new RegExp(`closeSheet\\(\\)\\}catch\\(e\\)\\{\\}setTimeout\\(\\(\\)=>${fn}\\(x\\.dataset\\.lv\\)`).test(src)) bad.push(fn + " 還是先收起再重開");
  return bad;
}
function utilEnv(src) {
  const sheetFn = cut(src, "function sheet(title,build){"), re = cut(src, "function sheetRe(open){"), now = cut(src, "function sheetReNow(){");
  return { sheetFn, re, now };
}
test("00-util：sheet() 開頭先問 sheetReNow()，換內容時直接加 show、不跑收起再彈出", () => {
  const { sheetFn, re, now } = utilEnv(rd("00-util.js"));
  assert.ok(sheetFn && re && now, "找不到 sheet／sheetRe／sheetReNow");
  assert.match(sheetFn, /const re=sheetReNow\(\);/);
  assert.match(sheetFn, /if\(re\)\{sc\.style\.transition=sh\.style\.transition="none";sc\.classList\.add\("show"\);sh\.classList\.add\("show"\)/);
});
test("sheetRe／sheetReNow 行為：卡片開著＝原位換；沒開、正在收、過 3 秒、開卡片丟錯＝照舊動畫", () => {
  const { re, now } = utilEnv(rd("00-util.js"));
  let el = null, t = 1000;
  const ctx = { document: { getElementById: () => el }, Date: { now: () => t } };
  vm.createContext(ctx); vm.runInContext("let SH_RE=0;" + re + now + ";this.sheetRe=sheetRe;this.sheetReNow=sheetReNow;", ctx);
  const open = (cls, closing) => ({ dataset: closing ? { closing: 1 } : {}, classList: { contains: (c) => cls.includes(c) } });
  el = open(["show"]); let got; ctx.sheetRe(() => { got = ctx.sheetReNow() }); assert.equal(got, true, "開著時要原位換");
  assert.equal(ctx.sheetReNow(), false, "用過一次就作廢");
  el = null; ctx.sheetRe(() => { got = ctx.sheetReNow() }); assert.equal(got, false, "沒有卡片時照舊動畫");
  el = open(["show"], true); ctx.sheetRe(() => { got = ctx.sheetReNow() }); assert.equal(got, false, "正在收起時照舊動畫");
  el = open(["show"]); ctx.sheetRe(() => {}); t += 3500; assert.equal(ctx.sheetReNow(), false, "超過 3 秒作廢");
  ctx.sheetRe(() => { throw new Error("x") }); assert.equal(ctx.sheetReNow(), false, "開卡片丟錯就作廢");
});
for (const [f, fn] of GAMES) test(f + " 換難度不收起卡片", () => { assert.deepEqual(checkGame(rd(f), fn), []); });
test("07z9c 篩法「換一題」不收起卡片", () => { const s = rd("07z9c-screen.js"); assert.ok(s.includes('$("#jhEnew").onclick=()=>{sheetRe(()=>jhScrErrata('), "換一題沒用 sheetRe"); });
test("改壞驗證：退回 closeSheet＋setTimeout、sheet() 不問 sheetReNow、sheetReNow 不看 closing，都抓得到", () => {
  for (const [f, fn] of GAMES) {
    const s = rd(f), s2 = s.replace(`sheetRe(()=>${fn}(x.dataset.lv))`, `try{closeSheet()}catch(e){}setTimeout(()=>${fn}(x.dataset.lv),250)`);
    assert.notEqual(s2, s, f + "：改壞沒套上"); assert.ok(checkGame(s2, fn).length > 0, f + "：沒抓到");
  }
  const u = rd("00-util.js"), u2 = u.replace("const re=sheetReNow();", "const re=false;");
  assert.notEqual(u2, u); assert.doesNotMatch(utilEnv(u2).sheetFn, /const re=sheetReNow\(\);/);
  const u3 = u.replace("o&&!o.dataset.closing&&", "o&&"), { re, now } = utilEnv(u3);
  assert.notEqual(u3, u);
  const ctx = { document: { getElementById: () => ({ dataset: { closing: 1 }, classList: { contains: () => true } }) }, Date };
  vm.createContext(ctx); vm.runInContext("let SH_RE=0;" + re + now + ";this.sheetRe=sheetRe;this.sheetReNow=sheetReNow;", ctx);
  let got; ctx.sheetRe(() => { got = ctx.sheetReNow() }); assert.equal(got, true, "拿掉 closing 檢查後應該被當成原位換（改壞生效）");
});
// 12/05 開發者第二點：仙人指路門最後一題按「回園子」沒反應 → 要收起卡片（成績用 toast）
function checkDone(src) {
  const bad = [];
  if (!/nb\.onclick=\(\)=>\{if\(qi\+1<Q\.length\)\{qi\+\+;start\(\);return\}nb\.onclick=null;[^\n]*\n\s*jhXrDone\(/.test(src)) bad.push("最後一題的按鈕沒呼叫 jhXrDone");
  if (!/const jhXrDone=t=>\{try\{toast\(t\)\}catch\(e\)\{\}try\{closeSheet\(\)\}catch\(e\)\{\}\};/.test(src)) bad.push("jhXrDone 沒有收起卡片");
  return bad;
}
test("07z9k 仙人指路門：最後一題按「回園子」收起卡片、成績用 toast", () => { assert.deepEqual(checkDone(rd("07z9k-xianren.js")), []); });
test("改壞驗證：回園子退回只寫成績、jhXrDone 不收卡片，都抓得到", () => {
  const s = rd("07z9k-xianren.js");
  const a = s.replace(/\n(\s*)jhXrDone\(/, "\n$1say("), b = s.replace("try{closeSheet()}catch(e){}};", "};");
  assert.notEqual(a, s); assert.ok(checkDone(a).length > 0, "退回 say 沒抓到");
  assert.notEqual(b, s); assert.ok(checkDone(b).length > 0, "不收卡片沒抓到");
});
