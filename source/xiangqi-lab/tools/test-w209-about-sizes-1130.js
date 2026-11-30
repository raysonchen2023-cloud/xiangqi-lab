/* W209（P3，外部審核第 23 項；11/30 iMac Claude 1）：「關於」的預載容量跟實際預載檔加總不一樣。
   iOS 0626 封存 3,631 個預載檔合計 401,933,193 bytes，「關於」顯示 397,868,793。原因：11/13 起原始碼 05-settings.js 的 XQ_SIZES
   被寫成當時建置填好的數字，之後發布直接沿用，fill-sizes.js 找不到佔位就填不進去，數字一直停在 11/13。
   檢查：① 原始碼是佔位 /*__SIZES__*／null（剛好一個），不是寫死的數字；
         ② fill-sizes.js 用真的 data/preload.json 填：pre＝preload.json 的 bytes＝items 每筆大小加總；
         ③ 填過的再填一次要報錯（不會默默沿用舊數字）。
   用法 node --test xiangqi-lab/tools/test-w209-about-sizes-1130.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os");
/* 網站根目錄：run-tests 組的暫存配置在 xiangqi-lab/site（＝倉庫根目錄）；在倉庫裡直接跑就是倉庫根目錄 */
const ROOT = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "preload.json"))) || path.join(__dirname, "..", "site");
const ST = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "05-settings.js"), "utf8").replace(/\r\n/g, "\n");
const FS = require("./fill-sizes.js");

test("〔原始碼〕05-settings.js 的 XQ_SIZES 是佔位（剛好一個），不是寫死的數字", () => {
  assert.equal(ST.split("/*__SIZES__*/null").length, 2, "佔位要剛好一個");
  assert.match(ST, /^const XQ_SIZES=\/\*__SIZES__\*\/null;$/m);
  assert.doesNotMatch(ST, /XQ_SIZES=\{"pre":\d+/, "原始碼不准寫死建置填好的數字");
});

test("〔混合〕fill-sizes.js 用真的 preload.json 填：pre＝preload.json 的 bytes＝每筆大小加總；填過再填要報錯", () => {
  const PL = path.join(ROOT, "data", "preload.json"), BB = path.join(ROOT, "data", "big-books.json");
  assert.ok(fs.existsSync(PL) && fs.existsSync(BB), "倉庫根目錄要有 data/preload.json、data/big-books.json");
  const pl = JSON.parse(fs.readFileSync(PL, "utf8")), sum = pl.items.reduce((a, x) => a + x[1], 0);
  assert.equal(pl.bytes, sum, "preload.json 的 bytes 要等於每筆大小加總");
  /* 只放 computeSizes 需要讀的兩個檔，不必複製整個網站 */
  const site = fs.mkdtempSync(path.join(os.tmpdir(), "w209-")), D = path.join(site, "data");
  try {
    fs.mkdirSync(D); fs.copyFileSync(PL, path.join(D, "preload.json")); fs.copyFileSync(BB, path.join(D, "big-books.json"));
    const S = FS.computeSizes(site);
    assert.equal(S.pre, sum, "pre 要是實際預載檔加總");
    const html = "<script>" + ST + "</script>", out = FS.fill(html, S);
    const m = out.match(/^const XQ_SIZES=(\{[^\n]*\});$/m); assert.ok(m, "填完要是一行 JSON");
    assert.equal(JSON.parse(m[1]).pre, sum);
    assert.throws(() => FS.fill(out, S), /佔位/, "填過的再填一次要報錯");
  } finally { fs.rmSync(site, { recursive: true, force: true }) }
});
