// W235（12/2）P0 豁免的範圍：P0-3D 的豁免要寫 android 而且跟報告相同、報告沒寫 android 要擋；partial 要寫 scenarios，報告實際跑的情境要剛好一樣。
//   另補 #366 審查後續：code 不同的豁免不能放行也不列、今天的日期不吃環境變數、放行訊息印出到期日。
// 用法：node --test xiangqi-lab/tools/test-p0-waiver-scope-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), Module = require("module");
const AND = path.join(__dirname, "..", "..", "xiangqi-android", "scripts"), FILE = path.join(AND, "p0-gate.js"), SRC = fs.readFileSync(FILE, "utf8").replace(/\r\n/g, "\n");
/* patch＝[[原文, 改壞], …]，每一處都要剛好出現一次 */
function load(...patch) {
  let s = SRC;
  for (const [a, b] of patch) { assert.equal(s.split(a).length, 2, "改壞點要剛好一處：" + a.slice(0, 60)); s = s.replace(a, () => b) }
  const m = new Module(FILE, module); m.filename = FILE; m.paths = module.paths; m._compile(s.replace(/^#![^\n]*/, ""), FILE); return m.exports;
}
const A = "a".repeat(64), T = "2026-12-02", V = "20261202-1200", NINE = ["cpu", "inn", "pvp-red", "pvp-black", "simul", "bhx-front", "bhx-back", "siege-top", "siege-iso"];
const W = (o = {}) => { const w = { code: "P0-3D/partial", android: "12", scenarios: ["bhx-back"], aabSha256: A, reason: "模擬器跑不完整套", decidedBy: "開發者", decidedAt: "2026-12-01", expires: "2026-12-05", ...o }; for (const k of Object.keys(w)) if (w[k] === undefined) delete w[k]; return w };
const RND = (o = {}) => W({ code: "P0-3D/rounds", scenarios: undefined, ...o });
const CDN = (o = {}) => W({ code: "P0-IMG/cdn", android: undefined, scenarios: undefined, ...o });
/* 跟真的 check-3d.js --only bhx-back 報告同樣的欄位：每輪每個情境一筆 */
const items = (names, rounds = 2) => { const r = []; for (let i = 1; i <= rounds; i++) for (const n of names) r.push({ name: n, pass: true, round: i }); return r };
const rep = (o = {}) => { const j = { tool: "P0-3D", android: "12", aabSha256: A, build: V, full: false, rounds: 2, roundsPassed: 2, pass: true, results: items(["bhx-back"]), ...o }; for (const k of Object.keys(j)) if (j[k] === undefined) delete j[k]; return j };
const run = (M, json, ws, opts = { today: T }) => M.gate(A, V, [{ file: "3d.json", json }], ws, opts);
/* 看「不是完整跑」／「連續 2 輪」這一條：放行的筆數、擋住的那一條全文 */
const look = (re) => (M, json, ws, opts) => { const r = run(M, json, ws, opts); return { ok: r.waived.filter((p) => re.test(p)).length, stop: r.problems.filter((p) => re.test(p)).join("\n"), w: r.waived.join("\n"), all: r.problems.join("\n"), r } };
const part = look(/不是完整跑/), rnd = look(/連續 2 輪/);
const R1 = { full: true, rounds: 1, roundsPassed: 1, results: items(NINE, 1) };
const blocked = (x, re) => x.ok === 0 && re.test(x.stop);

/* A. 豁免要寫 android */
function chkWaiverAndroid(M) {
  const none = [undefined, "", null];
  return rnd(M, rep(R1), [RND()]).ok === 1 && part(M, rep(), [W()]).ok === 1 &&
    none.every((android) => blocked(rnd(M, rep(R1), [RND({ android })]), /有豁免但不算數：沒寫 android/) && blocked(part(M, rep(), [W({ android })]), /有豁免但不算數：沒寫 android/) && M.validWaiver(RND({ android }), A, T) === false) &&
    [12, "12.0", "13", ["12"], "all"].every((android) => blocked(rnd(M, rep(R1), [RND({ android })]), /有豁免但不算數：android 要是字串 12 或 16/) && M.validWaiver(RND({ android }), A, T) === false);
}
/* A. 豁免的 android 要跟報告相同；別的版本的不列 */
function chkSameAndroid(M) {
  const b = rnd(M, rep(R1), [RND({ android: "16" })]), c = part(M, rep(), [W({ android: "16" })]), d = part(M, rep({ android: "16" }), [W({ android: "16" })]);
  return b.ok === 0 && b.stop !== "" && !/有豁免/.test(b.all) && c.ok === 0 && !/有豁免/.test(c.all) && d.ok === 1 && rnd(M, rep({ ...R1, android: "12.1" }), [RND()]).ok === 1;
}
/* A. 報告沒寫 android 要擋：豁免放行不了，也說出原因；金絲雀也一樣 */
function chkReportAndroid(M) {
  return [undefined, "", null].every((android) => [["12"], ["12", "16"]].every((as) => {
    const p = part(M, rep({ android }), as.map((a) => W({ android: a }))), q = rnd(M, rep({ ...R1, android }), as.map((a) => RND({ android: a })));
    return p.ok === 0 && p.stop !== "" && q.ok === 0 && q.stop !== "" && /報告沒有寫 Android 版本（android）/.test(p.all) && /報告沒有寫 Android 版本（android）/.test(q.all);
  })) && /金絲雀（Android \?）：報告沒有寫 Android 版本/.test(run(M, rep({ android: undefined, selfTest: true }), []).problems.join("\n")) &&
    !/沒有寫 Android 版本/.test(run(M, rep(), []).problems.join("\n"));
}
/* B. partial 要寫 scenarios */
function chkScenariosField(M) {
  return [undefined, null, [], "bhx-back", { 0: "bhx-back" }].every((scenarios) => blocked(part(M, rep(), [W({ scenarios })]), /有豁免但不算數：沒寫 scenarios/) && M.validWaiver(W({ scenarios }), A, T) === false) &&
    [["bhx-back", "bhx"], [".*"], [null], ["bhx-back", ["cpu"]]].every((scenarios) => blocked(part(M, rep(), [W({ scenarios })]), /有豁免但不算數：scenarios 有不認得的情境/)) &&
    blocked(part(M, rep(), [W({ scenarios: ["bhx-back", "bhx-back"] })]), /有豁免但不算數：scenarios 有重複的情境/) &&
    M.validWaiver(W(), A, T) === true && M.validWaiver(RND(), A, T) === true && M.validWaiver(CDN(), A, T) === true;
}
/* B. 報告實際跑的要剛好等於豁免寫的 */
function chkScenariosMatch(M) {
  const two = ["bhx-back", "cpu"], g = (names, sc) => part(M, rep({ results: items(names) }), [W({ scenarios: sc })]);
  return g(["cpu", "bhx-back"], two).ok === 1 && g(["bhx-back"], ["bhx-back"]).ok === 1 && blocked(g(["cpu"], ["bhx-back"]), /豁免寫只跑 bhx-back，報告實際跑的是 cpu/) &&
    blocked(g(["bhx-back"], two), /豁免寫只跑 cpu、bhx-back，報告實際跑的是 bhx-back/) && blocked(g(two, ["bhx-back"]), /報告實際跑的是 cpu、bhx-back/) && blocked(g(["bhx-back"], NINE), /報告實際跑的是 bhx-back/) &&
    part(M, rep(), [W({ scenarios: ["cpu"] }), W()]).ok === 1;
}
/* B. 實際跑了什麼照逐項結果算；看不出來、對不起來就擋 */
function chkRan(M) {
  const g = (o, re) => blocked(part(M, rep(o), [W()]), re), it = (o) => ({ name: "bhx-back", pass: true, round: 1, ...o }), r2 = it({ round: 2 });
  return g({ results: undefined }, /沒有逐項結果/) && g({ results: [] }, /沒有逐項結果/) && g({ results: { 0: 1 } }, /沒有逐項結果/) &&
    g({ rounds: undefined }, /rounds 不是/) && g({ rounds: "2" }, /rounds 不是/) &&
    g({ results: [it(), it({ name: "evil\n✔ 可以送審", round: 2 })] }, /不認得的情境或輪數/) && g({ results: [it(), it({ round: undefined })] }, /不認得的情境或輪數/) && g({ results: [it(), r2, it({ round: 3 })] }, /不認得的情境或輪數/) && g({ results: [it(), null] }, /不認得的情境或輪數/) &&
    g({ results: [it(), it({ round: 2, pass: false })] }, /bhx-back 第 2 輪沒過/) && g({ results: [it(), it({ round: 2, pass: null })] }, /第 2 輪沒過/) && part(M, rep({ results: [it(), it({ round: 2, pass: null, known: "W68" })] }), [W()]).ok === 1 &&
    g({ results: [it(), it(), r2] }, /第 1 輪出現兩次/) && g({ results: [it()] }, /每一輪跑的情境不一樣/) && g({ results: [it(), it({ round: 2, name: "cpu" })] }, /每一輪跑的情境不一樣/) && g({ results: [it(), r2, it({ round: 2, name: "cpu" })] }, /每一輪跑的情境不一樣/);
}
/* D. 同 AAB、未過期、code 不同：要擋，而且不列「有豁免」 */
function chkCode(M) {
  const a = part(M, rep(), [RND(), CDN()]), b = rnd(M, rep(R1), [W(), CDN()]), c = part(M, rep(), [RND({ expires: "2026-12-01" }), CDN({ expires: "2026-12-01" })]);
  return [a, b, c].every((x) => x.ok === 0 && x.stop !== "" && !/有豁免/.test(x.all));
}
/* D. 今天的日期不吃環境變數：每個沒設的環境變數都假裝填了 2026-12-03（決定日之後、到期之前：吃了環境變數的改壞版在 12/6 會誤放行），時區也換過，到期的照樣擋 */
function chkEnv(...patch) {
  load();   /* 先把它 require 的模組載入好 */
  const env = process.env, now = Date.now;
  try {
    process.env = new Proxy(env, { get: (t, k) => (typeof k === "string" && !(k in t) ? "2026-12-03" : t[k]), has: () => true });
    const M = load(...patch); Date.now = () => Date.parse("2026-12-05T16:30:00Z");   /* 臺灣 12/6 00:30 */
    const tz = env.TZ, at = (z) => { env.TZ = z; return M.validWaiver(W(), A) === false && M.expiryProblem(W()) !== "" && part(M, rep(), [W()], {}).ok === 0 };
    const ok = ["America/Los_Angeles", "Pacific/Kiritimati", "UTC"].every(at); if (tz === undefined) delete env.TZ; else env.TZ = tz;
    Date.now = () => Date.parse("2026-12-05T15:30:00Z");   /* 臺灣 12/5 23:30：還有效 */
    return ok && M.validWaiver(W(), A) === true;
  } finally { Date.now = now; process.env = env }
}
/* D. 放行訊息印出到期日 */
const chkMsg = (M) => /已豁免：模擬器跑不完整套（開發者，2026-12-01；到期 2026-12-05）/.test(part(M, rep(), [W()]).w);

const M0 = load();
test("A 豁免要寫 android：P0-3D/partial、rounds 沒寫或寫錯都不算數，並說原因；P0-IMG、P0-UPD 的不用寫", () => {
  assert.ok(chkWaiverAndroid(M0)); assert.deepEqual(M0.ANDROID_BOUND, M0.WAIVABLE.filter((c) => c.startsWith("P0-3D/")));
  assert.equal(M0.scopeProblem(CDN()), ""); assert.equal(M0.scopeProblem(CDN({ code: "P0-UPD/old-worker" })), "");
});
test("A 豁免的 android 要跟報告相同；別的版本的不放行也不列", () => { assert.ok(chkSameAndroid(M0)) });
test("A 報告沒寫 android：擋並說原因，豁免放行不了（兩個版本的豁免都有也一樣）；金絲雀也一樣", () => { assert.ok(chkReportAndroid(M0)) });
test("B partial 豁免要寫 scenarios：沒寫、不認得、重複都不算數，並說原因", () => { assert.ok(chkScenariosField(M0)) });
test("B 報告實際跑的情境要跟豁免寫的剛好一樣：少跑、多跑、換別的都擋並寫出兩邊", () => { assert.ok(chkScenariosMatch(M0)) });
test("B 實際跑了什麼照逐項結果算：沒有 results、輪數對不上、沒過、重複、每輪不同都擋", () => { assert.ok(chkRan(M0)) });
test("B 閘門寫死的情境跟 check-3d.js 的一樣（少一個或多一個都要知道）", () => { assert.deepEqual(M0.SCENARIOS_3D, require(path.join(AND, "check-3d.js")).SCENARIOS); assert.deepEqual(M0.SCENARIOS_3D, NINE) });
test("D 同 AAB、未過期、code 不同的豁免：擋，而且不列「有豁免」", () => { assert.ok(chkCode(M0)) });
test("D 今天的日期不吃環境變數、不吃時區；整支閘門都不讀 process.env", () => { assert.ok(chkEnv()); assert.ok(!SRC.includes("process.env")) });
test("D 放行訊息印出到期日；同時有過期和沒寫 android 兩個問題時都列", () => {
  assert.ok(chkMsg(M0)); assert.match(part(M0, rep(), [W({ android: undefined, expires: "2026-12-01" })]).stop, /有豁免但不算數：到期日 2026-12-01 已過（臺灣今天 2026-12-02）、沒寫 android/);
});

const bad = (chk, ...patch) => assert.equal(chk(load(...patch)), false, patch[0][0].slice(0, 50));
test("改壞驗證 A：不查豁免的 android、不比版本、報告沒寫就放行、沒寫不說，都要抓得到", () => {
  bad(chkWaiverAndroid, [' && scopeProblem(w) === "" }', " }"]);
  bad(chkWaiverAndroid, ["if (w.android === undefined || w.android === null || w.android === \"\") return \"沒寫 android", "if (false) return \"沒寫 android"]);
  bad(chkWaiverAndroid, ["if (!ANDROID_3D.includes(w.android)) return `android", "if (!ANDROID_3D.includes(String(w.android))) return `android"]);
  bad(chkWaiverAndroid, ["const ANDROID_BOUND = [\"P0-3D/partial\", \"P0-3D/rounds\"]", "const ANDROID_BOUND = [\"P0-3D/partial\"]"]);
  bad(chkWaiverAndroid, ["(sameAndroid(x) || noAndroid(x))", "sameAndroid(x)"]);
  bad(chkSameAndroid, ["(!!f.android && x.android === f.android)", "!!f.android"]);
  bad(chkReportAndroid, ["(!!f.android && x.android === f.android)", "(!f.android || x.android === f.android)"]);
  bad(chkReportAndroid, ['if (t === "P0-3D" && !av) add', 'if (false) add']);
  /* 退回工單寫的舊寫法（兩邊任一邊沒寫就放行），豁免也不查範圍 */
  const OLD = ["(!!f.android && x.android === f.android)", "(!f.android || !x.android || String(x.android) === f.android)"];
  bad(chkReportAndroid, OLD); bad(chkWaiverAndroid, OLD, [' && scopeProblem(w) === "" }', " }"]);
});
test("改壞驗證 B：沒寫 scenarios 也放行、不比情境、只要子集或超集就放行、不看逐項結果，都要抓得到", () => {
  bad(chkScenariosField, ["if (!Array.isArray(s) || !s.length) return \"沒寫", "if (s === undefined) return \"\"; if (!Array.isArray(s) || !s.length) return \"沒寫"]);
  bad(chkScenariosField, ["if (!s.every((x) => SCENARIOS_3D.includes(x))) return", "if (false) return"]);
  bad(chkScenariosField, ["new Set(s).size === s.length ? \"\"", "true ? \"\""]);
  bad(chkScenariosMatch, ["&& ranProblem(x, f.ran) === \"\")", ")"]);
  bad(chkScenariosMatch, ["want.join() === ran.list.join() ?", "ran.list.every((x) => want.includes(x)) ?"]);
  bad(chkScenariosMatch, ["want.join() === ran.list.join() ?", "want.every((x) => ran.list.includes(x)) ?"]);
  bad(chkScenariosMatch, ["|| ranProblem(x, f.ran);", "|| \"\";"]);
  bad(chkRan, ["if (!ran || !ran.list) return (ran && ran.why) || \"不知道報告實際跑了哪些情境\";", "if (!ran || !ran.list) return \"\";"]);
  bad(chkRan, ["if (!(r.pass === true || (r.pass === null && !!r.known))) return", "if (false) return"]);
  bad(chkRan, ["if (s.has(r.name)) return", "if (false) return"]);
  bad(chkRan, ["if (!by.has(i) || key(by.get(i)) !== first) return", "if (false) return"]);
  bad(chkRan, ["!SCENARIOS_3D.includes(r.name) || ", ""]);
  bad(chkRan, [" || !Number.isInteger(r.round) || r.round < 1 || r.round > n) return", ") return"]);
  bad(chkRan, ["if (!Number.isInteger(n) || n < 1 || n > 9) return", "if (false) return"]);
});
test("改壞驗證 D：不比 code、今天的日期讀環境變數或本機時區、放行不印到期日，都要抓得到", () => {
  bad(chkCode, ["const hit = (x) => x.code === f.code && sameAndroid(x)", "const hit = (x) => sameAndroid(x)"]);
  bad(chkCode, [".filter((x) => x.code === f.code && (sameAndroid(x)", ".filter((x) => (sameAndroid(x)"]);
  const TD = "const twToday = () => new Date(", LOCAL = "const twToday = () => { const d = new Date(Date.now()), p = (n) => String(n).padStart(2, \"0\"); return d.getFullYear() + \"-\" + p(d.getMonth() + 1) + \"-\" + p(d.getDate()) }; const unusedToday = () => new Date(";
  assert.equal(chkEnv([TD, "const twToday = () => process.env.XQ_P0_TODAY || new Date("]), false);
  assert.equal(chkEnv([TD, "const ENV_TODAY = process.env[\"TODAY\"]; const twToday = () => ENV_TODAY || new Date("]), false, "載入時就讀");
  assert.equal(chkEnv(["function expiryProblem(w, today = twToday()) {", "function expiryProblem(w, today = twToday()) { today = process.env.P0_DATE || today;"]), false);
  assert.equal(chkEnv(["validWaiver(w, aabSha, opts.today));\n  /* W269", "validWaiver(w, aabSha, opts.today || process.env.T));\n  /* W269"]), false, "閘門那一行");
  assert.equal(chkEnv([TD, LOCAL]), false, "本機時區");
  bad(chkMsg, ["；到期 ${w.expires}）", "）"]);
});
