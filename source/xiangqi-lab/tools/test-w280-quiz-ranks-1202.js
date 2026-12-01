// W280（12/2）：13 吋 iPad 直向的棋力測驗頁，題名榜的級名跟著圖的上緣被裁掉、頁面又不能捲。
// 級名另放一層 ex2-rk，榜上緣被裁多少就往下移多少。跑真的 ex2BoardSVG，並照 CSS 的 max() 實算。用法 node --test xiangqi-lab/tools/test-w280-quiz-ranks-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const S = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07y9-exammap.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (a, b) => { const i = S.indexOf(a), j = S.indexOf(b, i); assert.ok(i >= 0 && j > i, "找不到 " + a); return S.slice(i, j) };
const RK = cut("const EX2_RK=", "\n").replace("const ", "var "), FN = cut("function ex2BoardSVG", "\n/* 題源");
const BOARD = JSON.parse(cut("const EX2_BOARD=", ";").replace("const EX2_BOARD=", ""));
function svgs(qt) {
  const c = vm.createContext({ store: { get: (k, d) => k === "quizTheta" ? qt || null : d }, esc: (x) => x, isFinite });
  vm.runInContext(RK + "\n" + FN, c);
  return [...c.ex2BoardSVG().matchAll(/<svg([^>]*)>([\s\S]*?)<\/svg>/g)].map((m) => ({ attr: m[1], body: m[2] }));
}
/* 榜面左上角在圖上的位置、榜高（px），圖寬 W 時；裁掉上面 xflT px。回傳級名層頂端離「看得到的圖上緣」幾 px（負＝被裁掉） */
function rankTop(src, W, xflT) {
  const m = src.match(/\.ex2-board \.ex2-rk\{position:absolute;left:0;top:max\(0px,calc\(var\(--xflT,0px\) - ([\d.]+)%\)\)\}/);
  const k = W / 768, bt = BOARD[1] * k, bh = (BOARD[3] - BOARD[1]) * k;
  const shift = m ? Math.max(0, xflT - bh * m[1] / 100) : 0;
  return bt + shift - xflT;
}

test("級名十五個都在自己那一層，格線和朱印留在原本那層", () => {
  const [g, r, x] = svgs({ th: 0, se: 1, at: 1 });
  assert.equal(x, undefined);
  assert.match(r.attr, /class="ex2-rk"/); assert.match(r.attr, /viewBox="0 0 558 385"/); assert.match(g.attr, /viewBox="0 0 558 385"/);
  assert.equal([...r.body.matchAll(/<text/g)].length, 15);
  for (const n of ["新手", "入門1", "業9", "專2"]) assert.ok(r.body.includes(">" + n + "<"), n);
  assert.equal([...g.body.matchAll(/<line/g)].length, 14);
  assert.ok(g.body.includes(">吾<"), "朱印在格線那層"); assert.ok(!r.body.includes("吾"));
});

test("圖上面被裁掉時，級名層的頂端還在看得到的地方；沒裁就跟榜面上緣對齊", () => {
  for (const [W, t] of [[1032, 282], [1032, 305], [820, 230], [1032, 500]]) assert.ok(rankTop(S, W, t) >= -2, W + " 裁 " + t + "：" + rankTop(S, W, t));
  const k = 1032 / 768; assert.equal(rankTop(S, 1032, 0), BOARD[1] * k);
  assert.equal(rankTop(S, 1032, 100), BOARD[1] * k - 100, "裁得不到榜面就不移");
});

test("改壞驗證：拿掉那條 CSS、百分比寫錯，13 吋直向都會被抓到", () => {
  const no = S.replace(/\n\.ex2-board \.ex2-rk\{[^\n]*/, ""); assert.notEqual(no, S);
  assert.ok(rankTop(no, 1032, 282) < -50);
  const bad = S.replace("- 34.8%)", "- 64.8%)"); assert.notEqual(bad, S);
  assert.ok(rankTop(bad, 1032, 282) < -50);
});
