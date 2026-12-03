/* W151 後續（12/03 Windows Claude 1）：反宮馬 palace_horse_06 例題 b 的資料已在發布 20261203-1526 換成新走序
   （炮二平五 馬8進7 傌二進三 砲2平4 俥一平二，先跳右馬護中卒），07z9g-fanggong.js 的 JH_FG_SKIP 不再需要把它拿掉。
   檢查：
   ① 略過清單清空。
   ② 用網站成品的 palace_horse.json 跑 jhFgLines：新走序那條真的進主線，舊的漏中卒走序不在。
   ③ 改壞驗證：把 palace_horse_06/b 放回略過清單，新走序那條就消失（證明②抓得到）。
   用法 node source/run-tests.js test-w151-ph06b-unskip-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const J = (x) => JSON.parse(JSON.stringify(x));
const SRC = "xiangqi-db/m/07z9g-fanggong.js";
const NEW = ["h2e2", "h9g7", "h0g2", "b7d7", "i0h0"], OLD = ["h2e2", "h7f7", "h0g2", "b9c7", "i0h0"];
const D = JSON.parse(fs.readFileSync(path.join(ROOT, "xiangqi-lab", "site", "data", "opening-school", "palace_horse.json"), "utf8"));
function lines(src) {
  const c = { window: { XQCore: C }, store: { get: () => null, set() {} }, jhL: (z) => z, esc: (s) => String(s) };
  vm.createContext(c);
  vm.runInContext(src + ";this.R={L:jhFgLines(" + JSON.stringify(D) + "),S:[...JH_FG_SKIP]}", c);
  return J(c.R);
}
const starts = (L, mv) => L.some((m) => m.slice(0, mv.length).join(" ") === mv.join(" "));

test("① 略過清單清空；資料是新走序", () => {
  const ex = D.lessons.find((l) => l.id === "palace_horse_06").ex.find((e) => e.id === "b");
  assert.ok(ex, "palace_horse_06 例 b 要在");
  assert.deepEqual(ex.pre, NEW, "網站成品的例 b 要是發布 20261203-1526 的新走序（不是就代表資料退回去了，不能清空略過清單）");
  assert.deepEqual(lines(rd(SRC)).S, [], "JH_FG_SKIP 要清空");
});

test("② 新走序進主線、舊的漏中卒走序不在", () => {
  const R = lines(rd(SRC));
  assert.ok(R.L.length > 30, "其他主線照舊");
  assert.ok(starts(R.L, NEW), "反宮馬 06 例 b 的新走序要出現在主線");
  assert.ok(!starts(R.L, OLD), "漏中卒的舊走序不能出現在主線");
});

test("③ 改壞驗證：放回略過清單，新走序那條就消失", () => {
  const src = rd(SRC), bad = src.replace("const JH_FG_SKIP=new Set([]);", 'const JH_FG_SKIP=new Set(["palace_horse_06/b"]);');
  assert.notEqual(bad, src, "改壞驗證的前提：找得到略過清單那一句");
  const R = lines(bad);
  assert.deepEqual(R.S, ["palace_horse_06/b"]);
  assert.ok(!starts(R.L, NEW), "改壞驗證失效：放回略過清單後新走序應該消失卻還在（②可能抓不到東西）");
});
