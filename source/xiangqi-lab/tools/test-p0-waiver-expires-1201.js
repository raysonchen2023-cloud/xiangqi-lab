// W269（12/1）P0 豁免的到期日 expires 要有效力：沒填、格式不對、已過期都不算數，到期當天（臺灣日期）仍有效；擋住時列出原因。
//   開發者 12/1 選單選「沒填視為無效」。日期用注入的 today，不看電腦時鐘；預設值另外驗是臺灣日期。
// 用法：node --test xiangqi-lab/tools/test-p0-waiver-expires-1201.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), Module = require("module");
const FILE = path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "p0-gate.js"), SRC = fs.readFileSync(FILE, "utf8").replace(/\r\n/g, "\n");
function load(patch) {
  if (!patch) return require(FILE);
  assert.equal(SRC.split(patch[0]).length, 2, "改壞點要剛好一處：" + patch[0].slice(0, 60));
  const m = new Module(FILE, module); m.filename = FILE; m.paths = module.paths; m._compile(SRC.replace(/^#![^\n]*/, "").replace(patch[0], () => patch[1]), FILE); return m.exports;
}
const A = "a".repeat(64), B = "b".repeat(64), T = "2026-12-05";
const W = (o = {}) => { const w = { code: "P0-IMG/cdn", aabSha256: A, reason: "CDN 維護中無法交叉核對", decidedBy: "開發者", decidedAt: "2026-12-01", expires: T, ...o }; if (o.expires === null) delete w.expires; return w };

function chkValid(M) {
  const v = (o, today) => M.validWaiver(W(o), A, today);
  return v({}, T) === true && v({}, "2026-12-04") === true && v({}, "2026-12-06") === false && v({ expires: "2026-12-15" }, T) === true && v({ expires: "2025-12-31" }, T) === false &&
    [null, "", undefined, 20261205, "2026/12/05", "2026-12-5", "2026-02-30", "2026-13-01", "2026-12-05 ", "9999", "永久", true].every((e) => v({ expires: e }, T) === false) &&
    v({ decidedAt: "2026-11-30", expires: "2026-11-31" }, "2026-11-30") === false &&   /* W289：不存在的日期落在 14 天上限內，也要擋 */
    M.validWaiver(W(), B, T) === false && v({ reason: "可" }, T) === false;
}
/* 閘門：一份只跑 1 輪的 P0-3D 報告會引出可豁免的 P0-3D/rounds；看豁免有沒有放行、擋住的那一條有沒有寫原因 */
const REP = [{ file: "3d.json", json: { tool: "P0-3D", android: "12", aabSha256: A, build: "20261201-1200", rounds: 1, roundsPassed: 1, pass: true } }];
const gate = (M, ws) => { const r = M.gate(A, "20261201-1200", REP, ws.map((o) => W({ code: "P0-3D/rounds", android: "12", ...o })), { today: T }); return { ok: r.waived.filter((p) => /連續 2 輪/.test(p)).length, stop: r.problems.filter((p) => /連續 2 輪/.test(p)), all: r.problems.join("\n"), keys: Object.keys(r).join() } };
function chkGate(M) {
  const a = gate(M, [{}]), b = gate(M, [{ expires: "2026-12-04" }]), c = gate(M, [{ expires: null }]), d = gate(M, []), e = gate(M, [{ expires: "2026-12-04" }, {}]);
  const other = gate(M, [{ expires: "2026-12-04", aabSha256: B }]), andr = gate(M, [{ expires: "2026-12-04", android: "16" }]);
  return a.ok === 1 && a.stop.length === 0 && b.ok === 0 && /有豁免但不算數：到期日 2026-12-04 已過/.test(b.stop[0] || "") && c.ok === 0 && /沒填到期日/.test(c.stop[0] || "") &&
    d.stop.length === 1 && !/有豁免/.test(d.all) && e.ok === 1 && !/有豁免/.test(other.all) && !/有豁免/.test(andr.all) && a.keys === "ok,problems,waived,notes";
}

test("到期日：當天有效、隔天無效；沒填、不是字串、格式不對、不存在的日期都不算數；其他條件照舊", () => { assert.ok(chkValid(load())) });

test("閘門：沒過期才放行；過期、沒填照擋並寫原因；別的 AAB、別的 Android 版本的不列；回傳欄位不變", () => { assert.ok(chkGate(load())) });

test("原因：沒填、格式不對、已過期各有不同說法，過期的寫出兩個日期；沒問題回空字串", () => {
  const M = load(), p = (o, t = T) => M.expiryProblem(W(o), t);
  assert.equal(p({}), ""); assert.match(p({ expires: null }), /沒填/); assert.match(p({ expires: "2026-02-30" }), /不是 YYYY-MM-DD/);
  assert.match(p({ expires: "2026-12-04" }), /2026-12-04 已過（臺灣今天 2026-12-05）/); assert.notEqual(p({}, "12/5"), "", "今天的日期不對時不能當作有效");
});

test("沒給今天時用臺灣日期：UTC 還是前一天、臺灣已經跨日的時刻要照臺灣算", () => {
  const now = Date.now; try {
    Date.now = () => Date.parse("2026-12-05T16:30:00Z");   /* 臺灣 12/6 00:30 */
    assert.notEqual(load().expiryProblem(W()), ""); assert.equal(load().validWaiver(W(), A), false);
    Date.now = () => Date.parse("2026-12-05T15:30:00Z");   /* 臺灣 12/5 23:30 */
    assert.equal(load().expiryProblem(W()), ""); assert.equal(load().validWaiver(W(), A), true);
  } finally { Date.now = now }
});

test("倉庫裡的豁免檔：每一筆都有真的到期日", () => {
  const f = [path.join(__dirname, "..", "..", "..", ".github", "p0-waivers.json"), path.join(__dirname, "..", "site", ".github", "p0-waivers.json")].find((x) => fs.existsSync(x)); assert.ok(f, "找不到 .github/p0-waivers.json");
  for (const it of JSON.parse(fs.readFileSync(f, "utf8")).items) assert.equal(load().expiryProblem(it, it.decidedAt), "", it.code);
});

test("改壞驗證：不看到期日、到期當天就擋、沒填放行、只看格式不看日期真假，都要抓得到", () => {
  assert.equal(chkValid(load(['filledWaiver(w, aabSha) && expiryProblem(w, today) === ""', "filledWaiver(w, aabSha)"])), false);
  assert.equal(chkValid(load(["w.expires < today ?", "w.expires <= today ?"])), false);
  assert.equal(chkValid(load(['return "沒填到期日 expires"', 'return ""'])), false);
  assert.equal(chkValid(load(["return !isNaN(t) && t.toISOString().slice(0, 10) === d", "return true"])), false);
  assert.equal(chkGate(load(["late ? `；有豁免但不算數", "false ? `；有豁免但不算數"])), false, "不列原因");
  assert.equal(chkGate(load(["const ok3 = (waivers || []).filter((w) => validWaiver(w, aabSha, opts.today));", "const ok3 = (waivers || []).filter((w) => filledWaiver(w, aabSha));"])), false, "閘門不看到期日");
});
