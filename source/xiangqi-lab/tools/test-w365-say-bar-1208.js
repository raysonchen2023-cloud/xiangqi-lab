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

/* 座標照 12/08 #605 預覽站 466×678 實量（中文、剛開旅程、底部有「楔子」「更多玩法」）：
   泡泡原位 (67,478) 277×31，壓在「更多玩法」上；往上依序會撞「楔子」「同桌對弈」，要跨三層 */
const BAR = [[123, 397, 220, 50], [123, 455, 220, 44], [123, 549, 220, 63], [123, 620, 220, 44]];
const SPOTS = [[59, 211, 105, 29], [190, 174, 105, 28], [26, 261, 77, 29], [362, 270, 77, 29], [8, 416, 105, 29], [190, 361, 105, 29]];
function run(src, say) {
  say = say || [67, 478, 277, 31];
  const btns = BAR.map((a) => ({ r: rect(...a) })), spots = SPOTS.map((a) => ({ r: rect(...a) }));
  const spot = spots[5];   /* 同桌對弈（W361 讓位後） */
  const el = {
    style: { marginLeft: "", marginTop: "", maxWidth: "" }, cls: new Set(),
    classList: { add: (c) => el.cls.add(c), remove: (...c) => c.forEach((x) => el.cls.delete(x)) },
    getBoundingClientRect() { const dx = parseFloat(el.style.marginLeft) || 0, dy = parseFloat(el.style.marginTop) || 0; return rect(say[0] + dx, say[1] + dy, say[2], say[3]); },
  };
  const mk = (o) => ({ offsetParent: {}, getBoundingClientRect: () => o.r });
  const L = {
    classList: { contains: () => false },
    getBoundingClientRect: () => rect(0, 63, 466, 835),
    querySelectorAll(sel) {
      const out = [];
      for (const s of sel.split(",")) {
        if (s === ".shp-spot") spots.forEach((b) => out.push(mk(b)));
        if (s === ".hm-go-bar>button") btns.forEach((b) => out.push(mk(b)));
      }
      return out;
    },
  };
  const ctx = vm.createContext({ innerWidth: 466, getComputedStyle: () => ({ opacity: "1" }) });
  vm.runInContext(grab(src, "shwSayFit"), ctx);
  ctx.shwSayFit(el, L, 0);
  return { box: el.getBoundingClientRect(), btns, spot, spots, el };
}

test("泡泡壓在「更多玩法」上要移開（跨過楔子、同桌對弈），不壓任何標籤、不出畫面", () => {
  const { box, btns, spots } = run(SRC);
  for (const b of btns) assert.ok(!ov(box, b.r), "泡泡還壓著底部按鈕 " + JSON.stringify(box));
  for (const s of spots) assert.ok(!ov(box, s.r), "泡泡壓到標籤 " + JSON.stringify(s.r));
  assert.ok(box.left >= 0 && box.right <= 466 && box.top >= 0 && box.bottom <= 678, "泡泡出畫面");
});

test("原始碼：避開清單有 .hm-go-bar>button，而且只出現在 shwSayFit 一次", () => {
  assert.equal(SRC.split('querySelectorAll(".shp-spot,.po-sight,.hm-go-bar>button")').length, 2);
});

test("改壞驗證：拿掉 .hm-go-bar>button 或拿掉一層層往上跨，泡泡還壓著東西", () => {
  const bad = SRC.replace(".shp-spot,.po-sight,.hm-go-bar>button", ".shp-spot,.po-sight");
  assert.notEqual(bad, SRC);
  const r1 = run(bad);
  assert.ok(r1.btns.some((b) => ov(r1.box, b.r)), "改壞後應該又壓到底部按鈕（改壞驗證沒抓到）");
  const bad2 = SRC.replace(/for\(let yy=up,k=0;k<5;k\+\+\)[^\n]*\n/, "");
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
