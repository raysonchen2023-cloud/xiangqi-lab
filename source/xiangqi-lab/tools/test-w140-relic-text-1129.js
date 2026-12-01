// W140（11/28 iMac Claude 1 考據，output/a11y/W140_珍品考據_1128.md）：珍品與地名說明的史實修正，鎖住不要改回去。
// ① 隋五銖：隋文帝 581 年一即位就鑄新五銖，589 年才統一南北（原文寫「統一南北後」才鑄，時間順序反了）；
// ② 富春山居圖：火殉在清順治七年（1650），不是「明末」；③ 趙州橋：大拱兩肩各開兩個小拱（共四個），不是含糊的「兩邊開了小拱」。
// 用法：node --test xiangqi-lab/tools/test-w140-relic-text-1129.js
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
/* 網站根目錄：run-tests.js 的擺法是 xiangqi-lab/site，直接在倉庫裡跑就是倉庫根目錄 */
const ROOT = [path.join(__dirname, "..", "site"), path.join(__dirname, "../../..")].find((d) => fs.existsSync(path.join(d, "data", "relics", "relics.json")));
assert.ok(ROOT, "找不到網站的 data/relics/relics.json");
const R = JSON.parse(fs.readFileSync(path.join(ROOT, "data/relics/relics.json"), "utf8"));
const P = JSON.parse(fs.readFileSync(path.join(ROOT, "data/eramap/places.json"), "utf8"));
const all = [];
(function walk(o) { if (Array.isArray(o)) o.forEach(walk); else if (o && typeof o === "object") { if (o.id) all.push(o); Object.values(o).forEach(walk) } })(R);
const find = (id) => { const r = all.find((x) => x.id === id); assert.ok(r, "找不到珍品 " + id); return r };

test("① 隋五銖：寫明 581 年即位就鑄、589 年統一南北，不再說統一後才鑄", () => {
  const r = find("sui_wuzhu");
  assert.match(r.desc, /581/); assert.match(r.desc, /589/);
  for (const t of [r.desc, r.bridge]) assert.doesNotMatch(t, /^隋文帝統一南北後/);
});
test("② 富春山居圖：火燒在清順治七年（1650），沒有「明末」", () => {
  const r = find("yuan_fuchun");
  assert.match(r.desc, /1650/); assert.doesNotMatch(r.desc, /明末/);
});
test("③ 趙州橋地名說明：大拱兩肩各開兩個小拱", () => {
  assert.ok(P.sui && P.sui["趙州橋"], "places.json 的 sui 底下要有趙州橋"); assert.match(P.sui["趙州橋"], /兩肩各開兩個小拱/);
});
