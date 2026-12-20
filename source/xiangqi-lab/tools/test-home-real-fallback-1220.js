// 12/20（P3，審查發現）首頁「寫實」畫風某一張圖載不到（404、斷線）時，只把那一張退回「目前」畫風的同名原圖。
//   07z-homemap.js：HM_REAL_BAD 記這次開 App 載不到的寫實圖；window 擷取監聽 hmRealOnErr 先等 00-util 的 CDN 補抓，CDN 也失敗才記壞、換原圖；
//   hmRealFix 讓之後組出來的網址（首頁開頁、hmwSet 換寬版／退回、經典橫版換夜景）直接用原圖，不再試寫實那張；不改 homeArt 設定。
//   hmwFail 看到 _hmRealSwap（剛退回原圖）就不把寬版記成壞的。
// 驗法：vm 跑 00-util.js 的 xqCdnRel、圖片錯誤監聽原文，加上 07z 的寫實退回整段與 hmwFail 原文；用假的 <img> 觸發錯誤，看 src 怎麼變。
// 用法：node source/run-tests.js test-home-real-fallback-1220.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const M = f => fs.readFileSync(path.join(SRC, "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const U0 = M("00-util.js"), Z0 = M("07z-homemap.js");
const line = (s, re, what) => { const m = s.match(re); assert.ok(m, "找不到 " + what); return m[0] };
const CDN = line(U0, /^const XQ_CDN=.*$/m, "00-util XQ_CDN");
const REL = line(U0, /^const xqCdnRel=.*$/m, "00-util xqCdnRel");
const UERR = line(U0, /^addEventListener\("error",.*cdnTry.*$/m, "00-util 圖片錯誤監聽");
/* 07z 從 HM_REAL_BAD 到掛錯誤監聽那一行（07z 用 setTimeout 晚一拍掛；這裡的 setTimeout 直接跑） */
const ZREAL = (() => { const a = Z0.indexOf("const HM_REAL_BAD={};"); assert.ok(a >= 0, "找不到 07z HM_REAL_BAD");
  const b = Z0.indexOf("\n", Z0.indexOf("hmRealOnErr(e.target)", a));
  assert.ok(b > a, "找不到 07z 寫實退回的錯誤監聽"); return Z0.slice(a, b) })();
const FAIL = line(Z0, /^function hmwFail\(P\)\{[\s\S]*?HMW_BAD\[kk\]=1;hmwSet\(P,""\)\}$/m, "07z hmwFail");

/* 假的 <img>：src 照寫入原樣存（不轉絕對網址，好比對）；dataset 是一般物件 */
function img(src) { const o = { tagName: "IMG", dataset: {}, _s: src, getAttribute(k) { return k === "src" ? this._s : null } };
  Object.defineProperty(o, "src", { get() { return this._s }, set(v) { this._s = String(v) } }); return o }
function env() {
  const hs = [], set = [];
  const c = vm.createContext({ URL, HM_IMGV: "26121601", setTimeout: f => f(), location: { href: "https://app.test/", origin: "https://app.test", pathname: "/" }, xqNat: () => false,
    addEventListener: (t, f, cap) => { if (t === "error") hs.push(f) },
    store: { get: () => "real", set: (k, v) => set.push([k, v]) }, HMW: { p34: {}, l1610: {} }, HMW_BAD: {}, HMW_CL: new Set(), hmwSet: () => set.push(["hmwSet"]) });
  vm.runInContext(`${CDN}\n${REL}\n${UERR}\n${ZREAL}\n${FAIL}\nthis.HM_REAL_BAD=HM_REAL_BAD;this.hmRealFix=hmRealFix;this.XQ=XQ_CDN;this.hmwFail=hmwFail;`, c);
  c.fire = t => { for (const f of hs) f({ target: t }) }; c.sets = set; c.nh = hs.length; return c;
}

test("寫實圖載不到：先等 CDN 補抓，CDN 也失敗才退回同名原圖，並記住這一張", () => {
  const c = env(); assert.equal(c.nh, 2, "00-util 與 07z 各掛一支錯誤監聽");
  const im = img("data/homemap-real/home_summer.webp?v=26121601");
  c.fire(im);
  assert.equal(im.src, c.XQ + "data/homemap-real/home_summer.webp", "第一次失敗：00-util 改去 CDN 補抓，07z 先不退");
  assert.equal(c.HM_REAL_BAD["home_summer.webp"], undefined, "CDN 還沒試完不記壞");
  c.fire(im);
  assert.equal(im.src, "data/homemap/home_summer.webp?v=26121601", "CDN 也失敗：換成同名原圖（相對路徑，補回 ?v=HM_IMGV）");
  assert.equal(c.HM_REAL_BAD["home_summer.webp"], 1, "記住這一張");
  assert.equal(im.dataset.cdnTry, undefined, "清掉 cdnTry，原圖本機載不到時 00-util 還能再去 CDN");
  assert.equal(im._hmRealSwap, 1);
  assert.deepEqual(c.sets, [], "不動 homeArt 設定、不換整頁");
});

test("記住之後：同一張直接用原圖，其他寫實圖照舊、原圖網址不動", () => {
  const c = env(); const im = img("data/homemap-real/home.webp?v=1"); c.fire(im); c.fire(im);
  assert.equal(im.src, "data/homemap/home.webp?v=26121601", "CDN 網址沒有 ?v=，補回 HM_IMGV");
  assert.equal(c.hmRealFix("data/homemap-real/home.webp?v=2"), "data/homemap/home.webp?v=2", "之後組的網址不再試寫實那張");
  assert.equal(c.hmRealFix("data/homemap-real/home_l1610.webp?v=2"), "data/homemap-real/home_l1610.webp?v=2", "沒壞的寫實圖照用");
  assert.equal(c.hmRealFix("data/homemap/home.webp?v=2"), "data/homemap/home.webp?v=2");
  /* 另一個 <img> 又指到那張壞的寫實圖（例如 07hmp 長卷），第一次出錯就直接換，不再等 CDN */
  const im2 = img("data/homemap-real/home.webp?v=1"); c.fire(im2);
  assert.equal(im2.src, "data/homemap/home.webp?v=26121601", "已知壞的不再試 CDN（00-util 已先換 CDN，丟了 ?v=，補回 HM_IMGV）");
  /* 本來就是 CDN 絕對網址（沒有 cdnTry）的寫實圖失敗：直接退 */
  const im3 = img(c.XQ + "data/homemap-real/home_autumn.webp?v=3"); c.fire(im3);
  assert.equal(im3.src, "data/homemap/home_autumn.webp?v=3");
});

test("原圖、別的圖載不到：07z 不插手（照舊交給 00-util）", () => {
  const c = env(); const im = img("data/homemap/home.webp?v=1"); c.fire(im); c.fire(im);
  assert.equal(im.src, c.XQ + "data/homemap/home.webp"); assert.deepEqual(Object.keys(c.HM_REAL_BAD), []);
  const s = img("data/scene/x.webp"); c.fire(s); c.fire(s); assert.equal(s.src, c.XQ + "data/scene/x.webp");
});

test("hmwFail：剛退回原圖的那次錯誤不把寬版記成壞的；之後真的壞了照舊記", () => {
  const c = env(); const im = img("data/homemap-real/home_p34.webp?v=1");
  const P = { dataset: { hmw: "p34" }, querySelector: () => im };
  c.fire(im); c.fire(im); c.hmwFail(P);
  assert.equal(c.HMW_BAD.p34, undefined, "退回原圖不算寬版壞掉"); assert.equal(im._hmRealSwap, 0);
  c.fire(im); c.hmwFail(P);   /* 原圖本機也載不到→00-util 去 CDN：hmwFail 等 CDN */
  assert.equal(c.HMW_BAD.p34, undefined);
  c.fire(im); c.hmwFail(P);   /* CDN 也失敗＝真的壞了 */
  assert.equal(c.HMW_BAD.p34, 1);
});
