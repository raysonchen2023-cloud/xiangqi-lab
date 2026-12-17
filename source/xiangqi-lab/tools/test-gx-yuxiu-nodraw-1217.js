// 12/17 W479（玩法盤查 PA008）：玉宿・殘星局三局都要贏，題池不能抽到古譜校錯「有救」題（紅方最好只能和）
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07gx-galaxy.js"), "utf8");
const SET = JSON.parse(fs.readFileSync(path.join(ROOT, "xiangqi-lab/site/data/canju/canju-set.json"), "utf8"));
function pickFn() {
  const i = SRC.indexOf("async function gxCanjuPick("), j = SRC.indexOf("\n/* ", i);
  const ctx = { fetch: async () => ({ json: async () => SET }), Math, out: null };
  vm.createContext(ctx);
  vm.runInContext(SRC.slice(i, j) + "\nthis.gxCanjuPick=gxCanjuPick;", ctx);
  return ctx.gxCanjuPick;
}
test("題庫裡真的有「有救」題（不然這支測不出東西）", () => {
  const n = SET.items.filter((x) => x.side === "r" && x.fixKind === "有救").length;
  assert.ok(n >= 1, "有救題 " + n);
});
test("第 13～18 級抽 400 輪，一次都不抽到「有救」題；其他題照常抽得到", async () => {
  const pick = pickFn(), bad = new Set(SET.items.filter((x) => x.fixKind === "有救").map((x) => x.id)), seen = new Set();
  for (const lv of [13, 15, 18]) for (let k = 0; k < 400; k++) {
    const L = await pick(lv);
    assert.equal(L.length, 3);
    for (const it of L) { assert.ok(!bad.has(it.id), lv + " 級抽到有救題 " + it.id); seen.add(it.id) }
  }
  assert.ok(seen.size > 100, "抽到的題種類太少 " + seen.size);
});
