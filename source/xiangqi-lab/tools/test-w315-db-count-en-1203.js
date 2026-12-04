// W315（P3，PDCA）棋譜庫筆數那行（10-db.js #cnt）英文模式沒翻：「找到 N 局・共 M 局・標籤…」i18nText 回 null，W260 的「1970 年代」跟著沒翻。
// 用 vm 載入 07i18n.js 的純函式（#I18N-PURE-BEGIN～END，只用內建字典，不靠 CDN 外掛字典），把 10-db.js 實際會組出的幾種筆數行丟進 i18nText。
// 筆數行的組法照 10-db.js filter()：獨立用同一個模板重組（不是抄字典的答案），再看翻出來有沒有中文、數字與單複數對不對。另含改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w315-db-count-en-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("xiangqi-db/m/07i18n.js"), DB = rd("xiangqi-db/m/10-db.js"), LOCAL = rd("xiangqi-lab/src/local.js");
const CJK = /[㐀-鿿豈-﫿]/;
function i18n(src) {
  const ctx = {}; vm.createContext(ctx);
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */");
  assert.ok(i > 0 && j > i, "找得到 07i18n.js 的純函式範圍");
  vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx);
  return ctx.R.i18nText;
}
/* 照 10-db.js filter() 那行的組法重組筆數行；先確認 10-db.js 真的是這樣組的 */
const CNT = "v.querySelector(\"#cnt\").textContent=(fil?`找到 ${shown.length} 局・共 ${data.items.length} 局`:`共 ${shown.length} 局`)+tags.map(t=>\"・\"+t).join(\"\")+(data.note?\"・\"+data.note:\"\");";
const cnt = (fil, n, all, tags, note) => (fil ? `找到 ${n} 局・共 ${all} 局` : `共 ${n} 局`) + tags.map((t) => "・" + t).join("") + (note ? "・" + note : "");
/* 冊子說明：從 local.js 讀實際的 note（我的研究、人機／真人對局、棋友的對局） */
const NOTES = [...LOCAL.matchAll(/note:"([^"]+)"/g)].map((m) => m[1]).filter((s) => /研究|對局/.test(s));

test("〔原始碼〕10-db.js 筆數行的組法沒變（下面重組的模板以它為準）；local.js 讀得到三句冊子說明", () => {
  assert.ok(DB.includes(CNT), "10-db.js 的 #cnt 組法改了，先更新本測試的 cnt()");
  for (const s of ["這支手機上下完的對局", "從棋友資料卡打開過的線上對局"]) assert.ok(NOTES.includes(s), "local.js 有冊子說明：" + s);
  assert.ok(NOTES.some((s) => /存成棋譜/.test(s)), "local.js 有「我的研究」的冊子說明");
});

test("沒篩選：「共 N 局」翻成 N game(s)，1 局用單數", () => {
  const T = i18n(SRC);
  assert.equal(T(cnt(false, 31531, 31531, [], "")), "31531 games");
  assert.equal(T(cnt(false, 1, 1, [], "")), "1 game");
  assert.equal(T(cnt(false, 0, 0, [], "")), "0 games");
});

test("篩選中：「找到 N 局・共 M 局」後面接年代、執紅黑、勝負標籤，整行沒有中文", () => {
  const T = i18n(SRC);
  assert.equal(T(cnt(true, 2, 887, [], "")), "Found 2 of 887 games");
  assert.equal(T(cnt(true, 1, 1, [], "")), "Found 1 of 1 game");
  assert.equal(T(cnt(true, 3, 887, ["1970 年代"], "")), "Found 3 of 887 games · 1970s");
  for (const tags of [["執紅", "他贏的"], ["執黑", "他輸的"], ["1980 年代", "執紅", "和局"]]) {
    const s = cnt(true, 5, 31531, tags, ""), e = T(s);
    assert.ok(e != null && !CJK.test(e), s + " → " + e);
    assert.ok(e.startsWith("Found 5 of 31531 games · "), e);
    assert.equal(e.split(" · ").length, tags.length + 1, "每個標籤各一段：" + e);
  }
});

test("我的對局三冊：筆數行後面接冊子說明（說明裡有「」也翻得出）", () => {
  const T = i18n(SRC);
  assert.equal(NOTES.length, 3, "三句冊子說明：" + NOTES.join("／"));
  for (const note of NOTES) for (const s of [cnt(false, 4, 4, [], note), cnt(true, 0, 4, ["1970 年代"], note)]) {
    const e = T(s);
    assert.ok(e != null && !CJK.test(e), s + " → " + e);
  }
});

test("改壞驗證：拿掉筆數句型、尾段不逐段翻、拿掉冊子說明字典，都抓得到", () => {
  const PAT = SRC.slice(SRC.indexOf("  [/^(?:找到 (\\d+) 局・)?共 (\\d+) 局"), SRC.indexOf("\n", SRC.indexOf("W315 棋譜庫筆數（10-db.js #cnt）")) + 1);
  assert.ok(PAT.length > 50 && PAT.includes("W315"), "抓得到 W315 句型那兩行");
  const bad1 = SRC.replace(PAT, "");
  const bad2 = SRC.replace('tl=m[3]?m[3].slice(1).split("・").map(x=>T(x)):[]', "tl=m[3]?[T(m[3].slice(1))]:[]");
  const bad3 = SRC.replace('"這支手機上下完的對局":"Games finished on this phone",', "");
  const bad4 = SRC.replace('(m[2]==="1"?" game":" games")'.replace("m[2]", "n"), '" games"');
  for (const [nm, b] of [["拿掉句型", bad1], ["尾段整段翻", bad2], ["拿掉說明字典", bad3], ["不分單複數", bad4]]) assert.notEqual(b, SRC, nm + "：改壞要真的改到");
  const allOk = (src) => {
    const T = i18n(src);
    const cases = [cnt(false, 1, 1, [], ""), cnt(true, 3, 887, ["1970 年代", "執紅", "他贏的"], ""), ...NOTES.map((n) => cnt(true, 0, 4, ["執紅"], n))];
    return cases.every((s) => { const e = T(s); return e != null && !CJK.test(e) }) && T(cnt(false, 1, 1, [], "")) === "1 game";
  };
  assert.equal(allOk(SRC), true, "正常版全過（判定不是一律紅）");
  assert.equal(allOk(bad1), false, "拿掉句型要紅");
  assert.equal(allOk(bad2), false, "尾段整段交給字典要紅（冊子說明會被「」切壞）");
  assert.equal(allOk(bad3), false, "拿掉冊子說明字典要紅");
  assert.equal(allOk(bad4), false, "不分單複數要紅");
});
