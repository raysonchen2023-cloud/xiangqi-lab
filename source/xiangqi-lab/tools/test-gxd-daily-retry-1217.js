// 12/17 PA006：今日異象有兩天開不出題。varengine.js dailySetup 在 2028-11-28、2033-07-31 丟「擺不出合法的騎兵陣（預算 48）」
//   （紅方炮陣對黑方騎兵陣，黑方 genSetup 60 次都擺成開局就被將軍），07gxd-daily.js 接住例外後 D=null，當天的題開不出來。
//   修法：dailySetup 改呼叫 dailyGen：第一次照原本的種子擺（擺得出來的日子結果不變），擺不出來才照固定順序換種子、再換風格。
// 驗法：src/varengine.js 原文丟進 vm 真的跑（不是比對字串）：
//   ① 那兩天擺得出來，同一天算兩次一模一樣；用 site/core.js 檢查：兩方都沒被將軍、兩將不照面、紅方有合法著法；validateSetup 也說合法。
//   ② 從 2026-12-17 起 3000 天，跟 main 版寫法（dailySetup 直接呼叫 genSetup）逐天比對：只有原本丟例外的那兩天不同。
//   ③ 改壞驗證：把 dailyGen 換回 genSetup（＝main 版），那兩天要真的丟例外。
// 用法：node source/run-tests.js test-gxd-daily-retry-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-lab", "src", "varengine.js"), "utf8").replace(/\r\n/g, "\n");
const load = (src) => { const m = { exports: {} }; vm.runInNewContext(src, { module: m }); return m.exports };
const BAD_DAYS = ["2028-11-28", "2033-07-31"];
const A = 'var red = dailyGen(rs, { side: "r", seed: (seed ^ 0x5bd1e995) >>> 0 });', B = 'var black = dailyGen(bs, { side: "b", seed: (seed ^ 0x1b873593) >>> 0, against: red });';
function mainVersion() {
  assert.equal(SRC.split(A).length, 2, "改壞點（紅方）要剛好出現一次"); assert.equal(SRC.split(B).length, 2, "改壞點（黑方）要剛好出現一次");
  return SRC.replace(A, () => 'var red = genSetup(rs, { side: "r", seed: seed ^ 0x5bd1e995 });').replace(B, () => 'var black = genSetup(bs, { side: "b", seed: seed ^ 0x1b873593, against: red });');
}
const days = (n) => { const d0 = Date.UTC(2026, 11, 17), out = []; for (let i = 0; i < n; i++) out.push(new Date(d0 + i * 864e5).toISOString().slice(0, 10)); return out };
const run = (V, ds) => { try { return JSON.stringify(V.dailySetup(ds)) } catch (e) { return "ERR " + e.message } };

test("那兩天擺得出合法陣容、同一天每次一樣（core.js 檢查）", () => {
  const V = load(SRC);
  for (const ds of BAD_DAYS) {
    const a = V.dailySetup(ds), b = load(SRC).dailySetup(ds);
    assert.equal(JSON.stringify(a), JSON.stringify(b), ds + " 兩次算出來要一樣");
    const [fb, side] = a.fen.split(" "), bd = C.parseFen(fb);
    assert.equal(side, "w");
    assert.equal(C.inCheck(bd, "r"), false, ds + " 紅方開局不能被將軍");
    assert.equal(C.inCheck(bd, "b"), false, ds + " 黑方開局不能被將軍");
    const kr = C.kingSq(bd, "r"), kb = C.kingSq(bd, "b");
    if (kr % 9 === kb % 9) { let block = false; for (let s = kb + 9; s < kr; s += 9) if (bd[s]) block = true; assert.ok(block, ds + " 兩將不能照面") }
    assert.ok(C.legal(bd, "r").length > 0, ds + " 紅方要有合法著法");
    const v = V.validateSetup(a.black, { against: a.red });
    assert.ok(v.ok, ds + " validateSetup：" + (v.errors || []).join("、"));
    console.log(ds, a.title, a.fen);
  }
});

test("前 3000 天跟 main 版逐天比：只有原本丟例外的兩天不同", () => {
  const N = load(SRC), O = load(mainVersion()), diff = [];
  for (const ds of days(3000)) { const a = run(O, ds), b = run(N, ds); if (a !== b) diff.push(ds); if (!BAD_DAYS.includes(ds)) assert.ok(!b.startsWith("ERR"), ds + " 不能丟例外：" + b) }
  assert.deepEqual(diff, BAD_DAYS);
});

test("改壞驗證：dailyGen 換回 genSetup（main 版），那兩天真的丟例外", () => {
  const bad = mainVersion();
  assert.notEqual(bad, SRC);
  console.log("改壞：dailySetup 紅黑兩方改回直接呼叫 genSetup（拿掉換種子、換風格重試）");
  const O = load(bad);
  for (const ds of BAD_DAYS) { const r = run(O, ds); console.log("  改壞後", ds, r); assert.match(r, /^ERR 擺不出合法的/) }
});
