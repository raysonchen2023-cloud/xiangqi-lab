// 12/22 首頁頂欄重新排版（開發者選「方案 A 時辰與旅程」）：07z6b-hometop.js。
// 驗法：vm 真的跑 hmaTexts（一行字的幾種寫法）、hmaPick（挑放得下的）、hmaFit（標題縮字、離線牌）、hmaSync（進首頁掛上、離開拿掉）；靜態查樣式和接線；附改壞驗證。
// 真的長相、點不點得到，在無頭 Chrome 逐寬度量（PR 附表）。
// 用法：node source/run-tests.js test-home-top-1222.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db"), rd = f => fs.readFileSync(path.join(DB, f), "utf8").replace(/\r\n/g, "\n");
const H0 = rd("m/07z6b-hometop.js"), HTML = rd("m.html"), CSS = rd("m.css");
const cls = a => { const s = new Set(a); return { contains: k => s.has(k), add: (...k) => k.forEach(x => s.add(x)), remove: (...k) => k.forEach(x => s.delete(x)), toggle: (k, v) => { v = v === undefined ? !s.has(k) : v; v ? s.add(k) : s.delete(k); return v } } };
/* 假頁面：一個字寬＝字級（全形）或字級一半（半形），夠判斷「放不放得下」 */
const tw = (t, px) => [...t].reduce((n, c) => n + (c.charCodeAt(0) > 255 ? px : px / 2), 0);
function page({ W = 160, iw = 390, en = false, day = 1, off = false, home = true, clk = true } = {}, H = H0) {
  const E = {}, el = (id, tag) => { const e = { id, tag, kids: [], dataset: {}, attrs: {}, classList: cls([]), txt: "", _st: {}, parentNode: null,
    style: { setProperty(k, v) { e._st[k] = v }, removeProperty(k) { delete e._st[k] }, set fontSize(v) { if (v) e._st["font-size"] = v; else delete e._st["font-size"] }, set display(v) { e._st.display = v } },
    setAttribute(k, v) { e.attrs[k] = v }, getAttribute: k => e.attrs[k], focus() {}, get textContent() { return e.kids.length ? e.kids.map(k => k.textContent).join("") : e.txt }, set textContent(v) { e.kids = []; e.txt = v },
    replaceChildren(...k) { e.kids = k }, get lastChild() { return e.last || (e.last = { textContent: "" }) },
    after(x) { x.parentNode = e.parentNode; E[x.id] = x }, before(x) { x.parentNode = e.parentNode; E[x.id] = x }, remove() { delete E[e.id]; e.parentNode = null },
    getBoundingClientRect: () => ({ width: e.id === "title" ? W : e.id === "offChip" ? (E.topbar.classList.contains("hma-oi") ? 28 : 72) : 0 }) }; return e };
  const add = id => { const e = el(id); E[id] = e; e.parentNode = E.topbar || null; return e };
  add("topbar"); if (clk) E.topbar.classList.add("clk-on"); add("title").txt = en ? "Xiangqi Qianqiu" : "象棋千秋"; add("hmArtCol"); add("hmArt"); add("meChip"); if (off) add("offChip");
  const c = vm.createContext({ innerWidth: iw, console, DATE: 0, document: { head: { append() {} }, getElementById: id => E[id] || null, createElement: t => el("", t), createTextNode: t => ({ textContent: t }), addEventListener() {},
    createRange: () => { let x; return { selectNodeContents: n => (x = n), getBoundingClientRect: () => ({ width: tw(x.textContent, parseFloat(x._st["font-size"] || (x.id === "title" ? 23 : 13))) }) } } },
    hmArtHome: () => c.HOME, HOME: home, CLK_ZHI: ["子", "丑", "寅", "卯", "辰"], clkIdx: () => 4, CLK_TERM_PY: { 冬至: "Dongzhi" }, clkEraZh: () => "秦・", sw7Born: () => (day ? 1 : 0), sw7OnDay: () => day, sw7Term: () => "冬至", tmxEn: () => en,
    tmxT: s => ({ 辰時: "7–9 am", "⛵ 還沒登船": "⛵ Not aboard" })[s] || s.replace("秦・", "Qin · ").replace(/第 (\d+) 天/, "Day $1"), xpInfo: () => ({ L: 7 }), vibrate() {} });
  vm.runInContext(H + "\n;hmaSync()", c); return { c, E, run: s => vm.runInContext(s, c) };
}
const Tx = (o, H) => JSON.parse(page(o, H).run("JSON.stringify(hmaTexts().map(x=>x.join('|')))"));

function check(H) {
  assert.deepEqual(Tx({}, H), ["辰時|⛵ 秦・第 1 天・冬至", "辰時|第 1 天・冬至", "辰時|冬至", "辰時|"], "中文由長到短");
  assert.deepEqual(Tx({ en: true, day: 12 }, H), ["7–9 am|⛵ Qin · Day 12 · Dongzhi", "7–9 am|Day 12 · Dongzhi", "7–9 am|Dongzhi", "7–9 am|"], "英文由長到短");
  assert.deepEqual(Tx({ day: 0 }, H)[1], "辰時|還沒登船・冬至", "還沒登船不寫天數");
  let p = page({ W: 260 }, H); assert.equal(p.E.hmLine.textContent, "辰時・⛵ 秦・第 1 天・冬至", "寬：寫最長的");
  p = page({ W: 110 }, H); assert.equal(p.E.hmLine.textContent, "辰時・冬至", "窄：只留節氣"); assert.equal(p.E.title._st["font-size"], "23px");
  p = page({ W: 110, en: true }, H); assert.equal(p.E.title._st["font-size"], "13px", "英文標題縮到 13 為止，不折行"); assert.ok(p.E.topbar.classList.contains("hm-a"));
  assert.equal(page({ W: 80, en: true }, H).E.title._st["font-size"], "13px", "再窄也不縮到 13 以下");
  p = page({ W: 110, en: true, off: true }, H); assert.equal(p.E.hmLine.textContent, "7–9 am"); assert.ok(p.E.topbar.classList.contains("hma-oi"), "離線又放不下：離線牌只留圖示");
  p = page({ W: 260, off: true }, H); assert.ok(!p.E.topbar.classList.contains("hma-oi"), "放得下：離線牌照常有字");
  assert.equal(p.E.meChip.dataset.lv, "Lv 7", "角色格下面的等級"); assert.equal(p.E.hmMenu.attrs["aria-expanded"], "false");
  p.E.hmMenu.onclick({ stopPropagation() {} }); assert.ok(p.E.topbar.classList.contains("hma-open") && p.E.hmMenu.attrs["aria-expanded"] === "true", "點選單會打開");
  p.run("hmaShut()"); assert.ok(!p.E.topbar.classList.contains("hma-open") && p.E.hmMenu.attrs["aria-expanded"] === "false");
  p.c.HOME = false; p.run("hmaSync()"); assert.ok(!p.E.topbar.classList.contains("hm-a") && !p.E.hmLine && !p.E.hmMenu && !p.E.title._st["font-size"], "離開首頁：全部還原");
  assert.ok(!page({ home: false }, H).E.hmMenu, "別的頁不掛");
  assert.ok(page({ clk: false }, H).E.topbar.classList.contains("hm-nc"), "沒有星晷：左邊不留空位");
  for (const x of ["#title{grid-area:1/2;align-self:end;min-width:0;max-height:none!important;padding:0!important;margin:0;line-height:1.3!important;white-space:nowrap!important", "min-width:44px;height:58px;min-height:44px", 'content:"地圖"', 'content:"Map"', "html.gapfix body #topbar.hm-a"]) assert.ok(H.includes(x), "樣式：" + x.slice(0, 40));
  assert.ok(!/font-size:(?:\d|1[01])px/.test(H.replace(/font-size:0!important/g, "")), "玩家要讀的字最小 12px");
}
test("首頁頂欄：一行字、標題縮字、離線牌、選單開關、進出首頁", () => check(H0));
test("m.html 收進來，排在 07z（hmArtTop）和 07z6（地圖鈕）後面；高對比時頂欄是黑字", () => {
  const at = f => HTML.indexOf("//#include m/" + f); assert.ok(at("07z6b-hometop.js") > at("07z6-sitemap.js") && at("07z6-sitemap.js") > at("07z-homemap.js") && at("07z-homemap.js") > 0);
  assert.ok(CSS.includes("html[data-hct] .topbar{--barink:#000000!important;color:#000000}"));
});
test("〔混合〕改壞驗證：每種改壞都要抓到（原樣是對照組）", () => {
  check(H0);
  for (const [n, a, b] of [
    ["一行字永遠寫最長", "if(wd(t)<=max)return t", "return t"], ["標題不縮", "for(;s>=13;s--)", "for(;s>=23;s--)"], ["標題縮過頭", "for(;s>=13;s--)", "for(;s>=8;s--)"],
    ["離線牌不讓位", 'if(w(l)>room())tb.classList.add("hma-oi")', ""], ["離開首頁不還原", 'tb.classList.remove("hm-a","hm-nc","hma-open","hma-oi")', ""],
    ["別的頁也掛", '!hmArtHome()||!document', "!document"], ["選單打不開", 'tb.classList.toggle("hma-open",o)', ""], ["標題可以折行", "line-height:1.3!important;white-space:nowrap!important", "line-height:1.3!important"], ["等級不寫", "m.dataset.lv=l", "0"]
  ]) { const H = H0.replace(a, b); assert.notEqual(H, H0, n + "：改壞沒套上"); assert.throws(() => check(H), undefined, n + "：沒抓到"); }
});
