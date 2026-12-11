// 大師棋風第 4 步：自我對局校準強度（跟 style-train 同一套標準：對同級預設得分 ≥ 0.44 才收）。
// 每一級先下 BASE 盤「預設 vs 預設」量基準；每位大師用 fit.json 的權重、門檻，k 從 KS（預設 3,2,1,0.5，越前面棋風越明顯）依序試，每組 VAL 盤（紅黑各半），先過的收。
// 用法：PIKAFISH=<原生執行檔> BOOKS=<extract 輸出資料夾（book-<id>.json、fit.json）> OUT=<輸出> IDS=m01,… VAL=100 BASE=40 NW=9 node calib.js 10,11,…,16
// 輸出：<OUT>/calib-<級>.json、<OUT>/log.txt；mktable.js 再把結果做成 KM_MST_TUNE 和量化報告
"use strict";
const { fork } = require("child_process"), fs = require("fs"), path = require("path");
const NW = +process.env.NW || 9, VAL = +process.env.VAL || 100, BASE = +process.env.BASE || 40, VFLOOR = 0.44, KS = (process.env.KS || "3,2,1,0.5").split(",").map(Number);
const LV = { 10: { depth: 8, multipv: 3, margin: 50 }, 11: { depth: 9, multipv: 3, margin: 35 }, 12: { depth: 10, multipv: 3, margin: 25 }, 13: { depth: 12, multipv: 2, margin: 15 },
  14: { nodes: 120000 }, 15: { nodes: 200000 }, 16: { nodes: 480000 } };   /* 同 style-train：第 14～16 級 App 是每步 0.3／0.5／1.2 秒，這裡用固定節點數 */
const BOOKS = path.resolve(process.env.BOOKS), OUT = path.resolve(process.env.OUT || "calib"), IDS = (process.env.IDS || "").split(",").filter(Boolean); fs.mkdirSync(OUT, { recursive: true });
const FIT = JSON.parse(fs.readFileSync(path.join(BOOKS, "fit.json"), "utf8"));
const log = (...a) => { const s = new Date().toLocaleString("zh-TW", { timeZone: "Asia/Taipei", hour12: false }) + " " + a.join(" "); console.log(s); fs.appendFileSync(path.join(OUT, "log.txt"), s + "\n") };
let idle = [], queue = [], pending = new Map(), seq = 0; const workers = [];
function startPool() { return new Promise((res) => { let n = 0; for (let i = 0; i < NW; i++) { const w = fork(path.join(__dirname, "worker.js"), { env: Object.assign({}, process.env, { BOOKS }) }); w.on("message", (m) => { if (m.ready) { idle.push(w); if (++n === NW) res(); pump(); return } const p = pending.get(m.id); pending.delete(m.id); idle.push(w); p(m); pump() }); workers.push(w) } }) }
function pump() { while (idle.length && queue.length) { const w = idle.pop(), j = queue.shift(); w.send(j) } }
const run = (job) => new Promise((res) => { job.id = ++seq; pending.set(job.id, res); queue.push(job); pump() });
async function batch(lvn, ag, n, seed0) {
  const jobs = []; for (let i = 0; i < n; i++) { const red = i % 2 === 0; jobs.push(run({ lv: LV[lvn], a: red ? ag : null, b: red ? null : ag, seed: seed0 + i * 7919, openPly: 8 }).then((m) => ({ m, red }))) }
  const R = await Promise.all(jobs); let w = 0, d = 0, l = 0, err = 0; const S = {}, X = { cap: 0, top1: 0, srch: 0 }, open = {}; let moves = 0;
  for (const { m, red } of R) { if (m.err) { err++; log("錯誤", m.err.split("\n")[0]); continue } const me = red ? "r" : "b";
    if (m.result === "d") d++; else if (m.result === me) w++; else l++;
    for (const k in m.st[me]) S[k] = (S[k] || 0) + m.st[me][k]; for (const k in X) X[k] += m.ex[me][k];
    const o = (red ? "紅 " : "黑 ") + m.open.split(" ").slice(0, 4).join(" "); open[o] = (open[o] || 0) + 1; moves += m.st[me].n }
  const N = w + d + l, per = {}; for (const k of ["chk", "cross", "press", "guard", "exchange", "sac", "style", "fwd", "threat", "pawnMv", "sacAtk", "rep"]) per[k] = +((S[k] || 0) / Math.max(1, S.n) * 100).toFixed(2);
  per.half = +((S.half || 0) / Math.max(1, S.n)).toFixed(3); per.cap = +(X.cap / Math.max(1, moves) * 100).toFixed(2); per.top1 = +(X.top1 / Math.max(1, X.srch) * 100).toFixed(2);
  return { score: N ? +((w + d / 2) / N).toFixed(3) : 0, w, d, l, err, per, open };
}
(async () => {
  const L = (process.argv[2] || "10,11,12,13,14,15,16").split(",").map(Number);
  await startPool(); log("開始", L.join(","), `工人 ${NW}、驗證 ${VAL}、基準 ${BASE}、k 依序 ${KS}`);
  for (const lvn of L) { const f = path.join(OUT, `calib-${lvn}.json`), res = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : { level: lvn, base: null, masters: {} };   /* 中斷後重跑接著做 */
    if (!res.base) { res.base = await batch(lvn, null, BASE, 11); log(`第${lvn}級 基準`, JSON.stringify(res.base.per)); fs.writeFileSync(f, JSON.stringify(res, null, 1)) }
    for (const id of IDS) { if (res.masters[id]) continue; const M = FIT.masters[id], tries = []; let chosen = null;
      for (const k of KS) { const v = await batch(lvn, { style: id, tune: { k, gate: M.gate, w: M.W }, book: id }, VAL, 50000 + Math.round(k * 100));
        tries.push({ k, ...v }); log(`第${lvn}級 ${id} k=${k} gate=${M.gate}`, `得分 ${v.score}（${v.w}勝${v.d}和${v.l}負）換步 ${v.per.style}% 吃子 ${v.per.cap}% 吻合 ${v.per.top1}%`);
        if (v.score >= VFLOOR) { chosen = { k, gate: M.gate }; break } }
      res.masters[id] = { chosen, tries }; fs.writeFileSync(f, JSON.stringify(res, null, 1)) } }
  log("全部完成"); for (const w of workers) w.kill(); process.exit(0);
})();
