// 12/16 W488（PA038）每日同題／今日茶單：走錯或按了「看答案」後，去開另一題再回來，這一題的走錯次數和「看過答案」整份被洗掉
//   （一種玩法只有一格解題進度 cjRun／cjRunDQ，存檔題號不同就整份換新），照答案走完記成全綠、完美。
//   修法（m/07c-canju.js）：cjPkSwap 換題時把手上那一題的進度收進同一格的 pk（只留今天、最多 6 題），回來時拿回來；
//   CanjuPlay 開題那一行改走 cjPkSwap；finish 解完只清掉這一題，收著的別題照留。
// 驗法：vm 執行 07c-canju.js 真的 cjDay、cjPkSwap，加上 CanjuPlay 開題（R=store.get(RK…）與 finish 寫存檔那兩句原文，照盤查的重現步驟走。
// 用法：node source/run-tests.js test-cj-park-run-1216b.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07c-canju.js"), "utf8").replace(/\r\n/g, "\n");
const J = (x) => (x == null ? x : JSON.parse(JSON.stringify(x)));
const cut = (src, a, b) => { const i = src.indexOf(a); assert.ok(i >= 0, "找不到：" + a); const j = src.indexOf(b, i + a.length); assert.ok(j > i, "找不到結尾：" + b); return src.slice(i, j + b.length) };
/* 原文片段：cjPad／cjDay、cjPkSwap（修正前沒有，就是 undefined）、開題那一句、finish 寫存檔那一句 */
const pieces = (src) => {
  const day = cut(src, "const cjPad=", "\n") + cut(src, "function cjDay(t)", "\n");
  const sw = src.includes("function cjPkSwap(") ? cut(src, "function cjPkSwap(", "return{r,pk:Object.keys(runs).length?{day:d,runs}:null}}") : "";
  const o = src.indexOf("R=store.get(RK,null);if(!R||R.id!==id)"); assert.ok(o >= 0, "找不到開題那一句");
  const open = src.slice(o, src.indexOf("if(C.ruleConfigOf)R.rc=", o)).replace(/\s*\/\*[^]*?\*\/\s*$/, "");   /* 到下一句（棋規設定）之前，去掉行尾註解 */
  const fin = cut(src, "cjSave(S);store.set(RK,", ");");
  return { day, sw, open, fin };
};
function sandbox(src, now) {
  const P = pieces(src), mem = {};
  const c = { Date: class extends Date { constructor(...a) { super(...(a.length ? a : [now])) } static now() { return now } }, JSON, Object, Math, String,
    store: { get: (k, d) => (k in mem ? J(mem[k]) : d), set: (k, v) => { mem[k] = J(v) } }, cjSave() {}, DQ: { RK: "cjRunDQ" } };
  vm.createContext(c);
  vm.runInContext(P.day + "\n" + P.sw + `\nthis.openQ=(RK,id)=>{let R;${P.open};store.set(RK,R);return R};this.finishQ=(RK,R)=>{const S=null;${P.fin}};`, c);
  c.mem = mem; c.now = now; return c;
}
const NOW = Date.parse("2026-12-16T10:00:00+08:00");
const bad = (R, mist, ans) => { R.path = ["a0a1"]; R.mist = mist; R.ans = !!ans; return R };

test("每日同題：今天這題走錯一步、按了看答案，去補玩昨天那題再回來，走錯次數和看過答案都還在", () => {
  const c = sandbox(SRC, NOW), RK = "cjRunDQ";
  let R = c.openQ(RK, "mr063"); bad(R, 1, true); c.store.set(RK, R);
  R = c.openQ(RK, "mr053");
  assert.equal(R.id, "mr053"); assert.equal(R.mist, 0, "昨天那題是新的進度");
  R = c.openQ(RK, "mr063");
  assert.equal(R.id, "mr063"); assert.equal(R.mist, 1, "走錯次數還在"); assert.equal(R.ans, true, "看過答案還在"); assert.deepEqual([...R.path], ["a0a1"], "走到哪一步也還在");
});

test("今日茶單：一口走錯 2 次，去開一盞（只是打開）再回來，還是 2 次；一盞解完以後再回一口也還在", () => {
  const c = sandbox(SRC, NOW), RK = "cjRun";
  let R = c.openQ(RK, "sq245"); bad(R, 2); R.hl = 1; c.store.set(RK, R);
  R = c.openQ(RK, "sq209c5"); assert.equal(R.mist, 0);
  R = c.openQ(RK, "sq245"); assert.equal(R.mist, 2); assert.equal(R.hl, 1, "花提示棋亮的框也還在");
  R = c.openQ(RK, "sq209c5"); R.path = ["b0b1"]; c.store.set(RK, R);
  c.finishQ(RK, R);   /* 一盞解完 */
  R = c.openQ(RK, "sq245"); assert.equal(R.mist, 2, "別題解完不會把一口的進度清掉");
  R = c.openQ(RK, "sq209c5"); assert.equal(R.mist, 0); assert.deepEqual([...R.path], [], "解完的那一題不留進度（再開是新的）");
});

test("隔天（過了 4 點換日）收著的進度不帶過去；星槎等其他玩法照舊一題一格", () => {
  const c = sandbox(SRC, NOW), RK = "cjRun";
  let R = c.openQ(RK, "sq245"); bad(R, 2); c.store.set(RK, R);
  c.openQ(RK, "sq209c5");
  const c2 = sandbox(SRC, NOW + 864e5); Object.assign(c2.mem, J(c.mem));
  R = c2.openQ(RK, "sq245"); assert.equal(R.mist, 0, "隔天是新的一天");
  const s = sandbox(SRC, NOW);
  R = s.openQ("cjRunS", "x1"); bad(R, 1); s.store.set("cjRunS", R);
  s.openQ("cjRunS", "x2"); R = s.openQ("cjRunS", "x1"); assert.equal(R.mist, 0, "星槎照舊");
  assert.equal(R.pk, undefined);
});

test("收著的最多 6 題，不會越存越大", () => {
  const c = sandbox(SRC, NOW), RK = "cjRun";
  for (let i = 0; i < 10; i++) { const R = c.openQ(RK, "q" + i); bad(R, 1); c.store.set(RK, R) }
  const R = c.openQ(RK, "z");
  assert.ok(Object.keys(R.pk.runs).length <= 6, "收了 " + Object.keys(R.pk.runs).length + " 題");
  assert.equal(c.openQ(RK, "q9").mist, 1, "最近的那題還在");
});
