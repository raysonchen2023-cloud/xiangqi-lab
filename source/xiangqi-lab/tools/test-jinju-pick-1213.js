// 12/13 #772 預驗：棋譜庫「📚 選一本棋譜」清單裡的「今局新篇」（LB_PICK_MORE）只在書目（api("/db/books")）真的有 jinju 時才列。
// 資料檔 data/jinju.json 跟網頁發布才上線；發布前清單沒有這顆，玩家不會點到「⚠ 手機裡沒有這個資料夾」；發布後書目有了自動出現。
// 做法：從 m/10b-libmap.js 原檔擷取書目回來那段（設 P._lbKeys）和古譜點選區的 onclick，用 vm 跑，假的 sheet／DOM。
// 用法 node --test xiangqi-lab/tools/test-jinju-pick-1213.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const LB0 = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/10b-libmap.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j + b.length) };
const BOOKS = [{ key: "shiqingyaqu" }, { key: "gmgames" }, { key: "play", count: 0 }, { key: "pvp", count: 0 }, { key: "study", count: 0 }];

/* 照原檔跑：先讓書目回來（或不回來），再點古譜點選區，回傳清單裡每顆鈕的 data-c */
async function pick(LB, books) {
  const OLD = cut(LB, "const LB_OLD=", "]];"), MORE = cut(LB, "const LB_PICK_MORE=", "]];");
  const THEN = cut(LB, 'api("/db/books").then(bs=>{if(!P.isConnected)return;', "lbSeal(P,bs)}).catch(()=>{});");
  const CLICK = cut(LB, "sh.onclick=()=>{", "book(x.dataset.c,x.dataset.f)})})}");
  const b = { innerHTML: "", querySelectorAll: () => [] };
  const ctx = vm.createContext({
    P: { isConnected: true }, sh: {}, Array, Set, String, Promise,
    api: () => books ? Promise.resolve(books) : new Promise(() => {}),   /* null＝書目還沒回來 */
    fx: { insertAdjacentHTML() {} }, lbSeal() {}, vibrate() {}, closeSheet() {}, book() {},
    esc: s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
    sheet: (t, f) => { ctx.title = t; f(b) },
  });
  vm.runInContext(OLD + "\n" + MORE + "\n" + THEN + "\n" + CLICK, ctx);
  await new Promise(r => setImmediate(r));
  ctx.sh.onclick();
  return { title: ctx.title, keys: [...b.innerHTML.matchAll(/data-c="([^"]+)"/g)].map(m => m[1]), old: [...vm.runInContext("LB_OLD.map(x=>x[0])", ctx)] };
}

test("書目沒有 jinju（資料檔還沒上線）：清單只列六部古譜，沒有「今局」", async () => {
  const r = await pick(LB0, BOOKS);
  assert.equal(r.title, "📚 選一本棋譜");
  assert.equal(r.old.length, 6);
  assert.deepEqual(r.keys, r.old);
  assert.ok(!r.keys.includes("jinju"));
});

test("書目有 jinju（發布後 books.json 列了這本）：「今局」排在六部古譜後面", async () => {
  const r = await pick(LB0, [...BOOKS, { key: "jinju", name: "今局新篇", count: 30 }]);
  assert.deepEqual(r.keys, [...r.old, "jinju"]);
});

test("書目還沒回來就點：先不列「今局」，六部古譜照常", async () => {
  const r = await pick(LB0, null);
  assert.deepEqual(r.keys, r.old);
});

test("改壞驗證：清單換回無條件列 LB_PICK_MORE，書目沒有 jinju 也會多出「今局」（上面第 1 項會紅）", async () => {
  const a = "LB_PICK_MORE.filter(([k])=>P._lbKeys&&P._lbKeys.has(k))";
  assert.equal(LB0.split(a).length, 2, "原檔要剛好一處篩選");
  const bad = LB0.replace(a, "LB_PICK_MORE");
  console.log("改壞：" + a + " → LB_PICK_MORE");
  const r = await pick(bad, BOOKS);
  assert.ok(r.keys.includes("jinju"), "改壞版要列出今局");
  const ok = await pick(LB0, BOOKS);
  assert.ok(!ok.keys.includes("jinju"), "對照組：原檔不列");
});
