#!/usr/bin/env node
"use strict";
// 每日殘局的獨立網頁（12/10 下載量 PDCA v4，開發者選單選「做」）：App 的網址是 #/daily/日期，搜尋引擎只當成一頁。
// 這支照公開名冊 data/daily-roster.json 和題庫 data/canju/canju-set.json，每一天產生一頁 daily/YYYY-MM-DD.html（棋盤圖、題目、出處、開始解題），
// 另有目錄 daily/index.html 和網站地圖 sitemap.xml。頁面不放答案、提示、走法樹，也不放還沒到的日子。
// 同樣的輸入每次產生一模一樣的檔（發布守門可以重產比對）；不連網、不用裝套件。
//   node daily-pages.js --to 2026-12-10 --out <網站根目錄>     產生到那一天為止
//   node daily-pages.js --to 2026-12-10 --check <網站根目錄>   只比對，有缺、有多、不一樣就回 1
const fs = require("fs"), path = require("path");
const V = require("./verify-daily.js");

const SITE = "https://raysonchen2023-cloud.github.io/xiangqi-lab/", ISO = /^\d{4}-\d{2}-\d{2}$/;
const SLOT = { sip: "一口", cup: "一盞", pot: "一壺" }, WEEK = "日一二三四五六";
const PC = { K: "帥", A: "仕", B: "相", N: "傌", R: "俥", C: "炮", P: "兵", k: "將", a: "士", b: "象", n: "馬", r: "車", c: "砲", p: "卒" };
const CN = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];
const PLAY = "https://play.google.com/store/apps/details?id=com.raysonchen.xiangqiqianqiu&amp;referrer=utm_source%3Dweb%26utm_medium%3Ddaily_page%26utm_campaign%3Dpdca4";
const IOS = "https://apps.apple.com/tw/app/id6838687194?pt=129859185&amp;ct=daily_page&amp;mt=8";
const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const validDay = (k) => ISO.test(String(k)) && !isNaN(Date.parse(k + "T12:00:00Z")) && new Date(k + "T12:00:00Z").toISOString().slice(0, 10) === k;

/* FEN → [{p, x, y}]；十行、每行九格、棋子字母都要對，不對就丟錯，不畫半張棋盤 */
function parseFen(fen) {
  const rows = String(fen).split(" ")[0].split("/"), out = []; if (rows.length !== 10) throw new Error("FEN 不是十行：" + fen);
  rows.forEach((r, y) => { let x = 0; for (const c of r) { if (/[1-9]/.test(c)) x += +c; else { if (!PC[c]) throw new Error("FEN 有不認得的棋子 " + c + "：" + fen); out.push({ p: c, x, y }); x++ } } if (x !== 9) throw new Error("FEN 第 " + (y + 1) + " 行不是九格：" + fen) });
  return out;
}
function boardSvg(fen, label) {
  const G = 40, M = 30, X = (x) => M + x * G, Y = (y) => M + y * G, L = [], ln = (a, b, c, d) => L.push(`M${X(a)} ${Y(b)}L${X(c)} ${Y(d)}`);
  for (let y = 0; y < 10; y++) ln(0, y, 8, y);
  for (let x = 0; x < 9; x++) { if (x === 0 || x === 8) ln(x, 0, x, 9); else { ln(x, 0, x, 4); ln(x, 5, x, 9) } }
  for (const y of [0, 7]) { ln(3, y, 5, y + 2); ln(5, y, 3, y + 2) }
  const men = parseFen(fen).map(({ p, x, y }) => { const c = p === p.toUpperCase() ? "#b3261e" : "#1d1a16"; return `<g><circle cx="${X(x)}" cy="${Y(y)}" r="18" fill="#fff6e0" stroke="${c}" stroke-width="2"/><text x="${X(x)}" y="${Y(y) + 8}" fill="${c}">${PC[p]}</text></g>` }).join("");
  return `<svg viewBox="0 0 ${M * 2 + G * 8} ${M * 2 + G * 9}" role="img" aria-label="${esc(label)}"><rect width="100%" height="100%" rx="10" fill="#e9c98f"/><path d="${L.join("")}" stroke="#6b4a22" stroke-width="1.4" fill="none"/><g font-size="20" fill="#6b4a22" text-anchor="middle"><text x="${X(2)}" y="${Y(4.5) + 7}">楚河</text><text x="${X(6)}" y="${Y(4.5) + 7}">漢界</text></g><g font-size="23" font-weight="700" text-anchor="middle">${men}</g></svg>`;
}
/* 盤面文字：給讀螢幕的人和搜尋引擎，只列子力，不說怎麼走 */
function menText(fen) {
  const n = {}; for (const { p } of parseFen(fen)) n[p] = (n[p] || 0) + 1;
  const side = (s) => [...s].filter((p) => n[p]).map((p) => PC[p] + (n[p] > 1 ? "×" + n[p] : "")).join("、");
  return `紅方：${side("KRNCPAB")}；黑方：${side("krncpab")}`;
}
/* 題目說法：跟 App 的 cjTask 同一個意思；short 放標題 */
function taskOf(x) {
  const who = x.side === "b" ? "黑" : "紅", n = CN[x.n] || String(x.n);
  if (x.t === "古譜校錯") return { short: `${who}先・古譜校錯`, long: `輪到${who}方走。古譜在這裡走的一步，Pikafish 引擎認為可以更好。你找得到嗎？` };
  if (x.n === 1) return { short: `${who}先・一步定勝負`, long: `輪到${who}方走。只有一步能保住勝勢，找出來。` };
  const k = x.kill === "困斃" ? "困斃" : "殺"; return { short: `${who}先${n}步${k}`, long: k === "殺" ? `輪到${who}方走，${x.n} 步之內將死對方。` : `輪到${who}方走，${x.n} 步之內困斃對方，也就是讓對方沒有棋可走。` };
}
function srcOf(x) { const s = x.src || {}; return { name: (s.book ? `《${s.book}》` : "") + (s.title ? `〈${s.title}〉` : ""), meta: [s.no, s.era, s.by, s.part].filter(Boolean).join("・") } }
const CSS = `:root{--bg:#f7f2e8;--fg:#2a2118;--mut:#65584a;--card:#fffaf1;--line:#e0d3bd;--acc:#9b2c1f;color-scheme:light dark}@media (prefers-color-scheme:dark){:root{--bg:#17130f;--fg:#efe6d8;--mut:#b9ab96;--card:#221c16;--line:#3d3329;--acc:#f3957a}}*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--fg);font:16px/1.7 -apple-system,BlinkMacSystemFont,"PingFang TC","Noto Sans TC","Microsoft JhengHei",sans-serif;overflow-wrap:anywhere}main{max-width:560px;margin:0 auto;padding:20px 16px 48px}h1{font-size:1.5em;line-height:1.35;margin:.3em 0}h2{font-size:1.1em;margin:1.6em 0 .4em}a{color:var(--acc)}svg{display:block;width:100%;max-width:420px;height:auto;margin:14px auto}.mut{color:var(--mut);font-size:.92em}.go{display:flex;align-items:center;justify-content:center;min-height:52px;border-radius:14px;background:#9b2c1f;color:#fff;font-weight:700;font-size:1.1em;text-decoration:none;margin:14px 0}.row{display:flex;gap:10px;flex-wrap:wrap}.row a{display:inline-flex;align-items:center;min-height:44px;padding:0 14px;border:1px solid var(--line);border-radius:22px;background:var(--card);text-decoration:none}ul{list-style:none;padding:0}li a{display:block;min-height:44px;padding:9px 0;border-bottom:1px solid var(--line)}`;
function page({ url, title, desc, body }) {
  return `<!doctype html>\n<html lang="zh-Hant">\n<head>\n<meta charset="utf-8">\n<meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${esc(title)}</title>\n<meta name="description" content="${esc(desc)}">\n<link rel="canonical" href="${url}">\n<meta property="og:type" content="article"><meta property="og:site_name" content="象棋千秋"><meta property="og:locale" content="zh_TW"><meta property="og:url" content="${url}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${SITE}icon-512.png">\n<link rel="icon" href="../icon.svg">\n<style>${CSS}</style>\n</head>\n<body>\n<main>\n${body}\n<h2>下載象棋千秋</h2>\n<p>免費、沒有廣告。裝了 App，離線也能解題。</p>\n<p class="row"><a href="${IOS}" rel="noopener">App Store</a><a href="${PLAY}" rel="noopener">Google Play</a><a href="../">網頁版</a></p>\n</main>\n</body>\n</html>\n`;
}
function dayPage(d, x, prev, next) {
  const [k, no, slot] = d, t = taskOf(x), s = srcOf(x), date = k.replace(/-/g, "/"), w = WEEK[new Date(k + "T12:00:00Z").getUTCDay()], men = menText(x.fen), name = s.name || "象棋殘局";
  return page({
    url: `${SITE}daily/${k}.html`, title: `象棋殘局 ${t.short}｜${name}｜每日殘局 #${no}`, desc: `${date} 的每日象棋殘局：${t.long}出自${name}。打開就能解，不用安裝。`,
    body: `<p class="mut"><a href="./">每日殘局</a> #${no}・${date}（週${w}）・${SLOT[slot]}</p>\n<h1>${esc(t.short)}：${esc(name)}</h1>\n<p>${esc(t.long)}</p>\n${boardSvg(x.fen, `棋盤。${men}`)}\n<a class="go" href="../#/daily/${k}">開始解這一題</a>\n<p class="mut">${esc(men)}</p>\n<h2>出處</h2>\n<p>${esc(name)}${s.meta ? `（${esc(s.meta)}）` : ""}</p>\n<p class="row">${prev ? `<a href="${prev}.html">前一天</a>` : ""}${next ? `<a href="${next}.html">後一天</a>` : ""}<a href="./">全部題目</a></p>`,
  });
}
/* 回傳 Map：相對網站根目錄的路徑 → 內容 */
function build(bank, roster, to) {
  if (!validDay(to)) throw new Error("--to 要寫真的日期 YYYY-MM-DD：" + to);
  if (to < roster.epoch || to > roster.to) throw new Error(`--to 要在名冊範圍 ${roster.epoch}～${roster.to}：${to}`);
  const by = new Map(bank.items.map((x) => [x.id, x])), D = roster.days.filter((d) => d[0] <= to), out = new Map();
  for (const d of D) { const x = by.get(d[3]); if (!x) throw new Error(`${d[0]} 的題 ${d[3]} 不在題庫`); if (V.qHash(x) !== d[4]) throw new Error(`${d[0]} 的題面跟名冊的雜湊不同`) }
  D.forEach((d, i) => out.set(`daily/${d[0]}.html`, dayPage(d, by.get(d[3]), i ? D[i - 1][0] : "", i + 1 < D.length ? D[i + 1][0] : "")));
  const li = [...D].reverse().map((d) => { const x = by.get(d[3]); return `<li><a href="${d[0]}.html">#${d[1]}　${d[0].replace(/-/g, "/")}　${esc(taskOf(x).short)}　${esc(srcOf(x).name)}</a></li>` }).join("\n");
  out.set("daily/index.html", page({ url: SITE + "daily/", title: "每日象棋殘局：每天一題，打開就能解｜象棋千秋", desc: "每天一題象棋殘局，出自《適情雅趣》等古譜和大師實戰。打開就能解，不用安裝，免費、沒有廣告。", body: `<h1>每日象棋殘局</h1>\n<p>每天一題，大家解的都是同一題。題目出自古譜和大師實戰，打開就能解。</p>\n<a class="go" href="../#/daily">解今天的題</a>\n<h2>前面的題目</h2>\n<ul>\n${li}\n</ul>` }));
  const loc = [SITE, SITE + "daily/", ...D.map((d) => `${SITE}daily/${d[0]}.html`)];
  out.set("sitemap.xml", `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${loc.map((u) => `<url><loc>${u}</loc></url>`).join("\n")}\n</urlset>\n`);
  return out;
}
/* 跟網站根目錄比對：回傳問題清單（空的＝一模一樣） */
function check(out, root) {
  const bad = []; for (const [f, s] of out) { const p = path.join(root, f); if (!fs.existsSync(p)) bad.push("缺 " + f); else if (fs.readFileSync(p, "utf8") !== s) bad.push("不一樣 " + f) }
  const dir = path.join(root, "daily"); if (fs.existsSync(dir)) for (const f of fs.readdirSync(dir)) if (!out.has("daily/" + f)) bad.push("多出 daily/" + f);
  return bad;
}
module.exports = { SITE, build, check, parseFen, boardSvg, menText, taskOf, srcOf, dayPage };

if (require.main === module) {
  try {
    const a = process.argv.slice(2), opt = (n) => { const i = a.indexOf(n); return i < 0 ? "" : a[i + 1] || "" }, to = opt("--to"), dst = opt("--out"), chk = opt("--check");
    if (!to || !dst === !chk) throw new Error("用法：node daily-pages.js --to YYYY-MM-DD（--out 或 --check）<網站根目錄>");
    const data = V.findData(opt("--data")), rd = (f) => JSON.parse(fs.readFileSync(path.join(data, f), "utf8")), out = build(rd("canju/canju-set.json"), rd("daily-roster.json"), to);
    if (chk) { const bad = check(out, chk); for (const b of bad) console.log("✖ " + b); console.log(bad.length ? `✖ ${bad.length} 個不符` : `✔ ${out.size} 個檔都跟重產的一樣`); process.exitCode = bad.length ? 1 : 0 }
    else { for (const [f, s] of out) { const p = path.join(dst, f); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, s) } console.log(`✔ 寫好 ${out.size} 個檔（到 ${to}）`) }
  } catch (e) { console.log("✖ " + e.message); process.exitCode = 2 }
}
