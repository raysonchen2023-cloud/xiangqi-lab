// 12/09 下載量 PDCA 第一輪：網頁版每日同題結算加「下載 App，離線解題」（iMac Claude 1）。
// 驗：①iPhone／iPad（含 iPad 桌面模式：Macintosh＋觸控）只給 App Store；Android 只給 Google Play（帶 UTM referrer）；桌面兩家都給
//     ②原生 App（xqNat() 為真）一個字都不出 ③結算卡 dqDoneHTML 真的接上 dqStoreHTML ④英文字典有這一句 ⑤改壞驗證
// 用 vm 跑 07dq-daily.js 裡真的 DQ_STORE、dqStorePlat、dqStoreHTML。
// 用法：node source/run-tests.js test-dq-store-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const DQ = M("07dq-daily.js"), I18N = M("07i18n.js");
function cut(src) {
  const i = src.indexOf("const DQ_STORE="), j = src.indexOf("function dqDoneHTML(");
  assert.ok(i >= 0 && j > i, "07dq-daily.js 找不到 DQ_STORE～dqDoneHTML 那段");
  return src.slice(i, j);
}
function load(src, ua, tp, nat) {
  const c = { navigator: { userAgent: ua, maxTouchPoints: tp }, xqNat: () => !!nat };
  vm.createContext(c); vm.runInContext(cut(src) + ";this.dqStoreHTML=dqStoreHTML;this.dqStorePlat=dqStorePlat;this.DQ_STORE=DQ_STORE;", c);
  return c;
}
const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
  ipadDesk: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15",
  android: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36",
  desktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
};
const has = (h, s) => h.indexOf(s) >= 0;

test("iPhone 和 iPad（含桌面模式）只給 App Store", () => {
  for (const [ua, tp] of [[UA.iphone, 5], [UA.ipadDesk, 5]]) {
    const h = load(DQ, ua, tp).dqStoreHTML();
    assert.ok(has(h, "https://apps.apple.com/tw/app/id6838687194"), "要有 App Store 連結");
    assert.ok(!has(h, "play.google.com"), "不該有 Google Play");
    assert.ok(has(h, "下載 App，離線解題"));
  }
});

test("Android 只給 Google Play，帶 UTM referrer", () => {
  const c = load(DQ, UA.android, 5), h = c.dqStoreHTML();
  assert.ok(!has(h, "apps.apple.com"), "不該有 App Store");
  assert.ok(has(h, "id=com.raysonchen.xiangqiqianqiu&amp;referrer=") || has(h, "id=com.raysonchen.xiangqiqianqiu&referrer="), "要有 Google Play 連結");
  const ref = decodeURIComponent(c.DQ_STORE.AND.split("referrer=")[1]);
  assert.equal(ref, "utm_source=web&utm_medium=daily_result&utm_campaign=pdca1");
});

test("桌面（沒有觸控的 Mac、Windows）兩家都給，連結另開分頁", () => {
  for (const [ua, tp] of [[UA.desktop, 0], [UA.ipadDesk, 0]]) {
    const h = load(DQ, ua, tp).dqStoreHTML();
    assert.ok(has(h, "apps.apple.com") && has(h, "play.google.com"), "兩家都要有：" + ua.slice(13, 40));
    assert.equal((h.match(/target="_blank" rel="noopener"/g) || []).length, 2, "兩顆都另開分頁、帶 noopener");
  }
});

test("原生 App 不顯示", () => {
  for (const ua of Object.values(UA)) assert.equal(load(DQ, ua, 5, true).dqStoreHTML(), "", "原生 App 不該出下載鈕");
});

test("結算卡接上下載列，字典有英文", () => {
  assert.ok(DQ.indexOf("${dqSqHTML(r)}${dqBtnHTML()}${dqStoreHTML()}</div>") >= 0, "dqDoneHTML 要在分享鈕後面接 dqStoreHTML()");
  assert.ok(I18N.indexOf('"下載 App，離線解題":"Get the app and solve offline"') >= 0, "07i18n 字典要有這句的英文");
});

test("改壞驗證：拿掉原生判斷、平台判斷寫反、UTM 拿掉，都要抓到", () => {
  const noNat = DQ.replace('if(typeof xqNat==="function"&&xqNat())return"";', "");
  assert.notEqual(noNat, DQ, "改壞沒改到"); assert.notEqual(load(noNat, UA.iphone, 5, true).dqStoreHTML(), "");
  const swapPlat = DQ.replace('if(/Android/i.test(ua))return"and"', 'if(/Android/i.test(ua))return"ios"');
  assert.notEqual(swapPlat, DQ, "改壞沒改到"); assert.ok(!has(load(swapPlat, UA.android, 5).dqStoreHTML(), "play.google.com"));
  const noUtm = DQ.replace('utm_campaign=pdca1")', 'utm_campaign=")')   /* 註解也寫了同一串，要改的是程式裡那串（後面接引號和括號） */;
  assert.notEqual(noUtm, DQ, "改壞沒改到");
  assert.notEqual(decodeURIComponent(load(noUtm, UA.android, 5).DQ_STORE.AND.split("referrer=")[1]), "utm_source=web&utm_medium=daily_result&utm_campaign=pdca1");
});
