// 12/11 P3（「點對卻被判錯」盤查）：合作殘譜（07q2-coop.js）「目標」視窗一律寫「要互相讓路，不是互相吃」，
//   但「借個炮架」（goal.none：兵卒要下場）、「放下兵器」（goal.draw：車馬炮兵都要下場）非吃子不可。
//   修法：goalBox 看題目的 goal，有 none／draw 的題改說「要互相讓路，也要吃掉紅圈的棋子」，其他題照舊；中英都改。
// 不開瀏覽器：切出 COOP-DATA 與 goalBox，用假的 modal、esc、i18nLang 對 7 題、中英文各跑一次，看視窗裡的字。
// 用法：node --test xiangqi-lab/tools/test-coop-goal-cap-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), M = path.join(ROOT, "xiangqi-db", "m");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const Q = rd(path.join(M, "07q2-coop.js"));
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));

function desk() {
  const a = Q.indexOf("/*COOP-DATA-BEGIN*/"), b = Q.indexOf("/*COOP-DATA-END*/");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(Q.slice(a, b) + ";this.D=COOP_DESK", ctx); return ctx.D;
}
/* goalBox 是 cpdPlay 裡的函式：切出來，給它 P、esc、modal、i18nLang 跑 */
function box(P, en) {
  const a = Q.indexOf("function goalBox(){"), b = Q.indexOf("\n  draw();", a);
  assert.ok(a > 0 && b > a, "切不到 goalBox");
  let html = null;
  new Function("P", "esc", "modal", "i18nLang", Q.slice(a, b) + "\ngoalBox()")(P, s => String(s), h => { html = h }, () => en ? "en" : "tw");
  assert.ok(html, "有開視窗"); return html;
}
/* 照題目的示範解走完，看到底有沒有吃子（用來對照：說「不是互相吃」的題真的不用吃） */
function caps(P) {
  let b = C.parseFen(P.fen), n = 0;
  for (const m of P.sol.split(" ")) { const f = C.parseSq(m.slice(0, 2)), t = C.parseSq(m.slice(2, 4)); if (b[t]) n++; b = C.make(b, f, t) }
  return n;
}

test("〔行為〕要吃子的題（借個炮架、放下兵器）：中文不說「不是互相吃」、改說要吃掉紅圈的棋子；英文同樣", () => {
  const D = desk(), need = D.filter(P => P.goal.none || P.goal.draw);
  assert.deepEqual(JSON.parse(JSON.stringify(need.map(P => P.t).sort())), ["借個炮架", "放下兵器"].sort());
  for (const P of need) {
    assert.ok(caps(P) >= 1, P.t + " 示範解確實要吃子");
    const zh = box(P, false), en = box(P, true);
    assert.ok(!zh.includes("不是互相吃"), P.t); assert.ok(zh.includes("也要<b>吃掉紅圈的棋子</b>"), P.t);
    assert.ok(zh.includes("紅圈</span>＝還要下場的棋子"), P.t + " 紅圈說明照舊有");
    assert.ok(!en.includes("not capture each other"), P.t); assert.ok(en.includes("<b>capture the circled pieces</b>"), P.t);
    assert.ok(!en.includes("互相讓路") && !en.includes("吃掉紅圈"), P.t + " 英文介面不出中文的說明");
  }
});

test("〔行為〕其他 5 題（只要站到框）照舊說「要互相讓路，不是互相吃」，示範解也確實沒吃子", () => {
  const D = desk(), rest = D.filter(P => !(P.goal.none || P.goal.draw));
  assert.equal(rest.length, 5);
  for (const P of rest) {
    assert.equal(caps(P), 0, P.t + " 示範解沒吃子");
    assert.ok(box(P, false).includes("可是要<b>互相讓路</b>，不是互相吃。"), P.t);
    assert.ok(box(P, true).includes("<b>make way for each other</b>, not capture each other."), P.t);
  }
});
