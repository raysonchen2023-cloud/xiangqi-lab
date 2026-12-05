/* W176 實戰觸發門派絕學：辨識器準確率驗證（不是測試，手動跑）。
   用法：node source/xiangqi-lab/tools/w176-accuracy.js [--seed 20261205] [--n 50] [--show]
   做什麼：
   1. 從 07z9n-formation.js 切出 BEGIN／END osc-tac 那段（tacFind），用 vm 跑。
   2. 拿倉庫裡有完整著法的古譜、大師對局（data/xuyinchuan、meihuapu、kaiju、juzhongmi、brilliant 的主線），
      用 core.js 逐手走（每手都檢查合規，不合規就停在那一盤），雙方、十派都跑 tacFind。
      data/canju/battles.json、battles2.json 是古戰場題卡（攻城殘局），沒有整盤著法，不能拿來跑。
   3. 輸出每派觸發幾盤、幾次；再用固定種子每派抽 5 次（共 50 次）觸發，印出棋盤給人逐一核對。
      另外用 core.js 的 pseudo／inCheck 獨立重算一次（不共用 tacFind 的程式），跟 tacFind 不一致的也列出來。
   規格門檻（W166-W176 規格第 6 節）：誤判（說有、其實沒有）≤ 5%，每派至少在 3 盤裡真的觸發。 */
"use strict";
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "..");
const SRC = fs.readFileSync(path.join(ROOT, "source", "xiangqi-db", "m", "07z9n-formation.js"), "utf8").replace(/\r\n/g, "\n");
const PART = SRC.slice(SRC.indexOf("/* BEGIN osc-tac */"), SRC.indexOf("/* END osc-tac */"));
const ctx = vm.createContext({ Array, Object, Math, Number });
vm.runInContext(PART + "\nthis.API={OSC_TAC,tacFind};", ctx);
const { OSC_TAC, tacFind } = ctx.API;
/* core.js 沒有匯出 pseudo（單顆子的走法），獨立重算要用：在 vm 裡載入，把它加進回傳的物件 */
const C = (() => { const s = fs.readFileSync(path.join(ROOT, "core.js"), "utf8"), k = "return{START,"; if (s.split(k).length !== 2) throw new Error("core.js 的回傳物件找不到（" + k + "）");
  const c = vm.createContext({ console, Math, Array, Object, Set, Map, JSON, Number, String }); vm.runInContext(s.replace(k, "return{pseudo,START,") + "\nthis.X=XQCore;", c); return c.X })();
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d };
const SEED = +arg("--seed", 20261205), N = +arg("--n", 50), SHOW = process.argv.includes("--show");
const SIDS = Object.keys(OSC_TAC);
const START = C.parseFen(C.START || "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR");

/* 對局來源 */
const SETS = ["xuyinchuan", "meihuapu", "kaiju", "juzhongmi", "brilliant"];
const games = [];
for (const k of SETS) {
  const f = path.join(ROOT, "data", k + ".json"); if (!fs.existsSync(f)) { console.log("沒有 " + f); continue }
  const j = JSON.parse(fs.readFileSync(f, "utf8"));
  for (const it of j.items || []) {
    const L = (it.lines || []).find((l) => l.parent == null) || (it.lines || [])[0];
    if (!L || !Array.isArray(L.moves) || L.moves.length < 10) continue;
    const b = Array.isArray(it.board) && it.board.length === 90 ? it.board.slice() : START.slice();
    games.push({ set: k, id: it.id || it.name, title: it.title || it.name || "", board: b, moves: L.moves });
  }
}

/* 獨立重算（用 core.js 的走法產生器，不用 tacFind 自己的 tacHit） */
const sideOf = (p) => p ? (p === p.toUpperCase() ? "r" : "b") : null;
const rk = (i, s) => s === "r" ? 9 - (i / 9 | 0) : (i / 9 | 0);
function checkers(b, s) { const k = b.indexOf(s === "r" ? "k" : "K"); const out = []; for (let i = 0; i < 90; i++) if (b[i] && sideOf(b[i]) === s && C.pseudo(b, i).includes(k)) out.push(i); return out }
function screenOf(b, i, k) { if (i === k || ((i / 9 | 0) !== (k / 9 | 0) && i % 9 !== k % 9)) return []; const d = (i / 9 | 0) === (k / 9 | 0) ? (k > i ? 1 : -1) : (k > i ? 9 : -9); const s = []; for (let x = i + d; x !== k; x += d) if (b[x]) s.push(x); return s }
function indep(id, pv, b, f, t, cap, s, ch) {
  const p = b[t].toUpperCase(), k = b.indexOf(s === "r" ? "k" : "K"), X = cap ? cap.toUpperCase() : null, own = (q) => s === "r" ? q : q.toLowerCase();
  switch (id) {
    case "c_zhong": return p === "C" && X === "P" && f % 9 === 4 && t % 9 === 4 && ch.includes(t);
    case "s_shuang": { if (p !== "C" || X !== "P" || rk(t, s) > 4) return false; const ns = b.map((q, i) => q === own("N") ? i : -1).filter((i) => i >= 0); if (ns.length !== 2) return false;
      /* 護：把中卒換成對方的子，看馬能不能吃到 */
      for (let r = 0; r < 10; r++) { const i = r * 9 + 4; if (b[i] !== own("P")) continue; const bb = b.slice(); bb[i] = s === "r" ? "p" : "P"; if (ns.every((n) => C.pseudo(bb, n).includes(i))) return true } return false }
    case "ph_mahou": case "sc_chong": { const want = id === "ph_mahou" ? own("N") : own("C"); return ch.some((i) => { if (b[i].toUpperCase() !== "C") return false; const sc = screenOf(b, i, k); return sc.length === 1 && b[sc[0]] === want && (t === i || t === sc[0]) }) }
    case "oc_cuo": { if (p !== "R" || !ch.includes(t)) return false; const o = b.map((q, i) => q === own("R") && i !== t ? i : -1).filter((i) => i >= 0);
      if ((t / 9 | 0) === (k / 9 | 0)) return rk(t, s) >= 7 && o.some((j) => Math.abs((j / 9 | 0) - (t / 9 | 0)) === 1 && rk(j, s) >= 7);
      return t % 9 >= 3 && t % 9 <= 5 && o.some((j) => Math.abs(j % 9 - t % 9) === 1 && j % 9 >= 3 && j % 9 <= 5) }
    case "p_cheng": return p === "P" && rk(t, s) >= 5 && ch.includes(t);
    case "e_qin": return p === "B" && ["R", "N", "C"].includes(X);
    case "h_wocao": return p === "N" && rk(t, s) === 8 && [2, 6].includes(t % 9) && ch.includes(t);
    case "cp_chendi": return p === "C" && rk(t, s) === 9 && ch.includes(t);
    case "ac_shan": { const before = checkers(pv, s); return ch.some((i) => i !== t && !before.includes(i) && screenOf(pv, i, k).includes(f)) }
  }
  return false;
}

/* 跑 */
const hitsGames = {}, hitsN = {}, events = [], mism = [];
for (const s of SIDS) { hitsGames[s] = new Set(); hitsN[s] = 0 }
let plies = 0, bad = 0, t0 = Date.now();
for (const g of games) {
  let b = g.board.slice(); const hist = [];
  for (let n = 0; n < g.moves.length; n++) {
    const [f, t] = g.moves[n]; const s = sideOf(b[f]);
    if (!s || !C.pseudo(b, f).includes(t) || !C.legalOk(b, f, t)) { bad++; break }
    const pv = b, cap = b[t]; b = C.make(b, f, t); hist.push({ f, t, cap }); plies++; const ch = checkers(b, s);
    for (const sid of SIDS) {
      const id = tacFind(b, hist, s, sid);
      const hitA = OSC_TAC[sid].find((a) => indep(a.id, pv, b, f, t, cap, s, ch)), want = hitA ? hitA.id : null;
      if (id !== want) mism.push({ g, n, sid, id, want });
      if (id) { hitsGames[sid].add(g.set + ":" + g.id); hitsN[sid]++; events.push({ g, n, sid, id, side: s, pv, b, f, t, cap }) }
    }
  }
}
const ms = Date.now() - t0;
console.log(`對局 ${games.length} 盤（${SETS.join("、")}），走了 ${plies} 手，${bad} 盤中途有不合規的著法（停在那裡）；每手十派各判一次，平均 ${(ms / plies / SIDS.length * 1000).toFixed(1)} 微秒`);
console.log("\n| 派 | 戰術 | 觸發盤數 | 觸發次數 |\n| --- | --- | --- | --- |");
for (const s of SIDS) console.log(`| ${s} | ${OSC_TAC[s].map((a) => a.nm[0]).join("、")} | ${hitsGames[s].size} | ${hitsN[s]} |`);
console.log("\n跟獨立重算不一致：" + mism.length + " 次");
for (const m of mism.slice(0, 10)) console.log("  ", m.g.set, m.g.id, "第", m.n + 1, "手", m.sid, "tacFind=", m.id, "重算=", m.want);

/* 抽查：固定種子，每派抽 N/派數 次（不足就全抽） */
function rng(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
const R = rng(SEED), per = Math.ceil(N / SIDS.length), sample = [];
for (const s of SIDS) { const ev = events.filter((e) => e.sid === s).slice(); for (let i = ev.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1));[ev[i], ev[j]] = [ev[j], ev[i]] } sample.push(...ev.slice(0, per)) }
const sq = (i) => "abcdefghi"[i % 9] + (9 - (i / 9 | 0));
const draw = (b, mark) => { const rows = []; for (let r = 0; r < 10; r++) { let line = (9 - r) + " "; for (let c = 0; c < 9; c++) { const i = r * 9 + c; line += (mark.includes(i) ? "[" : " ") + (b[i] || ".") + (mark.includes(i) ? "]" : " ") } rows.push(line) } rows.push("   a  b  c  d  e  f  g  h  i "); return rows.join("\n") };
console.log(`\n抽查 ${sample.length} 次（種子 ${SEED}，每派最多 ${per} 次）：`);
sample.forEach((e, i) => {
  console.log(`#${i + 1} ${e.sid}/${e.id} ${e.g.set}:${e.g.id}「${e.g.title}」第 ${e.n + 1} 手 ${e.side === "r" ? "紅" : "黑"} ${C.notate ? C.notate(e.pv, e.f, e.t) : ""} ${sq(e.f)}${sq(e.t)}${e.cap ? " 吃 " + e.cap : ""}；將軍的子：${checkers(e.b, e.side).map((i) => e.b[i] + "@" + sq(i)).join(" ") || "無"}`);
  if (SHOW) console.log(draw(e.b, [e.f, e.t]));
});
