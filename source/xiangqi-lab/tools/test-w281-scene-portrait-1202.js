// W281（12/2）：棋力測驗頁角色的起點在「回學室」標籤底下，臉被蓋住；13 吋 iPad 直向整個人都看不到。
// W282（12/2）：375×1032 這種窄而很高的視窗，直式場景圖沒補滿高度，下方約 22% 是底紋。
// 角色跟標籤的框照座標表實算；補滿高度跑真的 07t3 ttFill。iPhone 各尺寸釘住不變。用法 node --test xiangqi-lab/tools/test-w281-scene-portrait-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const T3 = M("07t3-tabtube.js"), EX = M("07y9-exammap.js"), WK = M("07w-shipwalk.js"), XFL = M("07fl-fill.js"), EXITS = M("07w9-exits.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };

/* ---------- W281 ---------- */
const CFG = src => vm.runInNewContext("(" + cut(src, "const SHW_EX2=", ";\n").replace("const SHW_EX2=", "") + ")");
const ht = (C, y) => C.h[0] + (y - C.h[1]) * C.h[2];   /* 座標表的 h：角色身高佔圖高的比例 */
/* 角色（寬抓身高的六成）和出口標籤（寬 exW、高至少 44）的框，px */
function boxes(C, W, H, exW) {
  const [x, y] = C.N[C.home], h = ht(C, y) * H, [ex, ey] = JSON.parse(cut(EXITS, '"/quiz":', ',"').replace('"/quiz":', "").replace(/,"↩.*/, "") + "]");
  return { me: [x / 100 * W - h * .3, y / 100 * H - h, x / 100 * W + h * .3, y / 100 * H], ex: [ex / 100 * W - exW / 2, ey / 100 * H - 22, ex / 100 * W + exW / 2, ey / 100 * H + 22] };
}
const hit = (a, b) => Math.min(a[2], b[2]) - Math.max(a[0], b[0]) > 0 && Math.min(a[3], b[3]) - Math.max(a[1], b[1]) > 0;
const SIZES = [[375, 672, "SE、iPhone 直向"], [402, 742, "iPhone 17"], [500, 896, "375×1032 補滿"], [540, 967.5, "540×1032"], [1032, 1849, "13 吋直向"]];

test("W281：角色起點不碰到出口標籤（中文 110 寬、英文 170 寬都不碰），走到的地方也在圖裡", () => {
  const C = CFG(EX), [x, y] = C.N[C.home];
  for (const [W, H, n] of SIZES) for (const w of [110, 170]) { const b = boxes(C, W, H, w); assert.ok(!hit(b.me, b.ex), n + " 標籤寬 " + w + "：" + JSON.stringify(b)) }
  assert.ok(x >= 13.8 + 3 && x <= 86.2 - 3, "375 寬補滿後左右各裁 13.8%，角色也在看得到的範圍");
  assert.ok(y >= 85, "起點要在圖下緣（07w shwExitCfg：小於 85 就沒有走進走出）");
});

test("W281：13 吋 iPad 直向（1032×1376，可用高 1285）圖照 xflPlan 裁過，角色從頭到腳都看得到", () => {
  const ctx = vm.createContext({ setTimeout: () => 0, clearTimeout() { }, requestAnimationFrame: () => 0, addEventListener() { }, isFinite, Math });
  vm.runInContext(XFL, ctx);
  const its = [652, 652, 640].map(y => ({ c: y / 1376, h: 33, p: true })).concat({ c: .87, h: 33, p: true });
  const pl = ctx.xflPlan({ W: 1032, av: 1285, nw: 768, nh: 1376, items: its }), b = boxes(CFG(EX), pl.w, pl.H, 110);
  assert.equal(pl.w, 1032);
  assert.ok(b.me[1] > pl.top && b.me[3] < pl.top + 1285, "角色 " + b.me + "，看得到 " + pl.top + "～" + (pl.top + 1285));
});

test("W281：改壞驗證：起點放回 [50,97]，標籤會蓋到、13 吋看不到", () => {
  const bad = EX.replace("N:{home:[77,87.5],", "N:{home:[50,97],"); assert.notEqual(bad, EX);
  const C = CFG(bad);
  for (const [W, H] of SIZES.slice(0, 4)) { const b = boxes(C, W, H, 110); assert.ok(hit(b.me, b.ex)) }
  assert.ok(boxes(C, 1032, 1849, 110).me[3] > 349 + 1285);
});

test("W281：進出照舊走中間下緣（出口表 ex2），點選區跟原本起點 [50,97] 時一樣", () => {
  const L = cut(WK, "const SHW_EXITS=", "};") + "}", K = vm.runInNewContext("(" + L.replace("const SHW_EXITS=", "") + ")");
  assert.deepEqual(JSON.parse(JSON.stringify(K.ex2)), { out: [50, 108], r: [40, 96, 60, 100] });
});

/* ---------- W282 ---------- */
/* 假的 #view（寬 W、可用高 av、圖上緣 top）＋圖框，跑真的 ttFill；回傳圖寬、左緣，沒補回 null */
const FILL = cut(T3, "const ttCapX=", "\n") + "\nconst TT_FBP_EDGE=.033;\n" + cut(T3, "function ttFill(", "\n/* v5");
function fill(W, av, o) {
  o = Object.assign({ nw: 768, nh: 1376, cls: [], ex: 0, src: FILL }, o); const st = {}, cls = new Set();
  const P = { isConnected: true, style: Object.assign(st, { setProperty() { }, removeProperty() { } }), dataset: {}, classList: { contains: c => o.cls.includes(c) }, querySelector: () => im, querySelectorAll: () => [], getBoundingClientRect: () => ({ top: 0, left: 0, width: W, height: W * o.nh / o.nw }) };
  const im = { complete: true, naturalWidth: o.nw, naturalHeight: o.nh, addEventListener() { } };
  const V = { clientHeight: av, scrollHeight: av + o.ex, classList: { add: c => cls.add(c), remove: c => cls.delete(c) }, querySelector: () => P, getBoundingClientRect: () => ({ top: 0, left: 0, right: W, width: W }) };
  const c = vm.createContext({ document: { getElementById: id => id === "view" ? V : null }, getComputedStyle: () => ({ paddingBottom: "0" }), TABTUBE_ON: true, r07Wide: () => false, r07Off() { }, requestAnimationFrame() { } });
  vm.runInContext(o.src + ";ttFill()", c);
  return cls.has("tt-fillx") ? { w: parseFloat(st.width), ml: parseFloat(st.marginLeft) } : null;
}
/* 改之前的規則：可用高超過圖高 1.25 倍就不補 */
const oldW = (W, av, nw = 768, nh = 1376) => { const H = W * nh / nw; return av - H < 2 || av > H * 1.25 ? null : Math.round(av * nw / nh) };

test("W282：375×1032 視窗（可用高 896）補滿到底，左右各裁 12.5%", () => {
  const r = fill(375, 896); assert.ok(r);
  assert.ok(Math.abs(r.w * 1376 / 768 - 896) <= 1.5, "圖高 " + r.w * 1376 / 768);
  assert.ok(Math.abs(-r.ml / r.w - .125) < .002, "裁 " + -r.ml / r.w);
});

test("W282：再高的視窗放大到 1.38 倍為止（左右各裁不超過 13.8%），不會一直裁下去", () => {
  for (const [W, av] of [[375, 1240], [320, 896], [375, 940]]) { const r = fill(W, av); assert.ok(r); assert.ok(-r.ml / r.w <= .1385, W + "×" + av + " 裁 " + -r.ml / r.w); assert.ok(r.w >= Math.floor(W * 1.37)) }
});

test("W282：iPhone 直向逐像素不變（375～440 寬、高 667～956，頂欄 0～140 都試；直式、3:4、橫式圖都試）", () => {
  let n = 0;
  for (const [W, H] of [[375, 667], [375, 812], [390, 844], [393, 852], [402, 874], [414, 736], [414, 896], [420, 912], [428, 926], [430, 932], [440, 956]])
    for (let top = 0; top <= 140; top += 7) for (const [nw, nh] of [[768, 1376], [896, 1200], [1536, 1024]]) {
      const r = fill(W, H - top, { nw, nh }), w = oldW(W, H - top, nw, nh); n++;
      assert.equal(r ? r.w : null, w, W + "×" + H + " 頂欄 " + top + " 圖 " + nw + "×" + nh);
    }
  assert.ok(n > 600);
});

test("W282：不是直式的圖（3:4、橫式）在窄高視窗照舊不補；意見回饋頁照舊最多裁 3.3%", () => {
  for (const [nw, nh] of [[896, 1200], [1536, 1024]]) assert.equal(fill(375, 896, { nw, nh }), null);
  const r = fill(375, 896, { cls: ["fbp-page"] }); assert.equal(r.w, Math.floor(375 / (1 - .066)));
});

test("W282：改壞驗證：門檻改回 1.25 就不補；拿掉 2.2 倍那一關，iPhone 會變", () => {
  const a = FILL.replace("av>W*2.2&&H>=W*1.7?Math.min(av,Math.floor(H*1.38)):0", "0"); assert.notEqual(a, FILL);
  assert.equal(fill(375, 896, { src: a }), null);
  const b = FILL.replace("av>W*2.2&&H>=W*1.7?", "av>0?"); assert.notEqual(b, FILL);
  assert.ok(fill(375, 812, { src: b, nw: 896, nh: 1200 }), "拿掉以後 3:4 的圖在 iPhone 也會被放大");
  assert.equal(fill(375, 812, { nw: 896, nh: 1200 }), null);
});
