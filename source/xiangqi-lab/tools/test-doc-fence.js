// 12/23：App 內說明文件的程式區塊收尾要留著（驗收 iOS 建置 28 發現：隱私說明後半變成原始碼，露出 ##、**，右邊被切掉）。
// 用法：node --test xiangqi-lab/tools/test-doc-fence.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const G = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07gc-native.js"), "utf8").replace(/\r\n/g, "\n");
const clean = (() => {
  const i = G.indexOf("const XQDOC_DROP="), j = G.indexOf('try{if(typeof xqDocVar==="function"&&!xqDocVar.__gcn)', i);
  assert.ok(i >= 0 && j > i, "切不到 xqDocClean");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(G.slice(i, j) + ";this.f=xqDocClean", ctx); return ctx.f;
})();
const DOCS = [path.join(ROOT, "../data/docs"), path.join(ROOT, "xiangqi-db/art/docs")].find(d => fs.existsSync(d));
const fences = s => s.split("\n").filter(l => /^\s*```/.test(l)).length;

test("說明文件清理後，每份的程式區塊開頭和收尾一樣多，後面的標題不會變成原始碼", () => {
  assert.ok(DOCS, "找不到說明文件資料夾");
  let withFence = 0;
  for (const f of fs.readdirSync(DOCS).filter(f => f.endsWith(".md"))) {
    const raw = fs.readFileSync(path.join(DOCS, f), "utf8").replace(/\r\n/g, "\n");
    if (!fences(raw)) continue;
    withFence++;
    assert.equal(fences(clean(raw)), fences(raw), f + " 的程式區塊收尾被清掉了");
  }
  assert.ok(withFence >= 1, "一份有程式區塊的文件都沒檢查到");
});

test("清理照舊會丟掉被拿光字的空殼行，正常程式區塊原樣留下", () => {
  assert.equal(clean("```json\n{\"a\":1}\n```\n## 標題"), "```json\n{\"a\":1}\n```\n## 標題");
  assert.equal(clean("- 主要自動測試：`xiangqi-lab/tools/test-asian-rules.js`（30 項）。"), "");
});
