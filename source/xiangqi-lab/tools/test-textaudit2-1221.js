// 12/21 全站文字盤查第二批（開發者 12/11：「玩家不喜歡看到太多字 要精簡易懂 然後講重點」，上限「一畫面 80 字內」）。
// 這支改了兩處（沒被既有測試鎖住的部分；擂臺卡那句、合作殘譜英文被既有測試鎖住，另開計分規則 PR）：
//   朝代珍品冊頂部：「每件珍品都藏著一局殘局……朝代名變成金色。」（41 字）→「每件珍品藏一局殘局，點開按「現在解」。」；
//   框色圖例拿掉「常見／少見／很難得」，標題改「外框顏色＝稀有度：」；
//   擂主卡「本命挑戰」小字（45 字）→「勾選後贏且做到，多一顆 ⭐」；原本那句帶「（已經有了）」時英文規則對不上，會露出中文，一起修。
// 驗：
//   ① vm 實跑 07v-relicdrop rdBookTop：圖例只剩等級名，沒有「常見／少見／很難得」，標題是新句
//   ② vm 實跑 07q-chardiff chdChalHTML：小字是新句、14 字內；已經有本命星時多「（已經有了）」
//   ③ 07i18n 純函式區實跑：新句（含「（已經有了）」那種）都翻得出英文；珍品冊頂部句子 20 字內
//   ④ 改壞驗證：拿掉英文、圖例加回「常見」、小字改回長版、頂部改回長版，對應的檢查都要失敗
// 不開瀏覽器。用法 node source/run-tests.js test-textaudit2-1221.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (p) => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const RD = M("07v-relicdrop.js"), CHD = M("07q-chardiff.js"), I = M("07i18n.js"), LG = M("07-legend.js");
const CJK = /[㐀-鿿]/g, han = (s) => (String(s).replace(/<[^>]+>/g, "").match(CJK) || []).length;
const text = (h) => String(h).replace(/<[^>]+>/g, "");
const esc = (s) => String(s == null ? "" : s).replace(/[<>&"]/g, (c) => "&#" + c.charCodeAt(0) + ";");

function tr(src) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx); return ctx.R.i18nText;
}
function fn(src, name, ctx) {
  const k = src.indexOf("function " + name + "("); assert.ok(k >= 0, "找不到 " + name);
  const e = src.indexOf("\nfunction ", k + 1); assert.ok(e > k, "找不到 " + name + " 的結尾");
  vm.createContext(ctx); vm.runInContext(src.slice(k, e) + ";this.F=" + name, ctx); return ctx.F;
}
function rdTop(rd) {
  const F = fn(rd, "rdBookTop", { RELIC_DROP_ON: true, RELIC_RK: { common: ["普通", "#888"], rare: ["稀有", "#36c"], legend: ["傳說", "#c90"] }, RLD_SEAL: { rare: "稀", legend: "傳" }, esc, rdForce: () => "", DEVTOOLS: () => false });
  return F();
}
function chal(chd, sh) {
  const CHD_CHAL = { x_swordboy: "全局不退車" };
  const F = fn(chd, "chdChalHTML", { CHD8_ON: true, CHD_CHAL, chdMe: () => "x_swordboy", chdSt: () => ({ chal: {} }), chdSeal: () => (sh ? { c: "x_swordboy" } : null), chdCss() {}, esc });
  const h = F("qin"), m = /<small>([\s\S]*?)<\/small>/.exec(h); assert.ok(m, "本命挑戰那一格沒有小字"); return text(m[1]);
}
const TOP = (lg) => { const m = /<p class="muted"[^>]*>([^<$]*)\$\{nz\?/.exec(lg); assert.ok(m, "找不到珍品冊頂部那一句"); return m[1]; };

function checkLegend(rd) {
  const t = text(rdTop(rd));
  for (const w of ["常見", "少見", "很難得"]) assert.ok(!t.includes(w), "圖例還有「" + w + "」：" + t);
  assert.ok(t.includes("外框顏色＝稀有度："), "圖例標題不是新句：" + t);
  for (const w of ["普通", "稀有", "傳說"]) assert.ok(t.includes(w), "圖例少了等級名「" + w + "」");
}
function checkChal(chd) {
  const a = chal(chd, false), b = chal(chd, true);
  assert.equal(a, "勾選後贏且做到，多一顆 ⭐。"); assert.ok(han(a) <= 14, "小字超過 14 字：" + han(a));
  assert.equal(b, "勾選後贏且做到，多一顆 ⭐（已經有了）。");
}
function checkEn(isrc, chd, lg) {
  const T = tr(isrc);
  for (const s of [chal(chd, false), chal(chd, true), TOP(lg), "外框顏色＝稀有度："]) {
    const e = T(s); assert.ok(e && !CJK.test(e), "英文翻不出：" + s + " → " + e); CJK.lastIndex = 0;
  }
  assert.match(T(chal(chd, true)), /already earned/, "已有本命星時英文要說 already earned");
}
function checkTop(lg) { const t = TOP(lg); assert.ok(han(t) <= 20, "珍品冊頂部超過 20 字：" + han(t) + "「" + t + "」"); assert.match(t, /現在解/); }

test("① 珍品冊框色圖例：只剩等級名、標題是新句", () => checkLegend(RD));
test("② 擂主卡本命挑戰小字：新句、14 字內；已經有了時照樣寫出", () => checkChal(CHD));
test("③ 新句在英文介面都翻得出（含「（已經有了）」）；珍品冊頂部 20 字內", () => { checkEn(I, CHD, LG); checkTop(LG); });

function mut(name, src, a, b) {
  const k = typeof a === "string" ? src.indexOf(a) : src.search(a); assert.ok(k >= 0, "改壞沒套上（原文找不到）：" + name);
  const out = src.replace(a, b); assert.notEqual(out, src, "改壞沒套上：" + name); console.log("改壞：" + name + "（第 " + k + " 字起）"); return out;
}
test("④ 改壞驗證：每一種改壞都要被抓到", () => {
  const cases = [
    ["拿掉本命挑戰的英文規則", (n) => checkEn(mut(n, I, /\n\s*\[\/\^勾選後贏且做到[^\n]*/, ""), CHD, LG)],
    ["英文規則不收「（已經有了）」", (n) => checkEn(mut(n, I, "⭐(（已經有了）)?。$/", "⭐。$/"), CHD, LG)],
    ["拿掉珍品冊頂部的英文", (n) => checkEn(mut(n, I, '"每件珍品藏一局殘局，點開按「現在解」。":', '"每件珍品藏一局殘局，點開按「現在解」X":'), CHD, LG)],
    ["圖例加回「常見」", (n) => checkLegend(mut(n, RD, "<b style=\"color:${K[r][1]}\">${esc(K[r][0])}</b></span>", "<b style=\"color:${K[r][1]}\">${esc(K[r][0])}</b><small>常見</small></span>"))],
    ["圖例標題改回長版", (n) => checkLegend(mut(n, RD, "外框顏色＝稀有度：", "珍品格子的外框顏色，代表它有多難找到："))],
    ["本命挑戰小字改回長版", (n) => checkChal(mut(n, CHD, "<small>勾選後贏且做到，多一顆 ⭐", "<small>勾著打擂台，贏了又做到，這一朝千秋印的擂台那一邊多一顆 ⭐ 本命星"))],
    ["珍品冊頂部改回長版", (n) => checkTop(mut(n, LG, "每件珍品藏一局殘局，點開按「現在解」。", "每件珍品都藏著一局殘局：點開珍品按「現在解」。不看答案解開，會打上紅色「已解」；一個朝代 10 件全解開，朝代名變成金色。"))],
  ];
  for (const [n, f] of cases) assert.throws(() => f(n), (e) => !/改壞沒套上/.test(e.message), "這種改壞沒被抓到：" + n);
});
