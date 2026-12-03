/* 12/03 開發者 iPhone 截圖「首頁今日推薦會左右晃」：首頁標籤左右被兩支同時推——07z hmClamp 推 marginLeft（內縮 8px），07t3 ttSpotIn（W255）推 style.left（內縮 6px），
   兩支各把對方推過的量當原位，輪流跑時一直換值，標籤在兩個位置來回跳（正式站 0947、393×852 實測：5.5 ↔ 7.5，left 27→25→23px、margin 2→4→6px）。
   修法：首頁（data-hmc）的 .shp-spot 左右只歸 hmClamp 管（11/13 定的），ttSpotIn 碰到就還原原位、不推，有還原就叫 hmClamp 重算。
   用簡單的版面模型（標籤左緣＝圖左緣＋left 百分比×圖寬＋calc 的 px＋marginLeft−寬的一半），跑真的 ttSpotIn（07t3）和 hmClamp（07z）。最後一項是改壞驗證。
   用法：node source/run-tests.js test-home-rec-sway-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const TT = M("07t3-tabtube.js"), HM = M("07z-homemap.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const SPOT = (src) => cut(src, "function ttSpotIn(", "function ttFill(");
const CLAMP = cut(HM, "function hmClamp(", "/* 首頁主張紙條");

/* 版面模型：畫面 0～393；圖框比畫面寬，左邊裁掉 22px（跟正式站首頁 393 寬一樣）；今日推薦在 12%、寬 104 */
function world(home, tt = TT) {
  const VW = 393, PL = -22, PW = 437, W = 104;
  const px = (s) => { const m = /calc\(([\d.]+)%\s*\+\s*(-?[\d.]+)px\)/.exec(s || ""); if (m) return [+m[1], +m[2]]; const p = /^([\d.]+)%$/.exec(s || ""); return p ? [+p[1], 0] : [0, 0] };
  const spot = { id: "hmRec", dataset: { ttL: "12%" }, style: { left: "12%", marginLeft: "" }, classList: { contains: (c) => c === "shp-spot" },
    getBoundingClientRect() { const [pc, d] = px(this.style.left), m = parseFloat(this.style.marginLeft) || 0, l = PL + pc / 100 * PW + d + m - W / 2; return { left: l, right: l + W, width: W, top: 0, bottom: 30 } } };
  const P = { isConnected: true, dataset: home === "hmc" ? { hmc: "1" } : {},   /* 實際開頁：data-hmc 是 hmClamp 第一次跑時才標上，ttFill 比它早跑 */ style: { left: "" }, getBoundingClientRect: () => ({ left: PL, right: PL + PW, width: PW }), querySelectorAll: () => [spot] };
  const V = { getBoundingClientRect: () => ({ left: 0, right: VW, width: VW }) };
  const c = { Math, parseFloat, document: { documentElement: { clientWidth: VW } }, calls: { clamp: 0 } };
  vm.createContext(c); vm.runInContext(SPOT(tt) + "\n" + CLAMP + "\n;const __hm=hmClamp;hmClamp=function(P){calls.clamp++;return __hm(P)};", c);
  return { c, P, V, spot, left: () => Math.round(spot.getBoundingClientRect().left * 10) / 10 };
}
/* 照實際開頁順序：ttFill（ttSpotIn）先跑、hmClamp 後跑，之後 resize／轉場等等兩支輪流再被叫；回傳每次跑完的左緣，前兩次是開頁那一下 */
const pingPong = (w, n = 4) => { const L = []; for (let i = 0; i < n; i++) { w.c.ttSpotIn(w.V, w.P, 0); L.push(w.left()); w.c.hmClamp(w.P); L.push(w.left()) } return L };

test("首頁：ttSpotIn 和 hmClamp 輪流跑，今日推薦的位置固定不動（不來回跳）", () => {
  const w = world(true);
  const L = pingPong(w, 5).slice(2);   /* 開頁那一下（hmClamp 還沒標 data-hmc）之後 */
  assert.equal(new Set(L).size, 1, "位置要固定：" + L.join(","));
  assert.ok(L[0] >= 8 - 0.5, "照 hmClamp 推回畫面內 8px：" + L[0]);
  assert.equal(w.spot.style.left, "12%", "首頁 left 保持原位，不被 ttSpotIn 推");
});

test("首頁：之前被推過的 left 會還原，並馬上請 hmClamp 重算（不留一幀在外面）", () => {
  const w = world("hmc"); w.spot.style.left = "calc(12% + 27px)"; w.spot.style.marginLeft = "2px";
  w.c.ttSpotIn(w.V, w.P, 0);
  assert.equal(w.spot.style.left, "12%"); assert.equal(w.c.calls.clamp, 1, "有還原就叫 hmClamp");
  assert.ok(w.left() >= 7.5, "還原後立刻推回畫面內：" + w.left());
  w.c.ttSpotIn(w.V, w.P, 0); assert.equal(w.c.calls.clamp, 1, "沒有要還原的就不再叫");
});

test("其他頁（沒有 data-hmc）：ttSpotIn 照舊把貼邊標籤用 left 推回畫面內", () => {
  const w = world(false); w.c.ttSpotIn(w.V, w.P, 0);
  assert.match(w.spot.style.left, /^calc\(12% \+ \d+px\)$/); assert.ok(w.left() >= 5.5, "推回內縮 6px：" + w.left());
  const a = w.left(); w.c.ttSpotIn(w.V, w.P, 0); assert.equal(w.left(), a, "叫兩次結果一樣（W255）");
});

test("改壞驗證：拿掉首頁保護，兩支輪流跑又會來回跳；原版當對照組要固定", () => {
  const i0 = TT.indexOf("if(P.dataset&&P.dataset.hmc){"), i1 = TT.indexOf("catch(e){}return}", i0) + "catch(e){}return}".length;
  const bad = i0 > 0 && i1 > i0 ? TT.slice(0, i0) + TT.slice(i1) : TT;
  assert.notEqual(bad, TT, "改壞有套上"); console.log("改壞：拿掉 ttSpotIn 的 data-hmc 保護；對照組＝原版");
  const w = world(true, bad); const L = pingPong(w, 4).slice(2);
  assert.ok(new Set(L).size > 1, "改壞後位置在跳：" + L.join(","));
  console.log("改壞後每次跑完的左緣：" + L.join(",") + "（left " + w.spot.style.left + "、margin " + w.spot.style.marginLeft + "）");
  const g = world(true); assert.equal(new Set(pingPong(g, 4).slice(2)).size, 1);
});
