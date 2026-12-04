// W333 第二步（12/04）：測試房（xq_netRoot）、本機、PR 預覽站（*.pages.dev）送出的意見回饋、檢舉、刪除請求，內容前面自動加「測試：」；
// 正式站、原生 App 不加；已經是「測試：」開頭不重複加。收件程式看到「測試：」開頭就歸「測試」（W333 第一步，收件程式端）。
// 用 vm 跑 05-settings.js 真的 fbTestEnv、fbTestMark、postForm，假的 location、localStorage、sendBeacon。
// 用法：node source/run-tests.js test-w333-test-mark-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const S = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "05-settings.js"), "utf8").replace(/\r\n/g, "\n");
const SV = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "05b-save.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a); return s.slice(i, j) };
const FORM = cut(S, "const FEEDBACK_FORM=", "// 截圖");
const SRC = cut(S, "function fbTestEnv(", "async function flushFeedback(){").replace(/,RCPT_URL="[^"]*"/, ',RCPT_URL=""').replace(/const RCPT_URL="[^"]*"/, 'const RCPT_URL=""');
const FNTEST = SV.split("\n").find((l) => l.startsWith("function fnTest(){"));
assert.ok(FNTEST, "05b-save.js 找不到 fnTest");
const TEXT = "entry.19788072";

/* host：網址主機；netRoot：xq_netRoot（null＝沒設）；native：原生 App */
async function run(host, netRoot, native, rec, src) {
  const beacons = [];
  const ls = { getItem: (k) => (k === "xq_netRoot" ? netRoot : null) };
  const c = vm.createContext({ URLSearchParams, console, localStorage: ls, location: { hostname: host }, window: { XQ_NATIVE: native ? 1 : undefined },
    navigator: { onLine: true, sendBeacon: (u, b) => { beacons.push(new URLSearchParams(String(b))); return true } } });
  c.window.window = c.window;
  vm.runInContext(FNTEST + "\n" + FORM + "\n" + (src || SRC) + "\n;this.postForm=postForm;", c);
  await c.postForm(rec);
  assert.equal(beacons.length, 1);
  /* W288③（#462）起一般回饋文字帶「［F-編號］」標頭，「測試：」排在標頭前面（收件程式看開頭歸類）；這裡驗「測試：」標記，比對前拿掉標頭，並確認標頭在「測試：」之後 */
  const t = beacons[0].get(TEXT), m = /^(測試：)?［F-[0-9A-Z]+-[0-9A-Z]+］/.exec(t);
  assert.ok(m, "一般回饋要帶 F- 標頭，而且「測試：」只能在標頭前面：" + t);
  assert.ok(!/^［F-[^］]*］測試：/.test(t), "「測試：」不能跑到 F- 標頭後面（收件程式看不到）：" + t);
  return (m[1] || "") + t.slice(m[0].length);
}
const FB = () => ({ type: "💬 意見", text: "棋盤太小", id: "u1" });

test("測試房、本機、預覽站：內容前面加「測試：」", async () => {
  assert.equal(await run("raysonchen2023-cloud.github.io", "local", false, FB()), "測試：棋盤太小", "正式站但開了測試房");
  assert.equal(await run("localhost", null, false, FB()), "測試：棋盤太小", "本機");
  assert.equal(await run("w333-mark.xiangqi-pr-preview.pages.dev", null, false, FB()), "測試：棋盤太小", "PR 預覽站");
});

test("正式站、原生 App：不加", async () => {
  assert.equal(await run("raysonchen2023-cloud.github.io", null, false, FB()), "棋盤太小", "正式站");
  assert.equal(await run("localhost", null, true, FB()), "棋盤太小", "原生 App（WebView 的主機是 localhost 也不算本機測試）");
});

test("已經是「測試：」開頭不重複加；不改到呼叫端傳進來的物件", async () => {
  assert.equal(await run("localhost", null, false, { text: "測試：W226 請忽略" }), "測試：W226 請忽略");
  const r = FB(); await run("localhost", null, false, r); assert.equal(r.text, "棋盤太小", "呼叫端的紀錄（會排進待送佇列）不能被改");
});

test("沒有內容的紀錄也照送，標記只加在內容欄", async () => {
  assert.equal(await run("localhost", null, false, { type: "🚩 檢舉", id: "u1" }), "測試：");
});

test("改壞驗證：postForm 不呼叫 fbTestMark，預覽站送出就沒有標記", async () => {
  const bad = SRC.replace('if(typeof fbTestMark==="function")rec=fbTestMark(rec);', "");
  assert.notEqual(bad, SRC, "改壞驗證的前提：找得到呼叫那一句");
  assert.equal(await run("w333-mark.xiangqi-pr-preview.pages.dev", null, false, FB(), bad), "棋盤太小");
});
