// 大師棋風（開發者 12/11 選單「開局庫＋權重＋逐步吻合度」）第 1 步：從公開比賽棋譜抽每位取材棋手的開局庫、擬合用局面。
// 用法：GAMES=<gmgames.json> MASTERS=<masters.json：[{id,src}]，src＝棋譜裡的棋手名> OUT=<輸出資料夾> node extract.js
// 取材對照只放在本機 MASTERS 檔（畫面、倉庫都不寫本名，開發者選單「虛構名號，不寫本名」）。
// 輸出：<OUT>/book-<id>.json（只收該棋手自己走的前 BOOK_PLY 手、局面出現 ≥ MIN_POS 次）、<OUT>/samples-<id>.jsonl（出庫後的中局局面＋他實際走的那步）、<OUT>/extract.json（盤數統計）
"use strict";
const fs = require("fs"), path = require("path");
const LAB = path.join(__dirname, "..", ".."), C = require([path.join(LAB, "site", "core.js"), path.join(LAB, "..", "..", "core.js")].find((f) => fs.existsSync(f)));
const BOOK_PLY = +process.env.BOOK_PLY || 20, MIN_POS = +process.env.MIN_POS || 2, NS = +process.env.NS || 3000, OUT = path.resolve(process.env.OUT || "out");
fs.mkdirSync(OUT, { recursive: true });
const G = JSON.parse(fs.readFileSync(process.env.GAMES, "utf8")).items, M = JSON.parse(fs.readFileSync(process.env.MASTERS, "utf8"));
function rng(seed) { let x = seed >>> 0 || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296 } }
const majors = (b) => { let n = 0; for (const p of b) if (p && "RNC".includes(p.toUpperCase())) n++; return n };
const sum = {};
for (const m of M) {
  const book = {}, samp = [], R = rng(12345 + m.id.charCodeAt(2) * 97); let games = 0, bad = 0, asRed = 0;
  for (const g of G) {
    const side = g.red === m.src ? "r" : g.black === m.src ? "b" : null; if (!side) continue;
    if (g.board || !g.lines || !g.lines[0]) continue;
    let b = C.parseFen(C.START), s = "r", ok = true; const mv = g.lines[0].moves || [];
    for (let i = 0; i < mv.length; i++) {
      const [f, t] = mv[i]; if (!C.legal(b, s).some(([x, y]) => x === f && y === t)) { ok = false; break }
      if (s === side) { const u = C.iccs(f, t), key = C.fen(b, s);
        if (i < BOOK_PLY) { const o = book[key] || (book[key] = {}); o[u] = (o[u] || 0) + 1 }
        else if (i <= 140 && majors(b) > 4 && !C.inCheck(b, s)) samp.push({ fen: key, s, mv: u, ply: i, y: g.year || 0 }) }
      b = C.make(b, f, t); s = s === "r" ? "b" : "r" }
    if (!ok) { bad++; continue } games++; if (side === "r") asRed++ }
  /* 開局庫：同一局面出現 ≥ MIN_POS 次才收；格式跟笑面掌櫃 xyc_book 一樣（STYLEPICK.bookParse 讀得懂） */
  const pos = {}; let np = 0, nm = 0;
  for (const [k, o] of Object.entries(book)) { const tot = Object.values(o).reduce((a, x) => a + x, 0); if (tot < MIN_POS) continue;
    pos[k] = Object.entries(o).sort((a, b) => b[1] - a[1]).map(([u, n]) => n > 1 ? u + ":" + n : u).join(","); np++; nm += Object.keys(o).length }
  fs.writeFileSync(path.join(OUT, `book-${m.id}.json`), JSON.stringify({ v: 1, id: m.id, maxPly: BOOK_PLY, minPos: MIN_POS, positions: np, moves: nm, pos }));
  for (let i = samp.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [samp[i], samp[j]] = [samp[j], samp[i]] }
  fs.writeFileSync(path.join(OUT, `samples-${m.id}.jsonl`), samp.slice(0, NS).map((x) => JSON.stringify(x)).join("\n") + "\n");
  sum[m.id] = { games, asRed, bad, bookPos: np, bookMoves: nm, samples: Math.min(NS, samp.length), allMid: samp.length };
  console.log(m.id, JSON.stringify(sum[m.id]));
}
fs.writeFileSync(path.join(OUT, "extract.json"), JSON.stringify(sum, null, 1));
