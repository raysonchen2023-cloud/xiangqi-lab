// 12/18 W346（玩法盤查 PA031）「我的開局」「錯棋重練」漏掉線上對局：04-stats.js myGames 對線上對局只比「現在的名字」，
//   改名前下的、從伺服器補回（名字是「洛陽小翰林」這類對外稱號）的整盤被 continue 掉；同一批在「我的戰績」（pvpMySide）算得到。
//   修法：myGames 讀到線上對局後用 pvpMySide 認自己執哪一方（先看存檔的 mine、再看線上戰績的 sd、最後比名字）。
// 驗法：原文取出 04-stats.js 的 myGames、resultFor、oppHist、pvpMySide，/db/items、/db/item 用假資料。
// 用法：node source/run-tests.js test-mygames-pvp-side-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/04-stats.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) };
const part = src => [cut(src, "async function myGames(", "\n// 跟「我的戰績」"), cut(src, "const resultFor=", "\nconst QGOOD"), cut(src, "function oppHist(", "\n"), cut(src, "function pvpMySide(", "\n/*")].join("\n");
const MV = [{ f: "h2e2" }, { f: "h9g7" }];
const ITEMS = {
  g1: { red: "小明", black: "對手甲", result: "紅方勝", mine: "r" },                 // 現在的名字
  g2: { red: "舊名字", black: "對手乙", result: "黑方勝", mine: "r" },               // 改名前下的，存檔有 mine
  g3: { red: "洛陽小翰林", black: "對手丙", result: "紅方勝" }                       // 伺服器補回、名字是對外稱號，線上戰績有 sd
};
function load(src) {
  const g = { console, encodeURIComponent, myName: () => "小明", window: {},
    api: async u => {
      if (u.startsWith("/db/items?c=play")) return { items: [] };
      if (u.startsWith("/db/items?c=pvp")) return { items: Object.keys(ITEMS).map(id => ({ id, red: ITEMS[id].red, black: ITEMS[id].black })) };
      const id = decodeURIComponent(/id=([^&]+)/.exec(u)[1]); return Object.assign({ id, board: "x", lines: [{ moves: MV }] }, ITEMS[id]);
    } };
  g.XQNet = { rating: () => ({ hist: [{ rid: "g3", sd: "r" }] }) }; g.window.XQNet = g.XQNet;   /* 瀏覽器裡 window 就是全域 */
  vm.createContext(g); vm.runInContext(part(src) + "\nthis.f=myGames;", g); return g;
}
test("三盤線上對局（現名、改名前、對外稱號）都算進來，都認得是自己執紅", async () => {
  const out = await load(SRC).f(10);
  assert.deepEqual([...out.map(x => x.id)].sort(), ["g1", "g2", "g3"]);
  assert.ok(out.every(x => x.side === "r"));
  assert.equal(out.find(x => x.id === "g2").res, "l");
});
test("改壞驗證：換回只比現在名字的寫法，只剩 1 盤", async () => {
  const NEW = "if(c===\"pvp\")side=pvpMySide(it,s.id)||side;if(!side)continue;";
  assert.equal(SRC.split(NEW).length, 2, "改後的寫法要剛好一處");
  const bad = SRC.replace(NEW, "if(!side)continue;");
  const out = await load(bad).f(10);
  console.log("  改壞後算進來的線上對局：" + out.map(x => x.id).join("、")); assert.deepEqual([...out.map(x => x.id)], ["g1"]);
});
