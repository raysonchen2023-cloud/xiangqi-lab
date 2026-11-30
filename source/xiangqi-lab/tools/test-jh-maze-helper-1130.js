/* #202（11/26 Windows Claude 2 實走順炮門看到「葛青禾的提示」；11/30 iMac Claude 1 跟上 main 接手）：
   迷宮的提示人原本寫死中炮門掌門葛青禾，各派迷宮都一樣。改成照這一派的掌門（07z9-school.js 的 OSC.MST），查不到才用葛青禾。
   檢查：① vm 跑真的 07z9-school.js＋07z9m-maze.js 的 jhMzMaster，十派都回自己掌門的中英文名、不認得的派回葛青禾；
   ② JhMaze 的 HELP 沒有自己的 helper 時用 jhMzMaster(LV.sid)，不再寫死。
   用法 node --test xiangqi-lab/tools/test-jh-maze-helper-1130.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", f), "utf8").replace(/\r\n/g, "\n");
const SCH = M("07z9-school.js"), MAZE = M("07z9m-maze.js");
function fn(src, name) {
  const a = src.indexOf("function " + name + "("); assert.ok(a >= 0, "找不到 function " + name);
  let d = 0, on = false; for (let i = a; i < src.length; i++) { if (src[i] === "{") { d++; on = true } else if (src[i] === "}") { d--; if (on && d === 0) return src.slice(a, i + 1) } }
  assert.fail(name + " 沒有結尾");
}
function oscOnly() {
  const a = SCH.indexOf("const OSC=(()=>{"); assert.ok(a >= 0, "07z9-school.js 找不到 const OSC");
  const b = SCH.indexOf("})();", a); assert.ok(b > a); return SCH.slice(a, b + 5);
}

test("〔混合〕jhMzMaster：十派都回自己掌門的名字（中英文），不認得的派回葛青禾", () => {
  const c = vm.createContext({ store: { get: (k, d) => d, set: () => { } }, console, Math, JSON, Date, Object, Array, String, Number, Set, Map });
  vm.runInContext(oscOnly() + "\nthis.OSC=OSC;\n" + fn(MAZE, "jhMzMaster") + "\nthis.jhMzMaster=jhMzMaster;", c);
  const MST = c.OSC.MST; assert.ok(Array.isArray(MST) && MST.length >= 10, "OSC.MST 要有十派掌門");
  for (const m of MST) assert.deepEqual([...c.jhMzMaster(m.sid)], [m.nm, m.en], m.sid + " 的提示人要是 " + m.nm);
  const scr = MST.find((m) => m.sid === "screen"); assert.ok(scr && scr.nm !== "葛青禾", "屏風馬門的掌門不是葛青禾（對照組）");
  assert.deepEqual([...c.jhMzMaster("no_such_school")], ["葛青禾", "Ge Qinghe"]);
  assert.deepEqual([...c.jhMzMaster(undefined)], ["葛青禾", "Ge Qinghe"]);
});

test("〔原始碼〕JhMaze 的提示人：沒有自己的 helper 時用 jhMzMaster(LV.sid)，不再寫死葛青禾", () => {
  const j = fn(MAZE, "JhMaze");
  assert.match(j, /HELP=LV\.helper\|\|jhMzMaster\(LV\.sid\)/);
  assert.doesNotMatch(j, /HELP=LV\.helper\|\|\["葛青禾"/);
});
