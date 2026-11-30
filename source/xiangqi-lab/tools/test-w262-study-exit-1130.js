/* W262（P3，11/30 iMac Claude 1）：手機直向「我的角色」書齋牆，
   ① 「珍品」熱區（直式座標 [62,530,381,735]）壓住亮格第 9～12 格（經典版的圖櫃子比較低，亮格換算後 y 388～617），點格子中央開的是珍品頁；
   ② 07w9 的出口「回時光之苑」（[50,87]）被 exInY 往上推到第一屏下緣，壓在亮格第 8 格上。
   開發者 11/30 選「出口移到牆外上方」：直式圖時出口整顆搬到牆外上方一列（.mz-exrow），橫式圖（iPad 橫向，data-scw＝l1610）放回牆裡。
   ① 用 vm 跑 07z4 真正的格子與入口座標；② 用最小的假 DOM 跑 07z4 真正的 mzExitPlace。
   用法 node --test xiangqi-lab/tools/test-w262-study-exit-1130.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07z4-studymap.js"), "utf8");

/* 取出 const NAME=…; 這一句（數括號，到最外層的分號） */
function stmt(name) {
  const a = SRC.indexOf("const " + name + "="); assert.ok(a >= 0, "07z4 找不到 const " + name);
  let d = 0, q = null;
  for (let i = a; i < SRC.length; i++) {
    const c = SRC[i];
    if (q) { if (c === "\\") { i++; continue } if (c === q) q = null; continue }
    if (c === '"' || c === "'" || c === "`") { q = c; continue }
    if ("([{".includes(c)) d++; else if (")]}".includes(c)) d--; else if (c === ";" && d === 0) return SRC.slice(a, i + 1);
  }
  assert.fail("const " + name + " 沒有結尾");
}
function fn(name) {
  const a = SRC.indexOf("function " + name + "("); assert.ok(a >= 0, "07z4 找不到 function " + name);
  let d = 0, started = false;
  for (let i = a; i < SRC.length; i++) { if (SRC[i] === "{") { d++; started = true } else if (SRC[i] === "}") { d--; if (started && d === 0) return SRC.slice(a, i + 1) } }
  assert.fail("function " + name + " 沒有結尾");
}

test("① 珍品熱區不壓到任何一格亮格（一般版、經典版兩張圖都算）", () => {
  const c = {}; vm.createContext(c);
  vm.runInContext([stmt("MZ_W"), stmt("MZ_CX"), stmt("mzGrid"), stmt("MZ_CELLS"), stmt("MZ_CELLS_CL"), stmt("MZ_SPOTS"), "this.R={MZ_CELLS,MZ_CELLS_CL,MZ_SPOTS}"].join("\n"), c);
  const { MZ_CELLS, MZ_CELLS_CL, MZ_SPOTS } = c.R, z = MZ_SPOTS.find((s) => s[0] === "mzZhen");
  assert.ok(z, "有 mzZhen");
  assert.equal(MZ_CELLS.length, 12); assert.equal(MZ_CELLS_CL.length, 12);
  const ov = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
  for (const [nm, cells] of [["一般版", MZ_CELLS], ["經典版", MZ_CELLS_CL]])
    cells.forEach((q, i) => assert.ok(!ov([z[1], z[2], z[3], z[4]], q), nm + " 第 " + (i + 1) + " 格被珍品熱區壓到：熱區 " + z.slice(1, 5) + "、格子 " + q.map((v) => Math.round(v))));
  /* 標籤（置中）也不能落在格子裡 */
  for (const [nm, cells] of [["一般版", MZ_CELLS], ["經典版", MZ_CELLS_CL]]) assert.ok(cells.every((q) => !(z[6] >= q[0] && z[6] <= q[2] && z[7] >= q[1] && z[7] <= q[3])), nm + "：珍品標籤錨點落在格子裡");
  /* 對照：原本的 [62,530,381,735] 會壓到經典版第 9～12 格 */
  assert.ok(MZ_CELLS_CL.some((q) => ov([62, 530, 381, 735], q)), "對照：舊熱區應該壓得到經典版的格子");
});

/* 最小假 DOM：只做 mzExitPlace 用到的東西 */
function el(cls) {
  const e = { parentElement: null, children: [], dataset: {}, isConnected: true,
    classList: { _s: new Set((cls || "").split(/\s+/).filter(Boolean)), contains(k) { return this._s.has(k) }, add(k) { this._s.add(k) }, remove(k) { this._s.delete(k) } },
    append(x) { if (x.parentElement) x.parentElement.children.splice(x.parentElement.children.indexOf(x), 1); x.parentElement = e; e.children.push(x) },
    remove() { if (e.parentElement) e.parentElement.children.splice(e.parentElement.children.indexOf(e), 1); e.parentElement = null },
    before(x) { const p = e.parentElement; if (x.parentElement) x.parentElement.children.splice(x.parentElement.children.indexOf(x), 1); x.parentElement = p; p.children.splice(p.children.indexOf(e), 0, x) },
    get previousElementSibling() { const p = e.parentElement; const i = p ? p.children.indexOf(e) : -1; return i > 0 ? p.children[i - 1] : null },
    get className() { return [...e.classList._s].join(" ") }, set className(v) { e.classList._s = new Set(String(v).split(/\s+/).filter(Boolean)) },
    querySelector(sel) { const want = sel.replace(":scope>", ""); const k = want.replace(/^\./, ""); return e.children.find((x) => x.classList.contains(k)) || null } };
  return e;
}
function setup() {
  const c = { exInN: 0 }; vm.createContext(c);
  vm.runInContext(fn("mzExitPlace") + "\nthis.mzExitPlace=mzExitPlace;this.exIn=()=>{this.exInN++}", c);
  c.document = { createElement: () => el("") };
  const view = el("view"), W = el("shp-page cq mz-wall"); view.append(W);
  return { c, view, W };
}

test("② 直式圖：出口搬到牆外上方一列；橫式圖：放回牆裡；牆外已有時牆裡新冒出來的拿掉", () => {
  const { c, view, W } = setup();
  const ex = el("shp-spot ex-spot"); W.append(ex);
  c.mzExitPlace(W);
  const row = W.previousElementSibling;
  assert.ok(row && row.classList.contains("mz-exrow"), "直式圖：牆前面多一列 .mz-exrow");
  assert.equal(ex.parentElement, row, "出口搬進那一列"); assert.ok(ex.classList.contains("mz-exout"));
  assert.equal(W.querySelector(":scope>.ex-spot"), null, "牆裡沒有出口了");
  /* 07w9 又在牆裡補一顆 */
  const ex2 = el("shp-spot ex-spot"); W.append(ex2); c.mzExitPlace(W);
  assert.equal(W.querySelector(":scope>.ex-spot"), null, "牆裡新冒出來的被拿掉"); assert.equal(row.children.length, 1, "牆外還是只有一顆");
  /* 轉成橫式圖 */
  W.dataset.scw = "l1610"; c.mzExitPlace(W);
  assert.equal(ex.parentElement, W, "橫式圖：出口放回牆裡"); assert.ok(!ex.classList.contains("mz-exout"));
  assert.equal(view.children.includes(row), false, "空的那一列拿掉"); assert.equal(c.exInN, 1, "放回牆裡後叫 07w9 exIn 重排一次");
  /* 再轉回直式 */
  W.dataset.scw = ""; c.mzExitPlace(W);
  assert.ok(W.previousElementSibling && W.previousElementSibling.classList.contains("mz-exrow") && ex.parentElement === W.previousElementSibling, "轉回直式又搬出去");
});

test("③ 07z4 掛上觀察：出口被加進牆裡、data-scw 改變時都會重排；CSS 讓牆外那顆照一般排版", () => {
  assert.match(SRC, /mzExitPlace\(W\);const mo=new MutationObserver\(/, "掛 07sw 之後先排一次再觀察");
  assert.match(SRC, /mo\.observe\(W,\{childList:true,attributes:true,attributeFilter:\["data-scw"\]\}\)/, "觀察子元素和 data-scw");
  assert.match(SRC, /\.mz-exrow>\.shp-spot\.ex-spot\.mz-exout\{position:relative!important;left:auto!important;top:auto!important;transform:none!important/, "牆外那顆不再用絕對定位");
});
