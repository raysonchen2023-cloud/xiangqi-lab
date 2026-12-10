"use strict";
/* 12/11 盤查（開發者回報「傌的將軍點點對卻判錯」後全面查判對錯）：傳說「看盤問答」(judge) 每題的 after 是棋局真的接下去的著法，
   原本只有答對才擺；第三十四回前 3 題答錯一題，第 4 題「點出護著那顆卒的子」的盤面就不對，點對那匹馬也一直判「不是這顆」。
   改成不管答對答錯都擺 after（含中斷接續那一段）。 */
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const path = require("path");
const C = require("../site/core.js");
const src = fs.readFileSync(path.resolve(__dirname, "../../xiangqi-db/m/07-legend.js"), "utf8");
const L2 = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "site", "data", "park-legend2.json"), "utf8"));
const judges = [];
const walk = o => { if (Array.isArray(o)) return o.forEach(walk); if (!o || typeof o !== "object") return;
  if (Array.isArray(o.items) && o.items.some(it => it && it.tap)) judges.push(o); Object.values(o).forEach(walk) };
walk(L2);
const replay = (st, hits) => { let b = C.parseFen(st.start && st.start.fen || C.START);
  for (const u of (st.start && st.start.moves) || []) b = C.make(b, C.parseSq(u.slice(0, 2)), C.parseSq(u.slice(2, 4)));
  const mv = u => { b = C.make(b, C.parseSq(u.slice(0, 2)), C.parseSq(u.slice(2, 4))) };
  const out = [];
  st.items.forEach((it, i) => { if (it.start) b = C.parseFen(it.start.fen); for (const u of it.before || []) mv(u); out.push(b.slice());
    if (hits(i)) for (const u of it.after || []) mv(u) });
  return out };

test("judge 每題的 after 不管答對答錯都擺（done 與中斷接續兩處）", () => {
  const i = src.indexOf("function judge(st)"), j = src.indexOf("function audit(st)", i);
  const J = src.slice(i, j);
  assert.ok(!/if\(hit\)for\(const u of it\.after/.test(J), "done() 不能只在答對時擺 after");
  assert.ok(!/\(S\.h\|\|\[\]\)\[q\]\)for\(const u of it\.after/.test(J), "中斷接續不能只擺答對那幾題的 after");
  assert.equal((J.match(/for\(const u of it\.after\|\|\[\]\)mv\(u\)/g) || []).length, 2);
});
test("點子題：前面每一題都擺 after 時，答案格上都有子（第三十四回第 4 題那匹馬在）", () => {
  let n = 0;
  for (const st of judges) { const bs = replay(st, () => true);
    st.items.forEach((it, k) => { if (!it.tap) return; for (const a of it.answerSq || []) { n++; assert.ok(bs[k][C.parseSq(a)], `第 ${k + 1} 題答案格 ${a} 要有子`) } }) }
  assert.ok(n >= 2, "至少驗到兩個點子題答案格，實際 " + n);
});
test("對照：照舊做法（答錯不擺 after），第三十四回第 2 題答錯時答案格是空的", () => {
  const st = judges.find(s => s.items.length === 4 && s.items[3].tap);
  assert.ok(st, "找得到第三十四回那一步");
  const bs = replay(st, i => i !== 1);
  assert.equal(bs[3][C.parseSq(st.items[3].answerSq[0])], null);
});
