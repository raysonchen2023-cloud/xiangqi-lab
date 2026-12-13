/* 古戰場改版第 1 期（12/13 規格「古戰場改版規格_4組_20261213」第一組；開發者選單定案）：勝負分級＋多目標軍令。
   用真的 07g-battle.js（抽出勝級、軍令、battleMarkId、battleXM、battleHold、battleOddsEnd）在 vm 裡跑，卡片用真的 data/canju/battles2.json：
   ① 勝級判定三種玩法的邊界值；② 軍令每一條成立／不成立；③ 舊印（沒有 g）的換算：h=1 慘勝、h=0 小勝，只顯示不寫回；
   ④ battleMarkId 合併：g 只升不降、od 取聯集；修為：攻下 +15、副令每條第一次 +5、第一次完勝 +10，都只給一次；
   ⑤ 三種玩法的呼叫端實際把紀錄交進來（殘局題 XM.mark、守城 jLevel done、讓子 battleOddsEnd）；07u-women.js 的包裝照樣回傳 g；
   ⑥ 改壞驗證：把 g 合併改成照最新一次寫（不取最大），合併那一項要抓到。
   用法 node source/run-tests.js test-battle-grade-1213.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json"))) || path.join(__dirname, "..", "site");
const B = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "battles2.json"), "utf8"));
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const SRC = M("07g-battle.js"), CJ = M("07c-canju.js"), WM = M("07u-women.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const GRADE = cut(SRC, "/* ---------- 古戰場改版第 1 期", "/* ---------- 勝負分級＋軍令（第 1 期）到這裡");
const SEALS = cut(SRC, "const battleSealsId=", "/* 畫面用：");
const MARK = cut(SRC, "function battleMark(k,i,id,o)", "/* 集滿的那一句");
const XM = cut(SRC, "function battleXM(k,i)", "function battleCard(k,i)");
const HOLD = cut(SRC, "const BT_FELL=", "/* 讓子對弈：說明頁");
const ODDS = cut(SRC, "function battleOddsEnd(st,P)", "function battleResultModal(");
const BJ = cut(SRC, "function battleJ(j)", "function battleCardJ(");
const WRAP = cut(WM, 'if(typeof battleMarkId==="function"){const bm0=battleMarkId;', "\n");
const CARDS = Object.values(B.eras).flat(), mode = (c) => (c.play && c.play.t) || "puzzle", era = (c) => c.id.replace(/_\d+$/, "");
const PZ = CARDS.find((c) => mode(c) === "puzzle" && !c.flag), HD = CARDS.find((c) => mode(c) === "hold" && !c.flag), OD = CARDS.find((c) => mode(c) === "odds" && !c.flag);

function load(save, opt) {
  opt = opt || {};
  const mem = { ...(JSON.parse(JSON.stringify(save || {}))) }, xp = [], jl = [];
  const x = vm.createContext({
    BTL_Y_ON: true, BTL_NUM: (q) => /^\d+$/.test(String(q)), lang: "zh",
    store: { get: (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d, set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    i18nLang: () => x.lang, esc: (s) => String(s == null ? "" : s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
    /* 照 07-legend.js addXP 的 xpKeys 規則：同一個鍵只給一次 */
    addXP: (n, why, key) => { if (key) { const K = mem.xpKeys || {}; if (K[key]) return; K[key] = 1; mem.xpKeys = K } xp.push([n, key]) },
    battleMig() { }, battleLegacy: () => ({}), sealSideOn: () => false, stillHere() { }, modal() { }, shipShort: (k) => k, eraLabel: (k) => k,
    BATTLE_CARDS: Object.fromEntries(Object.entries(B.eras).map(([k, v]) => [k, v])), BATTLE_PK: {}, BATTLE_D: null, battlePkKey: (k) => k + "|2",
    battleMode: (c) => mode(c), BTL_VN: ["", "一", "二", "三", "四", "五"], battleFullTxt: () => "",
    eraLocked: () => false, battleOpen: () => true, battleAtSet() { }, cjLv: () => "", cjSrc: () => "", btspWrong: () => "", btspOf: () => null, chdEggDone: () => "",
    battleNextIdx: () => -1, battleHref: () => "#", battleEdge: () => 0, battleHoldNm: () => "🏯 守城", battleKeepTxt: () => "仕、相", diffNow: () => 2,
    battleHoldCfg: (BB, c) => ({ ...BB.holds[c.play.pos], n: 10, ai: 5 }), wmEchoMark() { },
    jLevel: (v, s, o) => jl.push(o), document: undefined, setTimeout: () => 0, console, Date, Promise, Math, JSON, Object, Array, Set
  });
  const code = [opt.grade || GRADE, SEALS, BJ, opt.mark || MARK, XM, HOLD, ODDS, "function battleCard(k,i){try{return BATTLE_CARDS[k][i]}catch(e){return null}}", opt.wrap ? WRAP : ""].join("\n");
  vm.runInContext(code, x);
  x.mem = mem; x.xp = xp; x.jl = jl; x.run = (js) => vm.runInContext(js, x); return x;
}
const J = (a) => JSON.parse(JSON.stringify(a)), deq = (a, b, m) => assert.deepEqual(J(a), J(b), m);
const idx = (c) => B.eras[era(c)].indexOf(c);
const seal = (x, c) => x.mem.battleSeal[era(c)][c.id];

test("勝級：殘局題邊界（走錯 0／2／3、提示層數 0／1／2、較慢的殺法、卡關提示、提示棋、軍師送的提示）", () => {
  const g = load().run("battleGrade"), P = (o) => g("puzzle", { mist: 0, hm: 0, slow: 0, ...o });
  assert.equal(P({}), 3, "全對、沒提示、沒走慢＝完勝");
  assert.equal(P({ slow: 1 }), 2, "走了較慢的殺法＝小勝");
  assert.equal(P({ hm: 1 }), 2, "只看免費第一層提示＝小勝");
  assert.equal(P({ mist: 2, hm: 1 }), 2, "走錯 2 次＝小勝");
  assert.equal(P({ mist: 3 }), 1, "走錯 3 次＝慘勝");
  assert.equal(P({ hm: 2 }), 1, "用到第二層（提示棋）＝慘勝");
  assert.equal(P({ hm: 1, hint: true }), 1, "提示棋、試走（hintUsed）＝慘勝");
  assert.equal(P({ ng: 1, hint: true, hm: 2 }), 1, "卡關主動提示＝慘勝");
  assert.equal(P({ gift: 1, hm: 3 }), 2, "軍師送的提示不算空心旗：最多小勝");
  assert.equal(P({ gift: 1, hm: 3, mist: 3 }), 1, "軍師提示＋走錯 3 次＝慘勝");
  assert.equal(g("puzzle", { hint: false }), 2, "舊版解題頁沒交紀錄：沒用提示＝小勝");
  assert.equal(g("puzzle", { hint: true }), 1, "舊版解題頁沒交紀錄：用過提示＝慘勝");
});

test("勝級：守城（俥傌炮兵損失 0／4.5／4.6、提示）與讓子（步數 40／41、損失 9／9.5／18／19）", () => {
  const g = load().run("battleGrade");
  assert.equal(g("hold", { loss: 0 }), 3); assert.equal(g("hold", { loss: 0, hint: true }), 2, "用過提示就不是完勝");
  assert.equal(g("hold", { loss: 4.5 }), 2); assert.equal(g("hold", { loss: 4.6 }), 1); assert.equal(g("hold", { loss: 9 }), 1);
  assert.equal(g("hold", { loss: null }), 2, "盤面讀不到：不評完勝");
  assert.equal(g("odds", { moves: 40, loss: 9 }), 3); assert.equal(g("odds", { moves: 41, loss: 0 }), 2, "41 步＝小勝");
  assert.equal(g("odds", { moves: 30, loss: 9.5 }), 2); assert.equal(g("odds", { moves: 30, loss: 18 }), 2); assert.equal(g("odds", { moves: 30, loss: 19 }), 1);
  assert.equal(g("odds", { moves: 30, loss: null }), 2, "舊版開的局（不知道讓了哪幾格）：不評完勝");
});

test("子力損失：守城只算俥傌炮兵（keep 的仕相、帥不算），讓子從標準局面扣掉讓的子再比", () => {
  const x = load(), H = B.holds.HD, hl = x.run("btgHoldLoss"), ol = x.run("btgOddsLoss"), mat = x.run("btgMat");
  assert.equal(hl(H.fen, H.fen, H.keep), 0);
  assert.equal(hl(H.fen, H.fen.replace("4R4", "9"), H.keep), 9, "丟了俥＝9 分");
  assert.equal(hl(H.fen, H.fen.replace("4A4", "9"), H.keep), 0, "仕相是主令（keep）管的，不算進損失");
  assert.equal(hl(H.fen, null, H.keep), null);
  const START = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR";
  assert.equal(mat(START, "r"), 48); assert.equal(mat(START, "b"), 48);
  const b0 = Array(90).fill(null); for (const [i, p] of [[89 - 4, "K"], [81, "R"], [82, "N"]]) b0[i] = p;   /* 剩帥、俥、傌 */
  assert.equal(ol(["b0"], b0), 48 - 4 - 13, "讓一傌（44 分起算），最後剩俥＋傌 13 分＝損失 31");
  assert.equal(ol(["a3", "i3"], START.replace("P1P1P1P1P", "2P1P1P2")), 0, "讓兩個兵、一子未失＝0");
  assert.equal(ol(null, b0), null, "不知道讓了哪幾格＝null");
});

test("軍令：三種玩法的預設、每一條成立／不成立；速戰只配給解答樹有較慢殺法的殘局題", () => {
  const x = load(), O = x.run("battleOrders"), done = x.run("battleOrdersDone"), slow = x.run("btgTreeSlow");
  const t = (L) => L.map((z) => z.t).join(",");
  assert.equal(t(O("puzzle", {})), "main,clean,nohint"); assert.equal(t(O("puzzle", { fast: true })), "main,clean,nohint,fast");
  assert.equal(t(O("hold", { n: 10 })), "main,intact,nohint"); assert.equal(O("hold", { n: 10 })[1].x, 0);
  assert.equal(t(O("odds")), "main,fast,intact"); assert.equal(O("odds")[1].n, 40); assert.equal(O("odds")[2].x, 9);
  const pz = O("puzzle", { fast: true });
  deq(done("puzzle", pz, { mist: 0, hm: 0, slow: 0 }), ["clean", "nohint", "fast"]);
  deq(done("puzzle", pz, { mist: 1, hm: 0, slow: 0 }), ["nohint", "fast"]);
  deq(done("puzzle", pz, { mist: 0, hm: 1, slow: 2 }), ["clean"]);
  deq(done("puzzle", pz, { mist: 0, hm: 0, gift: 1 }), ["clean", "fast"], "軍師送的提示也算用了提示");
  deq(done("puzzle", pz, { hint: false }), [], "舊版解題頁沒交紀錄：副令一條都不算");
  deq(done("hold", O("hold", { n: 8 }), { loss: 0 }), ["intact", "nohint"]);
  deq(done("hold", O("hold", { n: 8 }), { loss: 1, hint: true }), []);
  deq(done("odds", O("odds"), { moves: 40, loss: 9 }), ["fast", "intact"]);
  deq(done("odds", O("odds"), { moves: 41, loss: 9.5 }), []);
  deq(done("odds", O("odds"), { moves: null, loss: null }), []);
  assert.equal(slow({ o: { a0a1: ["b0b1", null] } }), false);
  assert.equal(slow({ o: { a0a1: ["b0b1", { o: { c0c1: ["", null] }, s: { d0d1: 3 } }] } }), true, "第二層有較慢的殺法");
  assert.equal(slow(null), false);
});

test("軍令文字中英文都有；舊印換算（h=1 慘勝、h=0 小勝、有 g 照 g）", () => {
  const x = load(), T = x.run("battleOrderTxt"), O = x.run("battleOrders"), G = x.run("btgG"), N = x.run("btgName");
  const all = [...O("puzzle", { fast: true }), ...O("hold", { n: 12 }), ...O("odds")].map((z, j) => [z, j < 4 ? "puzzle" : j < 7 ? "hold" : "odds"]);
  const zh = all.map(([z, m]) => T(z, m)); x.lang = "en"; const en = all.map(([z, m]) => T(z, m));
  for (const s of zh) assert.match(s, /[一-鿿]/); for (const s of en) assert.doesNotMatch(s, /[一-鿿]/, s);
  assert.ok(en.includes("Swift: within 40 moves") && en.includes("Intact: lose no more than 9 points") && en.includes("Main order: hold out for 12 moves"));
  deq([1, 2, 3].map(N), ["Pyrrhic Victory", "Victory", "Decisive Victory"]); x.lang = "zh"; deq([0, 1, 2, 3].map(N), ["未攻下", "慘勝", "小勝", "完勝"]);
  assert.equal(G(null), 0); assert.equal(G({ at: 1, h: 1 }), 1); assert.equal(G({ at: 1, h: 0 }), 2); assert.equal(G({ at: 1, h: 0, g: 3 }), 3); assert.equal(G({ at: 1, h: 1, g: 7 }), 1, "g 不合法照 h 推");
});

test("battleMarkId：舊印（沒有 g）先只顯示不寫回；重打 g 只升不降、od 取聯集；修為 +15／+5／+10 都只給一次", () => {
  const k = era(PZ), old = { battleSeal: { [k]: { [PZ.id]: { at: 1, h: 1, id: "x", c: PZ.id } } }, xpKeys: { ["bt:" + PZ.id]: 1 } };
  const x = load(old);
  assert.equal(x.run("btgG")(x.run("battleSealsId")()[k][PZ.id]), 1, "舊印用過提示＝慘勝");
  assert.equal(x.mem.battleSeal[k][PZ.id].g, undefined, "只是讀，不寫回存檔");
  const M = (o) => x.run("battleMarkId")(k, PZ.id, "x", o);
  let r = M({ hint: false, g: 2, od: ["clean"] });
  assert.equal(r.g, 2); assert.equal(r.gNow, 2); deq(r.odNew, ["clean"]); assert.equal(seal(x, PZ).h, 0, "沒用提示：h 照舊改成 0");
  deq(x.xp.map((z) => z[1]), ["bt:od:" + PZ.id + ":clean"], "舊印已領過 +15；這次只有副令 +5");
  r = M({ hint: true, g: 1, od: ["nohint"] });
  assert.equal(r.g, 2, "慘勝不會把小勝降下去"); assert.equal(r.gNow, 1); deq(seal(x, PZ).od.slice().sort(), ["clean", "nohint"]);
  r = M({ hint: false, g: 3, od: ["clean", "nohint"] });
  assert.equal(r.g, 3); assert.equal(r.g3New, true); deq(r.odNew, []);
  r = M({ hint: false, g: 3, od: ["clean", "nohint"] });
  assert.equal(r.g3New, false);
  deq(x.xp, [[5, "bt:od:" + PZ.id + ":clean"], [5, "bt:od:" + PZ.id + ":nohint"], [10, "bt:g3:" + PZ.id]], "副令每條、完勝各只給一次");
  assert.equal(seal(x, PZ).g, 3); assert.equal(seal(x, PZ).h, 0, "完勝時 h 一定是 0");
  /* 第一次就打下：+15 外加副令、完勝 */
  const y = load(), r2 = y.run("battleMarkId")(era(OD), OD.id, "odds:1", { hint: false, g: 3, od: ["fast", "intact"], inline: true });
  assert.equal(r2.first, true); deq(y.xp.map((z) => z[0]), [15, 5, 5, 10]);
  /* 呼叫端沒給 g（舊的呼叫）：照舊印換法 */
  const z = load(); assert.equal(z.run("battleMarkId")(era(OD), OD.id, "odds:1", { hint: true }).g, 1); assert.equal(seal(z, OD).g, 1);
});

test("〔混合〕殘局題：解題頁交進來的紀錄（07c-canju.js XM.mark）→ 勝級、副令寫進存檔；說明列有軍令晶片", () => {
  const k = era(PZ), i = idx(PZ), x = load();
  x.BATTLE_PK[k + "|2"] = []; x.BATTLE_PK[k + "|2"][i] = "pz1";
  x.BATTLE_D = { byId: { pz1: { id: "pz1", d: 3, tree: { o: { a0a1: ["b0b1", null] }, s: { c0c1: 2 } } } } };
  const XMo = x.run("battleXM")(k, i);
  const o = XMo.mark({ perfect: false, hint: false, mist: 1, hm: 0, slow: 0, ng: 0, gift: 0 });
  assert.equal(o.gNow, 2); deq(o.odNow.slice().sort(), ["fast", "nohint"]); assert.equal(seal(x, PZ).g, 2);
  assert.equal(o.ords.map((z) => z.t).join(), "main,clean,nohint,fast", "這題的樹有較慢的殺法：配速戰");
  const h = XMo.head({ d: 3, tree: { o: {} } });
  assert.match(h, /📜 軍令/); assert.match(h, /☑ 主令：破解這一局/); assert.match(h, /☑ 不用提示/); assert.match(h, /☐ 一次走對/); assert.doesNotMatch(h, /速戰/, "head 的題目沒有較慢殺法：不列速戰");
  const d = x.run("battleDoneHTML")(k, i, o, false);
  assert.match(d, /🚩 小勝/); assert.match(d, /副令 \+10 修為/);
  /* 07c-canju.js 真的把這幾個欄位交給 XM.mark（解題判定不動） */
  assert.match(CJ, /XM\.mark\(\{perfect,hint:!!R\.hintUsed,mist:R\.mist\|0,hm:R\.hm\|0,slow:R\.slow\|0,ng:R\.ng\?1:0,gift:R\.gift\?1:0\}\)/);
});

test("守城：jLevel done 從 R.si（relay 每步記的盤面）算俥傌炮兵損失 → 勝級、副令；說明頁軍令有撐幾步", () => {
  const k = era(HD), i = idx(HD), H = { ...B.holds[HD.play.pos], n: 10, ai: 5 };
  const x = load(), v = { isConnected: true, querySelector: () => null };
  x.run("battleHold")(v, k, i, HD, B);
  const L = x.jl[0]; assert.ok(L && typeof L.done === "function");
  assert.equal(L.done(3, { hint: false, si: { t: "relay", f: H.fen.split(" ")[0] } }), 3);
  assert.equal(seal(x, HD).g, 3); deq(seal(x, HD).od.slice().sort(), ["intact", "nohint"]);
  assert.match(L.line(), /完勝・已攻下 1／5/);
  const intro = x.run("btgOrdersHTML")(x.run("battleOrders")("hold", { n: H.n }), "hold", x.run("btgDoneOf")(k, HD.id));
  assert.match(intro, /☑ 主令：撐過 10 步/); assert.match(intro, /☑ 全師：一子不失/); assert.match(intro, /☑ 不用提示/);
  const y = load(); y.run("battleHold")(v, k, i, HD, B);
  const lost = Array(90).fill(null); { let r = 0, c = 0; for (const ch of H.fen.split(" ")[0]) { if (ch === "/") { r++; c = 0 } else if (/\d/.test(ch)) c += +ch; else { lost[r * 9 + c] = ch; c++ } } }
  const ri = lost.indexOf("R"); assert.ok(ri >= 0, "守城局面有俥"); lost[ri] = null;   /* 俥被吃掉（9 分） */
  y.jl[0].done(3, { hint: false, si: { t: "relay", f: lost } });
  assert.equal(seal(y, HD).g, 1, "丟了俥（9 分 > 4.5）＝慘勝"); deq(seal(y, HD).od, ["nohint"]);
  const z = load(); z.run("battleHold")(v, k, i, HD, B); z.jl[0].done(2, { hint: false });
  assert.equal(seal(z, HD).g, 2, "讀不到盤面：小勝、不給全師"); deq(seal(z, HD).od, ["nohint"]);
});

test("讓子：battleOddsEnd 用 jPending.btrm 和最後盤面、己方步數評級；舊版開的局（沒有 btrm）不評完勝", () => {
  const k = era(OD), x = load(), START = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR";
  const parse = (f) => { const b = Array(90).fill(null); let r = 0, c = 0; for (const ch of f) { if (ch === "/") { r++; c = 0 } else if (/\d/.test(ch)) c += +ch; else { b[r * 9 + c] = ch; c++ } } return b };
  const board = parse(START.replace("RNBAKABNR", "R1BAKAB1R"));   /* 讓兩傌、其他都在 */
  const mv = (n) => Array.from({ length: n * 2 }, (_, j) => ({ by: j % 2 ? "b" : "r" }));
  x.run("battleOddsEnd")({ id: "g1", human: "r", result: { w: "r" }, moves: mv(35), board }, { id: "bt:" + k + ":" + OD.id, btrm: ["b0", "h0"] });
  let o = x.run("BATTLE_LAST").o; assert.equal(o.gNow, 3); deq(o.odNow.slice().sort(), ["fast", "intact"]);
  const y = load();
  y.run("battleOddsEnd")({ id: "g2", human: "r", result: { w: "r" }, moves: mv(41), board: parse(START.replace("RNBAKABNR", "2BAKAB1R")) }, { id: "bt:" + k + ":" + OD.id, btrm: ["b0", "h0"] });
  o = y.run("BATTLE_LAST").o; assert.equal(o.gNow, 2, "丟了俥（9 分）、41 步＝小勝"); deq(o.odNow, ["intact"]);
  const z = load();
  z.run("battleOddsEnd")({ id: "g3", human: "r", result: { w: "r" }, moves: mv(20), board }, { id: "bt:" + k + ":" + OD.id });
  o = z.run("BATTLE_LAST").o; assert.equal(o.gNow, 2); deq(o.odNow, ["fast"]);
  const w = load();
  w.run("battleOddsEnd")({ id: "g4", human: "r", result: { w: "b" }, moves: mv(20), board }, { id: "bt:" + k + ":" + OD.id, btrm: [] });
  assert.equal(w.run("BATTLE_LAST").o, null, "輸棋不蓋印");
});

test("07u-women.js 包 battleMarkId 以後，回傳值照樣有 g、od", () => {
  const x = load({}, { wrap: true }), r = x.run("battleMarkId")(era(OD), OD.id, "odds:1", { hint: false, g: 2, od: ["fast"] });
  assert.equal(r.g, 2); deq(r.odNow, ["fast"]);
});

test("改壞驗證：g 改成照最新一次寫（不取最大），「只升不降」要抓到；原版是對照組", () => {
  const MARK2 = MARK.replace("gB=Math.max(gOld,gNow)", "gB=gNow");
  assert.notEqual(MARK2, MARK, "改壞有套上");
  const run = (mk) => { const x = load({}, { mark: mk }), M = (o) => x.run("battleMarkId")(era(PZ), PZ.id, "x", o); M({ g: 3, od: [] }); M({ g: 1, hint: true, od: [] }); return seal(x, PZ).g };
  assert.equal(run(MARK), 3, "對照組：原版留住完勝");
  assert.equal(run(MARK2), 1, "改壞版會被降成慘勝（這一項要能分辨）");
});
