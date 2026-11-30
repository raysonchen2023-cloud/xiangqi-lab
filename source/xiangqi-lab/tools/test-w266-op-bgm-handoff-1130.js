// W266（開發者 11/30「音樂會在開頭導入局的時候，會有點斷續的不協調感」）：序章開場配樂淡出 → 一般配樂的交接
//   ① 淡出期間（OP.on 已經 false、聲音還在）一般配樂不能先起播（點畫面喚醒會叫 bgmSync）
//   ② 序章落地只切一次歌：淡完才指定〈星盤初醒〉bh_2.mp3，不再另外 2.3 秒 bgmForce
// 做法：從原始碼切出真的 opStop 與 bgmSync 開頭那一句，在假的計時器裡實際執行（不是只比對字串）
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const BH = fs.readFileSync(path.join(M, "07bh-blackhole.js"), "utf8"), B1 = fs.readFileSync(path.join(M, "01-board.js"), "utf8");

/* 切出 function opStop(...){...}：從宣告到下一個「頂層」註解或函式（opStop 是兩三行的單一函式） */
function cutOpStop() {
  const a = BH.indexOf("function opStop(");
  assert.ok(a > 0, "找不到 opStop");
  const b = BH.indexOf("\n/* 區段循環", a);
  assert.ok(b > a, "找不到 opStop 後面的註解（檔案結構變了，請更新這支測試）");
  return BH.slice(a, b);
}
/* 假環境：計時器排隊、手動推進；記錄 bgmForce／bgmSync／pause 的呼叫 */
function env(on) {
  const q = [], log = [];
  const ctx = {
    OP: { on, loop: null, cur: 0, ch: [{ a: { pause() { log.push("op-pause") } } }] },
    opRamp() { log.push("ramp") },
    setTimeout(f, ms) { q.push({ f, ms }); return q.length },
    bgmForce(f) { log.push("force:" + f) }, bgmSync() { log.push("sync") },
  };
  vm.createContext(ctx);
  vm.runInContext(cutOpStop(), ctx);
  const runAll = () => { q.sort((x, y) => x.ms - y.ms); while (q.length) q.shift().f() };
  return { ctx, q, log, runAll };
}

test("序章落地 opStop(2,\"bh_2.mp3\")：淡出期間不起播、淡完只切一次歌（bgmForce 一次、bgmSync 零次）", () => {
  const E = env(true);
  vm.runInContext('opStop(2,"bh_2.mp3")', E.ctx);
  assert.strictEqual(E.ctx.OP.on, false, "OP.on 照舊馬上變 false（opTick、go 靠它停）");
  assert.strictEqual(E.ctx.OP.fade, true, "淡出期間要記 OP.fade，bgmSync 才擋得住");
  assert.ok(!E.log.some(x => x.startsWith("force") || x === "sync"), "淡出還沒結束前不能切歌或起播");
  const last = Math.max(...E.q.map(x => x.ms));
  assert.ok(last >= 2000, "切歌要等淡完（2 秒）之後");
  E.runAll();
  assert.deepStrictEqual(E.log.filter(x => x.startsWith("force") || x === "sync"), ["force:bh_2.mp3"], "只切一次歌");
  assert.strictEqual(E.ctx.OP.fade, false, "淡完要清掉 OP.fade");
});

test("一般 opStop(2)：淡完叫一次 bgmSync；淡出中又開始播別首（OP.fid 變了）舊計時器不動作", () => {
  const E = env(true);
  vm.runInContext("opStop(2)", E.ctx);
  E.runAll();
  assert.deepStrictEqual(E.log.filter(x => x.startsWith("force") || x === "sync"), ["sync"]);
  const F = env(true);
  vm.runInContext("opStop(2)", F.ctx);
  F.ctx.OP.fid++; F.ctx.OP.on = true;   /* 等於 opPlay 又開始播 */
  F.runAll();
  assert.deepStrictEqual(F.log.filter(x => x.startsWith("force") || x === "sync"), [], "舊的淡出計時器不能切歌或叫 bgmSync");
});

test("開場配樂根本沒在播時 opStop(2,\"bh_2.mp3\")：直接指定黑洞曲（不漏）", () => {
  const E = env(false);
  vm.runInContext('opStop(2,"bh_2.mp3")', E.ctx);
  assert.deepStrictEqual(E.log, ["force:bh_2.mp3"]);
  assert.strictEqual(E.q.length, 0, "沒在播就不用排計時器");
});

test("bgmSync 開頭：OP.fade（淡出中）跟 OP.on 一樣先暫停一般配樂、不起播", () => {
  const a = B1.indexOf("async function bgmSync(next){");
  assert.ok(a >= 0, "找不到 bgmSync");
  const head = B1.slice(a + "async function bgmSync(next){".length, B1.indexOf("return}", a) + "return}".length);
  const run = (OP) => { const r = { paused: 0, went: false }; const ctx = { OP, BGM: { a: { pause() { r.paused++ } } } };
    vm.createContext(ctx); vm.runInContext("(function(){" + head + ";globalThis.__went=true})()", ctx); r.went = !!ctx.__went; return r };
  assert.deepStrictEqual(run({ on: false, fade: true }), { paused: 1, went: false }, "淡出中要擋");
  assert.deepStrictEqual(run({ on: true, fade: false }), { paused: 1, went: false }, "播的時候照舊擋");
  assert.deepStrictEqual(run({ on: false, fade: false }), { paused: 0, went: true }, "都沒有才往下起播");
});

test("序章落地 bhxLandNew 不再另外排 2.3 秒的 bgmForce", () => {
  const a = BH.indexOf("function bhxLandNew(");
  const body = BH.slice(a, BH.indexOf("\n", BH.indexOf("\n", a) + 1));
  assert.ok(body.includes('opStop(2,"bh_2.mp3")'), "落地要用 opStop 帶淡完要接的曲子");
  assert.ok(!/setTimeout\(\(\)=>bgmForce/.test(body), "不能再有另外的 setTimeout bgmForce（會切兩次歌）");
});
