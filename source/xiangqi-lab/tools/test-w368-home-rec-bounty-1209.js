/* 12/09 W368（開發者選 Gemini 留存文案①「說書人指路」縮小版）：首頁「⭐ 今日推薦」在茶單之後接十州懸賞。
   驗：①今天掛的懸賞還有沒贏的→推「📜 十州懸賞還有 N 局」、點了到 #/jianghu；贏過的不算；全贏完不推
       ②英文用 btyL 給「📜 Bounties today: N」
       ③07sfz-bounty 還沒載入（btyToday 不在）或丟錯→略過、不影響原本順序
       ④順序：下到一半的棋＞茶單＞懸賞＞小實驗＞星槎；茶單喝完才輪到懸賞
       ⑤07sfz-bounty 真的有 btyToday／btyGet／btyL（名字沒改掉）、btyToday 每筆有 key
       ⑥改壞驗證：pick 拿掉 homeRecBty、不看贏過的，①④要抓到
   用 vm 跑 07f-ship.js 裡真的 homeRecBty 和 homeRecBind 的 pick 那一行（其他推薦用假的）。
   用法：node source/run-tests.js test-w368-home-rec-bounty-1209.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const SHIP = M("07f-ship.js"), BTY = M("07sfz-bounty.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const REC = (src) => cut(src, "function homeRecBty(", "function homeRecTea(");
const PICK = (src) => { const l = src.split("\n").find((x) => x.trim().startsWith("const pick=(st,onl)=>")); assert.ok(l, "找不到 pick 那一行"); return l.trim() };

/* 今天兩個懸賞（一個戰書、一個雲遊棋客）；won＝已經贏過的 key */
const TODAY = [{ day: "2026-12-09", sid: "zp", kind: "zs", key: "2026-12-09|zs" }, { day: "2026-12-09", sid: "sp", kind: "yy", key: "2026-12-09|yy" }];
function world({ src = SHIP, won = [], en = false, noBty = false, boom = false, game = null, tea = null, lab = null } = {}) {
  const c = {
    homeRecGame: () => game, homeRecTea: () => tea, hrecLab: () => lab, homeRecShip: () => ({ go: "#/ship/pz", t: "⛵ 船" }), mainDoneRec: () => null,
  };
  if (!noBty) {
    c.btyToday = () => { if (boom) throw Error("壞了"); return TODAY.map((b) => ({ ...b })) };
    c.btyGet = () => ({ w: Object.fromEntries(won.map((k) => [k, 1])) });
    c.btyL = (zh, e) => (en ? e : zh);
  }
  vm.createContext(c);
  vm.runInContext(REC(src) + "\n" + PICK(src) + "\nthis.pick=pick;", c);
  const J = (x) => JSON.parse(JSON.stringify(x === undefined ? null : x));   /* vm 裡做出來的物件原型不同，轉成這邊的物件再比 */
  return { homeRecBty: () => J(c.homeRecBty()), pick: (a, b) => J(c.pick(a, b)) };
}

test("①今天的懸賞還有沒贏的：推「十州懸賞還有 N 局」、到 #/jianghu；贏過的不算；全贏完不推", () => {
  assert.deepEqual(world().homeRecBty(), { go: "#/jianghu", t: "📜 十州懸賞還有 2 局" });
  assert.deepEqual(world({ won: ["2026-12-09|zs"] }).homeRecBty(), { go: "#/jianghu", t: "📜 十州懸賞還有 1 局" });
  assert.equal(world({ won: ["2026-12-09|zs", "2026-12-09|yy"] }).homeRecBty(), null);
});

test("②英文：📜 Bounties today: N", () => {
  assert.equal(world({ en: true, won: ["2026-12-09|yy"] }).homeRecBty().t, "📜 Bounties today: 1");
});

test("③懸賞程式還沒載入或丟錯：回 null，pick 照原本往下（小實驗）", () => {
  const lab = { go: "#/lab/grab", t: "⚖️ 小實驗" };
  assert.equal(world({ noBty: true }).homeRecBty(), null);
  assert.equal(world({ boom: true }).homeRecBty(), null);
  assert.deepEqual(world({ noBty: true, lab }).pick(null, null), lab);
});

test("④順序：下到一半的棋＞茶單＞懸賞＞小實驗；茶單喝完才推懸賞", () => {
  const game = { go: "#/cpu", t: "♟ 接著下" }, tea = { go: "#/canju", t: "🍵 茶單還差 1 題" }, lab = { go: "#/lab/grab", t: "⚖️ 小實驗" };
  assert.deepEqual(world({ game, tea, lab }).pick({}, null), game);
  assert.deepEqual(world({ tea, lab }).pick(null, null), tea);
  assert.equal(world({ lab }).pick(null, null).go, "#/jianghu", "茶單喝完要推懸賞，排在小實驗前面");
  assert.deepEqual(world({ lab, won: ["2026-12-09|zs", "2026-12-09|yy"] }).pick(null, null), lab, "懸賞都贏了才輪到小實驗");
});

test("⑤07sfz-bounty 真的有 btyToday／btyGet／btyL，懸賞每筆有 key（名字或欄位改掉時這裡會紅）", () => {
  assert.match(BTY, /const btyToday=/);
  assert.match(BTY, /function btyGet\(\)/);
  assert.match(BTY, /const btyL=/);
  assert.match(BTY, /key:day\+"\|"\+kind/);
  assert.match(BTY, /R\.w\[k\]=/, "btyGet 回 {w:{key:時間}}");
});

test("⑥改壞驗證：pick 拿掉 homeRecBty、或不看贏過的，①④要抓到", () => {
  const P = "homeRecTea()||homeRecBty()||hrecLab()";
  assert.equal(SHIP.split(P).length - 1, 1, "改壞驗證換不到 pick");
  const noRec = SHIP.replace(P, "homeRecTea()||hrecLab()");
  assert.notEqual(world({ src: noRec, lab: { go: "#/lab/grab", t: "x" } }).pick(null, null).go, "#/jianghu", "pick 拿掉懸賞後還推懸賞，④抓不到");
  const W = "!S.w[b.key]";
  assert.equal(SHIP.split(W).length - 1, 1, "改壞驗證換不到贏過的判斷");
  const noWon = SHIP.replace(W, "true");
  assert.notEqual(world({ src: noWon, won: ["2026-12-09|zs", "2026-12-09|yy"] }).homeRecBty(), null, "不看贏過的還是回 null，①抓不到");
});
