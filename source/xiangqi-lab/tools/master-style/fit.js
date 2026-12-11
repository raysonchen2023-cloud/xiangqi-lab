// 大師棋風第 3 步：用取材棋手實際的選擇，擬合「條件 logit」選步模型（Pikafish 候選＋他實際走的那步）：
//   P(走第 i 步) ∝ exp( β·(v_i − v_最佳)/100 + Σ w_f·F_i,f )，F＝STYLE2.feats 的棋風特徵（跟 App 選步同一份程式）。
// 先擬合十位合起來的 w_pool、β，再各自擬合 w_m（L2 往 w_pool 收），換算成「願意為這個特徵讓多少分（厘兵）」：W_m,f＝100·(w_pool,f + α·(w_m,f − w_pool,f))/β。
// 也算逐步吻合度：他的著法＝Pikafish 最佳的比例、在前 3 名的比例、平均讓分。
// 用法：IN=<annotate 輸出資料夾> IDS=m01,… ALPHA=2 node fit.js   → <IN>/fit.json
"use strict";
const fs = require("fs"), path = require("path");
const LAB = path.join(__dirname, "..", ".."), C = require([path.join(LAB, "site", "core.js"), path.join(LAB, "..", "..", "core.js")].find((f) => fs.existsSync(f)));
const LOCAL = fs.readFileSync(path.join(LAB, "src", "local.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (a, b) => { const i = LOCAL.indexOf(a), j = LOCAL.indexOf(b, i); return LOCAL.slice(i, j + b.length) };
const S2 = new Function("C", cut("/* STYLE2:BEGIN */", "/* STYLE2:END */") + "\nreturn STYLE2(C);")(C);
const IN = path.resolve(process.env.IN || "out"), IDS = (process.env.IDS || "").split(",").filter(Boolean), WIN = +process.env.WIN || 250, ALPHA = +process.env.ALPHA || 2, L2 = +process.env.L2 || 0.02;
const KEYS = ["chk", "cap", "fwd", "cross", "press", "guard", "ab", "ret", "exchange", "sac", "sacAtk", "threat", "pawnMv", "pawnHalf"];
/* 每個局面 → {X: 候選特徵列, dv: 候選分差/100, y: 他走的那一條} */
function load(id) {
  const rows = [], st = { n: 0, top1: 0, top3: 0, inWin: 0, loss: [], cap: 0, chk: 0 };
  for (const l of fs.readFileSync(path.join(IN, `ann-${id}.jsonl`), "utf8").split("\n")) { if (!l) continue; const a = JSON.parse(l); if (!a.lines || !a.lines.length || !a.ml) continue;
    const B = C.parseFen(a.fen.split(" ")[0]), s = a.s, top = a.lines[0].v;
    if (Math.abs(top) > 1500) continue; st.n++;
    const k = a.lines.findIndex((x) => x.mv === a.mv); if (k === 0) st.top1++; if (k >= 0 && k < 3) st.top3++; st.loss.push(Math.max(0, top - a.ml.v));
    const cands = a.lines.slice(); if (k < 0) cands.push(a.ml); const W = cands.filter((x) => x.v >= top - WIN && x.mate == null); const y = W.findIndex((x) => x.mv === a.mv);
    const F0 = S2.feats(B, s, a.ml, null); if (F0.cap) st.cap++; if (F0.chk) st.chk++;
    if (y < 0 || W.length < 2) continue; st.inWin++;
    rows.push({ X: W.map((x) => { const F = S2.feats(B, s, x, null); return KEYS.map((q) => F[q] || 0) }), dv: W.map((x) => (x.v - top) / 100), y }) }
  st.loss.sort((a, b) => a - b); const q = (p) => st.loss[Math.floor(p * (st.loss.length - 1))] || 0;
  return { rows, stat: { n: st.n, top1: +(st.top1 / st.n).toFixed(3), top3: +(st.top3 / st.n).toFixed(3), lossMean: Math.round(st.loss.reduce((a, x) => a + x, 0) / st.n), lossP50: q(0.5), lossP75: q(0.75), lossP90: q(0.9), capRate: +(st.cap / st.n).toFixed(3), chkRate: +(st.chk / st.n).toFixed(3), used: st.inWin } };
}
/* 條件 logit：參數 θ＝[β, w_1..w_K]；L2 往 prior 收；梯度上升＋Adam */
function fitLogit(rows, prior, lam) {
  const K = KEYS.length, th = prior ? prior.slice() : [1, ...new Array(K).fill(0)], m = new Array(K + 1).fill(0), v = new Array(K + 1).fill(0), pr = prior || th.map(() => 0);
  let ll = 0;
  for (let it = 1; it <= 400; it++) { const g = new Array(K + 1).fill(0); ll = 0;
    for (const r of rows) { const z = r.X.map((x, i) => th[0] * r.dv[i] + x.reduce((a, xf, f) => a + th[f + 1] * xf, 0)), mx = Math.max(...z), e = z.map((q) => Math.exp(q - mx)), S = e.reduce((a, q) => a + q, 0), p = e.map((q) => q / S);
      ll += Math.log(p[r.y] + 1e-12);
      g[0] += r.dv[r.y] - p.reduce((a, q, i) => a + q * r.dv[i], 0);
      for (let f = 0; f < K; f++) g[f + 1] += r.X[r.y][f] - p.reduce((a, q, i) => a + q * r.X[i][f], 0) }
    const N = rows.length;
    for (let j = 0; j <= K; j++) { const gj = g[j] / N - (j ? lam * (th[j] - pr[j]) : 0); m[j] = 0.9 * m[j] + 0.1 * gj; v[j] = 0.999 * v[j] + 0.001 * gj * gj; th[j] += 0.05 * (m[j] / (1 - 0.9 ** it)) / (Math.sqrt(v[j] / (1 - 0.999 ** it)) + 1e-8) } }
  return { th, ll: ll / rows.length };
}
const D = {}; for (const id of IDS) D[id] = load(id);
const pool = fitLogit(IDS.flatMap((id) => D[id].rows), null, L2), beta = pool.th[0];
const out = { keys: KEYS, alpha: ALPHA, win: WIN, pool: { beta: +beta.toFixed(3), w: Object.fromEntries(KEYS.map((q, f) => [q, +pool.th[f + 1].toFixed(3)])), ll: +pool.ll.toFixed(4) }, masters: {} };
for (const id of IDS) { const f = fitLogit(D[id].rows, pool.th, +process.env.L2M || L2), W = {};
  KEYS.forEach((q, i) => { const cp = 100 * (pool.th[i + 1] + ALPHA * (f.th[i + 1] - pool.th[i + 1])) / beta; if (Math.abs(cp) >= 1) W[q] = Math.round(cp) });
  out.masters[id] = { stat: D[id].stat, beta: +f.th[0].toFixed(3), raw: Object.fromEntries(KEYS.map((q, i) => [q, +f.th[i + 1].toFixed(3)])), W, gate: Math.max(30, Math.min(80, Math.round(D[id].stat.lossP90))), ll: +f.ll.toFixed(4) };
  console.log(id, JSON.stringify(out.masters[id].stat), "W", JSON.stringify(W), "gate", out.masters[id].gate) }
console.log("pool", JSON.stringify(out.pool));
fs.writeFileSync(path.join(IN, "fit.json"), JSON.stringify(out, null, 1));
