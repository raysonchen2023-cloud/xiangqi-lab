// 12/17 W480（玩法盤查 PA013）：內建古典殘局譜 6 處、大棋譜庫 50 處有不合規則的一步，檢討頁照樣把子搬過去，後面整段盤面都錯。
//   修法（資料等發布另修）：local.js dbItem 讀棋譜庫時多走一遍 cutBad，走到不合規則那一步就停，在停下來那一步的註解寫明；接在被切掉那段上的變化一起拿掉。
// 驗法：真的 core.js 的 fullItem＋local.js 原文切出 cutBad，拿 data/canju.json 盤查列的 6 盤（lk082、lk175、lk176、zx035、zx052、zx205）實跑。
// 用法：node source/run-tests.js test-book-illegal-cut-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const LOCAL = fs.readFileSync(path.join(ROOT, "xiangqi-lab/src/local.js"), "utf8").replace(/\r\n/g, "\n");
const BOOK = JSON.parse(fs.readFileSync(path.join(ROOT, "xiangqi-lab/site/data/canju.json"), "utf8"));
const IDS = ["lk082", "lk175", "lk176", "zx035", "zx052", "zx205"];
function mkCut(src) {
  const i = src.indexOf("  function cutBad(it){"), j = src.indexOf("\n  async function ", i);
  assert.ok(i > 0 && j > i, "local.js 找不到 cutBad");
  const ctx = { C, legal: C.legal, opp: C.opp, iccs: C.iccs };
  vm.createContext(ctx); vm.runInContext(src.slice(i, j) + "\nthis.cutBad=cutBad;", ctx); return ctx.cutBad;
}
const fresh = (id) => C.fullItem(JSON.parse(JSON.stringify(BOOK.items.find((x) => x.id === id))));
// 每條線從頭走，回傳第一個不合規則的步（沒有回 null）
function firstBad(it) {
  const byId = new Map(it.lines.map((l) => [l.id, l])), m0 = it.lines[0].moves[0], first = m0 && it.board[m0.f] ? C.sideOf(it.board[m0.f]) : "r";
  const seq = (id, p) => { const l = byId.get(id); if (!l) return []; if (p < l.start) return l.parent == null ? [] : seq(l.parent, p); return (l.parent == null ? [] : seq(l.parent, l.start - 1)).concat(l.moves.slice(0, p - l.start + 1)) };
  for (const l of it.lines) { let b = it.board.slice(); for (const m of l.parent != null ? seq(l.parent, l.start - 1) : []) b = C.make(b, m.f, m.t);
    for (let i = 0; i < l.moves.length; i++) { const m = l.moves[i], p = l.start + i, sd = (p - 1) % 2 === 0 ? first : C.opp(first);
      if (!b[m.f] || C.sideOf(b[m.f]) !== sd || !C.legal(b, sd).some(([x, y]) => x === m.f && y === m.t)) return { line: l.id, p, mv: C.iccs(m.f, m.t) };
      b = C.make(b, m.f, m.t) } }
  return null;
}
test("盤查列的 6 盤：原資料真的有不合規則的步（不然這支測不出東西）", () => {
  for (const id of IDS) assert.ok(firstBad(fresh(id)), id + " 找不到不合規則的步");
});
test("cutBad 之後：6 盤每條線都只剩合規則的步，停下來的地方有「資料錯誤」註解", () => {
  const cut = mkCut(LOCAL);
  for (const id of IDS) {
    const bad = firstBad(fresh(id)), it = cut(fresh(id));
    assert.equal(firstBad(it), null, id + " 切完還有不合規則的步");
    const notes = [it.note || "", ...Object.values(it.comments || {})].join("\n");
    assert.match(notes, new RegExp("原棋譜第 " + bad.p + " 步（" + bad.mv + "）不合規則"), id + " 沒寫註解");
  }
});
test("沒有錯的棋譜不動：步數、註解都跟原本一樣；同一盤切兩次結果一樣", () => {
  const cut = mkCut(LOCAL); let n = 0;
  for (const x of BOOK.items.slice(0, 200)) {
    if (IDS.includes(x.id)) continue; const a = fresh(x.id); if (firstBad(a)) continue;
    const b = cut(fresh(x.id)); n++;
    assert.deepEqual(b.lines.map((l) => [l.id, l.moves.length]), a.lines.map((l) => [l.id, l.moves.length]), x.id);
    assert.deepEqual({ ...(b.comments || {}) }, { ...(a.comments || {}) }, x.id); assert.equal(b.note, a.note, x.id);
  }
  assert.ok(n > 150, "比對的盤數太少 " + n);
  const once = cut(fresh("lk082")), lens = once.lines.map((l) => l.moves.length), twice = cut(once);
  assert.deepEqual(twice.lines.map((l) => l.moves.length), lens);
});
test("〔原始碼〕dbItem 讀棋譜庫回傳 cutBad(fullItem(it))", () => {
  assert.match(LOCAL, /if\(!it\)throw new Error\("找不到這一局"\);return cutBad\(fullItem\(it\)\)\}/);
});
