// 大師棋風第 5 步：把 calib-<級>.json 做成 KM_MST_TUNE（驗證得分 ≥ 0.44 才收）和量化比較表（Markdown）。
// 用法：OUT=<calib 輸出> FIT=<fit.json> BOOKS=<開局庫資料夾，檔名 <id>.json 或 book-<id>.json> node report.js > REPORT.md
"use strict";
const fs = require("fs"), path = require("path");
const OUT = path.resolve(process.env.OUT || "calib"), FIT = JSON.parse(fs.readFileSync(process.env.FIT, "utf8")), BOOKS = process.env.BOOKS && path.resolve(process.env.BOOKS);
const T = {}, agg = {}, base = { n: 0 }, lv = [];
const add = (o, p, w) => { for (const k of ["cap", "top1", "chk", "exchange", "pawnMv", "cross", "guard", "press", "threat", "sacAtk", "style"]) o[k] = (o[k] || 0) + (p[k] || 0) * w; o.n = (o.n || 0) + w };
for (let n = 10; n <= 16; n++) { const f = path.join(OUT, `calib-${n}.json`); if (!fs.existsSync(f)) continue; const r = JSON.parse(fs.readFileSync(f, "utf8")); lv.push(n); add(base, r.base.per, 1);
  for (const [id, m] of Object.entries(r.masters)) { const a = agg[id] || (agg[id] = { s: { n: 0 }, open: {}, score: [], lv: [] }); if (!m.chosen) { a.lv.push(n + "✗"); continue }
    (T[n] = T[n] || {})[id] = { k: m.chosen.k, gate: m.chosen.gate }; const v = m.tries[m.tries.length - 1]; add(a.s, v.per, 1); a.score.push(v.score); a.lv.push(n + "(k" + m.chosen.k + ")");
    for (const [o, c] of Object.entries(v.open)) { if (!o.startsWith("紅 ")) continue; const f1 = o.split(" ")[1]; a.open[f1] = (a.open[f1] || 0) + c } } }
const tune = "{" + Object.keys(T).map((n) => n + ":{" + Object.entries(T[n]).map(([id, t]) => `${id}:{k:${t.k},gate:${t.gate}}`).join(",") + "}").join(",") + "}";
const avg = (o, k) => (o[k] / Math.max(1, o.n)).toFixed(1), NM = { h2e2: "中炮", b2e2: "中炮(左)", c3c4: "仙人指路", g3g4: "仙人指路(右)", g0e2: "飛相", c0e2: "飛相(左)", b0c2: "起馬", h0g2: "起馬(右)", h2d2: "過宮炮", b2f2: "過宮炮(左)" };
const top = (o) => { const t = Object.values(o).reduce((a, x) => a + x, 0); return Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([u, c]) => `${NM[u] || u} ${Math.round(100 * c / t)}%`).join("、") };
/* App 那條路徑實際抽：STYLEPICK.bookPick（跟 App 同一份）＋Math.random 抽 2000 次紅方第一手 */
const LAB = path.join(__dirname, "..", ".."), C = require([path.join(LAB, "site", "core.js"), path.join(LAB, "..", "..", "core.js")].find((f) => fs.existsSync(f)));
const LOCAL = fs.readFileSync(path.join(LAB, "src", "local.js"), "utf8"), i0 = LOCAL.indexOf("/* STYLEPICK:BEGIN */"), i1 = LOCAL.indexOf("/* STYLEPICK:END */");
const SP = new Function("C", LOCAL.slice(i0, i1) + "/* STYLEPICK:END */\nreturn STYLEPICK(C);")(C);
const appFirst = (id) => { const f = BOOKS && [path.join(BOOKS, id + ".json"), path.join(BOOKS, "book-" + id + ".json")].find((x) => fs.existsSync(x)); if (!f) return ""; const B = SP.bookParse(JSON.parse(fs.readFileSync(f, "utf8"))), b = C.parseFen(C.START), o = {};
  for (let i = 0; i < 2000; i++) { const u = SP.bookPick(B, b, "r", Math.random); o[u] = (o[u] || 0) + 1 } return top(o) };
const bookFirst = (id) => { if (!BOOKS) return ""; const f = [path.join(BOOKS, id + ".json"), path.join(BOOKS, "book-" + id + ".json")].find((x) => fs.existsSync(x)); if (!f) return "";
  const s = JSON.parse(fs.readFileSync(f, "utf8")).pos["rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w"] || ""; const o = {}; for (const x of s.split(",")) { const [u, c] = x.split(":"); o[u] = +c || 1 } return top(o) };
const L = [];
L.push(`# 大師棋風量化報告`, ``, `KM_MST_TUNE＝${tune}`, ``, `校準級數：${lv.join("、")}；每格驗證 100 盤（紅黑各半）對同級預設。「預設」＝同級預設 vs 預設的基準。`, ``,
  `| 棋風 | 開局庫紅方第一手（棋譜） | App 抽 2000 次紅方第一手 | 吃子率% | 跟 Pikafish 最佳吻合% | 將軍% | 兌子% | 挺兵% | 過河% | 回防% | 捉無根子% | 換步% | 平均得分 | 級數（k） | 取材棋譜吻合% |`,
  `|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|`,
  `| 預設 | — | 照預設（不查大師開局庫） | ${avg(base, "cap")} | ${avg(base, "top1")} | ${avg(base, "chk")} | ${avg(base, "exchange")} | ${avg(base, "pawnMv")} | ${avg(base, "cross")} | ${avg(base, "guard")} | ${avg(base, "threat")} | 0 | — | — | — |`);
for (const id of Object.keys(FIT.masters)) { const a = agg[id]; if (!a) continue; const f = FIT.masters[id].stat;
  L.push(`| ${id} | ${bookFirst(id)} | ${appFirst(id)} | ${avg(a.s, "cap")} | ${avg(a.s, "top1")} | ${avg(a.s, "chk")} | ${avg(a.s, "exchange")} | ${avg(a.s, "pawnMv")} | ${avg(a.s, "cross")} | ${avg(a.s, "guard")} | ${avg(a.s, "threat")} | ${avg(a.s, "style")} | ${(a.score.reduce((x, y) => x + y, 0) / Math.max(1, a.score.length)).toFixed(3)} | ${a.lv.join(" ")} | ${(f.top1 * 100).toFixed(1)} |`) }
L.push(``, `擬合的權重（願意為該特徵讓幾分，厘兵）：`, ``, "```", ...Object.entries(FIT.masters).map(([id, m]) => id + " " + JSON.stringify(m.W) + " 門檻 " + m.gate), "```");
console.log(L.join("\n"));
