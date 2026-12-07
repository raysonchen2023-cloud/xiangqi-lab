// 12/08 W360 長篇英文（開發者 12/07 選單「我翻成英文，分批開 PR」：iMac Claude 1 在 12/08 翻成英文，分 2～3 支一般 PR；古詩原文保留中文、加英文大意）：
//   第二輪盤查（iOS 模擬器、測試房）還翻不出的長句：場景物件說明、珍品說明、稱號說明、爛柯山故事與出處、千秋印名稱、古詩卡。
//   修法：m/07i18n.js 加「12/08 長篇」字典區塊與千秋印名稱句型；07w6c-scenepoem.js 英文詩卡加英文詩題、作者、朝代、出處與大意（詩題、全文照中文，標 data-noi18n）；
//   07-legend.js 悔棋符說明、07g-battle.js 古戰場說明因為 <b>、表情符號把句子拆成半句，英文介面整段寫英文。
// 檢查：① 長篇區塊每一條實跑都翻得出、沒有中文；② 千秋印名稱句型；③ 古詩對照表跟 data/poems/poems.json 一一對上、英文欄位沒有中文，英文詩卡有大意、原文標不翻；
//   ④ 07-legend.js、07g-battle.js 英文分支沒有中文；⑤ 改壞驗證。
// 不開瀏覽器。用法 node source/run-tests.js test-en-long-1208.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const MD = path.join(__dirname, "../../xiangqi-db/m");
const M = p => fs.readFileSync(path.join(MD, p), "utf8").replace(/\r\n/g, "\n");
const I = M("07i18n.js"), POEM = M("07w6c-scenepoem.js"), LEG = M("07-legend.js"), BAT = M("07g-battle.js"), CJK = /[㐀-鿿]/;
function pure(src) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx); return ctx.R.i18nText;
}
/* 長篇區塊：從註解那一行到下一個「歸位之兆」之前，每行一條 "中文":"英文", */
const HEAD = "  /* 12/08 W360 長篇英文";
function block(src) {
  const a = src.indexOf(HEAD); assert.ok(a >= 0, "找不到 12/08 長篇區塊");
  const b = src.indexOf('  "歸位之兆":"Signs of Return"', a); assert.ok(b > a, "長篇區塊結尾");
  return src.slice(src.indexOf("\n", a) + 1, b).split("\n").filter(Boolean).map(l => { const m = l.match(/^  ("(?:[^"\\]|\\.)*"):("(?:[^"\\]|\\.)*"),$/); assert.ok(m, "格式不對：" + l.slice(0, 40)); return [JSON.parse(m[1]), JSON.parse(m[2])] });
}

test("① 長篇區塊每一條都翻得出、譯文沒有中文", () => {
  const T = pure(I), B = block(I), bad = [];
  assert.ok(B.length >= 60, "長篇區塊至少 60 條，實際 " + B.length);
  for (const [zh, en] of B) { const r = T(zh); if (r !== en || CJK.test(r)) bad.push(zh.slice(0, 30) + " → " + r) }
  assert.deepEqual(bad, [], "翻不出或譯文不對：\n" + bad.join("\n"));
  /* 抽幾條盤查原文（含珍品說明後面的「淡墨」句） */
  assert.equal(T("細頸、圓肚的青瓷瓶。（這一格還是淡墨的，多收幾件珍品就會變成彩色。）"), "A celadon vase with a slender neck and a round belly. (This slot is still in pale ink; collect more treasures to bring it into color.)");
  assert.equal(T("遇到問題或想要新功能，都可以寫在這裡，開發者會看到。"), "Found a problem or want a new feature? Write it here, and the developer will see it.");
});

test("② 千秋印名稱：朝代名＋印 → <Dynasty> seal", () => {
  const T = pure(I);
  assert.equal(T("秦朝印"), "Qin seal");
  assert.equal(T("🏮 秦朝印").replace(/^\W+/, ""), "Qin seal");
  assert.equal(T("船艙印"), "Cabin seal");
  assert.equal(T("朱印"), null, "朱印不是朝代印，不能被這條句型吃掉");
});

test("③ 古詩：對照表跟 poems.json 一一對上，英文詩卡有大意、原文不給字典換", () => {
  const J = JSON.parse(fs.readFileSync(path.join(__dirname, "../site/data/poems/poems.json"), "utf8"));
  const keys = []; for (const eras of Object.values(J.poems)) for (const list of Object.values(eras)) for (const p of list) keys.push(p.title + "|" + p.poet);
  const a = POEM.indexOf("const SPM_POEM_EN = {"), b = POEM.indexOf("\n};", a); assert.ok(a >= 0 && b > a, "找不到 SPM_POEM_EN");
  const ctx = {}; vm.createContext(ctx); vm.runInContext("this.E=" + POEM.slice(a + "const SPM_POEM_EN = ".length, b + 2), ctx);
  const E = ctx.E, miss = keys.filter(k => !E[k]), extra = Object.keys(E).filter(k => !keys.includes(k));
  assert.deepEqual(miss, [], "poems.json 有、對照表沒有");
  assert.deepEqual(extra, [], "對照表有、poems.json 沒有");
  for (const [k, v] of Object.entries(E)) for (const f of ["t", "p", "d", "s", "g"]) { assert.ok(v[f] && !CJK.test(v[f]), k + " 的 " + f + " 要有英文、不能有中文：" + v[f]) }
  assert.ok(POEM.includes("<p data-noi18n style=\"line-height:2;margin:0 0 6px;font-size:17px\">' + esc(p.text)"), "英文詩卡的全文要標 data-noi18n");
  assert.ok(POEM.includes("esc(PE.g)"), "英文詩卡要有大意");
  assert.ok(POEM.includes("const PE = EN ? spmPoemEn(p) : null;"), "只有英文介面才用對照表");
});

test("④ 07-legend.js、07g-battle.js 英文分支沒有中文", () => {
  const leg = LEG.slice(LEG.indexOf("?`<p style=\"margin:0 0 8px\"><b>↶ Undo tokens</b>"), LEG.indexOf(":`<p style=\"margin:0 0 8px\"><b>↶ 悔棋符</b>"));
  assert.ok(leg.length > 50, "找不到悔棋符英文分支");
  assert.doesNotMatch(leg.replace(/\$\{[^}]*\}/g, ""), CJK);
  const i = BAT.indexOf("?`<p class=\"muted\" style=\"font-size:12.5px;margin:8px 2px 0;line-height:1.7\">Tap a battle card");
  assert.ok(i >= 0, "找不到古戰場英文分支");
  const en = BAT.slice(i, BAT.indexOf(":`<p class=\"muted\" style=\"font-size:12.5px", i));
  assert.doesNotMatch(en.replace(/\$\{[^}]*\}/g, ""), CJK, "古戰場英文分支還有中文");
});

test("⑥ W362：英文窄螢幕對局頁，對手說明一行、棋規徽章收起時跟 3D 鈕同一列（棋盤不被擠小）", () => {
  const old = I.indexOf('"@media (max-width:600px){html[lang=en] .rule-note+.pk3d-back{margin-top:2px}');
  const a = I.indexOf('"@media (max-width:600px){html[lang=en] .view.fixed .player .nm span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}');
  assert.ok(old >= 0, "找不到 11/17 那條（3D 鈕放下一列）");
  assert.ok(a > old, "W362 那條要排在 11/17 那條後面，才蓋得過");
  const line = I.slice(a, I.indexOf("\n", a));
  assert.match(line, /html\[lang=en\] \.rule-note:not\(\[open\]\)\+\.pk3d-back\{margin-top:-46px\}/, "收起時 3D 鈕要回到同一列");
  assert.match(line, /html\[lang=en\] \.rule-note:not\(\[open\]\)>summary\{display:block!important;max-width:calc\(100% - 128px\)[^}]*text-overflow:ellipsis/, "收起時徽章一行、留位置給 3D 鈕");
  assert.doesNotMatch(line, /\.rule-note\[open\]/, "點開時照 11/17 那條放下一列，W362 不動點開的樣子");
  assert.ok(I.includes('"html[lang=en] .set-page #smPack.shp-spot{max-width:52%}",'), "W63：英文設定頁換手機標籤要放寬");
  /* 改壞：拿掉 W362 這條就找不到（對照組） */
  assert.equal(I.replace(line, () => "").indexOf('html[lang=en] .rule-note:not([open])+.pk3d-back{margin-top:-46px}'), -1, "改壞後應該找不到");
});

test("⑤ 改壞驗證：拿掉字典條目、千秋印句型就翻不出", () => {
  const B = block(I), [zh] = B[0], line = "  " + JSON.stringify(zh) + ":" + JSON.stringify(B[0][1]) + ",\n";
  assert.equal(I.split(line).length - 1, 1, "改壞換不到第一條");
  assert.equal(pure(I.replace(line, () => ""))(zh), null, "拿掉字典條目後應該翻不出（對照組）");
  const pat = I.split("\n").find(l => l.startsWith("  [/^(.{1,4}朝|船艙)印$/"));
  assert.ok(pat, "找不到千秋印句型");
  assert.equal(I.split(pat + "\n").length - 1, 1, "改壞換不到千秋印句型");
  assert.equal(pure(I.replace(pat + "\n", () => ""))("秦朝印"), null, "拿掉句型後應該翻不出");
});
