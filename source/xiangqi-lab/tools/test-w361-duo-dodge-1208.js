// 12/08 W361：Duo 外螢幕（466×678）首頁「同桌對弈」標籤壓到底部那條的「楔子」。
// 原因：mnqDodge 只在開頁後 0／90／760ms 和 resize 量；「更多玩法 ›」、英文換行、字型載入讓底部那條之後才變高，標籤沒再讓。
// 修法：底部那條掛 ResizeObserver（變大小就再讓一次）＋ document.fonts.ready 再讓一次；重疊判斷抽成純函式 mnqHit。
// 這裡用 vm 實跑 mnqHit、mnqDodge、mnqHomeBtn（假 DOM），模擬底部那條在 760ms 之後長高，確認標籤被推開；含改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w361-duo-dodge-1208.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07mnq-mainquest.js"), "utf8");

/* 從原始碼取出一個 top-level function（照大括號配對） */
function grab(src, name) {
  const i = src.indexOf("function " + name + "(");
  if (i < 0) throw Error("找不到 " + name);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}

/* 假 DOM：一個標籤（同桌對弈）、底部那條（楔子在裡面）；底部那條的高度可以改，改了就叫 ResizeObserver */
function world(src, opt) {
  opt = opt || {};
  const ros = [], timers = [];
  const rect = (t, b, l, r) => ({ top: t, bottom: b, left: l, right: r, width: r - l, height: b - t });
  const barBox = { top: 430, bottom: 640 };   /* 一開始：只有「楔子」，頂在 430 */
  const spotBase = rect(395, 420, 146, 250);  /* 同桌對弈：底在 420，離 430 有 10px，不用讓 */
  const spot = {
    style: { marginTop: "" }, cls: new Set(),
    classList: { contains: (c) => spot.cls.has(c), add: (c) => spot.cls.add(c), remove: (c) => spot.cls.delete(c) },
    getBoundingClientRect() { const m = parseFloat(spot.style.marginTop) || 0; return rect(spotBase.top + m, spotBase.bottom + m, spotBase.left, spotBase.right); },
  };
  const bar = {
    firstChild: null, contains: (x) => x !== spot, insertBefore() {}, querySelector: () => null,
    getBoundingClientRect: () => rect(barBox.top, barBox.bottom, 124, 342),
  };
  const P = { isConnected: true, querySelector: (s) => (s === ".hm-go-bar" ? bar : null), querySelectorAll: () => [spot] };
  const v = { querySelector: (s) => (s === ".home-page" ? P : null) };
  const ctx = {
    document: {
      createElement: () => ({ dataset: {}, setAttribute() {}, style: {} }), getElementById: () => null,
      fonts: opt.noFonts ? undefined : { ready: { then(f) { ctx.__fonts = f; } } },
    },
    addEventListener() {}, removeEventListener() {},
    requestAnimationFrame: (f) => timers.push(f), setTimeout: (f) => timers.push(f),
    ResizeObserver: opt.noRO ? undefined : class { constructor(cb) { this.cb = cb; ros.push(this); } observe(t) { this.t = t; } disconnect() { this.off = 1; } },
    mnqCss() {}, mnqHomeSync() {}, r07HitSoon() { ctx.__hit = (ctx.__hit | 0) + 1; },
  };
  vm.createContext(ctx);
  vm.runInContext([grab(src, "mnqHit"), grab(src, "mnqDodge"), grab(src, "mnqHomeBtn")].join("\n"), ctx);
  return {
    ctx, spot, bar, ros, P,
    open() { ctx.mnqHomeBtn(v); timers.splice(0).forEach((f) => f()); },   /* 開頁：0／90／760ms 那三次都跑完 */
    grow(top) { barBox.top = top; ros.forEach((o) => { if (!o.off && o.t === bar) o.cb([]); }); },   /* 760ms 之後底部那條長高 */
    fonts() { if (ctx.__fonts) ctx.__fonts(); },
    gap() { return barBox.top - spot.getBoundingClientRect().bottom; },
  };
}

test("mnqHit：重疊、貼太近、左右錯開、沒重疊", () => {
  const ctx = vm.createContext({});
  vm.runInContext(grab(SRC, "mnqHit"), ctx);
  const R = { top: 407, bottom: 600, left: 124, right: 342 };
  assert.equal(ctx.mnqHit({ top: 395, bottom: 418, left: 146, right: 250 }, R), 17);   /* 截圖那樣壓到 11px → 推 11＋6 */
  assert.equal(ctx.mnqHit({ top: 380, bottom: 403, left: 146, right: 250 }, R), 2);    /* 差 4px，小於 6 也要讓 */
  assert.equal(ctx.mnqHit({ top: 380, bottom: 401, left: 146, right: 250 }, R), 0);    /* 剛好差 6px 不用讓 */
  assert.equal(ctx.mnqHit({ top: 395, bottom: 418, left: 0, right: 110 }, R), 0);      /* 左右錯開 */
  assert.equal(ctx.mnqHit({ top: 601, bottom: 630, left: 146, right: 250 }, R), 0);    /* 在底部那條下面 */
});

test("底部那條在 760ms 之後長高（更多玩法、英文換行），同桌對弈會再讓開", () => {
  const w = world(SRC);
  w.open();
  assert.equal(w.spot.style.marginTop, "", "一開始沒重疊，不該推");
  assert.equal(w.ros.length, 1, "要掛一個 ResizeObserver");
  assert.equal(w.ros[0].t, w.bar, "ResizeObserver 要看底部那條");
  w.grow(407);   /* 「楔子」往上長到 407，壓到底在 420 的標籤 */
  assert.ok(w.gap() >= 6, "長高後標籤跟底部那條要留 6px，現在差 " + w.gap());
  assert.ok(w.spot.cls.has("mnq-dg"));
  assert.ok(w.ctx.__hit >= 1, "推完要叫 r07HitSoon 重算點選範圍");
  w.grow(300);   /* 再長高（兩顆都換行） */
  assert.ok(w.gap() >= 6, "再長高也要讓開，現在差 " + w.gap());
});

test("字型載入完再讓一次", () => {
  const w = world(SRC, { noRO: true });
  w.open();
  w.grow(407);   /* 沒有 ResizeObserver 的舊瀏覽器：長高當下不會讓 */
  w.fonts();
  assert.ok(w.gap() >= 6, "fonts.ready 之後要讓開，現在差 " + w.gap());
});

test("沒有 ResizeObserver、沒有 document.fonts 也不會壞", () => {
  const w = world(SRC, { noRO: true, noFonts: true });
  assert.doesNotThrow(() => w.open());
});

test("頁面離開後 ResizeObserver 會斷開", () => {
  const w = world(SRC);
  w.open();
  w.P.isConnected = false;   /* 換頁：首頁那塊已經拿掉 */
  w.grow(407);
  assert.equal(w.ros[0].off, 1, "頁面拿掉後要 disconnect");
  assert.equal(w.spot.style.marginTop, "", "頁面拿掉後不該再推");
});

test("改壞驗證：拿掉 ResizeObserver／fonts.ready、mnqHit 不留 6px，測試要抓到", () => {
  const bad1 = SRC.replace("ro.observe(bar)", "0");
  assert.notEqual(bad1, SRC);
  const w1 = world(bad1, { noFonts: true }); w1.open(); w1.grow(407);
  assert.ok(w1.gap() < 6, "拿掉 observe 後應該又壓到（改壞驗證沒抓到）");

  const bad2 = SRC.replace("document.fonts.ready.then(dg,()=>{})", "0");
  assert.notEqual(bad2, SRC);
  const w2 = world(bad2, { noRO: true }); w2.open(); w2.grow(407); w2.fonts();
  assert.ok(w2.gap() < 6, "拿掉 fonts.ready 後應該又壓到（改壞驗證沒抓到）");

  const bad3 = SRC.replace("Math.ceil(q.bottom-R.top+6)", "Math.ceil(q.bottom-R.top)");
  assert.notEqual(bad3, SRC);
  const ctx = vm.createContext({}); vm.runInContext(grab(bad3, "mnqHit"), ctx);
  assert.notEqual(ctx.mnqHit({ top: 395, bottom: 418, left: 146, right: 250 }, { top: 407, bottom: 600, left: 124, right: 342 }), 17);
});
