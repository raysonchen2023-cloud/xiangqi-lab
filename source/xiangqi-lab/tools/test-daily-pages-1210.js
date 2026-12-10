// 12/10 下載量 PDCA v4：每日殘局獨立網頁（tools/daily-pages.js）與 sw.js 放行。
// 驗：①頁數、日期、連結、網站地圖 ②不放答案、不放未來的題 ③棋盤圖的棋子跟 FEN 逐顆一樣 ④同樣輸入重產一致、--check 抓得到缺、多、改 ⑤壞輸入會停 ⑥sw.js 不把這些頁換成 App ⑦改壞驗證
// 用法：node source/run-tests.js test-daily-pages-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), vm = require("vm");
const P = require("./daily-pages.js"), V = require("./verify-daily.js");
const DATA = V.findData(), rd = (f) => JSON.parse(fs.readFileSync(path.join(DATA, f), "utf8")), BANK = rd("canju/canju-set.json"), ROS = rd("daily-roster.json"), BY = new Map(BANK.items.map((x) => [x.id, x]));
const SW = fs.readFileSync(path.join(__dirname, "..", "src", "sw.js"), "utf8"), TO = "2026-12-10", clone = (o) => JSON.parse(JSON.stringify(o));
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞的目標要剛好出現一次：" + a); return s.replace(a, () => b) };

function chkPages(out) {
  const D = ROS.days.filter((d) => d[0] <= TO); assert.equal(D.length, 28); assert.equal(out.size, D.length + 2, "每天一頁＋目錄＋網站地圖");
  const map = [...out.get("sitemap.xml").matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]); assert.deepEqual(map, [P.SITE, P.SITE + "daily/", ...D.map((d) => `${P.SITE}daily/${d[0]}.html`)], "網站地圖");
  const titles = new Set();
  for (const [f, s] of out) for (const m of s.matchAll(/\d{4}[-/]\d{2}[-/]\d{2}/g)) assert.ok(m[0].replace(/\//g, "-") <= TO, `${f} 不能出現還沒到的日子 ${m[0]}`);
  for (const d of D) {
    const h = out.get(`daily/${d[0]}.html`), x = BY.get(d[3]); assert.ok(h, "缺 " + d[0]); titles.add(h.match(/<title>([^<]+)/)[1]);
    assert.ok(h.includes(`href="../#/daily/${d[0]}"`), "開始解題要連到同一天"); assert.ok(h.includes(`<link rel="canonical" href="${P.SITE}daily/${d[0]}.html">`)); assert.ok(h.includes("#" + d[1] + "・"), "編號");
    for (const u of h.matchAll(/href="(\d{4}-\d{2}-\d{2}\.html)"/g)) assert.ok(out.has("daily/" + u[1]), "前後一天的連結要真的有頁");
    chkNoAnswer(h, x, d[0]); chkBoard(h, x);
  }
  assert.equal(titles.size, D.length, "每頁標題都不同");
}
function chkNoAnswer(h, x, k) {
  for (const mv of x.line || []) assert.ok(!h.includes(mv), `${k} 不能有答案 ${mv}`);
  for (const t of [x.cmt, x.plain, x.note, ...(x.hint || [])]) if (t) assert.ok(!h.includes(t), `${k} 不能有提示或講解`);
}
/* 從 SVG 的座標反推棋子位置，跟另外寫的 FEN 展開比 */
function chkBoard(h, x) {
  const NAME = { 帥: "K", 仕: "A", 相: "B", 傌: "N", 俥: "R", 炮: "C", 兵: "P", 將: "k", 士: "a", 象: "b", 馬: "n", 車: "r", 砲: "c", 卒: "p" };
  const got = [...h.matchAll(/<circle cx="(\d+)" cy="(\d+)"[^>]*stroke="([^"]+)"[^>]*\/><text[^>]*>(.)<\/text>/g)].map((m) => { const p = NAME[m[4]]; assert.equal(m[3] === "#b3261e", p === p.toUpperCase(), "紅黑顏色"); return `${p}${(m[1] - 30) / 40},${(m[2] - 30) / 40}` }).sort();
  const want = []; x.fen.split(" ")[0].split("/").forEach((r, y) => [...r.replace(/\d/g, (n) => ".".repeat(+n))].forEach((c, i) => { if (c !== ".") want.push(`${c}${i},${y}`) }));
  assert.deepEqual(got, want.sort(), x.id + " 的棋盤要跟 FEN 一樣");
}
/* 真的跑 sw.js 的 fetch 監聽：有沒有接手（respondWith） */
function swTakes(src, p) {
  const L = {}, loc = new URL("https://raysonchen2023-cloud.github.io/xiangqi-lab/sw.js"); let took = false;
  const c = { self: { location: loc, addEventListener: (n, f) => { L[n] = f }, clients: {} }, URL, Response, Headers, Request, caches: { open: async () => ({ match: async () => new Response("APP") }) }, fetch: async () => new Response("NET"), Date, Promise, Map, Set, setTimeout, clearTimeout, AbortController, location: loc, console };
  vm.createContext(c); vm.runInContext(src, c); const url = "https://raysonchen2023-cloud.github.io/xiangqi-lab/" + p;
  L.fetch({ request: { url, method: "GET", mode: "navigate", headers: new Headers(), cache: "default" }, respondWith: (r) => { took = true; Promise.resolve(r).catch(() => {}) }, waitUntil() {} }); return took;
}
function chkSw(src) {
  for (const p of ["daily/", "daily", "daily/index.html", "daily/2026-12-10.html"]) assert.equal(swTakes(src, p), false, p + " 要直接問網路");
  for (const p of ["", "index.html", "daily/x.js", "dailyx"]) assert.equal(swTakes(src, p), true, (p || "首頁") + " 照舊由 sw 接手");
}

test("〔行為〕到 12/10：28 天每天一頁、目錄、網站地圖；沒有答案和未來的題；棋盤跟 FEN 一樣", () => chkPages(P.build(BANK, ROS, TO)));
test("〔行為〕名冊裡每一題都做得出頁面，不會有 undefined", () => {
  for (const id of new Set(ROS.days.map((d) => d[3]))) { const x = BY.get(id), d = ROS.days.find((q) => q[3] === id), h = P.dayPage(d, x, "", ""); assert.doesNotMatch(h, /undefined|null|NaN/, id); chkNoAnswer(h, x, id); chkBoard(h, x) }
});
test("〔行為〕重產一致；--check 抓得到缺檔、多檔、被改", () => {
  const a = P.build(BANK, ROS, TO), b = P.build(clone(BANK), clone(ROS), TO); assert.deepEqual([...a], [...b]);
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xq-daily-"));
  try {
    for (const [f, s] of a) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s) }
    assert.deepEqual(P.check(a, dir), []);
    fs.appendFileSync(path.join(dir, "sitemap.xml"), " "); fs.unlinkSync(path.join(dir, "daily/2026-12-01.html")); fs.writeFileSync(path.join(dir, "daily/2026-12-11.html"), "x");
    assert.deepEqual(P.check(a, dir).sort(), ["不一樣 sitemap.xml", "多出 daily/2026-12-11.html", "缺 daily/2026-12-01.html"].sort());
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
});
test("〔行為〕壞輸入會停：日期不對、超出名冊、題面被改、FEN 壞掉", () => {
  for (const t of ["", "2026-02-30", "2026-12-1", "2026-11-12", "2030-01-01"]) assert.throws(() => P.build(BANK, ROS, t), /--to/, t);
  const b = clone(BANK), x = b.items.find((q) => q.id === ROS.days[0][3]); x.n++; assert.throws(() => P.build(b, ROS, TO), /雜湊/);
  for (const f of ["9/9", "8/9/9/9/9/9/9/9/9/9", "x8/9/9/9/9/9/9/9/9/9"]) assert.throws(() => P.parseFen(f), /FEN/);
});
test("〔行為〕sw.js：每日殘局網頁直接問網路，App 頁面照舊", () => chkSw(SW));
test("〔行為〕改壞驗證：每一種都要抓到", () => {
  const src = fs.readFileSync(path.join(__dirname, "daily-pages.js"), "utf8").replace(/^#!.*\n/, "");
  const run = (s) => { const m = { exports: {} }; new Function("require", "module", "process", s)((n) => n === "./verify-daily.js" ? V : require(n), m, process); return m.exports.build(BANK, ROS, TO) };
  chkPages(run(src));   /* 對照組 */
  const bad = [
    ["多放一天", () => chkPages(run(swap(src, "roster.days.filter((d) => d[0] <= to)", "roster.days.filter((d, i) => i <= 28)")))],
    ["放了講解", () => chkPages(run(swap(src, "<h2>出處</h2>\\n<p>${esc(name)}", "<h2>出處</h2>\\n<p>${esc(x.cmt)}${esc(x.plain)}${esc(name)}")))],
    ["放了答案", () => chkPages(run(swap(src, "<h2>出處</h2>\\n<p>${esc(name)}", "<h2>出處</h2>\\n<p>${x.line.join()}${esc(name)}")))],
    ["棋盤左右顛倒", () => chkPages(run(swap(src, "out.push({ p: c, x, y })", "out.push({ p: c, x: 8 - x, y })")))],
    ["開始解題連到今天", () => chkPages(run(swap(src, 'href="../#/daily/${k}"', 'href="../#/daily"')))],
    ["sw 沒放行", () => chkSw(swap(SW, "if(/^daily(", "if(/^dailyzz("))],
    ["sw 放行太寬", () => chkSw(swap(SW, "(index\\.html|\\d{4}-\\d{2}-\\d{2}\\.html)?)?$/.test(rel)", ".*)?/.test(rel)"))],
  ];
  for (const [n, f] of bad) assert.throws(f, (e) => { assert.equal(e.code, "ERR_ASSERTION", n + " 要是檢查抓到的：" + e.message); assert.doesNotMatch(e.message, /改壞的目標/); console.log(`  改壞「${n}」→ 抓到：${e.message.split("\n")[0].slice(0, 70)}`); return true }, "沒抓到：" + n);
});
