// 12/18 W346（PA065）星門圍城：用難度「難」打贏的關，Game Center 成就「星門入侵」「俥路調度」（還有序章）不算進度。
//   根因：07sg2-siege2.js sg2End 把難度 3（難）的勝場記在 gsv.h，易、中才記 gsv.c；07gc-native.js gcnSiege 只數 gsv.c[關].w。
//   修法：gcnSiege 改成 c、h 哪邊有勝場都算（跟解鎖下一關 GSV.lockWhy、星芒一樣，哪個難度打贏都算）。
// 驗法：xiangqi-db/m/07gc-native.js 原文丟進 vm（網頁版模式，xqNat()＝false，只叫 gcnSiege／gcnCtx）：
//   ① 全部用「難」打贏（只有 gsv.h 有勝場）→ 進度 [[9,9],[6,6],[6,6]]；② 易中、難混著打也各算一次、不重複；
//   ③ 輸了、和了（w＝0）不算；別的模式（mv 不對）的存檔照舊不算。
//   改壞驗證：把修正拿掉（只數 c），全「難」的存檔進度要變回 [[0,9],[0,6],[0,6]]。
// 用法：node source/run-tests.js test-gc-siege-hard-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07gc-native.js"), "utf8").replace(/\r\n/g, "\n");
const FIX = "lv.filter(k=>(c[k]&&c[k].w>0)||(h[k]&&h[k].w>0)).length";
const CHP = [{ n: 0, lv: [31, 32, 33, 34, 35, 36, 37, 38, 39] }, { n: 1, lv: [1, 2, 3, 4, 5, 6] }, { n: 2, lv: [7, 8, 9, 10, 11, 12] }, { n: 3, lv: [13, 14] }];
const ALL = [...CHP[0].lv, ...CHP[1].lv, ...CHP[2].lv];

function load(src, gsv) {
  const LS = new Map(); if (gsv) LS.set("gsv", JSON.stringify(gsv));
  const ctx = {
    console, Math, Date, JSON, setTimeout: () => 0, clearTimeout() { }, addEventListener() { }, document: { readyState: "complete", addEventListener() { } }, location: { hash: "#/" },
    localStorage: { getItem: () => null }, xqNat: () => false, store: { get: (k, d) => LS.has(k) ? JSON.parse(LS.get(k)) : d, set: (k, v) => LS.set(k, JSON.stringify(v)) },
    GSV: { MODE: "gate-siege-v1", CHP }
  };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(src + "\n;this.__api={gcnSiege,gcnCtx};", ctx, { filename: "07gc-native.js" });
  return ctx.__api;
}
const recs = (ks, o) => Object.fromEntries(ks.map(k => [k, Object.assign({ w: 1, l: 0, d: 0 }, o)]));
const sg = gsv => JSON.parse(JSON.stringify(load(SRC, gsv).gcnSiege()));

test("全部用「難」打贏（勝場只記在 gsv.h）：序章、第一章、第二章都算滿", () => {
  const P = { mv: "gate-siege-v1", c: {}, h: recs(ALL) };
  assert.deepEqual(sg(P), [[9, 9], [6, 6], [6, 6]]);
  const C = load(SRC, P).gcnCtx();
  assert.deepEqual(JSON.parse(JSON.stringify(C.sg)), [[9, 9], [6, 6], [6, 6]], "gcnCtx 給成就算進度的也要一樣");
});

test("易中、難混著打：同一關兩邊都贏只算一次；輸、和不算；模式不對照舊不算", () => {
  const P = { mv: "gate-siege-v1", c: recs([31, 32, 1, 2, 7]), h: Object.assign(recs([32, 33, 3, 8, 9]), recs([4, 10], { w: 0, l: 2 }), recs([5], { w: 0, d: 1 })) };
  assert.deepEqual(sg(P), [[3, 9], [3, 6], [3, 6]]);
  assert.deepEqual(sg({ mv: "舊模式", c: {}, h: recs(ALL) }), [[0, 9], [0, 6], [0, 6]]);
  assert.deepEqual(sg(null), [[0, 9], [0, 6], [0, 6]]);
  assert.deepEqual(sg({ mv: "gate-siege-v1", c: recs(ALL) }), [[9, 9], [6, 6], [6, 6]], "沒有 h 的舊存檔照舊");
});

test("改壞驗證：拿掉修正（只數 gsv.c），全「難」的存檔成就進度是 0", () => {
  assert.equal(SRC.split(FIX).length, 2, "改壞點要剛好出現一次");
  const bad = SRC.replace(FIX, () => "lv.filter(k=>c[k]&&c[k].w>0).length");
  assert.notEqual(bad, SRC);
  console.log("改壞：gcnSiege 改回只數 gsv.c[關].w（不看 gsv.h）");
  const r = JSON.parse(JSON.stringify(load(bad, { mv: "gate-siege-v1", c: {}, h: recs(ALL) }).gcnSiege()));
  console.log("  改壞後全「難」存檔的進度：", JSON.stringify(r));
  assert.deepEqual(r, [[0, 9], [0, 6], [0, 6]]);
});
