/* W98b（12/05，開發者 07:44 選單「庫房外觀先用現有素材、只換棋盤、名帖換客座指點＋拜帖印記、共用 mf_card」）：門派庫房＋拜訪別派名帖（m/07z9s-vault.js）。
   用 vm 跑真的程式：05b-save.js 的 JOURNEY_KEYS 那一段＋01-board.js 的 BOARD_THEMES／boardTheme 那兩段＋m.html 裡全部 07z9m-*.js（照 include 順序）
   ＋07z9p-mazeprize.js＋07z9r-rank.js＋07z9s-vault.js，共用同一個假 localStorage。
   守住：
     1. 貢獻不夠不能解鎖、不能換名帖；夠了扣款正確（從迷宮各層存檔扣，07z9r 總帳的 spent 跟著多）；花掉以後升階不降。
     2. 換上配色後讀得到（boardTheme 讀到這一組、外觀頁那張 BOARD_THEMES 有它）；沒解鎖不能換、外觀頁也沒有。
     3. 名帖不能指定自己那派；遞上後印記記一次、名帖消耗；重複拜訪不重複給印記、句子換一句。
     4. 10 派 × 2 句客座指點都有中英文；十派配色都有。
     5. 現有開放入口沒被鎖：載入這一檔前後，JhHall／jhMzHall／jhSheet／zmStart／jhMzPick 還是同一個函式；沒有名帖時掌門小卡原本那一段照樣在。
   「改壞驗證」：同一組檢查拿去跑改壞的 07z9s-vault.js（扣款忘了扣、可以拜訪自己那派、印記重複給、沒解鎖也能換上），每一種都要抓得到；
   每一種都先確認改壞真的套上（改壞前後原始碼不同），並跑一次沒改壞的對照組。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db"), M = path.join(DB, "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8");
const SAVE = rd("05b-save.js"), BOARD = rd("01-board.js"), PRIZE = rd("07z9p-mazeprize.js"), RANK = rd("07z9r-rank.js"), VAULT = rd("07z9s-vault.js");
const HTML = fs.readFileSync(path.join(DB, "m.html"), "utf8");
const MAZE = HTML.split("\n").map((l) => (l.match(/^\/\/#include m\/(07z9m-[^ ]+\.js)\s*$/) || [])[1]).filter(Boolean);
const SIDS = ["central", "screen", "palace_horse", "same_cannon", "opposite_cannon", "pawn", "elephant", "horse", "cross_palace", "advisor_corner"];
const ZH = { central: "中炮門", screen: "屏風馬門", palace_horse: "反宮馬門", same_cannon: "順炮門", opposite_cannon: "列炮門", pawn: "仙人指路門", elephant: "飛相門", horse: "起馬門", cross_palace: "過宮炮門", advisor_corner: "仕角炮門" };

function saveCode(src) {
  const a = src.indexOf("const JOURNEY_KEYS="), b = src.indexOf("const JK=new Set(JOURNEY_KEYS)");
  assert.ok(a > 0 && b > a, "找得到 JOURNEY_KEYS 那一段");
  return src.slice(a, b) + "\nconst JK=new Set(JOURNEY_KEYS);\nthis.JOURNEY_KEYS=JOURNEY_KEYS;this.JK=JK;";
}
/* 01-board.js 只取 BOARD_THEMES 和 boardTheme 兩段（其餘要 DOM） */
function boardCode(src) {
  const a = src.indexOf("const BOARD_THEMES=["), b = src.indexOf("]];", a), c = src.indexOf("const boardTheme=k=>"), d = src.indexOf("\n", c);
  assert.ok(a > 0 && b > a && c > b && d > c, "找得到 BOARD_THEMES／boardTheme");
  return src.slice(a, b + 3) + "\n" + src.slice(c, d) + "\nthis.BOARD_THEMES=BOARD_THEMES;this.boardTheme=boardTheme;";
}
/* 載入：vault＝要測的 07z9s-vault.js 原始碼（改壞驗證換成改壞的版本） */
function load(vault) {
  const LS = new Map(), toasts = [], kickCalls = [];
  const localStorage = { getItem: (k) => (LS.has(k) ? LS.get(k) : null), setItem: (k, v) => LS.set(k, String(v)), removeItem: (k) => LS.delete(k) };
  const st = { lang: "zh", osc: { m: {} }, look: "x_swordboy" };
  const fns = { JhHall: function JhHall() {}, jhMzHall0: null, jhSheet: function jhSheet() {}, zmStart: function zmStart() {} };
  const c = {
    localStorage, store: { get: (k, d) => { const v = localStorage.getItem("m_" + k); return v == null ? d : JSON.parse(v) }, set: (k, v) => localStorage.setItem("m_" + k, JSON.stringify(v)) },
    jhL: (zh, en) => (st.lang === "en" ? en : zh), esc: (s) => String(s), addXP: () => {}, xqFlag: () => true, boardEraE: () => null,
    toast: (m) => toasts.push(m), setTimeout: () => 0,
    oscGet: () => st.osc, jhSch: (sid) => ({ nm: st.lang === "en" ? sid + " school" : ZH[sid] || sid + "門" }),
    OSC: { MST: SIDS.map((s, i) => ({ sid: s, nm: "掌門" + i, en: "Master" + i, id: "zm_" + s })), sch: (sid) => ({ nm: ZH[sid] }), act: (o, ch) => (o.m[ch] && o.m[ch].act) || "" },
    OSC_EN0: Object.fromEntries(SIDS.map((s) => [ZH[s], s + " School"])),
    ptyLook: () => st.look, PTY: { ORDER: ["x_swordboy", "x_girl"] }, ptyHas: () => true, myName: () => (st.lang === "en" ? "Ray" : "小帥"),
    jhKickHTML: (sid) => { kickCalls.push(sid); return "<kick>" }, jhKickBind: () => {}, cxTitles: () => [],
    JhHall: fns.JhHall, jhSheet: fns.jhSheet, zmStart: fns.zmStart,
    Math, JSON, Set, Map, Number, String, Array, Object, Float32Array, Date,
  };
  Object.defineProperty(c, "location", { get: () => ({ hash: "#/" }) });
  vm.createContext(c); vm.runInContext(saveCode(SAVE), c); vm.runInContext(boardCode(BOARD), c);
  for (const f of MAZE) vm.runInContext(rd(f), c);
  vm.runInContext(PRIZE, c); vm.runInContext(RANK, c);
  const before = { JhHall: c.JhHall, jhMzHall: c.jhMzHall, jhSheet: c.jhSheet, zmStart: c.zmStart, jhMzPick: c.jhMzPick, jhMzSave: c.jhMzSave, jhMzUseHint: c.jhMzUseHint };
  vm.runInContext(vault == null ? VAULT : vault, c);
  vm.runInContext("this.vtOwned=vtOwned;this.vtSeals=vtSeals;this.vtCardGet=vtCardGet;", c);   /* const 宣告的箭頭函式不掛在全域物件上 */
  const join = (sid, ch) => { ch = ch || "x_swordboy"; const m = st.osc.m[ch] = st.osc.m[ch] || { act: sid, s: {} }; m.s[sid] = { cv: 1, at: 1, l: {} }; m.act = sid };
  const lvKey = (sid, n) => vm.runInContext(`jhMzLvN(${JSON.stringify(sid)},${n}).key`, c);
  const setGong = (sid, n, g) => { const k = "m_" + lvKey(sid, n), o = JSON.parse(LS.get(k) || "{}"); o.gong = g; LS.set(k, JSON.stringify(o)) };
  const getGong = (sid, n) => JSON.parse(LS.get("m_" + lvKey(sid, n)) || "{}").gong || 0;
  const V = (k) => vm.runInContext(k, c);
  return { c, LS, st, toasts, kickCalls, before, join, setGong, getGong, V, CB: V("VT_COST_BOARD"), CC: V("VT_COST_CARD") };
}

/* ---- 各組檢查：回傳不符合的地方（空陣列＝都符合）；改壞驗證跑同一組 ---- */
function checkSpend(vault) {
  const bad = [], E = load(vault), { c } = E, CB = E.CB, CC = E.CC;
  if (!(CB >= 1 && CC >= 1)) bad.push("價格要是正整數：" + CB + "／" + CC);
  E.join("central");
  /* 貢獻不夠：解鎖、名帖都不行，也不扣 */
  E.setGong("central", 1, CB - 1);
  let r = c.vtBuyBoard("central");
  if (r.ok || r.why !== "merit") bad.push("差 1 點不該解鎖：" + JSON.stringify(r));
  if (c.rkBal("central") !== CB - 1) bad.push("不夠時不該扣：身上 " + c.rkBal("central"));
  if (c.vtOwned("central")) bad.push("不夠時不該記解鎖");
  E.setGong("central", 1, CC - 1);
  r = c.vtBuyCard("central", "pawn");
  if (r.ok || r.why !== "merit") bad.push("差 1 點不該換名帖：" + JSON.stringify(r));
  if (E.LS.has("m_vtCard") && JSON.parse(E.LS.get("m_vtCard"))) bad.push("不夠時不該給名帖");
  /* 夠了：跨層扣，第一層先扣；總帳 spent 跟著多、累計不變、升階不降 */
  const T = E.V("RK_TH"); E.setGong("central", 1, 2); E.setGong("central", 2, T[2]); E.setGong("central", 3, 1);
  const tot = 3 + T[2]; c.rkCheck("central", true);
  if (c.rkRankOf("central") !== 2) bad.push("前置：應已升親傳，現在 " + c.rkRankOf("central"));
  r = c.vtBuyBoard("central");
  if (!r.ok) bad.push("夠了應解鎖：" + JSON.stringify(r));
  if (c.rkBal("central") !== tot - CB) bad.push(`解鎖後身上應 ${tot - CB}，得到 ${c.rkBal("central")}`);
  if (E.getGong("central", 1) !== Math.max(0, 2 - CB)) bad.push("應從第一層先扣：第一層剩 " + E.getGong("central", 1));
  r = c.vtBuyCard("central", "pawn");
  if (!r.ok) bad.push("夠了應換到名帖：" + JSON.stringify(r));
  const L = c.rkLedger("central");
  if (L.bal !== tot - CB - CC || L.earned !== tot || L.spent !== CB + CC) bad.push("總帳對不上：" + JSON.stringify(L));
  if (c.rkRankOf("central") !== 2) bad.push("花掉以後降階了：" + c.rkRankOf("central"));
  c.rkCheck("central", true); if (c.rkRankOf("central") !== 2) bad.push("再檢查一次也不該降");
  /* 已解鎖的不再扣 */
  const b0 = c.rkBal("central"); r = c.vtBuyBoard("central");
  if (r.ok || c.rkBal("central") !== b0) bad.push("已解鎖再按不該扣：" + JSON.stringify(r));
  return bad;
}
function checkWear(vault) {
  const bad = [], E = load(vault), { c } = E;
  const has = (k) => Array.from(c.BOARD_THEMES).some((t) => t[0] === k);
  if (has("vt_screen")) bad.push("沒解鎖就出現在外觀頁");
  let r = c.vtWear("screen");
  if (r.ok) bad.push("沒解鎖不該能換上");
  if (c.store.get("boardTheme", "wood3d") === "vt_screen") bad.push("沒解鎖卻寫進 boardTheme");
  if (c.vtUsing() !== "") bad.push("沒解鎖卻讀到在用：" + c.vtUsing());
  E.setGong("screen", 1, E.CB); r = c.vtBuyBoard("screen");
  if (!r.ok) bad.push("解鎖失敗：" + JSON.stringify(r));
  if (!has("vt_screen")) bad.push("解鎖後外觀頁（BOARD_THEMES）沒有這一組");
  const n0 = c.BOARD_THEMES.length; c.vtReg(); c.vtReg();
  if (c.BOARD_THEMES.length !== n0) bad.push("重複登記：" + n0 + "→" + c.BOARD_THEMES.length);
  r = c.vtWear("screen");
  if (!r.ok) bad.push("解鎖後應能換上：" + JSON.stringify(r));
  if (c.store.get("boardTheme", "") !== "vt_screen") bad.push("換上後 boardTheme 應是 vt_screen");
  const T = c.boardTheme();
  if (!T || JSON.stringify(T.bg) !== JSON.stringify(E.V("VT_PAL").screen.bg) || T.grid !== E.V("VT_PAL").screen.grid) bad.push("boardTheme() 讀到的不是屏風馬門配色：" + JSON.stringify(T));
  if (c.vtUsing() !== "screen" || c.store.get("vtUse", "") !== "screen") bad.push("換上後讀不到：" + c.vtUsing() + "／" + c.store.get("vtUse", ""));
  if (!String(c.vtVaultHTML("screen")).includes("正在用這組配色")) bad.push("庫房沒寫正在用");
  /* 外觀頁換回別的：庫房跟著不算在用（一致） */
  c.store.set("boardTheme", "wood"); if (c.vtUsing() !== "" || c.store.get("vtUse", "x") !== "") bad.push("外觀頁換掉後庫房還說在用");
  /* 存檔重新載入：已解鎖的照樣登記進 BOARD_THEMES */
  const E2 = load(vault); for (const [k, v] of E.LS) E2.LS.set(k, v); E2.c.vtReg();
  if (!Array.from(E2.c.BOARD_THEMES).some((t) => t[0] === "vt_screen")) bad.push("重新載入後沒登記回外觀頁");
  return bad;
}
function checkCard(vault) {
  const bad = [], E = load(vault), { c } = E;
  E.join("central"); E.setGong("central", 1, 50);
  let r = c.vtBuyCard("central", "central");
  if (r.ok || r.why !== "self") bad.push("不該能指定自己那派：" + JSON.stringify(r));
  if (c.rkBal("central") !== 50) bad.push("指定自己那派被拒時不該扣");
  r = c.vtBuyCard("pawn", "screen");
  if (r.ok) bad.push("不是自己那派的庫房不該能換名帖");
  if (!c.vtVaultHTML("central").includes('data-vt="buyCard"')) bad.push("自己那派庫房沒有換名帖按鈕");
  if (/<option value="central"/.test(c.vtVaultHTML("central"))) bad.push("選單裡有自己那派");
  r = c.vtBuyCard("central", "pawn");
  if (!r.ok) bad.push("換名帖失敗：" + JSON.stringify(r));
  r = c.vtBuyCard("central", "screen");
  if (r.ok || r.why !== "holding") bad.push("一次只能一張：" + JSON.stringify(r));
  /* 名帖只在被拜訪那一派的掌門小卡出現 */
  if (c.jhKickHTML("screen").includes('data-vt="give"')) bad.push("別的派也出現遞上名帖");
  if (!c.jhKickHTML("pawn").includes('data-vt="give"')) bad.push("仙人指路門沒出現遞上名帖");
  if (c.vtGive("screen").ok) bad.push("名帖不是給這一派的卻能遞");
  const g1 = c.vtGive("pawn");
  if (!g1.ok || !g1.first) bad.push("第一次遞上應成功、給印記：" + JSON.stringify(g1));
  if (E.LS.get("m_vtCard") !== "null") bad.push("遞上後名帖沒用掉：" + E.LS.get("m_vtCard"));
  if (c.vtGive("pawn").ok) bad.push("名帖用掉了還能再遞");
  if (c.jhKickHTML("pawn").includes('data-vt="give"')) bad.push("用掉後還有遞上名帖按鈕");
  const S1 = JSON.parse(E.LS.get("m_vtSeal") || "{}"); if (Object.keys(S1).join() !== "pawn") bad.push("印記：" + JSON.stringify(S1));
  /* 再換一張、再拜訪同一派：不重複給印記、句子換一句 */
  c.vtBuyCard("central", "pawn"); const g2 = c.vtGive("pawn");
  if (!g2.ok || g2.first) bad.push("重複拜訪不該再給印記：" + JSON.stringify(g2));
  const S2 = JSON.parse(E.LS.get("m_vtSeal") || "{}"); if (Object.keys(S2).length !== 1 || S2.pawn !== S1.pawn) bad.push("印記被改了：" + JSON.stringify(S2));
  if (c.vtSeals().length !== 1) bad.push("印記數應是 1：" + c.vtSeals().length);
  if (!g1.tip || !g2.tip || g1.tip[0] === g2.tip[0]) bad.push("重複拜訪應換一句");
  if (c.rkBal("central") !== 50 - 2 * E.CC) bad.push("兩張名帖應扣 " + 2 * E.CC + "：身上 " + c.rkBal("central"));
  const H = c.vtVaultHTML("central"); if (!H.includes("已拜訪：") || !H.includes("拜・仙人指路門")) bad.push("庫房沒顯示已拜訪");
  /* 卡片疊字：玩家名、派名、拜上、mf_card 底 */
  const K = c.vtCardHTML("central", "pawn", g1.tip, true);
  if (!K.includes("中炮門 小帥 拜上") || !(g1.tip && K.includes(g1.tip[0]))) bad.push("名帖卡片的字不對");
  if (!VAULT.includes("data/rostermap/mf_card.webp")) bad.push("名帖底不是 mf_card");
  return bad;
}

test("1. 貢獻不夠不能解鎖或換名帖；夠了扣款正確（跨層扣、總帳 spent 跟著多）；花掉以後升階不降", () => {
  assert.ok(MAZE.length >= 30 && MAZE[0] === "07z9m-maze.js", "從 m.html 讀到迷宮檔：" + MAZE.length);
  assert.deepEqual(checkSpend(), []);
});
test("2. 換上配色後讀得到（boardTheme、外觀頁 BOARD_THEMES、vtUse 一致）；沒解鎖不能換", () => {
  assert.deepEqual(checkWear(), []);
});
test("3. 名帖不能指定自己那派；遞上後印記記一次、名帖消耗；重複拜訪不重複給印記、換一句", () => {
  assert.deepEqual(checkCard(), []);
});
test("4. 10 派 × 2 句客座指點都有中英文、不跟升階指點重複；十派配色都有、色碼合法", () => {
  const E = load(), T = E.V("VT_TIPS"), P = E.V("VT_PAL"), RT = E.V("RK_TIPS");
  assert.deepEqual(Object.keys(T).sort(), SIDS.slice().sort());
  assert.deepEqual(Object.keys(P).sort(), SIDS.slice().sort());
  assert.deepEqual(E.c.vtSids().slice().sort(), SIDS.slice().sort(), "十派都有總帳");
  for (const sid of SIDS) {
    assert.equal(T[sid].length, 2, sid + " 兩句");
    for (const [zh, en] of T[sid]) {
      assert.ok(/[一-鿿]/.test(zh) && zh.length >= 15, sid + " 中文：" + zh);
      assert.ok(/^[\x20-\x7e]+$/.test(en) && en.length >= 40, sid + " 英文：" + en);
    }
    const p = P[sid]; assert.ok(p.bg.length === 2 && p.bg.concat([p.grid, p.mv]).every((x) => /^#[0-9A-F]{6}$/.test(x)), sid + " 色碼：" + JSON.stringify(p));
  }
  const all = SIDS.flatMap((s) => T[s].map((x) => x[0])); assert.equal(new Set(all).size, 20, "20 句不重複");
  const rk = new Set(Object.values(RT).flatMap((x) => x.map((y) => y[0]))); assert.ok(all.every((z) => !rk.has(z)), "不跟升階指點重複");
  assert.equal(new Set(SIDS.map((s) => JSON.stringify(P[s]))).size, 10, "十組配色各不相同");
  /* 英文介面：庫房、小卡、名帖卡都是英文 */
  E.join("central"); E.st.lang = "en";
  const h = E.c.vtVaultHTML("central") + E.c.jhKickHTML("central") + E.c.vtCardHTML("central", "pawn", T.pawn[0], true);
  assert.ok(!/[一-鿿]/.test(h.replace(/<span class="vt-stamp"[^<]*<\/span>/g, "")), "英文介面不該有中文：" + (h.match(/[^<>]{0,20}[一-鿿][^<>]{0,20}/) || [""])[0]);
});
test("〔混合〕5. 現有開放入口沒被鎖：載入前後同一個函式；沒有名帖時掌門小卡原本那一段照樣在；按鈕都有 aria-label", () => {
  const E = load(), { c } = E;
  for (const k of Object.keys(E.before)) assert.equal(c[k], E.before[k], k + " 不該被這一檔換掉");
  assert.equal(typeof c.jhMzHall, "function", "迷宮入口函式還在");
  assert.ok(!/(JhHall|jhMzHall|jhSheet|zmStart|jhMzPick|jhMzSave|jhMzUseHint)\s*=/.test(VAULT), "原始碼沒有改寫這幾個入口");
  /* 沒有名帖、沒拜師：每一派掌門小卡原本那一段（踢館等）都照樣在，只多庫房入口、沒有遞名帖 */
  for (const sid of SIDS) {
    E.kickCalls.length = 0; const h = c.jhKickHTML(sid);
    assert.equal(E.kickCalls.length, 1, sid + " 原本那一段有叫到"); assert.ok(h.endsWith("<kick>"), sid + " 原本那一段在");
    assert.ok(h.includes('data-vt="open"') && !h.includes('data-vt="give"'), sid + " 只多庫房入口");
  }
  /* 位置：接在 07z9r 門派貢獻那一段正後面；只包一次 */
  const h = c.jhKickHTML("central"), a = h.indexOf("rk-line"), b = h.indexOf("vt-line"), k = h.indexOf("<kick>");
  assert.ok(a >= 0 && b > a && k > b, "順序：門派貢獻→庫房→原本那一段");
  assert.equal(c.jhKickHTML.vt, 1); assert.equal(c.jhKickBind.vt, 1);
  const WRAP = VAULT.slice(VAULT.indexOf("try{if(typeof jhKickHTML"));
  vm.runInContext(WRAP, c); assert.equal((c.jhKickHTML("central").match(/vt-line/g) || []).length, 1, "再跑一次包一層也只有一份");
  /* aria-label：每一顆按鈕、下拉選單都有 */
  E.join("central"); E.setGong("central", 1, 9); c.vtBuyCard("central", "pawn");
  const all = c.vtVaultHTML("central") + c.vtVaultHTML("screen") + c.jhKickHTML("pawn") + c.vtCardHTML("central", "pawn", ["甲", "a"], true);
  const btn = all.match(/<(button|select)\b[^>]*>/g) || [];
  assert.ok(btn.length >= 4, "有按鈕"); for (const x of btn) assert.ok(/aria-label="[^"]+"/.test(x), "缺 aria-label：" + x);
  /* 存檔鍵跟旅程走 */
  const K = new Set(Array.from(c.JOURNEY_KEYS)); for (const s of ["m_vtOwn", "m_vtUse", "m_vtSeal", "m_vtCard", "m_vtTip"]) assert.ok(K.has(s) && c.JK.has(s), s + " 跟旅程走");
});
test("〔混合〕07z9s-vault.js：LF、沒有控制字元、沒有 // 註解、函式都用 vt 字首；m.html 排在 07z9r-rank.js 之後；收藏品櫃照 W87 第三層 10 件", () => {
  assert.ok(!VAULT.includes("\r"), "LF");
  assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(VAULT), "沒有控制字元");
  assert.ok(!/(^|[^:"'`])\/\/(?!#)/m.test(VAULT.replace(/https?:\/\//g, "")), "沒有 // 註解");
  const names = [...VAULT.matchAll(/^(?:function|const|let)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  assert.ok(names.length > 10 && names.every((n) => /^(vt|VT_)/.test(n)), "頂層名稱都 vt 字首：" + names.filter((n) => !/^(vt|VT_)/.test(n)));
  const lines = HTML.split("\n").map((l) => l.trim()), at = (f) => lines.indexOf("//#include m/" + f);
  assert.ok(at("07z9s-vault.js") > at("07z9r-rank.js") && at("07z9r-rank.js") > 0, "排在 07z9r-rank.js 之後");
  assert.ok(at("07z9p-mazeprize.js") > 0 && at("07z9p-mazeprize.js") < at("07z9s-vault.js"), "排在 07z9p 之後");
  const E = load(), R = E.c.vtRelics("pawn");
  assert.equal(R.length, 10, "第三層收藏品 10 件"); assert.equal(R[0].sid, "pawn", "這一派的排第一");
  const H = E.c.vtVaultHTML("pawn"); assert.equal((H.match(/vt-c off/g) || []).length, 10, "沒拿到的都是剪影"); assert.ok(H.includes("第三層迷宮取得"));
  E.LS.set("m_" + E.V('jhMzLvN("pawn",3).key'), JSON.stringify({ relic: 1 }));
  const H2 = E.c.vtVaultHTML("pawn"); assert.equal((H2.match(/vt-c off/g) || []).length, 9, "拿到的亮起來"); assert.ok(H2.includes("聽泉石座"));
});

/* ---- 改壞驗證 ---- */
const MUT = [
  ["扣款忘了扣", "o.gong=g-a;left-=a;", "left-=a;", checkSpend],
  ["可以拜訪自己那派", "if(to===from)return{ok:false,why:\"self\"};", "", checkCard],
  ["印記重複給", "first=!(sid in S);", "first=true;S[sid+\"_\"+vtNow()+Math.random()]=1;", checkCard],
  ["沒解鎖也能換上", "if(!vtOwned(sid))return{ok:false,why:\"locked\"};", "", checkWear],
  ["名帖沒用掉", "try{store.set(\"vtCard\",null)}catch(e){}", "", checkCard],
];
test("6. 改壞驗證：每一種改壞都讓對應的檢查失敗；沒改壞的對照組都通過", () => {
  for (const chk of [checkSpend, checkWear, checkCard]) {
    const p = chk(VAULT); console.log(`對照組 ${chk.name}：不符合 ${p.length} 處`); assert.deepEqual(p, [], "對照組 " + chk.name);
  }
  for (const [nm, a, b, chk] of MUT) {
    assert.equal(VAULT.split(a).length, 2, nm + "：原始碼找得到唯一一處 " + a);
    const bad = VAULT.replace(a, b); assert.notEqual(bad, VAULT, nm + "：改壞有套上");
    let p; try { p = chk(bad) } catch (e) { p = ["跑到一半出錯：" + e.message] }   /* 改壞讓流程中途出錯也算抓到 */
    console.log(`改壞「${nm}」（${JSON.stringify(a).slice(0, 50)} → ${JSON.stringify(b).slice(0, 40)}）→ ${chk.name} 抓到 ${p.length} 處：${p.slice(0, 2).join("；")}`);
    assert.ok(p.length > 0, nm + " 應該被 " + chk.name + " 抓到");
  }
});
