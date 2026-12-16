// 12/16 W503（PA103）車輪戰「🏳 這桌認輸」：確認視窗開著時畫面自動換到下一桌，按「認輸」要認視窗上寫的那一桌，不是換過去的那一桌。
// 不開瀏覽器：用 vm 執行 08s-simul.js 裡真的認輸鈕那一段（actionBar 的 resign 項）。
// 用法：node source/run-tests.js test-simul-resign-table-1216b.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const F = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "08s-simul.js"), "utf8").replace(/\r\n/g, "\n");
/* 取出 ["resign",...] 這一項（到下一項 ["all" 之前），去掉結尾逗號與註解 */
const seg = src => { const a = src.indexOf('["resign","🏳","這桌認輸",'); assert.ok(a >= 0, "找不到認輸鈕"); const b = src.indexOf('["all",', a); assert.ok(b > a, "找不到全部結束鈕"); return src.slice(a, b).replace(/\/\*[\s\S]*?\*\//g, "").trim().replace(/,\s*$/, "") };
const SEG = seg(F);

function run(segSrc) {
  const c = { cur: 0, posts: [], boxes: [], toasts: [], S: { tb: [{ i: 0, result: null }, { i: 1, result: null }, { i: 2, result: null }] } };
  vm.createContext(c);
  vm.runInContext(`var T=()=>S.tb[cur];var toast=m=>toasts.push(m);var post=(u,b)=>posts.push([u,b]);var confirmBox=(msg,ok,lab)=>boxes.push({msg,ok,lab});var item=${segSrc};`, c);
  return c;
}

test("開視窗時在第 1 桌、視窗開著時自動換到第 2 桌：按認輸送出的是第 1 桌", () => {
  const c = run(SEG);
  c.item[3]();                       // 按「這桌認輸」
  assert.equal(c.boxes.length, 1);
  assert.equal(c.boxes[0].msg, "第 1 桌認輸？");
  c.cur = 1;                         // 落子後 1 秒 hop(nextMine) 或 refresh 自動換桌
  c.boxes[0].ok();                   // 按「認輸」
  assert.deepEqual(JSON.parse(JSON.stringify(c.posts)), [["/simul/resign", { i: 0 }]]);
});

test("沒換桌時照常認目前這桌；已下完的桌不開視窗", () => {
  const c = run(SEG);
  c.cur = 2; c.item[3](); c.boxes[0].ok();
  assert.equal(c.boxes[0].msg, "第 3 桌認輸？");
  assert.deepEqual(JSON.parse(JSON.stringify(c.posts)), [["/simul/resign", { i: 2 }]]);
  c.S.tb[2].result = { w: "b" }; c.item[3]();
  assert.equal(c.boxes.length, 1);
  assert.deepEqual([...c.toasts], ["這桌已經下完"]);
});

test("改壞驗證：回呼改回按下時才讀 cur，就會被抓到", () => {
  const bad = SEG.replace("const i=cur;", "").replace("${i+1}", "${cur+1}").replace("{i}", "{i:cur}");
  assert.notEqual(bad, SEG, "改壞點要真的改到");
  const c = run(bad);
  c.item[3](); c.cur = 1; c.boxes[0].ok();
  assert.deepEqual(JSON.parse(JSON.stringify(c.posts)), [["/simul/resign", { i: 1 }]]);
});
