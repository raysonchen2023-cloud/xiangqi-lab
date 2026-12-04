// 12/2 W268：護眼／休息提醒的 fmBusy 要把車輪戰（#/simul）算成對局中，下到一半不跳卡片。
// 不開瀏覽器：用 vm 執行 07m5-family.js 裡真的 fmP、fmBusy。
// 用法：node --test xiangqi-lab/tools/test-w268-simul-busy-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const F = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07m5-family.js"), "utf8").replace(/\r\n/g, "\n");
const line = k => { const i = F.indexOf(k); assert.ok(i >= 0, "找不到：" + k); return F.slice(i, F.indexOf("\n", i)) };
const load = src => { const c = { location: { hash: "" } }; vm.createContext(c); vm.runInContext(src + "\nthis.fmBusy=fmBusy;", c); return c };
const SRC = line("const fmP=") + "\n" + line("function fmBusy(h)");

test("車輪戰 #/simul 算對局中", () => {
  const c = load(SRC);
  assert.equal(c.fmBusy("#/simul"), true);
  assert.equal(c.fmBusy("#simul"), true);
});

test("原本的判斷沒變：對局頁算、首頁和清單頁不算", () => {
  const c = load(SRC);
  for (const h of ["#/cpu", "#/arena", "#/legend", "#/journey/play", "#/canju/3", "#/ship/lv"]) assert.equal(c.fmBusy(h), true, h);
  for (const h of ["#/", "", "#/journey", "#/canju", "#/ship", "#/today", "#/cup"]) assert.equal(c.fmBusy(h), false, h);
});

test("改壞驗證：清單拿掉 simul 就會被抓到", () => {
  const bad = SRC.replace(',"simul"]', "]");
  assert.notEqual(bad, SRC, "改壞點要真的改到");
  assert.equal(load(bad).fmBusy("#/simul"), false);
});
