// W334 驗收 P3（12/05，iMac Claude 2 驗收報告第 1 點）：App 關著時點今日茶單小工具，開頭畫面蓋在上面，按「繼續」會 goHome 把 #/canju 洗掉，回到首頁。
// 修法：07gc-native.js gcnGoLink 先把要去的頁記在 GCN.link（只放記憶體：那支檔有測試鎖「不寫存檔」），05b-save.js 開頭畫面的「繼續」（tsmGoOn）、「之後再選」（tsmLater）先用 gcnLinkTake 拿一次：
//   拿得到就關開頭畫面、照小工具的頁走（不接著下那一盤、不回首頁）；拿了就清，2 分鐘內、GCN_LINKS 裡的頁才算。
// 這裡用 vm 跑兩支檔案真的函式（逐行抓出來），假的 location、titleClose、goHome、rsGo；最後拿掉 tsmLink 那一關跑一次，確認測試抓得到。
// 12/05 iMac Claude 2 預驗 #564 第二輪：已開旅程的「▶ 繼續」是 #tGo（新旅程開到一半是 #tXm），各有自己的處理函式、不經過 tsmGoOn，也要先 tsmLink。
// 用法：node source/run-tests.js test-w334-widget-cold-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const rd = (f) => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", f), "utf8").replace(/\r\n/g, "\n");
const GC = rd("07gc-native.js"), SV = rd("05b-save.js");
const grab = (s, re, name) => { const m = re.exec(s); assert.ok(m, "要有 " + name); return m[0] };
const LINKS = grab(GC, /\nconst GCN_LINKS=[^\n]*\n/, "GCN_LINKS");
const GCNO = grab(GC, /\nconst GCN=\{[^\n]*\n/, "GCN");
const HASH = grab(GC, /\nfunction gcnLinkHash\(u\)\{[^\n]*\n/, "gcnLinkHash");
const GO = grab(GC, /\nfunction gcnGoLink\(u\)\{[^\n]*\n[^\n]*\n/, "gcnGoLink（兩行）");
const TAKE = grab(GC, /\nfunction gcnLinkTake\(\)\{[^\n]*\n[^\n]*\n/, "gcnLinkTake（兩行）");
const TLINK = grab(SV, /\nfunction tsmLink\(\)\{[^\n]*\n/, "tsmLink");
const ON = grab(SV, /\nfunction tsmGoOn\(\)\{[^\n]*\n/, "tsmGoOn");
const LATER = grab(SV, /\nfunction tsmLater\(\)\{[^\n]*\n[^\n]*\n[^\n]*\n/, "tsmLater（三行）");

const TGO = grab(SV, /on\("#tGo",\(\)=>\{[^\n]*?\}\);(?=on\("#tCont")/, "開頭畫面 #tGo 的處理函式");
const TXM = grab(SV, /on\("#tXm",\(\)=>\{[^\n]*?titleClose\(\)\}\);/, "開頭畫面 #tXm 的處理函式");
/* o.hash＝一開始的網址；o.game＝有下到一半的那一盤；o.now＝現在時間（毫秒） */
function mk(o, code) {
  o = o || {};
  const log = [];
  const x = {
    Date: { now: () => x.__now }, __now: o.now || 1e12, JSON, Object, String,
    location: { hash: o.hash || "" }, document: { readyState: "complete" }, addEventListener: () => {},
    setTimeout: (f) => { log.push("timer"); f(); return 1 },
    titleClose: () => log.push("titleClose"), goHome: () => { log.push("goHome"); x.location.hash = "" },
    rsLatest: () => o.game ? { g: "g1" } : null, rsGo: (g) => { log.push("rsGo:" + g); x.location.hash = "#/cpu" },
    api: () => Promise.resolve(), tsmProgNow: () => ({ game: !!o.game }),
    stqXuMid: () => o.mid || "", stqXuResume: () => { log.push("stqXuResume"); x.location.hash = "#/adventure" },
    stqXuMidGo: () => { log.push("stqXuMidGo"); x.location.hash = "#/adventure" }, H: {}, on: (id, fn) => { x.H[id] = fn },
  };
  x.tsmLatest = () => { try { return x.rsLatest() } catch (e) { return null } };
  vm.createContext(x);
  vm.runInContext(LINKS + GCNO + ";this.GCN=GCN;" + HASH + GO + TAKE + (code || (TLINK + ON + LATER)), x);
  return { x, log };
}

test("gcnGoLink 記下要去的頁；gcnLinkTake 拿一次就清", () => {
  const { x } = mk({ hash: "" });
  assert.equal(x.gcnGoLink("xqqianqiu://canju"), "#/canju");
  assert.equal(x.GCN.link.h, "#/canju");
  assert.equal(x.gcnLinkTake(), "#/canju");
  assert.equal(x.GCN.link, null, "拿過就清");
  assert.equal(x.gcnLinkTake(), "", "第二次拿不到");
});

test("gcnLinkTake：超過 2 分鐘、不在 GCN_LINKS 的頁、壞掉的值都不算", () => {
  const { x } = mk({ hash: "" });
  x.gcnGoLink("xqqianqiu://today");
  x.__now += 120001;
  assert.equal(x.gcnLinkTake(), "", "超過 2 分鐘");
  x.GCN.link = { h: "#/settings", t: x.__now };
  assert.equal(x.gcnLinkTake(), "", "不在 GCN_LINKS");
  x.GCN.link = { h: 3, t: x.__now };
  assert.equal(x.gcnLinkTake(), "", "壞掉的值");
  x.gcnGoLink("xqqianqiu://settings");
  assert.equal(x.GCN.link, null, "白名單外的網址不記");
});

test("冷啟動：小工具帶來 #/canju，開頭畫面按「繼續」→ 留在今日茶單，不回首頁、也不接著下那一盤", () => {
  const { x, log } = mk({ hash: "", game: true });
  x.gcnGoLink("xqqianqiu://canju");
  assert.equal(x.location.hash, "#/canju");
  x.tsmGoOn();
  assert.equal(x.location.hash, "#/canju");
  assert.ok(log.includes("titleClose"), "開頭畫面要關掉");
  assert.ok(!log.includes("goHome"), "不能回首頁");
  assert.ok(!log.some((s) => s.startsWith("rsGo")), "不能接著下那一盤");
});

test("網址還沒換過去就按「繼續」：照樣換到小工具的頁", () => {
  const { x } = mk({ hash: "" });
  x.GCN.link = { h: "#/today", t: x.__now };
  x.tsmGoOn();
  assert.equal(x.location.hash, "#/today");
});

test("「之後再選」也一樣留在小工具的頁", () => {
  const { x, log } = mk({ hash: "" });
  x.gcnGoLink("xqqianqiu://canju");
  x.tsmLater();
  assert.equal(x.location.hash, "#/canju");
  assert.ok(!log.includes("goHome"));
});

test("對照組：不是從小工具進來，「繼續」照舊（有那一盤就接著下；網址不是首頁就回首頁）", () => {
  let E = mk({ hash: "", game: true });
  E.x.tsmGoOn();
  assert.ok(E.log.includes("rsGo:g1"));
  E = mk({ hash: "#/canju" });
  E.x.tsmGoOn();
  assert.ok(E.log.includes("goHome"), "沒有小工具紀錄時照舊回首頁");
  E = mk({ hash: "#/canju" });
  E.x.gcnGoLink("xqqianqiu://canju");
  E.x.__now += 120001;
  E.x.tsmGoOn();
  assert.ok(E.log.includes("goHome"), "小工具紀錄過期也照舊");
});

test("改壞驗證：拿掉 tsmGoOn 開頭的 tsmLink 那一關，冷啟動那條要抓到", () => {
  const GUARD = "if(tsmLink())return;";
  assert.equal(ON.split(GUARD).length, 2, "tsmGoOn 開頭要有 " + GUARD);
  const bad = ON.replace(GUARD, "");
  assert.notEqual(bad, ON, "改壞要真的套上");
  const { x, log } = mk({ hash: "" }, TLINK + bad + LATER);
  x.gcnGoLink("xqqianqiu://canju");
  x.tsmGoOn();
  assert.ok(log.includes("goHome") && x.location.hash !== "#/canju", "拿掉之後應該會回首頁（原本的錯）；印出：" + log.join(",") + " hash=" + x.location.hash);
});

/* 開頭畫面的 #tGo、#tXm：把那一句 on(...) 原文跑起來，拿到真的處理函式 */
const btn = (o, id, code) => { const E = mk(o, TLINK + ON + LATER + (code || (TGO + TXM))); return { ...E, fire: () => E.x.H[id]() } };

test("已開旅程按「▶ 繼續」（#tGo）：冷啟動從小工具進來 → 留在今日茶單，不 goHome、不 stqXuResume", () => {
  const { x, log, fire } = btn({ hash: "" }, "#tGo");
  x.gcnGoLink("xqqianqiu://canju");
  fire();
  assert.equal(x.location.hash, "#/canju", "印出：" + log.join(","));
  assert.ok(log.includes("titleClose"));
  assert.ok(!log.includes("goHome") && !log.includes("stqXuResume"));
});

test("新旅程開到一半按「▶ 繼續」（#tXm）：冷啟動從小工具進來 → 留在小工具的頁", () => {
  const { x, log, fire } = btn({ hash: "" }, "#tXm");
  x.gcnGoLink("xqqianqiu://today");
  fire();
  assert.equal(x.location.hash, "#/today");
  assert.ok(!log.includes("stqXuMidGo"));
});

test("對照組：沒有小工具紀錄，#tGo 照舊 stqXuResume、#tXm 照舊 stqXuMidGo", () => {
  let E = btn({ hash: "" }, "#tGo"); E.fire();
  assert.ok(E.log.includes("stqXuResume"));
  E = btn({ hash: "#/canju" }, "#tGo"); E.fire();
  assert.ok(E.log.includes("goHome"), "網址不是首頁照舊回首頁");
  E = btn({ hash: "" }, "#tXm"); E.fire();
  assert.ok(E.log.includes("stqXuMidGo"));
});

test("改壞驗證：#tGo、#tXm 各自拿掉 tsmLink 那一關都要抓到", () => {
  const GUARD = "if(tsmLink())return;";
  for (const [id, code, other] of [["#tGo", TGO, TXM], ["#tXm", TXM, TGO]]) {
    assert.equal(code.split(GUARD).length, 2, id + " 開頭要有 " + GUARD);
    const bad = code.replace(GUARD, "");
    assert.notEqual(bad, code, "改壞要真的套上");
    console.log("改壞：" + id + " 拿掉 " + GUARD);
    const { x, log, fire } = btn({ hash: "" }, id, bad + other);
    x.gcnGoLink("xqqianqiu://canju");
    fire();
    assert.notEqual(x.location.hash, "#/canju", id + " 拿掉之後應該被帶走（原本的錯）；印出：" + log.join(","));
  }
});
