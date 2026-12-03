// W318（12/04）：P0-3D 在 Android 12 量 WebView 位置的備援。
//   Android 12 的 3D 畫面一直重繪時，uiautomator dump 回「ERROR: could not get idle state.」，check-3d.js 量不到 WebView 位置、
//   整段判「環境不成立」。改成 uiautomator 三次都失敗就用 dumpsys activity top 的視圖樹算。這裡只驗算法：不開模擬器、不連網。
//   範例取自 12/04 02:4x 在 xq_p0_exp_l08（Android 12、swiftshader）實際量到的輸出（只留相關幾行，桌面程式那段保留，確認不會量錯 App）。
// 用法：node source/run-tests.js test-w318-dumpsys-bounds-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const F = path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "check-3d.js");
const { dumpsysWebViewBounds } = require(F);
const PKG = "com.raysonchen.xiangqiqianqiu";

const LAUNCHER = [
  "TASK 10111:com.google.android.apps.nexuslauncher id=1 userId=0",
  "  ACTIVITY com.google.android.apps.nexuslauncher/.NexusLauncherActivity f59137f pid=900",
  "    View Hierarchy:",
  "      DecorView@fe7e145[NexusLauncherActivity]",
  "        android.widget.LinearLayout{cbc209a V.E...... ......ID 0,0-720,1600}",
  "          android.widget.FrameLayout{e1619a8 V.E...... ......ID 0,0-720,1600 #1020002 android:id/content}",
  "            android.webkit.WebView{1234567 V.E...... ......ID 10,20-110,220 #7f0a0001 app:id/fake}",
  "    Looper (main, tid 2) {3db2281}",
].join("\n");
const APP = [
  "TASK 10146:com.raysonchen.xiangqiqianqiu id=30 userId=0",
  "  ACTIVITY com.raysonchen.xiangqiqianqiu/.MainActivity cad66ff pid=1453",
  "    ViewRoot:",
  "      mAdded=true",
  "    View Hierarchy:",
  "      DecorView@7bc3124[MainActivity]",
  "        android.widget.LinearLayout{c7c0e63 V.E...... ........ 0,51-720,1498}",
  "          android.view.ViewStub{7f2148d G.E...... ......I. 0,0-0,0 #10201b0 android:id/action_mode_bar_stub}",
  "          android.widget.FrameLayout{c67a60 V.E...... ........ 0,0-720,1447}",
  "            androidx.appcompat.widget.FitWindowsLinearLayout{40b8b19 V.E...... ........ 0,0-720,1447 #7f08002a app:id/action_bar_root}",
  "              androidx.appcompat.widget.ViewStubCompat{663e642 G.E...... ......I. 0,0-0,0 #7f080035 app:id/action_mode_bar_stub}",
  "              androidx.appcompat.widget.ContentFrameLayout{ba207de V.E...... ........ 0,0-720,1447 #1020002 android:id/content}",
  "                androidx.coordinatorlayout.widget.CoordinatorLayout{6172dbf V.E...... ........ 0,0-720,1447}",
  "                  com.getcapacitor.CapacitorWebView{836d6f6 VFEDHVC.. .F...... 0,0-720,1447 #7f0800c2 app:id/webview aid=1073741824}",
  "    Looper (main, tid 2) {aaaa}",
].join("\n");

test("Android 12 實際輸出：量到 App 的 WebView，座標加上狀態列下移的 51（螢幕上 0,51-720,1498）", () => {
  assert.deepEqual(dumpsysWebViewBounds(LAUNCHER + "\n" + APP, PKG), { x: 0, y: 51, right: 720, bottom: 1498 });
});

test("只看本 App：桌面程式那段的 WebView 不算；沒有本 App 的段落就回 null", () => {
  assert.equal(dumpsysWebViewBounds(LAUNCHER, PKG), null);
  assert.deepEqual(dumpsysWebViewBounds(APP + "\n" + LAUNCHER, PKG), { x: 0, y: 51, right: 720, bottom: 1498 });
});

test("兄弟節點的位移不累加；換行是 CRLF 也照算", () => {
  const t = APP.replace(
    "              androidx.appcompat.widget.ViewStubCompat{663e642 G.E...... ......I. 0,0-0,0",
    "              android.widget.FrameLayout{1 V.E...... ........ 300,400-500,600}\n                android.view.View{2 V.E...... ........ 5,5-6,6}\n              androidx.appcompat.widget.ViewStubCompat{663e642 G.E...... ......I. 0,0-0,0");
  assert.deepEqual(dumpsysWebViewBounds(t.replace(/\n/g, "\r\n"), PKG), { x: 0, y: 51, right: 720, bottom: 1498 });
});

test("看不見的 WebView（G／I 開頭）不算；整段沒有 WebView 回 null", () => {
  assert.equal(dumpsysWebViewBounds(APP.replace("CapacitorWebView{836d6f6 VFEDHVC..", "CapacitorWebView{836d6f6 GFEDHVC.."), PKG), null);
  assert.equal(dumpsysWebViewBounds(APP.replace("CapacitorWebView", "CapacitorView"), PKG), null);
  assert.equal(dumpsysWebViewBounds("", PKG), null);
});

test("#463 審查：本 App 那段沒有視圖樹就回 null，不往下量到後面別的 App；寬或高是 0 的 WebView 不算", () => {
  const noTree = APP.split("\n").filter((l) => !/View Hierarchy|DecorView|^\s{8,}/.test(l)).join("\n");
  assert.equal(dumpsysWebViewBounds(noTree + "\n" + LAUNCHER, PKG), null, "不能量成桌面程式那段的 10,20-110,220");
  assert.equal(dumpsysWebViewBounds(APP.replace("0,0-720,1447 #7f0800c2", "0,0-0,1447 #7f0800c2"), PKG), null, "寬 0");
  assert.equal(dumpsysWebViewBounds(APP.replace("0,0-720,1447 #7f0800c2", "0,0-720,0 #7f0800c2"), PKG), null, "高 0");
});

test("改壞驗證：不累加祖先位移就會量成 0,0（點擊整個往上偏 51 像素），這裡要抓得到", () => {
  const src = fs.readFileSync(F, "utf8");
  const bad = src.replace("return { x: ox + x, y: oy + y, right: ox + +m[5], bottom: oy + +m[6] }", "return { x: x, y: y, right: +m[5], bottom: +m[6] }");
  assert.notEqual(bad, src, "改壞驗證的前提：找得到回傳那一句");
  const m = { exports: {} };
  /* 用 check-3d.js 自己位置的 require，它的相對路徑（./aab-assets 等）才找得到；被 require 時第 154 行 require.main !== module 就 return，不會開模擬器 */
  new Function("module", "exports", "require", "__filename", "__dirname", bad.replace(/^#!.*\n/, ""))(m, m.exports, require("module").createRequire(F), F, path.dirname(F));
  assert.notDeepEqual(m.exports.dumpsysWebViewBounds(APP, PKG), { x: 0, y: 51, right: 720, bottom: 1498 });
});
