// 12/16 三張 P2 一起測（W497、W501、W502），三件都是「說明寫的規則跟實際判定對不上」：
//   W497（PA079）石桌往事第二集第 35 回「第一百盤」：說明寫最後一將必須用兵、用車馬不算，實際用車將死照樣過關。
//     根因：07-legend.js journeyGameEnd 只在 lvRuleMiss 記一次失誤（那是 starOnly 版本的寫法），ok 照樣是 true。
//     修法：非 starOnly 的 finishWith，贏了但最後一將不是指定的子＝這一步沒過，提示關卡寫的 msg。
//   W501（PA097）星槎魏晉站小關「守相仕」：黑車硬換一顆有根的相或仕，玩家沒有漏著也被判「有子被吃掉了」。
//     根因：自由段只數自己保護的子少了沒有，不看對方賠了什麼。
//     修法：lost()＝保護的子少掉的分值，大於對方這一段丟掉的分值才算丟子（車換相：對方丟 9、你丟 2，不算）。
//   W502（PA101）雲河怪事「攔路棋客」：玩家執哪一方是擲硬幣，有一半的局一開始就輪對手走，對手第一手兌掉你一輛車。
//     修法：07h-qqev.js qqBlock 讓玩家接「這局輪到走」的那一方。
// 驗法：vm 跑 07-legend.js、07h-qqev.js 的原文（替身只換外部依賴），每一件都附改壞驗證。
// 用法：node source/run-tests.js test-legend-qq-fair-1216d.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
const QQ = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07h-qqev.js"), "utf8").replace(/\r\n/g, "\n");
const lines = (src) => src.split("\n");
const at = (L, p) => { const i = L.findIndex((x) => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
const once = (src, a) => assert.equal(src.split(a).length, 2, "改壞點要剛好出現一次：" + a.slice(0, 60));

/* ---------- W497 ---------- */
function endCode(src) { const L = lines(src), a = at(L, "function lvLastPiece("), b = at(L, "function Journey("); return L.slice(a, b).join("\n") }
const FEN = "4k4/9/4P4/9/9/9/9/9/9/R3K4";   /* 兵在 22（第 2 列第 4 行），車在 81（第 9 列第 0 行） */
function runEnd(src, rule, lastBy) {
  const store = {}, R = { id: "lv", k: 0, miss: 0 }, toasts = [];
  store.jPending = { id: "lv", game: "g1", lvp: { goal: "win", limit: 30, step: 1, rule } };
  const ctx = { console, window: { XQCore: C0 }, XQCore: C0, store: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v } },
    jRunGet: () => R, jRunSet: () => {}, addXP() {}, stillHere: (ms, f) => f(), toast: (t) => toasts.push(t) };
  vm.createContext(ctx); vm.runInContext(endCode(src) + ";this.journeyGameEnd=journeyGameEnd", ctx);
  const mv = lastBy === "P" ? { f: 22, t: 13, by: "r" } : { f: 81, t: 72, by: "r" };
  ctx.journeyGameEnd({ id: "g1", human: "r", start: FEN, moves: [mv], result: { w: "r" } });
  return { R, toasts };
}
const FW = { finishWith: { piece: "P", rewind: 3, msg: "必須用兵將死。" } };
test("W497：第一百盤用車將死不算過、提示必須用兵；用兵將死照樣過", () => {
  const bad = runEnd(LEG, FW, "R");
  assert.equal(bad.R.k, 0, "用車將死不能前進到下一步");
  assert.equal(bad.R.lose, 1);
  assert.ok(bad.toasts.some((t) => t.includes("必須用兵將死") && t.includes("沒過")), bad.toasts.join("；"));
  const good = runEnd(LEG, FW, "P");
  assert.equal(good.R.k, 1, "用兵將死要過");
});
test("W497：starOnly 的 finishWith（只影響三星）照舊不擋過關", () => {
  const r = runEnd(LEG, { finishWith: { piece: "P", starOnly: true } }, "R");
  assert.equal(r.R.k, 1);
  assert.equal(r.R.miss, 1, "照舊記一次失誤");
});
test("W497 改壞驗證：拿掉 &&!fwBad，用車將死又過關", () => {
  const a = "won)&&!fwBad,over="; once(LEG, a);
  const r = runEnd(LEG.replace(a, "won),over="), FW, "R");
  assert.equal(r.R.k, 1, "改壞後應該過關（證明測試抓得到）");
});

/* ---------- W501 ---------- */
function lostCode(src) { const L = lines(src), i = at(L, "        const KPV="); return L[i] + "\n" + L[i + 1] }
function lostOf(src, fenNow) {
  const save0 = { b: C0.parseFen(FEN501) }, pos = { b: C0.parseFen(fenNow) }, keep = ["B", "A"];
  const ctx = { me: "r", keep, pos, save0, cnt: (p) => pos.b.filter((x) => x === p).length };
  ctx.kept0 = keep.map((p) => save0.b.filter((x) => x === p).length);
  vm.createContext(ctx); vm.runInContext(lostCode(src) + ";this.lost=lost", ctx); return ctx.lost();
}
const FEN501 = "4k4/9/9/9/2r6/2B6/9/4B4/4A4/4KA3";   /* xl-weijin-hold 的開局 */
test("W501：黑車換掉一顆有根的相（車也被吃回）不算丟子；相白白被吃、仕被吃才算", () => {
  assert.equal(lostOf(LEG, "4k4/9/9/9/9/2B6/9/9/4A4/4KA3"), false, "車換相：對方丟車 9 分、你丟相 2 分");
  assert.equal(lostOf(LEG, "4k4/9/9/9/2r6/9/9/4B4/4A4/4KA3"), true, "相白丟");
  assert.equal(lostOf(LEG, "4k4/9/9/9/2r6/2B6/9/4B4/9/4KA3"), true, "仕白丟");
  assert.equal(lostOf(LEG, FEN501), false, "什麼都沒丟");
});
test("W501：自由段三處丟子判定都看 traded()（提早結束那處、走滿步數兩處）", () => {
  assert.equal(LEG.split("if(typeof traded===\"function\"&&traded())kept0=keep.map(cnt);").length, 2, "提早結束的判定要看 traded()");
  assert.ok(LEG.split("lost()").length - 1 >= 2, "走滿步數的兩處判定要呼叫 lost()");
});
test("W501 改壞驗證：lost() 改回只數自己的子，車換相又被判丟子", () => {
  const a = "return kv>0&&oppV(save0.b)-oppV(pos.b)>=kv"; once(LEG, a);
  assert.equal(lostOf(LEG.replace(a, "return false"), "4k4/9/9/9/9/2B6/9/9/4A4/4KA3"), true);
});

/* ---------- W502 ---------- */
function qqCode(src) { const L = lines(src), a = at(L, "async function qqBlock("), b = at(L, "function qqBlockRun("); return L.slice(a, b).join("\n") }
async function blockMe(src, turn, rnd) {
  let card = null;
  const ctx = { console, Promise, Math: Object.create(Math, { random: { value: () => rnd } }), QQ_STEPS: [6, 8, 10, 12, 15], QQ_AI: [3, 4, 5, 6, 7], QQ_MULT: [1, 1.2, 1.5, 2, 2.5],
    QQ_POOL: [{ fen: "2baka3/8r/1N2b1n2/p3p3p/2p6/9/P1P5P/R1N2A3/3n5/1C2K1B2", turn }], qqRnd: (a) => a[0], qqPool: async () => null,
    eraLocked: () => false, qqBlockWho: () => ({ nm: "棋客", say: "", badge: "", img: "" }), qqBlockRule: () => ({ di: 0, lose: "none" }),
    qqItemsN: () => 0, qqLog: () => ({ npc: {} }), qqLogSet() {}, eraLabel: (e) => e, qqStashBtn: () => [], toast() {}, qqClose() {},
    qqCard: (C, o) => { card = o } };
  vm.createContext(ctx); vm.runInContext(qqCode(src) + ";this.qqBlock=qqBlock", ctx);
  const C = { ev: { era: "song", id: "e1" }, to: "song", live: true };
  await ctx.qqBlock(C); return { me: C.res.me, card };
}
test("W502：攔路棋客玩家接的一定是輪到走的那一方，說明的「你執紅／黑」跟著對", async () => {
  for (const turn of ["r", "b"]) for (const rnd of [0, 0.3, 0.7, 0.99]) {
    const r = await blockMe(QQ, turn, rnd);
    assert.equal(r.me, turn, `局面輪 ${turn} 走、亂數 ${rnd}：玩家要執 ${turn}`);
    assert.ok(r.card.stakes[0][1].includes(turn === "r" ? "你執紅" : "你執黑"));
  }
});
test("W502 改壞驗證：改回擲硬幣決定執方，會一開局就輪對手走", async () => {
  const a = "const pos=qqRnd(pool),me=pos.turn===\"b\"?\"b\":\"r\",xp="; once(QQ, a);
  const bad = QQ.replace(a, "const pos=qqRnd(pool),xp=").replace(",n=QQ_STEPS[di],", ",me=Math.random()<.5?\"r\":\"b\",n=QQ_STEPS[di],");
  const r = await blockMe(bad, "b", 0);
  assert.equal(r.me, "r", "改壞後輪黑走卻讓玩家執紅（證明測試抓得到）");
});
