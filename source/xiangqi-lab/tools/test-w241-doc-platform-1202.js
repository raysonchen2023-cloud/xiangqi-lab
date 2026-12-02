// 12/2 W241（P1）：Android App 內的隱私說明顯示成 iOS 的寫法（「由 Apple 處理」「從 App Store 下載」）。
// 05-settings.js 的 xqDocVar 原本只分 web-only／app-only，app-only 段落 Android 也照樣顯示；這次加 android-only、ios-only 兩種標記，
// 原生時用 xqDocPlat 判斷平台（Capacitor.getPlatform() → XQNative.android／XQNative.platform → UA）。
// vm 載入真的 00-util.js xqNat、05-settings.js setNat、xqDocPlat、xqDocVar，假的 window／navigator 模擬網頁、Android、iOS 三種環境。
// 用法：node --test xiangqi-lab/tools/test-w241-doc-platform-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const M = f => fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a + " … " + b); return s.slice(i, j) };
const lineOf = (s, a) => { const i = s.indexOf(a); assert.ok(i >= 0, "找不到：" + a); const j = s.indexOf("\n", i); return s.slice(i, j < 0 ? s.length : j) };
const U = M("00-util.js"), S = M("05-settings.js");
const CODE = lineOf(U, "function xqNat(){") + "\n" + lineOf(S, "function setNat(){") + "\n" + between(S, "function xqDocPlat(", "function xqDocBtns(")
  + ";this.setNat=setNat;this.xqDocPlat=xqDocPlat;this.xqDocVar=xqDocVar";

const UA_WEB = "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/133.0 Safari/537.36";
const UA_WEB_ANDROID = "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/133.0 Mobile Safari/537.36";
const UA_AND = "Mozilla/5.0 (Linux; Android 14; wv) AppleWebKit/537.36 Chrome/133.0 Mobile Safari/537.36 XQQianqiuApp/1";
const UA_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 XQQianqiuApp/1";
const UA_IPAD = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) XQQianqiuApp/1";
/* 環境：window 欄位照實際平台給——iOS 由 native-bridge.js 設 XQ_NATIVE＝true、XQNative.platform；Android 由 MainActivity 注入 XQNative{android:true}、不設 XQ_NATIVE（靠 UA 的 XQQianqiuApp/） */
const ENV = {
  web: { window: {}, ua: UA_WEB },
  webAndroidPhone: { window: {}, ua: UA_WEB_ANDROID },
  android: { window: { Capacitor: { getPlatform: () => "android" }, XQNative: { android: true } }, ua: UA_AND },
  ios: { window: { XQ_NATIVE: true, Capacitor: { getPlatform: () => "ios" }, XQNative: { platform: "ios" } }, ua: UA_IOS },
};
function kit(env) { const ctx = { window: env.window, navigator: { userAgent: env.ua } }; vm.createContext(ctx); vm.runInContext(CODE, ctx); return ctx }
/* 實際呼叫端（05-settings.js 開文件那一行）：xqDocVar(t,setNat()) */
const show = (env, t) => { const K = kit(env); return K.xqDocVar(t, K.setNat()) };

const TAGS = ["web-only", "app-only", "android-only", "ios-only"];
const block = tag => `<!--${tag}-->\n【${tag}】\n<!--/${tag}-->`;
const DOC = "# 隱私\n開頭\n" + TAGS.map(block).join("\n") + "\n結尾";
const seen = out => TAGS.filter(t => out.includes("【" + t + "】"));
const noMarks = out => assert.ok(!/<!--\/?(web|app|android|ios)-only-->/.test(out), "轉換後不留標記：" + out);

test("網頁版：只顯示 web-only；app-only、android-only、ios-only 都不顯示（Android 手機瀏覽器也一樣）", () => {
  for (const k of ["web", "webAndroidPhone"]) {
    const K = kit(ENV[k]); assert.equal(K.setNat(), false, k + " 不是原生");
    const o = show(ENV[k], DOC); assert.deepEqual(seen(o), ["web-only"], k); noMarks(o);
    assert.ok(o.startsWith("# 隱私\n開頭\n") && o.endsWith("\n結尾"), "標記外的內容照舊");
  }
});
test("原生 Android：顯示 app-only、android-only；不顯示 web-only、ios-only", () => {
  const K = kit(ENV.android); assert.equal(K.setNat(), true); assert.equal(K.xqDocPlat(), "android");
  const o = show(ENV.android, DOC); assert.deepEqual(seen(o), ["app-only", "android-only"]); noMarks(o);
});
test("原生 iOS：顯示 app-only、ios-only；不顯示 web-only、android-only", () => {
  const K = kit(ENV.ios); assert.equal(K.setNat(), true); assert.equal(K.xqDocPlat(), "ios");
  const o = show(ENV.ios, DOC); assert.deepEqual(seen(o), ["app-only", "ios-only"]); noMarks(o);
});
test("直接傳平台字串也照同一套：false／\"android\"／\"ios\"", () => {
  const K = kit(ENV.web);
  assert.deepEqual(seen(K.xqDocVar(DOC, false)), ["web-only"]);
  assert.deepEqual(seen(K.xqDocVar(DOC, "android")), ["app-only", "android-only"]);
  assert.deepEqual(seen(K.xqDocVar(DOC, "ios")), ["app-only", "ios-only"]);
});
test("平台判斷照既有寫法：Capacitor.getPlatform() 優先，再看 XQNative，最後看 UA（有 Android 是 Android，其他當 iOS）", () => {
  const P = (window, ua) => kit({ window, ua }).xqDocPlat();
  /* Capacitor 說的算（就算 UA 對不上） */
  assert.equal(P({ Capacitor: { getPlatform: () => "android" } }, UA_IOS), "android");
  assert.equal(P({ Capacitor: { getPlatform: () => "ios" } }, UA_AND), "ios");
  /* Capacitor 給 web 或丟錯 → 看 XQNative */
  assert.equal(P({ Capacitor: { getPlatform: () => "web" }, XQNative: { android: true } }, "x"), "android");
  assert.equal(P({ Capacitor: { getPlatform: () => { throw new Error("x") } }, XQNative: { platform: "ios" } }, "x"), "ios");
  /* 都沒有 → UA */
  assert.equal(P({}, UA_AND), "android"); assert.equal(P({}, UA_IOS), "ios"); assert.equal(P({}, UA_IPAD), "ios");
  assert.equal(P({}, "XQQianqiuApp/1"), "ios");
  /* Capacitor 丟錯、沒有 XQNative，UA 有 Android：照 UA */
  assert.equal(P({ Capacitor: { getPlatform: () => { throw new Error("x") } } }, UA_AND), "android");
  /* 認不出平台的原生（UA 沒有 Android）：當 iOS，跟改版前原生版看到的一樣 */
  const K = kit({ window: { XQ_NATIVE: true }, ua: "XQQianqiuApp/1" }); assert.equal(K.setNat(), true);
  assert.deepEqual(seen(K.xqDocVar(DOC, K.setNat())), ["app-only", "ios-only"]);
  /* 舊測試只抽出 xqDocVar（沒有 xqDocPlat）時傳 true：也當 iOS */
  const only = vm.runInNewContext(between(S, "function xqDocVar(", "function xqDocBtns(") + ";xqDocVar");
  assert.deepEqual(seen(only(DOC, true)), ["app-only", "ios-only"]); assert.deepEqual(seen(only(DOC, false)), ["web-only"]);
  /* 舊的呼叫法 xqDocVar(t,true) 在 Android 環境也會認出 Android */
  assert.deepEqual(seen(kit(ENV.android).xqDocVar(DOC, true)), ["app-only", "android-only"]);
  assert.deepEqual(seen(kit(ENV.ios).xqDocVar(DOC, true)), ["app-only", "ios-only"]);
});
test("巢狀：app-only 裡面再包 android-only／ios-only，各平台只看到自己的那段", () => {
  const T = "a\n<!--app-only-->\nA1\n<!--ios-only-->\nI\n<!--/ios-only-->\n<!--android-only-->\nD\n<!--/android-only-->\nA2\n<!--/app-only-->\nz";
  assert.equal(show(ENV.web, T), "a\nz");
  assert.equal(show(ENV.android, T), "a\nA1\nD\nA2\nz");
  assert.equal(show(ENV.ios, T), "a\nA1\nI\nA2\nz");
  /* 行內：同一行裡的標記只拿掉那一段 */
  const L = "由<!--ios-only--> Apple<!--/ios-only--><!--android-only--> Google Play<!--/android-only--><!--web-only--> 瀏覽器<!--/web-only-->處理";
  assert.equal(show(ENV.ios, L), "由 Apple處理"); assert.equal(show(ENV.android, L), "由 Google Play處理"); assert.equal(show(ENV.web, L), "由 瀏覽器處理");
  /* 表格：整行標記連行拿掉，表格不斷開 */
  const TB = "| 項目 | 說明 |\n|---|---|\n<!--ios-only-->\n| 商店 | App Store |\n<!--/ios-only-->\n<!--android-only-->\n| 商店 | Google Play |\n<!--/android-only-->\n| 結尾 | x |";
  assert.equal(show(ENV.android, TB), "| 項目 | 說明 |\n|---|---|\n| 商店 | Google Play |\n| 結尾 | x |");
  assert.equal(show(ENV.ios, TB), "| 項目 | 說明 |\n|---|---|\n| 商店 | App Store |\n| 結尾 | x |");
  assert.equal(show(ENV.web, TB), "| 項目 | 說明 |\n|---|---|\n| 結尾 | x |");
  /* 同種標記巢狀：要兩個結束標記才算出來 */
  const SAME = "<!--ios-only-->\nx\n<!--ios-only-->\ny\n<!--/ios-only-->\nz\n<!--/ios-only-->\nend";
  assert.equal(show(ENV.android, SAME), "end"); assert.equal(show(ENV.ios, SAME), "x\ny\nz\nend");
  /* 不顯示的段落裡包著會顯示的標記：外層不顯示就整段不顯示 */
  const IN = "<!--web-only-->\nW\n<!--android-only-->\nD\n<!--/android-only-->\nW2\n<!--/web-only-->\nend";
  assert.equal(show(ENV.android, IN), "end"); assert.equal(show(ENV.web, IN), "W\nW2\nend");
});
test("標記沒關好：沒關的段落藏到文件結尾；多出來或對不上的結束標記不會提早結束別種段落", () => {
  const OPEN = "前\n<!--ios-only-->\nI\n後面全部";
  assert.equal(show(ENV.android, OPEN), "前"); assert.equal(show(ENV.ios, OPEN), "前\nI\n後面全部"); assert.equal(show(ENV.web, OPEN), "前");
  /* android-only 段落中間出現 ios-only 的結束標記（寫錯）：Android 以外照樣藏到 android-only 自己的結束標記 */
  const BAD = "<!--android-only-->\nD1\n<!--/ios-only-->\nD2\n<!--/android-only-->\nend";
  assert.equal(show(ENV.ios, BAD), "end"); assert.equal(show(ENV.web, BAD), "end"); assert.equal(show(ENV.android, BAD), "D1\nD2\nend");
  /* 沒有開頭的結束標記：不影響後面 */
  const STRAY = "<!--/android-only-->\na\n<!--ios-only-->\nI\n<!--/ios-only-->\nb";
  assert.equal(show(ENV.android, STRAY), "a\nb"); assert.equal(show(ENV.ios, STRAY), "a\nI\nb");
});
test("〔原始碼〕開文件的地方照舊傳 setNat()，07gc-native 包一層時把 nat 原樣傳下去", () => {
  assert.ok(S.includes("t=xqDocVar(t,setNat());"), "05-settings 開文件");
  assert.ok(M("07gc-native.js").includes("xqDocVar=function(t,nat){return xqDocEnNote(f0(xqDocClean(gcnDocFeat(t)),nat))}"), "07gc-native 包一層");
  /* xqDocPlat 這個全域名稱只在 05-settings 定義一次 */
  const defs = fs.readdirSync(path.join(ROOT, "xiangqi-db", "m")).filter(f => f.endsWith(".js")).reduce((n, f) => n + (M(f).match(/function xqDocPlat\(/g) || []).length, 0);
  assert.equal(defs, 1);
});
