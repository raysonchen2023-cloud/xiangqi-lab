// 12/24：挑戰電腦頂欄「晉級賽／練功房」分頁鈕
//   ① 舊引擎（Chrome／WebView 110 以前）不認得 color-mix()：選中的分頁字色不可以退回跟底色同一色（Android 12 模擬器 WebView 91 實拍整塊沒字）
//   ② 375 寬中文返回鈕字長時，兩顆鈕的字不折行：返回鈕縮成「‹」
// 用法：node --test xiangqi-lab/tools/test-oldwv-seg-1224.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db"), rd = f => fs.readFileSync(path.join(DB, f), "utf8").replace(/\r\n/g, "\n");
const CSS = rd("m.css"), W8 = rd("m/07w8-shichen.js");
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "找得到 " + a); return s.slice(i, j) };

/* 小型變數解析：把 m.css 拆成 [選擇器, 宣告]，照 CSS 規則算自訂屬性。old＝這個引擎不認得 color-mix：
   只有 old 才進 @supports not (color:color-mix(…)) 那段；變數展開後含 color-mix 算無效，color 退回父層的字色（CSS 的 invalid at computed-value time） */
function rulesOf(css, old) {
  const out = [], s = css.replace(/\/\*[\s\S]*?\*\//g, "");
  let i = 0; const walk = end => { while (i < end) {
    const o = s.indexOf("{", i); if (o < 0 || o >= end) { i = end; return }
    const sel = s.slice(i, o).trim(); let d = 1, k = o + 1; while (d && k < end) { if (s[k] === "{") d++; else if (s[k] === "}") d--; k++ }
    if (sel.startsWith("@")) { if (old && /^@supports not \(color:color-mix\(/.test(sel)) { i = o + 1; walk(k - 1) } } else out.push([sel, s.slice(o + 1, k - 1)]);
    i = k } };
  walk(s.length); return out;
}
function decl(body, p) { let v = null, d = 0, c = ""; for (const ch of body + ";") { if (ch === "(") d++; if (ch === ")") d--;
  if (ch === ";" && !d) { const m = /^\s*([\w-]+)\s*:([\s\S]*)$/.exec(c); if (m && m[1] === p) v = m[2].trim(); c = "" } else c += ch } return v }
const has = (sel, x) => sel.split(",").some(y => y.trim() === x);
function segColors(css, old, era) {
  const R = rulesOf(css, old), pick = (sel, p) => R.reduce((v, [s, b]) => has(s, sel) ? decl(b, p) ?? v : v, null);
  /* 頂欄裡用到的變數：.topbar 有寫的照 .topbar，其餘往上找；朝代的選擇器比 :root 強 */
  const root = p => (era ? pick(`html[data-era=${era}]`, p) : null) ?? pick(":root", p);
  const get = p => { let v = pick(".topbar", p) ?? root(p); for (let n = 0; n < 9 && v; n++) { if (old && v.includes("color-mix(")) return null; const m = /^var\((--[\w-]+)\)$/.exec(v); if (!m) return v; const w = root(m[1]); if (w == null) return m[1]; v = w } return v ?? p };
  const on = pick(".cpu-seg button.on", "color"), bg = pick(".cpu-seg button.on", "background"), name = v => /^var\((--[\w-]+)\)$/.exec(v)[1];
  return { bg: get(name(bg)), color: get(name(on)) ?? get("--barink") };   /* 字色無效＝繼承頂欄的字色（--barink） */
}
test("舊引擎不認得 color-mix：選中的分頁字色跟底色不同（經典、漢、魏晉、秦）；新引擎照舊用原本的紙色", () => {
  for (const era of ["", "han", "weijin", "qin"]) {
    const o = segColors(CSS, true, era); assert.ok(o.bg && o.color); assert.notEqual(o.color, o.bg, `${era || "經典"}：舊引擎字色＝底色，整塊看不到字`);
    const n = segColors(CSS, false, era); assert.notEqual(n.color, n.bg, `${era || "經典"}：新引擎`);
  }
  assert.match(segColors(CSS, false, "weijin").color, /color-mix/, "新引擎不套備用樣式");
  const bad = CSS.replace(/(@supports not \(color:color-mix\([^{]*\{\s*:root\{)--paper-bar:var\(--card\);/, "$1"); assert.notEqual(bad, CSS, "改壞有套上");
  const b = segColors(bad, true, "weijin"); assert.equal(b.color, b.bg, "改壞：拿掉備用的 --paper-bar，字色就等於底色");
});
test("〔原始碼〕m.css 在 :root 用 color-mix 定義的變數，@supports not 那段都有備用值", () => {
  const miss = css => { const all = [];
    for (const [s, b] of rulesOf(css, false)) if (has(s, ":root")) for (const m of b.matchAll(/(--[\w-]+):color-mix\(/g)) all.push(m[1]);
    assert.ok(all.length >= 4, "找得到用 color-mix 的變數"); const back = between(css, "@supports not (color:color-mix(", "\n}"); return all.filter(x => !back.includes(x + ":")) };
  assert.deepEqual(miss(CSS), []);
  const bad = CSS.replace(/(@supports not[^{]*\{\s*:root\{[^}]*)--ghost-edge:var\(--line\);/, "$1"); assert.notEqual(bad, CSS, "改壞有套上"); assert.deepEqual(miss(bad), ["--ghost-edge"], "改壞：少一個就抓得到");
});

/* 假頂欄：返回鈕、右邊圖示、兩顆分頁鈕照無頭 Chrome 實量的寬度排（375 寬中文每顆 48、390 寬 56）；字放不下就折行 */
function sim(o) {
  const cls = new Set(), fs0 = () => cls.has("segf1") ? 12 : 14, back = () => cls.has("segb") ? 44 : 107, bw = () => (o.W - back() - 172) / 2;
  const text = s => ({ nodeType: 3, textContent: s, rects: () => Array.from({ length: Math.ceil(s.length * fs0() / (bw() - 8)) }, (_, i) => ({ width: 20, top: 10 + i * 17 })) });
  const bs = ["晉級賽", "練功房"].map(s => ({ childNodes: [{ nodeType: 1, textContent: "🥇 " }, text(s)], clientWidth: 50, scrollWidth: 50, clientHeight: 44, scrollHeight: 44 }));
  const sg = { className: "cpu-seg", querySelectorAll: () => bs }, t = { textContent: o.none ? "設定" : "晉級賽練功房", querySelector: () => o.none ? null : sg, scrollWidth: 0, clientWidth: 100, scrollHeight: 0, clientHeight: 40 };
  const tb = { classList: { add: (...a) => a.forEach(x => cls.add(x)), remove: (...a) => a.forEach(x => cls.delete(x)), contains: x => cls.has(x) } };
  (o.pre || []).forEach(x => cls.add(x));
  const doc = { createRange: () => { let n; return { selectNodeContents(x) { n = x }, getClientRects: () => n.rects() } }, getElementById: id => ({ topbar: tb, title: t, offtCss: {} }[id] || null), createElement: () => ({}), head: { append() {} } };
  const ctx = { innerWidth: o.W, getComputedStyle: () => ({ lineHeight: "20px" }), document: doc };
  vm.createContext(ctx); vm.runInContext(between(o.src || W8, "function offtCss(){", "\ntry{offtCss()}catch(e){}") + ";this.f=offtFit", ctx); ctx.f();
  return { cls: [...cls].sort().join(" "), lines: Math.max(...bs.map(b => b.childNodes[1].rects().length)) };
}
test("375 寬中文「‹回我的角色」：兩顆分頁鈕折行就把返回鈕縮成「‹」，縮完一行；放得下不動；沒有分頁鈕的頁拿掉", () => {
  const a = sim({ W: 375 }); assert.equal(a.cls, "hasseg segb"); assert.equal(a.lines, 1, "縮返回鈕後一行，字級不用縮");
  const b = sim({ W: 390 }); assert.equal(b.cls, "hasseg", "390 放得下，返回鈕的字照留"); assert.equal(b.lines, 1);
  assert.equal(sim({ W: 375, none: true, pre: ["segb", "hasseg"] }).cls, "", "沒有分頁鈕的頁拿掉 segb、hasseg");
  const src = W8.replace('if(fold(bs))tb.classList.add("segb");', ""); assert.notEqual(src, W8, "改壞有套上");
  const c = sim({ W: 375, src }); assert.equal(c.cls, "hasseg segf1", "改壞：返回鈕沒縮，只好把分頁的字縮小");
});
test("〔原始碼〕segb 只縮返回鈕的字、不拿掉（旁白照念）；舊引擎英文返回鈕看 hasseg，不靠 :has()", () => {
  const css = vm.runInNewContext(between(W8, "const OFFT_CSS=", "\n").replace("const OFFT_CSS=", "").replace(/;\s*$/, ""));
  assert.ok(css.includes("#topbar.segb #back{font-size:0!important;padding:0 6px!important;min-width:44px;max-width:none!important;text-align:center}#topbar.segb #back b{font-size:28px!important}"));
  const old = between(css, "@supports not selector(:has(*)){", "}}}"); assert.ok(old.includes("html[lang=en] #topbar.hasseg #back{font-size:0;")); assert.ok(!/:has\((?!\*)/.test(old));
});
