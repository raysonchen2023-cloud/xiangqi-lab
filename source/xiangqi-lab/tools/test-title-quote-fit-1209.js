/* 12/09 建置 11 驗收（iMac Claude 2，P3）：Duo 外螢幕（466×678）原生 App 的開頭畫面，背景輪播引文（.ld-q）疊在大標（.xqt-logo）上，中英文都會。
   09b-preload.js 新增 ldFit：每換一則引文量一次，引文底緣碰到大標頂（留 4px）就藏起這一則（visibility:hidden），不碰就照常顯示。
   驗：①重疊→hidden；分開→""；剛好留 4px 以內也算碰到 ②量不到（沒有大標、大標或引文高度 0、丟錯）→不動 ③ldShow 換字之後真的有叫 ldFit
       ④改壞驗證：拿掉 ldShow 裡的 ldFit 呼叫、比較方向寫反，①③要抓到
   用法：node source/run-tests.js test-title-quote-fit-1209.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "09b-preload.js"), "utf8").replace(/\r\n/g, "\n");
const cutLine = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, "找不到 " + head); return src.slice(i, src.indexOf("\n", i)) };
const rect = (top, bottom) => ({ getBoundingClientRect: () => ({ top, bottom, height: bottom - top }) });
function fit(q, logo, src = SRC) {
  const c = {}; vm.createContext(c); vm.runInContext(cutLine(src, "function ldFit(") + "\nthis.f=ldFit;", c);
  const Q = Object.assign(rect(q[0], q[1]), { style: { visibility: "keep" } });
  const ov = { querySelector: (s) => (s === ".xqt-logo" ? logo : null) };
  c.f(ov, Q); return Q.style.visibility;
}
test("① 重疊就藏、分開照常；留 4px 以內也算碰到", () => {
  assert.equal(fit([43, 90], rect(17, 113)), "hidden", "Duo 外螢幕實量：引文 43–90、大標 17–113");
  assert.equal(fit([85, 125], rect(138, 234)), "", "iPhone 18 Pro 實量：引文 85–125、大標 138–234");
  assert.equal(fit([20, 66], rect(134, 230)), "", "瀏覽器 466×678（#617 量的）");
  assert.equal(fit([20, 131], rect(134, 230)), "hidden", "只差 3px 也藏");
  assert.equal(fit([20, 129], rect(134, 230)), "", "差 5px 照常");
});
test("② 量不到就不動：沒有大標、高度 0、丟錯", () => {
  assert.equal(fit([43, 90], null), "keep");
  assert.equal(fit([43, 90], rect(0, 0)), "", "大標高度 0（還沒排版）照常顯示");
  assert.equal(fit([0, 0], rect(17, 113)), "", "引文高度 0 照常顯示");
  assert.equal(fit([43, 90], { getBoundingClientRect: () => { throw Error("壞了") } }), "keep");
});
const checkCall = (src) => {
  assert.match(cutLine(src, "    const on=()=>{"), /Q\.classList\.add\("on"\);ldFit\(ov,Q\)\}/, "ldShow 換字後要叫 ldFit");
  assert.equal((src.match(/function ldFit\(/g) || []).length, 1, "ldFit 只定義一次");
};
test("③ ldShow 換完字、加上 on 之後有叫 ldFit；ldFit 只定義一次", () => { checkCall(SRC); assert.ok(!/\r/.test(SRC)) });
test("④ 改壞驗證：拿掉呼叫、比較寫反，要抓到", () => {
  const m1 = SRC.replace('Q.classList.add("on");ldFit(ov,Q)}', 'Q.classList.add("on")}');
  assert.notEqual(m1, SRC, "改壞 1 有套上");
  assert.throws(() => checkCall(m1), /要叫 ldFit/, "改壞 1：③ 會紅");
  const m2 = SRC.replace("a.bottom>b.top-4", "a.bottom<b.top-4");
  assert.notEqual(m2, SRC, "改壞 2 有套上");
  assert.notEqual(fit([43, 90], rect(17, 113), m2), "hidden", "改壞 2：① 會紅");
});
