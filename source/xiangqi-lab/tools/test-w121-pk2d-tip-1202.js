/* 12/2 W121-④（真人視角第二輪附註）：3D 點錯棋子時冒出的「先點你的棋子…」提示（.pk2d-tip，5 秒），會壓到旁邊的按鈕。
   從 m.css、park3d.js、06-cpu.js 的實際數字算每個元件在 3D 畫面框（#bbox）裡的位置：
     - 直向窄螢幕（寬 325 以下）：提示右緣到 270px，壓到右下 ＋／－ 的點選範圍；280 寬（摺疊機外螢幕）整顆 ＋ 被蓋住。
     - 橫向矮螢幕（高 ≤600）：「▦ 平面棋盤」在左上，提示卻留在左下、箭頭朝下、字寫「按下面」。
     - 黑洞、十三星系等大棋盤：提示還在時點到自己的棋子，搖桿（.gpad）出來就被提示蓋住。
   修法：提示讓開右邊那一排；橫向改到按鈕正下方、箭頭朝上、字寫「按上面」；選到棋子就收掉提示。
   用法：node source/run-tests.js test-w121-pk2d-tip-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const LAB = path.join(__dirname, ".."), DB = path.join(LAB, "..", "xiangqi-db"), M = path.join(DB, "m");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const CPU = rd(path.join(M, "06-cpu.js")), CSS0 = rd(path.join(DB, "m.css")), I18 = rd(path.join(M, "07i18n.js"));
const P3F = path.join(LAB, "src/park3d.js"), P3 = fs.existsSync(P3F) ? rd(P3F) : "";
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a.slice(0, 40)); return s.slice(i, j) };

/* ---------- 迷你 CSS：照順序疊規則，只認這裡用到的媒體條件和選擇器 ---------- */
function rules(css) {
  const s = css.replace(/\/\*[\s\S]*?\*\//g, ""), out = [];
  const walk = (t, media) => {
    let i = 0;
    for (;;) {
      const o = t.indexOf("{", i); if (o < 0) return;
      const head = t.slice(i, o).trim(); let d = 1, j = o + 1;
      for (; j < t.length && d; j++) { if (t[j] === "{") d++; else if (t[j] === "}") d-- }
      const body = t.slice(o + 1, j - 1);
      if (/^@media/.test(head)) walk(body, media.concat(head)); else if (!/^@/.test(head)) for (const q of head.split(",")) out.push({ sel: q.trim(), media, body });
      i = j;
    }
  };
  walk(s, []); return out;
}
const SHORT = "@media (orientation:landscape) and (max-height:600px)";
const CACHE = new Map();
function style(css, cls, { land, bhx }) {
  if (!CACHE.has(css)) CACHE.set(css, rules(css).filter(r => r.sel.includes(".pk2d")));
  const st = {};
  for (const r of CACHE.get(css)) {
    if (r.media.length && !(land && r.media.length === 1 && r.media[0] === SHORT)) continue;
    if (r.sel !== cls && !(r.sel === "body:not(.bhx-full) " + cls && !bhx)) continue;
    for (const d of r.body.split(";")) { const k = d.indexOf(":"); if (k > 0) st[d.slice(0, k).trim()] = d.slice(k + 1).trim() }
  }
  return st;
}
/* 算 calc(…)、min(…)：% 乘上 W，env() 換成給定的安全區 */
const len = (v, W, safe) => vm.runInNewContext(String(v).replace(/env\(safe-area-inset-(\w+),\s*0px\)/g, (_, k) => "(" + (safe[k] || 0) + ")").replace(/(\d+(?:\.\d+)?)%/g, (_, n) => "(" + W + "*" + n + "/100)").replace(/px/g, "").replace(/\bcalc\(/g, "(").replace(/\bmin\(/g, "Math.min("));
/* 框內座標：x 由左、y 由上；框寬 W、高 H。.boardbox 的左右、下內距從 m.css 讀 */
const PADM = /\n\.boardbox\{flex:none;padding:(\d+)px (\d+)px (\d+)px/.exec(CSS0), PADX = +PADM[2], PADB = +PADM[3];
function tipRect(css, W, H, o) {
  const s = style(css, ".pk2d-tip", o), safe = o.safe || {}, x = len(s.left, W, safe), mw = len(s["max-width"], W, safe);
  const fs0 = parseFloat(s["font-size"]), lh = fs0 * parseFloat(s["line-height"]), [pv, ph] = s.padding.split(" ").map(parseFloat), bd = parseFloat(s.border);
  /* 第一句 15 個全形字、第二句 23 個全形字，依可用寬度換行 */
  const per = Math.floor((mw - 2 * ph - 2 * bd) / fs0), h = (Math.ceil(15 / per) + Math.ceil(23 / per)) * lh + 2 * pv + 2 * bd;
  const top = s.top && s.top !== "auto" ? len(s.top, H, safe) : H - len(s.bottom, H, safe) - h;
  return { l: x, r: x + mw, t: top, b: top + h, w: mw };
}
/* 左下／左上「▦ 平面棋盤」：看到的約 102×38，點選範圍上下撐到 44 高 */
function pk2dHit(css, W, H, o) {
  const s = style(css, ".pk2d", o), safe = o.safe || {}, x = len(s.left, W, safe), h = parseFloat(s["min-height"]);
  const t = s.top ? len(s.top, H, safe) : H - len(s.bottom, H, safe) - h;
  return { l: x, r: x + 102, t: t - 3, b: t + h + 3 };
}
/* 右下 ＋／－（n 顆）：park3d 底 8、右 8、34×34；06-cpu pkHitCss 間隔 12、點選範圍左右各撐 6、頭尾各撐 8 */
function pzoomHit(W, H, n) {
  const z = /zb\.className="pzoom";zb\.style\.cssText="([^"]*)"/.exec(P3)[1], right = +/right:(\d+)px/.exec(z)[1], bottom = +/bottom:(\d+)px/.exec(z)[1];
  const gap = +/\.pzoom,\.fvz\{gap:(\d+)px!important\}/.exec(CPU)[1], sz = 34, R = W - PADX - right, B = H - PADB - bottom;
  return { l: R - sz - 6, r: R + 6, t: B - n * sz - (n - 1) * gap - 8, b: B + 8 };
}
const hit = (a, b) => a.l < b.r && b.l < a.r && a.t < b.b && b.t < a.b;
const SKIP = P3 ? false : "沒有 xiangqi-lab/src/park3d.js";
/* 一格：畫面名稱、框寬、框高、情況、右下幾顆鈕（一般 2 顆、大棋盤 5 顆） */
const CASES = [];
for (const W of [280, 304, 320, 333, 344, 360, 375, 390, 402, 430, 540, 768]) for (const n of [2, 5]) CASES.push(["直向 " + W, W, Math.max(300, Math.round(W * .85)), {}, n]);
for (const [w, h] of [[300, 250], [350, 250], [484, 300], [568, 250], [700, 320]]) for (const n of [2, 5]) CASES.push(["橫向 " + w + "×" + h, w, h, { land: true }, n]);

test("提示不壓到「▦ 平面棋盤」和右下 ＋／－ 的點選範圍（直向 280～768、橫向 300～700；2 顆與大棋盤 5 顆）", { skip: SKIP }, () => {
  for (const [nm, W, H, o, n] of CASES) {
    const t = tipRect(CSS0, W, H, o), z = pzoomHit(W, H, n), b = pk2dHit(CSS0, W, H, o);
    assert.ok(!hit(t, z), `${nm}（${n} 顆）提示 x${t.l}～${t.r} 壓到 ＋／－ x${z.l}～${z.r}`);
    assert.ok(!hit(t, b), `${nm} 提示 y${t.t.toFixed(0)}～${t.b.toFixed(0)} 壓到平面棋盤 y${b.t}～${b.b}`);
    assert.ok(t.w >= 190, `${nm} 提示太窄（${t.w}）`); assert.ok(t.t >= 0 && t.b <= H, `${nm} 提示超出畫面`);
  }
});
test("375 以上的直向手機：提示照舊 260 寬、在按鈕上方 10px 以內（不因為讓位變小）", () => {
  for (const W of [375, 390, 430]) { const t = tipRect(CSS0, W, 440, {}), b = pk2dHit(CSS0, W, 440, {}); assert.equal(t.w, 260); assert.ok(b.t - t.b >= 0 && b.t - t.b <= 10) }
});
test("橫向矮螢幕：提示在「▦ 平面棋盤」正下方、左緣跟按鈕對齊，箭頭朝上", () => {
  const o = { land: true, safe: { left: 59 } }, t = tipRect(CSS0, 484, 300, o), b = pk2dHit(CSS0, 484, 300, o);
  assert.equal(t.l, b.l, "安全區不再多讓一次，左緣一樣"); assert.ok(t.t - b.b >= 0 && t.t - b.b <= 14, "在按鈕下緣下面 14px 以內");
  const a = style(CSS0, ".pk2d-tip::after", { land: true });
  assert.equal(a.top, "auto"); assert.equal(a.bottom, "100%"); assert.equal(a["border-top-color"], "transparent"); assert.equal(a["border-bottom-color"], "#c8961e");
});
test("黑洞第一戰滿版（bhx-full）橫向：按鈕還在左下，提示不套橫向規則（不會被上下撐滿）", () => {
  const s = style(CSS0, ".pk2d-tip", { land: true, bhx: true }); assert.equal(s.top, undefined); assert.equal(s.bottom, "58px");
  const a = style(CSS0, ".pk2d-tip::after", { land: true, bhx: true }); assert.equal(a.top, "100%"); assert.equal(a["border-top-color"], "#c8961e");
  assert.ok(rd(path.join(M, "07bh-blackhole.js")).includes("body.bhx-full .view.fixed>#bbox .pk2d-tip{bottom:calc(58px + ${B})!important}"));
});
test("改壞會紅：拿掉讓位、或橫向提示放回左下，上面的算法抓得到", { skip: SKIP }, () => {
  const wide = CSS0.replace(/(\.pk2d-tip\{[^}]*max-width:)min\(260px,calc\(100% - 72px[^;]*;/, "$1min(260px,calc(100% - 20px));"); assert.notEqual(wide, CSS0);
  for (const W of [280, 304, 320]) assert.ok(hit(tipRect(wide, W, 300, {}), pzoomHit(W, 300, 2)), W + " 寬：舊寫法壓到 ＋");
  const low = CSS0.replace(/body:not\(\.bhx-full\) \.pk2d-tip\{[^}]*\}/, ""); assert.notEqual(low, CSS0);
  const t = tipRect(low, 484, 300, { land: true }), b = pk2dHit(low, 484, 300, { land: true }); assert.ok(t.t - b.b > 60, "舊寫法離按鈕很遠");
});

/* ---------- 06-cpu 真函式：vm 跑 pkSwUi、pkSwTap ---------- */
function kit(src, { land = false, bhx = false, lang = "zh-Hant" } = {}) {
  const mk = cls => {
    const c = new Set();
    return { className: cls || "", hidden: false, style: {}, kids: [], parent: null, innerHTML: "", offsetWidth: 1, setAttribute() {}, classList: { add: x => c.add(x), remove: x => c.delete(x), contains: x => c.has(x) },
      append(k) { k.parent = this; this.kids.push(k) }, remove() { if (this.parent) this.parent.kids = this.parent.kids.filter(x => x !== this); this.parent = null },
      querySelector(q) { return this.kids.find(k => "." + k.className === q) || null }, closest: () => null };
  };
  const host = mk("boardbox"), saved = {};
  const X = { PARK: { host, v: { el: mk("park3d") }, last: null }, PARK_OFF: false, parkOn: () => true, focusOn: () => false, vibrate() {}, pkHitCss() {}, pkDock: () => null, setTimeout() {},
    store: { get: (k, d) => k in saved ? saved[k] : d, set: (k, v) => { saved[k] = v } }, getComputedStyle: () => ({ position: "relative" }),
    matchMedia: q => ({ matches: land && q === "(orientation:landscape) and (max-height:600px)" }),
    document: { createElement: () => mk(""), documentElement: { lang }, body: { classList: { contains: c => bhx && c === "bhx-full" } }, querySelector: () => ({ click() {} }) } };
  vm.createContext(X); vm.runInContext(src + ";this.ui=pkSwUi;this.tap=pkSwTap", X);
  const draw = sel => { X.PARK.last = { o: { sel } }; X.ui(host) };
  return { draw, miss: () => X.tap({ tap: () => draw(-1) }, 40), tip: () => host.querySelector(".pk2d-tip"), btn: () => host.querySelector(".pk2d") };
}
const SRC = cut(CPU, "const pkSwTb=()=>", "\n// 意見回饋 241");
test("點偏出提示；接著點到自己的棋子，提示就收、按鈕不再跳動（搖桿出來時不被蓋）；沒選到子時提示照留", () => {
  const K = kit(SRC); K.draw(-1); assert.ok(K.btn()); K.miss(); assert.ok(K.tip(), "點偏有提示"); assert.ok(K.btn().classList.contains("pulse"));
  K.draw(-1); assert.ok(K.tip(), "對方走棋重畫、沒選子：照留"); K.draw(0); assert.equal(K.tip(), null, "選到第 0 格的子也算"); assert.ok(!K.btn().classList.contains("pulse"));
  const bad = SRC.replace("L.o.sel>=0", "false"); assert.notEqual(bad, SRC); const B = kit(bad); B.draw(-1); B.miss(); B.draw(0); assert.ok(B.tip(), "改壞：不看選子，提示就留著蓋住");
});
test("提示的字跟按鈕的方向一致：直向「按下面」，橫向矮螢幕「按上面」，黑洞第一戰滿版照舊「按下面」", () => {
  const say = o => { const K = kit(SRC, o); K.draw(-1); K.miss(); return K.tip().innerHTML };
  assert.ok(say({}).includes("按下面「▦ 平面棋盤」")); assert.ok(say({ land: true }).includes("按上面「▦ 平面棋盤」")); assert.ok(!say({ land: true }).includes("按下面"));
  assert.ok(say({ land: true, bhx: true }).includes("按下面"));
  assert.equal(say({ land: true, lang: "en" }), "先點你的棋子，再點綠點走過去。<br>看不清楚？按上面「▦ 平面棋盤」，棋子比較大。");
  const m = /"看不清楚？按上面「▦ 平面棋盤」，棋子比較大。":("(?:[^"\\]|\\.)*")/.exec(I18); assert.ok(m, "新句子內建英文"); assert.ok(JSON.parse(m[1]).includes('"▦ 2D board" above'));
});
