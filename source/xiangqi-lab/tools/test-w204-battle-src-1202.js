/* W204（外部審核第 18 項）：古戰場 300 張戰役卡每張都要有出處。
   旗艦戰役寫在 flag.src，其他卡寫在 histSrc（跟原本 15 張「📜 史實」卡同一個欄位）。
   出處寫到篇名或卷次：正史、《資治通鑑》不能只寫書名。還沒查到有把握出處的卡列在 PENDING（W204 待查），查到填上後要從這裡拿掉。
   出處尚未經史學顧問複核。
   用法 node --test xiangqi-lab/tools/test-w204-battle-src-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
/* 功能 PR 不能改網站 data/：正本放素材原始資料夾 xiangqi-db/art/canju/battles2.json，發布時組版複製到 data/canju/ */
const ART = path.join(__dirname, "..", "..", "xiangqi-db", "art", "canju", "battles2.json");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json")));
const WEB = SITE ? path.join(SITE, "data", "canju", "battles2.json") : null;
const RAW = fs.readFileSync(fs.existsSync(ART) ? ART : WEB, "utf8");
const B = JSON.parse(RAW);

/* W204 待查：沒有把握的出處先不填，等史學顧問或再查證 */
const PENDING = {   /* 12/04 史學顧問（Gemini）複核後 3 張都補上，清單清空；之後再有待查的卡才加回來 */
};
const BOOKS = ["史記", "漢書", "後漢書", "三國志", "晉書", "宋書", "南齊書", "梁書", "陳書", "魏書", "北齊書", "周書", "隋書", "南史", "北史", "舊唐書", "新唐書", "舊五代史", "新五代史", "宋史", "遼史", "金史", "元史", "明史", "清史稿", "資治通鑑"];
const srcOf = (c) => (c.flag ? c.flag.src : c.histSrc);

/* 回傳問題清單；空的＝通過 */
function check(data, pending) {
  const bad = [], cards = Object.values(data.eras).flat(), ids = new Set(cards.map((c) => c.id));
  for (const id of Object.keys(pending)) if (!ids.has(id)) bad.push(id + "：待查清單裡的卡不存在");
  for (const c of cards) {
    const s = srcOf(c);
    if (pending[c.id]) { if (typeof s === "string" && s.trim()) bad.push(c.id + "：已經有出處，請從待查清單拿掉"); continue }
    if (typeof s !== "string" || !s.trim()) { bad.push(c.id + " " + c.name + "：沒有出處"); continue }
    if (s !== s.trim() || /[\x00-\x1f\x7f]/.test(s)) bad.push(c.id + "：出處有前後空白或控制字元");
    if (!/《[^》]+》/.test(s)) bad.push(c.id + "：出處沒有書名號");
    for (const m of s.matchAll(/《([^》．]+)》/g)) if (BOOKS.includes(m[1]) && !/^\s*卷|^〈|^（|^第/.test(s.slice(m.index + m[0].length))) bad.push(c.id + "：《" + m[1] + "》只寫書名，沒寫篇名或卷次");
  }
  return bad;
}

test("〔原始碼〕300 張戰役卡都有出處（flag.src 或 histSrc），只有 W204 待查的 3 張例外", () => {
  const cards = Object.values(B.eras).flat();
  assert.equal(cards.length, 300);
  assert.deepEqual(check(B, PENDING), []);
  assert.equal(cards.filter((c) => { const s = srcOf(c); return typeof s === "string" && s.trim() }).length, 300 - Object.keys(PENDING).length);
});

test("〔原始碼〕素材原始資料跟網站那份比：只多了出處，其他欄位一字不差；換行是 LF、沒有控制字元", (t) => {
  assert.ok(fs.existsSync(ART), "xiangqi-db/art/canju/battles2.json 不存在");
  assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f\r]/.test(RAW), "有 CR 或控制字元");
  if (!WEB) return t.skip("沒有網站的 data/canju/battles2.json 可比");
  const W = JSON.parse(fs.readFileSync(WEB, "utf8"));
  const strip = (d) => { const c = JSON.parse(JSON.stringify(d)); for (const x of Object.values(c.eras).flat()) if (!x.hist && !x.flag) delete x.histSrc; return c };
  /* 12/04 史學顧問複核：han_24 原本的出處夾了現代新聞（新華網），刻意改成只留史書。只准這一筆、而且新舊值都要對得上。
     12/07 發布要把正本複製到網站：發布前網站還是舊值（換成新值再比），發布後網站跟正本同一份（直接比，一字都不能差）。
     兩種以外的值都算錯 */
  const HAN24 = ["《後漢書．竇融列傳》（附竇憲）；新華網 2017-08-15 報導", "《後漢書．竇融列傳》（附竇憲）"];
  const w2 = strip(W), h = Object.values(w2.eras).flat().find((c) => c.id === "han_24");
  assert.ok(HAN24.includes(h.histSrc), "網站那份 han_24 的出處既不是發布前的舊值、也不是正本的新值：" + h.histSrc);
  h.histSrc = HAN24[1];
  assert.deepEqual(strip(B), w2);
});

test("〔原始碼〕改壞驗證：拿掉一張出處、只寫書名、待查卡填了沒拿掉、待查清單寫錯卡號，都會被抓到", () => {
  const cp = () => JSON.parse(JSON.stringify(B)), find = (d, id) => Object.values(d.eras).flat().find((c) => c.id === id);
  let d = cp(); delete find(d, "qin_3").histSrc;
  assert.ok(check(d, PENDING).some((m) => m.startsWith("qin_3 ") && m.includes("沒有出處")));
  d = cp(); find(d, "qin_3").histSrc = "《史記》";
  assert.ok(check(d, PENDING).some((m) => m.startsWith("qin_3：") && m.includes("只寫書名")));
  d = cp(); find(d, "song_1").flag.src = "";
  assert.ok(check(d, PENDING).some((m) => m.startsWith("song_1 ")));
  assert.ok(check(B, { ...PENDING, ming_8: "假的待查" }).some((m) => m.startsWith("ming_8：") && m.includes("待查清單")), "已填出處的卡還留在待查清單要抓到");
  assert.ok(check(B, { ...PENDING, qin_999: "x" }).some((m) => m.startsWith("qin_999")));
  d = cp(); find(d, "qin_6").histSrc = "《史記．孫子吳起列傳》\r";
  assert.ok(check(d, PENDING).some((m) => m.startsWith("qin_6：") && m.includes("控制字元")));
});

/* 開發者 12/02 選單「每張卡都顯示出處」：07g-battle.js 的 btHistHtml 真的跑起來（vm），不是只比對原始碼字串 */
const vm = require("vm");
const SRC07G = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07g-battle.js"), "utf8");
const SRC00 = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "00-util.js"), "utf8");
function loadHist(src07g) {
  const fn = (src, name) => { const a = src.indexOf("function " + name + "("); assert.ok(a >= 0, "找不到 " + name); const b = src.indexOf("\nfunction ", a + 1); return src.slice(a, b < 0 ? undefined : b) };
  const escLine = SRC00.split("\n").find((l) => l.startsWith("const esc="));
  assert.ok(escLine, "00-util.js 的 esc 寫法變了，請一起改這項");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(escLine + "\n" + fn(src07g, "btHistHtml") + "\nthis.btHistHtml=btHistHtml;", ctx);
  return ctx.btHistHtml;
}
test("〔行為〕卡片畫面：只有出處的卡多一行「出處：…」；有史實的照舊收在展開段落裡；旗艦戰役不重複；會跳脫 HTML", () => {
  const H = loadHist(SRC07G);
  const src = "《史記．白起王翦列傳》";
  const only = H({ id: "x", histSrc: src });
  assert.match(only, /<small class="muted bt2-src"[^>]*>出處：《史記．白起王翦列傳》<\/small>/);
  const withHist = H({ id: "y", hist: "史實一段", histSrc: src });
  assert.match(withHist, /<details class="bt2-hist">[\s\S]*史實一段[\s\S]*出處：《史記．白起王翦列傳》[\s\S]*<\/details>/);
  assert.doesNotMatch(withHist, /bt2-src/, "有史實的卡不能再多一行，出處只出現一次");
  assert.equal(H({ id: "z", flag: { src } , histSrc: src }), "", "旗艦戰役的出處在打過後「歷史上其實是這樣」那段，這裡不重複");
  assert.equal(H({ id: "w" }), "", "沒有出處就什麼都不印");
  assert.doesNotMatch(H({ id: "e", histSrc: "<img onerror=x>" }), /<img/, "出處要跳脫");
});
test("〔行為〕300 張卡逐張跑 btHistHtml：非旗艦、非待查的卡畫面上都看得到「出處：」，旗艦卡都不印", () => {
  const H = loadHist(SRC07G), miss = [];
  for (const c of Object.values(B.eras).flat()) {
    const h = H(c);
    if (c.flag) { assert.equal(h, "", c.id + "：旗艦卡不該在卡片印出處"); continue }
    if (PENDING[c.id]) continue;
    if (!h.includes("出處：")) miss.push(c.id);
  }
  assert.deepEqual(miss, [], "畫面上看不到出處的卡");
});
test("接線：battleField2 卡片用 btHistHtml，不再自己組史實段落", () => {
  const a = SRC07G.indexOf("function battleField2("), b = SRC07G.indexOf("\nfunction ", a + 1);
  const body = SRC07G.slice(a, b);
  assert.match(body, /\$\{btHistHtml\(c\)\}/);
  assert.doesNotMatch(body, /<summary>📜 史實<\/summary>/, "「📜 史實」段落只在 btHistHtml 組一次（旗艦卡打過後的「歷史上其實是這樣」是另一段，照舊在這裡）");
  assert.match(body, /c\.flag\.src\?`<p class="muted">出處：/, "旗艦卡的出處照舊在「歷史上其實是這樣」那段");
});
test("改壞驗證：只有出處那條拿掉，「300 張都看得到出處」那項要紅", () => {
  const mut = SRC07G.replace('return c.histSrc?`<small', 'return false?`<small');
  assert.notEqual(mut, SRC07G, "突變沒套上：原始碼寫法變了，請一起改這項");
  const H = loadHist(mut);
  assert.equal(H({ id: "x", histSrc: "《史記．項羽本紀》" }), "", "拿掉後只有出處的卡就看不到");
});
