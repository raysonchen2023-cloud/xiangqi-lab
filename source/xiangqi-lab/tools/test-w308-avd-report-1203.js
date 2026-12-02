// W308（12/03，W296 第二支）：P0-3D、P0-UPD 報告記下這一輪實際跑在哪一台 AVD、哪一版 Android
//   起因：0947 那份 P0 報告寫「Android 12」，事後才查出其實跑在 16 上；報告裡沒有 AVD 名稱，沒辦法回頭查。
//   check-3d.js 的報告頂層、check-upgrade.js 的 device 都要有 avdName（adb emu avd name）、androidRelease（getprop 原字串）；
//   android 欄位照舊（p0-gate 用它）；實體手機讀不到 AVD 名稱時是空字串、不能丟錯讓整輪中斷。
//   這兩支要開模擬器才跑得完，這裡鎖原始碼，並把讀 AVD 名稱那段抽出來用假 adb 實跑；附改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w308-avd-report-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const DIR = path.join(__dirname, "..", "..", "xiangqi-android", "scripts");
const SRC = { "3d": fs.readFileSync(path.join(DIR, "check-3d.js"), "utf8"), upd: fs.readFileSync(path.join(DIR, "check-upgrade.js"), "utf8") };
const EXPR = 'adb("emu", "avd", "name").split(/\\r?\\n/).map((x) => x.trim()).find((x) => x && x !== "OK") || ""';

/* 報告欄位：3D 在 S 頂層，UPD 在 R.device */
function fields(s3, su) {
  const s = /const S = \{ tool: "P0-3D"[^\n]*/.exec(s3), d = /R\.device = \{[^\n]*/.exec(su);
  if (!s || !d) return false;
  return /android: REL, androidRelease: REL, avdName: AVD/.test(s[0]) && /android: rel, androidRelease: rel, avdName: avd/.test(d[0]) &&
    /^  const REL = adb\("shell", "getprop", "ro\.build\.version\.release"\);$/m.test(s3) && /^    const rel = adb\("shell", "getprop", "ro\.build\.version\.release"\); let avd = "";$/m.test(su) &&
    [s3, su].every((x) => x.split("androidRelease:").length === 2 && x.split("avdName:").length === 2);
}
/* 讀 AVD 名稱：兩支都要包在 try 裡；抽出來用假 adb 跑 */
function reader(s, kind) {
  const i = s.indexOf(EXPR); if (i < 0) return null;
  const before = s.slice(Math.max(0, i - 40), i);
  if (kind === "3d" && !/try \{ return $/.test(before)) return null;
  if (kind === "upd" && !/try \{ avd = $/.test(before)) return null;
  const after = s.slice(i + EXPR.length, i + EXPR.length + 40);
  if (!/^ \} catch \(e\) \{ (return ""|avd = "") \}/.test(after)) return null;
  return (adb) => { try { return new Function("adb", "return " + EXPR)(adb) } catch (e) { return "" } };
}
function runs(s, kind) {
  const r = reader(s, kind); if (!r) return false;
  const emu = (out) => (...a) => { if (a.join(" ") !== "emu avd name") throw new Error("不該問別的"); return out };
  return r(emu("Pixel_7_API_36\r\nOK")) === "Pixel_7_API_36" && r(emu("  Medium_Phone_API_31\nOK\n")) === "Medium_Phone_API_31" &&
    r(emu("OK")) === "" && r(() => { throw new Error("實體手機：unknown command") }) === "";
}
const all = (s3, su) => fields(s3, su) && runs(s3, "3d") && runs(su, "upd");

test("P0-3D 報告頂層、P0-UPD 的 device 都寫入 avdName、androidRelease；android 照舊", () => {
  assert.ok(fields(SRC["3d"], SRC.upd));
});

test("AVD 名稱：去掉 OK 與換行；只回 OK 或實體手機讀不到時是空字串、不丟錯", () => {
  assert.ok(runs(SRC["3d"], "3d"), "check-3d");
  assert.ok(runs(SRC.upd, "upd"), "check-upgrade");
});

test("改壞驗證：拿掉欄位、不包 try、不去掉 OK，都要被抓到", () => {
  assert.ok(all(SRC["3d"], SRC.upd), "對照組要過");
  const bad3 = (a, b) => SRC["3d"].split(a).join(b), badU = (a, b) => SRC.upd.split(a).join(b);
  assert.equal(all(bad3(", avdName: AVD", ""), SRC.upd), false, "3D 少 avdName");
  assert.equal(all(SRC["3d"], badU(", androidRelease: rel", "")), false, "UPD 少 androidRelease");
  assert.equal(all(bad3("try { return " + EXPR + " } catch (e) { return \"\" }", "return " + EXPR), SRC.upd), false, "3D 不包 try");
  assert.equal(all(SRC["3d"], badU("try { avd = " + EXPR + " } catch (e) { avd = \"\" }", "avd = " + EXPR)), false, "UPD 不包 try");
  assert.equal(all(bad3(' && x !== "OK"', ""), badU(' && x !== "OK"', "")), false, "不去掉 OK");
  assert.equal(all(bad3('"ro.build.version.release");\n  const AVD', '"ro.build.version.release") || "12";\n  const AVD'), SRC.upd), false, "3D 讀不到版本就寫 12（#420 審查）");
  assert.equal(all(SRC["3d"], badU('"ro.build.version.release"); let avd', '"ro.build.version.release") || "12"; let avd')), false, "UPD 讀不到版本就寫 12（#420 審查）");
  assert.equal(all(bad3("avdName: AVD,", "avdName: AVD, avdName: \"x\","), SRC.upd), false, "3D avdName 寫兩次（後面蓋掉前面）");
});

test("說明文件：emu-ready 範例指令帶 --expect-android（W296 版本核對）", () => {
  /* 開發者電腦／公開倉庫在 source/ 底下；run-tests 暫存配置掛在 xiangqi-lab/site（＝倉庫根目錄）底下（同 test-w293-live-site-1202.js）；都沒有就失敗 */
  const F = [path.join(__dirname, "..", "..", "xiangqi-android-variants", "README.md"), path.join(__dirname, "..", "site", "source", "xiangqi-android-variants", "README.md")].find((p) => fs.existsSync(p));
  assert.ok(F, "找不到 xiangqi-android-variants/README.md");
  const md = fs.readFileSync(F, "utf8");
  assert.ok(md.split("\n").some((l) => /^node scripts\/emu-ready\.js /.test(l) && /--expect-android /.test(l)));
});
