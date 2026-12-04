// W285（12/2）：序局將死後的 3D 收束動畫，iOS 上點一下跳不過。
// 根因：07bh-blackhole.js 的透明鎖（bhxLock）在 touchstart 就 preventDefault，iOS／Android 的瀏覽器因此不再補發 click，而跳過只寫在 click 裡。
// 修法：手指放開（touchend）也跳過，並 preventDefault，不會再補一個 click 點到剛跳出來的結果卡。
// 跑 07bh 真的 bhxLock／bhxUnlock 和 00-util 真的 modalSkip，假的 DOM 照瀏覽器規則派送觸控、滑鼠事件。用法 node --test xiangqi-lab/tools/test-w285-mate-skip-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = f => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", f), "utf8").replace(/\r\n/g, "\n");
const BH = M("07bh-blackhole.js"), UT = M("00-util.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a); return s.slice(i, j) };
const LOCK = cut(BH, "function bhxLock(){", "\nfunction bhMateFx(");
const SKIP = UT.split("\n").find(l => l.startsWith("function modalSkip(){"));
assert.ok(SKIP, "找得到 modalSkip");

function world(lockSrc) {
  const els = {};
  const document = {
    getElementById: id => els[id] || null,
    createElement: () => { const d = { id: "", style: {}, L: {}, setAttribute() {}, addEventListener(t, f) { (d.L[t] = d.L[t] || []).push(f) }, remove() { if (els[d.id] === d) delete els[d.id] } }; return d },
    body: { append(d) { els[d.id] = d } },
  };
  const c = vm.createContext({ document, setTimeout: () => 0, console, shown: 0 });
  /* 將死當下：結果卡被 MODAL_HOLD 擋住，排進 MODAL_Q（跟 00-util modal() 排隊的那個 go 一樣：先把自己拿出佇列再出卡） */
  vm.runInContext("var MODAL_HOLD=Date.now()+4500,MODAL_Q=[];" + SKIP + "\n" + lockSrc +
    "\nvar go=function(){var i=MODAL_Q.indexOf(go);if(i<0)return;MODAL_Q.splice(i,1);shown++};MODAL_Q.push(go);bhxLock();", c);
  return c;
}
/* 照瀏覽器規則派送：觸控時 touchstart 或 touchend 被 preventDefault，就不補發 click */
function fire(c, t) { const d = c.document.getElementById("bhxLock"); assert.ok(d, "鎖還在"); const e = { type: t, prevented: false, preventDefault() { this.prevented = true }, stopPropagation() {} }; (d.L[t] || []).forEach(f => f(e)); return e }
function tap(c) { const s = fire(c, "pointerdown"), a = fire(c, "touchstart"), b = fire(c, "touchend"); let click = false; if (!a.prevented && !b.prevented) { fire(c, "click"); click = true } return { s, click } }
function mouse(c) { fire(c, "pointerdown"); fire(c, "click") }
/* 動畫播完（mateFx done）或 4.5 秒到的狀態 */
function done(c) { vm.runInContext("modalSkip()", c) }

test("序局將死動畫期間：手指點一下（iOS 觸控，不會補發 click）就跳過，結果卡馬上出來，狀態跟動畫播完一樣", () => {
  const a = world(LOCK), r = tap(a);
  assert.equal(a.shown, 1, "結果卡出來一次"); assert.equal(a.MODAL_HOLD, 0); assert.equal(a.MODAL_Q.length, 0);
  assert.equal(r.click, false, "touchend 擋掉補發的 click，不會點到剛跳出來的結果卡");
  const b = world(LOCK); done(b);
  assert.deepEqual([a.shown, a.MODAL_HOLD, a.MODAL_Q.length], [b.shown, b.MODAL_HOLD, b.MODAL_Q.length], "跟播完一樣");
  done(a); assert.equal(a.shown, 1, "之後動畫播完、4.5 秒到，不會再出第二張");
});

test("滑鼠點一下照舊跳過（click），只出一張", () => {
  const a = world(LOCK); mouse(a); assert.equal(a.shown, 1); assert.equal(a.MODAL_HOLD, 0);
});

test("只是按下去（touchstart）還沒放開，不跳過；棋盤照舊點不到（事件被鎖吃掉）", () => {
  const a = world(LOCK); const e = fire(a, "touchstart"); assert.equal(a.shown, 0); assert.equal(e.prevented, true);
});

test("改壞對照：拿掉 touchend 那一行（修之前），手指點一下就跳不過", () => {
  const bad = LOCK.split("\n").filter(l => !/addEventListener\("touchend"/.test(l)).join("\n");
  assert.notEqual(bad, LOCK, "真的改到");
  const a = world(bad), r = tap(a); assert.equal(r.click, false); assert.equal(a.shown, 0, "修之前：iOS 點了沒反應");
});
