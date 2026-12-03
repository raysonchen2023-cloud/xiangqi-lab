/* W98 第一支（12/2，開發者選單「先建總帳＋②升階（建議）」）：門派貢獻總帳＋升階頭銜（m/07z9r-rank.js）。
   用 vm 跑真的程式：05b-save.js 的 JOURNEY_KEYS 那一段＋m.html 裡全部 07z9m-*.js（照 include 順序）＋07z9r-rank.js，共用同一個假 localStorage。
   守住：
     1. 總帳：多層各有貢獻時加總正確；只有第一層（中炮門鍵 "jhMaze"）的舊存檔照算；走完一趟把帶出來的（含用提示從身上扣掉的）加進累計。
     2. 舊存檔第一次載入：累計＝現有餘額，階級照算，一次跳好幾階也只吐最高那一階一次。
     3. 門檻：差 1 點不升、剛好升；升了以後花掉貢獻（W97 提示）不降。
     4. 10 派 × 2 句掌門指點都有中英文。
   「改壞驗證」：同一組檢查拿去跑改壞的 07z9r-rank.js（漏算第一層、舊存檔不補起始值、花掉會降階、門檻 >= 寫成 >），每一種都要抓得到；
   每一種都先確認改壞真的套上（改壞前後原始碼不同），並跑一次沒改壞的對照組。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db"), M = path.join(DB, "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8");
const SAVE = rd("05b-save.js"), RANK = rd("07z9r-rank.js"), HTML = fs.readFileSync(path.join(DB, "m.html"), "utf8");
const MAZE = HTML.split("\n").map((l) => (l.match(/^\/\/#include m\/(07z9m-[^ ]+\.js)\s*$/) || [])[1]).filter(Boolean);

function saveCode(src) {
  const a = src.indexOf("const JOURNEY_KEYS="), b = src.indexOf("const JK=new Set(JOURNEY_KEYS)");
  assert.ok(a > 0 && b > a, "找得到 JOURNEY_KEYS 那一段");
  return src.slice(a, b) + "\nconst JK=new Set(JOURNEY_KEYS);\nthis.JOURNEY_KEYS=JOURNEY_KEYS;this.JK=JK;";
}
/* 載入：rank＝要測的 07z9r-rank.js 原始碼（改壞驗證換成改壞的版本） */
function load(rank) {
  const LS = new Map(), toasts = [], timers = [], kickCalls = [];
  const localStorage = { getItem: (k) => (LS.has(k) ? LS.get(k) : null), setItem: (k, v) => LS.set(k, String(v)), removeItem: (k) => LS.delete(k) };
  const st = { lang: "zh", osc: { m: {} } };
  const c = {
    localStorage, store: { get: (k, d) => { const v = localStorage.getItem("m_" + k); return v == null ? d : JSON.parse(v) }, set: (k, v) => localStorage.setItem("m_" + k, JSON.stringify(v)) },
    jhL: (zh, en) => (st.lang === "en" ? en : zh), esc: (s) => String(s), addXP: () => {}, xqFlag: () => true,
    toast: (m) => toasts.push(m), setTimeout: (f) => { timers.push(f); return 0 },
    oscGet: () => st.osc, jhSch: (sid) => ({ nm: { central: "中炮門", pawn: "仙人指路門" }[sid] || sid + "門" }),
    OSC: { MST: [{ sid: "central", nm: "葛青禾", en: "Ge Qinghe" }] },
    jhKickHTML: (sid) => { kickCalls.push(sid); return "<kick>" }, jhKickBind: () => {}, cxTitles: () => [{ t: "原有稱號" }],
    Math, JSON, Set, Map, Number, String, Array, Object, Float32Array,
  };
  Object.defineProperty(c, "location", { get: () => ({ hash: "#/" }) });
  vm.createContext(c); vm.runInContext(saveCode(SAVE), c);
  for (const f of MAZE) vm.runInContext(rd(f), c);
  vm.runInContext(rank == null ? RANK : rank, c);
  const join = (sid) => { st.osc.m.x_swordboy = st.osc.m.x_swordboy || { act: sid, s: {} }; st.osc.m.x_swordboy.s[sid] = { cv: 1, at: 1, l: {} } };
  const lvKey = (sid, n) => vm.runInContext(`jhMzLvN(${JSON.stringify(sid)},${n}).key`, c);
  const setGong = (sid, n, g) => { const k = "m_" + lvKey(sid, n), o = JSON.parse(LS.get(k) || "{}"); o.gong = g; LS.set(k, JSON.stringify(o)) };
  const getGong = (sid, n) => JSON.parse(LS.get("m_" + lvKey(sid, n)) || "{}").gong || 0;
  const run = (sid, n, bag) => { const S = c.jhMzNew(n > 1 ? vm.runInContext(`jhMzLvN(${JSON.stringify(sid)},${n})`, c) : sid); S.turn = 20; Object.assign(S.bag, bag || {}); return S };
  return { c, LS, st, toasts, timers, kickCalls, join, setGong, getGong, run, TH: vm.runInContext("RK_TH", c) };
}

/* ---- 各組檢查：回傳不符合的地方（空陣列＝都符合）；改壞驗證跑同一組 ---- */
function checkLedger(rank) {
  const bad = [], E = load(rank), { c } = E;
  if (E.getGong("central", 1) !== 0) bad.push("起始不乾淨");
  if (vm.runInContext('jhMzLvN("central",1).key', c) !== "jhMaze") bad.push("中炮門第一層鍵不是 jhMaze");
  E.setGong("central", 1, 2); E.setGong("central", 2, 3); E.setGong("central", 3, 1); E.setGong("pawn", 1, 4); E.setGong("pawn", 3, 5);
  if (c.rkBal("central") !== 6) bad.push("中炮門三層加總應是 6，得到 " + c.rkBal("central"));
  if (c.rkBal("pawn") !== 9) bad.push("仙人指路門第一、三層加總應是 9，得到 " + c.rkBal("pawn"));
  const L = c.rkLedger("central"); if (L.bal !== 6 || L.earned !== 6 || L.spent !== 0) bad.push("總帳 " + JSON.stringify(L));
  /* 只有第一層鍵的舊存檔 */
  const O = load(rank); O.LS.set("m_jhMaze", JSON.stringify({ clear: 3, best: 40, gong: 3 }));
  if (O.c.rkBal("central") !== 3 || O.c.rkEarned("central") !== 3) bad.push("只有 jhMaze 的舊存檔沒照算：" + O.c.rkBal("central") + "／" + O.c.rkEarned("central"));
  /* 走完一趟：帶出來的加進累計；用提示從身上扣掉的也算賺過 */
  const R = load(rank); R.setGong("central", 1, 2); R.c.rkEarned("central");
  const S = R.run("central", 1, { gong: 2 }); S.hintUsed = true; R.c.jhMzUseHint(S);   /* 第二次提示：花 1 點，先扣存檔裡的 */
  if (R.getGong("central", 1) !== 1) bad.push("W97 提示沒先扣存檔的");
  R.c.jhMzSave(S);
  if (R.c.rkEarned("central") !== 4 || R.c.rkBal("central") !== 3) bad.push("走完一趟後累計應 4、身上 3，得到 " + R.c.rkEarned("central") + "／" + R.c.rkBal("central"));
  const S2 = R.run("central", 2, { gong: 1 }); S2.hintUsed = true; R.setGong("central", 1, 0); R.setGong("central", 2, 0); R.c.jhMzUseHint(S2);   /* 存檔沒有，從這一趟身上扣 */
  if (S2.bag.gong !== 0) bad.push("提示沒從身上扣");
  R.c.jhMzSave(S2);
  if (R.c.rkEarned("central") !== 5) bad.push("從身上扣掉的那 1 點也算賺過：累計應 5，得到 " + R.c.rkEarned("central"));
  return bad;
}
function checkOldSave(rank) {
  const bad = [], E = load(rank), { c } = E;
  E.LS.set("m_jhMaze", JSON.stringify({ clear: 9, best: 30, gong: E.TH[2] + 1 })); E.join("central");
  if (c.rkEarned("central") !== E.TH[2] + 1) bad.push("舊存檔累計應等於餘額 " + (E.TH[2] + 1) + "，得到 " + c.rkEarned("central"));
  const r = c.rkCheck("central");
  if (!r || r.from !== 0 || r.to !== 2) bad.push("舊存檔應一次升到親傳：" + JSON.stringify(r));
  c.rkCheck("central"); c.rkCheck("central");
  if (E.toasts.length !== 1) bad.push("吐司應只有一次，得到 " + E.toasts.length + "：" + E.toasts.join("｜"));
  else if (!E.toasts[0].includes("親傳")) bad.push("吐的應是最高那一階：" + E.toasts[0]);
  if (E.timers.length !== 1) bad.push("升階小卡應只排一次，得到 " + E.timers.length);
  /* 沒拜師：照樣記累計、不升不吐；拜師後第一次檢查補升到最高、只吐一次 */
  const N = load(rank); N.LS.set("m_jhMaze_pawn", JSON.stringify({ gong: N.TH[1] }));
  if (N.c.rkCheck("pawn") !== null || N.toasts.length || N.c.rkRankOf("pawn") !== -1) bad.push("沒拜師不該升階");
  if (N.c.rkEarned("pawn") !== N.TH[1]) bad.push("沒拜師照樣記累計");
  N.join("pawn"); N.c.rkCheck("pawn"); N.c.rkCheck("pawn");
  if (N.toasts.length !== 1 || N.c.rkRankOf("pawn") !== 1) bad.push("拜師後補升入門、只吐一次：" + N.toasts.length + "／" + N.c.rkRankOf("pawn"));
  return bad;
}
function checkThreshold(rank) {
  const bad = [], E = load(rank), { c } = E, [, a, b] = E.TH;
  if (!(a >= 1 && b > a)) bad.push("門檻要遞增：" + JSON.stringify(E.TH));
  if (c.rkLvOf(a - 1) !== 0 || c.rkLvOf(a) !== 1 || c.rkLvOf(b - 1) !== 1 || c.rkLvOf(b) !== 2) bad.push("rkLvOf 門檻：" + [a - 1, a, b - 1, b].map((n) => c.rkLvOf(n)).join(","));
  E.join("central"); E.setGong("central", 1, a - 1);
  if (c.rkCheck("central") !== null || c.rkRankOf("central") !== 0) bad.push("差 1 點不該升入門");
  /* 打完一層迷宮帶出 1 點：剛好升入門（jhMzSave 包一層之後自己檢查） */
  c.jhMzSave(E.run("central", 1, { gong: 1 }));
  if (c.rkRankOf("central") !== 1) bad.push("剛好到門檻應升入門，現在 " + c.rkRankOf("central"));
  if (E.toasts.length !== 1 || !E.toasts[0].includes("中炮門入門弟子")) bad.push("升入門吐司：" + E.toasts.join("｜"));
  /* 累計到差 1 點升親傳，再剛好到 */
  E.setGong("central", 2, b - 1 - a); const o = JSON.parse(E.LS.get("m_rkGot")); o.central = b - 1; E.LS.set("m_rkGot", JSON.stringify(o));
  if (c.rkCheck("central") !== null) bad.push("差 1 點不該升親傳");
  c.jhMzSave(E.run("central", 2, { gong: 1 }));
  if (c.rkRankOf("central") !== 2) bad.push("剛好到門檻應升親傳，現在 " + c.rkRankOf("central"));
  /* 升了以後花掉：W97 提示一次扣光身上的，階不降 */
  for (let L = 1; L <= 3; L++) { const S = E.run("central", L); S.hintUsed = true; let n = 0; while (E.getGong("central", L) > 0 && n++ < 50) c.jhMzUseHint(S) }
  if (c.rkBal("central") !== 0) bad.push("提示沒扣光");
  if (c.rkRankOf("central") !== 2) bad.push("花掉貢獻後降階了：" + c.rkRankOf("central"));
  if (c.rkEarned("central") !== b) bad.push("花掉不影響累計：應 " + b + "，得到 " + c.rkEarned("central"));
  if (!String(c.rkLineHTML("central")).includes("親傳弟子")) bad.push("小卡沒寫親傳弟子");
  return bad;
}

test("總帳：多層加總、只有第一層 jhMaze 的舊存檔照算、走完一趟加進累計（含用提示從身上扣掉的）", () => {
  assert.ok(MAZE.length >= 30 && MAZE[0] === "07z9m-maze.js", "從 m.html 讀到迷宮檔：" + MAZE.length);
  assert.deepEqual(checkLedger(), []);
});
test("舊存檔第一次載入：累計＝現有餘額、一次升到最高那一階、只吐一次；沒拜師不升，拜師後補升", () => {
  assert.deepEqual(checkOldSave(), []);
});
test("門檻：差 1 點不升、剛好升；升了以後花掉貢獻不降", () => {
  assert.deepEqual(checkThreshold(), []);
});
test("10 派 × 2 句掌門指點都有中英文；跟有迷宮貢獻的十派一一對上", () => {
  const { c } = load(), T = vm.runInContext("RK_TIPS", c), sids = c.rkSids();
  assert.equal(sids.length, 10, "十派有迷宮貢獻");
  assert.deepEqual(Object.keys(T).sort(), sids.slice().sort());
  for (const sid of sids) {
    assert.equal(T[sid].length, 2, sid + " 兩階");
    for (const [zh, en] of T[sid]) {
      assert.ok(/[一-鿿]/.test(zh) && zh.length >= 15, sid + " 中文：" + zh);
      assert.ok(/^[\x20-\x7e]+$/.test(en) && en.length >= 40, sid + " 英文：" + en);
    }
  }
  assert.equal(new Set(sids.flatMap((s) => T[s].map((x) => x[0]))).size, 20, "20 句不重複");
});
test("顯示與接線：小卡那一段（中英文、旁白名稱）、jhKickHTML／jhKickBind／jhMzSave／jhMzUseHint／cxTitles 只包一次、存檔鍵跟旅程走", () => {
  const E = load(), { c, st } = E;
  E.join("central"); E.setGong("central", 1, 1); c.rkCheck("central", true);
  const h = c.jhKickHTML("central");
  assert.ok(h.endsWith("<kick>") && E.kickCalls.length === 1, "原本的踢館那一段照舊在後面");
  assert.ok(h.includes("門派貢獻：累計 1 點（身上 1 點）") && h.includes(`入門弟子（再 ${E.TH[2] - 1} 點升親傳弟子）`), h);
  assert.ok(/aria-label="門派貢獻與升階"/.test(h) && /data-rk-tip="1"[^>]*aria-label="重看中炮門掌門給入門弟子的指點"/.test(h), "旁白名稱");
  st.lang = "en"; const he = c.jhKickHTML("central");
  assert.ok(he.includes("School merit: 1 earned (1 on hand)") && he.includes("Initiated disciple") && /aria-label="School merit and rank"/.test(he), he);
  st.lang = "zh";
  assert.equal(c.rkLineHTML("no_such_school"), "", "沒有迷宮的派不放");
  for (const f of ["jhKickHTML", "jhKickBind", "jhMzSave", "jhMzUseHint", "cxTitles"]) assert.equal(vm.runInContext(f + ".rk", c), 1, f + " 有包");
  const WRAP = RANK.slice(RANK.indexOf("try{if(typeof jhMzSave"));   /* 只重跑包一層的那一段（const 不能在同一個環境宣告兩次） */
  assert.equal((WRAP.match(/^try\{if\(typeof /gm) || []).length, 5, "包一層的有五段");
  vm.runInContext(WRAP, c); E.kickCalls.length = 0; c.jhKickHTML("central");
  assert.equal(E.kickCalls.length, 1, "再跑一次包一層也只包一次");
  assert.equal((c.jhKickHTML("central").match(/rk-line/g) || []).length, 1, "小卡那一段只有一份");
  const T = c.cxTitles(); assert.equal(T[0].t, "原有稱號");
  const got = T.filter((x) => x.got).map((x) => x.t); assert.deepEqual(got, ["中炮門入門弟子"], "稱號清單：拿到的只有中炮門入門弟子");
  assert.equal(T.length, 1 + 20, "十派各兩個頭銜");
  const K = new Set(Array.from(c.JOURNEY_KEYS)); assert.ok(K.has("m_rkGot") && K.has("m_rkRank") && c.JK.has("m_rkGot") && c.JK.has("m_rkRank"), "存檔鍵跟旅程走");
});
test("〔原始碼〕07z9r-rank.js：LF、沒有控制字元、沒有 // 註解；m.html 排在所有 07z9m-*.js 和 07sfz-secret2.js 之後", () => {
  assert.ok(!RANK.includes("\r"), "LF");
  assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(RANK), "沒有控制字元");
  assert.ok(!/(^|[^:"'`])\/\/(?!#)/m.test(RANK.replace(/https?:\/\//g, "")), "沒有 // 註解");
  const lines = HTML.split("\n"), at = (f) => lines.findIndex((l) => l.trim() === "//#include m/" + f);
  const r = at("07z9r-rank.js"); assert.ok(r > 0);
  for (const f of MAZE.concat(["07sfz-secret2.js", "07i-codex.js", "05b-save.js"])) assert.ok(at(f) >= 0 && at(f) < r, f + " 在前面");
});

/* ---- 改壞驗證 ---- */
const MUT = [
  ["漏算第一層 key", "for(let n=1;n<=N;n++)L.push", "for(let n=2;n<=N;n++)L.push", checkLedger],
  ["舊存檔不補起始值、也不看餘額（累計從 0 起算）", "function rkEarned(sid){return Math.max(rkGot(sid),rkBal(sid))}", "function rkEarned(sid){const o=rkObj(\"rkGot\");return rkNum(o[sid])}", checkOldSave],
  ["花掉會降階（階照現有餘額算）", "return Math.min(RK_TH.length-1,rkNum(rkObj(\"rkRank\")[sid]))}", "return rkLvOf(rkBal(sid))}", checkThreshold],
  ["門檻 >= 寫成 >", "if(n>=RK_TH[i])k=i", "if(n>RK_TH[i])k=i", checkThreshold],
  ["沒包 jhMzSave（走完不加累計）", "if(typeof jhMzSave===\"function\"&&!jhMzSave.rk)", "if(false)", checkThreshold],
];
test("改壞驗證：每一種改壞都讓對應的檢查失敗；沒改壞的對照組都通過", () => {
  for (const chk of [checkLedger, checkOldSave, checkThreshold]) assert.deepEqual(chk(RANK), [], "對照組 " + chk.name);
  for (const [nm, a, b, chk] of MUT) {
    assert.equal(RANK.split(a).length, 2, nm + "：原始碼找得到唯一一處 " + a);
    const bad = RANK.replace(a, b); assert.notEqual(bad, RANK, nm + "：改壞有套上");
    const p = chk(bad);
    console.log(`改壞「${nm}」→ ${chk.name} 抓到 ${p.length} 處：${p.slice(0, 2).join("；")}`);
    assert.ok(p.length > 0, nm + " 應該被 " + chk.name + " 抓到");
  }
});
