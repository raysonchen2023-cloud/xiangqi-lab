// W313（12/3）：「驛路文牒・換手機」面板（07s4）在分割畫面 375 寬（375×1024）時，直式圖照高度放，文牒左緣和「新手機・輸入碼」券右緣被左右裁掉。
// 改法：直式 k 再限制「文牒（HQ_DOC）左緣到券（HQ_Q）右緣」左右各留 8px 放得下；手機直式、iPad 直向、橫式分支都不變。
// 不開瀏覽器：07s4 整支在 vm 跑，hqBuild 用假的元素跑真的 pn._fit（寫法照 test-w228-passmap-landscape-1202.js）。
// 用法 node --test xiangqi-lab/tools/test-w313-passmap-narrow-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const SRC = M("07s4-passmap.js"), HUB = M("07y-hubmap.js");
const line = (s, a) => { const i = s.indexOf(a); assert.ok(i >= 0, "找不到 " + a); return s.slice(i, s.indexOf("\n", i)) };
const CLIMG = line(HUB, "const XQ_CL_DIRS=") + "\n" + line(HUB, "function xqClImg(u)") + "\n";

function make(src, o = {}) {
  const ctx = vm.createContext({ Math, Object, String, JSON, Number, Array, isFinite, parseFloat, Date,
    store: { get: (k, d) => d }, matchMedia: () => ({ matches: false }), xqNight: () => !!o.night,
    hbIsCl: () => !!o.classic, setInterval: () => 0, clearInterval() { }, setTimeout: () => 0,
    MutationObserver: class { observe() { } disconnect() { } }, window: {},
    innerWidth: o.vw, innerHeight: o.vh, vibrate() { }, esc: s => String(s) });
  vm.runInContext(CLIMG + src + "\n;globalThis.__hq={hqBuild,hqLFit,HQ_L,HQ_DOC,HQ_Q}", ctx);
  return ctx;
}
function el() { return { style: { cssText: "" }, dataset: {}, classList: { add() { }, remove() { }, toggle() { }, contains: () => false }, querySelector: () => null, querySelectorAll: () => [], setAttribute() { }, append() { }, isConnected: true } }
function build(o) {
  const ctx = make(o.src || SRC, o), H = ctx.__hq;
  const E = {}; for (const k of [".hq-fr", ".hq-doc", ".hq-q", "#hqOld", ".hq-ink", ".hq-h button", ".hq-bg", ".hq-lb", ".hq-sl", "#hqBox", "#hqNew", "#hqCheer"]) E[k] = el();
  E[".hq-bg"].src = "(innerHTML)";
  const pn = el(); pn.querySelector = s => E[s] || null; pn.clientWidth = o.W; pn.clientHeight = o.H;
  let html = ""; Object.defineProperty(pn, "innerHTML", { set(v) { html = v }, get() { return html } });
  ctx.document = { createElement: () => pn, getElementById: () => null, body: {}, querySelectorAll: () => [] };
  assert.equal(H.hqBuild(el(), el()), pn);
  return { H, pn, E };
}
/* 跑真的 _fit，回傳 .hq-fr 的位置和文牒左緣、券右緣（面板 px） */
function fit(W, H, vw, vh, src) {
  const b = build({ W, H, vw: vw || W, vh: vh || H + 60, src }); b.pn._fit();
  const s = b.E[".hq-fr"].style, w = parseFloat(s.width), h = parseFloat(s.height), l = parseFloat(s.left), t = parseFloat(s.top), k = w / 768;
  return { b, k, w, h, l, t, docL: l + b.H.HQ_DOC[0] * k, qR: l + b.H.HQ_Q[2] * k, docT: t + b.H.HQ_DOC[1] * k, qB: t + b.H.HQ_Q[3] * k };
}
/* 改之前（W228 分支）的直式公式 */
const kOld = (W, H) => W / H > .7 ? H / 1376 : Math.max(W / 768, H / 1376);

test("窄面板（375×667、375×1024、分割畫面 375／540 寬）：文牒左緣和新手機券右緣都在畫面內", () => {
  for (const [W, H, n] of [[375, 667, "小手機 375×667"], [375, 1024, "分割畫面 375×1024"], [375, 960, "分割 375（扣掉狀態列）"], [540, 1024, "分割畫面 540×1024"], [320, 1024, "更窄 320"]]) {
    const r = fit(W, H);
    assert.equal(r.b.pn._m || "", "", n + "：仍是直式");
    assert.ok(r.docL >= 0 && r.docL <= W, n + "：文牒左緣 " + r.docL.toFixed(1));
    assert.ok(r.qR >= 0 && r.qR <= W, n + "：券右緣 " + r.qR.toFixed(1));
    assert.ok(r.docT >= 0 && r.qB <= H, n + "：文牒上緣、券下緣也在畫面內");
    assert.ok(Math.abs(r.h / r.w - 1376 / 768) < 1e-9, n + "：圖不變形");
    assert.ok(Math.abs((r.docL + r.qR) / 2 - W / 2) < .01, n + "：文牒到券這段左右置中");
  }
});

test("375×1024：左右各至少留 8px，字不會縮到看不到（k 不小於 0.55）", () => {
  const r = fit(375, 1024);
  assert.ok(r.docL >= 8 - 1e-9 && r.qR <= 375 - 8 + 1e-9, [r.docL, r.qR].join());
  assert.ok(r.k > .55, "k=" + r.k);
  assert.ok(r.h <= 1024 && r.t >= 0, "圖整張看得到（上下露一點底色）");
});

test("手機直式、iPad 直向、540 寬、小手機的 k 跟改之前一樣", () => {
  for (const [W, H, n] of [[390, 844, "手機直式 390×844"], [390, 780, "手機直式扣狀態列"], [430, 932, "大手機"], [375, 667, "小手機"], [820, 1180, "iPad Air 直向"], [1024, 1366, "iPad Pro 12.9 直向"], [768, 1024, "iPad 9.7 直向"], [540, 1024, "分割 540"], [400, 560, "W/H 大於 .7"]]) {
    const r = fit(W, H), k = kOld(W, H);
    assert.ok(Math.abs(r.k - k) < 1e-12, n + "：k " + r.k + " 應為 " + k);
    assert.equal(r.l, (W - 768 * k) / 2, n); assert.equal(r.t, (H - 1376 * k) / 2, n);
  }
});

test("橫式分支不受影響：iPad 橫向照 hqLFit 擺", () => {
  for (const [W, H, vw, vh] of [[1366, 954, 1366, 1024], [1180, 760, 1180, 820], [1920, 1000, 1920, 1080]]) {
    const b = build({ W, H, vw, vh }); b.pn._fit(); assert.equal(b.pn._m, "l");
    const g = b.H.hqLFit(W, H), s = b.E[".hq-fr"].style;
    assert.deepEqual([s.width, s.height, s.left, s.top], [g.w + "px", g.h + "px", g.l + "px", g.t + "px"]);
    assert.ok(Math.abs(g.w / 1229 - Math.min(Math.max(W / 1229, H / 768), W / 1000, H / 520)) < 1e-12, "hqLFit 公式沒變");
  }
});

test("改壞驗證：換回原本只照高度放的公式，375×1024 文牒左緣、券右緣就跑出畫面", () => {
  const bad = SRC.replace(/const k=Math\.min\(W\/H>\.7\?H\/1376:Math\.max\(W\/768,H\/1376\),[^;]*;/, "const k=W/H>.7?H/1376:Math.max(W/768,H/1376);");
  assert.notEqual(bad, SRC, "改壞的字串要真的換到");
  const r = fit(375, 1024, 0, 0, bad);
  assert.ok(r.docL < 0 && r.qR > 375, "改壞後被裁：" + [r.docL, r.qR].map(x => x.toFixed(1)));
});

test("W343：Android 高瘦機面板高等於視窗（360×800、393×873、412×915）時 8px 限制生效，k 比原公式小 1.4～2.1%，文牒左緣正好留 8px、上下露一點底色", () => {
  for (const [W, H, n] of [[360, 800, "360×800"], [393, 873, "393×873"], [412, 915, "412×915"]]) {
    const r = fit(W, H, W, H), ko = kOld(W, H), d = 1 - r.k / ko;
    assert.equal(r.b.pn._m || "", "", n + "：仍是直式");
    assert.ok(d > .013 && d < .021, n + "：k " + r.k + " 比原公式 " + ko + " 小 " + (d * 100).toFixed(2) + "%");
    const oldDocL = (W - 768 * ko) / 2 + r.b.H.HQ_DOC[0] * ko;
    assert.ok(oldDocL > 0 && oldDocL < 8, n + "：原公式文牒左緣只離邊 " + oldDocL.toFixed(1) + "px，所以限制才生效");
    assert.ok(Math.abs(r.docL - 8) < 1e-9 && Math.abs(r.qR - (W - 8)) < 1e-9, n + "：左右正好各留 8px " + [r.docL, r.qR]);
    assert.ok(r.t > 0 && r.t < 10, n + "：上下各露 " + r.t.toFixed(1) + "px 底色");
  }
});
