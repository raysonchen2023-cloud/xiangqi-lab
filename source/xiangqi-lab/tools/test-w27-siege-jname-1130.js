// W27（11/30）：星門圍城（journey bh:gs<n>、困難版 bh:gs<n>h）未下完的提示，棋局名稱不能寫成「黑洞・星樞棋局」
// 用法：node --test source/xiangqi-lab/tools/test-w27-siege-jname-1130.js（或 node source/run-tests.js test-w27-siege-jname-1130.js）
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const S = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07-legend.js"), "utf8").replace(/\r\n/g, "\n");
const i = S.indexOf("function jName(j)"), j = S.indexOf("\nfunction ", i + 10);
assert.ok(i >= 0 && j > i, "找不到 jName");
const mk = (SG2G) => new Function("SG2G", "gxGet", "battleCardJ", "JCHAR", "INN", "SECRETS", S.slice(i, j) + ";return jName")(SG2G, () => null, () => null, {}, [], []);

test("〔行為〕星門圍城 bh:gs<n> 叫「星門圍城・關名」，關名用 SG2G.nameOf（跟圍城結算同一套）", () => {
  const jName = mk({ nameOf: (n) => "關" + n });
  assert.equal(jName("bh:gs32"), "星門圍城・關32");
  assert.equal(jName("bh:gs5h"), "星門圍城・關5", "困難版 bh:gs<n>h 也是星門圍城");
});
test("〔行為〕SG2G 還沒載入時退回「第 n 關」，不會丟錯、也不叫黑洞", () => {
  const jName = mk(undefined);
  assert.equal(jName("bh:gs7"), "星門圍城・第 7 關");
});
test("〔行為〕其他黑洞棋局照舊叫「黑洞・星樞棋局」，其他種類不受影響", () => {
  const jName = mk({ nameOf: (n) => "關" + n });
  assert.equal(jName("bh:1"), "黑洞・星樞棋局");
  assert.equal(jName("bh:x"), "黑洞・星樞棋局");
  assert.equal(jName(null), "石桌往事");
  assert.equal(jName("park"), "園子");
});
