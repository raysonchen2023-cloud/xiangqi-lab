// W344（k）②（#508 審查不擋的建議）12/05：p0-gate.js 閘門重算的金絲雀，樣本數要跟候選數（pool）核對
//   aab-diff.js 每種抽頭、中、尾最多 CANARY_SAMPLES 個（候選不到就全抽）；閘門要求 pool 是正整數、樣本數＝min(上限, pool)、檔名不重複
//   ① 兩支工具的上限一樣  ② 對的不擋  ③ 少抽、重複、沒寫 pool、pool 0、比 pool 多，都擋
// 用法：node --test source/xiangqi-lab/tools/test-w344k2-gate-pool-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), path = require("path");
const SC = path.join(__dirname, "..", "..", "xiangqi-android", "scripts");
const G = require(path.join(SC, "p0-gate.js")), AD = require(path.join(SC, "aab-diff.js"));
const A = "a".repeat(64), D = "d".repeat(64), TODAY = "2026-12-04";
const rep = { file: "aab-diff.json", json: { tool: "AAB-DIFF", strict: true, newSha256: A, oldSha256: D, oldCode: "26112301", newCode: "26112401", red: [], yellow: [], acked: [], allowed: [], exitCode: 0, pass: true, args: {} } };
const KINDS = ["home", "zeroJs", "jks", "yellow", "shrink", "debug", "media"];
const kind = (k, n, pool, names) => { const s = (names || [...Array(n).keys()].map((i) => k + "-" + i + ".x")).map((f) => ({ f, ok: true, hit: "抓到 " + f })); const c = { ok: true, f: s[0] && s[0].f, hit: s[0] && s[0].hit, samples: s }; if (pool !== undefined) c.pool = pool; return c };
const canary = (patch = {}) => { const c = { ok: true }; for (const k of KINDS) c[k] = kind(k, 3, 9); return Object.assign(c, patch) };
const RE = (can) => ({ red: [], yellow: [], acked: [], allowed: 0, canaryOk: true, canary: can, newSha256: A, oldSha256: D, oldCode: 26112301, newCode: 26112401, changed: 40, oldTag: { name: "android-26112301", object: "t", sha256: D, why: "" } });
const headP = (can) => G.gate(A, "20261204-1400", [rep], [], { mainSha: () => "", diffRe: RE(can), oldSha: D, today: TODAY }).problems.filter((p) => /總結寫的檔名或抓到的原因跟第一個樣本不一樣/.test(p));
const poolP = (can) => G.gate(A, "20261204-1400", [rep], [], { mainSha: () => "", diffRe: RE(can), oldSha: D, today: TODAY }).problems.filter((p) => /樣本數（.*跟候選數/.test(p));

test("① 閘門的上限跟 aab-diff.js 抽樣上限一樣", () => {
  assert.equal(G.GATE_CANARY_SAMPLES, AD.CANARY_SAMPLES);
  assert.equal(G.GATE_CANARY_SAMPLES, 3);
});

test("② 樣本數對的不擋：候選 9 抽 3、候選 2 全抽 2、候選 1 抽 1", () => {
  assert.deepEqual(poolP(canary()), []);
  assert.deepEqual(poolP(canary({ home: kind("home", 2, 2) })), []);
  assert.deepEqual(poolP(canary({ jks: kind("jks", 1, 1) })), []);
});

test("③ 少抽、重複、沒寫 pool、pool 0、比 pool 多，都擋，而且說是哪一種", () => {
  const bad = [
    ["候選 9 只交 1 個樣本", { home: kind("home", 1, 9) }, "home"],
    ["候選 9 交 2 個樣本", { media: kind("media", 2, 9) }, "media"],
    ["沒寫 pool", { zeroJs: kind("zeroJs", 3) }, "zeroJs"],
    ["pool 是 0", { yellow: kind("yellow", 1, 0) }, "yellow"],
    ["pool 不是整數", { shrink: kind("shrink", 3, "9") }, "shrink"],
    ["候選 1 卻有 2 個樣本", { debug: kind("debug", 2, 1) }, "debug"],
    ["同一個檔抽三次", { jks: kind("jks", 3, 9, ["x.jks", "x.jks", "x.jks"]) }, "jks"],
  ];
  for (const [nm, patch, k] of bad) {
    const p = poolP(canary(patch));
    assert.equal(p.length, 1, nm + "：要擋一條");
    assert.match(p[0], new RegExp("金絲雀「" + k + "」樣本數"), nm);
  }
  /* #559 審查：總結的 f、hit 跟第一個樣本不一樣也擋（不算樣本數那條） */
  const h1 = kind("home", 3, 9); h1.f = "別的檔.webp";
  const h2 = kind("home", 3, 9); h2.hit = "改過的原因";
  for (const [nm, c] of [["f 不一樣", h1], ["hit 不一樣", h2]]) { assert.equal(headP(canary({ home: c })).length, 1, nm); assert.deepEqual(poolP(canary({ home: c })), [], nm + "：樣本數那條不該報") }
  assert.deepEqual(headP(canary()), [], "一樣的不擋");
  /* 擋了就不能過 */
  assert.equal(G.gate(A, "20261204-1400", [rep], [], { mainSha: () => "", diffRe: RE(canary({ home: kind("home", 1, 9) })), oldSha: D, today: TODAY }).ok, false);
});
