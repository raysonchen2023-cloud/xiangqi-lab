// 12/05 開發者 hard rule「你測試的不可以跑進真實大廳」：PR 預覽站（*.pages.dev）沒設 xq_netRoot 時要進測試房 xqlab-test-local，
// 正式站（github.io）、原生 App（XQ_NATIVE）照舊進正式大廳 xqlab-r7k2q/v1。
// 這裡從真正的 src/net.js 取出「let ROOT=」到 12/05 那一行，用 vm 換不同網址跑；再把 12/05 那一行拿掉跑一次，確認測試抓得到。
// 用法：node source/run-tests.js test-preview-test-room-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "../src/net.js"), "utf8").replace(/\r\n/g, "\n");
const i = SRC.indexOf('let ROOT="xqlab-r7k2q/v1";'), j = SRC.indexOf("const MQA=", i);
const BLOCK = i >= 0 && j > i ? SRC.slice(i, j) : null;
const FIX = /\n[^\n]*\/\\\.pages\\\.dev\$\/i\.test\(h\)[^\n]*\n/;

const run = (code, host, o = {}) => {
  const store = o.netRoot == null ? {} : { xq_netRoot: o.netRoot };
  const win = {};
  if (o.native) win.XQ_NATIVE = true;
  const x = vm.createContext({
    location: { hostname: host },
    navigator: { userAgent: o.ua || "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Safari/605.1.15", webdriver: false },
    localStorage: { getItem: (k) => (k in store ? store[k] : null) },
    window: win,
  });
  vm.runInContext(code + "\n;this.__root=ROOT;", x);
  return x.__root;
};

test("net.js 找得到 ROOT 那一段，而且有 12/05 預覽站進測試房那一行", () => {
  assert.ok(BLOCK, 'net.js 要有 let ROOT="xqlab-r7k2q/v1"; … const MQA= 這一段');
  assert.ok(FIX.test(BLOCK), "要有一行 /\\.pages\\.dev$/i.test(h)");
});

test("PR 預覽站（沒設 xq_netRoot）：進測試房，不進正式大廳", () => {
  for (const h of ["abc123.xiangqi-pr-preview.pages.dev", "w334-widget.xiangqi-pr-preview.pages.dev", "xiangqi-pr-preview.pages.dev", "ABC.XIANGQI-PR-PREVIEW.PAGES.DEV"])
    assert.equal(run(BLOCK, h), "xqlab-test-local/v1", h);
});

test("PR 預覽站設了 xq_netRoot：照設定進那個測試房", () => {
  assert.equal(run(BLOCK, "abc.xiangqi-pr-preview.pages.dev", { netRoot: "imac2" }), "xqlab-test-imac2/v1");
});

test("對照組：正式站、原生 App 照舊進正式大廳", () => {
  assert.equal(run(BLOCK, "raysonchen2023-cloud.github.io"), "xqlab-r7k2q/v1", "正式站");
  assert.equal(run(BLOCK, "abc.xiangqi-pr-preview.pages.dev", { native: true }), "xqlab-r7k2q/v1", "原生 App（XQ_NATIVE）不套用");
  assert.equal(run(BLOCK, "pages.dev.example.com"), "xqlab-r7k2q/v1", "只看結尾是 .pages.dev");
});

test("對照組：本機網址照舊進測試房（11/12 那條沒被動到）", () => {
  assert.equal(run(BLOCK, "localhost"), "xqlab-test-local/v1");
  assert.equal(run(BLOCK, "192.168.1.104"), "xqlab-test-local/v1");
});

test("改壞驗證：拿掉 12/05 那一行，預覽站就會連到正式大廳，要被抓到", () => {
  const bad = BLOCK.replace(FIX, "\n");
  assert.notEqual(bad, BLOCK, "要真的改到");
  console.log("改壞：拿掉 /\\.pages\\.dev$/i 那一行");
  assert.equal(run(bad, "abc.xiangqi-pr-preview.pages.dev"), "xqlab-r7k2q/v1", "改壞後預覽站會進正式大廳（就是 12/05 上午的樣子）");
  assert.notEqual(run(bad, "abc.xiangqi-pr-preview.pages.dev"), run(BLOCK, "abc.xiangqi-pr-preview.pages.dev"));
});
