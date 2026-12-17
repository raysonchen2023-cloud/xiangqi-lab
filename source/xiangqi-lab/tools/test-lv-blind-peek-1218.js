// 12/18 W346（玩法盤查 PA089）章回的盲棋關（第一集第 13 回；第二集第 4、15、27、35 回）：棋盤靠 jPending.lvp.blind 蓋起來（st.blind 是 false），
//   對局頁的「👁 偷看」鈕只認 st.blind，被藏起來、peek() 直接結束；「🧪 擺盤」鈕卻沒藏，一按整盤棋子都攤開。
//   第 35 回的三星「全程盲棋，一次看一眼都沒用」程式也沒判（b2StarOk 不認得 noPeek，當作過）。
//   修法：08b-cpugame.js 新增 blindNow／peekMax：茶肆盲棋、章回盲棋都有偷看（章回照關卡資料 peek，沒寫就 3 次）、擺盤藏起來、偷看時棋盤掀開 3 秒；
//         07-legend.js 開章回對局時 lvp 帶 peek，結算時把「這一盤有沒有偷看」記進 R.fs[這一步].pk，b2StarOk 認得步驟 star 的 noPeek。
// 驗法：vm 跑 08b-cpugame.js 的偷看／按鈕／蓋盤原文、07-legend.js 的 lvPlayOf、開局記 lvp 那一句、journeyGameEnd、b2StarOk 原文，
//   用真的 data/park-legend*.json（第二集第 35 回、第一集第 13 回的對局步驟）。
//   改壞驗證：08b 改回 main 的寫法（只認 st.blind），第 35 回又沒有偷看鈕、擺盤鈕又出現；b2StarOk 拿掉 noPeek，偷看過也拿三星。
// 用法：node source/run-tests.js test-lv-blind-peek-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const C0 = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const rd = p => fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", p), "utf8").replace(/\r\n/g, "\n");
const CPU = rd("08b-cpugame.js"), LEG = rd("07-legend.js");
const DATA1 = JSON.parse(fs.readFileSync(path.join(ROOT, "xiangqi-lab", "site", "data", "park-legend.json"), "utf8"));
const DATA2 = JSON.parse(fs.readFileSync(path.join(ROOT, "xiangqi-lab", "site", "data", "park-legend2.json"), "utf8"));
const G35 = DATA2.chapters[34].game, S35 = G35.steps.findIndex(z => z.t === "play" && z.blind);
const G13 = DATA1.chapters[12].game, S13 = G13.steps.findIndex(z => z.t === "play" && z.blind);
const grab = (src, re, what) => { const m = re.exec(src); assert.ok(m, "找不到" + what + "（程式改了？）"); return m[1] || m[0] };

/* 對局頁：偷看、按鈕、蓋盤那幾段原文 */
function ui(cpu, leg, st, pend) {
  const PEEK = grab(cpu, /\/\* 開發者 11\/11 茶肆盲棋[^\n]*\n([\s\S]*?const peekLbl=[^\n]*)\n/, "偷看那一段");
  const HIDE = grab(cpu, /acts\.peek\.hidden=.*?peekLbl\(\);/, "偷看鈕、擺盤鈕那一句");
  const BLD = grab(cpu, /BLD=!st\.result&&[^;]*;/, "BLD");
  const LPO = grab(leg, /function lvPlayOf\(st\)\{[^\n]*/, "lvPlayOf");
  const mem = {}, toasts = [];
  const store = { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } };
  store.set("jPending", pend || null);
  let now = 1e6;
  const ctx = { store, toast: t => toasts.push(t), vibrate() { }, setTimeout: () => 0, Date: { now: () => now }, __st: st, JSON, Math };
  vm.createContext(ctx);
  const api = vm.runInContext(`${LPO}
    (function(){const st=__st,acts={peek:{hidden:false,innerHTML:""},setup:{hidden:false}};let peekUntil=0;const draw=()=>{};
    ${PEEK}
    const btn=()=>{${HIDE}return{peekHidden:!!acts.peek.hidden,setupHidden:!!acts.setup.hidden,label:acts.peek.innerHTML.replace(/<[^>]*>/g,"")}};
    const hidden=()=>{const LVB=lvPlayOf(st),${BLD}return BLD};
    return{btn,hidden,peek:()=>peek()}})()`, ctx);
  return { btn: () => JSON.parse(JSON.stringify(api.btn())), hidden: () => api.hidden(), peek: () => api.peek(), toasts, store, tick: ms => { now += ms } };   // vm 裡的物件換成這一邊的，deepEqual 才比得了
}
/* 章回對局步驟開局：照 07-legend.js 記 lvp 那一句原文算出 jPending（R.k＝這一步） */
function lvpOf(leg, step, k) {
  const LINE = grab(leg, /P\.lvp=\{goal:[^;]*\};/, "開局記 lvp 那一句");
  const ctx = { st: step, R: { k }, inc: undefined, P: {} };
  vm.createContext(ctx); vm.runInContext(LINE, ctx);
  return JSON.parse(JSON.stringify(ctx.P.lvp));
}
const stOf = (o) => ({ id: "g7", human: "r", result: null, board: [], moves: [], ...o });

function walk(cpu, leg, G, k) {
  const lvp = lvpOf(leg, G.steps[k], k), st = stOf({ journey: "b2h35" });
  const U = ui(cpu, leg, st, { id: "b2h35", game: "g7", lvp });
  const r = { lvp, before: U.btn(), coveredBefore: U.hidden() };
  U.peek(); r.coveredPeek = U.hidden(); r.after = U.btn();
  U.tick(3100); r.coveredLater = U.hidden();
  U.peek(); U.peek(); U.peek(); r.toast = U.toasts.slice(-1)[0] || ""; r.used = (U.store.get("blindPeek", {}) || {}).g7 || 0;
  return r;
}

test("第二集第 35 回（資料 peek:3）：偷看鈕在、擺盤藏起來；偷看掀開 3 秒、次數 3→2，用完 3 次再按說用完了", () => {
  assert.ok(S35 >= 0 && G35.steps[S35].peek === 3, "第 35 回對局步驟要是盲棋、peek 3");
  const r = walk(CPU, LEG, G35, S35);
  console.log("第 35 回：lvp.peek＝" + r.lvp.peek, "｜開局", JSON.stringify(r.before), "｜蓋著", r.coveredBefore, "→ 偷看時", r.coveredPeek, "→ 3 秒後", r.coveredLater, "｜偷看後", r.after.label, "｜第 4 次：", r.toast);
  assert.equal(r.lvp.peek, 3);
  assert.deepEqual(r.before, { peekHidden: false, setupHidden: true, label: "👁偷看（3）" });
  assert.equal(r.coveredBefore, true); assert.equal(r.coveredPeek, false); assert.equal(r.coveredLater, true);
  assert.equal(r.after.label, "👁偷看（2）");
  assert.equal(r.used, 3); assert.equal(r.toast, "這盤的 3 次偷看用完了");
});

test("第一集第 13 回（資料沒寫 peek）：照茶肆盲棋的預設 3 次", () => {
  assert.ok(S13 >= 0 && G13.steps[S13].peek == null);
  const r = walk(CPU, LEG, G13, S13);
  console.log("第 13 回：lvp.peek＝" + r.lvp.peek, "｜開局", JSON.stringify(r.before));
  assert.equal(r.lvp.peek, undefined);
  assert.deepEqual(r.before, { peekHidden: false, setupHidden: true, label: "👁偷看（3）" });
  assert.equal(r.coveredPeek, false);
});

test("茶肆盲棋照舊 3 次、擺盤藏；一般對局沒有偷看、擺盤照常；章回不是盲棋的對局步驟也沒有偷看", () => {
  const T = ui(CPU, LEG, stOf({ blind: true }), null);
  assert.deepEqual(T.btn(), { peekHidden: false, setupHidden: true, label: "👁偷看（3）" });
  const N = ui(CPU, LEG, stOf({}), null);
  assert.equal(N.btn().peekHidden, true); assert.equal(N.btn().setupHidden, false); assert.equal(N.hidden(), false);
  N.peek(); assert.equal(N.store.get("blindPeek", null), null, "一般對局按不到偷看");
  const L = ui(CPU, LEG, stOf({ journey: "b2h35" }), { id: "b2h35", game: "g7", lvp: { goal: "win", blind: false, step: 0 } });
  assert.equal(L.btn().peekHidden, true); assert.equal(L.btn().setupHidden, false);
  const D = ui(CPU, LEG, stOf({ journey: "b2h35", result: { w: "r" } }), { id: "b2h35", game: "g7", lvp: { goal: "win", blind: true, step: 0 } });
  assert.equal(D.btn().peekHidden, true, "下完了不放偷看"); assert.equal(D.btn().setupHidden, false, "下完了可以擺盤");
});

/* 結算：journeyGameEnd 把這一盤有沒有偷看記進 R.fs[步].pk；b2StarOk 照步驟 star 的 noPeek 判三星 */
function legCode(src) {
  const L = src.split("\n"), at = p => { const i = L.findIndex(x => x.startsWith(p)); assert.ok(i >= 0, "找不到：" + p); return i };
  return [L[at("const jRunGet=")], L.slice(at("function lvLastPiece("), at("function Journey(")).join("\n"), grab(src, /function b2StarOk\(G,R\)\{[\s\S]*?return true\}/, "b2StarOk")].join("\n");
}
function settle(src, peeks) {
  const mem = {}, store = { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } };
  const ctx = { console, Math, Date, JSON, window: { XQCore: C0 }, XQCore: C0, store, toast() { }, addXP() { }, stillHere() { }, setTimeout };
  vm.createContext(ctx); vm.runInContext(legCode(src) + ";this.F={journeyGameEnd,b2StarOk}", ctx);
  const lvp = lvpOf(src, G35.steps[S35], S35);
  store.set("jRun", { id: "b2h35", k: S35, miss: 0, hint: false });
  store.set("jPending", { id: "b2h35", game: "g9", lvp });
  if (peeks) store.set("blindPeek", { g9: peeks });
  // 紅兵將死：最後一將用兵（第 35 回的 finishWith P），這裡只看 pk 有沒有記
  const C = C0, f = C.parseSq("e7"), t = C.parseSq("e8");
  const st = { id: "g9", human: "r", start: "4k4/9/4P4/9/9/9/9/9/9/4K4", moves: [{ f, t, by: "r" }], result: { w: "r" } };
  ctx.F.journeyGameEnd(st);
  const R = store.get("jRun", null);
  return { pk: R.fs && R.fs[S35] && R.fs[S35].pk, star: ctx.F.b2StarOk(G35, R), R };
}

test("第 35 回三星「一次看一眼都沒用」：偷看過記 pk、三星條件不過；沒偷看照常過", () => {
  assert.equal(G35.steps[S35].star && G35.steps[S35].star.noPeek, true, "資料的三星條件要是 noPeek");
  const a = settle(LEG, 1), b = settle(LEG, 0);
  console.log("偷看 1 次：pk＝" + a.pk + "、三星條件＝" + a.star + "｜沒偷看：pk＝" + b.pk + "、三星條件＝" + b.star);
  assert.equal(a.pk, true); assert.equal(a.star, false);
  assert.equal(b.pk, false); assert.equal(b.star, true);
});

test("改壞驗證：08b 改回只認 st.blind、b2StarOk 拿掉 noPeek：第 35 回又沒有偷看鈕、擺盤又出現，偷看過也拿三星", () => {
  const PEEK_OLD = `  function peek(){if(!st||!st.blind||st.result)return;const K=store.get("blindPeek",{})||{},n=K[st.id]||0;if(n>=3)return toast("這盤的 3 次偷看用完了");
    store.set("blindPeek",{[st.id]:n+1});vibrate(5);peekUntil=Date.now()+3000;draw();peekLbl();setTimeout(draw,3050)}
  const peekLbl=()=>{if(!acts.peek||!st)return;const n=(store.get("blindPeek",{})||{})[st.id]||0;acts.peek.innerHTML='<span class="ic">👁</span>偷看（'+Math.max(0,3-n)+'）'};`;
  const P0 = grab(CPU, /\/\* 開發者 11\/11 茶肆盲棋[^\n]*\n([\s\S]*?const peekLbl=[^\n]*)\n/, "偷看那一段");
  const H0 = grab(CPU, /acts\.peek\.hidden=.*?peekLbl\(\);/, "按鈕那一句"), B0 = grab(CPU, /BLD=!st\.result&&[^;]*;/, "BLD");
  const bad = CPU.replace(P0, () => PEEK_OLD).replace(H0, () => "acts.peek.hidden=!(st.blind&&!st.result);acts.setup.hidden=!!(st.blind&&!st.result);if(st.blind)peekLbl();")
    .replace(B0, () => "BLD=!st.result&&(LVB&&LVB.lvp.blind||st.blind&&Date.now()>=peekUntil);");
  assert.notEqual(bad, CPU);
  const r = walk(bad, LEG, G35, S35);
  console.log("改壞（08b 回 main）第 35 回：", JSON.stringify(r.before), "｜偷看後還蓋著", r.coveredPeek, "｜用掉", r.used, "次");
  assert.equal(r.before.peekHidden, true); assert.equal(r.before.setupHidden, false); assert.equal(r.coveredPeek, true); assert.equal(r.used, 0);
  const NP = ';if(k==="noPeek"&&x.pk)return false}return true}';
  assert.equal(LEG.split(NP).length, 2);
  const badL = LEG.replace(NP, () => "}return true}");
  const a = settle(badL, 1);
  console.log("改壞（b2StarOk 拿掉 noPeek）偷看 1 次：三星條件＝" + a.star);
  assert.equal(a.star, true);
});
