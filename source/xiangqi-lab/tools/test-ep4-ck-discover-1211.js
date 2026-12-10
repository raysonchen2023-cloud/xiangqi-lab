// 12/11 P3（「點對卻被判錯」盤查）：星夜茶話會「一步將軍」（07t-episodes.js ep4Pos 的 ck）答案是「走一步之後黑將被將軍」的紅子，
//   包含閃擊將軍（這顆子一動就讓出路線，由別的子將軍）。說明原本只寫「走一步就能將軍的紅子」，玩家直覺點那顆真正將軍的子會被判錯。
//   修法：只改說明文字（中英），寫明「走了之後就成將軍的那顆子都算，讓路給別的子將軍的也算」；判斷不改。
// 不開瀏覽器：從 07t-episodes.js 切出 ep4Pos 用 site/core.js 實跑一個閃擊將軍局面，確認答案就是讓路的那顆子；再查說明文字與英文字典。
// 用法：node --test xiangqi-lab/tools/test-ep4-ck-discover-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), M = path.join(ROOT, "xiangqi-db", "m");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const EP = rd(path.join(M, "07t-episodes.js")), I18N = rd(path.join(M, "07i18n.js"));
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const line = (s, head) => { const i = s.indexOf(head); assert.ok(i >= 0, "找不到：" + head); return s.slice(i, s.indexOf("\n", i)) };

function load() {
  const a = EP.indexOf("function ep4Pos("), b = EP.indexOf("\n  return null}", a);
  assert.ok(a > 0 && b > a, "切不到 ep4Pos");
  const ctx = { window: { XQCore: C }, Math }; vm.createContext(ctx);
  vm.runInContext(line(EP, "const EP4_GAME=") + "\n" + EP.slice(a, b) + "\n  return null}\n;this.R={EP4_GAME,ep4Pos}", ctx);
  return ctx.R;
}
function i18n() {
  const i = I18N.indexOf("#I18N-PURE-BEGIN"), j = I18N.indexOf("/* #I18N-PURE-END */");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(I18N.slice(I18N.indexOf("\n", i) + 1, j) + ";this.R={I18N_EN,i18nText}", ctx);
  return ctx.R;
}
/* 紅俥 e1 被自己的傌 e5 擋住；傌一跳開，俥就沿 e 路將軍（閃擊），傌本身多半沒將軍 */
const FEN = "4k4/9/9/9/4N4/9/9/9/4R4/3K5";

test("〔行為〕閃擊將軍局面：ep4Pos 的答案是讓路的傌（e5），不是真正將軍的俥（e1）", () => {
  const R = load(), P = R.ep4Pos({ items: [{ side: "r", fen: FEN }] }, "ck");
  assert.ok(P, "這題出得來");
  const e5 = C.parseSq("e5"), e1 = C.parseSq("e1");
  assert.deepEqual([...P.A], [e5], "答案只有讓路的傌");
  const b = C.parseFen(FEN), mv = C.legal(b, "r").filter(([f]) => f === e5);
  const disc = mv.filter(([f, t]) => { const nb = C.make(b, f, t); const nb2 = nb.slice(); nb2[e1] = ""; return C.inCheck(nb, "b") && !C.inCheck(nb2, "b") });
  assert.ok(disc.length >= 3, "傌跳開、由俥將軍的走法（" + disc.length + "）");
});

test("〔混合〕所以說明要寫明「讓路給別的子將軍的也算」：中文說明、英文字典都有", () => {
  const R = load(), ck = R.EP4_GAME.ck[1];
  assert.match(ck, /走了之後就成將軍的那顆子都算/); assert.match(ck, /讓路給別的子將軍的也算/);
  const E = i18n();
  assert.match(E.I18N_EN[ck] || "", /steps aside so another piece gives check/, "英文要跟著改");
  assert.equal(E.i18nText(ck), E.I18N_EN[ck]);
  assert.ok(!E.I18N_EN["點出走一步就能將軍的紅子（有好幾顆就點其中一顆）。"], "舊句的英文要一起換掉，不留孤兒");
});
