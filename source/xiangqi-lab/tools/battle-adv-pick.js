#!/usr/bin/env node
/* 古戰場改版第 2 期「優勢判勝」（規格「古戰場改版規格_4組_20261213」4.2、4.4、4.7）：中局候選局面篩選工具（12/13，iMac Claude 2）。
   不是測試、CI 不跑（要跑引擎、要讀大型棋譜）；產出放倉庫外（output/古戰場/中局候選/），之後挑進 battles3.json 的 advs 另開 PR。
   做法：
     ① 局面來源：名局棋譜（data/<書>.json，跟 m/10-db.js 棋譜庫讀同一份；主線＝lines[0]，board 為 null 就是開局盤面）。
        取第 FROM～TO 回合（預設 20～30；紅黑各走一步算一回合），預設只取輪紅走的局面（第 r 回合開始前＝走完 2(r−1) 手）。
     ② 先篩（不用引擎）：不在將軍中、子力差 ≤ MAXDIFF（俥 9、炮 4.5、傌 4、仕相 2、兵 1；預設 3 分）。
     ③ 引擎評分：App 自己的網頁版 Pikafish（engine/pikafish.js＋.wasm＋.nnue）在 Node 裡跑，Threads 1、Hash 16 MB、每次搜尋前 ucinewgame（可重現），
        固定深度 DEPTH（預設 10，跟規格裡裁判引擎同深度）；分數換成紅方視角 cp，殺棋算 ±30000。留 LO～HI（預設 −150～+150）。
     ④ 去重：同一盤只取一個局面（從中間回合往外試，第一個合格就收）；同一個 FEN（含輪誰走）只留第一個；同一對局（紅、黑、日期都一樣）跨書只算一次。
     ⑤ 每個局面記 fen（core.js 格式，只有盤面）、turn、出處、評分、子力差、標籤（剩哪些大子、過河兵、仕相全不全），方便之後跟戰役「道理」配對。
   用法：node source/xiangqi-lab/tools/battle-adv-pick.js --out <檔.json> [--books xuyinchuan,brilliant] [--gm <gmgames.json 路徑>]
           [--limit 每本最多幾盤] [--want 收滿幾個就停] [--depth 10] [--from 20] [--to 30] [--side r|b|both] [--lo -150] [--hi 150]
           [--maxdiff 3] [--tries 每盤最多評幾個局面，預設 4]
         md 報表寫在 --out 同名、副檔名換成 .md。gmgames.json 太大不在倉庫，要用 --gm 指定本機路徑（books 裡寫 gmgames 時才讀）。 */
"use strict";
const fs = require("fs"), path = require("path");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "core.js"))) || path.join(__dirname, "..", "site");
const C = require(path.join(SITE, "core.js"));

/* ---------- 純函式（單元測試用，不碰引擎） ---------- */
const VAL = { R: 9, C: 4.5, N: 4, A: 2, B: 2, P: 1, K: 0 };
/* 子力：{r,b} 各自加總（將帥不算） */
function material(board) {
  const m = { r: 0, b: 0 };
  for (const p of board) if (p) m[p === p.toUpperCase() ? "r" : "b"] += VAL[p.toUpperCase()] || 0;
  return m;
}
/* 子力差（紅減黑，正的是紅多） */
const matDiff = (board) => { const m = material(board); return m.r - m.b };
/* 回合切片：主線共 n 手，回傳要看的局面 [{ply,round,turn}]；第 r 回合開始前（輪紅）＝走完 2(r−1) 手，第 r 回合紅走完（輪黑）＝走完 2r−1 手。
   只收棋譜裡真的走得到的（ply ≤ n），而且之後至少還有一手（棋已經下完的終局不收）。 */
function roundSlice(n, { from = 20, to = 30, side = "r" } = {}) {
  const out = [];
  for (let r = from; r <= to; r++) {
    if (side === "r" || side === "both") out.push({ ply: 2 * (r - 1), round: r, turn: "r" });
    if (side === "b" || side === "both") out.push({ ply: 2 * r - 1, round: r, turn: "b" });
  }
  return out.filter((x) => x.ply < n);
}
/* 試的順序：從中間回合往外（同距離先早後晚），讓收進來的局面盡量落在中局正中 */
function tryOrder(list, from = 20, to = 30) {
  const mid = (from + to) / 2;
  return list.slice().sort((a, b) => Math.abs(a.round - mid) - Math.abs(b.round - mid) || a.ply - b.ply);
}
/* 引擎分數（輪走方觀點）換成紅方視角 cp；殺棋 mate=k（輪走方 k 步殺）→ ±(30000−|k|) */
function toRed(sc, turn) {
  if (!sc) return null;
  let v = sc.mate != null ? (sc.mate > 0 ? 30000 - sc.mate : -30000 - sc.mate) : sc.cp;
  if (v == null || !Number.isFinite(v)) return null;
  return turn === "b" ? -v : v;
}
const inRange = (v, lo = -150, hi = 150) => v != null && v >= lo && v <= hi;
/* 去重用的 FEN 鍵：盤面＋輪誰走 */
const fenKey = (board, turn) => C.fen(board, turn);
/* 同一對局的鍵（紅、黑、日期都有才算；不然用書＋id，不跨書合併） */
const gameKey = (it, book) => (it.red && it.black && it.date) ? `${it.red}|${it.black}|${String(it.date).replace(/[.\/]/g, "-")}` : `${book}|${it.id}`;
/* 標籤：剩哪些大子、過河兵、仕相全不全 */
function tagsOf(board) {
  const cnt = { r: {}, b: {} }, cross = { r: 0, b: 0 };
  board.forEach((p, i) => {
    if (!p) return;
    const s = p === p.toUpperCase() ? "r" : "b", T = p.toUpperCase();
    cnt[s][T] = (cnt[s][T] || 0) + 1;
    if (T === "P" && ((s === "r" && (i / 9 | 0) <= 4) || (s === "b" && (i / 9 | 0) >= 5))) cross[s]++;
  });
  const NM = { r: { R: "俥", N: "傌", C: "炮" }, b: { R: "車", N: "馬", C: "砲" } }, SD = { r: "紅", b: "黑" };
  const tags = [], big = {};
  for (const s of ["r", "b"]) {
    big[s] = ["R", "N", "C"].map((T) => (cnt[s][T] ? NM[s][T] + (cnt[s][T] > 1 ? cnt[s][T] : "") : "")).join("") || "無大子";
    if (!cnt[s].R) tags.push(SD[s] + "無車");
    else if (cnt[s].R === 2) tags.push(SD[s] + "雙車");
    if (cross[s]) tags.push(SD[s] + (s === "r" ? "過河兵" : "過河卒") + cross[s]);
    if ((cnt[s].A || 0) + (cnt[s].B || 0) < 4) tags.push(SD[s] + "仕相不全");
  }
  const totR = ["R", "N", "C"].reduce((a, T) => a + (cnt.r[T] || 0) + (cnt.b[T] || 0), 0);
  if (totR <= 6) tags.push("大子少");
  return { tags, big, cross, pieces: cnt };
}
/* 重播主線到第 ply 手；走法不合法（起點沒子、走錯方）丟例外 */
function replay(start, moves, ply) {
  let b = start.slice(), s = "r";
  for (let i = 0; i < ply; i++) {
    const [f, t] = moves[i] || [];
    const p = b[f];
    if (!p || (p === p.toUpperCase() ? "r" : "b") !== s) throw new Error(`第 ${i + 1} 手 ${f}-${t} 起點不是${s === "r" ? "紅" : "黑"}子`);
    b = C.make(b, f, t); s = s === "r" ? "b" : "r";
  }
  return { board: b, turn: s };
}
const startBoard = (it) => Array.isArray(it.board) && it.board.length === 90 ? it.board : C.parseFen(C.START);
const isStd = (b) => C.fen(b, "r") === C.fen(C.parseFen(C.START), "r");

/* 一盤棋：照 tryOrder 試最多 tries 個局面，第一個合格的收下。evalFn(board,turn) → Promise<{cp}|{mate}|null>（輪走方觀點）。
   R＝原因統計（局面層級），seen＝已收的 FEN。回傳收下的候選或 null。 */
async function pickGame(it, book, evalFn, o, R, seen) {
  const bump = (k) => { R[k] = (R[k] || 0) + 1 };
  const line = (it.lines || []).find((l) => l.parent == null) || (it.lines || [])[0];
  if (!line || !Array.isArray(line.moves)) { bump("沒有主線"); return null }
  const st = startBoard(it);
  if (!isStd(st)) { bump("不是從開局盤面開始"); return null }
  const list = tryOrder(roundSlice(line.moves.length, o), o.from, o.to);
  if (!list.length) { bump(`棋譜太短（不到第 ${o.from} 回合）`); return null }
  let tried = 0;
  for (const x of list) {
    if (tried >= o.tries) { bump("這盤試滿次數"); break }
    let P;
    try { P = replay(st, line.moves, x.ply) } catch (e) { bump("走法重播失敗"); return null }
    if (P.turn !== x.turn) { bump("輪走方對不上"); continue }
    if (C.inCheck(P.board, P.turn)) { bump("在將軍中"); continue }
    const d = matDiff(P.board);
    if (Math.abs(d) > o.maxdiff) { bump(`子力差超過 ${o.maxdiff}`); continue }
    const k = fenKey(P.board, P.turn);
    if (seen.has(k)) { bump("同一個 FEN 已收"); continue }
    tried++;
    const sc = await evalFn(P.board, P.turn);
    const v = toRed(sc, P.turn);
    if (v == null) { bump("引擎沒有結果"); continue }
    if (sc.mate != null) { bump("評出殺棋"); continue }
    if (!inRange(v, o.lo, o.hi)) { bump(v > o.hi ? `評分高於 +${o.hi}（紅優）` : `評分低於 ${o.lo}（黑優）`); continue }
    seen.add(k);
    const T = tagsOf(P.board);
    return {
      fen: C.fen(P.board, P.turn).split(" ")[0], turn: P.turn, cp: v, diff: d,
      src: { book, bookName: o.bookNames[book] || book, id: it.id, red: it.red || "", black: it.black || "", year: it.year || null, date: it.date || "", event: it.event || "", title: it.title || it.name || "", round: x.round, ply: x.ply, result: it.result || "", open: it.open || "" },
      big: T.big, tags: T.tags,
    };
  }
  return null;
}
/* 多本書：items 照書序排好；gseen＝對局去重（跨書），R＝局面層級原因，G＝盤層級統計 */
async function run(books, evalFn, o) {
  const R = {}, G = { 掃描盤數: 0, 收下: 0, 同一對局已收: 0, 沒收: 0 }, seen = new Set(), gseen = new Set(), out = [], perBook = {};
  for (const { book, items } of books) {
    perBook[book] = { 掃描: 0, 收下: 0 };
    let n = 0;
    for (const it of items) {
      if (o.want && out.length >= o.want) break;
      if (o.limit && n >= o.limit) break;
      n++; G.掃描盤數++; perBook[book].掃描++;
      const gk = gameKey(it, book);
      if (gseen.has(gk)) { G.同一對局已收++; continue }
      const c = await pickGame(it, book, evalFn, o, R, seen);
      if (c) { gseen.add(gk); out.push(c); G.收下++; perBook[book].收下++ } else G.沒收++;
    }
  }
  return { out, R, G, perBook };
}
/* 評分分布（每 50 cp 一格） */
function histogram(vals, lo = -150, hi = 150, step = 50) {
  const h = [];
  for (let a = lo; a < hi; a += step) h.push({ a, b: a + step, n: vals.filter((v) => v >= a && (a + step >= hi ? v <= hi : v < a + step)).length });
  return h;
}

/* ---------- 引擎（App 網頁版 Pikafish 在 Node 裡跑；照 gate-siege-sim.js 的 newEngine） ---------- */
async function newEngine() {
  const EDIR = path.join(SITE, "engine");
  const PM = require(path.join(EDIR, "pikafish.js")), NNUE = fs.readFileSync(path.join(EDIR, "pikafish.nnue"));
  let waiters = [];
  const onLine = (l) => { for (const w of waiters.slice()) w(l) };
  const mod = await PM({ arguments: [], locateFile: (f) => path.join(EDIR, f), mainScriptUrlOrBlob: path.join(EDIR, "pikafish.js"), print: onLine, printErr: () => {}, preRun: [(m) => m.FS.writeFile("/pikafish.nnue", NNUE)] });
  const send = (c) => mod.ccall("uci_command", null, ["string"], [c]);
  const until = (pred, each) => new Promise((res) => { const w = (l) => { if (each) each(l); if (pred(l)) { waiters = waiters.filter((x) => x !== w); res(l) } }; waiters.push(w) });
  const ask = (c, pred, each) => { const p = until(pred, each); send(c); return p };
  await ask("uci", (l) => l === "uciok"); send("setoption name Threads value 1"); send("setoption name Hash value 16"); await ask("isready", (l) => l === "readyok");
  async function evalPos(board, turn, depth) {
    send("ucinewgame"); await ask("isready", (l) => l === "readyok");
    send("position fen " + C.fen(board, turn) + " - - 0 1");
    let sc = null;
    await ask("go depth " + depth, (l) => l.startsWith("bestmove"), (l) => {
      if (!l.startsWith("info ") || !l.includes(" pv ") || /\b(?:lowerbound|upperbound)\b/.test(l)) return;
      const m = l.match(/ score (cp|mate) (-?\d+)/); if (m) sc = m[1] === "mate" ? { mate: +m[2] } : { cp: +m[2] };
    });
    return sc;
  }
  return { evalPos, close() { try { send("quit") } catch (e) {} } };
}

/* ---------- 報表 ---------- */
function report(res, o, meta) {
  const vals = res.out.map((c) => c.cp), L = [];
  L.push("# 古戰場「優勢判勝」中局候選局面篩選報表", "");
  L.push(`- 產生時間（臺灣）：${meta.time}`, `- 工具：source/xiangqi-lab/tools/battle-adv-pick.js（提交 ${meta.commit}）`, `- 引擎：${meta.engine}`);
  L.push(`- 條件：第 ${o.from}～${o.to} 回合、輪${o.side === "r" ? "紅" : o.side === "b" ? "黑" : "紅黑皆可"}走、不在將軍中、子力差 ≤ ${o.maxdiff}、深度 ${o.depth}、紅方視角 ${o.lo}～+${o.hi} cp；每盤最多評 ${o.tries} 個局面、每盤只取一個`);
  L.push(`- 跑了 ${meta.sec} 秒，引擎評了 ${meta.evals} 次`, "");
  L.push("## 總數", "", "| 項目 | 數量 |", "| --- | ---: |");
  for (const [k, v] of Object.entries(res.G)) L.push(`| ${k} | ${v} |`);
  L.push(`| 留下的候選局面 | ${res.out.length} |`, "");
  L.push("## 各書", "", "| 書 | 掃描盤數 | 收下 |", "| --- | ---: | ---: |");
  for (const [k, v] of Object.entries(res.perBook)) L.push(`| ${o.bookNames[k] || k}（${k}） | ${v.掃描} | ${v.收下} |`);
  L.push("", "## 篩掉的原因（局面層級，一盤可能篩掉好幾個局面）", "", "| 原因 | 次數 |", "| --- | ---: |");
  for (const [k, v] of Object.entries(res.R).sort((a, b) => b[1] - a[1])) L.push(`| ${k} | ${v} |`);
  L.push("", "## 留下的局面評分分布（紅方視角 cp）", "", "| 區間 | 個數 |", "| --- | ---: |");
  for (const h of histogram(vals, o.lo, o.hi)) L.push(`| ${h.a}～${h.b} | ${h.n} |`);
  if (vals.length) { const s = vals.slice().sort((a, b) => a - b); L.push("", `平均 ${(vals.reduce((a, b) => a + b, 0) / vals.length).toFixed(1)}、中位數 ${s[s.length >> 1]}、最小 ${s[0]}、最大 ${s[s.length - 1]}`) }
  const tc = {}; for (const c of res.out) for (const t of c.tags) tc[t] = (tc[t] || 0) + 1;
  L.push("", "## 標籤統計", "", "| 標籤 | 個數 |", "| --- | ---: |");
  for (const [k, v] of Object.entries(tc).sort((a, b) => b[1] - a[1])) L.push(`| ${k} | ${v} |`);
  L.push("", "## 候選清單", "", "| # | 出處 | 回合 | 輪 | 評分 | 子力差 | 紅大子 | 黑大子 | 標籤 |", "| ---: | --- | ---: | --- | ---: | ---: | --- | --- | --- |");
  res.out.forEach((c, i) => L.push(`| ${i + 1} | ${c.src.bookName} ${c.src.id}：${c.src.red || "?"} 對 ${c.src.black || "?"}${c.src.year ? "（" + c.src.year + "）" : ""} | ${c.src.round} | ${c.turn === "r" ? "紅" : "黑"} | ${c.cp} | ${c.diff} | ${c.big.r} | ${c.big.b} | ${c.tags.join("、")} |`));
  L.push("", "說明：評分只是深度 " + o.depth + " 的快評；要放進 battles3.json 前，照規格 4.7 再用本機引擎實跑複核並跑對手自弈通過率。");
  return L.join("\n") + "\n";
}

/* ---------- 主程式 ---------- */
async function main() {
  const A = process.argv.slice(2), arg = (k, d) => { const i = A.indexOf(k); return i >= 0 ? A[i + 1] : d };
  const OUT = arg("--out", null);
  if (!OUT) { console.log("用法：node battle-adv-pick.js --out <檔.json> [--books xuyinchuan,brilliant] [--gm gmgames.json] [--limit N] [--want N] [--depth 10]"); process.exit(2) }
  const o = { from: +arg("--from", 20), to: +arg("--to", 30), side: arg("--side", "r"), lo: +arg("--lo", -150), hi: +arg("--hi", 150), maxdiff: +arg("--maxdiff", 3), depth: +arg("--depth", 10), tries: +arg("--tries", 4), limit: +arg("--limit", 0), want: +arg("--want", 0) };
  const BK = String(arg("--books", "xuyinchuan,brilliant")).split(",").filter(Boolean), GM = arg("--gm", null);
  let names = {}; try { for (const b of JSON.parse(fs.readFileSync(path.join(SITE, "data", "books.json"), "utf8"))) names[b.key] = b.name } catch (e) {}
  o.bookNames = names;
  const books = [];
  for (const k of BK) {
    const f = k === "gmgames" ? GM : path.join(SITE, "data", k + ".json");
    if (!f || !fs.existsSync(f)) { console.log(`✘ 找不到 ${k} 的棋譜檔${k === "gmgames" ? "（用 --gm 指定本機路徑）" : "：" + f}`); process.exit(1) }
    books.push({ book: k, items: JSON.parse(fs.readFileSync(f, "utf8")).items });
  }
  const t0 = Date.now(), E = await newEngine();
  let evals = 0;
  const evalFn = (b, s) => { evals++; if (evals % 100 === 0) process.stdout.write(`… 已評 ${evals} 次\n`); return E.evalPos(b, s, o.depth) };
  const res = await run(books, evalFn, o);
  E.close();
  const sec = ((Date.now() - t0) / 1000).toFixed(1);
  let commit = "?"; try { commit = require("child_process").execSync("git rev-parse --short HEAD", { cwd: __dirname }).toString().trim() } catch (e) {}
  const time = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 16).replace("T", " ");
  const meta = { time, commit, sec, evals, engine: `App 網頁版 Pikafish（engine/pikafish.wasm＋.nnue）在 Node ${process.version} 裡跑，Threads 1、Hash 16 MB、每次 ucinewgame` };
  fs.mkdirSync(path.dirname(path.resolve(OUT)), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify({ made: time, tool: "battle-adv-pick.js@" + commit, opts: Object.assign({}, o, { bookNames: undefined, books: BK }), stats: { games: res.G, reasons: res.R, perBook: res.perBook }, items: res.out }, null, 1) + "\n");
  const MD = OUT.replace(/\.json$/i, "") + ".md";
  fs.writeFileSync(MD, report(res, o, meta));
  console.log(`掃 ${res.G.掃描盤數} 盤、收下 ${res.out.length} 個；評 ${evals} 次、${sec} 秒\n→ ${OUT}\n→ ${MD}`);
  process.exit(0);   /* wasm 執行緒不會自己結束 */
}

module.exports = { VAL, material, matDiff, roundSlice, tryOrder, toRed, inRange, fenKey, gameKey, tagsOf, replay, pickGame, run, histogram };
if (require.main === module) main().catch((e) => { console.log("✘ " + (e && e.stack || e)); process.exit(1) });
