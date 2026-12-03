/* W318（12/04）：照 #454 重建離線整包又在 signReleaseBundle 失敗——build-variant.js 的 Android 專案從網頁 tag 複製，
   source/xiangqi-android/android/gradle.properties 改 6g（353fee29）要下一個 tag 才吃得到。離線變體自帶 android/gradle.properties 蓋上去。
   檢查：變體有這個檔、manifest gradleProperties 記的 sha256 對得上；內容跟共用建置鏈那份只差 jvmargs 一行（-Xmx6g）；套變體（照 build-variant 的 cpSync 順序）後專案裡是 6g；
   native 清單不受影響（照舊只放原生差異）。用法 node --test xiangqi-lab/tools/test-w318-offline-gprop-1204.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const AND = path.join(__dirname, "..", "..", "xiangqi-android"), LAB = path.join(__dirname, "..");
const OFF = "offline-26120302";
const VARS = [path.join(AND, "..", "xiangqi-android-variants"), path.join(LAB, "site", "source", "xiangqi-android-variants")].find((d) => fs.existsSync(path.join(d, OFF)));
const BASE_A = [path.join(AND, "android"), path.join(LAB, "site", "source", "xiangqi-android", "android")].find((d) => fs.existsSync(path.join(d, "gradle.properties")));
const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");
const G = "android/gradle.properties";
const jv = (s) => s.split("\n").filter((l) => /^org\.gradle\.jvmargs=/.test(l));
const rest = (s) => s.split("\n").filter((l) => !/^org\.gradle\.jvmargs=/.test(l)).join("\n");

test("離線變體自帶 gradle.properties：manifest 雜湊對得上、只差 jvmargs 一行、改成 -Xmx6g", () => {
  assert.ok(VARS && BASE_A, "找得到變體與共用建置鏈");
  const VM = JSON.parse(fs.readFileSync(path.join(VARS, OFF, "VARIANT-MANIFEST.json"), "utf8"));
  const b = fs.readFileSync(path.join(VARS, OFF, G));
  assert.ok(VM.gradleProperties && VM.gradleProperties[G], "manifest 有登記 " + G);
  assert.equal(sha256(b), VM.gradleProperties[G], "manifest 雜湊對得上");
  assert.ok(!(G in VM.native), "native 不列（native 只放跟 mini-26120301 相同的原生差異）");
  const s = b.toString("utf8"), base = fs.readFileSync(path.join(BASE_A, "gradle.properties"), "utf8").replace(/^org\.gradle\.jvmargs=.*$/m, "org.gradle.jvmargs=-Xmx1536m");
  assert.ok(!s.includes("\r"), "LF 換行");
  assert.deepEqual(jv(s), ["org.gradle.jvmargs=-Xmx6g"], "jvmargs 只有一行而且是 -Xmx6g");
  assert.equal(rest(s), rest(base), "其他行跟共用建置鏈那份一樣");
});

test("照 build-variant 的順序套變體後，專案裡的 gradle.properties 是 6g", () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "w318gp-"));
  try {
    const A = path.join(T, "android"); fs.mkdirSync(A, { recursive: true });
    fs.writeFileSync(path.join(A, "gradle.properties"), "org.gradle.jvmargs=-Xmx1536m\nandroid.useAndroidX=true\n");
    fs.cpSync(path.join(VARS, OFF, "android"), A, { recursive: true });
    assert.deepEqual(jv(fs.readFileSync(path.join(A, "gradle.properties"), "utf8")), ["org.gradle.jvmargs=-Xmx6g"]);
  } finally { fs.rmSync(T, { recursive: true, force: true }) }
});
