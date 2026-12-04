// W228（12/2）：「驛路文牒・換手機」面板（07s4）在 iPad 橫向改用橫式圖 pass_day_l／pass_night_l（1229×768）和橫式座標 HQ_L；直式一律不動。
// 不開瀏覽器：07s4 整支在 vm 跑，hqBuild 用假的元素跑真的 pn._fit／pn._mode；xqClImg 用 07y 的真程式（經典世界開關換成假的）。
// 量圖的參考框（冊子紙面、書笈、香爐口）是另外在橫式圖上量的，不從 HQ_L 算出來。用法 node --test xiangqi-lab/tools/test-w228-passmap-landscape-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const SRC = M("07s4-passmap.js"), HUB = M("07y-hubmap.js");
const line = (s, a) => { const i = s.indexOf(a); assert.ok(i >= 0, "找不到 " + a); return s.slice(i, s.indexOf("\n", i)) };
/* 07y 的真 xqClImg 和 XQ_CL_DIRS；hbIsCl 換成開關 */
const CLIMG = line(HUB, "const XQ_CL_DIRS=") + "\n" + line(HUB, "function xqClImg(u)") + "\n";

/* 在橫式圖（1229×768）上另外量的參考框（像素）：冊子紙面、書笈竹箱（不含包袱）、香爐口中心、書桌右半的空處（冊子右緣到桌右內框，油燈底座下緣到硯台上緣） */
const PAPER = [287, 290, 615, 515], CHEST = [947, 447, 1190, 720], CENSER = [763, 273], DESK_R = [620, 327, 840, 455];

function make(src, o = {}) {
  const ctx = vm.createContext({ Math, Object, String, JSON, Number, Array, isFinite, parseFloat, Date,
    store: { get: (k, d) => d }, matchMedia: () => ({ matches: false }), xqNight: () => !!o.night,
    hbIsCl: () => !!o.classic, setInterval: () => 0, clearInterval() { }, setTimeout: () => 0,
    MutationObserver: class { observe() { } disconnect() { } }, window: {},
    innerWidth: o.vw, innerHeight: o.vh, vibrate() { }, esc: s => String(s) });
  vm.runInContext(CLIMG + src + "\n;globalThis.__hq={hqBuild,hqLKind,hqLSrc,hqLFit,HQ_L,HQ_DOC,HQ_Q,HQ_CEN,HQ_BOX,SHW_HQ,HQ_IMGV,set:(k,v)=>{if(k==='cl')HQ_L_CL=v;if(k==='bad')HQ_LBAD=v}}", ctx);
  return ctx;
}
/* 假的元素：只做 hqBuild／_fit／_mode 會碰到的部分 */
function el() { return { style: { cssText: "" }, dataset: {}, classList: { add() { }, remove() { }, toggle() { }, contains: () => false }, querySelector: () => null, querySelectorAll: () => [], setAttribute() { }, append() { }, isConnected: true } }
function build(o) {
  const ctx = make(o.src || SRC, o), H = ctx.__hq;
  const E = {}; for (const k of [".hq-fr", ".hq-doc", ".hq-q", "#hqOld", ".hq-ink", ".hq-h button", ".hq-bg", ".hq-lb", ".hq-sl", "#hqBox", "#hqNew", "#hqCheer"]) E[k] = el();
  E[".hq-bg"].src = "(innerHTML)";
  const pn = el(); pn.querySelector = s => E[s] || null; pn.clientWidth = o.W; pn.clientHeight = o.H;
  let html = ""; Object.defineProperty(pn, "innerHTML", { set(v) { html = v }, get() { return html } });
  ctx.document = { createElement: () => pn, getElementById: () => null, body: {}, querySelectorAll: () => [] };
  const v = el(), root = el();
  const p = H.hqBuild(v, root); assert.equal(p, pn);
  return { H, pn, E, html: () => html, fit: () => pn._fit(), ctx };
}
/* innerHTML 裡某個元素的 style 字串（直式開頁時的樣子） */
const styleOf = (html, cls) => { const m = html.match(new RegExp(cls + '"[^>]*?style="([^"]*)"')); assert.ok(m, "innerHTML 裡找不到 " + cls); return m[1] };

const IPAD_L = [[1366, 954, 1366, 1024, "iPad Pro 12.9 橫向"], [1180, 760, 1180, 820, "iPad Air 橫向"], [1032, 1376 - 70, 1032, 1376, "13 吋直向（不換）"]];

test("選圖門檻：iPad 橫向換橫式；分割畫面 540／375 寬、iPad 直向、手機直式、手機橫放照舊直式", () => {
  const { hqLKind } = make(SRC, {}).__hq;
  assert.equal(hqLKind(1366, 954, 1366, 1024), true, "iPad Pro 12.9 橫向");
  assert.equal(hqLKind(1180, 760, 1180, 820), true, "iPad Air 橫向");
  assert.equal(hqLKind(540, 960, 540, 1024), false, "分割畫面 540 寬");
  assert.equal(hqLKind(375, 960, 375, 1024), false, "分割畫面 375 寬");
  assert.equal(hqLKind(1024, 1300, 1024, 1366), false, "iPad 直向");
  assert.equal(hqLKind(390, 780, 390, 844), false, "手機直式");
  assert.equal(hqLKind(844, 340, 844, 390), false, "手機橫放（短邊不到 600）");
  assert.equal(hqLKind(800, 790, 800, 860), false, "接近正方形（1.04 以下）");
  assert.equal(hqLKind(0, 700, 1180, 820), false);
});

test("圖網址：日夜各一張、帶版號；經典世界沒有橫式圖照舊直式（HQ_L_CL 打開才用）；載不到過就不再用", () => {
  const c = make(SRC, {}).__hq;
  assert.equal(c.hqLSrc(false), "data/passmap/pass_day_l.webp?v=" + c.HQ_IMGV);
  assert.equal(c.hqLSrc(true), "data/passmap/pass_night_l.webp?v=" + c.HQ_IMGV);
  const cl = make(SRC, { classic: true }).__hq;
  assert.equal(cl.hqLSrc(false), "", "經典世界（pass_day_classic）沒有橫式圖");
  cl.set("cl", true); assert.equal(cl.hqLSrc(true), "data/passmap/pass_night_l.webp?v=" + cl.HQ_IMGV, "HQ_L_CL＝經典世界也用一般橫式圖");
  c.set("bad", true); assert.equal(c.hqLSrc(false), "", "載不到過（HQ_LBAD）＝退回直式");
  assert.notEqual(c.HQ_IMGV, "2500", "圖換了，版號跟著換");
});

test("橫式座標：都在 1229×768 圖內；文牒在冊子紙面上、書笈鈕蓋到竹箱、香插在香爐口、券在書桌右半空處", () => {
  const { HQ_L: L } = make(SRC, {}).__hq, inImg = (x, y) => x >= 0 && x <= L.W && y >= 0 && y <= L.H;
  assert.equal(L.W, 1229); assert.equal(L.H, 768);
  for (const [n, r] of [["DOC", L.DOC], ["Q", L.Q], ["C", L.C]]) { assert.ok(inImg(r[0], r[1]) && inImg(r[2], r[3]) && r[2] > r[0] && r[3] > r[1], n + "：" + r) }
  assert.ok(inImg(...L.CEN) && inImg(...L.BOX));
  const inside = (a, b) => a[0] >= b[0] && a[1] >= b[1] && a[2] <= b[2] && a[3] <= b[3];
  assert.ok(inside(L.DOC, PAPER), "文牒框整個在冊子紙面內：" + L.DOC);
  const da = (L.DOC[2] - L.DOC[0]) * (L.DOC[3] - L.DOC[1]), pa = (PAPER[2] - PAPER[0]) * (PAPER[3] - PAPER[1]);
  assert.ok(da / pa > .7, "文牒用掉紙面七成以上（不是縮在一角）：" + (da / pa).toFixed(2));
  assert.ok(Math.hypot(L.CEN[0] - CENSER[0], L.CEN[1] - CENSER[1]) <= 6, "香插口在香爐口中心 6px 內");
  assert.ok(inside(L.Q, DESK_R), "券在書桌右半的空處：" + L.Q);
  assert.ok(Math.abs((L.Q[2] - L.Q[0]) / (L.Q[3] - L.Q[1]) - 240 / 125) < .15, "券的長寬比跟直式一樣（券圖不變形）");
  const bw = L.W * L.BW / 100, bh = L.H * L.BH / 100, B = [L.BOX[0] - bw / 2, L.BOX[1] - bh / 2, L.BOX[0] + bw / 2, L.BOX[1] + bh / 2];
  assert.ok(inImg(B[0], B[1]) && inImg(B[2], B[3]), "書笈鈕在圖內：" + B.map(Math.round));
  const ov = Math.max(0, Math.min(B[2], CHEST[2]) - Math.max(B[0], CHEST[0])) * Math.max(0, Math.min(B[3], CHEST[3]) - Math.max(B[1], CHEST[1]));
  assert.ok(ov / ((CHEST[2] - CHEST[0]) * (CHEST[3] - CHEST[1])) > .95, "書笈鈕蓋到竹箱九成五以上");
  assert.ok(inside([L.BOX[0] - 30, L.BOX[1] + 10, L.BOX[0] - 30, L.BOX[1] + 10], CHEST), "封條貼在竹箱上");
  assert.ok(inside(CHEST, L.C) && inside(PAPER, L.C), "一定要看得到的範圍包住冊子和書笈");
});

test("〔混合〕橫式走路：節點都在圖內、在地上（書桌下緣以下）、邊和小動作都接得到節點；記憶名 hqL 跟直式分開", () => {
  const { HQ_L: L } = make(SRC, {}).__hq, S = L.SHW;
  assert.equal(S.W, 1229); assert.equal(S.H, 768); assert.ok(S.N[S.home]);
  for (const [k, [x, y]] of Object.entries(S.N)) { assert.ok(x > 0 && x < 100 && y > 0 && y < 100, k); assert.ok(y * 7.68 > 690, k + " 在書桌腳下緣（約 y 680）以下的地上") }
  assert.ok(S.N.box[0] * 12.29 < CHEST[0] && S.N.box[0] * 12.29 > CHEST[0] - 120, "box 站在書笈左邊旁");
  for (const e of S.E.split(" ")) { const [a, b] = e.split("-"); assert.ok(S.N[a] && S.N[b], e) }
  for (const [k, h] of Object.entries(S.HS)) { assert.ok(S.N[h[0]], k); assert.ok(h[1] >= 0 && h[1] <= 100 && h[2] >= 0 && h[2] <= 100, k) }
  assert.deepEqual(Object.keys(S.HS).sort(), ["hqBox", "hqCheer"]);
  for (const y of Object.values(S.N).map(p => p[1])) { const h = S.h[0] + (y - S.h[1]) * S.h[2]; assert.ok(h * 768 > 80 && h * 768 < 140, "身高合理：" + (h * 768).toFixed(0) + "px") }
  assert.match(SRC, /mem:pn\._m\?"hqL":"hq"/);
});

test("直式設定逐值不變（座標、走路表、innerHTML 的擺法）", () => {
  const c = make(SRC, {}).__hq;
  assert.deepEqual([c.HQ_DOC, c.HQ_Q, c.HQ_CEN, c.HQ_BOX].map(a => [...a]), [[82, 392, 440, 632], [446, 428, 686, 553], [646, 352], [560, 1130]]);
  assert.equal(JSON.stringify(c.SHW_HQ), JSON.stringify({ W: 768, H: 1376, el: 45, h: [.08, 72, .0012], look0: [50, 40], home: "home", N: { home: [24, 88], front: [40, 70], box: [62, 80] }, E: "home-front front-box home-box", HS: { hqBox: ["box", 70, 85, "bow"], hqCheer: ["front", 60, 40, "cheer"] } }));
  const b = build({ W: 390, H: 780, vw: 390, vh: 844 }), h = b.html();
  assert.equal(styleOf(h, "hq-doc"), "left:10.68%;top:28.49%;width:46.61%;height:17.44%");
  assert.equal(styleOf(h, "hq-ink"), "left:84.11%;top:25.58%;height:7.5%");
  assert.equal(styleOf(h, "hq-q"), "left:58.07%;top:31.10%;width:31.25%;height:9.08%");
  assert.equal(styleOf(h, "hq-hs\" id=\"hqBox"), "left:72.92%;top:82.12%;width:34%;height:20%");
  assert.match(h, /src="data\/passmap\/pass_day\.webp\?v=/);
});

test("直式畫面：_fit 照原本公式再加 W313 文牒到券左右各留 8px 的限制排、不切換、不碰圖和座標（手機、iPad 直向、分割畫面 540／375、手機橫放）", () => {
  for (const [W, H, vw, vh, n] of [[390, 780, 390, 844, "手機直式"], [375, 600, 375, 667, "小手機"], [1024, 1300, 1024, 1366, "iPad 直向"], [540, 960, 540, 1024, "分割 540"], [375, 960, 375, 1024, "分割 375"], [844, 340, 844, 390, "手機橫放"]]) {
    const b = build({ W, H, vw, vh }); b.fit();
    const k = Math.min(W / H > .7 ? H / 1376 : Math.max(W / 768, H / 1376), Math.max(W - 16, W / 2) / (686 - 82)), s = b.E[".hq-fr"].style;   /* W313：窄面板（分割 375）再限制文牒左緣到券右緣放得下，其他尺寸跟原本一樣，見 test-w313-passmap-narrow-1203.js */
    assert.equal(s.width, 768 * k + "px", n); assert.equal(s.height, 1376 * k + "px", n);
    assert.equal(s.left, (W - 768 * k) / 2 + "px", n); assert.equal(s.top, (H - 1376 * k) / 2 + "px", n);
    assert.equal(b.pn._m, undefined, n + "：沒有切換");
    assert.equal(b.E[".hq-bg"].src, "(innerHTML)", n + "：圖沒動");
    assert.equal(b.E[".hq-doc"].style.cssText, "", n + "：座標沒動（照 innerHTML）");
  }
});

test("iPad 橫向：換橫式圖和座標，圖填滿面板、書桌到書笈都看得到；分割畫面拉窄換回直式，擺法跟開頁時一模一樣", () => {
  for (const [W, H, vw, vh, n] of IPAD_L.slice(0, 2)) for (const night of [false, true]) {
    const b = build({ W, H, vw, vh, night }); b.fit();
    assert.equal(b.pn._m, "l", n);
    assert.equal(b.E[".hq-bg"].src, `data/passmap/${night ? "pass_night_l" : "pass_day_l"}.webp?v=${b.H.HQ_IMGV}`, n);
    assert.equal(typeof b.E[".hq-bg"].onerror, "function", "載不到要能退回");
    const L = b.H.HQ_L, s = b.E[".hq-fr"].style, w = parseFloat(s.width), h = parseFloat(s.height), l = parseFloat(s.left), t = parseFloat(s.top), k = w / 1229;
    assert.ok(Math.abs(h / w - 768 / 1229) < 1e-9, "圖不變形");
    assert.ok(l <= 0 && t <= 0 && l + w >= W - .01 && t + h >= H - .01, n + "：圖蓋滿面板，不露底 " + [w, h, l, t]);
    assert.ok(l + L.C[0] * k >= -.01 && l + L.C[2] * k <= W + .01 && t + L.C[1] * k >= -.01 && t + L.C[3] * k <= H + .01, n + "：書桌到書笈都在畫面內");
    assert.equal(b.E[".hq-doc"].style.cssText, "left:24.57%;top:39.84%;width:24.25%;height:25.78%");
    assert.equal(b.E["#hqBox"].style.cssText, "left:87.23%;top:76.56%;width:21.2%;height:36.5%");
    assert.match(b.E[".hq-ink"].style.cssText, /;height:10\.7%;width:2%$/);
    assert.match(b.E[".hq-sl"].style.cssText, /;width:12\.5%$/);
    /* 拉成分割畫面（540 寬）：換回直式，每個元素的擺法跟開頁時 innerHTML 一樣 */
    const html = b.html(); b.pn.clientWidth = 540; b.ctx.innerWidth = 540; b.fit();
    assert.equal(b.pn._m, "");
    assert.match(b.E[".hq-bg"].src, new RegExp(`data/passmap/${night ? "pass_night" : "pass_day"}\\.webp\\?v=`));
    assert.equal(b.E[".hq-bg"].onerror, null);
    for (const [cls, k2] of [["hq-doc", ".hq-doc"], ["hq-ink", ".hq-ink"], ["hq-q", ".hq-q"], ["hq-lb", ".hq-lb"], ["hq-sl", ".hq-sl"], ["hq-hs\" id=\"hqBox", "#hqBox"]])
      assert.equal(b.E[k2].style.cssText, styleOf(html, cls), cls + " 換回直式後跟開頁時一樣");
  }
});

test("寬螢幕（16:9、超寬）也不裁到書桌和書笈；橫式圖載不到退回直式", () => {
  for (const [W, H] of [[1920, 1000], [2560, 1000], [1100, 1000]]) {
    const b = build({ W, H, vw: W, vh: H + 80 }); b.fit(); assert.equal(b.pn._m, "l");
    const L = b.H.HQ_L, s = b.E[".hq-fr"].style, w = parseFloat(s.width), l = parseFloat(s.left), t = parseFloat(s.top), k = w / 1229;
    assert.ok(l + L.C[0] * k >= -.01 && l + L.C[2] * k <= W + .01 && t + L.C[1] * k >= -.01 && t + L.C[3] * k <= H + .01, W + "×" + H);
  }
  const b = build({ W: 1366, H: 954, vw: 1366, vh: 1024 }); b.fit(); assert.equal(b.pn._m, "l");
  b.E[".hq-bg"].onerror(); assert.equal(b.pn._m, "", "載不到＝退回直式");
  assert.match(b.E[".hq-bg"].src, /pass_day\.webp/);
  b.fit(); assert.equal(b.pn._m, "", "這次開 App 不再試");
});

test("改壞驗證：拿掉橫式判斷，iPad 橫向就不會換橫式圖", () => {
  const bad = SRC.replace('const m=hqLKind(W,H,innerWidth,innerHeight)&&hqLSrc(dk)?"l":"";', 'const m="";');
  assert.notEqual(bad, SRC, "改壞的字串要真的換到");
  const b = build({ src: bad, W: 1366, H: 954, vw: 1366, vh: 1024 }); b.fit();
  assert.notEqual(b.pn._m, "l");
  assert.equal(b.E[".hq-bg"].src, "(innerHTML)", "改壞後圖還是直式");
});
