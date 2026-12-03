// W258（12/3）英文模式「我的開局」推薦練習的說明中英夾雜（例如「…先看大師下最常見的 中炮, Focus on前 10 回合how to develop pieces…」）。
//   04-stats.js 的 recommendGames 改成英文模式整句英文（標題、說明、底下小字），開局名用 REC_OPEN_EN 翻（「屏風馬（對中炮）」→「Screen Horses (vs Central Cannon)」）。
//   ① 英文模式：none／ok（兩項都有、只有開局、偏中局）／weak（開局、中局）／棋庫找不到該開局（miss）／棋庫讀不到（noBook）都沒有中日韓文字。
//      白名單：<div class="st-list"> 裡的對局按鈕（大師棋庫的棋手人名、棋庫原本的開局名、紅／黑圓點），是資料不是說明，不檢查。
//   ② 中文模式：輸出跟改之前（main d23f3157）逐字相同，期望值是改之前用同一套假資料跑出來的。
//   ③ 改壞：英文分支拿掉、開局名不翻、中文模式走英文分支，都要紅。
// 不開瀏覽器：用 vm 載入真的 04-stats.js（OPEN_KW 到 recommendGames 結尾）和 07i18n.js 的 PURE 區段＋i18nLang。
// 用法：node --test xiangqi-lab/tools/test-w258-rec-en-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "04-stats.js"), "utf8").replace(/\r\n/g, "\n");
const I18N = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07i18n.js"), "utf8").replace(/\r\n/g, "\n");
const PURE = (() => {
  const a = I18N.indexOf("#I18N-PURE-BEGIN"), b = I18N.indexOf("/* #I18N-PURE-END */"), L = I18N.split("\n").find((l) => l.startsWith("function i18nLang("));
  assert.ok(a > 0 && b > a && L, "07i18n.js 找不到 PURE 區段或 i18nLang");
  return I18N.slice(I18N.indexOf("\n", a) + 1, b) + "\n" + L;
})();
const CJK = /[\u2e80-\u9fff\u3000-\u303f\uf900-\ufaff\uff00-\uffef]/;
/* 大師棋庫假資料：紅勝、黑勝的中炮對屏風馬都有，巡河炮一盤都沒有（走 miss） */
const ITEMS = [
  { id: "a1", open: "C00 中炮对屏风马", result: "紅勝", red: "许银川", black: "吕钦", year: 2001 },
  { id: "a2", open: "C01 中炮过河车对屏风马", result: "紅勝", red: "许银川", black: "胡荣华", year: 2002 },
  { id: "a3", open: "C02 中炮对屏风马", result: "黑勝", red: "赵国荣", black: "许银川", year: 2003 },
  { id: "a4", open: "C03 中炮对屏风马", result: "黑勝", red: "柳大华", black: "许银川", year: 2004 },
  { id: "a5", open: "A01 仙人指路对卒底炮", result: "紅勝", red: "许银川", black: "陶汉明", year: 2005 },
  { id: "a6", open: "C04 中炮对屏风马", result: "紅勝", red: "许银川", black: "王天一", year: 2006 },
];
const SCEN = {
  none: { T: { r: {}, b: {} }, mid: { g: 0, o: 0, b: 0 } },
  okOpen: { T: { r: { "中炮": { n: 5, acc: [80, 85] } }, b: {} }, mid: { g: 15, o: 5, b: 0 } },
  okMid: { T: { r: { "中炮": { n: 5, acc: [95] } }, b: {} }, mid: { g: 12, o: 9, b: 0 } },
  okOnlyOpen: { T: { r: { "中炮": { n: 5, acc: [90] } }, b: {} }, mid: { g: 1, o: 0, b: 0 } },
  weakOpen: { T: { r: {}, b: { "屏風馬（對中炮）": { n: 4, acc: [60] } } }, mid: { g: 0, o: 0, b: 0 } },
  weakMid: { T: { r: { "中炮": { n: 6, acc: [90] } }, b: {} }, mid: { g: 8, o: 12, b: 0 }, midBy: { "中炮": { g: 2, o: 5, b: 0 } } },
  miss: { T: { r: { "巡河炮": { n: 3, acc: [50] } }, b: {} }, mid: { g: 0, o: 0, b: 0 } },
  noBook: { T: { r: {}, b: {} }, mid: { g: 0, o: 0, b: 0 }, noBook: true },
};
/* patch＝[原文, 改壞]，要剛好出現一次 */
function load(patch) {
  let s = SRC;
  if (patch) { assert.equal(s.split(patch[0]).length, 2, "改壞點要剛好一處：" + patch[0].slice(0, 60)); s = s.replace(patch[0], () => patch[1]) }
  const a = s.indexOf("const OPEN_KW="), b = s.indexOf("// ================= 我的戰績");
  assert.ok(a > 0 && b > a, "04-stats.js 找不到 OPEN_KW～我的戰績 這一段");
  const code = PURE + "\n" + s.slice(a, b) + "\nthis.R={recommendGames,OPEN_KW,REC_OPEN_EN:typeof REC_OPEN_EN===\"undefined\"?null:REC_OPEN_EN};";
  return async (sc, en) => {
    const out = [], st = {};
    const ctx = {
      Math: Object.create(Math), location: {}, vibrate() {},
      document: { createElement: () => ({ innerHTML: "", querySelectorAll: () => [] }) },
      store: { get: (k, d) => (k === "lang" ? (en ? "en" : "zh") : (k in st ? st[k] : d)), set: (k, v) => { st[k] = v } },
      api: async () => { if (sc.noBook) throw new Error("offline"); return { items: ITEMS } },
      esc: (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"),
      oppTw: (x) => x,
    };
    ctx.Math.random = () => 0;
    vm.createContext(ctx); vm.runInContext(code, ctx);
    await ctx.R.recommendGames({ isConnected: true, querySelector: () => null, insertBefore: (e) => out.push(e.innerHTML) }, sc.T, sc.mid, sc.midBy || {});
    assert.equal(out.length, 1, "推薦那塊要放一次");
    return { html: out[0], R: ctx.R };
  };
}
/* 對局按鈕（棋手人名、棋庫開局名）是資料，拿掉再查 */
const prose = (h) => h.replace(/<div class="st-list">[\s\S]*?<\/div>\n/, "");
const cjkIn = async (run) => { const bad = []; for (const [k, sc] of Object.entries(SCEN)) { const h = prose((await run(sc, true)).html); if (CJK.test(h)) bad.push(k + "：" + h.match(new RegExp(".{0,30}" + CJK.source + ".{0,30}"))[0]) } return bad };
const zhDiff = async (run) => { const bad = []; for (const [k, sc] of Object.entries(SCEN)) if ((await run(sc, false)).html !== ZH[k]) bad.push(k); return bad };

/* 改之前（main d23f3157）的中文輸出 */
const ZH = {
 "none": "<div class=\"sec-t\" data-kj2k=\"scr\">推薦練習<small>入門</small></div><div class=\"card\"><p style=\"margin:0 0 8px;line-height:1.7\">還沒有足夠評過等的對局可以判斷你的強弱（下完幾盤、Pikafish 評完等就會改成針對你的弱點推薦）。先看大師下最常見的 <b>中炮</b>，重點看<b>前 10 回合</b>怎麼出子、佔位。</p>\n    <div class=\"st-list\"><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a2\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 胡荣华</b><span>2002・中炮过河车对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a6\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 王天一</b><span>2006・中炮对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a1\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 吕钦</b><span>2001・中炮对屏风马</span></span><span class=\"r muted\">›</span></button></div>\n    <p class=\"muted\" style=\"font-size:12px;margin:8px 0 0\">每次打開這頁會換不同的 3 盤。<!-- 意見回饋 607：推演的位置寫錯，改成實際的按鈕 -->也可以用下面的「🔍 分析 →『▶ 推演這條變化』」，或直接點棋子試走別的走法。</p></div>",
 "okOpen": "<div class=\"sec-t\" data-kj2k=\"scr\">推薦練習<small>保持手感</small></div><div class=\"card\"><p style=\"margin:0 0 8px;line-height:1.7\">你的開局準確度 <b>83</b>、中局正招 <b>75%</b>都不錯 👍 再加強相對弱的開局：下面 3 盤是大師下 <b>中炮</b>、紅方贏的對局，重點看<b>前 10 回合</b>怎麼出子、佔位。</p>\n    <div class=\"st-list\"><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a2\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 胡荣华</b><span>2002・中炮过河车对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a6\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 王天一</b><span>2006・中炮对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a1\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 吕钦</b><span>2001・中炮对屏风马</span></span><span class=\"r muted\">›</span></button></div>\n    <p class=\"muted\" style=\"font-size:12px;margin:8px 0 0\">每次打開這頁會換不同的 3 盤。<!-- 意見回饋 607：推演的位置寫錯，改成實際的按鈕 -->也可以用下面的「🔍 分析 →『▶ 推演這條變化』」，或直接點棋子試走別的走法。</p></div>",
 "okMid": "<div class=\"sec-t\" data-kj2k=\"scr\">推薦練習<small>保持手感</small></div><div class=\"card\"><p style=\"margin:0 0 8px;line-height:1.7\">你的開局準確度 <b>95</b>、中局正招 <b>57%</b>都不錯 👍 再加強相對弱的中局：下面 3 盤是大師下 <b>中炮</b>、紅方贏的對局，重點看<b>第 11 回合以後</b>怎麼找攻擊點、怎麼兌子。</p>\n    <div class=\"st-list\"><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a2\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 胡荣华</b><span>2002・中炮过河车对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a6\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 王天一</b><span>2006・中炮对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a1\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 吕钦</b><span>2001・中炮对屏风马</span></span><span class=\"r muted\">›</span></button></div>\n    <p class=\"muted\" style=\"font-size:12px;margin:8px 0 0\">每次打開這頁會換不同的 3 盤。<!-- 意見回饋 607：推演的位置寫錯，改成實際的按鈕 -->也可以用下面的「🔍 分析 →『▶ 推演這條變化』」，或直接點棋子試走別的走法。</p></div>",
 "okOnlyOpen": "<div class=\"sec-t\" data-kj2k=\"scr\">推薦練習<small>保持手感</small></div><div class=\"card\"><p style=\"margin:0 0 8px;line-height:1.7\">你的開局準確度 <b>90</b>都不錯 👍 再加強相對弱的開局：下面 3 盤是大師下 <b>中炮</b>、紅方贏的對局，重點看<b>前 10 回合</b>怎麼出子、佔位。</p>\n    <div class=\"st-list\"><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a2\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 胡荣华</b><span>2002・中炮过河车对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a6\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 王天一</b><span>2006・中炮对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a1\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 吕钦</b><span>2001・中炮对屏风马</span></span><span class=\"r muted\">›</span></button></div>\n    <p class=\"muted\" style=\"font-size:12px;margin:8px 0 0\">每次打開這頁會換不同的 3 盤。<!-- 意見回饋 607：推演的位置寫錯，改成實際的按鈕 -->也可以用下面的「🔍 分析 →『▶ 推演這條變化』」，或直接點棋子試走別的走法。</p></div>",
 "weakOpen": "<div class=\"sec-t\" data-kj2k=\"scr\">推薦練習<small>加強開局</small></div><div class=\"card\"><p style=\"margin:0 0 8px;line-height:1.7\">你的開局準確度平均 <b>60</b>（低於 75），其中 <b>屏風馬（對中炮）</b> 最弱。下面 3 盤是大師下這個開局、黑方贏的對局，重點看<b>前 10 回合</b>怎麼出子、佔位。</p>\n    <div class=\"st-list\"><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a4\"><span class=\"dot w\">黑</span><span class=\"tx\"><b>柳大华 對 许银川</b><span>2004・中炮对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a3\"><span class=\"dot w\">黑</span><span class=\"tx\"><b>赵国荣 對 许银川</b><span>2003・中炮对屏风马</span></span><span class=\"r muted\">›</span></button></div>\n    <p class=\"muted\" style=\"font-size:12px;margin:8px 0 0\">每次打開這頁會換不同的 3 盤。<!-- 意見回饋 607：推演的位置寫錯，改成實際的按鈕 -->也可以用下面的「🔍 分析 →『▶ 推演這條變化』」，或直接點棋子試走別的走法。</p></div>",
 "weakMid": "<div class=\"sec-t\" data-kj2k=\"scr\">推薦練習<small>加強中局</small></div><div class=\"card\"><p style=\"margin:0 0 8px;line-height:1.7\">你的中局正招只有 <b>40%</b>（低於 55%），<b>中炮</b> 進入中局後最容易失誤。下面 3 盤是大師下這個開局、紅方贏的對局，重點看<b>第 11 回合以後</b>怎麼找攻擊點、怎麼兌子。</p>\n    <div class=\"st-list\"><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a2\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 胡荣华</b><span>2002・中炮过河车对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a6\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 王天一</b><span>2006・中炮对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a1\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 吕钦</b><span>2001・中炮对屏风马</span></span><span class=\"r muted\">›</span></button></div>\n    <p class=\"muted\" style=\"font-size:12px;margin:8px 0 0\">每次打開這頁會換不同的 3 盤。<!-- 意見回饋 607：推演的位置寫錯，改成實際的按鈕 -->也可以用下面的「🔍 分析 →『▶ 推演這條變化』」，或直接點棋子試走別的走法。</p></div>",
 "miss": "<div class=\"sec-t\" data-kj2k=\"scr\">推薦練習<small>加強開局</small></div><div class=\"card\"><p style=\"margin:0 0 8px;line-height:1.7\">你最需要加強的 <b>巡河炮</b> 在大師棋庫裡找不到合適的對局，先看大師最常下的 <b>中炮</b>、紅方贏的 3 盤，重點看<b>前 10 回合</b>怎麼出子、佔位。</p>\n    <div class=\"st-list\"><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a2\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 胡荣华</b><span>2002・中炮过河车对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a6\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 王天一</b><span>2006・中炮对屏风马</span></span><span class=\"r muted\">›</span></button><button class=\"st-g\" data-c=\"xuyinchuan\" data-id=\"a1\"><span class=\"dot w\">紅</span><span class=\"tx\"><b>许银川 對 吕钦</b><span>2001・中炮对屏风马</span></span><span class=\"r muted\">›</span></button></div>\n    <p class=\"muted\" style=\"font-size:12px;margin:8px 0 0\">每次打開這頁會換不同的 3 盤。<!-- 意見回饋 607：推演的位置寫錯，改成實際的按鈕 -->也可以用下面的「🔍 分析 →『▶ 推演這條變化』」，或直接點棋子試走別的走法。</p></div>",
 "noBook": "<div class=\"sec-t\" data-kj2k=\"scr\">推薦練習<small>還沒準備好</small></div><div class=\"card\"><p style=\"margin:0;line-height:1.7\">大師對局的棋庫還沒準備好（可能還在下載，或是沒有連上網路）。過一會兒再打開這頁，就會挑 3 盤給你。</p></div>"
};

test("① 英文模式：每一種說明都沒有中日韓文字（對局按鈕除外），開局名翻成英文", async () => {
  const run = load();
  assert.deepEqual(await cjkIn(run), []);
  const w = (await run(SCEN.weakOpen, true)).html;
  assert.match(w, /<b>Screen Horses \(vs Central Cannon\)<\/b> is your weakest/);
  assert.match(w, /won by Black/);
  assert.match((await run(SCEN.miss, true)).html, /found for <b>River-Patrol Cannon<\/b>/);
  assert.match((await run(SCEN.okOpen, true)).html, /opening accuracy <b>83<\/b> and middlegame good-move rate <b>75%<\/b> are solid/);
  assert.match((await run(SCEN.okOnlyOpen, true)).html, /opening accuracy <b>90<\/b> is solid/);
  assert.match((await run(SCEN.noBook, true)).html, /library isn't ready yet/);
  assert.ok((await run(SCEN.none, true)).html.includes('<div class="st-list"><button'), "英文模式照樣列出對局按鈕");
});
test("① OPEN_KW 的每一個開局都有英文名，沒有中文、各不相同", async () => {
  const { R } = await load()(SCEN.none, true);
  const ks = Object.keys(R.OPEN_KW), v = ks.map((k) => R.REC_OPEN_EN[k]);
  assert.deepEqual(ks.filter((k) => !R.REC_OPEN_EN[k] || CJK.test(R.REC_OPEN_EN[k])), []);
  assert.equal(new Set(v).size, v.length);
});
test("② 中文模式：輸出跟改之前逐字相同", async () => {
  assert.deepEqual(Object.keys(ZH).sort(), Object.keys(SCEN).sort());
  assert.deepEqual(await zhDiff(load()), []);
});
test("③ 改壞：英文分支拿掉、開局名不翻、中文走英文分支，都會被擋下", async () => {
  assert.equal((await cjkIn(load(["const EN=recEn();", "const EN=false;"]))).length, Object.keys(SCEN).length, "英文分支拿掉，八種都要紅");
  assert.deepEqual((await cjkIn(load(['"屏風馬":"Screen Horses",', ""]))).map((x) => x.split("：")[0]), ["weakOpen"], "屏風馬不翻，weakOpen 要紅");
  assert.deepEqual((await cjkIn(load(["const recEn=()=>{try{return typeof i18nLang===\"function\"&&i18nLang()===\"en\"}", "const recEn=()=>{try{return false}"]))).length, Object.keys(SCEN).length, "不看語言設定，八種都要紅");
  assert.deepEqual(await zhDiff(load(["if(EN)el.innerHTML=", "if(true)el.innerHTML="])), Object.keys(SCEN).filter((k) => k !== "noBook"), "中文模式走英文分支要紅");
});
