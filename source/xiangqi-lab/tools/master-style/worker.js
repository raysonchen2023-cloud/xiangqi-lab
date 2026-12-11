// 大師棋風校準的對局工人（從 style-train/worker.js 改）：一個工人一顆原生 Pikafish（Threads 1），收 job 下一盤，回結果與統計。
// job：{id, lv, a:{style,tune:{k,gate,w},book}|null（紅方）, b:{...}|null（黑方）, seed, openPly}；有 book（大師 id）的那一方前 BOOK_PLY 手照 <BOOKS>/book-<id>.json 抽
// 多回：吃子率、跟 Pikafish 最佳吻合率（走的是候選第一條）、前 6 手開局。
"use strict";
const { spawn } = require("child_process"), path = require("path"), fs = require("fs");
/* 規則照 site/core.js；STYLEPICK（開局庫抽步）和 STYLE2（棋風選步）直接從 src/local.js 切出來，跟 App 同一份 */
const LAB = path.join(__dirname, "..", ".."), C = require([path.join(LAB, "site", "core.js"), path.join(LAB, "..", "..", "core.js")].find((f) => fs.existsSync(f)));   /* 建好的 site/ 優先，沒建就用倉庫根目錄那份 */
const LOCAL = fs.readFileSync(path.join(LAB, "src", "local.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (a, b) => { const i = LOCAL.indexOf(a), j = LOCAL.indexOf(b, i); if (i < 0 || j < 0) throw new Error("local.js 找不到 " + a); return LOCAL.slice(i, j + b.length) };
const SP = new Function("C", cut("/* STYLEPICK:BEGIN */", "/* STYLEPICK:END */") + "\nreturn STYLEPICK(C);")(C);
const S2 = new Function("C", cut("/* STYLE2:BEGIN */", "/* STYLE2:END */") + "\nreturn STYLE2(C);")(C);
/* 開局庫：笑面掌櫃那一份（倉庫根目錄 data/xyc/xyc_book.json），前 8 手照它抽，讓每盤開局不一樣 */
const BOOK = SP.bookParse(JSON.parse(fs.readFileSync(process.env.XYC_BOOK || path.join(LAB, "..", "..", "data", "xyc", "xyc_book.json"), "utf8")));

const MB = {}, mbook = (id) => MB[id] || (MB[id] = SP.bookParse(JSON.parse(fs.readFileSync(path.join(process.env.BOOKS, `book-${id}.json`), "utf8")))), BOOK_PLY = +process.env.BOOK_PLY || 20;
/* 種子先打散再丟掉前 20 個：相近的種子（seed0＋i×7919）直接用 xorshift，前幾個數高度相關，開局庫第一手會抽偏（12/11 第一輪校準量到） */
function rng(seed) { let x = (Math.imul(seed >>> 0, 2654435761) ^ 0x9e3779b9) >>> 0 || 1; const f = () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296 }; for (let i = 0; i < 20; i++) f(); return f }

/* 原生 Pikafish（自己用倉庫的 pikafish-src 編，pikafish.nnue 放同一個資料夾）：PIKAFISH＝執行檔路徑 */
if (!process.env.PIKAFISH) throw new Error("請設 PIKAFISH＝原生 Pikafish 執行檔路徑");
const eng = spawn(process.env.PIKAFISH, [], { cwd: path.dirname(process.env.PIKAFISH) });
let buf = "", waiters = [];
eng.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); for (const w of waiters.slice()) w(l) } });
const send = (s) => eng.stdin.write(s + "\n");
const until = (pred, each) => new Promise((res) => { const w = (l) => { if (each) each(l); if (pred(l)) { waiters = waiters.filter((x) => x !== w); res(l) } }; waiters.push(w) });
async function init() { send("uci"); await until((l) => l === "uciok"); send("setoption name Threads value 1"); send("setoption name Hash value 16"); send("isready"); await until((l) => l === "readyok") }
async function search(b, s, lim, mpv) {
  send("setoption name MultiPV value " + mpv); send("position fen " + C.fen(b, s) + " - - 0 1");
  const info = new Map();
  const each = (l) => { if (!l.startsWith("info ") || !l.includes(" pv ")) return; const m = l.match(/ multipv (\d+)/), sc = l.match(/ score (cp|mate) (-?\d+)/), pv = l.match(/ pv (.+)$/); if (!sc || !pv) return;
    let v = +sc[2]; if (sc[1] === "mate") v = v > 0 ? 30000 - v : -30000 - v; const pvs = pv[1].trim().split(/\s+/);
    info.set(m ? +m[1] : 1, { k: m ? +m[1] : 1, v, mv: pvs[0], pv: pvs, mate: sc[1] === "mate" ? +sc[2] : null }) };
  send(lim.nodes ? "go nodes " + lim.nodes : "go depth " + lim.depth);
  const best = await until((l) => l.startsWith("bestmove"), each);
  return { best: best.split(/\s+/)[1], lines: [...info.values()].sort((a, b) => a.k - b.k) };
}
const ok = (b, s, u) => { const f = C.parseSq(u.slice(0, 2)), t = C.parseSq(u.slice(2, 4)); return C.legal(b, s).some(([x, y]) => x === f && y === t) };

async function play(job) {
  const R = rng(job.seed); let b = C.parseFen(C.START), s = "r"; const seen = new Map(), hist = [];
  const mk0 = () => ({ cap: 0, top1: 0, srch: 0 }), ex = { r: mk0(), b: mk0() };
  const st = { r: { n: 0, chk: 0, cross: 0, press: 0, guard: 0, exchange: 0, sac: 0, style: 0, half: 0, fwd: 0, threat: 0, pawnMv: 0, sacAtk: 0, rep: 0, pawnHalf: 0 }, b: { n: 0, chk: 0, cross: 0, press: 0, guard: 0, exchange: 0, sac: 0, style: 0, half: 0, fwd: 0, threat: 0, pawnMv: 0, sacAtk: 0, rep: 0, pawnHalf: 0 } };
  let result = null, why = "", bad = 0, lastV = { r: 0, b: 0 };
  for (let ply = 0; ply < 300; ply++) {
    const L = C.legal(b, s); if (!L.length) { result = s === "r" ? "b" : "r"; why = "mate"; break }
    const key = C.fen(b, s); const c = (seen.get(key) || 0) + 1; seen.set(key, c); if (c >= 3) { result = "d"; why = "rep"; break }
    let mv = null;
    const ag = s === "r" ? job.a : job.b;
    if (ag && ag.book) { if (ply < BOOK_PLY) mv = SP.bookPick(mbook(ag.book), b, s, R) }
    else if (ply < job.openPly) mv = SP.bookPick(BOOK, b, s, R);
    let r = null;
    if (!mv) {
      const mpv = ag ? S2.mpvOf(job.lv) : (job.lv.multipv || 1);
      r = await search(b, s, job.lv, mpv);
      if (!r.lines.length) r.lines = [{ mv: r.best, v: 0, pv: [r.best], mate: null }];
      if (ag) { const p = S2.pick(r, job.lv, b, s, ag.style, ag.tune, R, seen); mv = p.mv; if (p.why === "style") st[s].style++ }
      else { if (!job.lv.margin || r.lines.length < 2) mv = r.best; else { const top = r.lines[0].v, cc = r.lines.filter((x) => x.v >= top - job.lv.margin); mv = cc[Math.floor(R() * cc.length)].mv } }
      lastV[s] = r.lines[0].v;
    }
    if (r && mv && ply >= job.openPly) { ex[s].srch++; if (mv === r.lines[0].mv) ex[s].top1++ }
    if (!mv || !ok(b, s, mv)) { mv = null; const r2 = await search(b, s, { depth: 6 }, 1); mv = r2.best }
    // 統計（走這步的這一方）
    if (ply >= job.openPly) { const line = (r && r.lines.find((x) => x.mv === mv)) || { mv, pv: [mv] }; const F = S2.feats(b, s, line, seen); const X = st[s]; X.n++; X.threat += Math.max(0, F.threat); X.pawnMv += F.pawnMv; X.sacAtk += F.sacAtk; X.rep += F.rep; X.chk += F.chk; X.cross += F.cross; X.press += Math.max(0, F.press); X.guard += Math.max(0, F.guard); X.exchange += F.exchange; X.sac += F.sac; X.fwd += F.fwd;
      let h = 0; for (let i = 0; i < 90; i++) { const p = b[i]; if (p && (s === "r") === (p === p.toUpperCase()) && "RNCP".includes(p.toUpperCase()) && S2.enemyHalf(s, i)) { h++; if (p.toUpperCase() === "P") X.pawnHalf++ } } X.half += h }
    const f = C.parseSq(mv.slice(0, 2)), t = C.parseSq(mv.slice(2, 4)); if (ply >= job.openPly && b[t]) ex[s].cap++; b = C.make(b, f, t); hist.push(mv); s = s === "r" ? "b" : "r";
    // 判定：雙方評分都很懸殊連續 8 手＝認輸
    if (Math.abs(lastV.r) > 900 && Math.abs(lastV.b) > 900 && Math.sign(lastV.r) === -Math.sign(lastV.b)) { if (++bad >= 8) { result = lastV.r > 0 ? "r" : "b"; why = "adj"; break } } else bad = 0;
    if (S2.majors(b) === 0 && ![...b].some((p) => p && "Pp".includes(p))) { result = "d"; why = "bare"; break }
  }
  if (!result) { result = "d"; why = "len" }
  return { id: job.id, result, why, plies: hist.length, st, ex, open: hist.slice(0, 6).join(" ") };
}
(async () => { await init(); process.on("message", async (job) => { try { process.send(await play(job)) } catch (e) { process.send({ id: job.id, err: String(e && e.stack || e) }) } }); process.send({ ready: true }) })();
