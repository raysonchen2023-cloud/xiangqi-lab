// 12/18 W346（玩法盤查 PA041 的 A 半）說書人因果錄「解開今天的每日同題」：每日同題臺灣午夜換題，因果錄凌晨 4 點才換日。
//   凌晨 0～4 點解開的新題，紀錄時間算在因果錄的「昨天」，4 點後整天打不了勾；凌晨 0～4 點昨天那題已解，一過午夜也會被取消打勾。
//   修法：07yzy-yinguo.js 加 ygDqEdge（放在原本那行判斷前面，原本那行不動）：今天（臺灣日曆）解了今天那題就算；凌晨 0～4 點昨天那題昨天解的照算。
// 驗法：原文取出 07yzy 的 ygDay、ygIsToday、ygDqEdge、YG_TASKS，07dq-daily 的 dqToday、dqAll、dqRec；
//   Date 換成「年月日照臺灣時間算」的版本（手機在臺灣），跟執行環境的時區無關（CI 是 UTC）。
// 用法：node source/run-tests.js test-yinguo-dq-dawn-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const YG = rd("xiangqi-db/m/07yzy-yinguo.js"), DQS = rd("xiangqi-db/m/07dq-daily.js");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) };
const H = 36e5, TW = (m, d, h, mi) => Date.UTC(2026, m - 1, d, h - 8, mi || 0);   // 臺灣時間 → 時間戳
function done(src, now, rec) {
  const mem = { dqDaily: { v: 1, d: rec } };
  class TD extends Date {
    static now() { return now }
    constructor(...a) { super(...(a.length ? a : [now])) }
    getFullYear() { return new Date(+this + 8 * H).getUTCFullYear() } getMonth() { return new Date(+this + 8 * H).getUTCMonth() } getDate() { return new Date(+this + 8 * H).getUTCDate() }
  }
  const g = { store: { get: (k, d) => (k in mem ? mem[k] : d) }, Date: TD, DQ: { KEY: "dqDaily" } };
  vm.createContext(g);
  const yg = cut(src, "const ygPad=", "\n") + "\n" + cut(src, "function ygDay(", "\n") + "\n" + cut(src, "const ygIsToday=", "\n") + "\n" +
    (src.includes("const ygTwDay=") ? cut(src, "const ygTwDay=", "\nconst ygFlag=") + "\n" : "") + cut(src, "const YG_TASKS=[", "\n/* ");
  const dq = cut(DQS, "function dqToday(", "\n") + "\n" + cut(DQS, "function dqAll(", "\n") + "\n" + cut(DQS, "const dqRec=", "\n");
  vm.runInContext(dq + "\n" + yg + "\nthis.D=()=>YG_TASKS.find(x=>x.id===\"dq\").done();", g);
  return g.D();
}
const W = at => ({ w: 1, a: 0, l: 0, at });

test("凌晨 0:30 解開 12/14 那題：4 點以前、早上 9 點都算今天解了（原本 4 點後整天打不了勾）", () => {
  const r = { "2026-12-14": W(TW(12, 14, 0, 30)) };
  assert.equal(done(YG, TW(12, 14, 0, 40), r), true, "凌晨 0:40");
  assert.equal(done(YG, TW(12, 14, 9), r), true, "早上 9:00");
});
test("12/13 下午解了 12/13 那題：12/14 凌晨 1 點（因果錄還是 12/13）照算，不會一過午夜就取消打勾", () => {
  assert.equal(done(YG, TW(12, 14, 1), { "2026-12-13": W(TW(12, 13, 15)) }), true);
});
test("不算的照舊不算：昨天解的昨天那題到今天早上、看答案、補玩、什麼都沒解", () => {
  assert.equal(done(YG, TW(12, 14, 9), { "2026-12-13": W(TW(12, 13, 15)) }), false, "昨天的到今天早上");
  assert.equal(done(YG, TW(12, 14, 9), { "2026-12-14": { w: 0, a: 1, l: 0, at: TW(12, 14, 0, 30) } }), false, "看答案");
  assert.equal(done(YG, TW(12, 14, 9), { "2026-12-14": { w: 1, a: 0, l: 1, at: TW(12, 14, 0, 30) } }), false, "補玩");
  assert.equal(done(YG, TW(12, 14, 1), { "2026-12-13": { w: 1, a: 1, l: 0, at: TW(12, 13, 15) } }), false, "凌晨看昨天那題答案");
  assert.equal(done(YG, TW(12, 14, 9), {}), false, "什麼都沒解");
  assert.equal(done(YG, TW(12, 14, 15), { "2026-12-14": W(TW(12, 14, 10)) }), true, "白天解白天看（原本就算）");
});
test("改壞驗證：拿掉 ygDqEdge 那一句，凌晨解的兩種情形都不算", () => {
  const A = "done:()=>{if(ygDqEdge())return true;const r=dqRec(dqToday());";
  assert.equal(YG.split(A).length, 2, "改後的寫法要找得到");
  const bad = YG.replace(A, "done:()=>{const r=dqRec(dqToday());");
  console.log("  改壞：拿掉 if(ygDqEdge())return true;");
  assert.equal(done(bad, TW(12, 14, 9), { "2026-12-14": W(TW(12, 14, 0, 30)) }), false);
  assert.equal(done(bad, TW(12, 14, 1), { "2026-12-13": W(TW(12, 13, 15)) }), false);
});
