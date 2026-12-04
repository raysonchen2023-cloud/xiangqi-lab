// W91c 產物比對後續（P3，12/03）：
//   ①送審閘門 p0-gate.js 的 --old-aab 綁 android-<舊版 versionCode> 標籤記的安裝包 SHA-256（沒標籤、沒記、對不上都擋）
//   ②aab-diff.js 金絲雀每種抽頭、中、尾多個樣本，每一個都要被抓到
//   ③閘門收據逐筆列放行的檔、有差異的檔、金絲雀樣本；沒通過時被擋下的檔逐筆印出
//   ④maze-puzzles.js 出處帶 src.part；--check 遇到缺引擎紀錄＝報錯（結束代碼 1）
// 全部是行為測試：組假 AAB（zip）、在暫存資料夾搭 git 倉庫打真標籤、真跑 p0-gate.js 與 maze-puzzles.js。
// 每一項都附改壞驗證：把這次加的檢查在複本裡改回原本的寫法，同一個情境就會變成「過」。
// 用法：node source/run-tests.js test-w91c-aab-followup-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), zlib = require("zlib"), crypto = require("crypto");
const ROOT = path.join(__dirname, "..", "..");
const SCRIPTS = path.join(ROOT, "xiangqi-android", "scripts");
const AD = require(path.join(SCRIPTS, "aab-diff.js")), G = require(path.join(SCRIPTS, "p0-gate.js"));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), "w91c-"));
test.after(() => { try { fs.rmSync(TMP, { recursive: true, force: true }) } catch (e) {} });
const sh = (f) => crypto.createHash("sha256").update(fs.readFileSync(f)).digest("hex");
const P = "base/assets/public/";

/* ---------- 共用：組不壓縮的 zip、照 aapt2 protobuf 做 manifest ---------- */
function makeZip(name, entries) {
  const locals = [], cds = []; let off = 0;
  const list = Object.entries(entries);
  for (const [n, v] of list) {
    const data = Buffer.isBuffer(v) ? v : Buffer.from(String(v)), nb = Buffer.from(n, "utf8"), crc = zlib.crc32(data);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(20, 4); lh.writeUInt16LE(0x0800, 6);
    lh.writeUInt32LE(crc, 14); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(data.length, 22); lh.writeUInt16LE(nb.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(20, 4); ch.writeUInt16LE(20, 6); ch.writeUInt16LE(0x0800, 8);
    ch.writeUInt32LE(crc, 16); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(data.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    locals.push(lh, nb, data); cds.push(ch, nb); off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(cds), e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0); e.writeUInt16LE(list.length, 8); e.writeUInt16LE(list.length, 10); e.writeUInt32LE(cd.length, 12); e.writeUInt32LE(off, 16);
  const f = path.join(TMP, name); fs.writeFileSync(f, Buffer.concat([...locals, cd, e])); return f;
}
const pbV = (n) => { const o = []; n = n >>> 0; do { let b = n & 127; n = Math.floor(n / 128); if (n) b |= 128; o.push(b) } while (n); return Buffer.from(o) };
const pbL = (f, b) => { b = Buffer.isBuffer(b) ? b : Buffer.from(String(b)); return Buffer.concat([pbV(f * 8 + 2), pbV(b.length), b]) };
const pbI = (f, n) => Buffer.concat([pbV(f * 8), pbV(n)]);
const ATTR = (name, str, num) => pbL(4, Buffer.concat([pbL(1, "http://schemas.android.com/apk/res/android"), pbL(2, name), pbL(3, str), num == null ? Buffer.alloc(0) : pbL(6, pbL(7, pbI(6, num)))]));
const MF = (code) => pbL(1, Buffer.concat([pbL(3, "manifest"), ATTR("versionCode", String(code), code), ATTR("versionName", "1203")]));
const PKG = (code, more = {}) => Object.assign({ "BundleConfig.pb": "cfg", "base/manifest/AndroidManifest.xml": MF(code), [P + "index.html"]: "<html>v" + code, [P + "core.js"]: "var a=1;".repeat(40),
  [P + "data/homemap/home.webp"]: Buffer.alloc(4000, 9), [P + "data/yunhe/pano.webp"]: Buffer.alloc(5000, 7), [P + "data/park/a.webp"]: Buffer.alloc(3000, 3) }, more);

/* 在複本裡改壞一支工具：old 一定要找得到（不然改壞沒套上、驗證是假的） */
function mutated(src, pairs) { let t = src; for (const [a, b] of pairs) { assert.ok(t.includes(a), "改壞驗證要改的那一段找不到（程式改過了，測試要跟著改）：" + a.slice(0, 60)); t = t.split(a).join(b) } return t }
function scriptsCopy(tag, mut = {}) {
  const D = path.join(TMP, "scripts-" + tag); fs.cpSync(SCRIPTS, D, { recursive: true });
  for (const [f, pairs] of Object.entries(mut)) fs.writeFileSync(path.join(D, f), mutated(fs.readFileSync(path.join(D, f), "utf8"), pairs));
  return D;
}

/* ---------- ② 金絲雀抽多個樣本 ---------- */
const M = (o) => new Map(Object.entries(o).map(([k, [size, crc]]) => [k, { size, csize: size, crc }]));
const CBASE = { "BundleConfig.pb": [10, 1], "base/manifest/AndroidManifest.xml": [20, 2], [P + "index.html"]: [300, 3],
  [P + "a.js"]: [900, 4], [P + "b.js"]: [900, 5], [P + "c.js"]: [900, 6], [P + "d.js"]: [900, 7],
  [P + "data/homemap/h1.webp"]: [4000, 11], [P + "data/homemap/h2.webp"]: [4000, 12], [P + "data/homemap/h3.webp"]: [4000, 13], [P + "data/homemap/h4.webp"]: [4000, 14],
  [P + "data/park/a.webp"]: [3000, 21], [P + "data/park/b.webp"]: [3000, 22], [P + "data/park/c.webp"]: [3000, 23], [P + "data/park/d.webp"]: [3000, 24], [P + "data/park/e.webp"]: [3000, 25] };

test("②金絲雀：每種抽頭、中、尾三個樣本（候選不到三個就全抽），樣本逐筆記在 samples；沒放行參數時每個都抓到", () => {
  const A = M(CBASE), c = AD.canaryRun(A, M(CBASE), {});
  assert.equal(AD.CANARY_SAMPLES, 3);
  assert.equal(c.ok, true, JSON.stringify(c));
  for (const k of AD.CANARY_KINDS) {
    assert.ok(Array.isArray(c[k].samples), k + " 要有 samples");
    assert.equal(c[k].samples.length, Math.min(3, c[k].pool), k + " 抽的個數");
    assert.equal(new Set(c[k].samples.map((s) => s.f)).size, c[k].samples.length, k + " 樣本不重複");
    assert.ok(c[k].samples.every((s) => s.ok === true && typeof s.hit === "string" && s.hit), k + " 每個樣本都被抓到、有原因");
    assert.equal(c[k].f, c[k].samples[0].f, k + " 的 f 照舊是第一個樣本（閘門看）");
  }
  assert.deepEqual(c.media.samples.map((s) => s.f), ["a", "c", "e"].map((x) => P + "data/park/" + x + ".webp"), "非首頁素材五個：抽頭、中、尾");
  assert.deepEqual(c.home.samples.map((s) => s.f), ["h1", "h2", "h4"].map((x) => P + "data/homemap/" + x + ".webp"), "首頁素材四個：抽頭、中（第 2 個）、尾");
  assert.deepEqual(c.zeroJs.samples.map((s) => s.f), [P + "a.js", P + "b.js", P + "d.js"]);
  assert.equal(new Set(c.jks.samples.map((s) => path.posix.dirname(s.f))).size, 3, "新造的 .jks 放在三個不同位置");
  assert.equal(new Set(c.yellow.samples.map((s) => path.posix.dirname(s.f))).size, 3, "新造的說明檔放在三個不同位置");
  assert.equal(new Set(c.debug.samples.map((s) => path.posix.dirname(s.f))).size, 3, "新造的 .map 放在三個不同位置");
  /* 候選只有一個時就抽一個 */
  const one = Object.assign({}, CBASE); for (const k of ["b", "c", "d", "e"]) delete one[P + "data/park/" + k + ".webp"];
  const c1 = AD.canaryRun(M(one), M(one), {});
  assert.equal(c1.media.samples.length, 1); assert.equal(c1.media.pool, 1); assert.equal(c1.media.ok, true);
});

test("②金絲雀：窄的放行參數只蓋到中間或最後那個樣本，也要判失靈（原本只抽排序第一的，會照樣過）；改壞驗證：改回只抽一個就過", () => {
  const A = M(CBASE), B = M(CBASE);
  const cases = [
    ["media", { expectRemoved: /data\/park\/c\.webp$/ }],
    ["shrink", { expectShrunk: /data\/park\/e\.webp$/ }],
    ["yellow", { expectAdded: /^base\/assets\/stray-canary-/ }],
  ];
  for (const [k, o] of cases) {
    const c = AD.canaryRun(A, B, o);
    assert.equal(c[k].ok, false, k + "：中間或最後的樣本被放行，這種金絲雀要失靈：" + JSON.stringify(c[k]));
    assert.equal(c.ok, false, k + "：整體金絲雀失靈");
    assert.ok(c[k].samples.some((s) => s.ok === true) && c[k].samples.some((s) => s.ok === false), k + "：第一個樣本照樣抓到，是後面的樣本揭穿");
  }
  /* 改壞：只抽排序第一的那一個 */
  const D = scriptsCopy("canary-one", { "aab-diff.js": [["if (s.length <= CANARY_SAMPLES) return s;", "return s.slice(0, 1);"]] });
  const AD1 = require(path.join(D, "aab-diff.js"));
  for (const [k, o] of cases) assert.equal(AD1.canaryRun(A, B, o)[k].ok, true, k + "：改壞成只抽一個時，這個情境會被放過（證明上面的斷言測得到）");
});

/* ---------- ① 舊版綁標籤：標籤說明解析、從 origin 讀標籤、核對 ---------- */
const H1 = "0ac795a351e158dc95bae62170203893e0406085df199a5b9dd553de7be4df65", H2 = "b".repeat(64);
test("①標籤說明解析：CI 的「安裝包 SHA-256：」和手補的「AAB SHA-256 」都認；沒有、兩個不同、大寫、65 碼都讀不到", () => {
  assert.deepEqual(G.tagPkgSha256("android-1\n網頁：web-x\n安裝包 SHA-256：" + H1 + "\nP0 閘門通過後由 CI 打"), { sha256: H1, why: "" });
  assert.deepEqual(G.tagPkgSha256("Android versionCode 26120201（…；AAB SHA-256 " + H1 + "；變體 mini）"), { sha256: H1, why: "" });
  assert.equal(G.tagPkgSha256("安裝包 SHA-256：" + H1 + "\n再寫一次 SHA-256 " + H1).sha256, H1, "同一個寫兩次算一個");
  for (const [m, re] of [["Android versionCode 26113006（GPL 對應原始碼）", /沒有記/], ["SHA-256：" + H1 + " 與 SHA-256：" + H2, /2 個不同/],
    ["SHA-256：" + H1.toUpperCase(), /沒有記/], ["SHA-256：" + H1 + "a", /沒有記/], ["", /沒有記/], [null, /沒有記/]]) {
    const r = G.tagPkgSha256(m); assert.equal(r.sha256, null, JSON.stringify(m)); assert.match(r.why, re);
  }
});

function gitRepo(dir) {
  fs.mkdirSync(dir, { recursive: true });
  const git = (...a) => cp.execFileSync("git", ["-C", dir, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { stdio: ["ignore", "pipe", "pipe"] }).toString();
  git("init", "-q"); git("checkout", "-q", "-b", "main"); fs.writeFileSync(path.join(dir, "x.txt"), "x\n"); git("add", "-A"); git("commit", "-q", "-m", "init");
  return git;
}
test("①readOldTag：只認 origin 上的附註標籤（本機同名標籤改過也不信）；輕量標籤、沒有標籤、標籤沒記雜湊都讀不到；oldTagProblem 對不上就擋", () => {
  const O = path.join(TMP, "tag-origin"), gO = gitRepo(O);
  gO("tag", "-a", "android-26112301", "-m", "Android versionCode 26112301\n安裝包 SHA-256：" + H1 + "\nP0 閘門通過後由 CI 打");
  gO("tag", "android-26112302");
  gO("tag", "-a", "android-26112303", "-m", "Android versionCode 26112303（GPL 對應原始碼；W32 補標籤）");
  /* 另一個複本：origin 指到 O；本機自己打一個同名、記別的雜湊的標籤 */
  const L = path.join(TMP, "tag-local"); cp.execFileSync("git", ["clone", "-q", "--no-tags", O, L], { stdio: "ignore" });
  const gL = (...a) => cp.execFileSync("git", ["-C", L, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { stdio: ["ignore", "pipe", "pipe"] }).toString();
  gL("tag", "-a", "android-26112301", "-m", "假的\n安裝包 SHA-256：" + H2);
  const run = (args) => gL(...args);
  const t1 = G.readOldTag(26112301, run);
  assert.equal(t1.name, "android-26112301"); assert.equal(t1.sha256, H1, "讀 origin 那一個，不是本機改過的：" + JSON.stringify(t1)); assert.match(t1.object, /^[0-9a-f]{40}$/);
  assert.equal(gL("cat-file", "tag", "android-26112301").includes(H2), true, "本機標籤沒被動到");
  const t2 = G.readOldTag(26112302, run); assert.equal(t2.sha256, null); assert.match(t2.why, /不是附註標籤/);
  const t3 = G.readOldTag(26112303, run); assert.equal(t3.sha256, null); assert.match(t3.why, /沒有記安裝包 SHA-256/);
  const t4 = G.readOldTag(26112309, run); assert.equal(t4.sha256, null); assert.match(t4.why, /讀不到標籤 android-26112309/);
  const t5 = G.readOldTag("0x1", run); assert.equal(t5.sha256, null); assert.match(t5.why, /versionCode 不對/);
  assert.equal(G.oldTagProblem(t1, H1), "", "對得上沒問題");
  assert.match(G.oldTagProblem(t1, H2), /跟標籤 android-26112301 記的.*不一樣/);
  assert.match(G.oldTagProblem(t1, null), /不一樣/);
  for (const t of [t2, t3, t4, null]) assert.match(G.oldTagProblem(t, H1), /綁不到公開倉庫標籤/);
});

/* ---------- ①③ 端到端真跑 p0-gate.js ---------- */
function e2e({ oldF, newF, args = {}, ack = null, tagMsg, scripts = SCRIPTS }) {
  const T = fs.mkdtempSync(path.join(TMP, "e2e-")), SD = path.join(T, "source", "xiangqi-android", "scripts");
  fs.cpSync(scripts, SD, { recursive: true });
  const git = (...a) => cp.execFileSync("git", ["-C", T, "-c", "user.name=t", "-c", "user.email=t@t", ...a], { stdio: ["ignore", "pipe", "pipe"] }).toString();
  git("init", "-q"); git("checkout", "-q", "-b", "main"); git("add", "-A"); git("commit", "-q", "-m", "e2e");
  if (tagMsg) git("tag", "-a", "android-26112301", "-m", tagMsg);
  git("remote", "add", "origin", T); git("fetch", "-q", "origin");
  const TP = require(path.join(SD, "tool-pin.js")), A = sh(newF), K = "c".repeat(64), V = "20261203-0900", RD = path.join(T, "rep");
  fs.mkdirSync(RD);
  const reps = {
    "img.json": { tool: "P0-IMG", aabSha256: A, pass: true, cdnChecked: true, exitCode: 0, siteVersion: V, red: 0, unknown: 0, redItems: [], canary: { home: true, stale: true, cdn404: true, ok: true, deep: { w21: { ok: true }, w30: { ok: true }, home: { ok: true }, hash: { ok: true }, w42: { ok: true } } }, toolPins: TP.pinsFor("P0-IMG") },
    "upd.json": { tool: "P0-UPD", aabSha256: A, apkSha256: K, apkBound: true, pass: true, oldWorker: true, new: { build: V }, canary: { dialog: true }, toolPins: TP.pinsFor("P0-UPD") },
    "aab-diff.json": { tool: "AAB-DIFF", strict: true, newSha256: A, oldSha256: sh(oldF), oldCode: "26112301", newCode: "26112401", red: [], yellow: [], acked: [], allowed: [], exitCode: 0, pass: true, args, canary: { ok: true, home: { ok: true }, zeroJs: { ok: true }, jks: { ok: true }, yellow: { ok: true }, shrink: { ok: true }, debug: { ok: true }, media: { ok: true } }, toolPins: TP.pinsFor("AAB-DIFF") },
  };
  for (const an of ["12", "16"]) {
    reps["3d-" + an + ".json"] = { tool: "P0-3D", aabSha256: A, apkSha256: K, apkBound: true, pass: true, build: V, android: an, androidRelease: an, avdName: "xq_p0_" + an, full: true, rounds: 2, roundsPassed: 2, results: [1, 2].flatMap((round) => G.SCENARIOS_3D.map((name) => ({ name, round, pass: true }))), knownFile: { fromRepo: true }, toolPins: TP.pinsFor("P0-3D") };
    reps["3d-canary-" + an + ".json"] = { tool: "P0-3D", selfTest: true, aabSha256: A, apkSha256: K, apkBound: true, pass: true, build: V, android: an, androidRelease: an, avdName: "xq_p0_" + an, full: false, toolPins: TP.pinsFor("P0-3D") };
  }
  for (const [n, j] of Object.entries(reps)) fs.writeFileSync(path.join(RD, n), JSON.stringify(j));
  const rc = path.join(T, "receipt.json"), argv = [path.join(SD, "p0-gate.js"), "--aab", newF, "--build", V, "--old-aab", oldF, "--diff-receipt", rc];
  if (ack) { const af = path.join(T, "ack.json"); fs.writeFileSync(af, JSON.stringify(ack)); argv.push("--ack", af) }
  argv.push("--reports", ...Object.keys(reps).map((n) => path.join(RD, n)));
  const r = cp.spawnSync(process.execPath, argv, { encoding: "utf8", cwd: T, timeout: 120000 });
  return { status: r.status, out: r.stdout + r.stderr, receipt: fs.existsSync(rc) ? JSON.parse(fs.readFileSync(rc, "utf8")) : null };
}
const oldF = () => makeZip("e2e-old.zip", PKG(26112301));
const goodM = () => { const m = PKG(26112401, { [P + "core.js"]: "var a=9;".repeat(40), [P + "data/park/c.webp"]: Buffer.alloc(2000, 4) }); delete m[P + "data/park/a.webp"]; return m };
const GA = { "expect-removed": "data/park/a\\.webp$" };

test("①③端到端：標籤記的雜湊＝--old-aab 才過，收據逐筆列放行的檔、有差異的檔、金絲雀樣本、綁到的標籤；標籤記別的雜湊、沒記、沒有標籤都不能送審", () => {
  const o = oldF(), good = makeZip("e2e-good.zip", goodM()), OS = sh(o);
  const ACK = G.recomputeFromFiles(AD, o, good, GA, new Set()).yellow.map((y) => y.ack);
  const g = e2e({ oldF: o, newF: good, args: GA, ack: ACK, tagMsg: "Android versionCode 26112301\n安裝包 SHA-256：" + OS + "\nP0 閘門通過後由 CI 打" });
  assert.equal(g.status, 0, "好包＋標籤對得上要通過：" + g.out.split("\n").filter((l) => /✘|不能/.test(l)).join(" ／ ").slice(0, 900));
  assert.ok(g.out.includes("舊版標籤：android-26112301，記的安裝包 SHA-256 " + OS));
  const R = g.receipt; assert.ok(R, "通過寫收據");
  assert.equal(R.oldTag.name, "android-26112301"); assert.equal(R.oldTag.sha256, OS); assert.match(R.oldTag.object, /^[0-9a-f]{40}$/);
  assert.deepEqual(R.allowedFiles.map((x) => x.f), [P + "data/park/a.webp"], "放行的檔逐筆列檔名");
  assert.match(R.allowedFiles[0].why, /expect-removed/); assert.match(R.allowedFiles[0].crc, /^removed:/);
  assert.equal(R.allowed, 1, "數量照舊");
  assert.deepEqual(R.changedFiles, [
    { f: P + "core.js", kind: "改變" }, { f: P + "data/park/a.webp", kind: "拿掉" }, { f: P + "data/park/c.webp", kind: "新增" },
    { f: P + "index.html", kind: "改變" }, { f: "base/manifest/AndroidManifest.xml", kind: "改變" }], "有差異的檔逐筆列（排序過）");
  for (const k of AD.CANARY_KINDS) assert.ok(Array.isArray(R.canarySamples[k]) && R.canarySamples[k].length >= 1 && R.canarySamples[k].every((f) => typeof f === "string" && f), "金絲雀 " + k + " 的樣本逐筆列");
  assert.equal(R.canarySamples.jks.length, 3);
  /* 標籤記的是別的雜湊（舊包被換過） */
  const b1 = e2e({ oldF: o, newF: good, args: GA, ack: ACK, tagMsg: "安裝包 SHA-256：" + H2 });
  assert.equal(b1.status, 1, b1.out.slice(-600)); assert.match(b1.out, /✘ AAB-DIFF：--old-aab 這一包的 SHA-256.*跟標籤 android-26112301 記的.*不一樣/); assert.equal(b1.receipt, null, "沒通過不寫收據");
  /* 標籤沒記雜湊（像 W32 補的 26113006 以前那幾個） */
  const b2 = e2e({ oldF: o, newF: good, args: GA, ack: ACK, tagMsg: "Android versionCode 26112301（GPL 對應原始碼；W32 補標籤）" });
  assert.equal(b2.status, 1); assert.match(b2.out, /綁不到公開倉庫標籤 android-26112301.*沒有記安裝包 SHA-256/); assert.equal(b2.receipt, null);
  /* 沒有標籤 */
  const b3 = e2e({ oldF: o, newF: good, args: GA, ack: ACK });
  assert.equal(b3.status, 1); assert.match(b3.out, /綁不到公開倉庫標籤 android-26112301.*讀不到標籤/); assert.equal(b3.receipt, null);
  /* 改壞驗證：閘門不把標籤的問題算進去 → 標籤記別的雜湊也會過 */
  const D = scriptsCopy("tag-off", { "p0-gate.js": [["if (tp) add(tp)", "if (tp) { }"]]   /* W344（i）：標籤檢查搬進 gate() */ });
  const m1 = e2e({ oldF: o, newF: good, args: GA, ack: ACK, tagMsg: "安裝包 SHA-256：" + H2, scripts: D });
  assert.equal(m1.status, 0, "改壞後標籤對不上也過（證明上面的斷言測得到）：" + m1.out.slice(-400));
  /* 改壞驗證：收據不列檔名 */
  const D2 = scriptsCopy("receipt-off", { "p0-gate.js": [["allowedFiles: re && Array.isArray(re.allowedFiles)", "allowedFiles: false && Array.isArray(re.allowedFiles)"], ["changedFiles: re && Array.isArray(re.changedFiles)", "changedFiles: false && Array.isArray(re.changedFiles)"]] });
  const m2 = e2e({ oldF: o, newF: good, args: GA, ack: ACK, tagMsg: "安裝包 SHA-256：" + OS, scripts: D2 });
  assert.equal(m2.status, 0); assert.deepEqual([m2.receipt.allowedFiles, m2.receipt.changedFiles], [[], []], "改壞後收據就沒有逐筆檔名（證明上面的斷言測得到）");
});

test("③沒通過時被擋下的檔逐筆印出：四個紅項（閘門訊息只列前三個）每個都有自己一行，沒確認的黃項也逐筆印確認碼", () => {
  const o = oldF(), bad = goodM(); delete bad[P + "data/homemap/home.webp"];
  Object.assign(bad, { [P + "upload.jks"]: "k", [P + "data/x.js.map"]: "{}", [P + "AGENTS.md"]: "a", [P + "NOTES-dev.md"]: "n" });
  const b = makeZip("e2e-bad.zip", bad), OS = sh(o);
  const r = e2e({ oldF: o, newF: b, args: GA, tagMsg: "安裝包 SHA-256：" + OS });
  assert.equal(r.status, 1);
  const reds = r.out.split("\n").filter((l) => l.startsWith("  紅項："));
  for (const f of ["data/homemap/home.webp", "upload.jks", "data/x.js.map", "AGENTS.md"]) assert.ok(reds.some((l) => l.includes(P + f + "（")), "紅項逐筆印出：" + f + "\n" + reds.join("\n"));
  assert.equal(reds.length, 4);
  const ys = r.out.split("\n").filter((l) => l.startsWith("  沒確認的黃項："));
  assert.ok(ys.some((l) => l.includes(P + "NOTES-dev.md") && /確認碼 base\/assets\/public\/NOTES-dev\.md@[0-9a-f]+:\d+/.test(l)), ys.join("\n"));
  assert.ok(ys.some((l) => l.includes("（放行參數）")), "放行參數那個黃項也列");
  assert.ok(r.out.split("\n").some((l) => l === "  照參數放行：" + P + "data/park/a.webp（預期拿掉（--expect-removed））"), "放行的檔逐筆印出");
  /* 改壞驗證：拿掉逐筆印出那一行 */
  const D = scriptsCopy("print-off", { "p0-gate.js": [["for (const x of diffRe.red) console.log(", "for (const x of []) console.log("]] });
  const m = e2e({ oldF: o, newF: b, args: GA, tagMsg: "安裝包 SHA-256：" + OS, scripts: D });
  assert.equal(m.status, 1); assert.equal(m.out.split("\n").filter((l) => l.startsWith("  紅項：")).length, 0, "改壞後就沒有逐筆紅項（證明上面的斷言測得到）");
});

/* ---------- ④ maze-puzzles.js ---------- */
const SITE = fs.existsSync(path.join(ROOT, "xiangqi-lab", "site", "core.js")) ? path.join(ROOT, "xiangqi-lab", "site") : path.join(ROOT, "..");
const MZ = path.join(ROOT, "xiangqi-lab", "tools", "maze-puzzles.js");
function mazeTree(tag, { items, eng, tool }) {
  const T = path.join(TMP, "mz-" + tag), TD = path.join(T, "source", "xiangqi-lab", "tools"), MD = path.join(T, "source", "xiangqi-db", "m");
  fs.mkdirSync(TD, { recursive: true }); fs.mkdirSync(MD, { recursive: true }); fs.mkdirSync(path.join(T, "data", "canju"), { recursive: true });
  fs.copyFileSync(path.join(SITE, "core.js"), path.join(T, "core.js"));
  fs.writeFileSync(path.join(T, "data", "canju", "canju-set.json"), JSON.stringify({ items }));
  fs.writeFileSync(path.join(TD, "maze-puzzles.js"), tool || fs.readFileSync(MZ, "utf8"));
  fs.writeFileSync(path.join(TD, "maze-puzzles-engine.json"), JSON.stringify(eng));
  fs.writeFileSync(path.join(MD, "pool.js"), "/* 測試 */\n/* ==JH_MZ_POOL:JH_MZ_POOL_T== */\nconst JH_MZ_POOL_T={door:[],trap:[]};\n/* ==/JH_MZ_POOL:JH_MZ_POOL_T== */\n");
  const run = (...extra) => { const env = Object.assign({}, process.env); delete env.PIKAFISH;
    const r = cp.spawnSync(process.execPath, [path.join(TD, "maze-puzzles.js"), "--name", "JH_MZ_POOL_T", "--out", path.join("xiangqi-db", "m", "pool.js"), "--mate", "P", "--door", "1", "--trap", "1", ...extra], { encoding: "utf8", cwd: path.join(T, "source"), env, timeout: 120000 });
    return { status: r.status, out: r.stdout + r.stderr } };
  return { run, pool: () => fs.readFileSync(path.join(MD, "pool.js"), "utf8") };
}
function mazeFixture() {
  const D = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "canju-set.json"), "utf8"));
  const pickOne = (id) => { const x = D.items.find((y) => y.id === id); assert.ok(x, "題庫裡要有 " + id); return JSON.parse(JSON.stringify(x)) };
  const items = ["jc108c8", "lk035c4", "lk058c5"].map(pickOne);
  assert.ok(items.every((x) => x.src && x.src.part), "這三題原始資料都有 part");
  delete items[1].src.part;   /* 第二題做成沒有 part 的對照 */
  const key = (x) => String(x.fen).split(" ")[0] + "|" + x.line.join(" ") + "@20";
  const eng = {}; for (const x of items) eng[key(x)] = { ok: true, why: "" };
  return { items, eng, key };
}

test("④maze-puzzles：出處帶 src.part（原始資料沒有 part 的不寫）；寫出來的題庫 --check 逐字相同、結束代碼 0；改壞驗證：拿掉 part 就沒有", () => {
  const { items, eng } = mazeFixture(), t = mazeTree("part", { items, eng });
  const w = t.run(); assert.equal(w.status, 0, w.out);
  const src = t.pool(), got = {}; for (const m of src.matchAll(/\{"id":"([^"]+)","src":(\{[^}]*\})/g)) got[m[1]] = JSON.parse(m[2]);
  assert.deepEqual(Object.keys(got).sort(), ["jc108c8", "lk035c4"], "石門 1 題、陷阱 1 題：" + src);
  assert.deepEqual(got.jc108c8, { book: items[0].src.book, title: items[0].src.title, part: items[0].src.part });
  assert.deepEqual(got.lk035c4, { book: items[1].src.book, title: items[1].src.title }, "沒有 part 的不寫 part");
  const c = t.run("--check"); assert.equal(c.status, 0, c.out); assert.match(c.out, /✔ 一樣/);
  const mt = mazeTree("part-off", { items, eng, tool: mutated(fs.readFileSync(MZ, "utf8"), [["x.src.part ? { part: String(x.src.part) } : {}", "{}"]]) });
  assert.equal(mt.run().status, 0); assert.ok(!mt.pool().includes('"part":'), "改壞後就沒有 part（證明上面的斷言測得到）");
});

test("④maze-puzzles --check：沒被選到的候選題缺引擎紀錄也要報錯、結束代碼 1、列出題號（原本默默跳過、照樣說「一樣」）；改壞驗證：改回跳過就回 0", () => {
  const { items, eng, key } = mazeFixture(), t = mazeTree("norec", { items, eng });
  assert.equal(t.run().status, 0);
  assert.ok(!t.pool().includes('"id":"lk058c5"'), "第三題沒被選到（拿掉它的紀錄也不影響輸出）");
  const eng2 = Object.assign({}, eng); delete eng2[key(items[2])];
  fs.writeFileSync(path.join(TMP, "mz-norec", "source", "xiangqi-lab", "tools", "maze-puzzles-engine.json"), JSON.stringify(eng2));
  const c = t.run("--check");
  assert.equal(c.status, 1, c.out); assert.match(c.out, /✘ 缺引擎紀錄：1 題候選.*lk058c5/); assert.doesNotMatch(c.out, /✔ 一樣/);
  /* 改壞驗證：缺紀錄照舊跳過 */
  const mt = mazeTree("norec-off", { items, eng: eng2, tool: mutated(fs.readFileSync(MZ, "utf8"), [["if (!r) { noRec.push(x.id); continue }", "if (!r) continue;"]]) });
  fs.writeFileSync(path.join(TMP, "mz-norec-off", "source", "xiangqi-db", "m", "pool.js"), t.pool());
  const mc = mt.run("--check"); assert.equal(mc.status, 0, "改壞後缺紀錄照樣說一樣（證明上面的斷言測得到）：" + mc.out); assert.match(mc.out, /✔ 一樣/);
});
