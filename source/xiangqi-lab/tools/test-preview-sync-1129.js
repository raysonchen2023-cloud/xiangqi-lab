// W238（11/29 PDCA）：PR 預覽站載入根目錄的 park3d.js、net.js 等，那些到發布 PR 才會從 source/xiangqi-lab/src 同步，
//   功能 PR 的預覽跑的是舊程式（#288 在預覽量到的「沒擋」其實是舊版）。修法：preview-build.js 完整建置時先做第 0 步 syncSrc，
//   把 src 裡跟根目錄同名、內容不同的檔複製到根目錄；sw.js 不碰（src 那份版號是 __VERSION__ 佔位字）；根目錄本來沒有的檔不放進去。
//   這裡在暫存資料夾做假的倉庫跑真的 syncSrc，另外做改壞驗證。用法：node --test xiangqi-lab/tools/test-preview-sync-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path");
const PB = [path.join(__dirname, "..", "site", "source", "preview-build.js"), path.join(__dirname, "..", "..", "preview-build.js")].find((f) => fs.existsSync(f));
const PBSRC = fs.readFileSync(PB, "utf8");
const { syncSrc, SYNC_SKIP } = require(PB);
const made = [];
test.after(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }) });
/* 假倉庫：根目錄放舊版，src 放新版 */
function repo() {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-pvs-")); made.push(d);
  const src = path.join(d, "source", "xiangqi-lab", "src"); fs.mkdirSync(src, { recursive: true });
  const put = (f, s) => fs.writeFileSync(path.join(d, f), s);
  put("park3d.js", "/* 舊 */"); fs.writeFileSync(path.join(src, "park3d.js"), "/* 新：p3PzLift */");
  put("net.js", "/* 一樣 */"); fs.writeFileSync(path.join(src, "net.js"), "/* 一樣 */");
  put("sw.js", 'const VERSION="20261128-1712";'); fs.writeFileSync(path.join(src, "sw.js"), 'const VERSION="__VERSION__";');
  fs.writeFileSync(path.join(src, "only-in-src.js"), "/* 根目錄沒有 */");
  fs.mkdirSync(path.join(src, "sub")); fs.writeFileSync(path.join(src, "sub", "park3d.js"), "/* 子資料夾 */");
  return d;
}
const rd = (d, f) => fs.readFileSync(path.join(d, f), "utf8");

test("src 跟根目錄同名、內容不同的檔會複製到根目錄，回傳複製了哪些；一樣的不動", () => {
  const d = repo();
  assert.deepEqual(syncSrc(d), ["park3d.js"]);
  assert.equal(rd(d, "park3d.js"), "/* 新：p3PzLift */", "預覽要看得到 src 的改動");
  assert.equal(rd(d, "net.js"), "/* 一樣 */");
  assert.deepEqual(syncSrc(d), [], "第二次跑：都一樣了，什麼都不複製");
});

test("sw.js 不複製（src 那份是 __VERSION__ 佔位字，複製了版號就對不上 release.json）；根目錄沒有的檔、子資料夾都不放進去", () => {
  const d = repo(); syncSrc(d);
  assert.ok(SYNC_SKIP.has("sw.js"));
  assert.equal(rd(d, "sw.js"), 'const VERSION="20261128-1712";');
  assert.ok(!fs.existsSync(path.join(d, "only-in-src.js")), "根目錄本來沒有的檔不放進預覽");
  assert.ok(!fs.existsSync(path.join(d, "sub")), "子資料夾不碰");
});

test("找不到 source/xiangqi-lab/src 就停，不要部署一份沒同步的預覽", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-pvs-")); made.push(d);
  assert.throws(() => syncSrc(d), /找不到 source\/xiangqi-lab\/src/);
});

test("〔原始碼〕完整建置時第 0 步 syncSrc 在組 index.html（check-build）之前跑；--skip-build 照舊不跑", () => {
  const m = PBSRC.slice(PBSRC.indexOf("function main()"));
  const a = m.indexOf("syncSrc(root)"), b = m.indexOf("check-build.js");
  assert.ok(a > 0 && b > 0 && a < b, "syncSrc 要在 check-build 之前");
  assert.match(m, /if \(!process\.argv\.includes\("--skip-build"\)\) \{\s*synced = syncSrc\(root\)/);
});

test("改壞驗證：比對內容那行拿掉（一律不複製），第一項就要抓到", () => {
  const bad = PBSRC.replace("if (!x.equals(fs.readFileSync(b))) { fs.writeFileSync(b, x); out.push(e.name) }", "/* 改壞 */");
  assert.notEqual(bad, PBSRC, "改壞的取代要真的換到");
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "xq-pvs-")), "pb.js"); made.push(path.dirname(f));
  fs.writeFileSync(f, bad);
  const d = repo();
  assert.deepEqual(require(f).syncSrc(d), []);
  assert.equal(rd(d, "park3d.js"), "/* 舊 */", "改壞後預覽又看不到 src 的改動");
});
