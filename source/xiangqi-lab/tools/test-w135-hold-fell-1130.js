/* W135 ①（P2，外部審核：襄陽、虎牢、壽州、揚州寫城破或出降，結算卻統一顯示「城守住了！」；11/30 iMac Claude 1）：
   守城局結算照史實：城最後沒守住的四場（weijin_21 襄陽之戰、nanbei_11 虎牢之戰、wudai_25 壽州之戰、yuan_17 揚州保衛戰）
   說「這一局你撐住了！史實上這座城最後還是沒守住」；其他守城局照舊「城守住了」；不是守城（有陣名）照舊「撐住了」。資料寫 fell:1 也認。
   用真的 data/canju/battles2.json 跑 07g-battle.js 的 battleFell／battleHoldOutro。
   用法 node --test xiangqi-lab/tools/test-w135-hold-fell-1130.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07g-battle.js"), "utf8").replace(/\r\n/g, "\n");
/* 網站根目錄：run-tests 的暫存配置在 xiangqi-lab/site（＝倉庫根目錄）；在倉庫裡直接跑就是倉庫根目錄 */
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json"))) || path.join(__dirname, "..", "site");
const B2 = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "battles2.json"), "utf8"));
const ALL = Object.values(B2.eras || {}).flat().filter((c) => c && c.id);
const by = (id) => ALL.find((c) => c.id === id);
function load() {
  const a = SRC.indexOf("const BT_FELL="), b = SRC.indexOf("function battleHold(v,k,i,c,B){"); assert.ok(a > 0 && b > a, "07g-battle.js 要有 BT_FELL…battleHoldOutro");
  const c = vm.createContext({}); vm.runInContext(SRC.slice(a, b) + "\nthis.F=battleFell;this.O=battleHoldOutro;", c); return c;
}
const FELL = ["weijin_21", "nanbei_11", "wudai_25", "yuan_17"];

test("〔混合〕四場城破的守城戰：結算照史實說沒守住，不說「城守住了」", () => {
  const c = load();
  for (const id of FELL) {
    const x = by(id); assert.ok(x, id + " 要在 battles2.json"); const wall = !(x.play && x.play.nm); assert.ok(wall, id + " 是守城局（沒有陣名）");
    const t = c.O(x, wall); assert.match(t, /史實上這座城最後還是沒守住/, id); assert.doesNotMatch(t, /城守住了/, id); assert.ok(t.startsWith(x.name + "・"), id);
  }
});

test("〔混合〕其他守城局照舊「城守住了」；不是守城照舊「撐住了」；資料寫 fell:1 也認", () => {
  const c = load(), yb = by("nanbei_4"); assert.ok(yb, "玉壁之戰在資料裡");
  assert.equal(c.O(yb, true), `${yb.name}・城守住了！${yb.lesson}。`);
  assert.equal(c.O(by("weijin_21"), false), `${by("weijin_21").name}・撐住了！${by("weijin_21").lesson}。`, "不是守城：照舊");
  assert.match(c.O(Object.assign({}, yb, { fell: 1 }), true), /史實上這座城最後還是沒守住/, "資料 fell:1");
  assert.equal(c.F(null), false);
});

test("〔原始碼〕守城局的 outro 交給 battleHoldOutro，不再寫死「城守住了」", () => {
  assert.match(SRC, /outro:battleHoldOutro\(c,wall\)\};/);
  assert.doesNotMatch(SRC, /outro:`\$\{c\.name\}・\$\{wall\?"城守住了"/);
});
