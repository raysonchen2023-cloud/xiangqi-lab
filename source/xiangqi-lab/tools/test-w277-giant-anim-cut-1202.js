// W277（12/2）：黑洞巨盤走完立刻重開一盤，上一盤的吃子動畫把（從物件池重用的）角色又放回上一盤走到的那一格，看起來站錯格、點它選不到。
// 換了一盤（gid 變了）就把進行中的動畫當場收尾、整盤重擺。跑 park3d.js 真的 animCut 和 draw 裡判斷換盤那一段。用法 node --test xiangqi-lab/tools/test-w277-giant-anim-cut-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const S = fs.readFileSync(path.join(__dirname, "../src/park3d.js"), "utf8").replace(/\r\n/g, "\n");
const one = (re) => { const m = [...S.matchAll(re)]; assert.equal(m.length, 1, "剛好一處：" + re); return m[0][0] };
const CUT = one(/const animCut=\(\)=>\{for\(let n=0;[^\n]*\};/g).replace("const ", "var ");
const KEY = "{const ck=(ex.gid||\"\")+\"|\"+(ex.start||\"\");" + one(/if\(ck!==CAPKEY\)\{CAPKEY=ck;CAPPK=null\}/g) + one(/if\(ANIMK!==CAPKEY\)\{[^{}]*\}/g) + "}";
function world(giant, src) {
  const c = vm.createContext({ console });
  vm.runInContext("var anims=[],CAPBUSY=0,prevB=null,prevLast=null,CAPKEY=null,CAPPK=null,ANIMK=null,GIANT=" + giant + ";" + CUT + "\nvar chk=function(ex)" + (src || KEY), c);
  return c;
}
/* 上一盤：角色 g 正從 22 走到 13（吃子動畫兩段，第一段結束才接第二段） */
function oldAnim(c) {
  c.g = { at: 22 };
  vm.runInContext("CAPBUSY=1;prevB=['上一盤'];prevLast='22-13';anims.push({f:function(p){},end:function(){anims.push({f:function(p){g.at='往13'},end:function(){g.at=13}})}})", c);
}
/* 新的一盤：物件池把同一個 g 拿回來擺到 22，接著跑幾幀動畫 */
function place(c) { c.g.at = 22; vm.runInContext("for(var i=0;i<5;i++){var cur=anims;anims=[];cur.forEach(function(a){a.f(1);a.end&&a.end()})}", c); return c.g.at }

test("換了一盤：進行中的動畫當場收尾，重用的角色留在新一盤的格子", () => {
  const c = world(true); c.chk({ gid: "cpu:1" }); oldAnim(c);
  c.chk({ gid: "cpu:2" });
  assert.equal(c.anims.length, 0, "動畫（含接著的那段）都收掉"); assert.equal(c.CAPBUSY, 0); assert.equal(c.prevB, null, "不拿上一盤比對，整盤重擺"); assert.equal(c.prevLast, null);
  assert.equal(place(c), 22);
});

test("同一盤、第一次畫、非巨盤都照舊，不收動畫", () => {
  const a = world(true); a.chk({ gid: "cpu:1" }); oldAnim(a); a.chk({ gid: "cpu:1" }); assert.equal(a.anims.length, 1, "同一盤"); assert.notEqual(a.prevB, null);
  const b = world(true); oldAnim(b); b.chk({ gid: "cpu:1" }); assert.equal(b.anims.length, 1, "第一次畫");
  const n = world(false); n.chk({ gid: "cpu:1" }); oldAnim(n); n.chk({ gid: "cpu:2" }); assert.equal(n.anims.length, 1, "非巨盤");
});

test("動畫丟例外、收尾一直再接動畫，都不會卡住", () => {
  const c = world(true); c.chk({ gid: "cpu:1" });
  vm.runInContext("var again=function(){anims.push({f:function(){},end:again})};anims.push({f:function(){throw new Error('x')}});again()", c);
  c.chk({ gid: "cpu:2" }); assert.ok(c.anims.length <= 1); assert.equal(c.prevB, null);
});

test("改壞驗證：拿掉 animCut 那句，角色又會跑回 13", () => {
  const bad = KEY.replace("animCut();", ";"); assert.notEqual(bad, KEY);
  const c = world(true, bad); c.chk({ gid: "cpu:1" }); oldAnim(c); c.chk({ gid: "cpu:2" });
  assert.equal(place(c), 13);
});

test("mateFx 還在等吃子播完就換了一盤：不動新一盤的將，照樣回報 done（結算視窗不會卡住）", () => {
  const i = S.indexOf("const mateFx=o=>{"), j = S.indexOf("const tea=!!o.tea", i), w = S.indexOf("const wait=()=>{if(CAPBUSY>0", i), e = S.indexOf("};", S.indexOf("wait();return true", w));
  assert.ok(i > 0 && j > i && w > j && e > w);
  const run = (src, change) => {
    const T = []; const c = vm.createContext({ CAPKEY: "1", CAPBUSY: 1, CAPB_T: 0, performance: { now: () => 10 }, setTimeout: (f) => T.push(f), pieces: { 4: { parent: {} } }, hit: 0, n: 0, o: null });
    vm.runInContext(src, c); vm.runInContext("mateFx({sq:4,done:function(){n++}})", c);
    if (change) c.CAPKEY = "2"; c.CAPBUSY = 0; while (T.length) T.shift()();
    return [c.hit, c.n];
  };
  const src = (S.slice(i, j) + "hit++;done()};" + S.slice(w, e) + "};").replace("const mateFx", "var mateFx");
  assert.deepEqual(run(src, false), [1, 1], "同一盤照舊播"); assert.deepEqual(run(src, true), [0, 1], "換了一盤不播、仍回報 done");
  const bad = src.replace("if(CAPKEY!==k0){done();return}", ""); assert.notEqual(bad, src); assert.equal(run(bad, true)[0], 1, "改壞驗證");
});
