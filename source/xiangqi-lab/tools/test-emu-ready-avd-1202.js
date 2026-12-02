// W296（12/02）：emu-ready.js 的 --restart-avd 要核對這個埠跑的是不是指定的 AVD，不能沿用健康的別台
//   起因：驗 Android 0947 時，腳本在 Android 16（xq_pixel9_api36）跑完，接著 emu-ready --restart-avd xq_p0_exp_m05 想換 Android 12，
//   emu-ready 只在「不健康」時才重開，健康的 16 被直接沿用、結束代碼 0，之後的「Android 12」3D 報告其實是在 16 上跑的。
//   這支不開模擬器：adb、CDP、啟動 App、重開都用假的。另外有突變檢查：把核對拿掉，這裡的測試要紅。
// 用法：node --test xiangqi-lab/tools/test-emu-ready-avd-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const AND = path.join(__dirname, "..", "..", "xiangqi-android", "scripts"), FILE = path.join(AND, "emu-ready.js");
const SRC = fs.readFileSync(FILE, "utf8");
const made = [];
test.after(() => { for (const f of made) fs.rmSync(f, { force: true }) });
function load(src) {
  if (src === undefined) return require(FILE);
  const f = path.join(AND, ".emu-ready-avd-mut-" + process.pid + "-" + made.length + ".js");
  fs.writeFileSync(f, src); made.push(f);
  return require(f);
}

/* 假模擬器：dev.avd＝這個埠跑的 AVD（null＝讀不到），dev.release＝Android 版本；dev 可以中途換（模擬重開後換成另一台） */
function env(dev, extra = {}) {
  const calls = [];
  const E = {
    calls, dev,
    adb: (args) => {
      calls.push(args.join(" "));
      const a = args.filter((x, i) => !(args[0] === "-s" && i < 2)).join(" ");
      if (a === "version") return "Android Debug Bridge version 1.0.41";
      if (a === "get-state") return "device";
      if (a === "shell echo ok") return "ok";
      if (a === "emu avd name") { if (E.dev.avd === null) throw new Error("error: could not connect to TCP port"); return E.dev.avd + "\r\nOK" }
      if (a === "shell getprop ro.build.version.release") { if (E.dev.release === null) throw new Error("error: closed"); return E.dev.release }
      if (a.startsWith("shell getprop ro.")) return a.endsWith("ro.kernel.qemu") ? "1" : "";
      if (a === "shell getprop sys.boot_completed") return "1";
      if (a === "shell dumpsys webviewupdate") return "  Current WebView package (name, version): (com.google.android.webview, 136.0.7103.125)\n";
      throw new Error("假 adb 不認得：" + a);
    },
    bindApk: () => ({ ok: true, msg: "APK 相符" }),
    appStart: async () => { calls.push("appStart"); return { ok: true, msg: "" } },
    cdpProbe: async () => ({ ok: true, msg: "CDP 就緒" }),
    restart: null,
    ...extra,
  };
  return E;
}
const A16 = { avd: "xq_pixel9_api36", release: "16" }, A12 = { avd: "xq_p0_exp_m05", release: "12" };
const OPT = { serial: "emulator-5580", aabApk: null, build: null, port: 9333, retries: 1, allowReal: false };

test("STEPS：avd 排在 emulator 之後、boot 之前（先確認是模擬器，才問它跑的是哪一台）", () => {
  const M = load();
  assert.ok(M.STEPS.indexOf("emulator") < M.STEPS.indexOf("avd") && M.STEPS.indexOf("avd") < M.STEPS.indexOf("boot"), M.STEPS.join());
});

test("--restart-avd 要 Android 12，這個埠跑的是健康的 Android 16：擋在 avd、可以重開，後面不再檢查、不啟動 App", async () => {
  const M = load(), E = env({ ...A16 }), R = await M.checkOnce({ ...OPT, avd: A12.avd }, E);
  const last = R[R.length - 1];
  assert.equal(last.step, "avd"); assert.equal(last.ok, false);
  assert.match(last.msg, /xq_pixel9_api36/); assert.match(last.msg, /xq_p0_exp_m05/);
  const v = M.verdict(R); assert.equal(v.ready, false); assert.equal(v.failed, "avd"); assert.equal(v.retryable, true, "錯台要交給重開");
  assert.ok(!E.calls.includes("appStart"));
});

test("--restart-avd 跟這個埠跑的同一台：avd 這一步過，訊息寫出 AVD 名稱與 Android 版本，後面照常檢查到就緒", async () => {
  const M = load(), R = await M.checkOnce({ ...OPT, avd: A12.avd }, env({ ...A12 }));
  const a = R.find((r) => r.step === "avd");
  assert.equal(a.ok, true); assert.match(a.msg, /xq_p0_exp_m05/); assert.match(a.msg, /Android 12/);
  assert.equal(M.verdict(R).ready, true);
});

test("帶 --restart-avd 卻讀不到 AVD 名稱：不能當成對的那台，擋在 avd、可以重開", async () => {
  const M = load(), R = await M.checkOnce({ ...OPT, avd: A12.avd }, env({ avd: null, release: "12" }));
  const v = M.verdict(R); assert.equal(v.failed, "avd"); assert.equal(v.retryable, true); assert.match(v.why, /讀不到/);
});

test("沒帶 --restart-avd：不核對是哪一台（讀不到名稱也照常往下），但訊息照樣寫出 AVD 與版本", async () => {
  const M = load();
  const R1 = await M.checkOnce(OPT, env({ ...A16 })); assert.equal(M.verdict(R1).ready, true); assert.match(R1.find((r) => r.step === "avd").msg, /xq_pixel9_api36.*Android 16/);
  const R2 = await M.checkOnce(OPT, env({ avd: null, release: "16" })); assert.equal(M.verdict(R2).ready, true);
});

test("--expect-android 12，AVD 對了版本卻是 16：擋在 avd，重開也不會好（retryable false）", async () => {
  const M = load(), R = await M.checkOnce({ ...OPT, avd: "xq_odd", expectAndroid: "12" }, env({ avd: "xq_odd", release: "16" }));
  const v = M.verdict(R); assert.equal(v.failed, "avd"); assert.equal(v.retryable, false); assert.match(v.why, /Android 12/);
  const ok = await M.checkOnce({ ...OPT, avd: A12.avd, expectAndroid: "12" }, env({ ...A12 })); assert.equal(M.verdict(ok).ready, true);
});

test("checkReady：第一次是錯台（16）→ 呼叫重開 → 重開後換成 12 → 就緒；重開了 1 次", async () => {
  const M = load(); let restarts = 0;
  const E = env({ ...A16 }, { restart: async () => { restarts++; E.dev = { ...A12 }; return { ok: true, msg: "" } } });
  const R = await M.checkReady({ ...OPT, avd: A12.avd, retries: 2 }, E);
  assert.equal(R.ready, true); assert.equal(R.restarted, 1); assert.equal(restarts, 1);
  assert.equal(R.rounds[0].verdict.failed, "avd");
});

/* makeRestart 的假依賴：這個埠原本跑 cur；emu kill 之後 cur 的程序照 seq 一輪一輪變少 */
function rdeps(cur, seq, o = {}) {
  const D = { spawned: 0, asked: [], log: [] };
  let n = 0, booted = 0;
  D.d = {
    emuDefault: "C:\\sdk\\emulator\\emulator.exe", exists: () => true, listAvds: () => [A16.avd, A12.avd],
    adb: (args) => { const a = args.slice(2).join(" "); if (a === "emu avd name") return cur + "\r\nOK"; if (a === "emu kill") return "OK"; if (a === "get-state") throw new Error("not found"); if (a === "shell getprop sys.boot_completed") return ++booted >= 2 ? "1" : "0"; return "" },
    avdPids: (avd) => { D.asked.push(avd); if (avd === cur) { const r = seq[Math.min(n, seq.length - 1)]; n++; return r.slice() } return [] },
    killPids: () => { D.killedOther = true },
    otherEmus: () => (o.otherSeesCur && seq[Math.min(n, seq.length - 1)].length ? [{ pid: 7, name: "qemu", avd: cur }] : []),
    spawn: (exe, args) => { D.spawned++; D.args = args; return { error: "", exited: () => false, tail: () => "" } },
    sleep: async () => { }, log: (s) => D.log.push(s),
  };
  return D;
}

test("makeRestart：原本跑 Android 16、要開 12——emu kill 後等 16 的程序結束，才開 12；不強制結束 16", async () => {
  const M = load(), D = rdeps(A16.avd, [[31452], [31452], []]);
  const r = await M.makeRestart({ serial: "emulator-5580", avd: A12.avd, emulator: null }, D.d)();
  assert.equal(r.ok, true, r.msg); assert.equal(D.spawned, 1); assert.deepEqual(D.args.slice(0, 2), ["-avd", A12.avd]);
  assert.ok(D.asked.includes(A16.avd), "要等原本那台（" + A16.avd + "）的程序"); assert.ok(!D.killedOther, "不能強制結束原本那台");
  assert.ok(D.log.some((s) => /原本跑的是 xq_pixel9_api36/.test(s)));
});

test("makeRestart：原本那台 emu kill 之後程序一直在：不開新的、回 ok:false 說明，也不強制結束它", async () => {
  const M = load(), D = rdeps(A16.avd, [[31452]]);
  const r = await M.makeRestart({ serial: "emulator-5580", avd: A12.avd, emulator: null }, D.d)();
  assert.equal(r.ok, false); assert.equal(D.spawned, 0); assert.match(r.msg, /xq_pixel9_api36/); assert.ok(!D.killedOther);
});

test("makeRestart：原本跑的就是同一台（只是不健康）——照舊重開，不多等別的 AVD", async () => {
  const M = load(), D = rdeps(A12.avd, [[]]);
  const r = await M.makeRestart({ serial: "emulator-5580", avd: A12.avd, emulator: null }, D.d)();
  assert.equal(r.ok, true, r.msg); assert.equal(D.spawned, 1);
});

test("parseArgs：--expect-android 收版本號，亂填回錯誤", () => {
  const M = load();
  assert.equal(M.parseArgs(["--serial", "emulator-5580", "--expect-android", "12"]).opt.expectAndroid, "12");
  assert.equal(M.parseArgs([]).opt.expectAndroid, null);
  for (const bad of ["twelve", "12a", ""]) assert.ok(M.parseArgs(["--expect-android", bad]).err, "要報錯：" + bad);
});

test("突變：把 avd 核對拿掉（錯台當成對的），上面「16 冒充 12」那項必須抓得到", async () => {
  const mut = SRC.replace("if (opt.avd && avdName !== opt.avd) {", "if (false) {");
  assert.notEqual(mut, SRC, "突變沒套上：原始碼寫法變了，請一起改這項");
  const M = load(mut), R = await M.checkOnce({ ...OPT, avd: A12.avd }, env({ ...A16 }));
  assert.equal(M.verdict(R).ready, true, "拿掉核對後會誤判就緒——表示上面的測試真的在測這條");
});

test("突變：重開時不等原本那台結束，「原本那台一直在」那項必須抓得到（會去開新的）", async () => {
  const mut = SRC.replace("if (cur && cur !== opt.avd && /^[\\w.-]+$/.test(cur)) {", "if (false) {");
  assert.notEqual(mut, SRC, "突變沒套上：原始碼寫法變了，請一起改這項");
  const M = load(mut), D = rdeps(A16.avd, [[31452]]);
  const r = await M.makeRestart({ serial: "emulator-5580", avd: A12.avd, emulator: null }, D.d)();
  assert.equal(D.spawned, 1, "拿掉等待後會直接開新的——表示上面的測試真的在測這條"); assert.equal(r.ok, true);
});

/* 12/02 #402 第一輪審查（iMac Claude 2 另開代理人）：下面三種放寬，原本 13 項照樣全過。補行為測試，各配一個突變確認真的擋得到 */
test("--expect-android 12，卻讀不到 Android 版本（getprop 失敗）：不能放行，擋在 avd、重開也不會好", async () => {
  const M = load(), R = await M.checkOnce({ ...OPT, avd: A12.avd, expectAndroid: "12" }, env({ avd: A12.avd, release: null }));
  const v = M.verdict(R); assert.equal(v.ready, false); assert.equal(v.failed, "avd"); assert.equal(v.retryable, false); assert.match(v.why, /讀不到/);
});

test("--restart-avd 要完全同名：多了尾巴（_play）或大小寫不同都不算同一台", async () => {
  const M = load();
  for (const avd of ["xq_p0_exp_m05_play", "XQ_P0_EXP_M05", "xq_p0_exp_m0"]) {
    const v = M.verdict(await M.checkOnce({ ...OPT, avd: A12.avd }, env({ avd, release: "12" })));
    assert.equal(v.failed, "avd", "要擋：" + avd); assert.equal(v.retryable, true);
  }
});

test("--expect-android 要完全相等：1 對 16、12 對 12.1、16 對 1 都不算", async () => {
  const M = load();
  for (const [want, got] of [["1", "16"], ["12", "12.1"], ["16", "1"]]) {
    const v = M.verdict(await M.checkOnce({ ...OPT, avd: "xq_odd", expectAndroid: want }, env({ avd: "xq_odd", release: got })));
    assert.equal(v.failed, "avd", "要 " + want + "、實際 " + got + " 要擋"); assert.equal(v.retryable, false);
  }
});

function mutate(from, to) { const m = SRC.replace(from, to); assert.notEqual(m, SRC, "突變沒套上：原始碼寫法變了，請一起改這項"); return load(m) }
test("突變：讀不到版本時放行（release && …），上面「讀不到 Android 版本」那項必須抓得到", async () => {
  const M = mutate("if (opt.expectAndroid && release !== opt.expectAndroid) {", "if (opt.expectAndroid && release && release !== opt.expectAndroid) {");
  const R = await M.checkOnce({ ...OPT, avd: A12.avd, expectAndroid: "12" }, env({ avd: A12.avd, release: null }));
  assert.equal(M.verdict(R).ready, true, "放寬後會誤判就緒——表示上面的測試真的在測這條");
});

test("突變：AVD 名稱改用 includes、或不分大小寫，上面「要完全同名」那項必須抓得到", async () => {
  const from = "if (opt.avd && avdName !== opt.avd) {";
  const Mi = mutate(from, "if (opt.avd && !avdName.includes(opt.avd)) {");
  assert.equal(Mi.verdict(await Mi.checkOnce({ ...OPT, avd: A12.avd }, env({ avd: "xq_p0_exp_m05_play", release: "12" }))).ready, true);
  const Ml = mutate(from, "if (opt.avd && avdName.toLowerCase() !== opt.avd.toLowerCase()) {");
  assert.equal(Ml.verdict(await Ml.checkOnce({ ...OPT, avd: A12.avd }, env({ avd: "XQ_P0_EXP_M05", release: "12" }))).ready, true);
});

test("突變：版本改用 startsWith，上面「要完全相等」那項必須抓得到", async () => {
  const M = mutate("if (opt.expectAndroid && release !== opt.expectAndroid) {", "if (opt.expectAndroid && !release.startsWith(opt.expectAndroid)) {");
  assert.equal(M.verdict(await M.checkOnce({ ...OPT, avd: "xq_odd", expectAndroid: "1" }, env({ avd: "xq_odd", release: "16" }))).ready, true);
});
