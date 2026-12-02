/* 12/2 W170 茶館聽風・借勢帖（m/07sfz-teawind.js）
   開發者 11/26 從 Gemini 跨系統文案十選十「茶館聽風・借勢帖」；12/2 選單選「開局提示一次（建議）」：
   今日茶單的一壺不看答案解開，得一張「今日聽風」那一派的借勢帖，24 小時內挑戰那一派掌門或踢館那一派時，第一次提示不扣提示棋；用了就沒，不加修為。
   07sfz-teawind.js 整支在 vm 裡跑；07z9b-jianghu.js 的 jhWind（JH_WIND～jhWindNow）、踢館 JH_KICK／jhKickOf，07z9-school.js 的 OSC 用真的程式；
   07-legend.js 的 hintInfo／useHint、存檔、吐司、addXP 用假的記下呼叫。畫面接線用原始碼比對（標〔原始碼〕）。
   最後一項是改壞驗證：把程式改壞幾種，同一套檢查都要抓得到。
   用法：node source/run-tests.js test-w170-teawind-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07sfz-teawind.js"), JH = rd("xiangqi-db/m/07z9b-jianghu.js"), OS = rd("xiangqi-db/m/07z9-school.js"), HTML = rd("xiangqi-db/m.html");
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
  vm.runInContext(OSCSRC + ";this.OSC=OSC;\nconst jhL=(a,b)=>a;const jhSch=id=>OSC.SCH.find(s=>s.id===id);\n" + WIND + "\n" + KICK + "\n" + src, c);
  return { c, mem, calls, loc, G: (n) => vm.runInContext(n, c) };
}
/* 只重跑包一層的那幾行（整支重跑會因為 const 重複宣告直接報錯）：檢查「只包一次」 */
const rewrap = (src) => { const i = src.indexOf("let TW_H0=null;"), k = src.indexOf("/* 開局吐司", i); return i < 0 || k < 0 ? "" : src.slice(i + "let TW_H0=null;".length, k) };
/* 今天茶單：一壺（pot）的狀態 */
const cjWith = (st, res, at, day = DAY) => ({ day, list: [{ slot: "sip", id: "a", st: "done" }, { slot: "cup", id: "b", st: "done" }, { slot: "pot", id: "P1", st, ...(res ? { res } : {}) }], solved: at ? { P1: { at, p: 0, a: res && res.a ? 1 : 0 } } : {} });
const mstOf = (c, sid) => J(c.OSC.MST.find((m) => m.sid === sid));

test("今日聽風那一派：同一天一樣（另一台裝置也一樣）、跨日會換、一定是 jhWind 那一天的順風派之一", () => {
  const A = load(), B = load({ en: true }), ids = J(A.c.OSC.SCH.map((s) => s.id));
  const seen = new Set(); let changed = 0, prev = null;
  for (let i = 0; i < 400; i++) {
    const d = new Date(2026, 10, 1 + i), day = ymd(d), s = A.c.twSid(day), noon = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12);
    assert.ok(ids.includes(s), day + " 不是十派之一：" + s);
    assert.equal(A.c.twSid(day), s, "同一天算兩次一樣"); assert.equal(B.c.twSid(day), s, "另一台裝置（英文介面）同一天一樣");
    assert.ok(J(A.c.jhWindPick("sun", noon)).includes(s), day + " 不在那天正午（晴）的順風派裡");
    assert.ok(J(A.c.jhWindNow(noon).ids).includes(s), day + " 不在 jhWindNow(那天正午) 的順風派裡");
    seen.add(s); if (prev && prev !== s) changed++; prev = s;
  }
  assert.ok(changed > 150, "跨日要會換：400 天只換了 " + changed + " 次");
  assert.deepEqual([...seen].sort(), J(A.G("JH_WIND").sun).sort(), "晴天候選的五派都輪得到");
  assert.equal(A.c.twSid("亂寫"), "", "日子讀不懂就沒有");
});

test("解開一壺發帖：不看答案解開才發那一派的帖；看答案、跳過、還沒解、不是今天的茶單都不發；同一天解兩次只發一張（用掉了也不再發）", () => {
  const sid = load().c.twSid(DAY), at = T0 - 5 * 6e4;
  for (const [nm, cj] of [["看答案", cjWith("done", { p: 0, a: 1 }, at)], ["跳過", cjWith("skip", null, 0)], ["還在解", cjWith("run", null, 0)], ["昨天的茶單", cjWith("done", { p: 1, a: 0 }, at, "2026-12-01")]]) {
    const A = load({ store: { cj } }); assert.equal(A.c.twGrant(T0), null, nm + "不該發帖"); assert.equal(A.mem.twTie, undefined, nm + "不該寫存檔");
  }
  const A = load({ store: { cj: cjWith("done", { p: 1, a: 0 }, at) } });
  const T = J(A.c.twGrant(T0));
  assert.deepEqual(T, { d: DAY, s: sid, t: at, u: 0, g: "" }, "發一張今日聽風那一派的帖，開始時間＝解開那一刻");
  assert.equal(A.c.twGrant(T0 + H), null, "同一天第二次不發"); assert.deepEqual(J(A.mem.twTie), T, "存檔沒被蓋掉");
  A.mem.twTie.u = T0 + 2 * H; A.mem.twTie.g = "g1";
  assert.equal(A.c.twGrant(T0 + 3 * H), null, "同一天用掉了也不再發"); assert.equal(A.mem.twTie.u, T0 + 2 * H);
  /* 隔天的一壺解開，發新的一張（蓋掉前一張） */
  const D2 = "2026-12-03", t2 = T0 + 24 * H; A.mem.cj = cjWith("done", { p: 0, a: 0 }, t2, D2);
  const T2 = J(A.c.twGrant(t2)); assert.equal(T2.d, D2); assert.equal(T2.s, A.c.twSid(D2)); assert.equal(T2.u, 0);
  /* 解開時間讀不到（舊存檔）：用現在 */
  const B = load({ store: { cj: cjWith("done", { p: 0, a: 0 }, 0) } }); assert.equal(B.c.twGrant(T0).t, T0);
  /* 存檔鍵跟旅程走 */
  assert.ok(A.c.JOURNEY_KEYS.includes("m_twTie") && A.c.JK.has("m_twTie"), "存檔鍵補進 JOURNEY_KEYS／JK");
  assert.equal(load({ store: { twTie: { s: "<script>".repeat(10) } } }).c.twGet(), null, "格式不對的存檔當沒有");
});

test("24 小時：23 小時 59 分還有效、剛好 24 小時和 24 小時零 1 分失效；用過就沒", () => {
  const { c } = load(), T = { d: DAY, s: "central", t: T0, u: 0, g: "" };
  assert.equal(c.twValid(T, T0), true);
  assert.equal(c.twValid(T, T0 + 23 * H + 59 * 6e4), true, "23 小時 59 分還有效");
  assert.equal(c.twValid(T, T0 + 24 * H), false, "剛好 24 小時失效");
  assert.equal(c.twValid(T, T0 + 24 * H + 6e4), false, "24 小時零 1 分失效");
  assert.equal(c.twValid({ ...T, u: T0 + H }, T0 + 2 * H), false, "用過就沒");
  assert.equal(c.twValid(T, T0 - 6e4), false, "時間倒退（改過手機時間）不算");
  assert.equal(c.twLeftTxt(vm.runInContext("twLeft", c)(T, T0 + 22 * H + 30 * 6e4)), "1 小時 30 分");
});

/* 對局頁的狀態：sid 那一派的掌門盤（kick＝踢館的 A>B） */
function inGame(sid, o = {}) {
  const A0 = load(), m = mstOf(A0.c, sid);
  const st = { twTie: { d: DAY, s: o.tie || sid, t: T0, u: 0, g: "" }, jPending: { id: "inn:" + m.id, game: "G1" }, zmCur: { id: m.id, rl: 3, c: "x", ...(o.kick ? { kick: o.kick } : {}) }, hLeft: 0, hBonus: 0, ...(o.store || {}) };
  return load({ store: st, hash: o.hash || "#/journey/play", now: T0 + H });
}
test("用帖：那一派掌門盤第一次提示免費（不扣提示棋、帖子消掉）、寶物袋多算 1 顆；第二次照常扣", () => {
  const sid = "central", G = inGame(sid);
  const I = G.c.hintInfo(); assert.equal(I.bonus, 1, "寶物袋的提示棋多算 1 顆（沒提示棋也按得下去）"); assert.equal(I.tw, 1);
  const r = G.c.useHint(); assert.ok(r, "提示照給"); assert.equal(G.calls.use, 0, "沒呼叫原本的 useHint（沒扣提示棋）");
  assert.ok(G.mem.twTie.u > 0, "帖子用掉了"); assert.equal(G.mem.twTie.g, "G1", "記下用在哪一盤");
  assert.ok(G.calls.toast.some((s) => s.includes("借勢帖：這一次提示不用提示棋")), "吐司說明：" + G.calls.toast.join("｜"));
  assert.equal(G.c.hintInfo().bonus, 0, "用掉以後寶物袋照實際的顆數");
  assert.equal(G.c.useHint(), null, "第二次照原本的規則（沒有提示棋就不給）"); assert.equal(G.calls.use, 1);
  /* 有提示棋的人：用帖那一次一顆都不扣 */
  const K = inGame(sid, { store: { hLeft: 1, hBonus: 2 } }); K.c.useHint(); assert.equal(K.mem.hLeft, 1); assert.equal(K.mem.hBonus, 2);
  K.c.useHint(); assert.equal(K.mem.hLeft, 0, "第二次扣今天的提示棋");
});

test("只在那一派掌門盤或踢館那一派免費：別派掌門、踢館別派、驛站棋友、一般電腦對局、不在對局頁、過期都不免費", () => {
  const kicks = J(load().G("JH_KICK"));
  /* 踢館：zmCur.kick＝A>B，開的是 B 派掌門盤；帖子是 B 派才免費 */
  const kk = kicks.find((k) => k.b === "central");
  const KB = inGame("central", { kick: kk.a + ">" + kk.b }); assert.ok(KB.c.useHint()); assert.equal(KB.calls.use, 0, "踢館那一派（B）免費");
  const KA = inGame("central", { kick: kk.a + ">" + kk.b, tie: kk.a }); KA.c.useHint(); assert.equal(KA.calls.use, 1, "帖子是下帖那一派（A）不算");
  const KX = inGame("central", { kick: "horse>pawn" }); KX.c.useHint(); assert.equal(KX.calls.use, 1, "zmCur.kick 跟這一盤的掌門對不上不算");
  const O = inGame("screen", { tie: "central" }); assert.equal(O.c.hintInfo().bonus, 0); O.c.useHint(); assert.equal(O.calls.use, 1, "別派掌門不免費"); assert.equal(O.mem.twTie.u, 0, "帖子留著");
  const P = load({ store: { twTie: { d: DAY, s: "central", t: T0, u: 0 }, jPending: { id: "inn:libai", game: "G2" }, zmCur: null }, hash: "#/journey/play", now: T0 + H });
  P.c.useHint(); assert.equal(P.calls.use, 1, "驛站棋友（不是掌門）不免費");
  const Q = load({ store: { twTie: { d: DAY, s: "central", t: T0, u: 0 }, jPending: null }, hash: "#/play", now: T0 + H });
  Q.c.useHint(); assert.equal(Q.calls.use, 1, "一般電腦對局不免費");
  const R = inGame("central", { hash: "#/canju/P1" }); R.c.useHint(); assert.equal(R.calls.use, 1, "不在對局頁（殘局）不免費"); assert.equal(R.c.hintInfo().bonus, 0);
  const S = inGame("central", { store: { twTie: { d: DAY, s: "central", t: T0 - 25 * H, u: 0 } } }); S.c.useHint(); assert.equal(S.calls.use, 1, "過期不免費");
  const U = inGame("central", { store: { twTie: { d: DAY, s: "central", t: T0, u: T0 + 1 } } }); U.c.useHint(); assert.equal(U.calls.use, 1, "用過的不免費");
  const W = inGame("central", { store: { zmCur: { id: "zm_screen" } } }); W.c.useHint(); assert.equal(W.calls.use, 1, "zmCur 是別位掌門（舊紀錄）不算");
});

test("開局吐司、解完那一刻發帖：吐司寫「借勢帖」「今日聽風」；同一盤只說一次", () => {
  const G = inGame("central");
  assert.ok(G.calls.listen.some(([t]) => t === "hashchange"), "聽換頁");
  const s = G.c.twStartNote(); assert.match(s, /借勢帖.*這一盤第一次提示不用提示棋/); assert.equal(G.c.twStartNote(), "", "同一盤只說一次");
  assert.equal(inGame("screen", { tie: "central" }).c.twStartNote(), "", "別派不說");
  /* 解完：addXP 的鍵 cj:<題號> 之後下一拍檢查發帖 */
  const A = load({ store: { cj: cjWith("done", { p: 0, a: 0 }, T0) }, now: T0 });
  A.c.addXP(5, "殘局", "cj:P1"); assert.equal(A.mem.twTie, undefined, "addXP 當下還沒發（等茶單存檔寫好）");
  const tm = A.calls.timers.find(([, ms]) => ms === 0); assert.ok(tm, "排了下一拍"); tm[0]();
  assert.equal(A.mem.twTie.s, A.c.twSid(DAY)); assert.ok(A.calls.toast.some((x) => /今日聽風.*借勢帖到手/.test(x)), A.calls.toast.join("｜"));
  const B = load({ now: T0 }); B.c.addXP(5, "修行", "osc:x"); assert.ok(!B.calls.timers.some(([, ms]) => ms === 0), "別的修為不檢查");
  /* 英文 */
  const E = load({ en: true }), T = { d: DAY, s: "central", t: T0, u: 0 }; E.mem.twTie = T;
  assert.doesNotMatch(E.c.twCardHTML(T0 + H), /[借勢帖今日聽風]/, "英文介面的小卡沒有中文"); assert.match(E.c.twCardHTML(T0 + H), /Borrowed Wind/);
  assert.match(E.c.twCardHTML(T0 + H), /aria-label="/, "按鈕有旁白名稱");
});

test("〔原始碼〕接線：m.html 排在 07sfz-secret2.js 後面；不改共用檔；包一層只包一次；名稱都是 tw 開頭", () => {
  const a = HTML.indexOf("//#include m/07sfz-secret2.js"), b = HTML.indexOf("//#include m/07sfz-teawind.js");
  assert.ok(a > 0 && b > a, "include 在 07sfz-secret2.js 後面");
  for (const f of ["07c-canju.js", "07z9b-jianghu.js", "07z9-school.js", "07-legend.js"]) assert.ok(HTML.indexOf("//#include m/" + f) < b, f + " 要先載入");
  for (const [fn, mk] of [["hintInfo", "tw"], ["useHint", "tw"], ["CanjuDaily", "tw"], ["addXP", "tw"], ["jhKickHTML", "tw"]]) assert.ok(SRC.includes(`typeof ${fn}==="function"&&!${fn}.${mk}`), fn + " 只包一次");
  /* 載兩次（重跑同一支）也只包一層 */
  assert.ok(/typeof hintInfo===/.test(rewrap(SRC)) && /typeof useHint===/.test(rewrap(SRC)), "找得到包 hintInfo、useHint 的那一段");
  const G = inGame("central"); vm.runInContext(rewrap(SRC), G.c); assert.equal(G.c.hintInfo().bonus, 1, "包兩層會多算 1 顆"); assert.ok(G.c.useHint()); assert.equal(G.calls.use, 0); assert.equal(G.c.hintInfo().bonus, 0, "包兩層會多算");
  const names = [...SRC.matchAll(/^(?:const|let|function)\s+(\w+)/gm)].map((m) => m[1]);
  for (const n of names) assert.ok(/^(tw|TW_)/.test(n), "名稱要 tw 開頭：" + n);
  const DIR = path.join(ROOT, "xiangqi-db", "m"), others = fs.readdirSync(DIR).filter((f) => f.endsWith(".js") && f !== "07sfz-teawind.js").map((f) => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n");
  for (const n of names) assert.ok(!new RegExp("(?:const|let|function)\\s+" + n + "\\b").test(others), "別的模組也宣告了 " + n);
});

/* 改壞驗證：同一套行為檢查（check）對原本的程式要全過，對每一種改壞的版本都要抓到 */
test("改壞驗證：挑派不看順風、看答案也發、一天發兩張、48 小時才失效、別派也免費、包兩層多扣，都抓得到", () => {
  function check(src) {
    try {
      const A = load({}, src);
      for (let i = 0; i < 60; i++) { const d = new Date(2026, 11, 1 + i); if (!J(A.c.jhWindPick("sun", new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12))).includes(A.c.twSid(ymd(d)))) return "不是順風派" }
      const B = load({ store: { cj: cjWith("done", { p: 0, a: 1 }, T0) } }, src); if (B.c.twGrant(T0)) return "看答案也發";
      const C = load({ store: { cj: cjWith("done", { p: 0, a: 0 }, T0) } }, src); C.c.twGrant(T0); C.mem.twTie.u = T0 + 1; if (C.c.twGrant(T0 + H)) return "一天發兩張";
      if (A.c.twValid({ s: "central", t: T0, u: 0 }, T0 + 24 * H + 6e4)) return "過期還有效";
      const sw = (sid, tie) => { const m = mstOf(A.c, sid); return load({ store: { twTie: { d: DAY, s: tie, t: T0, u: 0 }, jPending: { id: "inn:" + m.id, game: "G" }, zmCur: { id: m.id }, hLeft: 0 }, hash: "#/journey/play", now: T0 + H }, src) };
      const O = sw("screen", "central"); O.c.useHint(); if (O.calls.use !== 1) return "別派也免費";
      const G = sw("central", "central"); vm.runInContext(rewrap(src), G.c); const b1 = G.c.hintInfo().bonus; G.c.useHint(); if (b1 !== 1 || G.calls.use !== 0 || G.c.hintInfo().bonus !== 0) return "包兩層";
      return "";
    } catch (e) { return "例外：" + e.message }
  }
  assert.equal(check(SRC), "", "原本的程式要全過");
  const M = [
    ["const L=twWindIds(day);", "const L=typeof OSC!==\"undefined\"?OSC.SCH.map(s=>s.id):[];", "不是順風派"],
    ["if(!x||x.st!==\"done\"||!x.res||x.res.a)return null;", "if(!x||x.st!==\"done\")return null;", "看答案也發"],
    ["const O=twGet();if(O&&O.d===day)return null;", "", "一天發兩張"],
    ["return a>=0&&a<TW_MS", "return a>=0&&a<2*TW_MS", "過期還有效"],
    ["return twGameSid(P,C)===T.s?", "return twGameSid(P,C)?", "別派也免費"],
    ["typeof hintInfo===\"function\"&&!hintInfo.tw", "typeof hintInfo===\"function\"", "包兩層"],
  ];
  for (const [a, b, want] of M) {
    assert.ok(SRC.includes(a), "改壞的位置要找得到：" + a);
    const bad = SRC.replace(a, b); assert.notEqual(bad, SRC, "真的改到了：" + want);
    assert.equal(check(bad), want, "改壞：" + want);
  }
});
