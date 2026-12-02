/* 12/3 W170②：茶單一壺（壓軸題）改從「今日聽風」那一派的殺法標籤挑（開發者 12/2 選單把借勢帖拆成 ①應法小卡 ②壓軸題改從該派標籤挑）。
   07sfz-teawind.js 整支、07z9b 的 jhWind／JH_CANAL、07z9-school 的 OSC 用真的程式；07c-canju.js 的 cjToday（含 cjRand）用真的程式，題庫用真的 data/canju/canju-set.json。
   殺法照十州漕運 JH_CANAL 各州的 th；順炮、列炮照中炮那一組；其他派、或候選題一題都不剩，照原本的挑法。
   最後一項是改壞驗證：07c 拿掉掛鉤、teawind 拿掉順炮列炮對照、篩題改成不篩，對應檢查都要紅（原版當對照組要綠）。
   用法：node source/run-tests.js test-w170-finale-tags-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const CANJU = rd("xiangqi-db/m/07c-canju.js"), SRC = rd("xiangqi-db/m/07sfz-teawind.js"), JH = rd("xiangqi-db/m/07z9b-jianghu.js"), OS = rd("xiangqi-db/m/07z9-school.js"), HTML = rd("xiangqi-db/m.html");
const between = (src, a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i + 1); assert.ok(i >= 0 && k > i, "找不到 " + a); return src.slice(i, k) };
const WIND = between(JH, "const JH_WIND=", "/* 進長卷時提示一次");
const KICK = between(JH, "const JH_KICK=", "function jhKickGet(");
const OSCSRC = OS.slice(OS.indexOf("const OSC=(()=>{"), OS.indexOf("/* ===== END osc-core"));
const J = (x) => JSON.parse(JSON.stringify(x));
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const H = 36e5, DAY = "2026-12-02", T0 = new Date(2026, 11, 2, 10, 0).getTime();   /* 早上 10 點：cjDay 照早上 4 點換日，還是 12/2 */
/* 跟 07c-canju.js 的 cjDay 同一個算法（早上 4 點換日） */
const cjDay = (t) => { const d = new Date((t == null ? Date.now() : t) - 4 * H); return ymd(d) };

function load(o = {}, src = SRC) {
  const mem = Object.assign({}, J(o.store || {})), calls = { toast: [], use: 0, info: 0, listen: [], xp: [], timers: [] };
  const loc = { _h: o.hash || "#/", get hash() { return this._h }, set hash(v) { this._h = v } };
  const NOW = o.now || T0;
  class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW) } static now() { return NOW } }   /* 時間固定在 o.now（不看跑測試的那台電腦現在幾點） */
  const c = {
    location: loc, Math, JSON, Date: FD, Number, String, Object, Array, Promise, Set, RegExp,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), vibrate() {}, esc: (s) => String(s),
    setTimeout: (f, ms) => { calls.timers.push([f, ms]); return 0 },
    cjDay: (t) => cjDay(t == null ? NOW : t),
    i18nLang: () => (o.en ? "en" : "zh"),
    addEventListener: (t, f) => calls.listen.push([t, f]),
    /* 07-legend.js 的 hintInfo／useHint（假的）：今天剩 left 顆、庫存 bonus 顆；useHint 照原本的順序扣 */
    hintInfo: () => { calls.info++; return { L: 12, per: 2, left: mem.hLeft == null ? 0 : mem.hLeft, bonus: mem.hBonus || 0, full: false } },
    useHint: () => { calls.use++; if ((mem.hLeft || 0) > 0) { mem.hLeft--; return { full: false } } if ((mem.hBonus || 0) > 0) { mem.hBonus--; return { full: false } } calls.toast.push("今天的提示棋用完了"); return null },
    addXP: (n, why, key) => calls.xp.push([n, key]),
    JOURNEY_KEYS: ["xp", "secrets"], JK: new Set(["xp", "secrets"]),
  };
  vm.createContext(c);
  vm.runInContext(OSCSRC + ";this.OSC=OSC;\nconst jhL=(a,b)=>a;const jhSch=id=>OSC.SCH.find(s=>s.id===id);\n" + WIND + "\n" + KICK + "\n" + (o.noCanal ? "" : CANAL) + "\n" + src + "\n" + CJT + "\n" + (o.cj || CJTODAY) + "\n;this.__cjToday=cjToday;", c);
  return { c, mem, calls, loc, G: (n) => vm.runInContext(n, c) };
}
const CANAL = between(JH, "const JH_CANAL=", "/* 這一州的題庫");
const CJT = "function cjAid(){return \"t\"}\nconst cjSave=S=>store.set(\"cj\",S);\n" + between(CANJU, "function cjRand(seed)", "/* 評比第 13 輪");
const CJTODAY = between(CANJU, "function cjToday(D,S)", "const cjCleared=");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "canju-set.json")));
assert.ok(SITE, "找不到網站的 data/canju/canju-set.json");
const SET = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "canju-set.json"), "utf8"));
const ITEMS = (Array.isArray(SET) ? SET : SET.items).filter((x) => x && x.id);
const D = { items: ITEMS, byId: Object.fromEntries(ITEMS.map((x) => [x.id, x])) };
const TH = { horse: ["臥槽馬", "掛角馬", "馬殺"], elephant: ["雙車錯", "車殺"], central: ["重炮", "炮殺", "悶宮"], same_cannon: ["重炮", "炮殺", "悶宮"], opposite_cannon: ["重炮", "炮殺", "悶宮"], pawn: ["小兵擒王"] };
/* 那一天（早上 10 點）排茶單，回傳 [今日聽風那一派, 一壺那一題] */
function potOn(day, o = {}) {
  const [y, m, d] = day.split("-").map(Number), E = load({ now: new Date(y, m - 1, d, 10).getTime(), ...o }, o.src || SRC);
  const S = { day: "", list: [], seen: [], solved: {}, r: 3.5 };
  const L = E.c.__cjToday(D, S), pot = L.find((x) => x.slot === "pot");
  return [E.c.twSid(day), D.byId[pot.id], E];
}
const DAYS = Array.from({ length: 60 }, (_, i) => ymd(new Date(2026, 11, 1 + i)));
const hasTh = (x, th) => Array.isArray(x.th) && x.th.some((t) => th.includes(t));

const CHK = {
  /* 1. 有殺法的派：一壺一定帶那一派的殺法標籤，而且題型照舊是一壺的題型（中殺、大師收官、古譜校錯） */
  async tagged(o = {}) {
    let n = 0;
    for (const day of DAYS) { const [sid, P] = potOn(day, o); const th = TH[sid]; if (!th) continue; n++;
      assert.ok(["中殺", "大師收官", "古譜校錯"].includes(P.t), day + " 一壺題型變了：" + P.t);
      assert.ok(hasTh(P, th), day + " 今日聽風 " + sid + "，一壺 " + P.id + " 沒有那一派的殺法（" + th.join("、") + "）：" + JSON.stringify(P.th)) }
    assert.ok(n >= 20, "60 天裡有殺法的派至少 20 天（實際 " + n + "）");
  },
  /* 2. 順炮、列炮：照中炮那一組（有出現才算數） */
  async cannon(o = {}) {
    let n = 0;
    for (const day of DAYS) { const [sid, P] = potOn(day, o); if (sid !== "same_cannon" && sid !== "opposite_cannon") continue; n++;
      assert.ok(hasTh(P, TH.central), day + " 今日聽風 " + sid + "（照中炮），一壺 " + P.id + " 沒有炮的殺法：" + JSON.stringify(P.th)) }
    assert.ok(n >= 3, "60 天裡順炮、列炮至少出現 3 天（實際 " + n + "）");
  },
};

test("有殺法的派：一壺帶那一派的殺法標籤，題型照舊", () => CHK.tagged());
test("順炮、列炮照中炮那一組", () => CHK.cannon());
test("twPotPool：沒有殺法的派、候選題一題都不剩 → null（07c 照原樣挑）；有的話只留帶標籤的", () => {
  const E = load();
  const pool = [{ id: "a", th: ["炮殺"] }, { id: "b", th: ["馬殺"] }, { id: "c" }];
  const dayOf = (want) => DAYS.find((d) => E.c.twSid(d) === want);
  const dc = dayOf("central"); if (dc) assert.deepEqual(J(E.c.twPotPool(pool, dc)).map((x) => x.id), ["a"]);
  const dh = dayOf("horse"); if (dh) { assert.deepEqual(J(E.c.twPotPool(pool, dh)).map((x) => x.id), ["b"]); assert.equal(E.c.twPotPool([{ id: "z", th: ["悶宮"] }], dh), null, "一題都不剩要回 null") }
  assert.equal(E.c.twTh("screen").length, 0, "屏風馬沒有自己的殺法"); assert.equal(E.c.twTh("nope").length, 0);
  assert.equal(E.c.twPotPool(null, dc || DAYS[0]), null);
  const F = load({ noCanal: true }); assert.equal(F.c.twTh("central").length, 0, "沒有 JH_CANAL 時當沒有殺法，不丟錯");
});
test("當天已排好的茶單不重排；07c 沒有 twPotPool 時照原樣挑", () => {
  const [, , E] = potOn(DAYS[0]); const S = { day: E.c.cjDay(), list: [{ slot: "sip", id: ITEMS[0].id, st: "done" }, { slot: "cup", id: ITEMS[1].id, st: "todo" }, { slot: "pot", id: ITEMS[2].id, st: "todo" }], seen: [], solved: {}, r: 3.5 };
  assert.equal(E.c.__cjToday(D, S)[2].id, ITEMS[2].id);
  assert.ok(/if\(slot==="pot"&&typeof twPotPool==="function"\)\{try\{const P=twPotPool\(pool,k\);if\(P&&P\.length\)pool=P\}catch\(e\)\{\}\}/.test(CJTODAY), "〔原始碼〕07c 一壺掛鉤要包 typeof、try");
  assert.ok(HTML.indexOf("m/07z9b-jianghu.js") >= 0 && HTML.indexOf("m/07sfz-teawind.js") >= 0, "兩支都有 include");
});
test("改壞驗證：拿掉掛鉤、拿掉順炮列炮對照、篩題改成不篩，對應檢查都要紅；原版當對照組要綠", async () => {
  const bad = [
    ["07c 拿掉一壺掛鉤", { cj: CJTODAY.replace(/    if\(slot==="pot"&&typeof twPotPool[^\n]*\n/, "") }, "tagged"],
    ["teawind 拿掉順炮、列炮照中炮", { src: SRC.replace('const TW_TH_AS={same_cannon:"central",opposite_cannon:"central"};', "const TW_TH_AS={};") }, "cannon"],
    ["teawind 篩題改成不篩", { src: SRC.replace("const L=pool.filter(x=>x&&Array.isArray(x.th)&&x.th.some(t=>th.includes(t)));", "const L=pool;") }, "tagged"],
  ];
  for (const [nm, o, k] of bad) {
    const changed = o.cj ? o.cj !== CJTODAY : o.src !== SRC;
    assert.ok(changed, nm + "：改壞有套上"); console.log("改壞：" + nm + " → 檢查 " + k);
    await assert.rejects(() => CHK[k](o), /沒有/, nm + "：要被抓到");
  }
  await CHK.tagged(); await CHK.cannon();
});
