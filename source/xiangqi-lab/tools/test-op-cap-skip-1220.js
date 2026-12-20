// 12/20 P3（#839 驗收量到）：第二段電影（OP_FILM2）頂端說明字 .fm-cap（分頁版 .bx-cap 同寫法，一起修） 在矮螢幕（320×640）英文會疊到右上「略過」鈕 8px：
//   .fm-cap 原本 top＝8vh（640 高＝51px），略過鈕 top 14px＋min-height 44px＝底在 58px。改成 top 至少 66px（max(8vh,66px)）。
// 驗法：不開瀏覽器，從 07bh-blackhole.js 的 CSS 讀出略過鈕的 top＋min-height 跟 .fm-cap 的最小 top，算矮螢幕（320×568～640）會不會重疊；
//   最後一項是改壞驗證：把 top 改回 8vh 要紅。
// 用法：node source/run-tests.js test-op-cap-skip-1220.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..");
const BH = fs.readFileSync(path.join(SRC, "xiangqi-db/m/07bh-blackhole.js"), "utf8").replace(/\r\n/g, "\n");
function check(src) {
  const k = src.match(/#bhxPg \.bx-k\{[^}]*?top:calc\((\d+)px \+ env\(safe-area-inset-top,0px\)\);min-width:\d+px;min-height:(\d+)px/);
  assert.ok(k, "找不到略過鈕 .bx-k 的 top／min-height");
  const skipBottom = +k[1] + +k[2];
  const caps = [["電影版 .fm-cap", /#bhxPg \.fm-cap\{position:absolute;z-index:3;top:calc\(([^;]*?) \+ env\(safe-area-inset-top,0px\)\);/],
    ["分頁版（減少動態）.bx-cap", /#bhxPg \.bx-cap\{position:absolute;top:calc\(([^;]*?) \+ env\(safe-area-inset-top,0px\)\);/]];
  for (const [nm, re] of caps) { const c = src.match(re);
  assert.ok(c, "找不到 " + nm + " 的 top");
  for (const h of [568, 640, 667]) {
    const top = c[1].replace(/(\d+(?:\.\d+)?)vh/g, (m, n) => String(n * h / 100)).replace(/max\(([^,]+),([^)]+)\)/, (m, a, b) => String(Math.max(+a, parseFloat(b))));
    const t = parseFloat(top);
    assert.ok(t >= skipBottom + 4, `${nm} 螢幕高 ${h}：說明字頂端 ${t}px 沒讓開略過鈕底 ${skipBottom}px（要至少多 4px）`);
  } }
}
test("第二段電影頂端說明字讓開右上「略過」：矮螢幕 568／640／667 高都在略過鈕底下", () => check(BH));
test("中文說明字原樣（不換行、字距 .2em）、英文覆寫照舊", () => {
  assert.match(BH, /\.fm-cap\{[^}]*white-space:nowrap;[^}]*letter-spacing:\.2em/);
});
test("改壞驗證：電影版、分頁版說明字 top 各自改回 8vh 都要紅", () => {
  for (const sel of ["#bhxPg .fm-cap{position:absolute;z-index:3;", "#bhxPg .bx-cap{position:absolute;"]) {
    const a = sel + "top:calc(max(8vh,66px) + env(safe-area-inset-top,0px))";
    assert.ok(BH.includes(a), "改壞點找不到：" + sel);
    const bad = BH.replace(a, sel + "top:calc(8vh + env(safe-area-inset-top,0px))");
    let red = false; try { check(bad) } catch (e) { red = true; console.log("改壞「" + sel.slice(7, 14) + " top 改回 8vh」→ 紅：" + e.message.split("\n")[0]) }
    assert.ok(red, sel + " 改回 8vh 後檢查沒紅");
  }
});
