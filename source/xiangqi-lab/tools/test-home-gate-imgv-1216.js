// 12/16 #790 審查 A：首頁進石桌的過場（07y-hubmap.js hbHomeGate）背景是首頁圖，網址要帶 ?v=HM_IMGV，換圖後手機才會重抓（sw.js 的 xqlab-look 用完整網址當鍵）；
//   park3d.js 過場圖的網址篩選要放行 ?v=，不然帶了版號的圖會被濾掉、過場變成沒有背景。
// 驗法：vm 跑 07y-hubmap.js hbHomeGate 原文（HM_IMGV 從 07z-homemap.js 原文取），再用 park3d.js 原文那一句篩選過一次；附改壞驗證。
// 用法：node source/run-tests.js test-home-gate-imgv-1216.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const R = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8").replace(/\r\n/g, "\n");
const HUB = R("xiangqi-db/m/07y-hubmap.js"), HM = R("xiangqi-db/m/07z-homemap.js"), P3 = R("xiangqi-lab/src/park3d.js");
const IMGV = HM.match(/const HM_IMGV="([^"]+)"/)[1];
function gate(hub, cl, withV = true) {
  const a = hub.indexOf("function hbHomeGate(){"), b = hub.indexOf("\n", a);
  assert.ok(a >= 0 && b > a, "找不到 hbHomeGate");
  const ctx = { hbIsCl: () => cl, hmDir: () => "data/homemap/" };   /* 12/19 首頁畫風：目錄問 07z hmDir（這裡固定「目前」） */
  if (withV) ctx.HM_IMGV = IMGV;
  const g = vm.runInNewContext(hub.slice(a, b) + "\nhbHomeGate()", ctx); return { ...g, img: Array.from(g.img) };   /* vm 另一個 realm 的陣列，換成本地陣列才比得了 */
}
function p3filter(src) {
  const m = src.match(/imgs=\(G\.img\|\|\[\]\)\.filter\((u=>[^;]+)\);/);
  assert.ok(m, "找不到 park3d 過場圖篩選");
  return vm.runInNewContext("(" + m[1] + ")");
}
test("首頁石桌過場：兩種首頁圖都帶 ?v=HM_IMGV，而且過得了 park3d 的篩選", () => {
  const f = p3filter(P3);
  for (const [cl, name] of [[false, "home"], [true, "home_classic"]]) {
    const g = gate(HUB, cl);
    assert.deepEqual(g.img, [`data/homemap/${name}.webp?v=${IMGV}`]);
    assert.deepEqual(g.img.filter(f), g.img, "park3d 要留下這張圖");
  }
  assert.equal(gate(HUB, false, false).img[0], "data/homemap/home.webp", "沒有 HM_IMGV 時照舊給不帶版號的網址");
});
test("park3d 篩選：其他字元照舊擋掉", () => {
  const f = p3filter(P3);
  for (const ok of ["data/hubmap/battle.webp", "data/parkgate/yard_han.webp", "data/homemap/home.webp?v=26121601"]) assert.ok(f(ok), ok);
  for (const bad of ["https://x.y/a.webp", "data/a.webp?v=1&x=2", "data/a.webp?w=1", "data/a b.webp", "data/a.webp)", "../data/a.webp", "data/a.webp?v="]) assert.ok(!f(bad), bad);
});
test("改壞驗證：過場圖拿掉版號、或 park3d 篩選退回舊版，都抓得到", () => {
  const v = '+(typeof HM_IMGV!=="undefined"?"?v="+HM_IMGV:"")';
  assert.equal(HUB.split(v).length, 2, "改壞點要剛好出現一次");
  assert.notDeepEqual(gate(HUB.replace(v, ""), false).img, [`data/homemap/home.webp?v=${IMGV}`]);
  const r = "(\\?v=[\\w.-]+)?$/";
  assert.equal(P3.split(r).length, 2, "park3d 改壞點要剛好出現一次");
  const old = p3filter(P3.replace(r, "$/"));
  assert.ok(!old(`data/homemap/home.webp?v=${IMGV}`), "舊篩選會把帶版號的圖濾掉");
});
