// 12/17 W346（玩法盤查 PA051）：十州順風的掌門盤一步沒走就認輸，照樣拿順風禮 +10 修為（每派每天一次）。
//   修法：zmGameEnd 把這盤雙方合計幾手傳給 OSC.zmReward，07z9b 的包裝不到 10 手（JH_WIND_MIN，跟一般對局修為同一個門檻）不送順風禮。
// 驗法：照 test-jianghu-wind-1121.js 載入 osc-core＋風向標那一段，假天氣、假 addXP。
// 用法：node source/run-tests.js test-jh-wind-min-moves-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const JH = rd("xiangqi-db/m/07z9b-jianghu.js"), OS = rd("xiangqi-db/m/07z9-school.js");
function load(jh) {
  const xp = [], mem = {}, W = (jh || JH).slice((jh || JH).indexOf("/* ---------- W45 風向標"));
  const c = { store: { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v } }, jhL: (zh) => zh, jhSch: (id) => ({ nm: id }), toast() {}, addXP: (n, why, key) => xp.push({ n, key }) };
  vm.createContext(c);
  vm.runInContext(OS.slice(OS.indexOf("const OSC=(()=>{"), OS.indexOf("/* ===== END osc-core")) + ";this.OSC=OSC;\n" + W, c);
  c.jhWindNow = () => ({ st: "rain", ids: ["screen"], key: "k" });
  return { c, xp, m: c.OSC.MST.find((x) => x.sid === "screen") };
}
test("順風的掌門：一步沒走（0 手）、只走 9 手就認輸，不送順風禮；10 手以上輸了照送一次", () => {
  const { c, xp, m } = load(), done = { ["zm:" + m.id]: 1 };
  assert.equal(c.OSC.zmReward({ ...done }, m, "l", 1, 0), 0); assert.equal(xp.length, 0, "0 手認輸拿到順風禮");
  c.OSC.zmReward({ ...done }, m, "l", 1, 9); assert.equal(xp.length, 0, "9 手認輸拿到順風禮");
  c.OSC.zmReward({ ...done }, m, "l", 1, 10); assert.equal(xp.length, 1, "10 手下完一盤應該給");
  assert.equal(xp[0].n, 10);
});
test("第一次贏照 1.5 倍（30→45），跟手數無關", () => {
  const { c, m } = load();
  assert.equal(c.OSC.zmReward({}, m, "w", 1, 4), 45);
});
test("〔原始碼〕zmGameEnd 把這盤的手數傳給 OSC.zmReward", () => {
  assert.match(OS, /OSC\.zmReward\(cl,m,res,Date\.now\(\),\(st\.moves\|\|\[\]\)\.length\)/);
});
test("改壞驗證：包裝不看手數（照以前 !!res），0 手認輸就拿到順風禮", () => {
  const a = "!!res&&(n==null||+n>=JH_WIND_MIN)"; assert.equal(JH.split(a).length, 2, "改前的寫法要剛好出現一次");
  const { c, xp, m } = load(JH.replace(a, "!!res"));
  c.OSC.zmReward({ ["zm:" + m.id]: 1 }, m, "l", 1, 0);
  console.log("  改回 !!res：0 手認輸拿到 " + xp.length + " 次順風禮");
  assert.equal(xp.length, 1, "改壞卻沒抓到");
});
