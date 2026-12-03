// W93（11/29，開發者選「做：顯示更新提示頁」）：Android 7 原廠 WebView（Chrome 53）開 App 只看到「畫面沒有載入成功／Uncaught SyntaxError」和沒用的「修復並重新開啟」。
// 修法：m.html 開機安全網偵測 Android 而且 Chrome 主版號 < 80，改顯示「請到 Play 商店更新 Android System WebView」、不放修復鈕、版面撐滿寬度。
// 這裡用 vm 跑 m.html 裡那段真的安全網程式（假的 window、document、計時器），各種 UA 看畫面；另外確認那段只用舊瀏覽器看得懂的寫法；改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w93-oldwv-page-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const HTML = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m.html"), "utf8").replace(/\r\n/g, "\n");
const grab = (h) => {
  const a = h.indexOf("// 安全網：打開 4 秒後畫面還是空的");
  assert.ok(a > 0, "m.html 要有開機安全網那段");
  const b = h.indexOf("</script>", a);
  return h.slice(a, b);
};
const SRC = grab(HTML);

/* 跑一次安全網：ua、language、錯誤訊息；回傳 #view 的內容、有沒有修復鈕 */
function run(src, { ua, lang = "zh-TW", err = "Uncaught SyntaxError: Unexpected token ." }) {
  let onErr = null; const timers = [];
  const view = { children: [], innerHTML: "" }, fix = { onclick: null };
  const document = { getElementById: (id) => id === "view" ? view : id === "xqFix" ? (view.innerHTML.includes('id="xqFix"') ? fix : null) : null };
  const window = { addEventListener: (t, f) => { if (t === "error") onErr = f }, navigator: { userAgent: ua, language: lang }, caches: null };
  const ctx = { window, document, navigator: window.navigator, location: { pathname: "/", replace() { }, reload() { } }, setTimeout: (f) => { timers.push(f); return timers.length }, Date, String, Promise };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  assert.ok(onErr, "安全網有登記 error 事件");
  onErr({ message: err });
  for (let i = 0; i < 5 && timers.length; i++) timers.shift()();   /* 4 秒那次檢查（有錯誤就不再等） */
  return { html: view.innerHTML, hasFix: view.innerHTML.includes('id="xqFix"') };
}
const UA = (c, android = true) => android ? `Mozilla/5.0 (Linux; Android 7.0; SM-G930F Build/NRD90M; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/${c}.0.2785.124 Mobile Safari/537.36` : `Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${c}.0.0.0 Safari/537.36`;

test("Android 原廠 WebView Chrome 53：顯示「更新 Android System WebView」，不放沒用的修復鈕，版面撐滿寬度", () => {
  const o = run(SRC, { ua: UA(53) });
  assert.match(o.html, /需要更新 Android System WebView/);
  assert.match(o.html, /Play 商店/);
  assert.match(o.html, /Chrome 53/);
  assert.equal(o.hasFix, false, "舊 WebView 不放修復鈕（清快取也沒用）");
  assert.match(o.html, /width:100%/);
  assert.match(o.html, /Unexpected token/, "錯誤訊息照樣留著，方便回報");
});

test("Android Chrome 79 也算太舊；Chrome 80、119 照舊顯示「畫面沒有載入成功」和修復鈕", () => {
  assert.match(run(SRC, { ua: UA(79) }).html, /需要更新 Android System WebView/);
  for (const c of [80, 119]) { const o = run(SRC, { ua: UA(c) }); assert.match(o.html, /畫面沒有載入成功/, "Chrome " + c); assert.equal(o.hasFix, true, "Chrome " + c) }
});

test("不是 Android（電腦、iPhone）就算版本舊也照舊顯示修復鈕；英文系統的提示是英文", () => {
  const pc = run(SRC, { ua: UA(53, false) });
  assert.match(pc.html, /畫面沒有載入成功/); assert.equal(pc.hasFix, true);
  const ip = run(SRC, { ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 12_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148" });
  assert.equal(ip.hasFix, true);
  const en = run(SRC, { ua: UA(53), lang: "en-US" });
  assert.match(en.html, /Please update Android System WebView/); assert.match(en.html, /Play Store/); assert.equal(en.hasFix, false);
});

test("〔原始碼〕安全網那段只用舊瀏覽器看得懂的寫法（沒有箭頭函式、const、let、樣板字串、?.、??）", () => {
  const code = SRC.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\/\/.*$/gm, "");
  for (const [re, what] of [[/=>/, "箭頭函式"], [/\bconst\b/, "const"], [/\blet\b/, "let"], [/`/, "樣板字串"], [/\?\./, "?."], [/\?\?/, "??"]]) assert.ok(!re.test(code), "安全網裡有 " + what + "，舊 WebView 會連這段都跑不起來");
});

test("改壞驗證：拿掉舊 WebView 那個判斷，Chrome 53 會回到沒用的修復鈕（要被上面抓到）", () => {
  const bad = SRC.replace(/if\(\/Android\/\.test\(ua\)&&cm&&\+cm\[1\]<80\)/, "if(false)");
  assert.notEqual(bad, SRC, "改壞的取代要真的換到");
  const o = run(bad, { ua: UA(53) });
  assert.equal(o.hasFix, true); assert.doesNotMatch(o.html, /需要更新 Android System WebView/);
});
