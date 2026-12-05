// P3（iMac Claude 1，12/05，#563 預驗時發現）：設定 → 外觀「棋盤風格」那一排，選中的不在前幾張時（例如夜色、門派配色），打開頁面停在最左邊。
// 原因：paint() 在設定頁剛畫出來、還沒排版時就捲，選中那張的 offsetLeft 還是 0；下一格畫面才有位置。改成當下捲一次、下一格畫面再捲一次。
// 這裡用 vm 跑 05-settings.js 真的那一段：假 #th 在 requestAnimationFrame 之前 offsetLeft 都是 0、之後才有位置；再把「下一格再捲」拿掉跑一次，確認測試抓得到
// 用法：node source/run-tests.js test-look-theme-scroll-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/05-settings.js"), "utf8").replace(/\r\n/g, "\n");
const m = /\{(const go=\(\)=>\{const on=th\.querySelector\("\.on"\);[^\n]*?setTimeout\(\(\)=>\{th\._quiet=false\},250\);)/.exec(SRC);
const BLOCK = m && m[1];
const RAF = "requestAnimationFrame(go);";

/* laid：排版好了沒；排版前 offsetLeft 是 0 */
const run = (code, laidNow) => {
  let laid = laidNow;
  const on = { get offsetLeft() { return laid ? 1356 : 0 } };
  const th = { scrollLeft: 0, querySelector: (q) => (q === ".on" ? on : null) };
  const x = vm.createContext({ th, setTimeout: () => 0, requestAnimationFrame: (cb) => { laid = true; cb() } });
  vm.runInContext(code, x);
  return th.scrollLeft;
};

test("05-settings.js 找得到棋盤風格捲到選中那一段，而且有下一格畫面再捲", () => {
  assert.ok(BLOCK, "05-settings.js 要有 const go=()=>{const on=th.querySelector(\".on\")…setTimeout(…250); 這一段");
  assert.equal(BLOCK.split(RAF).length - 1, 1, "要剛好一處 " + RAF);
});

test("剛畫出來還沒排版：下一格畫面捲到選中那張（offsetLeft-12）", () => {
  assert.equal(run(BLOCK, false), 1344);
});

test("對照組：已經排版好（例如在頁面裡點另一張）也照樣捲到", () => {
  assert.equal(run(BLOCK, true), 1344);
});

test("改壞驗證：拿掉「下一格畫面再捲」，還沒排版時停在 0，要被抓到", () => {
  const bad = BLOCK.replace(RAF, "");
  assert.notEqual(bad, BLOCK, "要真的改到");
  console.log("改壞：拿掉 " + RAF);
  assert.equal(run(bad, false), 0, "改壞後應該捲不過去（這就是 #563 預驗看到的樣子）");
  assert.notEqual(run(bad, false), run(BLOCK, false));
});
