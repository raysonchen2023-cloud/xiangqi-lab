// 12/17 W346（玩法盤查 PA091）：同桌對弈下完一盤 20 手以上，之後每次再進那一頁結果區塊重跑、shipGameDone 又算一盤，歷練「🌳 對弈」被灌滿。
//   修法：07f-ship.js shipGameDone 記最近算過的 40 盤對局 id，同一盤只算一次。
// 用法：node source/run-tests.js test-ship-game-once-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07f-ship.js"), "utf8");
function load(src) {
  const s = src || SRC, i = s.indexOf("function shipGameDone("), j = s.indexOf("\nfunction ", i + 10), mem = {};
  const c = { store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = v } }, Date };
  vm.createContext(c); vm.runInContext(s.slice(i, j) + "\nthis.f=shipGameDone;", c); return { f: c.f, mem };
}
const game = (id, n, w) => ({ id, human: "r", moves: Array.from({ length: n }, () => ({})), result: { w } });
test("同一盤（id 不變）進頁 4 次只算 1 盤、贏 1 次；換一盤再算", () => {
  const { f, mem } = load();
  for (let k = 0; k < 4; k++) f(game("t1", 24, "r"));
  assert.equal(mem.shipGames.classic, 1); assert.equal(mem.shipWins.classic, 1);
  f(game("t2", 30, "b")); assert.equal(mem.shipGames.classic, 2); assert.equal(mem.shipWins.classic, 1);
});
test("記的 id 最多 40 筆", () => {
  const { f, mem } = load();
  for (let k = 0; k < 50; k++) f(game("g" + k, 20, "r"));
  assert.equal(mem.shipGames.classic, 50); assert.equal(mem.shipGameIds.length, 40); assert.equal(mem.shipGameIds[0], "g10");
});
test("改壞驗證：拿掉記 id 那段，同一盤進頁 4 次算成 4 盤", () => {
  const a = 'if(st.id!=null){const D=store.get("shipGameIds",[])||[],k=String(st.id);if(D.includes(k))return;D.push(k);store.set("shipGameIds",D.slice(-40))}';
  assert.equal(SRC.split(a).length, 2, "改前的寫法要剛好出現一次");
  const { f, mem } = load(SRC.replace(a, ""));
  for (let k = 0; k < 4; k++) f(game("t1", 24, "r"));
  console.log("  改壞後同一盤算成 " + mem.shipGames.classic + " 盤"); assert.equal(mem.shipGames.classic, 4);
});
