// 12/07 英文漏翻盤查（開發者：「我看有些還沒翻成英文，請盤查」）：iMac Claude 1 在 iOS 模擬器切英文走 72 個畫面，介面文字漏翻約 70 條。
//   修法：m/07i18n.js 補字典與句型；石桌往事目錄回數在英文介面直接寫阿拉伯數字（07-legend.js）；千秋印譜說明夾 <b> 會被逐段拆成半句，英文介面整段寫英文（07i2-seal.js）。
//   開發者 12/07 選單：回目標題只翻成「Chapter N」、標題留中文；擺子鈕維持中文字（讀屏名稱已是英文）。
// 檢查：① 盤查到的字串用 07i18n 純函式區實跑都翻得出、沒有中文（回目標題那幾條只准剩標題本身）；② 07-legend.js、07i2-seal.js 的英文分支；③ 改壞驗證。
// 不開瀏覽器。用法 node source/run-tests.js test-en-missing-1207.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const I = M("07i18n.js"), LEG = M("07-legend.js"), SEAL = M("07i2-seal.js"), CJK = /[㐀-鿿]/;
function tr(src) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx); return ctx.R.i18nText;
}
/* 盤查到的字串（照模擬器畫面上的原文）→ 期望英文。只用內建字典與句型，不靠 CDN 的外掛字典 */
const CASES = [
  ["陶爐", "Clay Stove"], ["白梅和山石", "White Plum and Rocks"],
  ["比賽對局 1956–2010", "Tournament games 1956–2010"],
  ["元末烽火裡，一張石桌、一盤沒下完的棋・收子 0／108", "Late Yuan wartime: a stone table and an unfinished game · Pieces 0/108"],
  ["每回最多收三顆子：兵＝過關、馬＝失誤少、車＝幾乎沒失誤 ›", null],
  ["第一卷・渡口", "Scroll 1 · Ferry"], ["第五卷・石桌", "Scroll 5 · Stone Table"], ["0／21 子", "0/21 pieces"],
  ["【本站目標】", null], ["出成題目", null], ["你執贏的那一方", "you play the winning side"], ["有記日期", "have a date"],
  ["⛵ 秦・約 4.6 千字", null], ["⛵ 終章・約 4 千字", null],
  ["稀", "Rare"], ["傳", "Legend"],
  ["跟阿轍的家鄉、身世有關的 7 件珍品；集齊解鎖一張插畫。", null],
  ["石桌在星槎的青石園裡。先到航線上點「船艙」那一站，再過來。", null], ["歸位之兆", "Signs of Return"], ["石桌上的紅子：0／7", "Red pieces on the stone table: 0/7"],
  ["秦殘局", "Qin endgames"], ["秦殘局・0／3 題", "Qin endgames · 0/3"],
  ["朋友出的題", "Friend's puzzle"], ["去局面還原頁", "Go to Set up position"], ["出題：走一遍正解", null],
  ["🧩 朋友出的題・紅先 3 步殺", "🧩 Friend's puzzle · Red to move, mate in 3"],
  ["長安西市・遇見賣西域寶刀的胡商", null],
  ["秦朝擂主", "Qin dynasty arena champion"], ["打贏擂主，秦朝印的「擂台」那一邊就會亮起來（千秋印譜）。", null],
  ["同一盤棋：你可以先吃掉對方一顆子，也可以先處理對方的威脅。", null],
  ["例如 LINE ID，方便回覆你", "For example, a LINE ID so we can reply"],
  ["⛵ 秦・第 1 天 · Daxue", null],
];
/* 回目標題：英文只換「第X回／第X章」，標題留中文 */
const TITLE_CASES = [
  ["第一回　斷傘看客隨雲至　空杯棋仙為誰斟", "Chapter 1: ", "斷傘看客隨雲至　空杯棋仙為誰斟"],
  ["第十四章　千秋局罷石魂歸，各奔星河步坦途", "Chapter 14: ", "千秋局罷石魂歸，各奔星河步坦途"],
];

test("① 盤查到的介面字串都翻得出、沒有中文", () => {
  const T = tr(I), bad = [];
  for (const [zh, en] of CASES) { const r = T(zh); if (r == null || CJK.test(r) || (en && r.replace(/^[^\w"]+/, "") !== en.replace(/^[^\w"]+/, ""))) bad.push(zh + " → " + r) }
  assert.deepEqual(bad, [], "翻不出或譯文不對：\n" + bad.join("\n"));
});

test("① 回目標題：只換成 Chapter N，剩下的中文只有標題本身", () => {
  const T = tr(I);
  for (const [zh, head, title] of TITLE_CASES) {
    const r = T(zh); assert.ok(r != null, "翻不出：" + zh);
    assert.ok(r.startsWith(head), zh + " → " + r);
    assert.equal(r.slice(head.length).replace(/[-]/g, ""), title, "標題以外不能有別的中文：" + r);
  }
  const row = T("第一章 星河初渡尋孤客，殘譜微明認舊棋 星槎，約 3.2 千字 ›");
  assert.ok(row && /^Chapter 1: /.test(row) && / Star Raft, about 3,200 characters ›$/.test(row), "星槎長篇目錄那一列：" + row);
});

test("② 07-legend.js 目錄回數英文寫數字；07i2-seal.js 千秋印譜說明有整段英文", () => {
  assert.ok(LEG.includes('bk-no">${typeof i18nLang==="function"&&i18nLang()==="en"?k:CNUM(k)}</span>'), "目錄回數英文要寫數字");
  assert.ok(SEAL.includes('const EN=typeof i18nLang==="function"&&i18nLang()==="en";'), "千秋印譜要有英文分支");
  assert.ok(/EN\?`<p[^`]*Each dynasty has one <b>Qianqiu seal<\/b>/.test(SEAL), "英文第一段");
  assert.ok(SEAL.includes("Turn all 13 seals to gold to earn the title"), "英文稱號說明");
  /* 英文分支裡不能留中文（模板裡 ${} 的運算式除外） */
  const en = SEAL.slice(SEAL.indexOf("(EN?`"), SEAL.indexOf("    :`<p"));
  assert.doesNotMatch(en.replace(/\$\{[^}]*\}/g, ""), CJK, "英文分支裡還有中文");
});

test("③ 改壞驗證：拿掉新加的字典或句型，就翻不出來", () => {
  const cut = (src, line) => { assert.equal(src.split(line).length - 1, 1, "改壞換不到：" + line.slice(0, 50)); return src.replace(line, () => "") };
  const T1 = tr(cut(I, "\"歸位之兆\":\"Signs of Return\","));
  assert.ok(T1("歸位之兆") == null, "拿掉字典條目後應該翻不出（對照組）");
  const pat = I.split("\n").find(l => l.startsWith("  [/^第([一二三四五六七八九十]{1,3})卷・(.+)$/"));
  assert.ok(pat, "找不到卷名句型");
  const T2 = tr(cut(I, pat + "\n"));
  const r = T2("第一卷・渡口"); assert.ok(r == null || CJK.test(r), "拿掉卷名句型後應該翻不出，實際：" + r);
});
