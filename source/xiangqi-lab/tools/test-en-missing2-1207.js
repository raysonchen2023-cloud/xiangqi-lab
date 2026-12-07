// 12/07 英文漏翻盤查第二輪（開發者：「我看有些還沒翻成英文，請盤查」；選單「修這 70 條，再補查彈窗、對局中」）：
//   iMac Claude 1 在 iOS 模擬器（測試房）逐頁點按鈕，收彈窗、選單、讀屏名稱裡的中文；另外發現「複製棋譜／連結／成績」是系統原生 prompt，
//   原生對話框不在網頁裡，開機掃描和 MutationObserver 都換不到，英文模式照樣跳中文標題。
//   修法：m/07i18n.js 補字典與句型，新增 i18nUi()（英文模式先照字典翻）；6 處 prompt 改成先過 i18nUi。
// 檢查：① 盤查到的字串用 07i18n 純函式區實跑都翻得出、沒有中文；② m/*.js 裡帶中文字串的 prompt／confirm／alert 都先過 i18nUi，
//   而且 i18nUi 實跑：英文回英文、中文原樣、翻不出原樣；③ 改壞驗證。
// 不開瀏覽器。用法 node source/run-tests.js test-en-missing2-1207.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const MD = path.join(__dirname, "../../xiangqi-db/m");
const M = p => fs.readFileSync(path.join(MD, p), "utf8").replace(/\r\n/g, "\n");
const I = M("07i18n.js"), CJK = /[㐀-鿿]/;
function pure(src) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx); return ctx.R.i18nText;
}
/* 模擬器畫面上的原文 → 期望英文（只用內建字典與句型，不靠 CDN 的外掛字典） */
const CASES = [
  ["體力 26", "Stamina 26"], ["靈力 50", "Spirit 50"], ["攻擊力 30", "Attack 30"], ["防禦力 14", "Defense 14"],
  ["0／4 站", "0/4 stops"], ["解過 0／110", "Solved 0/110"], ["108 子", "108 pieces"], ["1 子", "1 piece"],
  ["雲河尋訪錄 0／6", "Cloud River visits 0/6"], ["0 / 80 修為（累積 0）", "0 / 80 XP (total 0)"],
  ["雲河渡口：星槎、故事、朝代（你在這裡）", "Cloud River Ferry: Star Raft, stories, dynasties (you are here)"],
  ["對弈茶樓：真人、電腦、擂台", "Battle Teahouse: people, computer, arena"],
  ["0／3・先架中炮，前六步把俥開出來（直車、橫車都算）", null],
  ["地圖是秦朝・約前 214 年的疆域", "The map shows Qin dynasty territory, around 214 BC"],
  ["12/07・一口、一盞、一壺，約 5～8 分鐘", "12/07 · a sip, a cup, a pot, about 5–8 min"],
  ["六位集滿，送全遊戲只有一件的「雲河鎮石桌殘局拓本」。", null],
  ["請電腦檢查這個局面", "Ask the computer to check this position"], ["紅先幾步殺？", "Red to move: mate in how many?"],
  ["古戰場殘局用本命子絕殺，解開歷史彩蛋卡", null],
  ["複製這個連結", "Copy this link"], ["複製這段棋譜", "Copy this game record"], ["複製這段成績", "Copy this result"],
];

test("① 第二輪盤查到的字串都翻得出、沒有中文", () => {
  const T = pure(I), bad = [];
  for (const [zh, en] of CASES) { const r = T(zh); if (r == null || CJK.test(r) || (en && r !== en)) bad.push(zh + " → " + r) }
  assert.deepEqual(bad, [], "翻不出或譯文不對：\n" + bad.join("\n"));
});

/* 找出 m/*.js 裡第一個參數是中文字串常值的 prompt／confirm／alert（沒先過 i18nUi） */
const RAW = /(?<![\w.$])(?:window\.)?(prompt|confirm|alert)\(\s*(["'`])((?:(?!\2).)*[㐀-鿿](?:(?!\2).)*)\2/g;
function rawCalls() {
  const out = [];
  for (const f of fs.readdirSync(MD).filter(x => /\.js$/.test(x))) { const s = M(f); let m; RAW.lastIndex = 0; while ((m = RAW.exec(s))) out.push(f + "：" + m[0].slice(0, 40)) }
  return out;
}
function uiFn(src, lang) {
  const line = src.split("\n").find(l => l.startsWith("function i18nUi(s){")); assert.ok(line, "07i18n.js 要有 function i18nUi");
  const ctx = { i18nLang: () => lang, i18nText: pure(src) }; vm.createContext(ctx); vm.runInContext(line + ";this.U=i18nUi", ctx); return ctx.U;
}

test("② 原生對話框：帶中文的 prompt／confirm／alert 都先過 i18nUi；i18nUi 實跑", () => {
  assert.deepEqual(rawCalls(), [], "這些原生對話框英文模式會跳中文");
  const n = fs.readdirSync(MD).filter(x => /\.js$/.test(x)).reduce((a, f) => a + (M(f).match(/prompt\(typeof i18nUi==="function"\?i18nUi\("/g) || []).length, 0);
  assert.equal(n, 6, "6 處複製用的 prompt 都要先過 i18nUi");
  const en = uiFn(I, "en"), zh = uiFn(I, "zh");
  assert.equal(en("複製這段棋譜"), "Copy this game record");
  assert.equal(zh("複製這段棋譜"), "複製這段棋譜", "中文模式原樣");
  assert.equal(en("這句字典裡沒有喔"), "這句字典裡沒有喔", "翻不出照原樣");
});

test("③ 改壞驗證：拿掉句型就翻不出；prompt 改回直接寫中文就被抓到", () => {
  const pat = I.split("\n").find(l => l.startsWith("  [/^(體力|靈力|攻擊力|防禦力) (\\d+)$/"));
  assert.ok(pat, "找不到能力值句型");
  assert.equal(I.split(pat + "\n").length - 1, 1, "改壞換不到能力值句型");
  const r = pure(I.replace(pat + "\n", () => ""))("體力 26");
  assert.ok(r == null || CJK.test(r), "拿掉能力值句型後應該翻不出，實際：" + r);
  const bad = 'prompt("複製這段棋譜",text)';
  assert.ok(new RegExp(RAW.source).test(bad), "改回直接寫中文的 prompt 要被找出來（對照組）");
  assert.ok(!new RegExp(RAW.source).test('prompt(typeof i18nUi==="function"?i18nUi("複製這段棋譜"):"複製這段棋譜",text)'), "過了 i18nUi 的寫法不算");
});
