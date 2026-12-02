// 11/29 W255（TestFlight 回饋，iPhone 18,2）：從首頁進「藏譜石窟」（#/hub/learn），貼邊的「新手訓練營」「主題訓練」左右跳。
//   原因：貼邊標籤有三支程式在推——07f shpFit 照「目前的 left」再加（不記原位、量整張圖）、07t3 ttFill 先還原再等下一幀推（量畫面）、
//   r07Push 不還原就量。shpFit 先推過，ttFill 把推過的值記成原位再往上加（Android 模擬器實測 13%+15px→+19→+23px），
//   兩支的邊界又不一樣（圖比畫面寬時，一支推到 x≈-4、一支推到 6），就來回跳。
//   修法：07t3 新增 ttSpotIn，同一份原位（一般標籤 ttL、出口 exL）、同一個邊界（畫面和圖重疊那塊、內縮 6px），同步「還原→量→推」；
//   ttFill、r07Push、07f shpFit 都改叫它。
// 不開瀏覽器：vm 跑 07t3 的 ttSpotIn，用假的 #view／圖框／標籤（left 照「百分比＋px」換算位置）。用法：node --test xiangqi-lab/tools/test-w255-spot-jitter-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const T3 = rd("xiangqi-db/m/07t3-tabtube.js"), F = rd("xiangqi-db/m/07f-ship.js");
const grab = (S, head) => { const L = S.split("\n"), i = L.findIndex((l) => l.startsWith(head)); assert.ok(i >= 0, "找得到 " + head); let j = i + 1; while (j < L.length && /^\s/.test(L[j])) j++; return L.slice(i, j).join("\n") };

/* left 字串 → { pct, px }：認得「13%」「calc(13% + 15px)」「calc(87% - 4px)」，以及瀏覽器會攤平的巢狀 calc */
function parseLeft(s) {
  let pct = 0, px = 0; const t = String(s).replace(/calc\(/g, "(");
  const re = /([+-])?\s*(-?[\d.]+)(%|px)/g; let m;
  while ((m = re.exec(t))) { const v = (m[1] === "-" ? -1 : 1) * parseFloat(m[2]); if (m[3] === "%") pct += v; else px += v }
  return { pct, px };
}
/* 假版面：V＝畫面（0～402）；P＝圖框（left、width 可換）；標籤寬 w、以 left 為左緣 */
function kit(spots) {
  const lay = { pl: 0, pw: 402 };
  const V = { getBoundingClientRect: () => ({ left: 0, right: 402, width: 402, top: 0 }) };
  const mk = (o) => { const ds = Object.assign({}, o.ds || {}); const cls = new Set(o.cls || ["shp-spot"]);
    const b = { style: { left: o.left }, dataset: ds, classList: { contains: (c) => cls.has(c) }, w: o.w,
      getBoundingClientRect() { const { pct, px } = parseLeft(b.style.left); const x = lay.pl + lay.pw * pct / 100 + px; return { left: x, right: x + b.w, width: b.w } } };
    return b };
  const S = spots.map(mk);
  const P = { isConnected: true, style: { left: "" }, querySelectorAll: () => S, getBoundingClientRect: () => ({ left: lay.pl, right: lay.pl + lay.pw, width: lay.pw }) };
  const ctx = {}; vm.createContext(ctx); vm.runInContext(grab(T3, "function ttSpotIn(") + ";this.f=ttSpotIn;", ctx);
  return { V, P, S, lay, run: (ox) => ctx.f(V, P, ox) };
}
const x = (b) => Math.round(b.getBoundingClientRect().left), xr = (b) => Math.round(b.getBoundingClientRect().right);

test("〔行為〕叫幾次都一樣：左邊貼邊的標籤推到 6、原位（ttL）一直是原本的 13%，不會一路累加", () => {
  const K = kit([{ left: "13%", w: 100 }]); const b = K.S[0];   /* 402×13%＝52 → 左緣 52，不貼邊：先讓它貼邊 */
  b.style.left = "1%"; K.run(0); assert.equal(b.dataset.ttL, "1%"); assert.equal(x(b), 6, "左緣 4 → 推到 6");
  const l1 = b.style.left; K.run(0); K.run(0); K.run(0);
  assert.equal(b.style.left, l1, "同一個版面叫 4 次，left 一字不差"); assert.equal(b.dataset.ttL, "1%", "原位不被改成推過的值");
});

test("〔行為〕圖在「比畫面寬」和「一樣寬」之間來回切（ttFill 撐寬又還原）：回到同一個版面時位置一樣，不會越推越多", () => {
  const K = kit([{ left: "1%", w: 100 }, { left: "90%", w: 100 }]); const [a, b] = K.S;
  const narrow = () => { K.lay.pl = 0; K.lay.pw = 402 }, wide = () => { K.lay.pl = -12; K.lay.pw = 436 };
  narrow(); K.run(0); const n1 = [x(a), xr(b), a.style.left, b.style.left];
  wide(); K.run(0); const w1 = [x(a), xr(b), a.style.left, b.style.left];
  for (let i = 0; i < 5; i++) { narrow(); K.run(0); wide(); K.run(0) }
  assert.deepEqual([x(a), xr(b), a.style.left, b.style.left], w1, "撐寬五來回後跟第一次撐寬一樣");
  narrow(); K.run(0); assert.deepEqual([x(a), xr(b), a.style.left, b.style.left], n1, "還原後跟第一次一樣");
  assert.equal(w1[0], 6, "撐寬時左邊標籤在畫面內 6px（不是只在圖內）"); assert.equal(w1[1], 396, "右邊標籤右緣在 402−6");
  assert.equal(a.dataset.ttL, "1%"); assert.equal(b.dataset.ttL, "90%");
});

test("〔行為〕別支先照舊法推過（left 變成 calc(原位 + 15px)、ttL 還沒記）：只要 ttL 記的是原位，結果跟乾淨的一樣", () => {
  const A = kit([{ left: "1%", w: 100 }]), B = kit([{ left: "calc(1% + 15px)", w: 100, ds: { ttL: "1%" } }]);
  A.run(0); B.run(0); assert.equal(B.S[0].style.left, A.S[0].style.left); assert.equal(x(B.S[0]), 6);
});

test("〔行為〕邊界＝畫面和圖重疊那塊：圖比畫面窄時照圖推（不推出圖外）", () => {
  const K = kit([{ left: "0%", w: 60 }]); K.lay.pl = 40; K.lay.pw = 300; K.run(0);
  assert.equal(x(K.S[0]), 46, "圖左緣 40＋6");
});

test("〔行為〕出口標籤用 exL（跟 07w9 exIn、07sw scwPut 同一份）；長卷左右兩屏 .hmp-side 不動；放不下（比可用寬度寬）就只還原不推", () => {
  const K = kit([{ left: "1%", w: 80, cls: ["shp-spot", "ex-spot"] }, { left: "-5%", w: 80, cls: ["shp-spot", "hmp-side"] }, { left: "calc(0% + 9px)", w: 500, ds: { ttL: "0%" } }]);
  K.run(0); const [e, h, big] = K.S;
  assert.equal(e.dataset.exL, "1%"); assert.equal(e.dataset.ttL, undefined, "出口不記 ttL"); assert.equal(x(e), 6);
  assert.equal(h.style.left, "-5%"); assert.equal(h.dataset.ttL, undefined, ".hmp-side 不碰");
  assert.equal(big.style.left, "0%", "比畫面寬的標籤：還原成原位、不推");
});

test("〔行為〕首頁長卷鏡頭（ox＝P 的 style.left）：量的時候扣掉，推完的位置跟沒移鏡頭時一樣", () => {
  const A = kit([{ left: "1%", w: 100 }]); A.run(0);
  const B = kit([{ left: "1%", w: 100 }]); B.lay.pl = -300; B.run(-300);
  assert.equal(B.S[0].style.left, A.S[0].style.left);
});

test("〔接線〕ttFill、r07Push、07f shpFit 都改叫 ttSpotIn；shpFit 不再照目前的 left 往上加", () => {
  const tt = grab(T3, "function ttFill("), rp = grab(T3, "function r07Push("), sf = grab(F, "function shpFit(");
  assert.match(tt, /requestAnimationFrame\(\(\)=>ttSpotIn\(V,P,parseFloat\(P\.style\.left\)\|\|0\)\)/, "ttFill 一開頭排下一幀的 ttSpotIn（從哪裡 return 都會跑）");
  assert.doesNotMatch(tt, /b\.style\.left=b\.dataset\.ttL\}\)/, "ttFill 不再先還原、隔一幀才推");
  assert.match(rp, /ttSpotIn\(V,P,0\)/); assert.doesNotMatch(rp, /dataset\.ttL/, "r07Push 自己不再推");
  assert.match(sf, /ttSpotIn\(document\.getElementById\("view"\)\|\|v,P,0\)/);
  assert.doesNotMatch(sf, /"calc\("\+b\.style\.left/, "shpFit 不再拿推過的 left 當基準");
});
