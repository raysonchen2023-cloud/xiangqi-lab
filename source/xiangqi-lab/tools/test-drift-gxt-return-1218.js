// 12/18 W346（PA052）星槎偏航打星門圍城，下到一半離開去觀星臺點過「星門圍城」或「車輪戰」（07gxt 設 sessionStorage gxtFrom），
//   回來打完按「⛵ 星槎回航」：07gxt 包的 bhReturn 看到 gxtFrom 就把 bhRet 清成 null、改去觀星臺，那一站的停靠封面（到站卡、夥伴下船）沒出，之後星槎頁 bhDockLate 也不補。
//   修法：① 07sg2 sg2ResHome（只給偏航來的盤）先清掉 gxtFrom，照常走 07bh bhReturn 回星槎、出停靠封面；
//         ② 07gxt 的 bhReturn 包裝真的回觀星臺時，bhRet 還欠著停靠（cover）就留著，給星槎頁 bhDockLate 補跑；沒欠的照舊清。
// 驗法：vm 跑 07bh（bhDockLate、bhReturn）、07gxt（gxtFromTd～bhReturn 包裝）、07sg2（sg2ResDrift、sg2ResHome）原文，store、sessionStorage、shipDockCover 用替身
//   （照 play-audit R4 drift-gxt.js）。
//   改壞驗證：把兩處修正拿掉（照 main），中途去過觀星臺那組要變回「到 #/guanxing、停靠封面 0 次、bhRet＝null、星槎頁不補」，並印出改壞後的結果。
// 用法：node source/run-tests.js test-drift-gxt-return-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, "xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "切不到 " + a); return s.slice(i, j) };
const SRC = { bh: rd("07bh-blackhole.js"), gxt: rd("07gxt-guanxing.js"), s2: rd("07sg2-siege2.js") };
const FIX_HOME = 'try{sessionStorage.removeItem("gxtFrom")}catch(e){}if(typeof bhReturn==="function")bhReturn();else location.hash="#/adventure"}';
const FIX_WRAP = 'const R=store.get("bhRet",null);store.set("bhRet",R&&R.cover&&R.k?R:null);location.hash="#/guanxing"}}';
const once = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞點要剛好出現一次：" + a.slice(0, 40)); return s.replace(a, () => b) };

function world(o, broken) {
  const ST = { bhRet: JSON.stringify(o.ret) }, SS = Object.assign({}, o.ss), docks = [];
  const ctx = { JSON, Date, store: { get: (k, d) => (k in ST ? JSON.parse(ST[k]) : d), set: (k, v) => { ST[k] = JSON.stringify(v) } },
    sessionStorage: { getItem: (k) => (k in SS ? SS[k] : null), setItem: (k, v) => { SS[k] = String(v) }, removeItem: (k) => { delete SS[k] } },
    location: { hash: "#/journey/play" }, setTimeout: (f) => { try { f() } catch (e) {} return 0 }, toast() {}, BHX_FD: { back: "" }, shipDockCover: (k) => docks.push(k), shipDockList: () => [1] };
  let s2 = cut(SRC.s2, "function sg2ResDrift(", "\n/* ---------- 第二期"), gx = cut(SRC.gxt, "function gxtFromTd(", "if(typeof bhStart===");
  if (broken) { s2 = once(s2, FIX_HOME, 'if(typeof bhReturn==="function")bhReturn();else location.hash="#/adventure"}'); gx = once(gx, FIX_WRAP, 'store.set("bhRet",null);location.hash="#/guanxing"}}') }
  vm.createContext(ctx);
  vm.runInContext(cut(SRC.bh, "function bhDockLate(", "\n/*") + "\n" + gx + "\n" + s2 + "\n;this.X={bhReturn:()=>bhReturn(),bhDockLate,sg2ResDrift,sg2ResHome};", ctx);
  return { ctx, X: ctx.X, ST, SS, docks, ret: () => JSON.parse(ST.bhRet) };
}
const OWED = { k: "sanguo", cover: true, at: 1, first: false };

test("〔照舊〕偏航來的盤、沒去過觀星臺：按「⛵ 星槎回航」回星槎、出三國那一站的停靠封面", () => {
  const W = world({ ss: { bhDrift: "1" }, ret: OWED });
  assert.equal(W.X.sg2ResDrift("sanguo", true), true, "結算主按鈕是星槎回航"); W.X.sg2ResHome();
  assert.equal(W.ctx.location.hash, "#/adventure"); assert.deepEqual(Array.from(W.docks), ["sanguo"]); assert.equal(W.ret(), null);
});

test("〔行為〕偏航來的盤、中途去觀星臺點過星門圍城（gxtFrom＝1）：按星槎回航照樣回星槎、出停靠封面，gxtFrom 清掉", () => {
  const W = world({ ss: { bhDrift: "1", gxtFrom: "1" }, ret: OWED });
  W.X.sg2ResHome();
  assert.equal(W.ctx.location.hash, "#/adventure", "回星槎，不是觀星臺"); assert.deepEqual(Array.from(W.docks), ["sanguo"], "出停靠封面");
  assert.equal(W.SS.gxtFrom, undefined); assert.equal(W.SS.bhDrift, undefined);
});

test("〔行為〕真的從觀星臺來的盤：回航鍵照舊回觀星臺；bhRet 還欠著停靠就留著，星槎頁 bhDockLate 補跑；沒欠的照舊清", () => {
  { const W = world({ ss: { gxtFrom: "1" }, ret: OWED }); W.X.bhReturn();
    assert.equal(W.ctx.location.hash, "#/guanxing"); assert.equal(W.docks.length, 0, "回觀星臺當下不出停靠");
    assert.deepEqual(W.ret(), OWED, "欠著的停靠留著"); assert.equal(W.SS.gxtFrom, undefined);
    assert.equal(W.X.bhDockLate(), true, "之後開星槎頁補跑"); assert.deepEqual(Array.from(W.docks), ["sanguo"]); assert.equal(W.ret(), null); }
  { const W = world({ ss: { gxtFrom: "1" }, ret: { k: "classic", cover: false, at: 1, first: false } }); W.X.bhReturn();
    assert.equal(W.ctx.location.hash, "#/guanxing"); assert.equal(W.ret(), null, "沒欠停靠的照舊清"); assert.equal(W.X.bhDockLate(), false); }
});

test("〔改壞驗證〕拿掉兩處修正（照 main）：中途去過觀星臺那組變回到觀星臺、停靠 0 次、bhRet 清掉、星槎頁不補", () => {
  const W = world({ ss: { bhDrift: "1", gxtFrom: "1" }, ret: OWED }, true);
  W.X.sg2ResHome(); const late = W.X.bhDockLate();
  console.log("  改壞（照 main）：按回航後 hash＝" + W.ctx.location.hash + "｜shipDockCover 叫了", JSON.stringify(W.docks), "｜bhRet＝" + JSON.stringify(W.ret()) + "｜星槎頁補跑＝" + late);
  assert.equal(W.ctx.location.hash, "#/guanxing"); assert.equal(W.docks.length, 0); assert.equal(W.ret(), null); assert.equal(late, false);
});
