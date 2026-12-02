// W89 後續（12/2）：10-db.js 檢討頁 show() 的說明框是一串 if(FREE)…else if(KM)…else…，W89 把掌門那一行 if 夾在中間，else 變成接在它後面，一般步不寫書評與評等說明。
// 用法 node --test xiangqi-lab/tools/test-w89-reader-else-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const S = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/10-db.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (s) => { const i = s.indexOf("    else if(KM)note.textContent="), j = s.indexOf("    if(FREE){acts.first.disabled", i); assert.ok(i > 0 && j > i, "找得到說明框那一段"); return s.slice(i, j) };
/* 把「else if(KM)…」到按鈕那一行之前抽出來，接在 if(FREE) 後面跑：回一般步寫進說明框的字、掌門卡片叫了幾次、帶什麼 */
function run(src, KM, hasCard) {
  const c = vm.createContext({ FREE: null, KM, note: { textContent: "上一步的舊說明", innerHTML: "" }, calls: [], ply: 3, line: 0, s: [], it: { comments: { o_3: "這一步的書評" }, note: "" },
    owner: () => "o", gradeOf: () => null, boardAt: () => [], moverAt: () => "r", gradeNote: () => "", pendLine: () => "", mkNote: () => "關鍵步說明", esc: (x) => x });
  if (hasCard) c.mntCard = (n, q, cn) => c.calls.push([q, cn]);
  vm.runInContext("(function(){if(FREE){}\n" + cut(src) + "})()", c);
  return { text: c.note.textContent || c.note.innerHTML, calls: c.calls };
}
test("一般步寫書評，不留上一步的舊說明；有沒有掌門卡片都一樣", () => {
  for (const h of [true, false]) assert.match(run(S, null, h).text, /這一步的書評/, "掌門卡片 " + h);
  assert.deepEqual(run(S, null, true).calls, [["", ""]], "一般步把掌門卡片拿掉");
});
test("關鍵步：寫關鍵步說明，掌門卡片拿到評等和著法", () => {
  const r = run(S, { q: "敗著", m: { cn: "炮二平五" } }, true);
  assert.match(r.text, /關鍵步說明/); assert.deepEqual(r.calls, [["敗著", "炮二平五"]]);
});
test("改壞驗證：把掌門那一行放回 if／else 中間，一般步就不寫書評", () => {
  const card = S.match(/^    if\(typeof mntCard==="function"\)try\{[^\n]*\n/m)[0]; assert.equal(S.split(card).length, 2);
  const bad = S.replace(card, "").replace(/(    else if\(KM\)note\.textContent=[^\n]*\n)/, "$1" + card.replace(/\$/g, "$$$$")); assert.notEqual(bad, S);
  assert.doesNotMatch(run(bad, null, true).text, /這一步的書評/);
});
