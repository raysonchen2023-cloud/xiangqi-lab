// 12/20 全站文字盤查（開發者 12/11：「玩家不喜歡看到太多字 要精簡易懂 然後講重點」，上限「一畫面 80 字內」，不含按鈕、棋譜、數字）。
// 這支改了五頁：千秋大百科（卡片改顯示短句 sh）、九九消寒圖（典故收進折疊）、開局棋路（頂部兩段縮成一句）、唐站棋理體驗（棋理收進折疊、三步一行、地點只寫地名）、
// 十州棋館「初入江湖」彈窗（兩段合成一句）。
// 驗：
//   ① 大百科每張卡（含 07mnq、07z9-school 後加的）都有短句 sh、20 字內；cxCard 實跑：卡片上出現的是 sh、不是長說明 say
//   ② 新的中文句子在英文介面都翻得出（07i18n 純函式區實跑，不靠外掛字典）；大百科頂部「N 類收集的平均・已集滿 M 類」句型
//   ③ 消寒圖典故、唐站棋理在預設收起的 <details> 裡；唐站地點不再接「遇見……」；開局棋路、初入江湖的說明字數在上限內
//   ④ 改壞驗證：把 cxCard 改回顯示 say、拿掉一條英文、把典故移出折疊，對應的檢查都要失敗
// 不開瀏覽器。用法 node source/run-tests.js test-textaudit-1220.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (p) => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const CX = M("07i-codex.js"), MNQ = M("07mnq-mainquest.js"), OSC = M("07z9-school.js"), I = M("07i18n.js"),
  XH = M("07e-garden2.js"), LSN = M("07z7-lesson.js"), JH = M("07z9b-jianghu.js");
const CJK = /[㐀-鿿]/g, han = (s) => (String(s).replace(/<[^>]+>/g, "").match(CJK) || []).length;

function tr(src) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx); return ctx.R.i18nText;
}
/* 大百科卡片：CODEX 清單每一行 {id:"…"} 和兩支後加的 CODEX.push；回 [{id, say, sh}] */
function cards(cx = CX, mnq = MNQ, osc = OSC) {
  const a = cx.indexOf("const CODEX=["), b = cx.indexOf("}];\n", a) + 2; assert.ok(a >= 0 && b > a, "找不到 CODEX 清單");
  const rows = cx.slice(a, b).split("\n").filter((l) => /^\s*\{id:"/.test(l));
  const push = [mnq, osc].map((s) => { const k = s.indexOf("CODEX.push({"); assert.ok(k >= 0, "找不到 CODEX.push"); return s.slice(k, s.indexOf("\n  v:", k) > 0 && s.indexOf("\n  v:", k) - k < 2000 ? s.indexOf("\n  v:", k) : s.indexOf("v:()=>", k)) });
  return rows.concat(push).map((l) => ({ id: (/id:"([^"]+)"/.exec(l) || [])[1], sh: (/sh:"([^"]*)"/.exec(l) || [])[1], say: (/say:"([^"]*)"/.exec(l) || [])[1] }));
}
function cxCardFn(cx = CX) {
  const k = cx.indexOf("function cxCard("), e = cx.indexOf("\nfunction Codex(", k); assert.ok(k >= 0 && e > k, "找不到 cxCard");
  const ctx = { esc: (s) => String(s).replace(/[<>&"]/g, (c) => "&#" + c.charCodeAt(0) + ";") }; vm.createContext(ctx);
  vm.runInContext(cx.slice(k, e) + ";this.F=cxCard", ctx); return ctx.F;
}
const NEW_ZH = () => [...cards().map((c) => c.sh), "點卡片去那個收藏冊。", "📜 九九消寒圖的由來", "九九消寒圖的由來", "看懂殺法 → 走一步解圍 → 不看提示再試", "棋理說明"];

function checkCards(cx, mnq, osc) {
  const L = cards(cx, mnq, osc), bad = L.filter((c) => !c.id || !c.sh || han(c.sh) > 20 || (c.say && han(c.sh) >= han(c.say)));
  assert.ok(L.length >= 17, "卡片太少：" + L.length);
  assert.deepEqual(bad.map((c) => c.id + "：" + c.sh), [], "缺短句或短句不夠短");
}
function checkRender(cx) {
  const F = cxCardFn(cx), c = { id: "t", ic: "🀄", nm: "測試", say: "這是一段很長很長的說明，只該出現在說明頁。", sh: "短句。", x: 1, y: 3 };
  const h = F(c); assert.ok(h.includes("短句。"), "卡片沒顯示短句"); assert.ok(!h.includes("很長很長"), "卡片還顯示長說明 say");
  assert.ok(F({ ...c, sh: undefined }).includes("很長很長"), "沒有 sh 的卡片要退回 say");
}
function checkEn(isrc) {
  const T = tr(isrc), bad = [];
  for (const s of NEW_ZH()) { const r = T(s); if (r == null || CJK.test(r)) bad.push(s + " → " + r); CJK.lastIndex = 0 }
  assert.deepEqual(bad, [], "英文翻不出：\n" + bad.join("\n"));
  assert.equal(T("10 類收集的平均"), "Average of 10 collections");
  assert.equal(T("9 類收集的平均・已集滿 2 類"), "Average of 9 collections · 2 complete");
}
function checkFold(xh, lsn) {
  const d = xh.indexOf('<details class="card xh-hist">'), e = xh.indexOf("</details>", d);
  assert.ok(d >= 0 && e > d, "消寒圖典故要在 <details> 裡（預設收起，沒有 open）");
  assert.ok(xh.slice(d, e).includes("帝京景物略"), "典故原文要在折疊裡");
  const outside = (xh.slice(0, d) + xh.slice(e)).replace(/\/\*[\s\S]*?\*\//g, "");   /* 註解不算畫面 */
  assert.ok(!/帝京景物略/.test(outside), "典故不能在折疊外");
  assert.ok(/<details class="lsn-more"><summary>棋理說明<\/summary>\$\{Ls\.x\.map/.test(lsn), "唐站棋理要收進「棋理說明」折疊");
  assert.ok(!/T\.meet/.test(lsn), "唐站地點不再接「遇見……」");
  assert.ok(!lsn.replace(/\/\*[\s\S]*?\*\//g, "").includes("三步走完"), "「三步走完」清單已縮成一行");
}
function checkShort(osc, jh) {
  const top = /<div class="pad osc"><p class="osc-sub">\$\{oscL\("([^"]+)"/.exec(osc); assert.ok(top, "找不到開局棋路頂部說明");
  assert.ok(han(top[1]) <= 25, "開局棋路頂部說明太長：" + top[1]);
  const intro = /jhL\("(萬曆年間[^"]+)"/.exec(jh); assert.ok(intro, "找不到初入江湖說明");
  assert.ok(han(intro[1]) <= 35, "初入江湖說明太長：" + intro[1]);
}

test("① 大百科每張卡都有 20 字內的短句", () => checkCards(CX, MNQ, OSC));
test("① cxCard 實跑：卡片顯示短句、不顯示長說明", () => checkRender(CX));
test("② 新句子英文都翻得出、頂部句型", () => checkEn(I));
test("③ 典故、棋理收進折疊；唐站地點只寫地名", () => checkFold(XH, LSN));
test("③ 開局棋路、初入江湖說明在字數內", () => checkShort(OSC, JH));

/* 改壞：原文一定要找得到、替換後一定不同，印出改了什麼 */
function mut(name, src, a, b) {
  const k = typeof a === "string" ? src.indexOf(a) : src.search(a); assert.ok(k >= 0, "改壞沒套上（原文找不到）：" + name);
  const out = src.replace(a, b); assert.notEqual(out, src, "改壞沒套上：" + name); console.log("改壞：" + name + "（第 " + k + " 字起）"); return out;
}
test("④ 改壞驗證：每一種改壞都要被抓到", () => {
  const cases = [
    ["cxCard 改回顯示 say", (n) => checkRender(mut(n, CX, "esc(c.sh||c.say)", "esc(c.say)"))],
    ["拿掉 xp 卡的短句", (n) => checkCards(mut(n, CX, ',sh:"下棋、解題、過關都會加修為。"', ""), MNQ, OSC)],
    ["拿掉十派掌門卡的短句", (n) => checkCards(CX, MNQ, mut(n, OSC, ',sh:"十派掌門，贏過一位修為 +30。"', ""))],
    ["拿掉一條英文", (n) => checkEn(mut(n, I, /\n\s*"棋理說明":[^\n]*/, ""))],
    ["拿掉頂部句型", (n) => checkEn(mut(n, I, "類收集的平均(?:", "類收集平均(?:"))],
    ["典故移出折疊", (n) => checkFold(mut(n, XH, '<details class="card xh-hist">', '<div class="card xh-hist">'), LSN)],
    ["唐站地點接回遇見", (n) => checkFold(XH, mut(n, LSN, '<p class="lsn-where">📍 ${esc(T.place||nm)}</p>', '<p class="lsn-where">📍 ${esc(T.place||nm)}${T.meet?"・遇見"+esc(T.meet):""}</p>'))],
    ["開局棋路說明改回長版", (n) => checkShort(mut(n, OSC, "挑一派讓隊友拜師練習，一般對局不受影響。", "門派用真實的開局命名。已加入隊伍的七星可以各自拜師、各自練；一般對局不受影響，不用先入派。"), JH)],
    ["三步清單加回來", (n) => checkFold(XH, mut(n, LSN, '<p class="lsn-steps">', '<p class="lsn-steps">三步走完'))],
    ["初入江湖改回兩段長版", (n) => checkShort(OSC, mut(n, JH, "萬曆年間，江淮十州有十個門派開館授棋，每派都有掌門等你挑戰。", "萬曆年間，淮水、運河與長江，把江淮十州串成一條棋路。雲河棋會的十個門派各據一方山水、開館授棋。"))],
  ];
  for (const [name, fn] of cases) { let thrown = null; try { fn(name) } catch (e) { thrown = e }
    assert.ok(thrown && !/改壞沒套上/.test(thrown.message), "改壞沒被抓到或沒套上：" + name + (thrown ? "：" + thrown.message : "")) }
});
