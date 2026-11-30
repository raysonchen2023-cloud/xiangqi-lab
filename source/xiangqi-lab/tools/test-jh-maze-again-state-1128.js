/* W225（W195 審查時順便發現）：地底迷宮「再走一次」用 Object.assign(S, jhMzNew(…)) 接新一趟，jhMzNew 沒寫到的欄位會留著上一趟的值。
   這次在 jhMzNew 明寫各派機關的初值：hintOn、caughtBy、mudIn（中炮二層水窪）、mir（拐角二層銅鏡）、dropN（對面笑二層落幕）、gateN（宮頂二層墨閘）、flare（同心二層火星）。
   例如 flare：新一趟回合從 0 起算，上一趟留下的 flare.at（例如第 40 回合）會讓火星一路亮到第 42 回合。
   ① 行為：每個欄位先弄髒，再照畫面的寫法「再走一次」，要回到初值。
   ② 通用守門：掃 07z9m-*.js 裡所有寫進 S 的欄位，每一個都要在 jhMzNew 的初值、jhMzReset 裡，或在下面寫明的例外清單（另有地方重設）裡；以後新增的機關忘了寫初值就紅。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const D = path.join(ROOT, "xiangqi-db", "m");
const SRC = fs.readFileSync(path.join(D, "07z9m-maze.js"), "utf8").replace(/\r\n/g, "\n");
function load() {
  const mem = {}, c = {
    store: { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } },
    jhL: (zh) => zh, esc: (s) => String(s), addXP: () => {}, xqFlag: () => true, Math, JSON, Set, Map, Number, String, Array, Object, Float32Array,
  };
  Object.defineProperty(c, "location", { get: () => ({ hash: "#/jianghu/maze" }) });
  vm.createContext(c); vm.runInContext(SRC, c); return c;
}
const again = (c, S, LV, clear) => Object.assign(S, c.jhMzNew(LV, clear, c.jhMzPtrGet(LV)));
const INIT = { hintUsed: false, hintOn: null, caughtBy: null, mudIn: 0, mir: null, dropN: 0, gateN: 0, flare: null };

test("「再走一次」的寫法還是 Object.assign(S, jhMzNew(…))（這裡重播的就是這條路）", () => {
  assert.match(SRC, /o\.querySelector\('\[data-a="again"\]'\)\.onclick=\(\)=>\{shut\(o\);const n2=jhMzNew\(LV,R\.G\.clear,jhMzPtrGet\(LV\)\);Object\.assign\(S,n2\);/);
});

test("W225：各派機關的狀態弄髒後再走一次，都回到初值（火星、銅鏡、水窪、落幕、墨閘、被誰逮到、提示亮著哪一題）", () => {
  const c = load(), S = c.jhMzNew("central", 0);
  Object.assign(S, { hintUsed: true, hintOn: "door", caughtBy: { x: 1 }, mudIn: 1, mir: { "3,4": 2 }, dropN: 3, gateN: 2, flare: { x: 2, y: 3, at: 40 } });
  again(c, S, "central", 1);
  for (const [k, v] of Object.entries(INIT)) assert.deepEqual(S[k], v, k + " 沒有回到初值");
  assert.equal(S.turn, 0);
  assert.ok(!(S.flare && S.turn <= S.flare.at + 2), "同心二層的火星判斷（S.flare&&S.turn<=S.flare.at+2）在新一趟不會亮");
});

test("通用守門：07z9m-*.js 寫進 S 的欄位都有初值（jhMzNew、jhMzReset），或寫明另有地方重設", () => {
  const i = SRC.indexOf("function jhMzNew("), lit = SRC.slice(i, SRC.indexOf("jhMzReset(S,true);return S}", i));
  const NEW = new Set([...lit.matchAll(/[{,]\s*([A-Za-z_]\w*)\s*:/g)].map((m) => m[1]).concat(["lv", "sid", "bag"]));
  for (const m of lit.matchAll(/\bS\.([A-Za-z_]\w*)\s*=(?!=)/g)) NEW.add(m[1]);   /* jhMzNew 裡另外設的（S.base） */
  const RS = SRC.slice(SRC.indexOf("function jhMzReset("), SRC.indexOf("function jhMzOpenDoor("));
  const RESET = new Set([...RS.matchAll(/\bS\.([A-Za-z_]\w*)\s*=(?!=)/g)].map((m) => m[1]));
  /* 例外：另有地方在新一趟重設，寫明理由。新增例外要附理由 */
  const ELSEWHERE = {
    hBump: "07z9m-lore 包了 jhMzReset：全新開局（full）時 S.hBump={}",
    hOpen: "07z9m-lore 包了 jhMzReset：全新開局（full）時 S.hOpen=[]",
    drum3: "W196（#268）在 07z9m-screen3 處理石鼓",
  };
  const LORE = fs.readFileSync(path.join(D, "07z9m-lore.js"), "utf8");
  assert.match(LORE, /if\(full\)\{S\.hBump=\{\};S\.hOpen=\[\]\}/, "lore 的重設還在（不在就不能列例外）");
  const bad = [];
  for (const f of fs.readdirSync(D).filter((f) => /^07z9m-.*\.js$/.test(f))) {
    const t = fs.readFileSync(path.join(D, f), "utf8");
    for (const m of t.matchAll(/\bS\.([A-Za-z_]\w*)\s*(?:=(?!=)|\+\+|\+=|-=|\|\|\()/g)) {
      const k = m[1]; if (NEW.has(k) || RESET.has(k) || k in ELSEWHERE) continue; bad.push(f + "：S." + k);
    }
  }
  assert.deepEqual([...new Set(bad)], [], "這些欄位「再走一次」時會留著上一趟的值，請在 jhMzNew 寫初值");
  for (const k of Object.keys(INIT)) assert.ok(NEW.has(k), k + " 要寫在 jhMzNew 的初值裡");
});
