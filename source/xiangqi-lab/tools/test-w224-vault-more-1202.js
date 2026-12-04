/* W224（12/2）迷宮密室再補兩種情境（#263 第四輪審查的選做建議）：m/07z9m-vault.js
   用 vm 跑真的程式（m.html 裡全部 07z9m-*，照 test-jh-maze-vault-1127.js 的載入法），存檔、修為用假的。
   1. 開完自己那一派的門之後，再去撞別派的門，要照樣擋住（12 組有順序的配對全測；撞 2 次、重建格子後再撞、新開一局再撞）。
   2. 三派都拿到鑰匙時，第四派的門照樣擋住（四派輪流當第四派；三派只拿鑰匙、三派都開過門兩種都測）。
   「改壞驗證」：同一組檢查拿去跑改壞的程式（開過自己的門後別派也開、拿到三把鑰匙就全開），一定要抓得到。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), M = path.join(ROOT, "xiangqi-db", "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8");
const HTML = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m.html"), "utf8");
const FILES = [...HTML.matchAll(/^\/\/#include m\/(07z9m-[\w-]+\.js)$/gm)].map((m) => m[1]);
const VSIDS = ["central", "elephant", "horse", "pawn"];

function load(patch = {}) {
  const mem = {};
  const c = {
    store: { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } },
    jhL: (zh) => zh, esc: (s) => String(s), addXP: () => {}, xqFlag: () => true, vibrate: () => {}, jhGo: () => {}, jhHallPc: () => "",
    document: { getElementById: () => ({}), createElement: () => ({ style: {}, dataset: {}, classList: { add() {} }, setAttribute() {}, addEventListener() {} }), head: { append() {} }, body: { append() {} } },
    setTimeout: () => 0, clearTimeout: () => {}, addEventListener: () => {}, removeEventListener: () => {},
    Image: function () { return { dataset: {} } }, Math, JSON, Set, Map, Number, String, Array, Object, Float32Array,
    cjDay: () => "2026-12-02", toast: () => {}, closeSheet() {}, sheet: () => {}, cjXMode: (id) => ({ orig: id }), Jianghu: () => ({}), JH_W: 3024, JH_H: 1340,
  };
  c.window = c; c.window.matchMedia = () => ({ matches: false }); c.location = { href: "http://x/index.html#/", hash: "#/" };
  vm.createContext(c);
  for (const f of FILES) vm.runInContext(patch[f] ? patch[f](rd(f)) : rd(f), c);
  return c;
}
/* 開一局第二層，玩家站在密室門左邊（7,2），清掉守衛 */
function atDoor(c, sid) { const S = c.jhMzNew(c.jhMzLvN(sid, 2)); S.guards = []; S.player = { x: 7, y: 2, face: 1 }; return S }
const cell = (S, x, y) => (S.grid[y] || [])[x];
/* 朝 sid 的銅鎖門撞：要擋住（bump）、格子還是 N、人沒動、sid 沒被記成開過 */
function blocked(c, X, sid) {
  X.player = { x: 7, y: 2, face: 1 }; X.guards = []; const r = c.jhMzStep(X, 1, 0);
  return r.ev === "bump" && cell(X, 8, 2) === "N" && X.player.x === 7 && !c.jhMzVaultOf(sid).open;
}
/* 撞 2 次、重建格子後再撞、新開一局再撞，每次都要擋住 */
function staysShut(c, sid) {
  const X = atDoor(c, sid); if (!blocked(c, X, sid) || !blocked(c, X, sid)) return false;
  c.jhMzReset(X, false); if (!blocked(c, X, sid)) return false;
  c.jhMzReset(X, true); if (!blocked(c, X, sid)) return false;
  return blocked(c, atDoor(c, sid), sid);
}
/* 情境 1：拿 own 的鑰匙、開了 own 的門（走進去），再去撞 other 的門 */
function chkOwnOpenedOtherShut(c, own, other) {
  c.jhMzVaultGive(own); const S = atDoor(c, own); if (c.jhMzStep(S, 1, 0).ev !== "secret" || cell(S, 8, 2) !== ".") return false;
  c.jhMzStep(S, 1, 0); if (S.player.x !== 8 || !c.jhMzVaultOf(own).open) return false;
  if (!staysShut(c, other)) return false;
  return cell(atDoor(c, own), 8, 2) === ".";   /* 自己那一派照樣開著 */
}
/* 情境 2：除了 fourth 以外三派都拿到鑰匙（openAll＝三派的門也都開過），fourth 的門照樣擋住 */
function chkThreeKeysFourthShut(c, fourth, openAll) {
  const three = VSIDS.filter((s) => s !== fourth);
  for (const s of three) if (!c.jhMzVaultGive(s)) return false;
  if (openAll) for (const s of three) if (c.jhMzStep(atDoor(c, s), 1, 0).ev !== "secret") return false;
  const rec = c.jhMzVaultGet(); if (Object.keys(rec).filter((k) => rec[k] && rec[k].got).sort().join() !== [...three].sort().join()) return false;
  if (!staysShut(c, fourth)) return false;
  for (const s of three) { const X = atDoor(c, s); if (openAll ? cell(X, 8, 2) !== "." : c.jhMzStep(X, 1, 0).ev !== "secret") return false }   /* 三派自己的門照樣打得開 */
  return true;
}

test("開完自己那一派的門之後，再去撞別派的門照樣擋住（12 組有順序的配對；撞 2 次、重建格子、新開一局都擋）", () => {
  for (const own of VSIDS) for (const other of VSIDS) if (own !== other) assert.ok(chkOwnOpenedOtherShut(load(), own, other), own + " 開過後 " + other + " 要擋住");
});

test("三派都拿到鑰匙時，第四派的門照樣擋住（四派輪流當第四派；只拿鑰匙、三派門都開過兩種）", () => {
  for (const fourth of VSIDS) for (const openAll of [false, true]) assert.ok(chkThreeKeysFourthShut(load(), fourth, openAll), fourth + (openAll ? "（三派都開過）" : "（三派只拿鑰匙）") + " 要擋住");
});

test("改壞驗證：開過自己的門後別派也開、拿到三把鑰匙就全開，上面的檢查都要抓得到", () => {
  const HEAD = "const m = jhMzVaultOf(S.lv.sid);\n    /* ev 不用";
  const P = (to) => ({ "07z9m-vault.js": (s) => { assert.ok(s.includes(HEAD), "改壞點不存在"); return s.replace(HEAD, to + "\n    /* ev 不用") } });
  const OPENED = P("const m = Object.values(jhMzVaultGet()).some((o) => o && o.open) ? { open: 1 } : jhMzVaultOf(S.lv.sid);");
  const THREE = P("const m = Object.values(jhMzVaultGet()).filter((o) => o && o.got).length >= 3 ? { got: 1 } : jhMzVaultOf(S.lv.sid);");
  for (const own of VSIDS) for (const other of VSIDS) if (own !== other) assert.equal(chkOwnOpenedOtherShut(load(OPENED), own, other), false, "開過自己的門後別派也開：" + own + "→" + other);
  for (const fourth of VSIDS) for (const openAll of [false, true]) assert.equal(chkThreeKeysFourthShut(load(THREE), fourth, openAll), false, "拿到三把就全開：" + fourth);
  /* 對照：改壞版不影響「只拿一把、沒開門」的普通情況（證明抓到的是這兩種情境本身） */
  { const c = load(THREE); c.jhMzVaultGive("central"); assert.ok(staysShut(c, "elephant"), "拿到三把就全開：只拿一把時照樣擋") }
  { const c = load(OPENED); c.jhMzVaultGive("central"); assert.ok(staysShut(c, "elephant"), "開過就全開：還沒開門時照樣擋") }
});
