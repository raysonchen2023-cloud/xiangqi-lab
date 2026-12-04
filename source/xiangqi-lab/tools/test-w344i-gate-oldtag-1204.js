// W344（i）（12/04，#500 W91c 審查的不擋建議①②）：
//   ① --old-aab 綁 android-<舊版 versionCode> 標籤的檢查原本只在 p0-gate.js 主程式、gate() 之後才加；搬進 gate()，別處直接呼叫 gate() 也會查，而且不能豁免。
//   ② 閘門重算的金絲雀每種抽頭、中、尾最多三個樣本，原本只看第一個樣本的 hit；改成每個樣本都要有檔名、ok、抓到的原因。
// 用法：node --test source/xiangqi-lab/tools/test-w344i-gate-oldtag-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), path = require("path");
const G = require(path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "p0-gate.js"));
const A = "a".repeat(64), D = "d".repeat(64);
const rep = { file: "aab-diff.json", json: { tool: "AAB-DIFF", strict: true, newSha256: A, oldSha256: D, oldCode: "26112301", newCode: "26112401", red: [], yellow: [], acked: [], allowed: [], exitCode: 0, pass: true, args: {} } };
const KINDS = ["home", "zeroJs", "jks", "yellow", "shrink", "debug", "media"];
const sample = (k, i) => ({ f: k + "-" + i + ".x", ok: true, hit: "抓到 " + k + " " + i });
const canary = (patch = {}) => { const c = { ok: true }; for (const k of KINDS) { const s = [0, 1, 2].map((i) => sample(k, i)); c[k] = { ok: true, f: s[0].f, hit: s[0].hit, samples: s, pool: 9 } } return Object.assign(c, patch) };
const TAG = { name: "android-26112301", object: "t", sha256: D, why: "" };
const RE = (o = {}) => Object.assign({ red: [], yellow: [], acked: [], allowed: 0, canaryOk: true, canary: canary(), newSha256: A, oldSha256: D, oldCode: 26112301, newCode: 26112401, changed: 40, oldTag: TAG }, o);
/* 只看這次改的兩種問題（假報告沒帶 toolPins，其他報告也沒給；那些不是這支要測的） */
const mine = (r) => r.problems.filter((p) => /綁不到公開倉庫標籤|跟標籤 .* 記的|不是每個壞樣本都抓到/.test(p));
const TODAY = "2026-12-04";   /* 固定臺灣今天，豁免到期判斷才不會跟著跑測試的時間變（臺灣 00～08 點 UTC 還是前一天） */
const run = (re, waivers = []) => G.gate(A, "20261204-1400", [rep], waivers, { mainSha: () => "", diffRe: re, oldSha: D, today: TODAY });

test("①直接呼叫 gate()：標籤綁到、雜湊一樣不擋；沒有標籤、沒記雜湊、記的跟 --old-aab 不一樣都擋", () => {
  assert.deepEqual(mine(run(RE())), [], "正常");
  assert.equal(mine(run(RE({ oldTag: undefined }))).length, 1, "沒有讀標籤（diffRe 沒有 oldTag）");
  assert.match(mine(run(RE({ oldTag: undefined })))[0], /沒有讀標籤/);
  assert.match(mine(run(RE({ oldTag: { name: "android-26112301", object: "t", sha256: null, why: "標籤說明裡沒有記安裝包 SHA-256" } })))[0], /綁不到公開倉庫標籤 android-26112301.*沒有記安裝包 SHA-256/);
  assert.match(mine(run(RE({ oldTag: Object.assign({}, TAG, { sha256: "e".repeat(64) }) })))[0], /跟標籤 android-26112301 記的（eeeeeeeeeeee）不一樣/);
  assert.match(mine(run(RE({ oldSha256: undefined })))[0], /跟標籤 android-26112301 記的/, "--old-aab 雜湊沒算出來也擋");
});

test("①沒有閘門重算（沒給 --old-aab）時不查標籤：那時閘門另有「沒有自己重算」那條擋，不重複報", () => {
  assert.deepEqual(mine(G.gate(A, "20261204-1400", [rep], [], { mainSha: () => "", diffRe: null, oldSha: null })), []);
});

test("①標籤的問題不能豁免：豁免檔就算寫了 AAB-DIFF 或其他代碼也蓋不掉（code 是 null）", () => {
  const ws = G.WAIVABLE.map((code) => ({ code, aabSha256: A, reason: "自我測試：每種可豁免代碼都寫一筆", decidedBy: "開發者", decidedAt: TODAY, expires: TODAY, android: "16", scenarios: G.SCENARIOS_3D }));
  for (const w of ws) assert.equal(G.validWaiver(w, A, TODAY), true, w.code + " 這筆豁免本身要合格，不然「蓋不掉」等於沒驗到");   /* #508 審查：reason 只有 2 個字時 4 筆都不合格 */
  const r = run(RE({ oldTag: undefined }), ws);
  assert.equal(r.ok, false); assert.equal(mine(r).length, 1, "還在 problems 裡");
  assert.ok(!r.waived.some((x) => /綁不到公開倉庫標籤/.test(x)), "沒有被豁免");
});

test("②每個樣本都要抓到、有原因：第二、第三個樣本沒抓到或沒有原因都擋；第一個好、總結 ok 也騙不過", () => {
  for (const k of KINDS) {
    for (const i of [1, 2]) {
      for (const bad of [{ ok: false }, { hit: null }, { hit: "" }, { f: "" }, { f: null }]) {
        const c = canary(); c[k] = Object.assign({}, c[k], { samples: c[k].samples.map((s, j) => (j === i ? Object.assign({}, s, bad) : s)) });
        const m = mine(run(RE({ canary: c })));
        assert.equal(m.length, 1, `${k} 第 ${i + 1} 個樣本 ${JSON.stringify(bad)}`); assert.match(m[0], new RegExp("金絲雀「" + k + "」不是每個壞樣本都抓到"));
      }
    }
  }
});

test("②沒有 samples、samples 是空的、樣本是 null 也擋（閘門重算一定會帶 samples）", () => {
  for (const s of [undefined, [], [null], "x"]) {
    const c = canary(); c.home = Object.assign({}, c.home, { samples: s });
    assert.equal(mine(run(RE({ canary: c }))).length, 1, "samples＝" + JSON.stringify(s));
  }
});

test("②第一個樣本本身沒抓到時照舊報「沒抓到」那一條，不重複報", () => {
  const c = canary(); c.yellow = Object.assign({}, c.yellow, { ok: false, hit: null });
  const p = run(RE({ canary: c })).problems.filter((x) => /金絲雀「yellow」/.test(x));
  assert.equal(p.length, 1); assert.match(p[0], /金絲雀「yellow」沒抓到/);
});
