// W260（P3）棋譜庫：玩家意見「找特定棋手或年份要點太多下」。開發者 12/02 選單選「年代晶片」「棋手面板加搜尋、常看置頂」。
// 用 vm 跑 10-db.js 的純函式 libDecade／libDecades／libPlRecent／libPlRecentAdd；畫面接線用原始碼比對（標〔原始碼〕）。
// 用法：node --test xiangqi-lab/tools/test-w260-lib-filter-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "10-db.js"), "utf8").replace(/\r\n/g, "\n");
function load(src) {
  const mem = {}, c = { store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } } };
  vm.createContext(c);
  const a = src.indexOf("function libDecade("), b = src.indexOf("\n", src.indexOf("function libPlRecentAdd("));
  assert.ok(a > 0 && b > a, "找得到純函式");
  vm.runInContext(src.slice(a, b), c); return { c, mem };
}
test("年代：年份字串取第一個四位數、取整到十位；沒有年份＝0；一冊的年代去重、由小到大", () => {
  const { c } = load(SRC);
  assert.equal(c.libDecade({ year: "1960" }), 1960); assert.equal(c.libDecade({ year: "1987年全國賽" }), 1980);
  assert.equal(c.libDecade({ year: "明" }), 0); assert.equal(c.libDecade({}), 0); assert.equal(c.libDecade(null), 0);
  assert.deepEqual(Array.from(c.libDecades([{ year: "1999" }, { year: "1960" }, { year: "1965" }, { year: "清" }, {}])), [1960, 1990]);
});
test("最近選過的棋手：新的在前、不重複、最多 5 位；壞資料不出錯", () => {
  const { c, mem } = load(SRC);
  for (const n of ["胡榮華", "楊官璘", "許銀川", "呂欽", "趙國榮", "王天一", "胡榮華", ""]) c.libPlRecentAdd(n);
  assert.deepEqual(Array.from(c.libPlRecent()), ["胡榮華", "王天一", "趙國榮", "呂欽", "許銀川"]);
  mem.libPlRecent = "壞的"; assert.deepEqual(Array.from(c.libPlRecent()), []);
  mem.libPlRecent = [1, "呂欽", null]; assert.deepEqual(Array.from(c.libPlRecent()), ["呂欽"]);
});
test("〔原始碼〕年代晶片接進篩選、清除篩選一起清、晶片有旁白；棋手面板沒打字時最近 5 位置頂、選了就記", () => {
  assert.match(SRC, /const libState=\{c:null,q:"",player:"",side:"",res:"",decade:"",limit:60\}/);
  assert.match(SRC, /<div class="chips lib-dec" id="decs" hidden role="group" aria-label="依年代篩選"><\/div><div class="lib-meta">/);
  assert.match(SRC, /decChips\(\);const dk=\+libState\.decade\|\|0;\n    shown=data\.items\.filter\(it=>\{\n      if\(dk&&libDecade\(it\)!==dk\)return false;/);
  assert.match(SRC, /const fil=!!\(q\|\|pn\|\|dk\);/);
  assert.match(SRC, /libState\.player="";libState\.decade="";/);
  assert.match(SRC, /aria-pressed="\$\{\+libState\.decade===d\}"/);
  assert.match(SRC, /const rc=q\?\[\]:libPlRecent\(\)/);
  assert.match(SRC, /libPlRecentAdd\(p\.name\);closeSheet\(\)/);
});
test("改壞驗證：年代不取整、最近棋手不去重，都抓得到", () => {
  const bad1 = SRC.replace("Math.floor(+m[1]/10)*10", "+m[1]"); assert.notEqual(bad1, SRC);
  assert.throws(() => { const { c } = load(bad1); assert.equal(c.libDecade({ year: "1987" }), 1980) });
  const bad2 = SRC.replace("[n].concat(libPlRecent().filter(x=>x!==n))", "[n].concat(libPlRecent())"); assert.notEqual(bad2, SRC);
  assert.throws(() => { const { c } = load(bad2); c.libPlRecentAdd("甲"); c.libPlRecentAdd("甲"); assert.deepEqual(Array.from(c.libPlRecent()), ["甲"]) });
});
