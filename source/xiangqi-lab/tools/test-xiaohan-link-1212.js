// 12/12 App Store 活動「九九消寒圖」按「打開」只到首頁（開發者 05:29 iPhone 實測）：iOS 沒有關聯網域，https 的 deepLink 開不進 App。
//   修法：07gc-native.js GCN_LINKS 加 xqqianqiu://xiaohan → #/xiaohan（活動 deepLink 改成這個；App 要帶 --gc-widget 建，Info.plist 才有 xqqianqiu）
//   ① 網址對到頁（大小寫、結尾斜線、帶參數都算）；壞的（abc、../、https、別的 scheme）不算、不記
//   ② 熱啟（App 開著）：appUrlOpen 直接換到 #/xiaohan
//   ③ 冷啟（App 關著）：開頭畫面按「繼續」留在九九消寒圖，不回首頁、不接著下那一盤；按「之後再選」也一樣
// 跑真的函式：用 test-w334-widget-cold-1205.js 同一種做法，從原始碼逐行抓 GCN_LINKS、gcnLinkHash、gcnGoLink、gcnLinkTake、tsmLink、tsmGoOn、tsmLater
// 用法：node source/run-tests.js test-xiaohan-link-1212.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const rd = (f) => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", f), "utf8").replace(/\r\n/g, "\n");
const GC = rd("07gc-native.js"), SV = rd("05b-save.js");
const grab = (s, re, name) => { const m = re.exec(s); assert.ok(m, "要有 " + name); return m[0] };
const LINKS = grab(GC, /\nconst GCN_LINKS=[^\n]*\nGCN_LINKS\.xiaohan=[^\n]*\n/, "GCN_LINKS（兩行：原本那行＋xiaohan）");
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

test("① xqqianqiu://xiaohan 對到九九消寒圖；壞連結不算", () => {
  const { x } = mk({ hash: "" });
  for (const u of ["xqqianqiu://xiaohan", "xqqianqiu://xiaohan/", "XQQIANQIU://XIAOHAN", "xqqianqiu://xiaohan?from=event"]) assert.equal(x.gcnLinkHash(u), "#/xiaohan", u);
  for (const u of ["xqqianqiu://abc", "xqqianqiu://xiaohan/../settings", "https://raysonchen2023-cloud.github.io/xiangqi-lab/#/xiaohan", "xiangqiqianqiu://xiaohan"]) assert.equal(x.gcnLinkHash(u), "", u);
  x.gcnGoLink("xqqianqiu://abc");
  assert.equal(x.GCN.link, null, "壞連結不記");
  assert.equal(x.location.hash, "", "壞連結不換頁（留在原本的頁）");
});

test("② 熱啟：App 開著時從活動卡打開，直接換到九九消寒圖", () => {
  const { x } = mk({ hash: "#/cpu" });
  assert.equal(x.gcnGoLink("xqqianqiu://xiaohan"), "#/xiaohan");
  assert.equal(x.location.hash, "#/xiaohan");
});

test("③ 冷啟：開頭畫面按「繼續」或「之後再選」都留在九九消寒圖", () => {
  const a = mk({ hash: "", game: true });
  a.x.gcnGoLink("xqqianqiu://xiaohan");
  a.x.tsmGoOn();
  assert.equal(a.x.location.hash, "#/xiaohan", "繼續");
  assert.ok(!a.log.includes("goHome") && !a.log.some((l) => /^rsGo/.test(l)), "不回首頁、不接著下那一盤：" + a.log.join(","));
  const b = mk({ hash: "", game: true });
  b.x.gcnGoLink("xqqianqiu://xiaohan");
  b.x.tsmLater();
  assert.equal(b.x.location.hash, "#/xiaohan", "之後再選");
});
