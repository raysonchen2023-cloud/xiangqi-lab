/* W347／W348（12/04）build-variant.js 的 nativeGapMissing：變體的 MainActivity.java 會整個蓋掉共用版，
   共用版新註冊的外掛、XQNative 橋新加的方法，變體沒有就要擋下（#476 預驗抓到：mini-26120301 蓋掉後評分、分享都叫不到，建置照樣成功）。
   用倉庫裡真的共用版和真的變體檔實跑。 */
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const BV = path.join(ROOT, "xiangqi-android", "scripts", "build-variant.js");
const { nativeGapMissing, MAIN_ACT } = require(BV);
/* 變體資料夾：開發機配置在 source/ 底下；run-tests.js 的暫存工作區不複製它，改從 xiangqi-lab/site（＝倉庫根目錄）找（同 test-p0-aab-bound-1122.js） */
const VARS = [path.join(ROOT, "xiangqi-android-variants"), path.join(ROOT, "xiangqi-lab", "site", "source", "xiangqi-android-variants")].find((d) => fs.existsSync(path.join(d, "mini-26120301")));
assert.ok(VARS, "找不到 xiangqi-android-variants/mini-26120301");
const rd = (f) => fs.readFileSync(f, "utf8").split("\r\n").join("\n");
const BASE = rd(path.join(ROOT, "xiangqi-android", "android", MAIN_ACT));
const MINI = rd(path.join(VARS, "mini-26120301", "android", MAIN_ACT));
const OFF = rd(path.join(VARS, "offline-26120302", "android", MAIN_ACT));

/* 照共用版的兩處改法補進變體（下一版新變體該長的樣子） */
function fixed(v) {
  let s = v;
  const rep = (a, b) => { assert.equal(s.split(a).length - 1, 1, "補不到：" + a.slice(0, 60)); s = s.replace(a, () => b) };
  rep(`(n):P(n))}catch(e){return false}}};})();";`,
    `(n):P(n))}catch(e){return false}},"\n        + "share:function(o){var S=P('XQShare');return S.share(o||{})}};})();";`);
  rep(`registerPlugin(XQSpeechPlugin.class);`, `registerPlugin(XQSpeechPlugin.class);\n        registerPlugin(XQReviewPlugin.class);\n        registerPlugin(XQSharePlugin.class);\n        registerPlugin(XQAuthPlugin.class);`);   /* 12/05 W261 Android 共用版加了 XQAuthPlugin */
  return s;
}

test("① 現在的封測小包、正式離線包變體，套上去會少評分、分享、帳號登入（W261 Android，12/05 加）三個外掛和 XQNative.share", () => {
  for (const v of [MINI, OFF]) assert.deepEqual(nativeGapMissing(BASE, v), ["registerPlugin(XQReviewPlugin.class)", "registerPlugin(XQSharePlugin.class)", "registerPlugin(XQAuthPlugin.class)", "XQNative.share"]);
});

test("② 變體照共用版補好就不擋；變體多註冊別的外掛也不擋", () => {
  assert.deepEqual(nativeGapMissing(BASE, fixed(MINI)), []);
  assert.deepEqual(nativeGapMissing(BASE, fixed(OFF)), []);
  assert.deepEqual(nativeGapMissing(BASE, fixed(MINI).replace("registerPlugin(XQSharePlugin.class);", "registerPlugin(XQSharePlugin.class);\n        registerPlugin(XQOtherPlugin.class);")), []);
});

test("③ 共用版跟變體一樣（例如沒有新外掛的舊共用版）就不擋；讀不到檔當成什麼都沒有", () => {
  assert.deepEqual(nativeGapMissing(MINI, MINI), []);
  assert.deepEqual(nativeGapMissing(BASE, BASE), []);
  assert.deepEqual(nativeGapMissing("", MINI), []);
  assert.deepEqual(nativeGapMissing(BASE, "").slice(0, 1), ["registerPlugin(XQSpeechPlugin.class)"], "變體檔讀不到＝全部都少");
});

test("④ main() 真的會用它擋：少了就停（結束代碼 2）、--allow-native-gap 才放行並記進 build-record", () => {
  const src = fs.readFileSync(BV, "utf8");
  assert.match(src, /const gap = nativeGapMissing\(rd\(path\.join\(WEB, "source", "xiangqi-android", "android", MAIN_ACT\)\), rd\(path\.join\(AND, "android", MAIN_ACT\)\)\);/);
  assert.match(src, /if \(gap\.length && !process\.argv\.includes\("--allow-native-gap"\)\) die\(/);
  assert.match(src, /rec\.nativeGapAllowed = gap/);
  assert.ok(src.indexOf("const gap = nativeGapMissing") > src.indexOf('fs.cpSync(path.join(VAR, "android")'), "要在套完變體之後檢查");
});

test("⑤ 改壞驗證：只比外掛、不比橋，或一律回傳空，上面都抓得到", () => {
  const src = fs.readFileSync(BV, "utf8");
  const load = (a, b) => { assert.equal(src.split(a).length - 1, 1, "換不到：" + a); const m = { exports: {} }; new Function("require", "module", "exports", "__dirname", src.replace(a, () => b).replace(/^#![^\n]*/, "").replace(/if \(require\.main === module\)[^\n]*/, ""))(require, m, m.exports, path.dirname(BV)); return m.exports.nativeGapMissing };
  const noBridge = load('.concat([...bridge(baseSrc)].filter((x) => !B.has(x)).map((x) => "XQNative." + x));', ";");
  assert.notDeepEqual(noBridge(BASE, MINI), nativeGapMissing(BASE, MINI), "不比橋會漏掉 XQNative.share");
  const none = load("const P = plugs(mergedSrc), B = bridge(mergedSrc);", "const P = plugs(baseSrc), B = bridge(baseSrc);");
  assert.deepEqual(none(BASE, MINI), [], "改壞成跟自己比＝永遠不擋");
  assert.notDeepEqual(none(BASE, MINI), nativeGapMissing(BASE, MINI));
});
