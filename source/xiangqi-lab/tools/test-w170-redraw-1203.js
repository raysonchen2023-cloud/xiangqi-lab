/* 12/3 W170 補：解完發帖後茶單頁還開著，900、2600 毫秒那兩拍重畫借勢帖小卡（#385 預驗小觀察：發帖後茶單卡沒馬上變）。
   載入方式照 test-w170-teawind-1202.js（07sfz-teawind.js 整支在 vm 跑；jhWind、OSC 用真的程式）。這支另開新檔，不改既有測試。
   最後一項是改壞驗證：拿掉重畫那一段，檢查要紅（原版當對照組要綠）。
   用法：node source/run-tests.js test-w170-redraw-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07sfz-teawind.js"), JH = rd("xiangqi-db/m/07z9b-jianghu.js"), OS = rd("xiangqi-db/m/07z9-school.js"), HTML = rd("xiangqi-db/m.html");
const between = (src, a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i + 1); assert.ok(i >= 0 && k > i, "找不到 " + a); return src.slice(i, k) };
const WIND = between(JH, "const JH_WIND=", "/* 進長卷時提示一次");
const KICK = between(JH, "const JH_KICK=", "function jhKickGet(");
const OSCSRC = OS.slice(OS.indexOf("const OSC=(()=>{"), OS.indexOf("/* ===== END osc-core"));
const J = (x) => JSON.parse(JSON.stringify(x));
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const H = 36e5, DAY = "2026-12-02", T0 = new Date(2026, 11, 2, 10, 0).getTime();   /* 早上 10 點：cjDay 照早上 4 點換日，還是 12/2 */
/* 跟 07c-canju.js 的 cjDay 同一個算法（早上 4 點換日） */
const cjDay = (t) => { const d = new Date((t == null ? Date.now() : t) - 4 * H); return ymd(d) };

function load(o = {}, src = SRC) {
  const mem = Object.assign({}, J(o.store || {})), calls = { toast: [], use: 0, info: 0, listen: [], xp: [], timers: [] };
  const loc = { _h: o.hash || "#/", get hash() { return this._h }, set hash(v) { this._h = v } };
  const NOW = o.now || T0;
  class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW) } static now() { return NOW } }   /* 時間固定在 o.now（不看跑測試的那台電腦現在幾點） */
  const c = {
    location: loc, Math, JSON, Date: FD, Number, String, Object, Array, Promise, Set, RegExp,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), vibrate() {}, esc: (s) => String(s),
    setTimeout: (f, ms) => { calls.timers.push([f, ms]); return 0 },
    cjDay: (t) => cjDay(t == null ? NOW : t),
    i18nLang: () => (o.en ? "en" : "zh"),
    addEventListener: (t, f) => calls.listen.push([t, f]),
    /* 07-legend.js 的 hintInfo／useHint（假的）：今天剩 left 顆、庫存 bonus 顆；useHint 照原本的順序扣 */
    hintInfo: () => { calls.info++; return { L: 12, per: 2, left: mem.hLeft == null ? 0 : mem.hLeft, bonus: mem.hBonus || 0, full: false } },
    useHint: () => { calls.use++; if ((mem.hLeft || 0) > 0) { mem.hLeft--; return { full: false } } if ((mem.hBonus || 0) > 0) { mem.hBonus--; return { full: false } } calls.toast.push("今天的提示棋用完了"); return null },
    addXP: (n, why, key) => calls.xp.push([n, key]),
    JOURNEY_KEYS: ["xp", "secrets"], JK: new Set(["xp", "secrets"]),
  };
  vm.createContext(c);
  vm.runInContext(OSCSRC + ";this.OSC=OSC;\nconst jhL=(a,b)=>a;const jhSch=id=>OSC.SCH.find(s=>s.id===id);\n" + WIND + "\n" + KICK + "\n" + src, c);
  return { c, mem, calls, loc, G: (n) => vm.runInContext(n, c) };
}
/* 只重跑包一層的那幾行（整支重跑會因為 const 重複宣告直接報錯）：檢查「只包一次」 */
const rewrap = (src) => { const i = src.indexOf("let TW_H0=null;"), k = src.indexOf("/* 開局吐司", i); return i < 0 || k < 0 ? "" : src.slice(i + "let TW_H0=null;".length, k) };
/* 今天茶單：一壺（pot）的狀態 */
const cjWith = (st, res, at, day = DAY) => ({ day, list: [{ slot: "sip", id: "a", st: "done" }, { slot: "cup", id: "b", st: "done" }, { slot: "pot", id: "P1", st, ...(res ? { res } : {}) }], solved: at ? { P1: { at, p: 0, a: res && res.a ? 1 : 0 } } : {} });
const mstOf = (c, sid) => J(c.OSC.MST.find((m) => m.sid === sid));


function check(src = SRC) {
  const A = load({ store: { cj: cjWith("done", { p: 0, a: 0 }, T0) }, now: T0 }, src);
  let deco = [];
  A.c.document = { querySelector: (q) => (q === ".cj-wrap" ? {} : null) };
  A.c.twDeco = (v) => deco.push(v);
  A.c.twCardNote = () => {};
  assert.ok(A.c.twAfterSolve(), "發了帖");
  const tms = A.calls.timers.filter(([, ms]) => ms === 900 || ms === 2600); assert.equal(tms.length, 2, "排了兩拍");
  tms.forEach(([f]) => f()); assert.equal(deco.length, 2, "兩拍都重畫茶單頁"); assert.equal(deco[0], A.c.document);
  const B = load({ store: { cj: cjWith("done", { p: 0, a: 0 }, T0) }, now: T0 }, src);
  let n = 0; B.c.document = { querySelector: () => null }; B.c.twDeco = () => n++; B.c.twCardNote = () => {};
  B.c.twAfterSolve(); B.calls.timers.filter(([, ms]) => ms === 900 || ms === 2600).forEach(([f]) => f());
  assert.equal(n, 0, "茶單頁不在就不畫");
}
test("解完發帖後茶單頁還開著：900、2600 毫秒那兩拍重畫借勢帖小卡；茶單頁不在就不畫", () => check());
test("改壞驗證：拿掉重畫那一段，檢查要紅；原版當對照組要綠", () => {
  const cut = 'try{if(typeof document!=="undefined"&&document&&document.querySelector(".cj-wrap"))twDeco(document)}catch(e){}';
  const bad = SRC.replace(cut, "");
  assert.notEqual(bad, SRC, "改壞有套上"); console.log("改壞：拿掉 twDeco 重畫；對照組＝原版");
  assert.throws(() => check(bad), /兩拍都重畫茶單頁/);
  check();
});
