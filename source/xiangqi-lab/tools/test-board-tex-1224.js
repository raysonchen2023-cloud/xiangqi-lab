// 12/24 驗收（W525）：Android 16 模擬器（WebView 133）平面棋盤頁，標題列和對手列整塊沒畫出來。
// 原因：棋盤紋路用 SVG pattern，畫到一半要換手去畫那一格，前面已經畫好的東西丟掉；有 pattern 的五種風格都壞，沒有的（黑金、朝代底圖）正常。
// 修法：紋路直接接成長路徑畫，不用 pattern；Android 的棋盤、開局門派圖示各自一層，線條不跟標題列畫在同一張圖磚。
// 驗：真的 boardBG 逐風格跑，①看得到的地方不用 pattern ②紋路還在、鋪滿整塊、不超出圓角 ③朝代底圖不留用不到的 pattern；附改壞驗證。
// 用法：node source/run-tests.js test-board-tex-1224.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "01-board.js"), "utf8").replace(/\r\n/g, "\n");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
/* 從原始檔切出真的 boardBG 和它要的常數；其他相依給最小的假值 */
function load(S) {
  const f = S.match(/\nfunction boardBG\([\s\S]*?\n  return s\+`<\/g>`\}/), rows = [...S.matchAll(/^  (\["(\w+)","[^"]+",\{bg:.*?\}\])/gm)];
  assert.ok(f, "找不到 boardBG"); assert.ok(rows.length >= 9, "棋盤風格只找到 " + rows.length);
  const ctx = vm.createContext({ lum: () => .6, psetBoard: () => false, psetRect: () => null, BOARD_IMG: { han: [0, 0, 1, 1] }, BOARD_IMG_FILE: {}, RIVER_IMG: {}, RIVER_IMG_OF: {}, riverGlyphs: () => "", CN: "零一二三四五六七八九".split(""),
    ERA_DECO: { han: { band: [18, 9, '<path d="M0 0h9" stroke="G"/>'], tex: "sheen" } } });
  vm.runInContext(f[0], ctx);
  const T = {}; for (const r of rows) { const a = vm.runInContext("(" + r[1] + ")", ctx); T[a[0]] = a[2] }
  return { T, bg: (t, eR, eD, k) => ctx.boardBG(t, eR || null, eD || null, 1, false, k || null) };
}
const TEXED = ["wood3d", "wood", "maple", "bamboo", "paper", "rosewood", "marble"];
/* 紋路那一組：translate(4 4) scale(sx sy) 裡的路徑，回傳棋盤座標的範圍 */
function texBox(h) {
  const m = h.match(/<g transform="translate\(4 4\) scale\(([\d.]+) ([\d.]+)\)">([\s\S]*?)<\/g>/); assert.ok(m, "沒有畫紋路");
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9, n = 0;
  for (const d of m[3].matchAll(/ ?d="([^"]+)"/g)) for (const c of d[1].matchAll(/([MCSLHV])([^A-Za-z]*)/g)) {
    const v = c[2].trim().split(/\s+/).map(Number); assert.ok(v.every(Number.isFinite), "路徑數字壞了：" + c[0]); n++;
    v.forEach((q, i) => { if (c[1] === "H" || (c[1] !== "V" && i % 2 === 0)) { x0 = Math.min(x0, q); x1 = Math.max(x1, q) } else { y0 = Math.min(y0, q); y1 = Math.max(y1, q) } });
  }
  return { x0: 4 + x0 * m[1], x1: 4 + x1 * m[1], y0: 4 + y0 * m[2], y1: 4 + y1 * m[2], n, sx: +m[1], sy: +m[2], els: (m[3].match(/<path/g) || []).length };
}
function check(S) {
  const B = load(S);
  for (const k of TEXED) {
    const h = B.bg(B.T[k]);
    assert.doesNotMatch(h, /<pattern|url\(#tx/, k + "：棋盤紋路又用 pattern，Android 16 的標題列會不見");
    const b = texBox(h);
    assert.ok(b.x0 >= 3 && b.x1 <= 557 && b.y0 >= 3 && b.y1 <= 612, k + "：紋路超出棋盤 " + JSON.stringify(b));
    assert.ok(b.x0 < 30 && b.x1 > 530 && b.y0 < 30 && b.y1 > 580, k + "：紋路沒鋪滿 " + JSON.stringify(b));
    assert.ok(Math.abs(b.sx - 1) < .1 && Math.abs(b.sy - 1) < .1, k + "：紋路被拉太多");
    assert.ok(b.els <= 3, k + "：元素太多 " + b.els);
  }
  return B;
}
test("①有紋路的七種棋盤都不用 pattern，紋路鋪滿、不超出邊、元素不多", () => { check(SRC) });
test("②沒有紋路的風格不受影響，朝代底圖不留用不到的 pattern", () => {
  const B = load(SRC);
  for (const k of ["gold", "night"]) { const h = B.bg(B.T[k]); assert.doesNotMatch(h, /<pattern/); assert.doesNotMatch(h, /translate\(4 4\)/) }
  const era = { k: "han", c: { accent: "#111", accent2: "#222", trim: "#333", bar: "#444" } };
  const h = B.bg(B.T.wood, era, era, "han"); assert.match(h, /data\/boards\/han_fit\.webp/); assert.doesNotMatch(h, /<pattern/);
});
/* 真的 bdLayerCss 用假的 document 跑，回傳加進去的樣式 */
function layer(S, ua) {
  const f = S.match(/\nfunction bdLayerCss\(\)\{.*\n/); assert.ok(f, "找不到 bdLayerCss");
  const out = []; const ctx = vm.createContext({ navigator: { userAgent: ua }, document: { getElementById: id => out.find(e => e.id === id) || null, createElement: () => ({}), head: { append: e => out.push(e) } } });
  vm.runInContext(f[0] + "bdLayerCss();bdLayerCss()", ctx); return out.map(e => e.textContent);
}
const AND = "Mozilla/5.0 (Linux; Android 16) Chrome/133", IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 27_2 like Mac OS X)";
test("④Android 的棋盤和開局門派圖示各自一層（只加一次），iPhone 不加", () => {
  assert.deepEqual([...layer(SRC, AND)], [".boardbox>svg,.osc-sym{backface-visibility:hidden}"]); assert.equal(layer(SRC, IOS).length, 0);
  assert.match(SRC, /\ntry\{bdLayerCss\(\)\}catch/);
  assert.equal(layer(swap(SRC, '!/Android/i.test(navigator.userAgent||"")||', ""), IOS).length, 1, "改壞：拿掉平台判斷，iPhone 會多一層");
});
test("③改壞驗證：改回 pattern、不接滿整塊、直橫加反，都要抓到", () => {
  check(SRC);
  assert.throws(() => check(swap(SRC, "if(TX[tex])s+=tile(TX[tex]);", 'if(TX[tex])s+=`<pattern id="tx"></pattern><rect fill="url(#tx1)"/>`;')), /又用 pattern/);
  assert.throws(() => check(swap(SRC, "for(let y=0;y<ny;y++)for", "for(let y=0;y<1;y++)for")), /沒鋪滿/);
  assert.throws(() => check(swap(SRC, "(X?x:y)", "(X?y:x)")), /超出棋盤|沒鋪滿/);
  console.log("改壞 3 種都有被抓到（對照組：原檔 ①② 通過）");
});
