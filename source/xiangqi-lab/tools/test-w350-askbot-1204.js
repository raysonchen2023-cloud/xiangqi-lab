// W350（12/04 開發者 iPhone 截圖「為什麼答非所問」）：問小帥的建議問題第一顆是場景提示「這頁還有 6 件東西沒看過，點點畫裡的東西吧」，
// 點了拿整句查維基，第一筆是「李登輝」。兩個錯疊在一起，這支各自鎖住：
//   ① 場景提示（07w6-sceneinfo.js 的 sciSay）不進 09-askbot.js 的 BOT_SAID（建議問題），一般閒聊照收；
//   ② worldWiki 不再直接拿全文搜尋第一筆：先用條目名直接查，查不到才在前 5 筆裡挑條目名跟問句真的有關的，都不符就不答。
// 不開瀏覽器、不連網路：vm 載入真的程式片段，fetch 是假的（假資料照 12/04 實際查到的維基結果寫）。
// 用法：node --test xiangqi-lab/tools/test-w350-askbot-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const ASK0 = rd("09-askbot.js"), SCI0 = rd("07w6-sceneinfo.js");
const NAG6 = "這頁還有 6 件東西沒看過，點點畫裡的東西吧", NAG4 = "這頁還有 4 件東西沒看過";

/* 抽出要跑的片段 */
const cut = (src, re, nm) => { const m = src.match(re); if (!m) throw new Error("抽不出 " + nm); return m[0] };
const parts = (ASK, SCI) => ({
  said: cut(ASK, /^(?:\/\*[\s\S]*?\*\/\n)?(?:const ASK_NOQ=new Set\(\);\n)?const BOT_SAID=\[\];window\.addEventListener\("xq-bot-said".*$/m, "BOT_SAID"),
  sci: cut(SCI, /^let SCI_SAY=[\s\S]*?^function sciSay\(t\)\{[\s\S]*?return true\}$/m, "sciSay"),
  wiki: cut(ASK, /^async function worldWiki\(q\)\{[\s\S]*?\n(?=async function worldAsk)/m, "worldWiki"),
});

/* ① 建議問題：window 用真的 EventTarget，捕獲／冒泡照瀏覽器順序跑 */
function saidRun(ASK = ASK0, SCI = SCI0) {
  const P = parts(ASK, SCI), win = new EventTarget();
  const ctx = vm.createContext({ window: win, addEventListener: win.addEventListener.bind(win), CustomEvent, Date, document: { body: { classList: { contains: () => true } } } });
  vm.runInContext(P.said + "\n" + P.sci + "\nthis.BOT_SAID=BOT_SAID;this.sciSay=sciSay;this.SCI_SAY_=()=>SCI_SAY;this.clr=()=>{SCI_SAY=['',0]};", ctx);
  const botSay = (t) => win.dispatchEvent(new CustomEvent("xq-bot-said", { detail: t }));
  ctx.sciSay(NAG6); ctx.clr(); ctx.sciSay(NAG4); ctx.clr();
  botSay("炮打隔山，中間要有一個子");
  return Array.from(ctx.BOT_SAID);
}

/* ② worldWiki：假維基。TITLES＝條目名直接查得到的；SEARCH＝全文搜尋回傳（照 12/04 實查） */
const TITLES = { "李登輝": "李登輝" };
const SEARCH = {
  "這頁還有 6 件東西沒看過 點點畫裡的東西吧": ["李登輝", "看呀米奇", "平凡職業造就世界最強"],
  "這頁還有 4 件東西沒看過": ["關於我在無意間被隔壁的天使變成廢柴這件事", "1973年帕斯卡古拉事件", "哈利·波特与死亡圣器"],
  "黑洞": ["黑洞", "黑洞熵", "超大質量黑洞"],
  "珍珠奶茶怎麼做": ["珍珠奶茶", "奶茶"],
  "這頁還有六件東西沒看過": ["東西", "李登輝"],
};
function wikiRun(q, ASK = ASK0) {
  const P = parts(ASK, SCI0), URLS = [];
  const fetch = async (u) => {
    URLS.push(u); const p = new URL(u).searchParams;
    let body;
    if (p.get("prop") === "extracts") { const t = p.get("titles"); body = { query: { pages: { 1: { title: t, extract: t + " 的介紹。" } } } } }
    else if (p.get("list") === "search") { const k = p.get("srsearch"); if (!SEARCH[k]) throw new Error("假維基沒有這個搜尋：" + JSON.stringify(k)); body = { query: { search: SEARCH[k].map((title) => ({ title })) } } }
    else if (p.has("titles")) { const t = p.get("titles"); body = { query: { pages: TITLES[t] ? { 7: { title: TITLES[t] } } : { "-1": { title: t, missing: "" } } } } }
    else throw new Error("沒想到的網址：" + u);
    return { json: async () => body };
  };
  const ctx = vm.createContext({ fetch, encodeURIComponent, URL });
  vm.runInContext(P.wiki + "\nthis.worldWiki=worldWiki;", ctx);
  return ctx.worldWiki(q).then((r) => ({ r, URLS }));
}
async function wikiCases(ASK = ASK0) {
  const out = {};
  out.nag6 = (await wikiRun(NAG6, ASK)).r === null;
  out.nag4 = (await wikiRun(NAG4, ASK)).r === null;
  out.short = (await wikiRun("這頁還有六件東西沒看過", ASK)).r === null;
  const lee = (await wikiRun("李登輝是誰", ASK)).r; out.lee = !!lee && lee.title === "李登輝";
  const bh = (await wikiRun("黑洞是什麼", ASK)).r; out.blackhole = !!bh && bh.title === "黑洞";
  const tea = (await wikiRun("珍珠奶茶怎麼做", ASK)).r; out.tea = !!tea && tea.title === "珍珠奶茶";
  return out;
}
const ALL = { nag6: true, nag4: true, short: true, lee: true, blackhole: true, tea: true };

test("① 場景提示「這頁還有 N 件東西沒看過」不會變成問小帥的建議問題；小帥一般的話照收", () => {
  assert.deepEqual(saidRun(), ["炮打隔山，中間要有一個子"]);
});

test("② 截圖那兩句不再答成「李登輝」或不相干的條目；只湊到兩個字的條目（東西）也不採用", async () => {
  const c = await wikiCases();
  assert.equal(c.nag6, true, "「這頁還有 6 件…」不能答"); assert.equal(c.nag4, true, "「這頁還有 4 件…」不能答"); assert.equal(c.short, true, "只對到「東西」不能答");
});

test("② 正常的問題照樣查得到：條目名直接查（李登輝是誰）、搜尋第一筆就是（黑洞是什麼）、問句裡含條目名（珍珠奶茶怎麼做）", async () => {
  const c = await wikiCases();
  assert.equal(c.lee, true); assert.equal(c.blackhole, true); assert.equal(c.tea, true);
  const { URLS } = await wikiRun("李登輝是誰");
  assert.ok(URLS.some((u) => /converttitles=1/.test(u)), "先用條目名直接查，而且讓維基處理繁簡");
});

test("改壞驗證：拿掉任一處修正，上面的測試都要抓到", async () => {
  const muts = [
    ["09-askbot.js", "&&!ASK_NOQ.has(s)&&", "&&"],
    ["07w6-sceneinfo.js", "try{if(typeof ASK_NOQ!==\"undefined\")ASK_NOQ.add(t)}catch(e){}", ""],
    ["09-askbot.js", "return!!k&&!!kt&&((kt.includes(k)&&k.length*3>=kt.length)||k.includes(kt))", "return true"],
    ["09-askbot.js", "(kt.includes(k)&&k.length*3>=kt.length)", "kt.includes(k)"],
  ];
  for (const [f, a, b] of muts) {
    const src = f === "09-askbot.js" ? ASK0 : SCI0;
    assert.equal(src.split(a).length, 2, "改壞位置找不到：" + a);
    const bad = src.replace(a, () => b);
    const said = f === "09-askbot.js" ? saidRun(bad, SCI0) : saidRun(ASK0, bad);
    const wc = f === "09-askbot.js" ? await wikiCases(bad) : ALL;
    const caught = JSON.stringify(said) !== JSON.stringify(["炮打隔山，中間要有一個子"]) || JSON.stringify(wc) !== JSON.stringify(ALL);
    assert.ok(caught, "改壞了卻沒被抓到：" + f + " " + a);
  }
});
