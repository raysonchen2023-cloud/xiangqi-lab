// W289（12/3）P0 閘門兩個補強：
//   ① 豁免到期日最晚是決定日＋14 天（開發者 12/2 選單選「決定日起 14 天」）；決定日寫在臺灣今天之後的不算（不然寫未來的決定日就能繞過上限）。
//   ② 寫 full 的 P0-3D 報告，逐項結果也要每一輪都跑滿九個情境（#375 複審建議）；對不上不能豁免。
// 日期一律注入 today，不看電腦時鐘。
// 用法：node --test xiangqi-lab/tools/test-p0-waiver-cap-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), Module = require("module");
const FILE = path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "p0-gate.js"), SRC = fs.readFileSync(FILE, "utf8").replace(/\r\n/g, "\n");
/* patch＝[原文, 改壞]，要剛好出現一次 */
function load(patch) {
  let s = SRC;
  if (patch) { assert.equal(s.split(patch[0]).length, 2, "改壞點要剛好一處：" + patch[0].slice(0, 60)); s = s.replace(patch[0], () => patch[1]) }
  const m = new Module(FILE, module); m.filename = FILE; m.paths = module.paths; m._compile(s.replace(/^#![^\n]*/, ""), FILE); return m.exports;
}
const A = "a".repeat(64), V = "20261203-1200", NINE = ["cpu", "inn", "pvp-red", "pvp-black", "simul", "bhx-front", "bhx-back", "siege-top", "siege-iso"];
const W = (o = {}) => ({ code: "P0-3D/rounds", android: "12", aabSha256: A, reason: "模擬器第二輪逾時", decidedBy: "開發者", decidedAt: "2026-12-01", expires: "2026-12-05", ...o });
const items = (names, rounds) => { const r = []; for (let i = 1; i <= rounds; i++) for (const n of names) r.push({ name: n, pass: true, round: i }); return r };
const rep = (o = {}) => ({ tool: "P0-3D", android: "12", aabSha256: A, build: V, full: true, rounds: 2, roundsPassed: 2, pass: true, results: items(NINE, 2), ...o });
const run = (M, json, ws, today) => M.gate(A, V, [{ file: "3d.json", json }], ws, { today });
const nineLine = (r) => r.problems.filter((p) => /九個情境都跑過/.test(p));

/* ① 到期日上限與決定日 */
function chkCap(M) {
  const v = (o, today) => M.validWaiver(W(o), A, today);
  return M.MAX_WAIVER_DAYS === 14 &&
    v({ expires: "2026-12-15" }, "2026-12-05") === true && v({ expires: "2026-12-16" }, "2026-12-05") === false &&   /* 12/1＋14＝12/15 */
    v({ decidedAt: "2026-12-25", expires: "2027-01-08" }, "2026-12-26") === true && v({ decidedAt: "2026-12-25", expires: "2027-01-09" }, "2026-12-26") === false &&   /* 跨年 */
    v({ decidedAt: "2028-02-20", expires: "2028-03-05" }, "2028-02-21") === true && v({ decidedAt: "2028-02-20", expires: "2028-03-06" }, "2028-02-21") === false &&   /* 閏年 2/29 */
    v({ decidedAt: "2026-12-05", expires: "2026-12-05" }, "2026-12-05") === true &&   /* 決定日＝今天可以 */
    v({ decidedAt: "2026-12-06", expires: "2026-12-10" }, "2026-12-05") === false &&   /* 決定日在未來 */
    v({ decidedAt: "2099-12-20", expires: "2099-12-31" }, "2026-12-05") === false &&   /* 寫未來的決定日繞上限 */
    v({ expires: "9999-12-31" }, "2026-12-05") === false;
}
/* 決定日不是真的日期（#414 審查）：今天選得比壞日期「晚」，不會被「決定日在未來」先擋掉，只能靠決定日格式那一行擋；
   到期日也落在「溢位後的日期＋14 天」以內，拿掉格式檢查就會被放行。丟例外也算沒放行（try 包成 false） */
function chkDay(M) {
  const v = (o, today) => { try { return M.validWaiver(W(o), A, today) } catch (e) { return "例外" } };
  return v({ decidedAt: "2026-02-28", expires: "2026-03-10" }, "2026-03-05") === true &&   /* 對照組：真的日期可以 */
    v({ decidedAt: "2026-02-31", expires: "2026-03-10" }, "2026-03-05") === false &&   /* 2 月沒有 31 日 */
    v({ decidedAt: "2026-13-01", expires: "2027-01-12" }, "2027-01-10") === false &&   /* 沒有 13 月 */
    v({ decidedAt: "2026-12-1", expires: "2026-12-10" }, "2026-12-05") === false &&    /* 少一碼 */
    v({ decidedAt: "", expires: "2026-12-10" }, "2026-12-05") === false && v({ decidedAt: undefined, expires: "2026-12-10" }, "2026-12-05") === false;
}
function chkCapMsg(M) {
  const p = (o, today) => M.expiryProblem(W(o), today);
  return /到期日 2026-12-16 超過決定日 2026-12-01 起 14 天（最晚 2026-12-15）/.test(p({ expires: "2026-12-16" }, "2026-12-05")) &&
    /決定日 2026-12-06 在臺灣今天 2026-12-05 之後/.test(p({ decidedAt: "2026-12-06", expires: "2026-12-10" }, "2026-12-05")) &&
    p({ expires: "2026-12-15" }, "2026-12-05") === "";
}
/* 閘門：上限外的豁免不放行，並在擋住的那一條寫出原因 */
function chkCapGate(M) {
  const R1 = rep({ rounds: 1, roundsPassed: 1, results: items(NINE, 1) });
  const ok = run(M, R1, [W({ expires: "2026-12-15" })], "2026-12-05"), far = run(M, R1, [W({ expires: "2026-12-16" })], "2026-12-05");
  const fut = run(M, R1, [W({ decidedAt: "2026-12-06", expires: "2026-12-10" })], "2026-12-05");
  const stop = (r) => r.problems.filter((p) => /連續 2 輪/.test(p)).join("\n");
  return ok.waived.length === 1 && stop(ok) === "" && far.waived.length === 0 && /有豁免但不算數：到期日 2026-12-16 超過決定日/.test(stop(far)) &&
    fut.waived.length === 0 && /有豁免但不算數：決定日 2026-12-06 在臺灣今天/.test(stop(fut));
}

/* ② full 報告每一輪九個情境 */
function chkNine(M) {
  const T = "2026-12-03", R = (o) => nineLine(run(M, rep(o), [], T));
  const miss = items(NINE, 2).filter((r) => !(r.name === "siege-iso" && r.round === 2));
  const only8 = items(NINE.slice(0, 8), 2);
  const partW = W({ code: "P0-3D/partial", scenarios: NINE.slice(0, 8), expires: "2026-12-05" });
  const mr = run(M, rep({ results: only8 }), [partW], T);
  return R({}).length === 0 && R({ rounds: 3, roundsPassed: 3, results: items(NINE, 3) }).length === 0 &&
    R({ results: miss }).length === 1 && /報告每一輪跑的情境不一樣/.test(R({ results: miss })[0]) &&
    R({ results: only8 }).length === 1 && /實際只跑 cpu、inn、pvp-red、pvp-black、simul、bhx-front、bhx-back、siege-top/.test(R({ results: only8 })[0]) &&
    R({ results: undefined }).length === 1 && /沒有逐項結果/.test(R({ results: undefined })[0]) &&
    R({ results: [] }).length === 1 &&
    nineLine(mr).length === 1 && mr.waived.length === 0 && mr.ok === false &&   /* 寫 full 卻少跑：partial 豁免也放不了 */
    nineLine(run(M, rep({ full: false, results: only8 }), [], T)).length === 0;   /* 不是 full 的走「不是完整跑」那一條，不重複列 */
}

/* #414 複審建議①：只跑一輪、只有八情境、又帶 rounds 豁免，也要被「九情境」擋下（不能只在兩輪以上才查） */
function chkRounds1(M) {
  const R1 = rep({ rounds: 1, roundsPassed: 1, results: items(NINE.slice(0, 8), 1) });
  const r = run(M, R1, [W({ expires: "2026-12-05" })], "2026-12-03");
  return nineLine(r).length === 1 && r.ok === false;
}
/* W269 後續②：豁免要比對 code（不在可豁免清單的代碼不算數） */
function chkCode(M) {
  const v = (o) => M.validWaiver(W(o), A, "2026-12-03");
  return v({}) === true && v({ code: "P0-UPD/不存在" }) === false && v({ code: "" }) === false && v({ code: undefined }) === false;
}
/* W269 後續②：沒給 today 時用臺灣日期（UTC 17:30＝臺灣隔天 01:30）；到期日 12/03 在臺灣 12/04 已過 */
function chkTw(M) {
  const real = Date.now; Date.now = () => Date.parse("2026-12-03T17:30:00Z");
  try { return M.validWaiver(W({ decidedAt: "2026-12-01", expires: "2026-12-03" }), A) === false && M.validWaiver(W({ decidedAt: "2026-12-01", expires: "2026-12-04" }), A) === true }
  finally { Date.now = real }
}

test("① 到期日最晚決定日＋14 天（跨年、閏年都照日曆算）；決定日在臺灣今天之後不算", () => { assert.ok(chkCap(load())) });
test("① 決定日不是真的日期（2026-02-31、2026-13-01、少一碼、空白）：豁免無效", () => { assert.ok(chkDay(load())) });
test("① 原因寫出超過上限的兩個日期、決定日在未來；沒問題回空字串", () => { assert.ok(chkCapMsg(load())) });
test("① 閘門：上限外、決定日在未來的豁免不放行，擋住的那一條寫原因", () => { assert.ok(chkCapGate(load())) });
test("② 寫 full 的 P0-3D 報告：逐項結果每一輪都要九個情境；少一項、只跑八個、沒有逐項結果都擋，partial 豁免也放不了", () => { assert.ok(chkNine(load())) });

test("② 只跑一輪、只有八情境、帶 rounds 豁免：九情境照樣擋（#414 複審建議）", () => { assert.ok(chkRounds1(load())) });
test("豁免要比對代碼；沒給 today 時用臺灣日期（W269 後續②）", () => { assert.ok(chkCode(load())); assert.ok(chkTw(load())) });

test("倉庫裡的豁免檔：每一筆在決定當天都符合 14 天上限", () => {
  const f = [path.join(__dirname, "..", "..", "..", ".github", "p0-waivers.json"), path.join(__dirname, "..", "site", ".github", "p0-waivers.json")].find((x) => fs.existsSync(x)); assert.ok(f, "找不到 .github/p0-waivers.json");
  const M = load(); for (const it of JSON.parse(fs.readFileSync(f, "utf8")).items) assert.equal(M.expiryProblem(it, it.decidedAt), "", it.code);
});

test("改壞驗證：拿掉上限、上限算錯一天、不擋未來的決定日、不檢查決定日格式、不查 full 報告的九情境，都要抓得到", () => {
  assert.equal(chkCap(load(["if (w.expires > last) return", "if (false) return"])), false, "拿掉上限");
  assert.equal(chkCap(load(["if (w.expires > last) return", "if (w.expires > addDays(last, 1)) return"])), false, "多放一天");
  assert.equal(chkCap(load(["const MAX_WAIVER_DAYS = 14;", "const MAX_WAIVER_DAYS = 15;"])), false, "上限改 15 天");
  assert.equal(chkCap(load(["if (w.decidedAt > today) return", "if (false) return"])), false, "不擋未來的決定日");
  assert.equal(chkDay(load(["if (!isDay(w.decidedAt)) return", "if (false) return"])), false, "不檢查決定日格式");
  assert.equal(chkCapGate(load(["if (w.expires > last) return", "if (false) return"])), false, "閘門也要擋");
  assert.equal(chkNine(load(["if (!rs.list || rs.list.join() !== SCENARIOS_3D.join()) add(", "if (!rs.list) add("])), false, "只看有沒有清單");
  assert.equal(chkNine(load(["if (!rs.list || rs.list.join() !== SCENARIOS_3D.join()) add(", "if (false) add("])), false, "不查");
  assert.equal(chkRounds1(load(["if (!rs.list || rs.list.join() !== SCENARIOS_3D.join()) add(", "if (json.rounds >= 2 && (!rs.list || rs.list.join() !== SCENARIOS_3D.join())) add("])), false, "只在兩輪以上才查");
  assert.equal(chkCode(load(["WAIVABLE.includes(w.code) && ", ""])), false, "不比對代碼");
  assert.equal(chkTw(load(["new Date(Date.now() + 8 * 3600e3)", "new Date(Date.now())"])), false, "今天不用臺灣日期");
});
