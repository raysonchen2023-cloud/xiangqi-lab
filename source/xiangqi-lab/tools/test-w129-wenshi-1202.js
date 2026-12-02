// W129（P3，11/28 考據 output/a11y/W137_W129_戰史文史考據_1128.md）文史：
// ① 北周載入卡 ld05 名句照《周書・武帝紀》原文作「帝制象經成」（不是「帝製」）；
// ② 唐代學習頁「前院老樹」補《太平廣記》「係四方」異文；魏晉那句不再讓人以為《象經》就是今天的象棋。
// 開發者 12/02 選單：「現在做，合進下一版」。英文字典「帝制象經成，集百僚講說。」的 key Windows Claude 2 已在正本補好。
// 用法：node --test xiangqi-lab/tools/test-w129-wenshi-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");

test("北周載入卡 ld05：名句照《周書》作「帝制象經成」，跟 06-cpu 的名句一致", () => {
  const s = rd("09b-preload.js");
  assert.ok(s.includes('"北周・武帝制《象經》","帝制象經成，集百僚講說。","《周書・武帝紀》"'));
  assert.ok(!s.includes("帝製象經成"), "舊字「製」不見了");
  assert.ok(rd("06-cpu.js").includes("帝制象經成，集百僚講說。"), "06-cpu 本來就是「制」");
});
test("唐代前院老樹：「擊四方」註明《太平廣記》作「係」；魏晉前院老樹說《象經》跟今天的象棋不一樣", () => {
  const s = rd("07w6b-scenedata.js");
  assert.ok(s.includes("《玄怪錄》〈岑順〉裡有「天馬斜飛度三止，上將橫行擊四方」兩句（《太平廣記》收錄時「擊」作「係」）"));
  assert.ok(s.includes("史書明確記載的第一部象戲專書《象經》，不過那種棋跟今天的象棋不一樣。"));
  assert.ok(!s.includes("要等到南北朝，北周武帝才寫出象戲專書《象經》。"), "舊說法不見了");
});
