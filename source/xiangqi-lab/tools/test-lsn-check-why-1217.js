// 12/17 W346（玩法盤查 PA085）：主題解題走錯但有將軍時的說明（07z7-lesson.js lsnCheckWhy），吃不掉、躲不開就一律寫「擋住」，
//   還拿合法步清單第一步；砲將軍時對方把炮架走開也被說成「擋住」。修法：落在將軍那顆子和將帥中間（馬看馬腳）才說擋；從中間走開說拆炮架。
// 用法：node source/run-tests.js test-lsn-check-why-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07z7-lesson.js"), "utf8");
function fn(src) {
  const pick = (name) => { const i = src.indexOf("function " + name + "("), j = src.indexOf("\nfunction ", i + 5); const k = src.indexOf("\n/* ", i + 5); return src.slice(i, Math.min(j < 0 ? 1e9 : j, k < 0 ? 1e9 : k)) };
  const ctx = { XQCore: C }; vm.createContext(ctx);
  vm.runInContext(pick("lsnPN") + "\n" + pick("lsnCheckWhy") + "\nthis.f=lsnCheckWhy;", ctx); return ctx.f;
}
const sq = (u) => C.parseSq(u);
test("盤查局面：黑砲 e7e3 吃兵將軍——不再說「用炮擋住（炮五進四）」；仕墊到中間才是擋，沒得墊時說炮走開、少了炮架", () => {
  const b = C.parseFen("rnbak1bnr/4a4/4c2c1/p1p1p1p1p/9/6P2/P1P1P3P/4C2C1/9/RNBAKABNR"), w = fn(SRC)(b, sq("e7"), sq("e3"));
  assert.doesNotMatch(w, /炮擋住/, w); assert.match(w, /仕擋住/, w);
  /* 兩個仕換成馬（帥被自己的子圍住、馬墊不到中間，只剩炮架能走開）：要說走開、炮架 */
  const b2 = C.parseFen("rnbak1bnr/4a4/4c2c1/p1p1p1p1p/9/6P2/P1P1P3P/4C2C1/9/RNBNKNBNR"), w2 = fn(SRC)(b2, sq("e7"), sq("e3"));
  assert.match(w2, /炮走開/, w2); assert.match(w2, /少了炮架/, w2); assert.doesNotMatch(w2, /擋住/, w2);
});
test("真的能擋的：黑車 e9 直線將紅帥，紅用中間的子墊上去——說「擋住」，而且那一步落在車和帥中間", () => {
  const b2 = C.parseFen("4k4/4r4/9/9/9/9/9/9/2R6/3K5"), w2 = fn(SRC)(b2, sq("e8"), sq("d8"));
  assert.match(w2, /擋住/, w2); assert.match(w2, /c1d1|俥七平六|仕|俥/, w2);
});
test("改壞驗證：改回只分三種（吃、躲、其餘都說擋住），盤查局面就說成「擋住」", () => {
  const a = "a=cap||run||blk||scr||L[0]"; assert.equal(SRC.split(a).length, 2);
  const bad = SRC.replace(a, "a=cap||run||L[0]").replace(/:blk\?`對方可以用\$\{lsnPN\(nb,a\[0\]\)\}擋住（\$\{cn\}）`:scr\?`[^`]*`:`[^`]*`\}/, ":`對方可以用${lsnPN(nb,a[0])}擋住（${cn}）`}");
  assert.notEqual(bad, SRC.replace(a, "a=cap||run||L[0]"), "改壞沒套上");
  const w = fn(bad)(C.parseFen("rnbak1bnr/4a4/4c2c1/p1p1p1p1p/9/6P2/P1P1P3P/4C2C1/9/RNBAKABNR"), sq("e7"), sq("e3"));
  console.log("  改壞後的說明：" + w); assert.match(w, /擋住/);
});
