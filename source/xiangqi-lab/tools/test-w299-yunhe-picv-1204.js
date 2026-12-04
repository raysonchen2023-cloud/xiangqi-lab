// W299（12/04）：《雲河七星》14 張插圖照齊轍現行造型重畫（同檔名），12/04 上 CDN。
// 手機（網頁快取、原生 App）用同一個網址會一直拿到舊圖，所以這 14 張的網址要帶版本 ?v=1204。
// 這支用 vm 跑真的 yunhePics()，看產生的 <img> 網址；不開瀏覽器、不連網路。
// W351（12/04）：ch04_1 的鐵連城、沈方庭照現行棋子人造型修圖，12/04 上 CDN，版號從 1130 改 1204（算進 NEW）。
// 用法：node --test xiangqi-lab/tools/test-w299-yunhe-picv-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07f-ship.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (a, b) => { const i = SRC.indexOf(a), j = SRC.indexOf(b, i + 1); if (i < 0 || j < 0) throw new Error("抽不出 " + a); return SRC.slice(i, j) };
const NEW = ["ch04_1", "ch01_1", "ch01_3", "ch02_1", "ch02_3", "ch03_1", "ch03_2", "ch03_3", "ch05_2", "ch05_3", "ch06_1", "ch06_2", "ch07_3", "ch14_1", "ch14_2"];

function srcs() {
  const ctx = { esc: (x) => String(x) }; vm.createContext(ctx);
  vm.runInContext(cut("const YUNHE_PICS=", "\nfunction yunhePics(") + cut("\nfunction yunhePics(", "\n", ) + "\n" + "this.P=YUNHE_PICS;this.f=yunhePics;", ctx);
  const out = {};
  for (const k of Object.keys(ctx.P)) {
    const n = 400, H = ctx.f(k, n, n);
    for (const h of Object.values(H)) for (const m of String(h).matchAll(/src="data\/shipmap\/novel\/(ch\d\d_\d)\.webp([^"]*)"/g)) out[m[1]] = m[2];
  }
  return out;
}

test("W299 重畫的 14 張＋W351 的 ch04_1，yunhePics() 產生的網址都帶 ?v=1204（手機會重抓新圖）", () => {
  const S = srcs();
  for (const f of NEW) assert.equal(S[f], "?v=1204", f + " 的網址要帶 ?v=1204，實際是「" + S[f] + "」");
});

test("其他插圖不受影響：W210 剩下三張照舊 1130、ch05_1 照舊 1110、沒換過的不帶版本；總數 42 張", () => {
  const S = srcs();
  for (const f of ["ch01_2", "ch02_2", "ch06_3"]) assert.equal(S[f], "?v=1130", f);
  assert.equal(S.ch05_1, "?v=1110");
  assert.equal(Object.keys(S).length, 42);
  for (const [f, v] of Object.entries(S)) if (!NEW.includes(f) && !["ch01_2", "ch02_2", "ch06_3", "ch05_1"].includes(f)) assert.equal(v, "", f + " 沒換過圖，不該帶版本");
});
