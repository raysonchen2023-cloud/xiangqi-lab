// 12/11 錯棋重練評分後那一行：上次敗著、這次失著，原本寫「還是失著」（上次不是失著，而且這次比較好）。
// 改成：只有跟上次同一級才寫「還是X」；比上次好但還不夠（敗著→失著）寫「是失著，比上次的敗著好一點，但還不夠」；其他寫「是X，沒有比上次的Y好」。英文 rdxLine 同樣多一個 better。
// 驗：①從 08b 切出 SAME／BETTER 那一行和中文那句實跑，每一種上次／這次的組合 ②英文 rdxLine 的 better ③改壞驗證
// 用法：node source/run-tests.js test-redo-still-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const CG = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "08b-cpugame.js"), "utf8").replace(/\r\n/g, "\n");
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞的目標要剛好出現一次：" + a.slice(0, 50)); return s.replace(a, () => b) };
const QO = ["妙著", "正著", "穩著", "緩著", "失著", "敗著"], qi = (x) => { const i = QO.indexOf(x); return i < 0 ? 9 : i };

/* 切出「const SAME=…;」和中文那句「s2.textContent=(ok?…)」的前半段，照 08b 的接法實跑 */
function zh(cg, q, q0) {
  const a = cg.indexOf("const SAME="), b = cg.indexOf(";", a); assert.ok(a >= 0 && b > a, "找不到 SAME");
  const k = "s2.textContent=(ok?", c = cg.indexOf(k), d = cg.indexOf(")+`（第 ${fail} 次）`", c); assert.ok(c > 0 && d > c, "找不到中文那句");
  const m = { cn: "炮二平五", q }, P0 = { q: q0 }, ok = ["穩著", "緩著"].includes(q) && qi(q) < qi(q0);
  return vm.runInNewContext(cg.slice(a, b + 1) + "\n(" + cg.slice(c + "s2.textContent=".length, d + 1) + ")", { m, P0, qi, ok });
}
function en(cg, o) {
  const a = cg.indexOf("function rdxLine(o){"), b = cg.indexOf("\nfunction rdxSay(", a); assert.ok(a >= 0 && b > a);
  const ctx = vm.createContext({ rdxMv: (x) => x, rdxQ: (x) => ({ 失著: "a Mistake", 敗著: "a Blunder", 緩著: "an Inaccuracy" })[x] || x, rdxMk: () => "blue frame" });
  vm.runInContext(cg.slice(a, b), ctx); return ctx.rdxLine({ cn: "C2.5", fail: 1, lv: 0, ...o });
}
function chk(cg) {
  assert.equal(zh(cg, "失著", "敗著"), "❌ 「炮二平五」是失著，比上次的敗著好一點，但還不夠，按 ↶ 悔棋再想一次", "敗著→失著：不能說還是");
  assert.equal(zh(cg, "失著", "失著"), "❌ 「炮二平五」還是失著，按 ↶ 悔棋再想一次", "同一級才說還是");
  assert.equal(zh(cg, "敗著", "敗著"), "❌ 「炮二平五」還是敗著，按 ↶ 悔棋再想一次");
  assert.equal(zh(cg, "敗著", "失著"), "❌ 「炮二平五」是敗著，沒有比上次的失著好，按 ↶ 悔棋再想一次", "變差：沒有比上次好");
  assert.equal(zh(cg, "緩著", "緩著"), "❌ 「炮二平五」還是緩著，按 ↶ 悔棋再想一次");
  assert.equal(zh(cg, "緩著", "失著").slice(0, 2), "👍", "穩著／緩著比上次好照舊算練會");
  assert.equal(zh(cg, "失著", "舊名稱"), "❌ 「炮二平五」還是失著，按 ↶ 悔棋再想一次", "上次評語認不得：照原本的說法，不說好一點");
  assert.ok(!/好一點/.test(zh(cg, "敗著", "舊名稱")), "上次評語認不得不說好一點");
  for (const q of QO.slice(2)) for (const q0 of QO.slice(2)) { const t = zh(cg, q, q0); if (/還是/.test(t)) assert.equal(q, q0, "只有同一級才說還是：" + q0 + "→" + q) }
  assert.equal(en(cg, { q: "失著", q0: "敗著", better: true }), "❌ \"C2.5\" is a Mistake, a bit better than last time's a Blunder but not enough yet. Tap ↶ Undo and think again (attempt 1)");
  assert.match(en(cg, { q: "失著", q0: "失著", same: true }), /is still a Mistake/);
  assert.match(en(cg, { q: "敗著", q0: "失著" }), /no better than last time's a Mistake/);
  assert.ok(cg.includes("if(rdxEn()){s2.textContent=rdxLine({ok,same:SAME,better:BETTER,"), "英文接上 SAME、BETTER");
}

test("〔行為〕錯棋重練評分那一行：同一級才說還是、變好說好一點但還不夠、變差說沒有比上次好（中英文）", () => chk(CG));
test("〔行為〕改壞驗證：每一種都要抓到", () => {
  const bad = [
    ["換回舊條件（都在失著以下也說還是）", (s) => swap(s, "const SAME=m.q===P0.q||qi(m.q)>=9||(qi(P0.q)>=9&&qi(m.q)>=4),", "const SAME=m.q===P0.q||(qi(P0.q)>=4&&qi(m.q)>=4)||qi(m.q)>=9,")],
    ["中文不分變好", (s) => swap(s, 'BETTER?`是${m.q}，比上次的${P0.q}好一點，但還不夠`:', "")],
    ["上次認不得也說好一點", (s) => swap(s, "||(qi(P0.q)>=9&&qi(m.q)>=4),BETTER", ",BETTER")],
    ["英文沒接 better", (s) => swap(s, "same:SAME,better:BETTER,", "same:SAME,")],
  ];
  for (const [n, f] of bad) {
    const s = f(CG); assert.notEqual(s, CG);
    assert.throws(() => chk(s), undefined, "改壞「" + n + "」測試要變紅"); console.log("  改壞「" + n + "」→ 紅（抓到）");
  }
  chk(CG); console.log("  對照組（原版）→ 綠");
});
