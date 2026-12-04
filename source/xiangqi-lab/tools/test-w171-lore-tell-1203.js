// W171①（12/03）：門派迷宮的碑刻、殘簡、文書，讀到時碑文後面接一段說書人講解（07z9m-lore.js 的 JH_MZ_LORE_TELL）。
//   開發者 11/27 選「碑刻卡片多一段說書人講解」：不碰大師對局、不鎖東西；每段要過史學顧問複核才填，沒填的照舊只顯示碑文。
//   這裡在 vm 裡跑真的 07z9m-lore.js（周邊用假物件），走到碑上看卡片內容；附改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w171-lore-tell-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07z9m-lore.js"), "utf8");
const BODY = ["石上刻著治河的法子。", "The stone records how the river was tamed."];

function load(src = SRC) {
  const mem = {};
  const c = { store: { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v } }, JH_MZ_LV: {}, JH_MZ_OBJ: {}, JH_MZ_TILE: {}, console };
  vm.createContext(c); vm.runInContext(src + "\n;this.__T=JH_MZ_LORE_TELL;this.__step=jhMzLoreStep;", c);
  return c;
}
/* 走到 (0,0) 那塊碑上，回傳卡片 */
function read(c, lore, sid = "t") {
  const S = { lv: { sid, layer: 1, map: ["L"], lore }, player: { x: -1, y: 0 }, W: 1 };
  return c.__step(S, 1, 0, "L", null);
}
const L1 = [{ id: "a", kind: "stele", title: ["治河碑", "River stele"], body: BODY }];

test("沒填講解：卡片照舊只有碑文（逐字相同）", () => {
  const r = read(load(), L1);
  assert.equal(r.ev, "lore"); assert.deepEqual([...r.card.body], BODY);
});

test("填了講解：中文卡、英文卡各自接上一段，標題分別是「說書人講」「The storyteller says」", () => {
  const c = load(); c.__T.t = { a: ["束水攻沙，好比集中兵力打開一條路。", "Narrowing the river is like massing force to open a file."] };
  const r = read(c, L1);
  assert.ok(r.card.body[0].startsWith(BODY[0])); assert.ok(r.card.body[1].startsWith(BODY[1]));
  assert.match(r.card.body[0], /說書人講.*束水攻沙，好比集中兵力打開一條路。/);
  assert.match(r.card.body[1], /The storyteller says.*Narrowing the river is like massing force to open a file\./);
  assert.doesNotMatch(r.card.body[0], /massing/); assert.doesNotMatch(r.card.body[1], /束水/);
});

test("講解會跳脫 HTML；別的 sid、別的鍵、格式不對、原型上的鍵都不算", () => {
  const c = load(); c.__T.t = { a: ["<b>甲</b>&\"'", "<i>x</i>"] };
  let r = read(c, L1);
  assert.ok(r.card.body[0].includes("&lt;b&gt;甲&lt;/b&gt;&amp;&quot;&#39;")); assert.ok(!r.card.body[0].includes("<b>甲"));
  assert.ok(r.card.body[1].includes("&lt;i&gt;x&lt;/i&gt;"));
  const plain = (T, sid = "t", lore = L1) => { const k = load(); Object.assign(k.__T, T); return [...read(k, lore, sid).card.body] };
  assert.deepEqual(plain({ t: { a: ["中"] } }), BODY, "只有一個語言");
  assert.deepEqual(plain({ t: { a: ["中", "  "] } }), BODY, "英文是空白");
  assert.deepEqual(plain({ t: { a: [1, 2] } }), BODY, "不是字串");
  assert.deepEqual(plain({ t: { b: ["中", "en"] } }), BODY, "別的鍵");
  assert.deepEqual(plain({ u: { a: ["中", "en"] } }), BODY, "別的 sid");
  assert.deepEqual(plain({}, "t", [{ id: "toString", kind: "stele", title: ["x", "x"], body: BODY }]), BODY, "原型上的鍵");
});

test("講解的鍵跟收藏紀錄同一個：沒有 id 的件用 jhMzLoreKey 算出的 l0", () => {
  const c = load(); c.__T.t = { l0: ["沒有 id 的碑也接得上。", "Works without an id."] };
  const r = read(c, [{ kind: "stele", title: ["無名碑", "Nameless"], body: BODY }]);
  assert.equal(r.id, "l0"); assert.match(r.card.body[0], /沒有 id 的碑也接得上。/);
});

test("改壞驗證：不接講解、不跳脫、不比對 sid 都要被抓到", () => {
  const T = ["束水", "narrow"], ok = (src) => { try { const c = load(src); c.__T.t = { a: [...T] }; c.__T.t.a[0] = "<b>束水</b>"; const r = read(c, L1); return r.card.body[0].includes("&lt;b&gt;束水") && /narrow/.test(r.card.body[1]) && (() => { const k = load(src); k.__T.u = { a: T }; return read(k, L1).card.body[0] === BODY[0] })() } catch (e) { return false } };
  assert.equal(ok(SRC), true, "對照組");
  const muts = [
    ["+(tl?jhMzLoreTellHtml(tl,0):\"\")", ""],
    ["${e(t[en?1:0])}", "${t[en?1:0]}"],
    ["const m=JH_MZ_LORE_TELL[sid],", "const m=Object.values(JH_MZ_LORE_TELL)[0],"],
  ];
  for (const [a, b] of muts) { assert.equal(SRC.split(a).length, 2, "改壞位置找不到：" + a); assert.equal(ok(SRC.replace(a, () => b)), false, "改壞了卻沒被抓到：" + a) }
});
