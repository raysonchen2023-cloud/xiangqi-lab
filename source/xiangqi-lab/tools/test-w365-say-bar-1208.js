// 12/08 W365：首頁小帥頭上的提示泡泡（「這頁還有 N 件東西沒看過」）疊在底部那排「楔子」上看不清（Duo 外螢幕 466×678）。
// 修法：07w-shipwalk.js shwSayFit 要避開的東西多了首頁底部那排的按鈕（.hm-go-bar>button）。
// 這裡用 vm 實跑 shwSayFit（假 DOM），泡泡壓在「楔子」上時要移開；含改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w365-say-bar-1208.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07w-shipwalk.js"), "utf8");

function grab(src, name) {
  const i = src.indexOf("function " + name + "(");
  if (i < 0) throw Error("找不到 " + name);
  let d = 0, j = src.indexOf("{", i);
  for (; j < src.length; j++) { if (src[j] === "{") d++; else if (src[j] === "}" && --d === 0) break; }
  return src.slice(i, j + 1);
}
const rect = (l, t, w, h) => ({ left: l, top: t, right: l + w, bottom: t + h, width: w, height: h });
const ov = (a, b) => !(a.right <= b.left || a.left >= b.right || a.bottom <= b.top || a.top >= b.bottom);

/* 466×678：底部那排「楔子」(123,397)-(343,445)；泡泡原位在「楔子」上 (140,400) 寬 190 高 26 */
function run(src) {
  const btns = [{ r: rect(123, 397, 220, 48) }, { r: rect(123, 453, 220, 40) }];
  const spot = { r: rect(190, 361, 105, 29) };   /* 同桌對弈（W361 讓位後） */
  const el = {
    style: { marginLeft: "", marginTop: "", maxWidth: "" }, cls: new Set(),
    classList: { add: (c) => el.cls.add(c), remove: (...c) => c.forEach((x) => el.cls.delete(x)) },
    getBoundingClientRect() { const dx = parseFloat(el.style.marginLeft) || 0, dy = parseFloat(el.style.marginTop) || 0; return rect(140 + dx, 400 + dy, 190, 26); },
  };
  const mk = (o) => ({ offsetParent: {}, getBoundingClientRect: () => o.r });
  const L = {
    classList: { contains: () => false },
    getBoundingClientRect: () => rect(0, 0, 466, 678),
    querySelectorAll(sel) {
      const out = [];
      for (const s of sel.split(",")) {
        if (s === ".shp-spot") out.push(mk(spot));
        if (s === ".hm-go-bar>button") btns.forEach((b) => out.push(mk(b)));
      }
      return out;
    },
  };
  const ctx = vm.createContext({ innerWidth: 466, getComputedStyle: () => ({ opacity: "1" }) });
  vm.runInContext(grab(src, "shwSayFit"), ctx);
  ctx.shwSayFit(el, L, 0);
  return { box: el.getBoundingClientRect(), btns, spot, el };
}

test("泡泡壓在「楔子」上要移開，也不壓到同桌對弈、不出畫面", () => {
  const { box, btns, spot } = run(SRC);
  for (const b of btns) assert.ok(!ov(box, b.r), "泡泡還壓著底部按鈕 " + JSON.stringify(box));
  assert.ok(!ov(box, spot.r), "泡泡壓到同桌對弈");
  assert.ok(box.left >= 0 && box.right <= 466 && box.top >= 0 && box.bottom <= 678, "泡泡出畫面");
});

test("原始碼：避開清單有 .hm-go-bar>button，而且只出現在 shwSayFit 一次", () => {
  assert.equal(SRC.split('querySelectorAll(".shp-spot,.po-sight,.hm-go-bar>button")').length, 2);
});

test("改壞驗證：拿掉 .hm-go-bar>button，泡泡留在原位壓著「楔子」", () => {
  const bad = SRC.replace(".shp-spot,.po-sight,.hm-go-bar>button", ".shp-spot,.po-sight");
  assert.notEqual(bad, SRC);
  const { box, btns } = run(bad);
  assert.ok(ov(box, btns[0].r), "改壞後應該又壓到（改壞驗證沒抓到）");
  const bad2 = SRC.replace(/const h1=hit\(0,up\);[^\n]*\n/, "");
  assert.notEqual(bad2, SRC);
  const r2 = run(bad2);
  assert.ok(r2.btns.some((b) => ov(r2.box, b.r)) || ov(r2.box, r2.spot.r), "拿掉「再跨過一層」後應該還壓著東西（改壞驗證沒抓到）");
});

test("沒壓到任何東西時，泡泡留在原位", () => {
  const src = SRC;
  const ctx = vm.createContext({ innerWidth: 466, getComputedStyle: () => ({ opacity: "1" }) });
  vm.runInContext(grab(src, "shwSayFit"), ctx);
  const el = { style: { marginLeft: "", marginTop: "", maxWidth: "" }, cls: new Set(),
    classList: { add: (c) => el.cls.add(c), remove: (...c) => c.forEach((x) => el.cls.delete(x)) },
    getBoundingClientRect() { const dx = parseFloat(el.style.marginLeft) || 0, dy = parseFloat(el.style.marginTop) || 0; return rect(140 + dx, 200 + dy, 190, 26); } };
  const L = { classList: { contains: () => false }, getBoundingClientRect: () => rect(0, 0, 466, 678),
    querySelectorAll: () => [{ offsetParent: {}, getBoundingClientRect: () => rect(123, 397, 220, 48) }] };
  ctx.shwSayFit(el, L, 0);
  assert.equal(el.style.marginLeft, ""); assert.equal(el.style.marginTop, "");
});
