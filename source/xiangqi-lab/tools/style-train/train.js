// 幻影棋客進攻型／防守型棋風訓練循環（開發者 12/05 選單「棋風選步＋自我對局校準」）。
// 每一級（第 10～16 級＝業6～專2-1）、每一型（atk／def）：
//   ① 基準：預設 vs 預設 BASE 盤，量出這一級平常的棋風統計；
//   ② 掃描：k（強度）× gate（門檻）每組 SCAN 盤對同級預設（紅黑各半），記分數（勝 1、和 0.5）和棋風統計；
//   ③ 挑：分數 ≥ FLOOR 的組合裡棋風最明顯的那組；
//   ④ 驗證：挑中的那組再下 VAL 盤；分數 < VFLOOR 就往下一組（k 小一點）再驗，直到過。
// 用法：PIKAFISH=<原生執行檔> OUT=<輸出資料夾> STYLES=atk,def node train.js [等級,等級…]   結果寫 <OUT>/result-<級>.json、<OUT>/log.txt
// 12/05 iMac 跑的參數：SCAN=60 BASE=60 VAL=160 NW=10（報告在 PR 描述）
"use strict";
const { fork } = require("child_process"), fs = require("fs"), path = require("path");
const NW = +process.env.NW || 10, SCAN = +process.env.SCAN || 40, BASE = +process.env.BASE || 40, VAL = +process.env.VAL || 120, FLOOR = 0.45, VFLOOR = 0.44;
/* local.js RLV 第 9～15 格；專1-1／專1-2／專2-1 在 App 是 movetime 300／500／1200 毫秒（手機 wasm），訓練改用固定節點數，見報告 */
const LV = { 10: { depth: 8, multipv: 3, margin: 50 }, 11: { depth: 9, multipv: 3, margin: 35 }, 12: { depth: 10, multipv: 3, margin: 25 }, 13: { depth: 12, multipv: 2, margin: 15 },
  14: { nodes: 120000 }, 15: { nodes: 200000 }, 16: { nodes: 480000 } };
const NM = { 10: "業6", 11: "業7", 12: "業8", 13: "業9", 14: "專1-1", 15: "專1-2", 16: "專2-1" };
const STYLES = (process.env.STYLES || "atk,def").split(","), OUT = path.resolve(process.env.OUT || path.join(__dirname, "out")); fs.mkdirSync(OUT, { recursive: true });
const log = (...a) => { const s = new Date().toLocaleString("zh-TW", { timeZone: "Asia/Taipei", hour12: false }) + " " + a.join(" "); console.log(s); fs.appendFileSync(path.join(OUT, "log.txt"), s + "\n") };

let workers = [], idle = [], queue = [], pending = new Map(), seq = 0;
function startPool() { return new Promise((res) => { let n = 0; for (let i = 0; i < NW; i++) { const w = fork(path.join(__dirname, "worker.js")); w.on("message", (m) => { if (m.ready) { idle.push(w); if (++n === NW) res(); pump(); return } const p = pending.get(m.id); pending.delete(m.id); idle.push(w); p(m); pump() }); workers.push(w) } }) }
function pump() { while (idle.length && queue.length) { const w = idle.pop(), j = queue.shift(); w.send(j) } }
const run = (job) => new Promise((res) => { job.id = ++seq; pending.set(job.id, res); queue.push(job); pump() });

/* 一批對局：ag＝棋風那一方設定（null＝預設 vs 預設），n 盤紅黑各半；回 {score 棋風方得分率, w,d,l, why 統計, st 棋風方每手平均} */
async function batch(lvn, ag, n, seed0) {
  const lv = LV[lvn], jobs = [];
  for (let i = 0; i < n; i++) { const red = i % 2 === 0; jobs.push(run({ lv, a: red ? ag : null, b: red ? null : ag, seed: seed0 + i * 7919, openPly: 8 }).then((m) => ({ m, red }))) }
  const R = await Promise.all(jobs); let w = 0, d = 0, l = 0, err = 0; const why = {}, S = { n: 0, chk: 0, cross: 0, press: 0, guard: 0, exchange: 0, sac: 0, style: 0, half: 0, fwd: 0, threat: 0, pawnMv: 0, sacAtk: 0, rep: 0, pawnHalf: 0 }, plies = [];
  for (const { m, red } of R) { if (m.err) { err++; log("錯誤", m.err.split("\n")[0]); continue } const me = red ? "r" : "b";
    if (m.result === "d") d++; else if (m.result === me) w++; else l++; why[m.why] = (why[m.why] || 0) + 1; plies.push(m.plies);
    for (const k in S) S[k] += m.st[me][k] || 0 }
  const N = w + d + l, per = {}; for (const k of ["chk", "cross", "press", "guard", "exchange", "sac", "style", "fwd", "threat", "pawnMv", "sacAtk", "rep"]) per[k] = +(S[k] / Math.max(1, S.n) * 100).toFixed(2); per.half = +(S.half / Math.max(1, S.n)).toFixed(3); per.pawnHalf = +(S.pawnHalf / Math.max(1, S.n)).toFixed(3); per.plies = 0;
  return { score: N ? +((w + d / 2) / N).toFixed(3) : 0, w, d, l, err, why, plies: Math.round(plies.reduce((a, x) => a + x, 0) / Math.max(1, plies.length)), per };
}
/* 棋風明顯度（跟同級預設比）：進攻＝將軍、壓九宮、過河子數；防守＝兌子、回防，少過河、少壓 */
function intensity(style, p, b) {
  const d = (k) => p[k] - b[k];
  if (style === "atk") return d("chk") * 1 + d("press") * 1 + d("half") * 8 + d("cross") * 0.5;
  if (style === "def") return d("exchange") * 1.5 + d("guard") * 1 - d("half") * 8 - d("press") * 0.5;
  if (style === "sac") return d("sacAtk") * 3 + d("sac") * 2 + d("chk") * 0.5;
  if (style === "grind") return -d("exchange") * 2 - d("rep") * 2;
  if (style === "harass") return d("threat") * 1.5 + d("chk") * 0.3;
  if (style === "pawn") return d("pawnMv") * 1 + d("pawnHalf") * 10;
  return 0;
}
async function level(lvn) {
  const lv = LV[lvn], G0 = Math.max(30, Math.min(60, Math.round((lv.margin || 0) * 0.6))), res = { level: lvn, name: NM[lvn], lv, base: null, styles: {} };
  const t0 = Date.now(); res.base = await batch(lvn, null, BASE, 11); log(`第${lvn}級 ${NM[lvn]} 基準`, JSON.stringify(res.base));
  for (const style of STYLES) {
    const scan = [];
    for (const k of [0.5, 1, 1.5, 2.5, 4]) for (const gate of [G0, G0 * 2]) {
      const r = await batch(lvn, { style, tune: { k, gate } }, SCAN, 1000 + Math.round(k * 100) + gate);
      r.k = k; r.gate = gate; r.int = +intensity(style, r.per, res.base.per).toFixed(2); scan.push(r);
      log(`第${lvn}級 ${style} k=${k} gate=${gate}`, `得分 ${r.score}（${r.w}勝${r.d}和${r.l}負）明顯度 ${r.int} 換步 ${r.per.style}%`, JSON.stringify(r.per));
    }
    const ok = scan.filter((r) => r.score >= FLOOR).sort((a, b) => b.int - a.int);
    let chosen = null;
    for (const c of ok) { if (c.int <= 0) break; const v = await batch(lvn, { style, tune: { k: c.k, gate: c.gate } }, VAL, 50000 + Math.round(c.k * 100) + c.gate);
      log(`第${lvn}級 ${style} 驗證 k=${c.k} gate=${c.gate}`, `得分 ${v.score}（${v.w}勝${v.d}和${v.l}負）`, JSON.stringify(v.per));
      if (v.score >= VFLOOR) { chosen = { k: c.k, gate: c.gate, scan: c, val: v, int: +intensity(style, v.per, res.base.per).toFixed(2) }; break } }
    res.styles[style] = { chosen, scan };
    log(`第${lvn}級 ${style} 定案`, chosen ? `k=${chosen.k} gate=${chosen.gate} 驗證得分 ${chosen.val.score} 明顯度 ${chosen.int}` : "沒有合格的組合");
  }
  res.sec = Math.round((Date.now() - t0) / 1000);
  fs.writeFileSync(path.join(OUT, `result-${lvn}.json`), JSON.stringify(res, null, 1));
  return res;
}
(async () => {
  const L = (process.argv[2] || "10,11,12,13,14,15,16").split(",").map(Number);
  await startPool(); log("開始", L.join(","), `工人 ${NW}、掃描 ${SCAN}、基準 ${BASE}、驗證 ${VAL}`);
  for (const lvn of L) await level(lvn);
  log("全部完成"); for (const w of workers) w.kill(); process.exit(0);
})();
