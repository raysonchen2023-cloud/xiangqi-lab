// W256（開發者 11/29 iPhone 回報「修正排版，字被蓋掉了」）：我的戰績「書院朱紅榜」總覽板右半邊，段位底下的「再 N 分升」和朱線被經典版夜景圖的卷軸架壓住。
// 四張圖只有 stat_night_classic.webp 在榜面下半中間畫了一座卷軸架；用這張圖時 07z2 jz2BoardSVG 把段位整組往上收，其他三張照原本位置。
// 卷軸架位置是 Windows Claude 1 11/29 從 art/statmap/stat_night_classic.webp（768×1376）量的：架子 x 262～507、架頂 y 約 525（圖像素），
// 換成榜面 SVG 座標（榜面 JZ2_BOARD=[92,352,615,602]，SVG 523×250，1:1）＝x 170～415、架頂 y 173。這組數字寫死在測試裡，當獨立的對照資料。
// 不開瀏覽器：07z2 在 vm 跑。用法 node --test xiangqi-lab/tools/test-w256-stat-rack-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const JZ = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07z2-statmap.js"), "utf8").replace(/\r\n/g, "\n");
const RACK = { x0: 170, x1: 415, top: 173 };
const R = { rank: "新手", pts: 0, w: 0, l: 0, d: 0, lo: 0, hi: 50, next: "入門1", toNext: 50 };

function load(src) {
  const ctx = vm.createContext({ Math, Object, String, JSON, esc: s => String(s) });
  vm.runInContext(src || JZ, ctx);
  return ctx;
}
/* 從 SVG 抓段位那組（右半邊 x≥250 的文字、朱線、朱印）的 y */
function parts(svg) {
  const T = [...svg.matchAll(/<text x="([\d.]+)" y="([\d.]+)"[^>]*font-size="(\d+)"[^>]*>([^<]*)<\/text>/g)].map(m => ({ x: +m[1], y: +m[2], fs: +m[3], t: m[4] })).filter(o => o.x >= 250);
  const L = [...svg.matchAll(/<line x1="([\d.]+)" y1="([\d.]+)" x2="([\d.]+)" y2="([\d.]+)"[^>]*stroke-width="5"/g)].map(m => ({ x1: +m[1], y: +m[2], x2: +m[3] }));
  const S = (svg.match(/<rect x="([\d.]+)" y="([\d.]+)" width="40" height="40"/) || []).slice(1).map(Number);
  return { T, L, S };
}

test("有卷軸架的經典版夜景：段位、分數、「再 N 分升」、朱線、朱印都在架頂上方，跟架子不重疊", () => {
  const svg = vm.runInContext("jz2BoardSVG", load())(R, "線上段位", null, null, true), { T, L, S } = parts(svg);
  const nx = T.find(o => /再 50 分升/.test(o.t)); assert.ok(nx, "要有「再 50 分升」那行");
  for (const o of T) assert.ok(o.y + 3 <= RACK.top - 6, `「${o.t}」底部 ${o.y + 3} 要在架頂 ${RACK.top} 上方留空`);
  assert.equal(L.length, 2, "朱線兩條（底線＋進度）");
  for (const l of L) { assert.ok(l.x1 < RACK.x1 && l.x2 > RACK.x0, "朱線橫跨架子的 x 範圍，所以 y 一定要在架頂上方"); assert.ok(l.y + 2.5 <= RACK.top - 5, `朱線 y ${l.y} 要在架頂上方`) }
  assert.ok(S.length === 2 && S[1] + 40 <= RACK.top, "朱印也在架頂上方");
  const pts = T.find(o => /分・/.test(o.t)); assert.ok(pts.y < nx.y && nx.y < L[0].y, "順序照舊：分數 → 再 N 分升 → 朱線");
});

test("沒有架子的三張圖：位置跟原本完全一樣（標題 58、大字 132、分數 166、再 N 分升 212、朱線 224）", () => {
  const svg = vm.runInContext("jz2BoardSVG", load())(R, "線上段位", null, null, false), { T, L } = parts(svg);
  const y = t => T.find(o => o.t.includes(t)).y;
  assert.equal(y("線上段位"), 58); assert.equal(y("新手"), 132); assert.equal(y("分・"), 166); assert.equal(y("再 50 分升"), 212);
  assert.deepEqual(L.map(l => l.y), [224, 224]);
  assert.match(svg, /font-size="58" font-weight="900"/, "段位大字照舊 58");
});

test("判斷用哪張圖：只有原圖 stat_night_classic.webp 算有架子；日間經典、非經典、iPad 橫式 _l1610 都不算", () => {
  const rk = vm.runInContext("jz2Rack", load());
  const P = src => ({ querySelector: s => s === "img" ? { getAttribute: () => src } : null });
  assert.equal(rk(P("https://x/data/statmap/stat_night_classic.webp?v=2400")), true);
  for (const s of ["data/statmap/stat_night.webp?v=2400", "data/statmap/stat_day_classic.webp?v=2400", "data/statmap/stat_day.webp", "data/statmap/stat_night_classic_l1610.webp"]) assert.equal(rk(P(s)), false, s);
  assert.equal(rk({ querySelector: () => null }), false); assert.equal(rk(null), false);
});

test("改壞驗證：上移那組座標改回原本的值，「有架子」那一項就抓得到", () => {
  const bad = JZ.replace(/JZ2_YR=\{[^}]*\}/, "JZ2_YR={lab:58,rk:132,fs:58,seal:92,pts:166,nx:212,ln:224}");
  assert.notEqual(bad, JZ, "替換要真的有改到");
  const svg = vm.runInContext("jz2BoardSVG", load(bad))(R, "線上段位", null, null, true), { T, L } = parts(svg);
  const hit = T.some(o => o.y + 3 > RACK.top - 6) || L.some(l => l.y + 2.5 > RACK.top - 5);
  assert.ok(hit, "改壞後字或朱線會壓到架子");
});

test("〔原始碼〕paint 每次照當下的圖判斷（換日夜、換經典版、iPad 換圖時 07sw 叫 apply 也會重算）", () => {
  assert.match(JZ, /jz2BoardSVG\(R,lab,A,pk,jz2Rack\(P\)\)/);
});
