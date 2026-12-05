// W344（k，#508 審查不擋的建議）12/05：p0-gate.js 的 gate() 補兩條沒有斷言到的行為（只加測試，不改閘門）：
//   ① 沒有 AAB-DIFF 報告、只有閘門重算（diffRe）時，舊版標籤照樣要查（第 2 項原本只測 diffRe 是 null）
//   ③ 有 AAB-DIFF 報告、卻沒有閘門重算時，「閘門沒有自己重算」那條要擋（test-w344i 第 32 行只斷言標籤問題不重複報）
//   ② 閘門重算的樣本數跟候選數（pool）核對要改閘門本身，屬計分規則，另外做。
// 用法：node --test source/xiangqi-lab/tools/test-w344k508-gate-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), path = require("path");
const G = require(path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "p0-gate.js"));
const A = "a".repeat(64), D = "d".repeat(64), TODAY = "2026-12-04";
const rep = { file: "aab-diff.json", json: { tool: "AAB-DIFF", strict: true, newSha256: A, oldSha256: D, oldCode: "26112301", newCode: "26112401", red: [], yellow: [], acked: [], allowed: [], exitCode: 0, pass: true, args: {} } };
const KINDS = ["home", "zeroJs", "jks", "yellow", "shrink", "debug", "media"];
const canary = () => { const c = { ok: true }; for (const k of KINDS) { const s = [0, 1, 2].map((i) => ({ f: k + "-" + i + ".x", ok: true, hit: "抓到 " + k + " " + i })); c[k] = { ok: true, f: s[0].f, hit: s[0].hit, samples: s, pool: 9 } } return c };
const TAG = { name: "android-26112301", object: "t", sha256: D, why: "" };
const RE = (o = {}) => Object.assign({ red: [], yellow: [], acked: [], allowed: 0, canaryOk: true, canary: canary(), newSha256: A, oldSha256: D, oldCode: 26112301, newCode: 26112401, changed: 40, oldTag: TAG }, o);
const tagP = (r) => r.problems.filter((p) => /綁不到公開倉庫標籤|跟標籤 .* 記的/.test(p));
const noRe = (r) => r.problems.filter((p) => /閘門沒有自己重算產物比對/.test(p));
const run = (reports, re) => G.gate(A, "20261204-1400", reports, [], { mainSha: () => "", diffRe: re, oldSha: re ? D : null, today: TODAY });

test("①沒有 AAB-DIFF 報告、只有閘門重算：標籤正確不擋；沒讀到標籤、雜湊不一樣照樣擋", () => {
  assert.deepEqual(tagP(run([], RE())), [], "標籤正確");
  assert.equal(tagP(run([], RE({ oldTag: undefined }))).length, 1, "沒讀到標籤也要擋（不靠有沒有報告）");
  assert.match(tagP(run([], RE({ oldTag: Object.assign({}, TAG, { sha256: "e".repeat(64) }) })))[0], /跟標籤 android-26112301 記的（eeeeeeeeeeee）不一樣/);
});

test("③有 AAB-DIFF 報告、沒有閘門重算：「閘門沒有自己重算」那條要擋，而且不能過", () => {
  const r = run([rep], null);
  assert.equal(noRe(r).length, 1, "要有「沒有自己重算」那一條");
  assert.match(noRe(r)[0], /--old-aab/);
  assert.equal(r.ok, false);
  assert.deepEqual(tagP(r), [], "沒重算時標籤問題不重複報");
  /* 對照：有重算、標籤正確時，這條不出現 */
  assert.deepEqual(noRe(run([rep], RE())), []);
});
