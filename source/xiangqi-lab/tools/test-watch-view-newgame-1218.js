// 12/18 W346（玩法盤查 PA105）線上觀戰：在上一盤往回看了兩步（view＝2），雙方再來一局，
//   觀眾狀態列還寫「第 2 步…按 ⏭ 回到最新」（新局一步都還沒走），新局下到第 6 步棋盤還停在第 2 步。
//   修法：09b-preload.js render 收到的對局 id 跟目前這盤不同，就把 view 清回 null（看最新）。
// 驗法：原文取出 render 開頭到記下 st 之前那一段，接上 st=s 跑。
// 用法：node source/run-tests.js test-watch-view-newgame-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/09b-preload.js"), "utf8").replace(/\r\n/g, "\n");
function head(src) { const a = "  function render(s){", i = src.indexOf(a), j = src.indexOf("const n0=lastN;st=s;", i); assert.ok(i > 0 && j > i, "找不到 render 開頭"); return src.slice(i, j) + "st=s}" }
function load(src) {
  const g = {}; vm.createContext(g);
  vm.runInContext("let view=null,st=null,askD=true;function pvpAskResume(){}\n" + head(src) + "\nthis.R=render;this.V=v=>{view=v};this.get=()=>view;", g); return g;
}
test("往回看第 2 步時換了一盤：回到看最新；同一盤新的一步進來，往回看的位置照留", () => {
  const g = load(SRC);
  g.R({ id: "A", moves: [1, 2, 3, 4] }); g.V(2);
  g.R({ id: "A", moves: [1, 2, 3, 4, 5] }); assert.equal(g.get(), 2, "同一盤不動玩家往回看的位置");
  g.R({ id: "B", moves: [] }); assert.equal(g.get(), null);
});
test("改壞驗證：拿掉換盤重設那一句，新局還停在第 2 步", () => {
  const NEW = "if(view!=null&&st&&s&&st.id!==s.id)view=null;";
  assert.equal(SRC.split(NEW).length, 2, "改後的寫法要剛好一處");
  const g = load(SRC.replace(NEW, ""));
  g.R({ id: "A", moves: [1, 2, 3, 4] }); g.V(2); g.R({ id: "B", moves: [] });
  console.log("  改壞後新局的觀戰位置＝" + g.get()); assert.equal(g.get(), 2);
});
