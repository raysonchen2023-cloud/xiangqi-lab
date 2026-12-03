// W115（12/2）載入畫面滿版：iPad 橫向時載入卡改用橫式圖 data/loading/<名>_l1610.webp，直放照舊用原圖；橫式圖載不到退回直式圖，不出現破圖或空白。
// 不開瀏覽器：把 09b-preload.js 的載入卡那段（LD_Q 到 ldShow）原樣切出來，連同 00-util 真正的 CDN 補抓那幾行（XQ_CDN、xqNat、xqCdnRel、error 擷取監聽）一起載進 vm，
// 給假的 img（兩張輪流）、假的計時器（虛擬時鐘）、可改的畫面寬高，照瀏覽器順序觸發載入失敗（擷取監聽先、元素 onerror 後）。
// 最後一項是改壞驗證：把判斷反過來、拿掉退回、拿掉等 CDN 各改一次，每一種都要讓上面的情境至少一個失敗。
// 用法：node source/run-tests.js test-w115-ld-landscape-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db", p), "utf8").replace(/\r\n/g, "\n");
const PRE = M("m/09b-preload.js"), U = M("m/00-util.js").split("\n");
const cut = (s, a, b) => { const i = s.indexOf(a); assert.ok(i >= 0, "09b 找不到：" + a); const j = s.indexOf(b, i); assert.ok(j > i, "09b 找不到：" + b); return s.slice(i, j) };
const LD_SRC = cut(PRE, "const LD_Q=", "/* 回饋 845");
const pick = re => { const l = U.find(x => re.test(x)); assert.ok(l, "00-util 找不到 " + re); return l };
const SRC_U = [pick(/^const XQ_CDN=/), pick(/^function xqNat\(\)/), pick(/^const xqCdnRel=/), pick(/^addEventListener\("error"/)].join("\n");

/* 10 張橫式圖的檔名（iMac output/w115-loading/loading/*_l1610.webp，12/2 照資料夾抄；ld01 的正本是 W130 改正版，發布時轉成同一個檔名） */
const L1610 = ["ld01_liubo", "ld02_mengchang", "ld03_hongou", "ld04_hanxin", "ld05_beizhou", "ld06_baoying", "ld07_dangju", "ld08_songding", "ld09_nansong", "ld10_mingpu"].map(n => "data/loading/" + n + "_l1610.webp");

/* 假的手機：w×h 畫面、rand 決定從第幾張開始 */
function env(SRC, w, h, rand = 0, cdn = true) {
  let now = 0, H = null; const Q = [];
  const mth = Object.create(Math); mth.random = () => rand;
  const loc = { href: "https://x.test/m/x.html", origin: "https://x.test", pathname: "/m/x.html", hash: "#/" };
  const ctx = vm.createContext({ Math: mth, String, Object, URL, JSON, location: loc, navigator: { userAgent: "" }, window: {},
    setTimeout: (f, ms) => { Q.push({ at: now + (+ms || 0), f }); return Q.length }, clearTimeout: () => { },
    addEventListener: (t, f) => { if (t === "error") H = f }, innerWidth: w, innerHeight: h, bgpHid: () => false, bgpOn: () => () => { } });
  vm.runInContext(SRC_U, ctx); vm.runInContext(SRC, ctx); vm.runInContext("LD_L_CDN=" + !!cdn, ctx);   /* 開關打開＝圖已上 CDN 的情況；關著的情況另有一項測試 */
  const cls = () => { const s = new Set(); return { add: x => s.add(x), remove: x => s.delete(x), contains: x => s.has(x) } };
  const mk = () => ({ tagName: "IMG", dataset: {}, _src: "", n: 0, onload: null, onerror: null, classList: cls(), getAttribute(k) { return k === "src" ? this._src : null },
    get src() { return this._src }, set src(v) { this._src = v; this.n++ }, get currentSrc() { return this._src } });
  const im = [mk(), mk()], tx = () => ({ textContent: "", classList: cls() });
  const parts = { ".ld-tt": tx(), ".ld-qt": tx(), ".ld-src": tx(), ".ld-q": tx() };
  const ov = { isConnected: true, querySelectorAll: s => s === ".ld-img img" ? im : [], querySelector: s => parts[s] || null };
  const R = s => vm.runInContext(s, ctx);
  const runTo = t => { while (Q.length) { Q.sort((x, y) => x.at - y.at); if (Q[0].at > t) break; const q = Q.shift(); now = q.at; q.f() } now = t };
  const fail = img => { H({ target: img }); if (img.onerror) img.onerror() };   // 擷取監聽先跑（同源 data/ 改去 CDN），再輪到元素自己的 onerror
  const load = img => { if (img.onload) img.onload() };
  const turn = (W, Hh) => { ctx.innerWidth = W; ctx.innerHeight = Hh };
  return { ctx, R, im, ov, parts, runTo, fail, load, turn, now: () => now, start: () => R("ldShow")(ov) };
}
const IPAD_L = [1366, 1024], IPAD_P = [1024, 1366], PHONE_P = [430, 932], PHONE_L = [932, 430];
const CDN = "https://xiangqi-cdn.pages.dev/";

/* ---------- 情境（每個都拿原始碼字串跑，改壞驗證拿改過的再跑一次） ---------- */
const S = {
  "純判斷 ldKind：iPad 橫向用 l1610；iPad 直向、手機直放、手機橫放（短邊不到 600）、接近正方形都用原圖"(SRC) {
    const K = env(SRC, ...IPAD_L).R("ldKind");
    assert.equal(K(1366, 1024), "l1610", "13 吋 iPad 橫向");
    assert.equal(K(1180, 820), "l1610", "11 吋 iPad 橫向");
    assert.equal(K(1024, 1366), "", "13 吋 iPad 直向");
    assert.equal(K(430, 932), "", "iPhone 直放");
    assert.equal(K(932, 430), "", "iPhone 橫放：短邊 430 < 600，照舊直式圖");
    assert.equal(K(1030, 1000), "", "寬高比 1.03（門檻 1.04 以下）");
    assert.equal(K(1060, 1000), "l1610", "寬高比 1.06、短邊 1000");
    assert.equal(K(0, 0), "", "量不到大小");
  },
  "直放用原圖、橫放用 _l1610（iPad 直向／橫向、手機直放／橫放開載入卡）"(SRC) {
    for (const [wh, want] of [[IPAD_P, "data/loading/ld01_liubo.webp"], [IPAD_L, "data/loading/ld01_liubo_l1610.webp"], [PHONE_P, "data/loading/ld01_liubo.webp"], [PHONE_L, "data/loading/ld01_liubo.webp"]]) {
      const E = env(SRC, ...wh); E.start();
      assert.equal(E.im[0].src, want, wh.join("×") + " 第一張");
    }
  },
  "10 張都有對應的橫式檔名（跟 output/w115-loading 的 10 個 _l1610 一一對上），直式檔名照舊"(SRC) {
    const E = env(SRC, ...IPAD_L), ids = JSON.parse(E.R("JSON.stringify(LD_Q.map(x=>x[0]))"))   /* 轉成這邊的陣列，deepEqual 才不會因為 vm 的 Array 原型不同而不等 */, src = E.R("ldSrc");
    assert.equal(ids.length, 10, "載入卡還是 10 張");
    assert.deepEqual(ids.map(id => src(id, "l1610")).sort(), L1610.slice().sort(), "橫式檔名");
    assert.deepEqual(ids.map(id => src(id, "")), ids.map(id => "data/loading/" + id + ".webp"), "直式檔名不變");
    /* 實際輪播一圈：iPad 橫向每張都載成橫式圖 */
    const got = []; E.start();
    for (let n = 0; n < 10; n++) { const a = E.im[n % 2]; got.push(a.src); E.load(a); E.runTo(E.now() + 5200) }
    assert.deepEqual(got.slice().sort(), L1610.slice().sort(), "輪播一圈 10 張都是橫式");
  },
  "轉向：iPad 橫向看完一張轉直向，下一張就換回直式圖；再轉橫又用橫式"(SRC) {
    const E = env(SRC, ...IPAD_L); E.start();
    assert.equal(E.im[0].src, "data/loading/ld01_liubo_l1610.webp");
    E.load(E.im[0]); E.turn(...IPAD_P); E.runTo(5200);
    assert.equal(E.im[1].src, "data/loading/ld02_mengchang.webp", "轉直向後第二張用直式");
    E.load(E.im[1]); E.turn(...IPAD_L); E.runTo(10400);
    assert.equal(E.im[0].src, "data/loading/ld03_hongou_l1610.webp", "再轉橫：第三張用橫式");
  },
  "橫式圖載不到：同源 404 先等 CDN，CDN 也失敗才退回這張的直式圖，直式圖照常淡入、字照常換；這次開 App 這張不再試橫式"(SRC) {
    const E = env(SRC, ...IPAD_L), a = E.im[0]; E.start();
    assert.equal(a.src, "data/loading/ld01_liubo_l1610.webp");
    E.fail(a);
    assert.equal(a.src, CDN + "data/loading/ld01_liubo_l1610.webp", "同源 404：先改去 CDN 補抓，不馬上退回");
    E.fail(a);
    assert.equal(a.src, "data/loading/ld01_liubo.webp", "CDN 也沒有：退回直式圖");
    assert.equal(a.dataset.cdnTry, undefined, "退回時清掉 cdnTry，直式圖同源 404 還能去 CDN 補抓");
    E.load(a); assert.ok(a.classList.contains("on"), "直式圖淡入（不是破圖、不是空白）");
    E.runTo(400); assert.equal(E.parts[".ld-tt"].textContent, "戰國・六博與象棋", "標題照常換上");
    assert.equal(E.im[1].src, "", "退回不跳下一張");
    /* 轉一圈回到 ld01：直接用直式，不再先 404 一次；別張照樣先試橫式 */
    for (let n = 1; n < 10; n++) { E.runTo(E.now() + 5200); const b = E.im[n % 2]; assert.match(b.src, /_l1610\.webp$/, "第 " + (n + 1) + " 張照樣試橫式"); E.load(b) }
    E.runTo(E.now() + 5200); assert.equal(E.im[0].src, "data/loading/ld01_liubo.webp", "ld01 這次開 App 不再試橫式");
  },
  "橫式圖從 CDN 補到：用 CDN 那張，不退回"(SRC) {
    const E = env(SRC, ...IPAD_L), a = E.im[0]; E.start(); E.fail(a);
    assert.equal(a.src, CDN + "data/loading/ld01_liubo_l1610.webp");
    E.load(a); assert.ok(a.classList.contains("on"), "CDN 的橫式圖淡入");
    assert.equal(a.src, CDN + "data/loading/ld01_liubo_l1610.webp", "沒有被換回直式圖");
  },
  "直式圖也載不到（同源、CDN 都沒有）：照舊 0.4 秒後跳下一張，不卡住"(SRC) {
    const E = env(SRC, ...IPAD_P), a = E.im[0]; E.start();
    E.fail(a); assert.equal(a.src, CDN + "data/loading/ld01_liubo.webp", "直式圖同源 404 也先等 CDN");
    E.fail(a); E.runTo(400);
    assert.equal(a.src, "data/loading/ld02_mengchang.webp", "跳下一張（同一個 img 還沒淡入過，繼續用它）");
    assert.equal(a.dataset.cdnTry, undefined, "換下一張清掉 cdnTry");
  },
};
for (const [name, f] of Object.entries(S)) test(name, () => f(LD_SRC));

/* ---------- 改壞驗證 ---------- */
const MUT = [
  ["橫放判斷反過來（> 改 <）", "w/h>LD_SQ", "w/h<LD_SQ"],
  ["拿掉橫式圖退回直式圖", "if(L){LD_BAD[id]=1;L=\"\";set();return}", ""],
  ["拿掉等 CDN（00-util 改 CDN 那一刻就退回）", "if(a.dataset&&a.dataset.cdnTry&&typeof XQ_CDN===\"string\"&&u.indexOf((typeof XQ_CDN_LIVE===\"string\"?XQ_CDN_LIVE:XQ_CDN))===0&&a._ldCdn!==u){a._ldCdn=u;return}", ""],
  ["橫式檔名拼錯（_l1610 改 -l1610）", "(k?\"_\"+k:\"\")", "(k?\"-\"+k:\"\")"],
  ["退回後不記 LD_BAD（每次都再 404）", "LD_BAD[id]=1;L=\"\"", "L=\"\""],
];
test("改壞驗證：每一種改壞都讓至少一個情境失敗（對照組：原始碼全部通過）", () => {
  const ok0 = Object.values(S).every(f => { try { f(LD_SRC); return true } catch (e) { return false } });
  assert.ok(ok0, "對照組（沒改）應該全過");
  for (const [name, a, b] of MUT) {
    assert.ok(LD_SRC.includes(a), "改壞「" + name + "」找不到要改的字：" + a);
    const bad = LD_SRC.split(a).join(b); assert.notEqual(bad, LD_SRC, name + " 沒改到");
    const red = Object.entries(S).filter(([, f]) => { try { f(bad); return false } catch (e) { return true } }).map(([n]) => n.slice(0, 16));
    console.log("改壞「" + name + "」：" + a + " → " + (b || "（刪掉）") + "；紅的情境 " + red.length + " 個：" + red.join("、"));
    assert.ok(red.length > 0, "改壞「" + name + "」測試卻全過");
  }
});

test("圖上 CDN 前（LD_L_CDN 預設 false）：iPad 橫放也照舊用直式圖，一整圈都不去要 _l1610；原始碼預設就是 false", () => {
  assert.match(LD_SRC, /\nlet LD_L_CDN=false;\n/, "預設關著，發布時圖到位才改 true");
  const E = env(LD_SRC, ...IPAD_L, 0, false); E.start(); const got = [];
  for (let n = 0; n < 10; n++) { const a = E.im[n % 2]; got.push(a.src); E.load(a); E.runTo(E.now() + 5200) }
  assert.equal(got[0], "data/loading/ld01_liubo.webp");
  assert.ok(got.every((s) => !/_l1610/.test(s)), "沒有任何一張要橫式圖：" + got.join(","));
});
