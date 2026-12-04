// W288①後續（#474 審查不擋第 3 點，12/05）：07g-battle.js battleEdge 裡的 typeof o.miss!=="number" 那一關沒有測試單獨鎖住。
// 帶 v:2 但 miss 不是數字（存成字串 "0"、"2"，或根本沒有 miss）的紀錄，要照原樣（回 0），不能被 JS 的 "0"<=0 這種隱性轉型當成「第一次就選對」或「失機」。
// 這裡用 vm 跑 07g-battle.js 真的 battleEdge（連同 battleKey），假 store 放存檔；再把 typeof 那一關拿掉跑一次，確認測試抓得到。
// 用法：node source/run-tests.js test-w288-miss-lock-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07g-battle.js"), "utf8").replace(/\r\n/g, "\n");
const grab = (s, re, name) => { const m = re.exec(s); assert.ok(m, "07g-battle.js 要有 " + name); return m[0] };
const KEY = grab(SRC, /\nconst battleKey=[^\n]*\n/, "battleKey");
const EDGE = grab(SRC, /\nfunction battleEdge\(c\)\{[^\n]*\n/, "battleEdge");
const GUARD = 'typeof o.miss!=="number"';
const C = { id: "han_3", flag: { opts: [] } }, ERA = "han";
const load = (code, rec) => {
  const mem = { battlePlan: { [ERA]: { [C.id]: rec } } };
  const x = vm.createContext({ BTL_Y_ON: true, battleNumKey: () => { throw new Error("BTL_Y_ON 時不該用到") }, store: { get: (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d } });
  vm.runInContext(KEY + code + ";this.f=battleEdge", x); return x.f;
};
/* miss 不是數字的紀錄（都帶 v:2，只有 typeof 那一關能擋） */
const BAD = [{ v: 2, at: 1 }, { v: 2, at: 1, miss: "0" }, { v: 2, at: 1, miss: "2" }, { v: 2, at: 1, miss: null }, { v: 2, at: 1, miss: [0] }, { v: 2, at: 1, miss: true }];
const fails = (f) => BAD.filter((r) => load(f, r)(C) !== 0).map((r) => JSON.stringify(r));

test("帶 v:2 但 miss 不是數字（沒有、字串、null、陣列、布林）：照原樣回 0", () => {
  assert.deepEqual(fails(EDGE), [], "這些紀錄不該加減");
});

test("對照組：帶 v:2、miss 是數字照 W202 規則（0＝+1、1＝0、2＝-1）", () => {
  assert.equal(load(EDGE, { v: 2, at: 1, miss: 0 })(C), 1);
  assert.equal(load(EDGE, { v: 2, at: 1, miss: 1 })(C), 0);
  assert.equal(load(EDGE, { v: 2, at: 1, miss: 2 })(C), -1);
});

test("改壞驗證：拿掉 typeof miss 那一關，上面的行為測試要抓得到", () => {
  assert.equal(EDGE.split(GUARD).length - 1, 1, "battleEdge 裡要剛好一個 " + GUARD);
  const bad = EDGE.replace("||" + GUARD, "");
  assert.notEqual(bad, EDGE, "替換沒有發生");
  assert.ok(!bad.includes(GUARD));
  console.log("改壞：把「||" + GUARD + "」拿掉 → " + /if\(!o\|\|[^)]*\)return 0;/.exec(bad)[0]);
  const f = fails(bad);
  console.log("改壞後被誤判加減的紀錄：" + f.join("、"));
  assert.ok(f.length > 0, "拿掉 typeof 那一關，行為測試應該要紅");
  assert.ok(f.includes(JSON.stringify(BAD[1])) && f.includes(JSON.stringify(BAD[2])), "字串 \"0\"／\"2\" 應該被隱性轉型當成數字");
  assert.equal(load(bad, BAD[1])(C), 1, "改壞後 miss:\"0\" 被當成第一次就選對");
});
