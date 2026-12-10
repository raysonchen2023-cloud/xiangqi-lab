// 12/11 開發者「對戰結束後 覺的頁面文字實在太多 可否優化但仍然維持讓玩家已知道他下錯哪一步」（選單選 A「錯步一卡＋一行成績」）
// 驗：①08b resRisk 實跑：失著後果縮成幾個字（送俥／下一手被將死／3 步內被將死／讓對方將軍），英文同義、最佳著也被殺不怪這步、沒有 rr 不說
//     ②08b 結算視窗錯步卡實跑：第幾步、哪一手、後果（沒有後果就寫失著／敗著，不再整行藏起來）、該走哪一手；中英文；字數有上限
//     ③08b 成績列實跑：只剩一行「📈 準確度 N・W 勝 L 負」＋「我的棋力 ›」，原本的總勝率、棋力綜合、上盤／下一盤目標不畫，但下一盤目標照舊存
//     ④改壞驗證：每一種都要抓到
// 用法：node source/run-tests.js test-endpage-trim-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), CG = fs.readFileSync(path.join(M, "08b-cpugame.js"), "utf8").replace(/\r\n/g, "\n");
const C = require("../site/core.js");
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞的目標要剛好出現一次：" + a.slice(0, 50)); return s.replace(a, () => b) };
const PN = { K: "General", A: "Advisor", E: "Elephant", H: "Horse", R: "Chariot", C: "Cannon", P: "Soldier" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const strip = (h) => h.replace(/<br>/g, "\n").replace(/<[^>]+>/g, "").replace(/&quot;/g, '"');

/* ① 把 08b 的 resRisk 整支切出來實跑 */
function riskFn(cg) {
  const a = cg.indexOf("function resRisk("), b = cg.indexOf("\nfunction ", a + 10); assert.ok(a >= 0 && b > a, "找不到 resRisk");
  const ctx = vm.createContext({ window: { XQCore: C }, I18N_PN: PN }); vm.runInContext(cg.slice(a, b), ctx); return ctx.resRisk;
}
function chkRisk(cg) {
  const R = riskFn(cg), rr = (o) => ({ m: "a9a5", c: "車9平5", x: null, k: false, mt: null, ...o });
  assert.equal(R({ rr: rr({ x: "R" }) }, "r", false), "送俥"); assert.equal(R({ rr: rr({ x: "R" }) }, "r", true), "drops your chariot");
  assert.equal(R({ rr: rr({ x: "n" }) }, "b", false), "送馬", "子名照黑方"); assert.equal(R({ rr: rr({ x: "n" }) }, "b", true), "drops your horse", "盤面代號 N 要對到英文 Horse");
  assert.equal(R({ rr: rr({ x: "B" }) }, "r", true), "drops your elephant");
  assert.equal(R({ rr: rr({ mt: 1 }) }, "r", false), "下一手被將死"); assert.equal(R({ rr: rr({ mt: 1 }) }, "r", true), "allows mate next move");
  assert.equal(R({ rr: rr({ mt: 3 }) }, "r", false), "3 步內被將死"); assert.equal(R({ rr: rr({ mt: 3 }) }, "b", true), "allows mate in 3");
  assert.equal(R({ rr: rr({ mt: 3, x: "R" }), bmt: -5 }, "r", false), "送俥", "最佳著也被殺：不怪這步、不說將死");
  assert.equal(R({ rr: rr({ k: true }) }, "r", false), "讓對方將軍"); assert.equal(R({ rr: rr({ k: true }) }, "r", true), "allows a check");
  assert.equal(R({ rr: rr({ x: "r" }) }, "r", false), "", "吃到的是對方自己的子不算送子");
  assert.equal(R({ rr: rr({ x: "K" }) }, "r", false), "", "帥將不說送");
  assert.equal(R({}, "r", false), "", "沒有 rr（舊存檔）不說"); assert.equal(R({ rr: rr({ m: "zz" }) }, "r", false), "", "著法格式不對不說");
}

/* ② 把結算視窗錯步卡那一段（if(mf){const EN=rdxEn()… return true}）切出來實跑 */
function card(cg, b, en, risk) {
  const k = "if(mf){const EN=rdxEn(),", a = cg.indexOf(k), z = cg.indexOf("e.hidden=false;return true}", a); assert.equal(cg.split(k).length, 2, "找不到錯步卡"); assert.ok(z > a);
  const e = { style: {}, hidden: true, innerHTML: "" };
  vm.runInNewContext("(function(){" + cg.slice(a, z + "e.hidden=false;return true}".length) + "})()", {
    mf: true, b, hu: "r", e, esc, rdxEn: () => en, resRisk: () => risk || "", rdxQ: (q) => ({ "失著": "Mistake", "敗著": "Blunder" })[q] || q,
    rdxMv: (cn) => ({ "炮四退二": "C4-2", "炮二平五": "C2.5" })[cn] || cn,
  });
  return { e, t: strip(e.innerHTML) };
}
function chkCard(cg) {
  const B = { ply: 7, cn: "炮四退二", q: "失著", loss: 300, bc: "炮二平五" };
  let r = card(cg, B, false, "送炮");
  assert.equal(r.e.hidden, false); assert.equal(r.t, "⚠ 第 7 步「炮四退二」送炮\n該走「炮二平五」", "第幾步、哪一手、後果、該走哪一手");
  assert.ok(r.t.replace(/\s/g, "").length <= 30, "錯步卡中文 30 字內：" + r.t);
  assert.match(r.e.style.cssText, /border:1px solid var\(--accent\)/, "一張有框的卡，一眼看到");
  r = card(cg, B, false, ""); assert.equal(r.e.hidden, false, "分析線沒有後果也要出（原本整行藏起來）"); assert.equal(r.t, "⚠ 第 7 步「炮四退二」失著\n該走「炮二平五」");
  r = card(cg, { ...B, bc: "" }, false, "送炮"); assert.equal(r.t, "⚠ 第 7 步「炮四退二」送炮", "沒有建議著就不寫該走");
  r = card(cg, { ...B, bc: "炮四退二" }, false, "送炮"); assert.ok(!/該走/.test(r.t), "建議著跟實際走的一樣就不寫該走");
  r = card(cg, B, true, "drops your cannon"); assert.equal(r.t, '⚠ Move 7 "C4-2" drops your cannon\nBetter: "C2.5"', "英文整句、WXF 記譜");
  assert.ok(!/[㐀-鿿]/.test(r.t), "英文不夾中文");
  r = card(cg, { ...B, q: "敗著" }, true, ""); assert.equal(r.t, '⚠ Move 7 "C4-2" Blunder\nBetter: "C2.5"');
}

/* ③ 成績列：把 resGrow 整段切出來，假的 api／document 實跑 */
function grow(cg, en, opt) {
  const a = cg.indexOf("const resGrow=()=>{"), z = cg.indexOf("\n      /* ChatGPT 改善單 T01（開發者 11/11 核准）：首頁「快下一盤」", a); assert.ok(a >= 0 && z > a, "找不到 resGrow");
  const sk = { textContent: "" }, store = {}, timers = [];
  const st = { id: "g1", human: "r", level: 3, record: { 3: { w: 0, l: 4 } }, cpuRate: {}, moves: [{ by: "r" }, { by: "b" }, { by: "r" }], result: { w: "b" } };
  const ctx = {
    st, KIND: () => "cpu", rdxEn: () => en, qNow: () => "失著", ngCount: () => ({ mist: 2 }), ngGet: () => null, ngJudge: () => null, ngPick: () => ({ k: "mist", v: 1 }),
    skillDiff: () => Promise.resolve(opt.d), store: { set: (k, v) => { store[k] = v } }, api: () => Promise.resolve({ id: "g1", moves: st.moves }),
    setTimeout: (f) => timers.push(f), document: { querySelector: (q) => (/rg-sk/.test(q) ? sk : /resgrow/.test(q) ? {} : null) },
  };
  const html = vm.runInNewContext("(()=>{" + cg.slice(a, z) + "\nreturn resGrow()})()", ctx);
  return { html, sk, store, timers };
}
const flush = () => new Promise((r) => setImmediate(r));
async function chkGrow(cg) {
  for (const en of [false, true]) {
    const g = grow(cg, en, { d: { acc: 52, avg: 60, t0: 50, t1: 51, dT: 1, z: -1 } }), txt = strip(g.html);
    assert.equal(txt, en ? "📈 Analysing… · 0W 4LMy strength ›" : "📈 分析中…・0 勝 4 負我的棋力 ›", "一開始就一行");
    assert.match(g.html, /class="rg-go"/, "「我的棋力 ›」照舊是 rg-go（全域點擊委派、44pt）");
    g.timers.shift()(); await flush(); await flush(); await flush();
    assert.equal(g.sk.textContent, en ? "📈 Accuracy 52 · 0W 4L" : "📈 準確度 52・0 勝 4 負", "評完只剩準確度＋這一級勝負");
    assert.deepEqual(g.store.nextGoal && g.store.nextGoal.k, "mist", "下一盤目標照舊存起來（下盤開局提示）");
    for (const w of ["總勝率", "綜合", "目標", "最近平均", "比平常", "Overall", "goal"]) assert.ok(!g.html.includes(w) && !g.sk.textContent.includes(w), "不再畫：" + w);
  }
  const h = grow(cg, false, { d: { hu: true, acc: 70 } }); h.timers.shift()(); await flush(); await flush(); await flush();
  assert.equal(h.sk.textContent, "📈 用過提示或悔棋，不算棋力・0 勝 4 負");
}

test("〔行為〕失著後果縮成幾個字（中英文、紅黑、不怪被殺的局面、沒有 rr 不說）", () => chkRisk(CG));
test("〔行為〕錯步卡：第幾步、哪一手、後果、該走哪一手都在，30 字內", () => chkCard(CG));
test("〔行為〕成績只剩一行，下一盤目標照舊存", () => chkGrow(CG));
test("〔原始碼〕電腦對弈結算只寫修為加多少、快局一行小字；其他模式的結算照舊拿 XPR", () => {
  assert.ok(CG.includes("const RLK=resLook(MF),RGW=resGrow(),XPL=XPS+RLK+RGW;"));
  const q = CG.slice(CG.indexOf("QKN=FH()?"), CG.indexOf(':"";', CG.indexOf("QKN=FH()?")));
  assert.ok(q.includes('cgT("res.quickNote"') && !q.includes("手感不錯"), "快局只留一行小字，入口是下面的按鈕");
  for (const f of ["battleResultModal(st,win,draw0,XPR)", "bhResultModal(st,win,draw0,XPR)"]) assert.ok(CG.includes(f), f);
});
test("〔行為〕改壞驗證：每一種都要抓到", async () => {
  const bad = [
    ["送子說成吃子", (s) => swap(s, '"送"+C.NAMES[side][k]', '"吃"+C.NAMES[side][k]'), chkRisk],
    ["最佳著也被殺仍說將死", (s) => swap(s, "&&!(g.bmt!=null&&g.bmt<0))return en?", ")return en?"), chkRisk],
    ["拿掉該走", (s) => swap(s, '`該走「${esc(bc)}」`', '""'), chkCard],
    ["拿掉第幾步", (s) => swap(s, "`第 ${b.ply} 步${mv}${esc(sh)}`", "`${mv}${esc(sh)}`"), chkCard],
    ["沒後果又整行藏起來", (s) => swap(s, "if(mf){const EN=rdxEn(),", "if(mf){if(!resRisk(b,hu,false)){e.hidden=true;return true}const EN=rdxEn(),"), chkCard],
    ["成績列又畫總勝率", (s) => swap(s, 'if(e)e.textContent="📈 "+t+(rec?DOT+rec:"")}', 'if(e)e.textContent="📈 "+t+(rec?DOT+rec:"")+"・跟電腦總勝率 0%"}'), chkGrow],
    ["下一盤目標不存了", (s) => swap(s, 'if(nx)store.set("nextGoal",{...nx,from:gid,at:Date.now()});', ""), chkGrow],
  ];
  for (const [n, f, chk] of bad) {
    const s = f(CG); assert.notEqual(s, CG, n + "：改壞要真的改到");
    let red = false; try { await chk(s) } catch (e) { red = true }
    assert.ok(red, "改壞「" + n + "」測試要變紅"); console.log("  改壞「" + n + "」→ 紅（抓到）");
  }
  await chkRisk(CG); chkCard(CG); await chkGrow(CG); console.log("  對照組（原版）→ 綠");
});
