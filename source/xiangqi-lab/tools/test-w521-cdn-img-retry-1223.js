// 12/23 W521：正式站的場景底圖有時整張破圖（圖只放 CDN，GitHub Pages 上是 404）。
// 原因：① sw.js 只要有一次 CDN 5xx／網路錯，cdnDown 讓所有檔 2 分鐘不問 CDN，只在 CDN 的圖這段時間一定 404；
//       ② 頁面端 00-util 改用 CDN 網址補抓，但 <img> 沒帶 crossorigin，頁面有 COEP，CDN 回應沒有 Cross-Origin-Resource-Policy，被瀏覽器擋掉。
// 這支管 ②（只靠 ② 圖就補得回來；① 改 sw.js 要動既有測試 test-w304，另外一支 PR）：vm 實跑 00-util 的補抓段落（假 img、假計時器），最後改壞驗證。
// 用法：node source/run-tests.js test-w521-cdn-img-retry-1223.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const UTIL = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "00-util.js"), "utf8");
const CDN = "https://xiangqi-cdn.pages.dev/", SITE = "https://raysonchen2023-cloud.github.io/xiangqi-lab/";
const IMG = "data/canjumap/canju_day_tang.webp";

/* ── 00-util ── */
const part = src => { const a = src.indexOf("const XQ_CDN="), b = src.indexOf("function xqImgCdnWait("); assert.ok(a >= 0 && b > a); return src.slice(a, b) };
function page(src, ua) {
  const ls = [], timers = [], ctx = { URL, location: new URL(SITE + "#/canju"), navigator: { userAgent: ua || "Mozilla/5.0" }, innerWidth: 390, setTimeout: (f, ms) => { timers.push([ms, f]) }, addEventListener: (k, f) => { if (k === "error") ls.push(f) } };
  vm.runInNewContext(part(src), ctx);
  const sets = [];
  const im = { tagName: "IMG", dataset: {}, isConnected: true, complete: true, naturalWidth: 0, crossOrigin: null, _a: IMG,
    getAttribute(k) { return k === "src" ? this._a : null }, get src() { return new URL(this._a, SITE).href }, get currentSrc() { return this.src }, set src(v) { sets.push([v, this.crossOrigin]); this._a = v } };
  return { im, sets, timers, err: t => { for (const f of ls) f({ target: t || im }) }, tick: () => { const [ms, f] = timers.shift(); f(); return ms } };
}
const utA = src => {
  const P = page(src); P.err();
  assert.deepEqual(P.sets, [[CDN + IMG, "anonymous"]], "改用 CDN 網址之前要先帶 crossorigin，不然 COEP 會擋");
  assert.equal(P.timers.length, 0, "CDN 第一次的結果還沒出來，先不排重試");
};
const utB = src => {
  const P = page(src); P.err(); P.err(); const w = [];
  while (P.timers.length) { w.push(P.tick()); P.err() }
  assert.deepEqual(w, [3000, 10000, 30000, 60000], "CDN 也失敗：隔 3、10、30、60 秒再要，然後停");
  assert.equal(P.sets.length, 5); assert.ok(P.sets.every(([u, c]) => u === CDN + IMG && c === "anonymous"));
};
const svgImg = sets => { const A = { href: IMG }; return { tagName: "image", dataset: {}, getAttribute: k => A[k] ?? null, setAttribute: (k, v) => { A[k] = v; sets.push([k, v]) } } };
const utS = src => {
  const P = page(src), sets = []; P.err(svgImg(sets));
  assert.deepEqual(sets, [["crossorigin", "anonymous"], ["href", CDN + IMG]], "SVG <image>（棋盤的棋子、底圖）也要先帶 crossorigin");
};
const utN = src => {
  const P = page(src, "Mozilla/5.0 XQQianqiuApp/1.5"), sets = []; P.err(); P.err(); P.err(); P.err(svgImg(sets));
  assert.deepEqual(P.sets, [[CDN + IMG, null]], "原生 App 的 <img> 不帶 crossorigin、不重試"); assert.equal(P.timers.length, 0);
  assert.deepEqual(sets, [["href", CDN + IMG]], "原生 App 的 SVG <image> 也照舊");
};
test("00-util：網頁版退回 CDN 的 <img> 先帶 crossorigin", () => utA(UTIL));
test("00-util：網頁版退回 CDN 的 SVG <image> 也先帶 crossorigin", () => utS(UTIL));
test("00-util：CDN 那次也失敗，隔一陣子再要、有上限", () => utB(UTIL));
test("00-util：重試前圖已經拿掉、換別張、或已經載好，就不動它；新網址的次數重新算", () => {
  for (const f of [im => { im.isConnected = false }, im => { im._a = "data/x/other.webp" }, im => { im.naturalWidth = 768 }]) { const P = page(UTIL); P.err(); P.err(); f(P.im); P.tick(); assert.equal(P.sets.length, 1) }
  const P = page(UTIL); P.err(); P.err(); P.tick();
  delete P.im.dataset.cdnTry; P.im._a = "data/canjumap/b.webp"; P.err(); P.timers.length = 0; P.err(); assert.equal(P.timers[0][0], 3000);
});
test("00-util：原生 App 照舊——不帶 crossorigin、不重試", () => utN(UTIL));

test("改壞驗證：各改回去一處，上面的檢查要抓得到", async t => {
  const cases = [
    ["<img> 拿掉 crossorigin", UTIL, 'else if(t.tagName==="IMG")t.crossOrigin="anonymous"', "", utA],
    ["SVG <image> 拿掉 crossorigin", UTIL, 'if(svg)t.setAttribute("crossorigin","anonymous");else if', "if(!svg)if", utS],
    ["原生 App 也帶 crossorigin", UTIL, "if(!xqNat()){if(svg)", "if(1){if(svg)", utN],
    ["拿掉重試監聽", UTIL, 'addEventListener("error",e=>xqImgRetry(e.target),true);', "", utB],
  ];
  for (const [name, src, a, b, chk] of cases) {
    assert.equal(src.split(a).length, 2, name + "：要剛好改到一處"); const bad = src.replace(a, () => b); assert.notEqual(bad, src);
    let msg = ""; try { await chk(bad) } catch (e) { assert.equal(e.code, "ERR_ASSERTION", String(e)); msg = e.message.split("\n")[0] }
    assert.ok(msg, name + "：改壞了卻沒抓到"); t.diagnostic(`改壞「${name}」：「${a}」→「${b}」，抓到：${msg}`);
  }
});
