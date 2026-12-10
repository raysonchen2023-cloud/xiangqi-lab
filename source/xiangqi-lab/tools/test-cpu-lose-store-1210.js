// 12/10 下載量 PDCA v4：電腦對弈輸了、和局，結果視窗多一行小字「裝 App，離線再練一盤」；贏棋照舊是原本那一列。
// 驗：①真的跑 07rv 的 xqStoreLineHTML：手機只給自己那一家、桌面兩家、來源分 cpu_lose／cpu_draw、原生 App 不出 ②真的跑 08b 結果視窗那一段：贏、和、輸各出哪一種 ③英文字典 ④改壞驗證
// 用法：node source/run-tests.js test-cpu-lose-store-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const RV = rd("07rv-review.js"), CG = rd("08b-cpugame.js"), I18N = rd("07i18n.js");
const UA = { and: "Mozilla/5.0 (Linux; Android 14; Pixel 8) Chrome/131.0 Mobile", ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari", desk: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0" };
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞的目標要剛好出現一次：" + a.slice(0, 50)); return s.replace(a, () => b) };

function load(rv, ua, nat) {
  const c = vm.createContext({ navigator: { userAgent: ua, maxTouchPoints: ua === UA.desk ? 0 : 5 }, xqNat: () => !!nat, document: {}, window: {} });
  const a = rv.indexOf("const RV={"), b = rv.indexOf("function rvPlat("), d = rv.indexOf("const RV_PT="); assert.ok(a >= 0 && b > a && d > b);
  vm.runInContext(rv.slice(a, b) + "\n" + rv.slice(d), c); return c;
}
const links = (h) => [...h.matchAll(/<a [^>]*href="([^"]+)"[^>]*>([^<]*)<\/a>/g)].map((m) => ({ url: m[1], txt: m[2], tag: m[0] }));
const med = (u) => new URLSearchParams(new URL(u).searchParams.get("referrer")).get("utm_medium");
function chkLine(rv) {
  for (const m of ["cpu_lose", "cpu_draw"]) {
    const a = links(load(rv, UA.and).xqStoreLineHTML(m)); assert.equal(a.length, 1, "Android 手機只給一家"); assert.ok(a[0].url.startsWith("https://play.google.com/")); assert.equal(med(a[0].url), m, "來源要分開記"); assert.equal(a[0].txt, "📲 裝 App，離線再練一盤");
    const i = links(load(rv, UA.ios).xqStoreLineHTML(m)); assert.equal(i.length, 1, "iPhone 只給一家"); assert.ok(i[0].url.startsWith("https://apps.apple.com/tw/app/id6838687194"));
    const d = links(load(rv, UA.desk).xqStoreLineHTML(m)); assert.deepEqual(d.map((x) => x.txt), ["App Store", "Google Play"], "桌面兩家都列");
    for (const x of [...a, ...i, ...d]) { assert.match(x.tag, /target="_blank" rel="noopener"/); assert.match(x.tag, /min-height:44px/, "手指按得到") }
    for (const ua of Object.values(UA)) assert.equal(load(rv, ua, true).xqStoreLineHTML(m), "", "原生 App 不出");
  }
}
/* 從 08b 結果視窗把「+XPL+QKN+(…下載列…)+(st.blind」中間那段運算式切出來實跑 */
function pick(cg, win, draw0) {
  const k = "+XPL+QKN+(win&&", a = cg.indexOf(k), b = cg.indexOf("+(st.blind?", a); assert.equal(cg.split(k).length, 2); assert.ok(b > a);
  return vm.runInNewContext("''" + cg.slice(a + "+XPL+QKN".length, b), { win, draw0, xqStoreRowHTML: (m) => "[列 " + m + "]", xqStoreLineHTML: (m) => "[小字 " + m + "]" });
}
function chkResult(cg) {
  assert.equal(pick(cg, true, false), "[列 cpu_result]", "贏棋照舊，不多一行"); assert.equal(pick(cg, false, true), "[小字 cpu_draw]", "和局"); assert.equal(pick(cg, false, false), "[小字 cpu_lose]", "輸棋");
}
const chkEn = (s) => assert.ok(s.includes('"📲 裝 App，離線再練一盤":"📲 Get the app and try again offline"'), "英文字典要有這一句");

test("〔行為〕小字下載列：照平台給商店、來源分開、原生不出", () => chkLine(RV));
test("〔行為〕結果視窗：贏棋照舊，輸棋、和局各記各的來源", () => chkResult(CG));
test("〔原始碼〕英文字典有這一句", () => chkEn(I18N));
test("〔行為〕改壞驗證：每一種都要抓到", () => {
  const bad = [
    ["原生 App 也出", () => swap(RV, 'function xqStoreLineHTML(med){if(typeof xqNat==="function"&&xqNat())return"";', "function xqStoreLineHTML(med){"), chkLine],
    ["來源寫死成贏棋", () => swap(RV, 'min-height:44px;padding:0 8px;color:inherit;text-decoration:underline;text-underline-offset:3px" href="${xqStoreUrl(q,med)}"', 'min-height:44px" href="${xqStoreUrl(q,"cpu_result")}"'), chkLine],
    ["手機也給兩家", () => swap(RV, 'text-align:center">${p==="both"?`<span>', 'text-align:center">${true?`<span>'), chkLine],
    ["連結太矮", () => swap(RV, "min-height:44px;", ""), chkLine],
    ["輸棋不出", () => swap(CG, "(!win&&typeof xqStoreLineHTML", "(draw0&&typeof xqStoreLineHTML"), chkResult],
    ["贏棋也多一行", () => swap(CG, "(!win&&typeof xqStoreLineHTML", "(typeof xqStoreLineHTML"), chkResult],
    ["和局、輸棋不分", () => swap(CG, 'draw0?"cpu_draw":"cpu_lose"', '"cpu_lose"'), chkResult],
    ["少了英文", () => swap(I18N, '"📲 裝 App，離線再練一盤"', '"📲 裝 App"'), chkEn],
  ];
  for (const [n, mk, chk] of bad) { const s = mk(); assert.throws(() => chk(s), (e) => { console.log(`  改壞「${n}」→ 抓到：${String(e.message).split("\n")[0].slice(0, 70)}`); return true }, "沒抓到：" + n) }
});
