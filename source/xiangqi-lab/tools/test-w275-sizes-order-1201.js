/* W275（PDCA，12/1 Windows Claude 1）：fill-sizes.js 把 other 放在 all 後面，組版比對 check-build.js 的忽略規則認到 "all":數字} 為止，
   發布 PR #362 第一輪 CI 判「不一致」。檢查：
     ① computeSizes 的欄位順序：all 一定在最後，other 在它前面（build-site.js 的同一段也是）；
     ② 填完的那一行，用 check-build.js 自己的忽略規則（直接從那支檔取出，不另抄一份）換回來，剛好是原始碼的佔位。
   用法 node --test xiangqi-lab/tools/test-w275-sizes-order-1201.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os");
const ROOT = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "preload.json"))) || path.join(__dirname, "..", "site");
const FS = require("./fill-sizes.js");
/* run-tests 的暫存配置沒有 check-build.js 就用倉庫根目錄的 */
const CB = [path.join(__dirname, "..", "..", "check-build.js"), path.join(ROOT, "source", "check-build.js")].find((f) => fs.existsSync(f));

function sizes() {
  const site = fs.mkdtempSync(path.join(os.tmpdir(), "w275-")), D = path.join(site, "data");
  try {
    fs.mkdirSync(D);
    for (const f of ["preload.json", "big-books.json"]) fs.copyFileSync(path.join(ROOT, "data", f), path.join(D, f));
    return FS.computeSizes(site);
  } finally { fs.rmSync(site, { recursive: true, force: true }) }
}

test("〔行為〕computeSizes 的欄位：all 在最後、other 在它前面，other 有算", () => {
  const S = sizes(), k = Object.keys(S);
  assert.equal(k[k.length - 1], "all"); assert.equal(k[k.length - 2], "other");
  assert.equal(S.other, Math.max(0, S.all - S.pre - S.code - S.eng - S.gm - S.bgm - S.opt.reduce((a, b) => a + b[1], 0)));
});

test("〔混合〕填完用 check-build.js 的忽略規則換回來＝原始碼的佔位", () => {
  assert.ok(CB, "找不到 check-build.js");
  const line = fs.readFileSync(CB, "utf8").split("\n").find((l) => l.includes("__SIZES__") && l.includes(".replace("));
  assert.ok(line, "check-build.js 要有忽略整包大小的那一行");
  const norm = new Function("s", "return s" + line.trim().replace(/;$/, ""));
  const src = "const a=1;\nconst XQ_SIZES=/*__SIZES__*/null;\nconst szMB=1;\n", out = FS.fill(src, sizes());
  assert.notEqual(out, src); assert.equal(norm(out), src);
});

test("〔原始碼〕build-site.js 的同一段也是 other 在 all 前面", () => {
  const b = fs.readFileSync(path.join(__dirname, "build-site.js"), "utf8");
  assert.match(b, /const S=\{pre:pl\.bytes,[^\n]*,other:0,all\};/);
});
