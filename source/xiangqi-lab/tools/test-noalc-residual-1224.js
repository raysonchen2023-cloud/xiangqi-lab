#!/usr/bin/env node
// 象棋千秋：12/24 商店分級候選包驗收的殘留項
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
//   ① 珍品冊「〇〇的尋根」集滿 7 件露出 ${esc(chdNk(c))}：樣板字寫在雙引號裡；全部模組一起掃同寫法
//   ② 挑戰電腦漢組換過圖（漆樽、長勺 → 銅茶壺），直式、橫式只有這組重抓
//   ③ 英文截字、折行：場景標籤小字、驛站標題、大廳提示、珍品等級小牌
// 每一項都有改壞驗證（swap 找不到要改的字就失敗）。不開瀏覽器、不連網；六種寬度的實量表在 PR 描述。
// 用法 node source/run-tests.js test-noalc-residual-1224.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "../.."), MD = path.join(ROOT, "xiangqi-db/m"), rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n"), M = f => rd("xiangqi-db/m/" + f);
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞要剛好改到一處：" + a.slice(0, 40)); return s.replace(a, () => b) };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "切不到：" + a); return s.slice(i, j) };
const line = (s, a) => cut(s, a, "\n");

/* ① 把樣板字以外的雙引號、單引號字串抽出來（註解、正則略過） */
function quoted(s) {
  const out = [], st = []; let i = 0, prev = "", tail = ""; const n = s.length;
  const eat = j => { tail = s.slice(Math.max(0, j - 12), j); prev = s[j - 1]; i = j };
  while (i < n) {
    const c = s[i], d = s[i + 1];
    if (c === "/" && d === "*") { const j = s.indexOf("*/", i + 2); i = j < 0 ? n : j + 2; continue }
    if (c === "/" && d === "/") { const j = s.indexOf("\n", i); i = j < 0 ? n : j; continue }
    if (c === '"' || c === "'") { let j = i + 1; while (j < n && s[j] !== c) { if (s[j] === "\\") j++; j++ } out.push(s.slice(i + 1, j)); eat(j + 1); prev = "x"; continue }
    if (c === "`" || (c === "}" && st.length && st[st.length - 1] === 0)) {
      if (c === "}") st.pop(); let j = i + 1, open = false;
      while (j < n) { if (s[j] === "\\") { j += 2; continue } if (s[j] === "`") { j++; break } if (s[j] === "$" && s[j + 1] === "{") { j += 2; st.push(0); open = true; break } j++ }
      eat(j); prev = open ? "(" : "x"; continue
    }
    if (st.length) { if (c === "{") st[st.length - 1]++; else if (c === "}") st[st.length - 1]-- }
    if (c === "/" && (prev === "" || /[(,=:[!&|?{};+\-*%~^<>]/.test(prev) || /(^|[^\w$.])(return|typeof|case|in|of|do|else)$/.test(tail.trimEnd()))) {
      let j = i + 1, cl = false; while (j < n && s[j] !== "\n") { if (s[j] === "\\") { j += 2; continue } if (s[j] === "[") cl = true; else if (s[j] === "]") cl = false; else if (s[j] === "/" && !cl) break; j++ }
      eat(j + 1); prev = "x"; continue
    }
    tail = (tail + c).slice(-12); if (!/\s/.test(c)) prev = c; i++
  }
  return out
}
const leaks = s => quoted(s).filter(x => /\$\{[a-zA-Z(]/.test(x));
const BAD_ROOT = ['"七件都找到了，點開看"+esc(chdNk(c))+"的插畫。"', '"七件都找到了，點開看${esc(chdNk(c))}的插畫。"'];
test("〔混合〕全部模組：引號字串裡沒有包到樣板字（會把程式碼原樣秀給玩家）", () => {
  const bad = [], fsn = fs.readdirSync(MD).filter(f => f.endsWith(".js")); assert.ok(fsn.length > 150); let n = 0;
  for (const f of fsn) { const s = M(f); n += quoted(s).length; for (const x of leaks(s)) bad.push(f + "：" + x.slice(0, 60)) }
  assert.ok(n > 20000, "抽到的字串太少，掃描壞了：" + n); assert.deepEqual(bad, []);
  assert.deepEqual(leaks(swap(M("07q-chardiff.js"), ...BAD_ROOT)).length, 1, "改壞對照：放回原本的寫法要抓到");
  assert.deepEqual(leaks('const a=`x${b?"y":`${c}`}z`;/* "${a}" */ const r=/["${a}]/;'), [], "正常的樣板字、註解、正則不能誤抓")
});
const root = src => { const s = cut(src, "function chdRootHTML(", "\nfunction chdRootSheet(");
  const L = Array.from({ length: 7 }, (_, i) => ["qin", "q" + i, ""]);
  return new Function("CHD9_ON", "chdMe", "CHD_ROOT", "chdCss", "WX_CHARS", "chdSt", "chdSet", "esc", "relicImg", "chdNk", s + ";return chdRootHTML")(true, () => "a", { a: L }, () => {}, { a: { n: "阿七" } }, () => ({ root: { a: 1 } }), () => {}, x => x, () => "圖", () => "小七") };
test("〔行為〕珍品冊「〇〇的尋根」：集滿 7 件寫角色暱稱，不露出程式碼；沒集滿照舊", () => {
  const S = M("07q-chardiff.js"), R = { qin: Array.from({ length: 7 }, (_, i) => ({ id: "q" + i })) }, all = { qin: R.qin.map(x => x.id) };
  const full = root(S)(R, all); assert.match(full, /七件都找到了，點開看小七的插畫。/); assert.match(full, /7／7・插畫已解鎖/); assert.ok(!full.includes("${"));
  assert.match(root(S)(R, { qin: ["q0"] }), /1／7<.*跟小七的家鄉、身世有關的 7 件珍品/s);
  assert.ok(root(swap(S, ...BAD_ROOT))(R, all).includes("${esc(chdNk(c))}"), "改壞對照：舊寫法真的會露出來")
});

test("〔行為〕挑戰電腦：漢組的圖換了網址版本（直式、橫式），明清、宋元組不重抓", () => {
  const S = M("07z5-cpuroom.js"), W = M("07sw-scenewide.js"), src = new Function(line(W, "const scwSrc=").replace(/^/, 'const SCW_IMGV="1125";') + "\nreturn scwSrc")();
  const url = (s, g) => { const e = /const src=xqClImg\((`data\/cpuroom\/[^`]*`)\)/.exec(s); assert.ok(e); const SCW = { "cpuroom/cpuroom_day_han": { f: "cpuroom/cpuroom_day_han_l1610" }, "cpuroom/cpuroom_day_song": { f: "cpuroom/cpuroom_day_song_l1610" } };
    const k = "cpuroom/cpuroom_day" + (g ? "_" + g : ""), u = new Function("SCW", "g", cut(s, "const CR_IMGV=", "const CR_GRP_HAN=") + "\nreturn " + e[1])(SCW, g); return [u, SCW[k] ? src(SCW[k]) : ""] };
  assert.deepEqual(url(S, "han"), ["data/cpuroom/cpuroom_day_han.webp?v=1224", "data/cpuroom/cpuroom_day_han_l1610.webp?v=1224"]);
  assert.deepEqual(url(S, "song"), ["data/cpuroom/cpuroom_day_song.webp?v=1110", "data/cpuroom/cpuroom_day_song_l1610.webp?v=1125"]); assert.equal(url(S, "")[0], "data/cpuroom/cpuroom_day.webp?v=1110");
  assert.match(url(swap(S, 'g==="han"?CR_HANV:CR_IMGV', "CR_IMGV"), "han")[0], /v=1110$/, "改壞對照")
});

/* ③ 樣式：逐條找選擇器的宣告（後面的蓋前面的） */
const decl = (css, sel, p) => { let v = null; for (const m of css.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/([^{}]+)\{([^{}]*)\}/g)) if (m[1].split(",").some(x => x.trim() === sel)) for (const d of m[2].split(";")) { const i = d.indexOf(":"); if (i > 0 && d.slice(0, i).trim() === p) v = d.slice(i + 1).trim() } return v };
const I = M("07i18n.js"), ICSS = new Function(cut(I, "const I18N_CSS=", "\nfunction i18nCss(") + "\nreturn I18N_CSS")(), CSS = rd("xiangqi-db/m.css");
test("〔混合〕場景標籤的小字會換行、不用刪節號；標籤框至少包得住主字；英文等級小牌、大廳鈕一行放得下", () => {
  const ok = c => decl(c, ".shp-spot small", "white-space") === "normal" && decl(c, ".shp-spot small", "text-overflow") === null && decl(c, ".shp-spot", "min-width") === "min-content";
  assert.ok(ok(CSS)); assert.ok(!ok(swap(CSS, ".shp-spot small{display:block;max-width:100%;white-space:normal;", ".shp-spot small{display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;")), "改壞對照：換回刪節號要紅");
  assert.equal(decl(ICSS, "html[lang=en] .rd-seal", "width"), "auto"); assert.match(decl(ICSS, "html[lang=en] .rd-seal", "font"), /\b12px\//); assert.equal(decl(ICSS, "html[lang=en] .cpl-door", "white-space"), "nowrap")
});
test("〔混合〕大廳沒人時的提示蓋在空桌上面（桌子 z-index＝圖上的 y，最大 100）", () => {
  const X = M("07x2-lobbymap.js"), z = s => +/\.lm-quiet\{[^}]*z-index:(\d+)/.exec(s)[1]; assert.ok(X.includes("z-index:${Math.round(y)}")); assert.ok(z(X) > 100); assert.ok(!(z(swap(X, "z-index:101", "z-index:3")) > 100))
});
/* 假的頂欄標題：一行放得下 w px，字寬照字級算 */
const fit = (src, len, w) => { let z = null; const T = { style: { removeProperty(k) { if (k === "font-size") z = null }, setProperty(k, v) { if (k === "font-size") z = parseFloat(v) } }, querySelector: () => null }, now = () => z || 17;
  const doc = { getElementById: id => id === "title" ? T : { classList: { contains: c => c === "clk-on" } }, createRange: () => ({ selectNodeContents() {}, getClientRects: () => Array.from({ length: Math.ceil(len * now() * .5 / w) }, (_, i) => ({ width: 50, top: i * 20, bottom: i * 20 + 18 })) }) };
  new Function("document", "innerWidth", "getComputedStyle", "i18nLang", cut(src, "function i18nTitleFit(", "function i18nTitleWatch(") + ";i18nTitleFit()")(doc, 390, () => ({ fontSize: now() + "px", whiteSpace: "normal" }), () => "en"); return now() };
test("〔行為〕英文頁名剛好折兩行：縮到一行（最小 12px）；縮了還是兩行就回原字級", () => {
  assert.equal(fit(I, 20, 200), 17, "本來就一行"); assert.equal(fit(I, 26, 200), 15); assert.equal(fit(I, 40, 200), 17);
  assert.equal(fit(swap(I, "&&lines()===2){const f0", "&&false){const f0"), 26, 200), 17, "改壞對照")
});
/* 有星晷的頁 360 寬以下標題固定一行（nowrap），放不下會被刪節號截掉 */
const fit1 = (src, len, w, lang = "en") => { let z = 0; const T = { style: { removeProperty() { z = 0 }, setProperty(k, v) { z = parseFloat(v) } }, querySelector: () => null, clientWidth: w, get scrollWidth() { return Math.max(w, len * (z || 17) * .5) } };
  new Function("document", "innerWidth", "getComputedStyle", "i18nLang", cut(src, "function i18nTitleFit(", "function i18nTitleWatch(") + ";i18nTitleFit()")({ getElementById: id => id === "title" ? T : { classList: { contains: () => false } } }, 320, () => ({ fontSize: (z || 17) + "px", whiteSpace: "nowrap" }), () => lang); return z || 17 };
test("〔行為〕英文頁名在固定一行的窄螢幕：縮到放得下，最小 12px，不留刪節號", () => {
  assert.equal(fit1(I, 20, 200), 17); assert.equal(fit1(I, 30, 200), 13); assert.equal(fit1(I, 90, 200), 12); assert.equal(fit1(I, 30, 200, "zh"), 13, "中文也縮");
  assert.equal(fit1(swap(I, "z>=12&&T.scrollWidth>T.clientWidth+1", "false"), 30, 200), 17, "改壞對照")
});
test("〔行為〕標題自己被擠窄也要重縮：左右的鈕晚一步長出來，整條頂欄的寬度沒變", () => {
  const seen = src => { const L = [], T = { parentNode: { p: 1 } }; class RO { constructor(f) { this.f = f } observe(e) { L.push(e) } } class MO { observe() {} }
    new Function("document", "MutationObserver", "ResizeObserver", "requestAnimationFrame", "addEventListener", cut(src, "function i18nTitleWatch(", "/* 外掛字典") + ";i18nTitleWatch()")({ getElementById: () => T, fonts: { ready: { then() {} } } }, MO, RO, () => 1, () => {}); return [L.includes(T), L.includes(T.parentNode)] };
  assert.deepEqual(seen(I), [true, true]); assert.deepEqual(seen(swap(I, "O.observe(T)}", "}")), [false, true], "改壞對照：只看整條頂欄")
});
test("〔行為〕渡口浮動特效每一格重寫標籤位置時，保留防重疊推開的量", () => {
  const S = M("07n-portfx.js"), b = { style: {}, dataset: { spfY: "24" } }, run = s => { new Function("SP", "px", "py", "t", cut(s, "for(const[b,[d,g,ph]]of SP)", "`;") + "`")([[b, [0, 0, 0]]], 5, 5, 1); return b.style.translate };
  assert.equal(run(S), "0.00px 24.00px"); assert.equal(run(swap(S, "+(+b.dataset.spfY||0)", "")), "0.00px 0.00px", "改壞對照"); b.dataset = {}; assert.equal(run(S), "0.00px 0.00px")
});
/* 假的場景頁：標籤只有框，translate 照 dataset.spfY 反映在框上 */
const lay = (src, L) => { const bs = L.map(([y, h, exT]) => { const e = { style: {}, dataset: exT == null ? {} : { exT }, getClientRects: () => [1], getBoundingClientRect: () => { const d = +e.dataset.spfY || 0; return { left: 10, right: 110, width: 100, height: h, top: y + d, bottom: y + d + h } } }; return e });
  const P = { offsetHeight: 700, getBoundingClientRect: () => ({ top: 0, bottom: 700, left: 0, right: 320, width: 320, height: 700 }), querySelectorAll: () => bs };
  new Function("P", cut(src, "function spfFit(", "\n/* hspx") + ";spfFit(P)")(P); return bs.map(e => { const r = e.getBoundingClientRect(); return [Math.round(r.top), Math.round(r.bottom)] }) };
test("〔行為〕書架：出口被推到畫面下緣後固定不動，疊到的標籤整段往上讓；量出口時扣掉推開的量", () => {
  const S = M("07sp-spotfit.js"), [a, x] = lay(S, [[501, 49], [500, 32, "90%"]]); assert.deepEqual(x, [500, 532], "出口不動"); assert.ok(a[1] <= x[0] - 3, "標籤在出口上面：" + a);
  const [, y] = lay(swap(S, "pin:b.dataset.exT!=null", "pin:false"), [[501, 49], [500, 32, "90%"]]); assert.notDeepEqual(y, [500, 532], "改壞對照：出口會被推走");
  const X = M("07w9-exits.js"), ex = src => { let called = 0; const s = { style: { top: "90%" }, dataset: { spfY: "18" }, getBoundingClientRect: () => ({ top: 536, bottom: 568, height: 32 }) }, V = { getBoundingClientRect: () => ({ top: 60, bottom: 556 }) };
    new Function("s", "V", "P", "exSafeB", "innerHeight", "spfSoon", cut(src, "function exInY(", "\n/* 11/17 Windows") + ";exInY(s,V,P)")(s, V, V, () => 0, 568, () => called++); return [s.style.top, called] };
  assert.deepEqual(ex(X), ["90%", 0], "扣掉推開的 18，下緣 550 本來就在範圍裡（556－6），不用動");
  assert.deepEqual(ex(swap(X, "dy=+s.dataset.spfY||0", "dy=0")), ["calc(90% - 18px)", 1], "改壞對照：不扣就又被拉回去；上緣有變會請 07sp 重排")
});
