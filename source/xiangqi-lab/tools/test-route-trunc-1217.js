// 12/17 W346（PA099）：分享網址（#/pz、#/pos、#/tree 帶 %2F、%20）被聊天軟體截在 % 或 %2 後面，
//   原本 02-shell.js route() 對每一段直接 decodeURIComponent，丟 URIError：冷啟動跳「畫面沒有載入成功」，App 內整頁空白。
//   修法：route() 的每一段、以及 theme／canju／legend／journey 的第二次解碼（canju 12/20 收尾），和 07w5-ouyu.js 的 id 都改用 routeSeg（解不開回原字）。
// 驗法：從 02-shell.js 切出 routeSeg 和 route() 算 p 的那一行在 vm 跑；原始碼檢查 route() 和 OuyuPage 不再有裸的 decodeURIComponent。
// 用法：node source/run-tests.js test-route-trunc-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const SH = M("02-shell.js"), OY = M("07w5-ouyu.js");
const lineOf = (s, a) => { const i = s.indexOf(a); assert.ok(i >= 0, "找不到：" + a); return s.slice(i, s.indexOf("\n", i)) };
/* 跑 route() 算出 p 的那一行：回傳 p，或丟出的例外 */
function parts(src, hash) {
  const fn = lineOf(src, "function routeSeg(x)"), ln = lineOf(src, "const h=location.hash.replace(").replace(/\/\*.*$/, "");
  const c = { location: { hash } }; vm.createContext(c); vm.runInContext(fn + "\n" + ln + ";this.p=p", c); return [...c.p];
}
function partsOld(src, hash) {
  const ln = lineOf(src, "const h=location.hash.replace(").replace(/\/\*.*$/, "").replace(".map(routeSeg)", ".map(decodeURIComponent)");
  const c = { location: { hash } }; vm.createContext(c); vm.runInContext(ln + ";this.p=p", c); return [...c.p];
}
const FULL = "#/pz?v=1&f=3ak4%2F4a1P2%2F9%2F9%2F9%2F8R%2F9%2F9%2F5r3%2F4KA3%20w&n=3";
const CUT = [FULL.slice(0, FULL.indexOf("%2F9") + 1), FULL.slice(0, FULL.indexOf("%2F9") + 2), "#/pos?fen=3ak4%2F4a1P2%2F9%2", "#/tree?fen=rnbakabnr%2F9%"];

test("截在 % 編碼中間的分享網址：route 算路徑不丟例外，解不開的那段照原字", () => {
  for (const h of CUT) { const p = parts(SH, h); assert.ok(Array.isArray(p) && p.length >= 1, h); assert.ok(p[0].includes("%"), "解不開的段照原字留著 % 給頁面自己判斷：" + p[0]) }
  assert.deepEqual(parts(SH, FULL), ["pz?v=1&f=3ak4/4a1P2/9/9/9/8R/9/9/5r3/4KA3 w&n=3"], "完整網址照常解碼");
  assert.deepEqual(parts(SH, "#/journey/b2h33"), ["journey", "b2h33"]);
});
test("〔原始碼〕route() 裡、OuyuPage 的 id 不再有裸的 decodeURIComponent（第二次解碼遇到 % 也會丟）", () => {
  const i = SH.indexOf("function route(){"), j = SH.indexOf("\nfunction ", i + 10), body = SH.slice(i, j);
  /* 12/20 收尾：canju 那一行原本照舊（記在 W346 待辦 ①），現在也改 routeSeg，route() 裡一個裸的都不准有 */
  assert.equal((body.match(/decodeURIComponent\(/g) || []).length, 0, "route() 還有裸的 decodeURIComponent");
  for (const k of ["theme", "canju", "legend", "journey"]) assert.match(body, new RegExp('if\\(p\\[0\\]==="' + k + '"\\)return screen=[^\\n]*routeSeg\\('), k + " 路由要用 routeSeg");
  assert.match(lineOf(OY, "function OuyuPage("), /id=routeSeg\(parts\[1\]\|\|""\)/);
  /* 第二次解碼的例子：網址 %25 第一次解成 %，原本再 decodeURIComponent 一次就丟 */
  const c = {}; vm.createContext(c); vm.runInContext(lineOf(SH, "function routeSeg(x)") + ";this.f=routeSeg", c);
  assert.equal(c.f(c.f("%25")), "%");
});
test("改壞驗證：route 改回 map(decodeURIComponent)，截斷的網址就丟 URIError", () => {
  for (const h of CUT) assert.throws(() => partsOld(SH, h), (e) => { if (h === CUT[0]) console.log("  改回原寫法丟出：" + e.name + " " + e.message); return e && e.name === "URIError" }, h);
  assert.deepEqual(partsOld(SH, FULL), parts(SH, FULL), "對照：完整網址兩種寫法結果一樣");
});
test("canju 路由（12/20 收尾）：題號那段第一次解成 % 開頭的殘段，第二次解碼不丟 URIError、照原字交給 CanjuPlay；改回 decodeURIComponent 就丟", () => {
  const ln = lineOf(SH, 'if(p[0]==="canju")return screen=').replace(/\/\*.*$/, ""), fn = lineOf(SH, "function routeSeg(x)");
  const run = (src, p) => { const c = { got: [] }; vm.createContext(c); vm.runInContext(fn + "\nfunction CanjuPlay(v,id){got.push(id);return 1}function CanjuDaily(){got.push(\"daily\");return 2}let screen;function r(v,p){" + src + "}this.out=r({}," + JSON.stringify(p) + ")", c); return c.got };
  /* 網址 #/canju/cy/%252 → route() 第一段解碼後 p＝["canju","cy","%2"]，canju 那一行再解一次 */
  assert.deepEqual(run(ln, ["canju", "cy", "%2"]), ["cy/%2"], "解不開照原字");
  assert.deepEqual(run(ln, ["canju", "dq", "2026-12-03", "sq167"]), ["dq/2026-12-03/sq167"], "一般題號照常");
  assert.deepEqual(run(ln, ["canju"]), ["daily"], "沒有題號開今日茶單");
  const old = ln.replace("CanjuPlay(v,routeSeg(", "CanjuPlay(v,decodeURIComponent(");
  assert.notEqual(old, ln, "改壞要真的套上");
  assert.throws(() => run(old, ["canju", "cy", "%2"]), (e) => e && e.name === "URIError", "改壞驗證：原寫法遇到殘段要丟 URIError");
});
