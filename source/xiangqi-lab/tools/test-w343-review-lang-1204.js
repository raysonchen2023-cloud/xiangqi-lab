/* W343⑥⑦（12/04，Windows Claude 2 預驗 #476 時看到）：
   ⑦ Android 評分小視窗照手機語言、不照 App 語言：App 設繁中、手機是英文時跳英文。Android 外掛 XQReviewPlugin 本來就讀 lang（沒給才照手機），
     是 07rv-review.js 呼叫 requestReview() 沒帶。改成 requestReview({lang:rvLang()})，rvLang 照 App 的語言（i18nLang）給 zh 或 en。
   ⑥ 07rv-review.js 檔頭寫 Android 用 Play In-App Review、系統沒顯示也回 ok，跟實際（自己的小視窗＋開商店頁、回 action）不符，改成兩平台各自的做法。
   不開瀏覽器：vm 跑整支 07rv-review.js，計時器、存檔、XQNative 都用假的；改壞驗證拿同一套檢查跑改壞的程式。 */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07rv-review.js"), "utf8");

/* lang：i18nLang() 回什麼（沒給＝沒有 i18nLang 這個函式）；回傳 requestReview 收到的參數 */
async function ask(lang, src = SRC) {
  const got = [], timers = [];
  let now = Date.UTC(2026, 11, 4, 4);
  const mem = { rvAsk: { n: 5, at: [] } };
  const ctx = {
    console, Math, JSON, Promise, Array, Object, Number, String, Error,
    Date: { now: () => now },
    setTimeout: (f, ms) => { timers.push({ f, at: now + ms }); return timers.length },
    clearTimeout: () => {},
    addEventListener: () => {},
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = v } },
    toast: () => {}, prompt: () => {},
    location: { origin: "https://xq.example", pathname: "/m.html", href: "https://xq.example/m.html" },
    navigator: {}, dqAll: () => ({ d: {} }), dqRecord: (k, r) => r,
  };
  ctx.window = ctx;
  ctx.Capacitor = { getPlatform: () => "android" };
  ctx.XQNative = { has: (n) => n === "XQReview", plug: (n) => (n === "XQReview" ? { requestReview: (a) => { got.push(a); return Promise.resolve({ ok: true, action: "later" }) } } : null) };
  if (lang) ctx.i18nLang = () => lang;
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  const p = ctx.xqReviewAsk("test");
  now += 3000;
  for (const t of timers) if (t.at <= now) t.f();
  await p;
  return got;
}

async function chkLang(src = SRC) {
  const zh = await ask("zh", src), en = await ask("en", src), none = await ask(null, src);
  assert.equal(zh.length, 1, "叫了一次評分");
  assert.deepEqual(JSON.parse(JSON.stringify(zh[0] || null)), { lang: "zh" }, "App 是繁中要帶 lang:zh");
  assert.deepEqual(JSON.parse(JSON.stringify(en[0] || null)), { lang: "en" }, "App 是英文要帶 lang:en");
  assert.deepEqual(JSON.parse(JSON.stringify(none[0] || null)), { lang: "zh" }, "沒有 i18nLang 時預設繁中");
}

test("⑦ 評分邀請帶 App 的語言（不照手機語言）", async () => {
  await chkLang();
});

test("〔原始碼〕⑥ 檔頭照實寫兩平台各自的做法", () => {
  const head = SRC.slice(0, SRC.indexOf("*/"));
  assert.match(head, /iOS 用系統的 SKStoreReviewController/);
  assert.match(head, /Android 是 App 自己的小視窗＋按「去評分」開 Google Play 商店頁/);
  assert.match(head, /action＝rate／later／dismiss／busy/);
  assert.doesNotMatch(head, /Android Play In-App Review；/, "舊的錯誤說法要拿掉");
});

/* ⑧ 分享面板按鈕字樣：Android 原生有 XQNative.share、WebView 沒有 navigator.share，按鈕卻寫「複製連結」。
   xqCanShare 跟 xqShareApp 同一個判斷；02-shell 的按鈕字樣改看它。 */
function canShare(env, src = SRC) {
  const ctx = { console, navigator: env.nav || {}, store: { get: (k, d) => d, set: () => {} }, addEventListener: () => {} };
  ctx.window = ctx;
  if (env.nat) ctx.XQNative = { share: () => Promise.resolve() };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.xqCanShare();
}
function chkCan(src = SRC) {
  assert.equal(canShare({ nat: true }, src), true, "原生有 XQNative.share、沒有 navigator.share：要算能分享");
  assert.equal(canShare({ nav: { share: () => {} } }, src), true, "網頁有 navigator.share：能分享");
  assert.equal(canShare({}, src), false, "兩個都沒有：只能複製");
}

test("⑧ xqCanShare 跟 xqShareApp 同一個判斷（原生分享也算）", () => {
  chkCan();
});

test("〔原始碼〕⑧ 分享面板按鈕字樣看 xqCanShare，沒有這個函式才看 navigator.share", () => {
  const SH = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "02-shell.js"), "utf8");
  const line = SH.split("\n").find(l => l.includes('id="sh"'));
  assert.ok(line, "找得到分享按鈕那一行");
  assert.ok(line.includes('(typeof xqCanShare==="function"?xqCanShare():navigator.share)?"用 LINE／訊息分享連結":"複製連結"'), line);
  assert.equal(SH.includes('${navigator.share?"用 LINE／訊息分享連結"'), false, "舊的只看 navigator.share 要拿掉");
});

test("改壞驗證：xqCanShare 只看 navigator.share 就抓得到", () => {
  const BAD = SRC.replace('return!!(N&&typeof N.share==="function")||', "return ");
  assert.notEqual(BAD, SRC, "要真的改到");
  assert.throws(() => chkCan(BAD));
});

test("改壞驗證：呼叫時不帶 lang 就抓得到", async () => {
  const BAD = SRC.replace('requestReview({lang:rvLang()})', "requestReview()");
  assert.notEqual(BAD, SRC, "要真的改到");
  await assert.rejects(chkLang(BAD));
  const BAD2 = SRC.replace('i18nLang()==="en"?"en":"zh"', '"zh"');
  assert.notEqual(BAD2, SRC);
  await assert.rejects(chkLang(BAD2), "英文介面也給 zh 要抓到");
});
