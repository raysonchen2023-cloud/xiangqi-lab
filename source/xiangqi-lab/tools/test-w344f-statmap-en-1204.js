/* W344（f）（12/04）英文介面「我的戰績」朱紅榜（m/07z2-statmap.js jz2BoardSVG）整張是 SVG，SVG 裡的字在 07i18n 跳過名單，
   軸名、段位標籤、段位名、「分・勝負和」、「再 N 分升」、建議先練、沒資料的兩句一直是中文。
   檢查：vm 跑真的 jz2BoardSVG（07z2 那一段原始碼），i18nText 用 07i18n 純函式區段的真函式：
   ① 英文時，除了朱印「段」以外沒有任何中文字，關鍵英文都在；有五邊形、沒五邊形、有段位、沒段位、已是最高段位五種都跑。
   ② 繁中時，輸出跟改之前的原句一樣（建議先練・、分・勝負和、再 N 分升、下完幾盤…）。
   ③ 英文段位名比較長時字級縮小，不超過原本字級。
   ④ 改壞驗證：把 jz2T 換成原樣不翻，①一定抓得到中文。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const SM = fs.readFileSync(path.join(M, "07z2-statmap.js"), "utf8");
const I18 = fs.readFileSync(path.join(M, "07i18n.js"), "utf8");
const a = SM.indexOf("/* W344（f）"), e = SM.indexOf("/* 棋桌：一副正確的棋盤");
const SEG = SM.slice(a, e);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function i18nReal() {
  const i = I18.indexOf("#I18N-PURE-BEGIN"), j = I18.indexOf("/* #I18N-PURE-END */");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(I18.slice(I18.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx, { filename: "07i18n.js" });
  return ctx.R.i18nText;
}
const i18nText = i18nReal();
function load(lang, seg = SEG) {
  const ctx = { esc, i18nLang: () => lang, i18nText }; vm.createContext(ctx);
  vm.runInContext(seg + ";this.f=jz2BoardSVG", ctx, { filename: "07z2-statmap.js" });
  return ctx.f;
}
const AX = ["開局", "中局", "殘局", "殺法", "穩定"].map((k, i) => ({ k, v: 40 + i * 10 }));
const R1 = { rank: "入門1", pts: 0, w: 0, l: 0, d: 0, lo: 0, hi: 50, next: "入門2", toNext: 50 };
const RTOP = { rank: "入門1", pts: 3000, w: 9, l: 1, d: 0, lo: 0, hi: 0, next: "", toNext: 0 };
const CASES = [["線上段位", R1, AX, { weak: AX[1] }], ["電腦段位・晉級賽", R1, null, null], ["", null, AX, null], ["", null, null, null], ["線上段位", RTOP, AX, { weak: AX[4] }]];
const texts = (svg) => [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]);
const cjk = (svg) => texts(svg).filter((t) => t !== "段" && /[㐀-鿿]/.test(t));

test("① 英文：除了朱印「段」沒有中文，關鍵英文都在", () => {
  const f = load("en");
  for (const [lab, R, A, pk] of CASES) {
    const s = f(R, lab, A, pk, false);
    assert.deepEqual(cjk(s), [], "還有中文：" + JSON.stringify([lab, !!R, !!A]));
  }
  const s = f(R1, "線上段位", AX, { weak: AX[1] }, false), T = texts(s);
  for (const w of ["Opening", "Middle", "Endgame", "Mating", "Steady", "Online rank", "Beginner 1", "0 pts · 0W 0L 0D", "Practice first: Middle"]) assert.ok(T.includes(w), "少了 " + w + "：" + JSON.stringify(T));
  assert.ok(T.some((t) => /^50 pts to Beginner 2$/.test(t)), JSON.stringify(T));
  assert.ok(texts(f(RTOP, "線上段位", AX, null, false)).includes("Top rank reached"));
  assert.ok(texts(f(null, "", null, null, false)).some((t) => /ranked or online game/.test(t)));
  assert.ok(texts(f(null, "", null, null, false)).some((t) => /draw it/.test(t)));
});

test("② 繁中：原句不變", () => {
  const f = load("zh-Hant"), T = texts(f(R1, "線上段位", AX, { weak: AX[1] }, false));
  for (const w of ["開局", "中局", "殘局", "殺法", "穩定", "線上段位", "入門1", "0 分・0 勝 0 負 0 和", "再 50 分升 入門2", "建議先練・中局", "段"]) assert.ok(T.includes(w), "少了 " + w);
  assert.ok(texts(f(RTOP, "線上段位", AX, null, false)).includes("已是最高段位"));
  const T0 = texts(f(null, "", null, null, false));
  assert.ok(T0.includes("下完幾盤，畫出五邊形") && T0.includes("下一盤晉級賽或線上對局，就會上榜"));
});

test("③ 英文段位名較長時字級縮小、不超過原本", () => {
  const fs0 = (svg) => [...svg.matchAll(/font-size="(\d+)" font-weight="900"/g)].map((m) => +m[1]);
  const en = fs0(load("en")(R1, "線上段位", AX, null, false)), zh = fs0(load("zh-Hant")(R1, "線上段位", AX, null, false));
  assert.equal(zh[0], 58);
  assert.ok(en[0] < 58 && en[0] >= 20, "英文字級 " + en[0]);
});

test("④ 改壞驗證：jz2T 不翻，①抓得到中文", () => {
  const bad = SEG.replace(/function jz2T\(s\)\{/, "function jz2T(s){return s;");
  assert.notEqual(bad, SEG);
  assert.ok(cjk(load("en", bad)(R1, "線上段位", AX, { weak: AX[1] }, false)).length >= 5);
});
