// W289（12/3，#287 第三輪審查建議）check-flags ④「讀不到開關檔」怎麼判：
//   ① staleJudge 實跑：上一次的「關」沒套上＝測不成立；套上了卻沒存進 xqFlags＝App 的錯，判不通過（原本算測不成立，App 真的沒存也不會被抓）；
//      存了但讀不到時沒沿用＝不通過；都對＝沒問題。
//   ② 原始碼鎖住兩段流程：「沿用上一次」要先讓開關檔讀不到（ro.flags = "fail"）再帶上一次存的值冷啟；
//      「從沒抓到過」要清掉存檔冷啟、開關檔照舊讀不到，判「全開」。
// 用法：node --test xiangqi-lab/tools/test-check-flags-stale2-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), Module = require("module");
const CF = path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "check-flags.js"), SRC = fs.readFileSync(CF, "utf8").replace(/\r\n/g, "\n");
function load(patch) {
  let s = SRC;
  if (patch) { assert.equal(s.split(patch[0]).length, 2, "改壞點要剛好一處：" + patch[0].slice(0, 60)); s = s.replace(patch[0], () => patch[1]) }
  const m = new Module(CF, module); m.filename = CF; m.paths = module.paths; m._compile(s.replace(/^#![^\n]*/, ""), CF); return m.exports;
}
const K = "halls8", SAVED = JSON.stringify({ v: 1, off: { halls8: "W76 驗證（上一次）" } });

/* 判法：回 [是否有問題, 是否不成立] */
function chkJudge(M) {
  const j = (...a) => { const r = M.staleJudge(K, ...a); return r ? [true, r.invalid === true] : [false, false] };
  const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
  return eq(j(false, null, false), [true, true]) &&                       /* 沒套上＝不成立 */
    eq(j(true, null, false), [true, false]) &&                            /* 套上了沒存＝不通過 */
    eq(j(true, "", false), [true, false]) &&
    eq(j(true, JSON.stringify({ v: 1, off: { play_horse: "x" } }), false), [true, false]) &&   /* 存的是別的代號 */
    eq(j(true, JSON.stringify({ v: 1, off: { play_horse: "x" } }), true), [true, false]) &&    /* 存的是別的代號，就算畫面上還關著也不算（不是靠存檔沿用的） */
    eq(j(true, SAVED, false), [true, false]) &&                           /* 存了但沒沿用 */
    eq(j(true, SAVED, true), [false, false]) &&                           /* 都對 */
    /* 沒問題時不能回帶 invalid 的東西；有問題一定附原因 */
    M.staleJudge(K, true, SAVED, true) === null && /沒存進 xqFlags/.test(M.staleJudge(K, true, null, false).problem) && /沒沿用/.test(M.staleJudge(K, true, SAVED, false).problem);
}
/* 跟結束代碼接起來：套上沒存＝1（不通過），沒套上＝2（不成立） */
function chkVerdict(M) {
  const row = (r) => ({ code: K, phase: "讀不到・沿用上一次", ok: !r, invalid: !!(r && r.invalid), problems: r ? [r.problem] : [] });
  const ok = { code: K, phase: "冷啟關掉", ok: true, problems: [] };
  return M.verdict([ok, row(M.staleJudge(K, true, null, false))]) === 1 && M.verdict([ok, row(M.staleJudge(K, false, null, false))]) === 2 &&
    M.verdict([ok, row(M.staleJudge(K, true, SAVED, true))]) === 0;
}

test("① ④ 判法：沒套上＝不成立；套上了卻沒存進 xqFlags、存的不是這個代號、讀不到時沒沿用＝不通過；都對＝沒問題", () => { assert.ok(chkJudge(load())) });
test("① 接上結束代碼：App 沒存 xqFlags 判 1（不通過），不再算 2（不成立）", () => { assert.ok(chkVerdict(load())) });

test("〔原始碼〕② 沿用上一次：先讓開關檔讀不到、再帶 App 自己存的值冷啟；從沒抓到過：清存檔冷啟、開關檔照舊讀不到、要全開", () => {
  const a = SRC.indexOf("/* ④ 讀不到開關檔"), b = SRC.indexOf("R.route = summarize", a), seg = SRC.slice(a, b);
  assert.ok(a > 0 && b > a, "找得到 ④ 那一段");
  assert.match(seg, /ro\.flags = "fail"; await cold\(false, saved \|\| undefined\);/, "沿用上一次：開關檔讀不到、不清存檔、帶上一次的值");
  assert.equal((seg.match(/ro\.flags = /g) || []).length, 2, "④ 只設兩次開關檔：上一次的「關」、之後一律讀不到（從沒抓到過那段也要讀不到）");
  assert.match(seg, /await cold\(true\);\n    row = await runSteps\(k, "讀不到・從沒抓到過", plan\.on\);\n    if \(!\(await flagIs\(k, true, 5000\)\)\) \{ row\.ok = false; row\.problems\.unshift\("從沒抓到過又讀不到時，應該全開"\) \}/, "從沒抓到過：清存檔冷啟、要全開");
  assert.match(SRC, /if \(clearSaved\) await c\.ev\('localStorage\.removeItem\("xqFlags"\)'\);/, "cold(true) 真的清掉存檔");
});

test("改壞驗證：沒存當不成立（回到舊判法）、不看存的代號、沒沿用不算錯、都標不成立，都要抓得到", () => {
  assert.equal(chkJudge(load(['return { invalid: false, problem: "App 套上了「關」卻沒存進', 'return { invalid: true, problem: "App 套上了「關」卻沒存進'])), false, "沒存當不成立");
  assert.equal(chkVerdict(load(['return { invalid: false, problem: "App 套上了「關」卻沒存進', 'return { invalid: true, problem: "App 套上了「關」卻沒存進'])), false, "結束代碼也要抓到");
  assert.equal(chkJudge(load(["if (!saved || !String(saved).includes(JSON.stringify(code))) return", "if (!saved) return"])), false, "不看存的代號");
  assert.equal(chkJudge(load(['if (!stillOff) return { invalid: false, problem: "讀不到時沒沿用上一次的「關」" };', ""])), false, "沒沿用不算錯");
  assert.equal(chkJudge(load(['if (!setOff) return { invalid: true,', 'if (!setOff) return { invalid: false,'])), false, "沒套上卻算不通過");
});
