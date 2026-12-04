/* W353（12/05）：下一版 Google Play 離線整包的變體 offline-26120901（暫定名）。
   ① MainActivity 跟共用建置鏈比，用 build-variant.js 自己的 nativeGapMissing 算缺口要是 0（W347 評分邀請、W348 分享都註冊到）
   ② VARIANT-MANIFEST.json 的 native 雜湊跟實際檔案一致、derivedFrom 指向存在的變體、不再自帶 gradle.properties
   ③ index.html.patch 是 6 段、沒有 CR，第 4 段用的是 main 的 wvKey 寫法（照 W324 之後的 index.html 重做），還留著只在 iOS 自動跳
   ④ 改壞驗證：拿掉一行 registerPlugin、XQNative.share，缺口就抓得到
   對新組出來的 index.html 實跑 git apply --check 要整份網站組版，留在建包當天由 build-variant.js 做（套不上就停）。
   用法 node --test xiangqi-lab/tools/test-w353-offline-variant-1205.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const SRC = path.join(__dirname, "..", ".."), LAB = path.join(__dirname, "..");
const NAME = "offline-26120901";
/* 變體資料夾：開發者電腦／公開倉庫在 source/ 底下；run-tests 的暫存副本不帶它，改從掛在 xiangqi-lab/site（＝倉庫根目錄）底下找（跟 test-w318-build-offline-1203 同一套） */
const VDIR = [path.join(SRC, "xiangqi-android-variants"), path.join(LAB, "site", "source", "xiangqi-android-variants")].find((d) => fs.existsSync(path.join(d, NAME)));
assert.ok(VDIR, "找不到變體資料夾 " + NAME);
const V = path.join(VDIR, NAME);
const { nativeGapMissing, MAIN_ACT } = require(path.join(SRC, "xiangqi-android", "scripts", "build-variant.js"));
const BASE = fs.readFileSync(path.join(SRC, "xiangqi-android", "android", MAIN_ACT), "utf8");
const MINE = fs.readFileSync(path.join(V, "android", MAIN_ACT), "utf8");
const M = JSON.parse(fs.readFileSync(path.join(V, "VARIANT-MANIFEST.json"), "utf8"));

test("① MainActivity 跟共用建置鏈比沒有缺口：評分邀請、分享外掛都註冊、XQNative.share 也在", () => {
  assert.deepEqual(nativeGapMissing(BASE, MINE), []);
  for (const s of ["registerPlugin(XQReviewPlugin.class)", "registerPlugin(XQSharePlugin.class)", "share:function(o){var S=P('XQShare')"]) assert.ok(MINE.includes(s), "少了 " + s);
  assert.ok(!/\r/.test(MINE), "MainActivity 有 CR");
});

test("② 設定檔：名稱、來源、native 雜湊都跟實際一致；不再自帶 gradle.properties", () => {
  assert.equal(M.name, NAME);
  assert.ok(fs.existsSync(path.join(VDIR, M.derivedFrom)), "derivedFrom 指的變體不存在：" + M.derivedFrom);
  assert.ok(M.androidNativeFixes.includes("review-share-plugins") && M.androidNativeFixes.includes("offline-install-time-packs"));
  const files = Object.keys(M.native);
  assert.ok(files.length >= 4);
  for (const f of files) assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(V, f))).digest("hex"), M.native[f], f + " 的雜湊跟設定檔不同");
  assert.ok(!fs.existsSync(path.join(V, "android", "gradle.properties")), "6g 已在 main，不該再自帶 gradle.properties");
  assert.equal(M.gradleProperties, undefined);
});

test("③ index.html.patch：6 段、沒有 CR，第 4 段照 W324 之後的寫法（wvKey），提示照舊只在 iOS 自動跳", () => {
  const p = fs.readFileSync(path.join(V, "web-overlay", "index.html.patch"), "utf8");
  assert.ok(!/\r/.test(p), "補丁有 CR");
  assert.equal(p.split("\n").filter((l) => l.startsWith("@@")).length, 6);
  const plus = p.split("\n").filter((l) => l.startsWith("+") && !l.startsWith("+++"));
  const modal = plus.find((l) => l.startsWith("+    modal(`<div class=\"em\">📱"));
  assert.ok(modal, "找不到 modal 那行");
  assert.match(modal, /store\.set\("oldWvMute",wvKey\)/, "要用 main 的 wvKey（W324）");
  assert.match(modal, /\]\],"native-compat"\)\};$/, "modal 要帶 native-compat（可捲動視窗）");
  assert.ok(plus.includes("+  if(NATIVE_IOS)setTimeout(show,2500)}"), "提示只在 iOS 自動跳");
  assert.ok(plus.includes("+function xqWebUpdateOn(){return !(typeof xqNat===\"function\"&&xqNat())}"));
});

test("④ 改壞驗證：拿掉一行註冊或 XQNative.share，缺口抓得到", () => {
  const a = MINE.replace(/^\s*registerPlugin\(XQSharePlugin\.class\);.*$/m, "");
  assert.notEqual(a, MINE, "突變沒套上");
  assert.deepEqual(nativeGapMissing(BASE, a), ["registerPlugin(XQSharePlugin.class)"]);
  const b = MINE.replace(/\+ "share:function[^\n]*\n[^\n]*\n/, "");
  assert.notEqual(b, MINE, "突變沒套上");
  assert.ok(nativeGapMissing(BASE, b).includes("XQNative.share"));
});
