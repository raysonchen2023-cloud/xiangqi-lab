/* W174 第二支（12/3，開發者選單定的規格）：星門圍城強敵關借將（m/07sgbr-borrow.js）。
   用 vm 跑真的程式：07bhg-gatesiege.js、07sg2-siege2.js、07bhg-elite.js（強敵關）＋05b JOURNEY_KEYS＋m.html 裡全部 07z9m-*.js＋07z9r-rank.js（W98 總帳）＋07sgbr-borrow.js，
   共用同一個假 localStorage；隊伍（ptySquad）、修為（ptyL）、拜師（oscGet）用假的。開局照 gsvStart 的做法：FEN → 盤面 → SG2G.boot（cfg 不帶 sq＝照隊伍）。
   守住：
     1. 只有強敵關有借將（選關那一列、按鈕、開局都是）；
     2. 開局成功扣 3 點（從 W98 總帳各層往後扣），累計不變、花掉多 3，store "sgbrLog" 留一筆；那一格換成弟子、盤上資訊寫「○○門弟子」；
     3. 貢獻不夠不能按、不能借，開局也不扣；
     4. 每局只能借 1 次（借過再按不行），開局用掉記號；
     5. 只有那一局：下一局照原本的木棋靈、不再扣點；選關畫面按出戰以外再叫 gsvStart 也不會用到記號；
     6. 弟子等級＝修為 −2（至少 1），盤上那顆子的數值照這個等級算。
   最後一項「改壞驗證」：把關鍵判斷各自改壞，先確認改壞真的套上（印出改了什麼），對應的檢查要紅；沒改壞的對照組要綠。
   用法：node source/run-tests.js test-w174-borrow-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), DB = path.join(ROOT, "xiangqi-db"), M = path.join(DB, "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const GS = rd("07bhg-gatesiege.js"), S2 = rd("07sg2-siege2.js"), EL = rd("07bhg-elite.js"), SAVE = rd("05b-save.js"), RANK = rd("07z9r-rank.js"), BR = rd("07sgbr-borrow.js");
const HTML = fs.readFileSync(path.join(DB, "m.html"), "utf8");
const MAZE = HTML.split("\n").map((l) => (l.match(/^\/\/#include m\/(07z9m-[^ ]+\.js)\s*$/) || [])[1]).filter(Boolean);
const J = (x) => JSON.parse(JSON.stringify(x));
const ORDER = ["x_swordboy", "x_miaogirl", "x_shuai", "x_shi", "x_spiritgirl", "x_bing", "x_martialgirl"];
const PCOF = { R: "x_swordboy", N: "x_miaogirl", B: "x_spiritgirl", A: "x_shi", K: "x_shuai", C: "x_martialgirl", P: "x_bing" };

function saveCode(src) {
  const a = src.indexOf("const JOURNEY_KEYS="), b = src.indexOf("const JK=new Set(JOURNEY_KEYS)");
  assert.ok(a > 0 && b > a, "找得到 JOURNEY_KEYS 那一段");
  return src.slice(a, b) + "\nconst JK=new Set(JOURNEY_KEYS);\nthis.JOURNEY_KEYS=JOURNEY_KEYS;this.JK=JK;";
}
/* 載入：br＝要測的 07sgbr-borrow.js 原始碼（改壞驗證換成改壞的版本）。joined＝隊伍裡已加入的角色；xp＝修為 */
function load(br, o) {
  o = Object.assign({ joined: ["x_swordboy"], xp: 20, sch: "central" }, o || {});
  const LS = new Map(), toasts = [], starts = [];
  const localStorage = { getItem: (k) => (LS.has(k) ? LS.get(k) : null), setItem: (k, v) => LS.set(k, String(v)), removeItem: (k) => LS.delete(k) };
  const st = { lang: "zh", xp: o.xp, osc: { m: {} } };
  if (o.sch) st.osc.m.x_swordboy = { act: o.sch, s: { [o.sch]: { cv: 1, at: 1, l: {} } } };
  const c = {
    console, Math, JSON, Set, Map, Number, String, Array, Object, Float32Array, Date,
    localStorage, store: { get: (k, d) => { const v = localStorage.getItem("m_" + k); return v == null ? d : JSON.parse(v) }, set: (k, v) => localStorage.setItem("m_" + k, JSON.stringify(v)) },
    jhL: (zh, en) => (st.lang === "en" ? en : zh), esc: (s) => String(s), addXP: () => {}, xqFlag: () => true,
    toast: (m) => toasts.push(m), setTimeout: () => 0,
    oscGet: () => st.osc, jhSch: (sid) => ({ nm: { central: "中炮門", pawn: "仙人指路門" }[sid] || sid + "門" }),
    OSC: { MST: [], act: (x, ch) => (x && x.m && x.m[ch] && x.m[ch].act) || "" },
    PTY: { ORDER }, ptyLook: () => "x_swordboy", ptyHas: (ch) => o.joined.includes(ch), ptyL: () => st.xp,
    ptySquad: () => { const r = {}; for (const pc in PCOF) { const ch = PCOF[pc]; r[pc] = o.joined.includes(ch) ? { ck: ch, L: st.xp } : { ck: ch, L: Math.max(1, Math.floor(st.xp / 2)), wood: 1 } } return r },
  };
  vm.createContext(c);
  vm.runInContext(GS + "\n;this.GSV=GSV;", c, { filename: "07bhg-gatesiege.js" });
  vm.runInContext(S2 + "\n;this.SG2G=SG2G;this.SG2=SG2;", c, { filename: "07sg2-siege2.js" });
  vm.runInContext(EL, c, { filename: "07bhg-elite.js" });
  c.gsvStart = (n) => { starts.push(n) };   /* 真的 gsvStart 要開頁、jStart；這裡只記有叫到 */
  vm.runInContext(saveCode(SAVE), c);
  for (const f of MAZE) vm.runInContext(rd(f), c, { filename: f });
  vm.runInContext(RANK, c, { filename: "07z9r-rank.js" });
  vm.runInContext(br, c, { filename: "07sgbr-borrow.js" });
  const lvKey = (sid, n) => vm.runInContext(`jhMzLvN(${JSON.stringify(sid)},${n}).key`, c);
  const setGong = (sid, n, g) => { const k = "m_" + lvKey(sid, n), x = JSON.parse(LS.get(k) || "{}"); x.gong = g; LS.set(k, JSON.stringify(x)) };
  const getGong = (sid, n) => JSON.parse(LS.get("m_" + lvKey(sid, n)) || "{}").gong || 0;
  const ORD = c.SG2G.ORD, elite = ORD.filter((n, i) => (i + 1) % 5 === 0), plain = ORD.filter((n, i) => (i + 1) % 5 !== 0);
  /* 開一盤：照 gsvStart 的做法（cfg 不帶 sq） */
  const open = (n, d) => { const f = c.GSV.startFen(n, C), P = { board: C.parseFen(f), turn: "r", moves: [], human: "r", journey: "bh:gs" + n }; P.td = c.SG2G.boot({ mode: c.SG2G.MODE, lv: n, diff: d || 2, tal: {} }, P, C); return P.td };
  /* 選關畫面按借將＋按出戰（gsvStart 包的那一層標 go），再開局 */
  const borrowStart = (n) => { const r = c.sgbrArm(n); c.gsvStart(n); return { r, td: open(n) } };
  const ARM = () => vm.runInContext("SGBR_ARM", c);
  const log = () => c.store.get("sgbrLog", []);
  return { c, LS, st, toasts, starts, setGong, getGong, ORD, elite, plain, open, borrowStart, ARM, log };
}

/* ---- 各組檢查：回傳不符合的地方（空陣列＝都符合）；改壞驗證跑同一組 ---- */
function checkEliteOnly(br) {
  const bad = [], E = load(br), { c } = E; E.setGong("central", 1, 9);
  if (E.elite.length < 4) bad.push("強敵關不到 4 關");
  for (const n of E.elite) if (!c.sgbrRowHTML(n).includes("data-sgbr")) bad.push("強敵關沒有借將那一列：" + n);
  for (const n of E.plain.concat([101, 999])) {
    if (c.sgbrRowHTML(n) !== "") bad.push("不是強敵關卻有借將那一列：" + n);
    const r = c.sgbrArm(n); if (!r.err) bad.push("不是強敵關卻能借：" + n);
  }
  /* 非強敵關：就算硬塞記號，開局也不換、不扣 */
  const n0 = E.plain[3]; vm.runInContext(`SGBR_ARM={n:${n0},sid:"central",pc:"N",at:Date.now(),go:1}`, c);
  const td = E.open(n0); if (td.bor || (td.sq && td.sq.N && td.sq.N.bor)) bad.push("非強敵關開局換了格子");
  if (c.rkBal("central") !== 9) bad.push("非強敵關扣了點：剩 " + c.rkBal("central"));
  return bad;
}
function checkSpend(br) {
  const bad = [], E = load(br), { c } = E, n = E.elite[0];
  E.setGong("central", 1, 2); E.setGong("central", 2, 2);
  const L0 = c.rkLedger("central"); if (L0.bal !== 4 || L0.earned !== 4) bad.push("起始總帳 " + JSON.stringify(L0));
  const { r, td } = E.borrowStart(n);
  if (!r.ok) bad.push("借不到：" + JSON.stringify(r));
  if (c.rkBal("central") !== 1) bad.push("應扣 3 點剩 1，剩 " + c.rkBal("central"));
  if (E.getGong("central", 1) !== 0 || E.getGong("central", 2) !== 1) bad.push("應先扣第一層：" + E.getGong("central", 1) + "／" + E.getGong("central", 2));
  const L = c.rkLedger("central"); if (L.earned !== 4 || L.spent !== 3) bad.push("總帳累計應 4、花掉 3：" + JSON.stringify(L));
  const lg = E.log(); if (lg.length !== 1 || lg[0].sid !== "central" || lg[0].n !== 3 || lg[0].bal !== 1 || !String(lg[0].why).includes("siege:" + n)) bad.push("扣點紀錄 " + JSON.stringify(lg));
  if (!c.JOURNEY_KEYS.includes("m_sgbrLog")) bad.push("扣點紀錄沒進 JOURNEY_KEYS");
  if (!td.bor || td.bor.sid !== "central" || td.bor.pc !== "N") bad.push("td.bor " + JSON.stringify(td.bor));
  if (!td.sq || !td.sq.N || td.sq.N.bor !== "central") bad.push("那一格沒換成弟子 " + JSON.stringify(td.sq && td.sq.N));
  const W = c.sg2Who(td, "N"); if (!W || W.nm !== "中炮門弟子") bad.push("盤上名字應是中炮門弟子：" + JSON.stringify(W));
  if (c.sg2Who(td, "B").nm !== "木棋靈") bad.push("其他木棋靈名字被改了");
  return bad;
}
function checkNotEnough(br) {
  const bad = [], E = load(br), { c } = E, n = E.elite[0];
  E.setGong("central", 1, 1); E.setGong("central", 3, 1);
  const w = c.sgbrWhy(n); if (!w.includes("不夠")) bad.push("2 點應寫貢獻不夠：" + w);
  const h = c.sgbrRowHTML(n); if (!/data-sgbr="1" disabled/.test(h)) bad.push("貢獻不夠按鈕應不能按：" + h);
  const { r, td } = E.borrowStart(n);
  if (!r.err) bad.push("貢獻不夠卻借到了");
  if (td.bor || td.sq.N.bor) bad.push("貢獻不夠開局卻換了");
  if (c.rkBal("central") !== 2 || E.log().length) bad.push("貢獻不夠卻扣了點");
  /* 剛好 3 點可以 */
  E.setGong("central", 2, 1); if (c.sgbrWhy(n) !== "") bad.push("剛好 3 點應可以借：" + c.sgbrWhy(n));
  /* 沒拜師：不能借 */
  const N = load(br, { sch: "" }); N.setGong("central", 1, 9); if (!N.c.sgbrWhy(n) || !N.c.sgbrArm(n).err) bad.push("沒拜師卻能借");
  /* 隊伍到齊（沒有木棋靈）：不能借 */
  const F = load(br, { joined: ORDER }); F.setGong("central", 1, 9); if (!F.c.sgbrWhy(n) || !F.c.sgbrArm(n).err) bad.push("沒有空位卻能借");
  return bad;
}
function checkOnce(br) {
  const bad = [], E = load(br), { c } = E, n = E.elite[1];
  E.setGong("central", 1, 9);
  const a = c.sgbrArm(n); if (!a.ok) bad.push("第一次借不到");
  const b = c.sgbrArm(n); if (!b.err || !b.err.includes("借過")) bad.push("同一局第二次應不能借：" + JSON.stringify(b));
  if (!/data-sgbr="1" disabled/.test(c.sgbrRowHTML(n))) bad.push("借過以後按鈕應不能按");
  c.gsvStart(n); const td = E.open(n);
  if (!td.bor) bad.push("借了卻沒換");
  if (E.ARM() !== null) bad.push("開局後記號沒用掉");
  if (c.rkBal("central") !== 6 || E.log().length !== 1) bad.push("一局應只扣一次 3 點：剩 " + c.rkBal("central") + "，紀錄 " + E.log().length);
  return bad;
}
function checkThisGameOnly(br) {
  const bad = [], E = load(br), { c } = E, n = E.elite[2];
  E.setGong("central", 1, 9);
  const first = E.borrowStart(n).td; if (!first.bor) bad.push("第一局沒借到");
  const next = E.open(n);   /* 再打一次：沒按借將 */
  if (next.bor || next.sq.N.bor || !next.sq.N.wood || next.sq.N.L !== 10) bad.push("下一局還留著弟子：" + JSON.stringify(next.sq.N));
  if (c.rkBal("central") !== 6) bad.push("下一局又扣了點：剩 " + c.rkBal("central"));
  /* 借了但沒按出戰（關掉視窗），之後別的地方叫 gsvStart 再開：不能用到記號 */
  c.sgbrArm(n); c.gsvStart(E.elite[0]); const o = E.open(n);
  if (o.bor) bad.push("沒按出戰的借將被別的開局用到了");
  c.sgbrArm(n); const o1 = E.open(n);   /* 沒經過 gsvStart（不是選關畫面按出戰）直接開局 */
  if (o1.bor) bad.push("沒按出戰直接開局卻用到了借將");
  c.sgbrArm(n); c.gsvStart(n); c.gsvStart(n); const o2 = E.open(n);
  if (o2.bor) bad.push("第二次叫 gsvStart（再打一次）用到了上一次的借將");
  if (c.rkBal("central") !== 6) bad.push("沒借成卻扣了點：剩 " + c.rkBal("central"));
  return bad;
}
function checkLevel(br) {
  const bad = [], E = load(br, { xp: 30 }), { c } = E, n = E.elite[0];
  E.setGong("central", 1, 9);
  const base = E.open(n), { td } = E.borrowStart(n);
  if (!td.sq || td.sq.N.L !== 28 || td.bor.L !== 28) bad.push("修為 30 弟子應 Lv 28：" + JSON.stringify(td.sq && td.sq.N));
  const q = td.s.b.indexOf("N"), q0 = base.s.b.indexOf("N"), u = c.SG2.unit("N", 28, 1);
  if (q < 0 || td.s.x[q] !== u.hp || td.s.a[q] !== u.atk) bad.push("盤上傌的數值應照 Lv 28：" + [td.s.x[q], td.s.a[q]] + " vs " + [u.hp, u.atk]);
  if (!(td.s.x[q] > base.s.x[q0])) bad.push("弟子應比木棋靈（Lv 15）強");
  const R = td.s.b.indexOf("R"), R0 = base.s.b.indexOf("R"); if (td.s.x[R] !== base.s.x[R0]) bad.push("已加入的俥數值被動到");
  const low = load(br, { xp: 2 }); low.setGong("central", 1, 9); const t2 = low.borrowStart(n).td;
  if (!t2.sq || t2.sq.N.L !== 1) bad.push("修為 2 弟子應至少 Lv 1：" + JSON.stringify(t2.sq && t2.sq.N));
  if (!c.sgbrRowHTML(n).includes("Lv 28")) bad.push("選關那一列應寫 Lv 28");
  return bad;
}
const CHECKS = [checkEliteOnly, checkSpend, checkNotEnough, checkOnce, checkThisGameOnly, checkLevel];

test("1. 只有強敵關有借將：選關那一列、按鈕、開局都是；非強敵關硬塞記號也不換、不扣", () => { assert.deepEqual(checkEliteOnly(BR), []) });
test("2. 開局成功扣 3 點：從總帳第一層往後扣、累計不變花掉多 3、sgbrLog 留一筆；那一格換成中炮門弟子", () => { assert.deepEqual(checkSpend(BR), []) });
test("3. 貢獻不夠（2 點）不能按、不能借、不扣；剛好 3 點可以；沒拜師、沒有空位也不能借", () => { assert.deepEqual(checkNotEnough(BR), []) });
test("4. 每局只能借 1 次：借過再按不行，開局用掉記號、只扣一次", () => { assert.deepEqual(checkOnce(BR), []) });
test("5. 只有那一局：下一局回木棋靈、不再扣；沒按出戰或再叫一次 gsvStart 都用不到記號", () => { assert.deepEqual(checkThisGameOnly(BR), []) });
test("6. 弟子等級＝修為 −2（至少 1），盤上那顆子照這個等級算數值", () => { assert.deepEqual(checkLevel(BR), []) });
test("7. 英文：選關那一列、不能借的原因、盤上名字都有英文", () => {
  const E = load(BR), { c } = E, n = E.elite[0]; E.st.lang = "en"; E.setGong("central", 1, 1);
  const h = c.sgbrRowHTML(n), w = c.sgbrWhy(n);
  assert.ok(!/[㐀-鿿]/.test(h.replace(/中炮門/g, "")), "英文那一列不留中文：" + h);
  assert.ok(/Not enough school merit/.test(w), w);
  E.setGong("central", 1, 9); const { td } = E.borrowStart(n); assert.equal(c.sg2Who(td, "N").nm, "Disciple of the 中炮門");
});
test("〔原始碼〕8. m.html 排在 07z9r-rank.js 後面、沒有 CRLF、沒有 // 註解", () => {
  const L = HTML.split("\n").map((l) => l.trim()), a = L.indexOf("//#include m/07z9r-rank.js"), b = L.indexOf("//#include m/07sgbr-borrow.js");
  assert.ok(a > 0 && b === a + 1, "include 緊接在 07z9r-rank.js 後面");
  assert.ok(L.indexOf("//#include m/07bhg-elite.js") < b, "在強敵關後面");
  const raw = fs.readFileSync(path.join(M, "07sgbr-borrow.js"), "utf8"); assert.ok(!raw.includes("\r"), "沒有 CRLF");
  assert.ok(!/(^|[^:"'`])\/\/(?!#)/m.test(raw.replace(/https?:\/\//g, "")), "沒有 // 註解");
});
test("9. 改壞驗證：每一種改壞都讓對應的檢查失敗；沒改壞的對照組都通過", () => {
  for (const chk of CHECKS) assert.deepEqual(chk(BR), [], "對照組 " + chk.name);
  const MUT = [
    ["不看強敵關", "if(!sgbrElite(n))return sgbrL(", "if(false)return sgbrL(", checkEliteOnly],
    ["開局不看強敵關", "||!sgbrElite(A.n)||", "||", checkEliteOnly],
    ["不扣點", "sgbrSpend(bor.sid,SGBR_COST,", "({ok:true,bal:0})||sgbrSpend(bor.sid,SGBR_COST,", checkSpend],
    ["不留紀錄", "log.push({sid,", "0&&log.push({sid,", checkSpend],
    ["貢獻不夠照借", "if(b<SGBR_COST)return", "if(b<0)return", checkNotEnough],
    ["借過還能再按", "if(SGBR_ARM&&SGBR_ARM.n===+n)return", "if(false)return", checkOnce],
    ["記號不用掉", "const A=SGBR_ARM;SGBR_ARM=null;", "const A=SGBR_ARM;", checkThisGameOnly],
    ["不認出戰", "if(!A||!A.go||", "if(!A||", checkThisGameOnly],
    ["等級沒減 2", "Math.round(+L||1)-SGBR_DLV", "Math.round(+L||1)", checkLevel],
  ];
  for (const [nm, a, b, chk] of MUT) {
    const bad = BR.replace(a, b); assert.notEqual(bad, BR, nm + "：改壞有套上");
    console.log("改壞：" + nm + "（" + a + " → " + b + "）");
    const r = chk(bad); assert.ok(r.length > 0, nm + "：" + chk.name + " 應該失敗卻通過");
    console.log("  → " + chk.name + " 抓到：" + r[0]);
  }
});
