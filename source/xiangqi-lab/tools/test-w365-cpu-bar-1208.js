// 12/08 W365③：英文快速對局頁頂欄太擠（Duo 外螢幕 466×678）：左邊返回鈕「Back to the chess …」被截、中間「Quick game」擠成兩行。
// 原因：英文窄螢幕（07i18n 的 @media max-width:480px）返回鈕最多佔 40%，466 寬只有 182px，"‹Back to the chess town" 要 199px；
// 返回鈕吃掉位置後標題只剩 124px，「♟ Quick game」換成兩行。
// 修法：「回棋鎮」的英文縮成 "Back to town"。12/08 正式站實量：返回鈕 121px 不截、標題 185px 一行。
// 這裡檢查字典裡「回棋鎮」的英文夠短、快速對局的返回鈕仍用「回棋鎮」；含改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w365-cpu-bar-1208.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const I18N = fs.readFileSync(path.join(M, "07i18n.js"), "utf8");
const CPU = fs.readFileSync(path.join(M, "08b-cpugame.js"), "utf8");

/* 從字典原始碼取「回棋鎮」的英文；找不到或不只一筆都算錯 */
function enOf(src) {
  const key = "\"回棋鎮\":\"";
  const i = src.indexOf(key);
  if (i < 0) throw Error("字典裡找不到「回棋鎮」");
  if (src.indexOf(key, i + 1) >= 0) throw Error("字典裡「回棋鎮」不只一筆");
  const j = src.indexOf("\"", i + key.length);
  return src.slice(i + key.length, j);
}
/* 466 寬時返回鈕最多 182px（40%），扣掉「‹」與左右內距約 40px，16px 字大約 9px 一個字母：14 個字以內放得下 */
const MAX = 14;
function check(src) {
  const en = enOf(src);
  assert.ok(en.length > 0, "「回棋鎮」的英文是空的");
  assert.ok(en.length <= MAX, "「回棋鎮」的英文 \"" + en + "\" 有 " + en.length + " 個字，超過 " + MAX + "，466 寬會被截");
  return en;
}

/* W365④（#612 審查不擋）：14 字是照「466 寬返回鈕最多 40%、16px 字」估的，不是量版面。
   這裡補驗估算的前提還在：07i18n 英文窄螢幕那條 #back 規則仍是 max-width:40%、沒有另設字級。前提變了就要重新實量、改 MAX。
   「標題一行」沒辦法用靜態檢查證明，只在 PR #612 預覽站 466×678 實量過（標題寬 182px、高 21px；檔頭寫的 185px 是 12/08 正式站另一次實量，兩次量的不是同一個環境）；這支測試不宣稱驗到。 */
const BACK_RULE = "@media (max-width:480px){html[lang=en] #back{";
function premise(src) {
  const i = src.indexOf(BACK_RULE);
  if (i < 0) throw Error("07i18n 找不到英文窄螢幕 #back 規則：估算前提變了，要重新實量");
  if (src.indexOf(BACK_RULE, i + 1) >= 0) throw Error("07i18n 英文窄螢幕 #back 規則不只一條：要重新實量");
  const body = src.slice(i + BACK_RULE.length, src.indexOf("}", i + BACK_RULE.length));
  if (!/(?:^|;)max-width:40%(?:;|$)/.test(body)) throw Error("#back 最大寬度不再是 40%：估算前提變了，要重新實量、改 MAX");
  if (/font-size/.test(body)) throw Error("#back 另設了字級：估算前提變了，要重新實量、改 MAX");
  return body;
}

test("字典裡「回棋鎮」的英文在 14 個字以內（字數估算，不是量版面）", () => {
  assert.equal(check(I18N), "Back to town");
});

test("字數估算的前提還在：英文窄螢幕 #back 最多 40% 寬、沒有另設字級", () => {
  let body;
  assert.doesNotThrow(() => { body = premise(I18N) }, "英文窄螢幕 #back 規則不在、不只一條、寬度改了或另設字級");
  assert.match(body, /(?:^|;)max-width:40%(?:;|$)/);
  assert.doesNotMatch(body, /font-size/);
});

test("改壞驗證：#back 最大寬度改掉、或另設字級，前提檢查要抓到", () => {
  const narrow = I18N.replace(BACK_RULE + "display:block;max-width:40%;", BACK_RULE + "display:block;max-width:30%;");
  assert.notEqual(narrow, I18N, "改壞沒改到");
  assert.throws(() => premise(narrow), /不再是 40%/);
  const big = I18N.replace(BACK_RULE + "display:block;", BACK_RULE + "display:block;font-size:20px;");
  assert.notEqual(big, I18N, "改壞沒改到");
  assert.throws(() => premise(big), /另設了字級/);
});

test("快速對局從首頁進來，返回鈕仍寫「回棋鎮」（字典才翻得到）", () => {
  assert.ok(CPU.indexOf("hb.innerHTML=\"<b>‹</b>回棋鎮\"") >= 0, "08b-cpugame.js 的返回鈕不再寫「回棋鎮」");
});

test("改壞驗證：換回舊的長英文要被抓到", () => {
  const bad = I18N.replace("\"回棋鎮\":\"Back to town\"", "\"回棋鎮\":\"Back to the chess town\"");
  assert.notEqual(bad, I18N, "改壞沒改到");
  assert.throws(() => check(bad), /超過/);
});

test("改壞驗證：字典裡出現兩筆「回棋鎮」要被抓到", () => {
  const bad = I18N.replace("\"回棋鎮\":\"Back to town\"", "\"回棋鎮\":\"Back to town\",\"回棋鎮\":\"Back to the chess town\"");
  assert.throws(() => enOf(bad), /不只一筆/);
});
