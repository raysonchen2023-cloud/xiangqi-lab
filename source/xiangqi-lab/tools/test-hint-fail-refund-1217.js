// 12/17 PA022：提示棋按下去，引擎算不出來（丟錯）時照樣扣次數。
//   原本 07-legend.js jBattleHint 先 useHint() 扣掉今天的次數（或庫存的提示棋），再記 jPending.hint、打 /play/hintmark，
//   接著才問引擎；引擎丟錯只跳吐司「提示失敗」，扣掉的不還，那一盤也被記成用過提示（不算棋力、關卡最多兩星）。
//   修法：按下去先用 hintInfo() 看有沒有次數（沒有就照 useHint 原本的吐司），引擎算出著法以後才 useHint() 扣、才記 hintmark。
// 驗法：把 07-legend.js 的 localDay、hintInfo、useHint、jBattleHint 原文放進 vm 真的跑，store、api、toast 換成記錄用的替身；
//   引擎替身可以設成丟錯或回一步合法著法，看今天的次數（hintUse）、庫存（hintBonus）、jPending.hint、/play/hintmark 有沒有動。
//   改壞驗證：把修正換回 main 版寫法，引擎丟錯時要真的扣掉次數、記了 hintmark。
// 用法：node source/run-tests.js test-hint-fail-refund-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
function code(src) {
  const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a); return src.slice(i, j) };
  return cut("function localDay(){", "/* 意見回饋 594／595") + "\n" + cut("async function jBattleHint(st,show){", "\n/* 回到當年");
}
/* 開一盤、按一次提示。opt：L 等級、bonus 庫存、used 今天已用幾次、fail 引擎丟錯、inJ 雲河棋路那盤 */
async function press(src, opt) {
  const S = new Map(), toasts = [], calls = [];
  const day = (() => { const d = new Date(); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") })();
  const st = { id: "G1", human: "r", turn: "r", result: null, journey: "x", board: C.parseFen(C.START), moves: [] };
  const store = { get: (k, d) => S.has(k) ? JSON.parse(S.get(k)) : d, set: (k, v) => S.set(k, JSON.stringify(v)) };
  if (opt.bonus) store.set("hintBonus", opt.bonus);
  if (opt.used) store.set("hintUse", { d: day, n: opt.used });
  if (opt.inJ) store.set("jPending", { id: "c1", game: "G1" });
  const ctx = { store, xpInfo: () => ({ L: opt.L }), toast: (t) => toasts.push(t), hintMk: () => "藍框", itemBlock: () => "", window: { XQCore: C }, Date, Math, String, Error,
    api: async (u, b) => { calls.push(u); if (u === "/an/engine") { if (opt.fail) throw new Error("電腦棋手沒有回應"); return { lines: [{ pvm: ["h2e2"] }] } } return {} } };
  vm.createContext(ctx); vm.runInContext(code(src) + ";this.jBattleHint=jBattleHint", ctx);
  let shown = null; await ctx.jBattleHint(st, (h) => { shown = h });
  return { use: store.get("hintUse", null), bonus: store.get("hintBonus", 0), pend: store.get("jPending", null), calls, toasts, shown, day };
}

test("引擎丟錯、用今天的次數：今天的次數不扣、不記 hintmark、那關不記用過提示", async () => {
  const r = await press(LEG, { L: 25, fail: true, inJ: true });
  assert.equal(r.use, null, "今天的次數不能動（實際 " + JSON.stringify(r.use) + "）");
  assert.ok(!r.calls.includes("/play/hintmark"), "不能打 /play/hintmark");
  assert.ok(!r.pend.hint, "jPending 不能記 hint");
  assert.equal(r.shown, null, "畫面不標提示");
  assert.ok(r.toasts.some((t) => t.startsWith("提示失敗")), "照舊跳「提示失敗」");
});

test("引擎丟錯、今天用完了改用庫存：庫存不扣", async () => {
  const r = await press(LEG, { L: 25, used: 3, bonus: 2, fail: true });
  assert.equal(r.bonus, 2, "庫存的提示棋要還是 2 顆（實際 " + r.bonus + "）");
  assert.equal(r.use.n, 3, "今天用過的次數不變");
  assert.ok(!r.calls.includes("/play/hintmark"));
});

test("引擎算出來：今天的次數扣 1、記 hintmark、標出提示", async () => {
  const r = await press(LEG, { L: 25, inJ: true });
  assert.deepEqual({ ...r.use }, { d: r.day, n: 1 });
  assert.deepEqual([...r.calls], ["/an/engine", "/play/hintmark"], "先問引擎，算出來才記用過提示");
  assert.equal(r.pend.hint, true);
  assert.deepEqual(JSON.parse(JSON.stringify(r.shown)), { f: C.parseSq("h2"), t: C.parseSq("e2"), n: 0 }, "Lv 20 起連落點一起標");
});

test("引擎算出來、今天用完了：扣庫存 1 顆", async () => {
  const r = await press(LEG, { L: 25, used: 3, bonus: 2 });
  assert.equal(r.bonus, 1);
  assert.ok(r.shown);
});

test("沒有次數也沒有庫存：照原本跳「用完了」、不問引擎", async () => {
  const r = await press(LEG, { L: 25, used: 3 });
  assert.deepEqual(r.calls, [], "不能問引擎");
  assert.ok(r.toasts.some((t) => t.includes("今天的提示棋用完了")));
  const r2 = await press(LEG, { L: 3 });
  assert.deepEqual(r2.calls, []);
  assert.ok(r2.toasts.some((t) => t.includes("Lv 5 起才有提示棋")));
});

test("改壞驗證：換回 main 版（先扣再問引擎），引擎丟錯時次數、庫存被扣、記了 hintmark", async () => {
  const pre = `{const H0=typeof hintInfo==="function"?hintInfo():null;if(H0&&!(H0.left>0||H0.bonus>0))return useHint()}`;
  const post = `\n    if(st.result||st.turn!==st.human)return;const H=useHint();if(!H)return;if(inJ){P.hint=true;store.set("jPending",P)}api("/play/hintmark",{}).catch(()=>{});`;
  assert.equal(LEG.split(pre).length, 2, "改壞點 1 要剛好出現一次");
  assert.equal(LEG.split(post).length, 2, "改壞點 2 要剛好出現一次");
  const bad = LEG.replace(pre, () => `const H=useHint();if(!H)return;if(inJ){P.hint=true;store.set("jPending",P)}api("/play/hintmark",{}).catch(()=>{});`).replace(post, () => "");
  assert.notEqual(bad, LEG);
  console.log("改壞：jBattleHint 改回先 useHint()、記 hintmark，再問引擎（拿掉引擎算出來後才扣的那段）");
  const r = await press(bad, { L: 25, fail: true, inJ: true });
  console.log("  改壞後引擎丟錯：今天用過", JSON.stringify(r.use), "、呼叫", JSON.stringify(r.calls), "、jPending.hint", r.pend.hint);
  assert.deepEqual({ ...r.use }, { d: r.day, n: 1 }, "改壞後今天的次數被扣掉");
  assert.ok(r.calls.includes("/play/hintmark"));
  assert.equal(r.pend.hint, true);
  const r2 = await press(bad, { L: 25, used: 3, bonus: 2, fail: true });
  console.log("  改壞後引擎丟錯：庫存剩", r2.bonus);
  assert.equal(r2.bonus, 1, "改壞後庫存被扣掉");
});
