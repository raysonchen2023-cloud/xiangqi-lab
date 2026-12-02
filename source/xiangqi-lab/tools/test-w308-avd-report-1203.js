// W308（12/03，W296 第二支）：P0-3D、P0-UPD 報告記下這一輪實際跑在哪一台 AVD、哪一版 Android
//   起因：0947 那份 P0 報告寫「Android 12」，事後才查出其實跑在 16 上；報告裡沒有 AVD 名稱，沒辦法回頭查。
//   check-3d.js 的報告頂層（summary.json）、check-upgrade.js 的 device（upgrade.json）都要有 avdName（adb emu avd name）、
//   androidRelease（getprop 原字串）；android 欄位照舊（p0-gate 用它）；讀不到 AVD 名稱（實體手機、指令失敗）是空字串、不能丟錯讓整輪中斷。
//   行為測試（#420 審查）：用假 adb（環境變數 ADB）實際跑兩支工具的主流程，讀它們寫出來的報告檔；
//     check-3d 用不會符合任何情境的 --only 跑到寫 summary.json；check-upgrade 讓裝置判定「不是模擬器」，走 fail() → save() 寫出 upgrade.json。
//   改壞驗證：把工具原始碼實際改壞後照樣實跑，結果要變紅。
// 用法：node --test xiangqi-lab/tools/test-w308-avd-report-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const DIR = path.join(__dirname, "..", "..", "xiangqi-android", "scripts");
const T = { "3d": path.join(DIR, "check-3d.js"), upd: path.join(DIR, "check-upgrade.js") };
const SRC = { "3d": fs.readFileSync(T["3d"], "utf8"), upd: fs.readFileSync(T.upd, "utf8") };
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "w308-"));
test.after(() => fs.rmSync(TMP, { recursive: true, force: true }));

/* 執行器：換掉 child_process.execFileSync，只攔假 adb（其他照常，例如 git）；再把工具原始碼當主程式編譯執行（檔名用工具原本的路徑，相對 require 照常） */
const RUNNER = path.join(TMP, "runner.js");
fs.writeFileSync(RUNNER, [
  '"use strict";',
  'const cp = require("child_process"), fs = require("fs"), path = require("path"), Module = require("module");',
  'const [src, target, ...args] = process.argv.slice(2), C = JSON.parse(process.env.W308_CASE), real = cp.execFileSync;',
  'cp.execFileSync = function (file, argv, opts) {',
  '  if (file !== "xq-fake-adb") return real.apply(this, arguments);',
  '  const a = argv.slice(2).join(" "), out = (s) => (opts && opts.encoding ? s : Buffer.from(s));',
  '  if (a === "get-state") return out("device\\n");',
  '  if (a === "shell echo ok") return out("ok\\n");',
  '  if (a === "emu avd name") { if (C.emuFail) { const e = new Error("Command failed: adb emu avd name"); e.status = 1; throw e } return out(C.emu) }',
  '  if (a === "shell getprop ro.build.version.release") return out(C.rel);',
  '  if (a === "shell getprop ro.product.model") return out("sdk_gphone64_x86_64\\n");',
  '  if (a === "shell getprop ro.kernel.qemu" || a === "shell getprop ro.boot.qemu") return out(C.qemu);',
  '  if (a === "shell getprop ro.hardware") return out(C.qemu ? "ranchu\\n" : "qcom\\n");',
  '  if (a === "shell dumpsys package com.google.android.webview") return out("    versionName=120.0.6099.230\\n");',
  '  throw new Error("假 adb 不認得：" + a);',
  '};',
  'const file = path.resolve(target), m = new Module(file, null);',
  'm.filename = file; m.paths = Module._nodeModulePaths(path.dirname(file));',
  'process.argv = [process.argv[0], file, ...args]; process.mainModule = m; require.cache[file] = m;',
  'm._compile(fs.readFileSync(src, "utf8"), file);',
  ''].join("\n"));

/* 四種情況：一般、getprop 回空、emu 指令結束代碼非 0、emu 只回 OK */
const CASES = {
  normal: { rel: "16\n", emu: "  xq_p0_16\r\nOK\r\n", want: { android: "16", androidRelease: "16", avdName: "xq_p0_16" } },
  relEmpty: { rel: "", emu: "Medium_Phone_API_31\nOK\n", want: { android: "", androidRelease: "", avdName: "Medium_Phone_API_31" } },
  emuFail: { rel: "12\n", emuFail: true, want: { android: "12", androidRelease: "12", avdName: "" } },
  onlyOK: { rel: "12\n", emu: "OK\r\n", want: { android: "12", androidRelease: "12", avdName: "" } },
};
let seq = 0;
/* 實跑一次，回傳讀到的報告欄位（讀不到報告回 null） */
function run(kind, src, c) {
  const dir = path.join(TMP, kind + "-" + (++seq)); fs.mkdirSync(dir);
  const srcFile = path.join(dir, "src.js"); fs.writeFileSync(srcFile, src);
  const out = path.join(dir, "out");
  let args;
  if (kind === "3d") args = ["--build", "20261203-0000", "--serial", "emulator-5554", "--out", out, "--only", "^w308-none$", "--rounds", "1", "--known", path.join(dir, "none.json")];
  else { const apk = path.join(dir, "x.apk"); fs.writeFileSync(apk, "x"); args = ["--old", apk, "--old-build", "a", "--new", apk, "--new-build", "b", "--serial", "emulator-5554", "--out", out] }
  const p = cp.spawnSync(process.execPath, [RUNNER, srcFile, T[kind], ...args], { encoding: "utf8", timeout: 60000,
    env: { ...process.env, ADB: "xq-fake-adb", W308_CASE: JSON.stringify({ qemu: kind === "3d" ? "1\n" : "", ...c }) } });
  const f = path.join(out, kind === "3d" ? "summary.json" : "upgrade.json");
  if (!fs.existsSync(f)) return { status: p.status, rep: null, err: p.stderr };
  const j = JSON.parse(fs.readFileSync(f, "utf8"));
  return { status: p.status, rep: kind === "3d" ? j : j.device || null, raw: j, err: p.stderr };
}
const pick = (r) => r && { android: r.android, androidRelease: r.androidRelease, avdName: r.avdName };
/* 這份原始碼四種情況都對才算過 */
function good(kind, src, only) {
  for (const [k, c] of Object.entries(CASES)) {
    if (only && !only.includes(k)) continue;
    const r = run(kind, src, c);
    if (!r.rep) return false;
    try { assert.deepEqual(pick(r.rep), c.want) } catch (e) { return false }
  }
  return true;
}
const mut = (kind, a, b) => { const s = SRC[kind]; assert.equal(s.split(a).length, 2, "改壞的位置要剛好一處：" + a.slice(0, 60)); const o = s.replace(a, () => b); new Function("require", "module", "exports", "__filename", "__dirname", o.replace(/^#!.*/, "")); return o };   /* 改壞後要還能編譯：紅燈要是行為不對，不是語法錯 */

test("P0-3D：實跑到寫 summary.json，頂層有 android、androidRelease、avdName（四種情況）", () => {
  for (const [k, c] of Object.entries(CASES)) {
    const r = run("3d", SRC["3d"], c);
    assert.ok(r.rep, k + "：沒寫出 summary.json\n" + r.err);
    assert.equal(r.status, 1, k + "：沒跑任何情境要判沒過（結束代碼 1）\n" + r.err);
    assert.deepEqual(pick(r.rep), c.want, k);
    assert.equal(r.rep.tool, "P0-3D");
  }
});

test("P0-UPD：不是模擬器時走 fail() → save()，upgrade.json 的 device 有 android、androidRelease、avdName（四種情況）", () => {
  for (const [k, c] of Object.entries(CASES)) {
    const r = run("upd", SRC.upd, c);
    assert.ok(r.rep, k + "：upgrade.json 沒有 device\n" + r.err);
    assert.equal(r.status, 2, k + "：不是模擬器要判測試不成立（結束代碼 2）\n" + r.err);
    assert.equal(r.raw.result, "測試不成立"); assert.match(r.raw.error, /不是模擬器/);
    assert.deepEqual(pick(r.rep), c.want, k);
    assert.equal(r.rep.model, "sdk_gphone64_x86_64");
  }
});

test("改壞驗證（P0-3D）：實際改程式後實跑要變紅", () => {
  const D = 'const rel = adb("shell", "getprop", "ro.build.version.release");\n  let avd = "";';
  assert.equal(good("3d", mut("3d", D, 'const rel = adb("shell", "getprop", "ro.build.version.release") || "12";\n  let avd = "";'), ["relEmpty"]), false, "讀不到版本就寫 12");
  assert.equal(good("3d", mut("3d", '|| "" } catch (e) { avd = "" }\n  return { android: rel', '|| "" } finally { }\n  return { android: rel'), ["emuFail"]), false, "不包 try");
  assert.equal(good("3d", mut("3d", 'find((x) => x && x !== "OK") || "" } catch (e) { avd = "" }\n  return', 'find((x) => x) || "" } catch (e) { avd = "" }\n  return'), ["onlyOK"]), false, "不去掉 OK");
  assert.equal(good("3d", mut("3d", "serial: O.serial, ...devInfo(adb),", 'serial: O.serial, android: adb("shell", "getprop", "ro.build.version.release"),'), ["normal"]), false, "報告不用 devInfo（少欄位）");
  assert.equal(good("3d", mut("3d", "serial: O.serial, ...devInfo(adb),", 'serial: O.serial, ...devInfo(adb), androidRelease: "12",'), ["relEmpty"]), false, "後面蓋掉 androidRelease");
  assert.equal(good("3d", mut("3d", "  CUR = S;\n", '  CUR = S; S.avdName = "x";\n'), ["normal"]), false, "事後蓋掉 avdName");
});

test("改壞驗證（P0-UPD）：實際改程式後實跑要變紅", () => {
  assert.equal(good("upd", mut("upd", '"ro.build.version.release"); let avd = "";', '"ro.build.version.release") || "12"; let avd = "";'), ["relEmpty"]), false, "讀不到版本就寫 12");
  assert.equal(good("upd", mut("upd", '    try { avd = adb("emu", "avd", "name").split(/\\r?\\n/).map((x) => x.trim()).find((x) => x && x !== "OK") || "" } catch (e) { avd = "" }',
    '    avd = adb("emu", "avd", "name").split(/\\r?\\n/).map((x) => x.trim()).find((x) => x && x !== "OK") || "";'), ["emuFail"]), false, "不包 try");
  assert.equal(good("upd", mut("upd", 'find((x) => x && x !== "OK") || "" } catch (e) { avd = "" }', 'find((x) => x) || "" } catch (e) { avd = "" }'), ["onlyOK"]), false, "不去掉 OK");
  assert.equal(good("upd", mut("upd", "android: rel, androidRelease: rel, avdName: avd };", "android: rel, avdName: avd };"), ["normal"]), false, "少 androidRelease");
  assert.equal(good("upd", mut("upd", "android: rel, androidRelease: rel, avdName: avd };", 'android: rel, androidRelease: rel, avdName: avd }; R.device.avdName = "x";'), ["normal"]), false, "事後蓋掉 avdName");
});

test("說明文件：emu-ready 範例指令帶 --expect-android（W296 版本核對）", () => {
  /* 開發者電腦／公開倉庫在 source/ 底下；run-tests 暫存配置掛在 xiangqi-lab/site（＝倉庫根目錄）底下（同 test-w293-live-site-1202.js）；都沒有就失敗 */
  const F = [path.join(__dirname, "..", "..", "xiangqi-android-variants", "README.md"), path.join(__dirname, "..", "site", "source", "xiangqi-android-variants", "README.md")].find((p) => fs.existsSync(p));
  assert.ok(F, "找不到 xiangqi-android-variants/README.md");
  const md = fs.readFileSync(F, "utf8");
  assert.ok(md.split("\n").some((l) => /^node scripts\/emu-ready\.js /.test(l) && /--expect-android /.test(l)));
});
