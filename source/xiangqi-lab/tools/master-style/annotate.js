// 大師棋風第 2 步：每個擬合局面請原生 Pikafish 給 MultiPV 候選；取材棋手實際走的那步不在候選裡，再用 searchmoves 單獨算它。
// 用法：PIKAFISH=<原生執行檔> IN=<extract 的輸出資料夾> IDS=m01,m02 DEPTH=10 MPV=8 NW=8 node annotate.js   → <IN>/ann-<id>.jsonl
"use strict";
const { spawn } = require("child_process"), fs = require("fs"), path = require("path");
const IN = path.resolve(process.env.IN || "out"), DEPTH = +process.env.DEPTH || 10, MPV = +process.env.MPV || 8, NW = +process.env.NW || 8;
function engine() {
  const e = spawn(process.env.PIKAFISH, [], { cwd: path.dirname(process.env.PIKAFISH) }); let buf = "", ws = [];
  e.stdout.on("data", (d) => { buf += d; let i; while ((i = buf.indexOf("\n")) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); for (const w of ws.slice()) w(l) } });
  const send = (s) => e.stdin.write(s + "\n"), until = (p, each) => new Promise((r) => { const w = (l) => { if (each) each(l); if (p(l)) { ws = ws.filter((x) => x !== w); r(l) } }; ws.push(w) });
  async function go(fen, mpv, extra) { send("setoption name MultiPV value " + mpv); send("position fen " + fen + " - - 0 1"); const info = new Map();
    const each = (l) => { if (!l.startsWith("info ") || !l.includes(" pv ")) return; const m = l.match(/ multipv (\d+)/), sc = l.match(/ score (cp|mate) (-?\d+)/), pv = l.match(/ pv (.+)$/); if (!sc || !pv) return;
      let v = +sc[2]; if (sc[1] === "mate") v = v > 0 ? 30000 - v : -30000 - v; const p = pv[1].trim().split(/\s+/); info.set(m ? +m[1] : 1, { k: m ? +m[1] : 1, v, mv: p[0], pv: p.slice(0, 6), mate: sc[1] === "mate" ? +sc[2] : null }) };
    send("go depth " + DEPTH + (extra || "")); await until((l) => l.startsWith("bestmove"), each); return [...info.values()].sort((a, b) => a.k - b.k).map(({ k, ...x }) => x) }
  const ready = (async () => { send("uci"); await until((l) => l === "uciok"); send("setoption name Threads value 1"); send("setoption name Hash value 32"); send("isready"); await until((l) => l === "readyok") })();
  return { ready, go, kill: () => e.kill() };
}
(async () => {
  for (const id of (process.env.IDS || "").split(",").filter(Boolean)) {
    const S = fs.readFileSync(path.join(IN, `samples-${id}.jsonl`), "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l)), out = new Array(S.length);
    const E = []; for (let i = 0; i < NW; i++) E.push(engine()); await Promise.all(E.map((e) => e.ready));
    let next = 0; const t0 = Date.now();
    await Promise.all(E.map(async (e) => { while (next < S.length) { const i = next++, x = S[i]; const lines = await e.go(x.fen, MPV);
      let ml = lines.find((l) => l.mv === x.mv) || null; if (!ml) { const r = await e.go(x.fen, 1, " searchmoves " + x.mv); ml = r[0] || null }
      out[i] = { ...x, lines, ml } } }));
    E.forEach((e) => e.kill());
    fs.writeFileSync(path.join(IN, `ann-${id}.jsonl`), out.map((x) => JSON.stringify(x)).join("\n") + "\n");
    console.log(id, S.length, "局面", Math.round((Date.now() - t0) / 1000) + " 秒");
  }
  process.exit(0);
})();
