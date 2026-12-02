/* W318（P1，12/03 Windows Claude 1）：Google Play 正式版改成一整包離線版（AGENTS.md「安裝包」），建包腳本 build-variant.js 要能建離線整包。
   檢查：
   ① gradleArgs：沒給 --offline-stage 時參數跟原本逐值相同（封測小包不受影響）；給了才多 -PxqOffline=true（Gradle 才掛四個 install-time 素材包）。
   ② make-offline-packs.js 的 makePacks 實跑：公開倉庫已有的留在基本模組、其餘照 PACKS 分包、切塊大檔接回、內容不符或缺檔列進 missing、寫 xq-offline.json。
   ③〔原始碼〕build-variant.js：--offline-stage 要有 cdn-manifest.json、分包在 capacitor sync 之前、missing 不是空的就停、build-record 不記本機路徑。
   用法 node --test xiangqi-lab/tools/test-w318-build-offline-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const AND = path.join(__dirname, "..", "..", "xiangqi-android", "scripts");
const BV = fs.readFileSync(path.join(AND, "build-variant.js"), "utf8");
const { gradleArgs } = require(path.join(AND, "build-variant.js"));
const { makePacks } = require(path.join(AND, "make-offline-packs.js"));
const sha1 = (b) => crypto.createHash("sha1").update(b).digest("hex");

test("① 沒給 --offline-stage：gradlew 參數跟原本逐值相同（封測小包不變）", () => {
  const O = { code: "26120301", name: "20261203-0947-mini" };
  assert.deepEqual(gradleArgs(O, null), ["--no-daemon", "bundleRelease", "-PxqVersionCode=26120301", "-PxqVersionName=20261203-0947-mini"]);
  assert.deepEqual(gradleArgs(O, "/k/s.properties"), ["--no-daemon", "bundleRelease", "-PxqVersionCode=26120301", "-PxqVersionName=20261203-0947-mini", "-PxqSigning=/k/s.properties"]);
});

test("① 給了 --offline-stage：多 -PxqOffline=true（在版號之後、簽章之前），其他不變", () => {
  const a = gradleArgs({ code: "26120401", name: "20261203-1400", offlineStage: "/s" }, "/k/s.properties");
  assert.deepEqual(a, ["--no-daemon", "bundleRelease", "-PxqVersionCode=26120401", "-PxqVersionName=20261203-1400", "-PxqOffline=true", "-PxqSigning=/k/s.properties"]);
  assert.equal(a.filter((x) => x === "-PxqOffline=true").length, 1);
});

test("② makePacks 實跑：留在基本模組、分四包、切塊接回、缺檔與內容不符都列出、寫 xq-offline.json", () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "w318-")), repo = path.join(T, "repo"), stage = path.join(T, "stage"), android = path.join(T, "android");
  const put = (root, rel, b) => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return b };
  try {
    const inRepo = put(repo, "data/preload.json", Buffer.from('{"items":[]}'));
    put(repo, "index.html", Buffer.from("<!doctype html>"));
    const F = {
      "data/bgm/song/a.mp3": put(stage, "data/bgm/song/a.mp3", Buffer.from("音樂")),
      "data/park3d/m.glb": put(stage, "data/park3d/m.glb", Buffer.from("模型")),
      "data/kaiju.json": put(stage, "data/kaiju.json", Buffer.from('{"k":1}')),
      "data/art/x.webp": put(stage, "data/art/x.webp", Buffer.from("圖")),
    };
    /* 切塊的大檔：只有 .parts.json＋.part0/.part1 */
    const big = Buffer.from("這是一個被切成兩塊的大檔案內容"), h = Math.floor(big.length / 2);
    put(stage, "data/art/big.webp.part0", big.subarray(0, h)); put(stage, "data/art/big.webp.part1", big.subarray(h));
    put(stage, "data/art/big.webp.parts.json", Buffer.from(JSON.stringify({ size: big.length, sha1: sha1(big), parts: [{ f: "big.webp.part0", size: h }, { f: "big.webp.part1", size: big.length - h }] })));
    put(stage, "data/art/bad.webp", Buffer.from("跟 manifest 不一樣"));
    const M = { "data/preload.json": [inRepo.length, sha1(inRepo).slice(0, 12)], "data/art/big.webp": [big.length, sha1(big).slice(0, 12)],
      "data/art/bad.webp": [3, "000000000000"], "data/art/gone.webp": [5, "111111111111"], "data/evidence/v.mp4": [9, "222222222222"] };
    for (const [k, b] of Object.entries(F)) M[k] = [b.length, sha1(b).slice(0, 12)];
    put(stage, "cdn-manifest.json", Buffer.from(JSON.stringify({ files: M })));
    const rep = makePacks({ repo, stage, android, log() {} });
    const at = (pk, rel) => path.join(android, pk, "src", "main", "assets", "public", rel);
    assert.equal(rep.base.files, 1, "公開倉庫已有的 preload.json 留在基本模組");
    assert.ok(fs.existsSync(at("xq_bgm", "data/bgm/song/a.mp3")), "音樂進 xq_bgm");
    assert.ok(fs.existsSync(at("xq_models", "data/park3d/m.glb")), "3D 進 xq_models");
    assert.ok(fs.existsSync(at("xq_games", "data/kaiju.json")), "棋譜資料進 xq_games");
    assert.ok(fs.existsSync(at("xq_art", "data/art/x.webp")), "圖進 xq_art");
    assert.deepEqual(fs.readFileSync(at("xq_art", "data/art/big.webp")), big, "切塊大檔接回整檔");
    assert.equal(rep.online.files, 1, "evidence 留在線上");
    assert.equal(rep.missing.length, 2, "內容不符、素材資料夾沒有的都列出：" + rep.missing.join("、"));
    assert.ok(rep.missing.some((x) => x.startsWith("data/art/bad.webp")) && rep.missing.some((x) => x.startsWith("data/art/gone.webp")));
    assert.deepEqual(JSON.parse(fs.readFileSync(at("xq_art", "xq-offline.json"), "utf8")), { offline: 1, files: 5 }, "單機標記檔");
  } finally { fs.rmSync(T, { recursive: true, force: true }) }
});

test("③〔原始碼〕build-variant.js：離線步驟的位置、缺檔就停、不記本機路徑", () => {
  assert.match(BV, /offlineStage: arg\("--offline-stage"\)/);
  assert.match(BV, /if \(O\.offlineStage && !fs\.existsSync\(path\.join\(O\.offlineStage, "cdn-manifest\.json"\)\)\) die\(/, "素材資料夾要有 cdn-manifest.json");
  const iPack = BV.indexOf('require("./make-offline-packs.js")'), iSync = BV.indexOf('cli/bin/capacitor", "sync", "android"'), iGradle = BV.indexOf("const gargs = gradleArgs(");
  assert.ok(iPack > 0 && iSync > iPack && iGradle > iSync, "分包在 capacitor sync 之前，gradle 用 gradleArgs");
  assert.match(BV, /if \(rep\.missing\.length\) die\(/, "缺檔就停");
  const recLine = BV.slice(BV.indexOf("rec.offline = { "), BV.indexOf("};", BV.indexOf("rec.offline = { ")));
  assert.ok(recLine.includes("stageManifestSha256:"), "記素材 manifest 的雜湊");
  assert.ok(!/\b(stage|path|dir)\s*:/.test(recLine) && !/:\s*ST\b/.test(recLine), "build-record 不記素材資料夾的本機路徑");
});

/* ④ 小包變體（例如 mini-26120301）的 settings.gradle、app/build.gradle 沒有離線段，套變體時會蓋掉共用建置鏈的。
   run-tests.js 的暫存複本不帶 xiangqi-android-variants，所以這裡不讀變體資料夾，改用「共用建置鏈的檔拿掉含 xqOffline 的行」模擬小包變體 */
test("④ 變體蓋掉 Gradle 離線開關要擋：共用建置鏈兩檔都有；拿掉離線段（像小包變體）就缺；只缺一檔也抓得到", () => {
  const { offlineGradleMissing } = require(path.join(AND, "build-variant.js"));
  const SRC = path.join(AND, "..", "android");
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "w318g-"));
  const noOff = (s) => s.split("\n").filter((l) => !/xqOffline/.test(l)).join("\n");
  try {
    const mk = (name, strip) => {
      const d = path.join(T, name);
      fs.mkdirSync(path.join(d, "app"), { recursive: true });
      for (const g of ["settings.gradle", "app/build.gradle"]) { const s = fs.readFileSync(path.join(SRC, g), "utf8"); fs.writeFileSync(path.join(d, g), strip.includes(g) ? noOff(s) : s) }
      return d;
    };
    assert.ok(/xqOffline/.test(fs.readFileSync(path.join(SRC, "settings.gradle"), "utf8")) && /xqOffline/.test(fs.readFileSync(path.join(SRC, "app", "build.gradle"), "utf8")), "前提：共用建置鏈兩檔都有離線開關");
    assert.deepEqual(offlineGradleMissing(mk("base", [])), [], "共用建置鏈兩檔都有 xqOffline");
    assert.deepEqual(offlineGradleMissing(mk("mini", ["settings.gradle", "app/build.gradle"])), ["settings.gradle", "app/build.gradle"], "像小包變體那樣兩檔都蓋掉：兩檔都缺");
    assert.deepEqual(offlineGradleMissing(mk("half", ["app/build.gradle"])), ["app/build.gradle"], "只蓋掉 build.gradle：只報這一檔");
    assert.deepEqual(offlineGradleMissing(path.join(T, "沒有這個資料夾")), ["settings.gradle", "app/build.gradle"], "檔案不在也算缺");
  } finally { fs.rmSync(T, { recursive: true, force: true }) }
  const i = BV.indexOf('fs.cpSync(path.join(VAR, "android")'), j = BV.indexOf("offlineGradleMissing(path.join(AND"), k = BV.indexOf('"npm.cmd" : "npm", ["ci"');
  assert.ok(i > 0 && j > i && k > j, "套完變體就檢查，在 npm ci 之前");
  assert.match(BV.slice(j - 40, j + 400), /if \(O\.offlineStage\) for \(const g of offlineGradleMissing\(path\.join\(AND, "android"\)\)\) die\(/, "只有離線整包才擋、缺了就停");
});

test("改壞驗證：gradleArgs 拿掉離線參數會被①抓到", () => {
  const src = BV.slice(BV.indexOf("function gradleArgs("), BV.indexOf("\n}", BV.indexOf("function gradleArgs(")) + 2);
  const bad = src.replace('.concat(O.offlineStage ? ["-PxqOffline=true"] : [])', "");
  assert.notEqual(bad, src, "找得到要改壞的那一句");
  const g = new Function(bad + "\nreturn gradleArgs;")();
  assert.ok(!g({ code: "1", name: "x", offlineStage: "/s" }, null).includes("-PxqOffline=true"), "改壞後少了 -PxqOffline=true，①的第二項會紅");
});
