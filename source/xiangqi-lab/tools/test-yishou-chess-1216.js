/* 一手千秋改版（12/16，設計稿「一手千秋改版_象棋玩法_設計稿_20261216」，開發者選「照設計稿做」）：三關改成真的下象棋，m/07g3-yishou.js。
   用真的 core.js 走子、真的 07-legend.js relay（jStepsB2）、真的 07g3 程式在 vm 跑；電腦用假的（照規則挑一步）：
   ① 局面合法：長坂、赤壁甲乙、定軍山（含鏡像）每個局面棋子都在合法的格、數量不超過、沒有王見王、開局沒被將、示範那一步合法、要盯的子在對的格。
   ② 赤壁兩條正解：窮舉（不靠引擎）每個局面「三手內一定殺」的第一手正好兩個、而且三手以內沒有更快的殺；兩條解照劇本走每一手都合法、
      紅方第二、三手都是唯一能在剩下步數內殺的著法（第一手由「正好兩個」那一條管）、最後是將死；一條俥在左翼將死、一條在右翼；示範那一步不是正解。
   ③ 真的 relay 跑：赤壁走第二條（alts）也算對、告訴呼叫端是右翼；長坂馬過河、俥被吃都重來，撐滿步數記下俥在哪半盤；定軍山吃到車就過、步數用完重來。
   ④ 跨關接上：長坂左／右 → 赤壁甲／乙局面；赤壁左／右翼 → 定軍山鏡像／原局面；沒打前一關用預設局面。
   ⑤ 不寫戰役進度、修為：07g3 不出現 battleMark、battleSeals、xpAdd、addXP、localStorage、store.set、rankAdd、cloud 這些字；紀錄只放 sessionStorage。
   ⑥ 改壞驗證：拿掉 07-legend 的 alts、定軍山的鏡像、長坂的過河判定、赤壁哪一翼的判定，各自要被抓到。
   ⑧ 長坂換過子（ctr）重新整理後戰報照樣對（#800 第三輪審查）；改壞驗證一種。
   ⑦ 長坂換子照 #798（#800 審查兩輪）：你先吃、對方同格吃俥（mp），或對方先吃俥、你同格吃回（xp），都比分值；只換回小子＝丟子；接續帶得過去；改壞驗證四種。
   ⑨ #803 改的文字（赤壁承接、長坂打完那一行、「前往赤壁」按鈕）中英文、換子／沒換子都驗；改壞驗證三種（12/17 W346）。
   ⑩ jLevel 頂欄只有一段不寫「第 1／1 步」（12/17 W346）。⑦c、⑦e 的吃回改成合法的傌 c2b4，並用 core.js 核對合法（原本炮 b1b4 沒有砲架）。
   用法 node source/run-tests.js test-yishou-chess-1216.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "..");
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(ROOT, "core.js")].find((f) => fs.existsSync(f));
const XQ = require(CORE);
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const LEG = M("07-legend.js"), YSRC = M("07g3-yishou.js");
const cut = (s, a, b, keepEnd) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, keepEnd ? j + b.length : j) };
const RET = "return{judge,audit,simul,arrange,relay,duet,tapPt,place,grad}}";
const legSrc = (L) => [cut(L, "const B2_CN=", "\n"), cut(L, "function jStepsB2(X){", RET, 1), cut(L, "function lvBoard(", "\n/* ")].join("\n");
const tick = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 1)) };
const NAMES = "ysFenBd,ysMirFen,ysMirSq,ysMirU,ysHalf,ysCsOf,ysDjOf,ysCsWing,ysCbWatch,ysDjWatch,ysSetup,ysGame,YS_CB,YS_CS,YS_DJ,YS_LV";
const loadYs = (src) => { const c = { window: { XQCore: XQ }, Math, JSON, String }; vm.createContext(c); vm.runInContext(src + ";this.F={" + NAMES + "}", c); return c.F };

/* ---------- 規則小工具（不靠引擎） ---------- */
const other = (s) => (s === "r" ? "b" : "r");
function mateIn(b, side, n) {
  for (const [f, t] of XQ.legal(b, side)) {
    const nb = XQ.make(b, f, t), R = XQ.legal(nb, other(side));
    if (!R.length) return true; if (n <= 1) continue;
    let all = true; for (const [f2, t2] of R) if (!mateIn(XQ.make(nb, f2, t2), side, n - 1)) { all = false; break }
    if (all) return true;
  }
  return false;
}
function mateFirst(b, side, n) {
  const out = [];
  for (const [f, t] of XQ.legal(b, side)) {
    const nb = XQ.make(b, f, t), R = XQ.legal(nb, other(side));
    if (!R.length) { out.push(XQ.iccs(f, t)); continue } if (n <= 1) continue;
    let all = true; for (const [f2, t2] of R) if (!mateIn(XQ.make(nb, f2, t2), side, n - 1)) { all = false; break }
    if (all) out.push(XQ.iccs(f, t));
  }
  return out;
}
const sq = (u) => [XQ.parseSq(u.slice(0, 2)), XQ.parseSq(u.slice(2, 4))];
const LIMIT = { k: 1, a: 2, b: 2, r: 2, n: 2, c: 2, p: 5 };
const RED_A = ["d0", "f0", "e1", "d2", "f2"], RED_B = ["c0", "g0", "a2", "e2", "i2", "c4", "g4"], RED_K = ["d0", "e0", "f0", "d1", "e1", "f1", "d2", "e2", "f2"];
const flipSq = (s) => s[0] + (9 - +s[1]);
function posProblems(fen, tag) {
  const bad = [], b = XQ.parseFen(fen), cnt = {};
  for (let i = 0; i < 90; i++) {
    const p = b[i]; if (!p) continue; cnt[p] = (cnt[p] || 0) + 1;
    const red = p === p.toUpperCase(), s = "abcdefghi"[i % 9] + (9 - Math.floor(i / 9)), own = red ? s : flipSq(s), k = p.toLowerCase(), rk = +own[1];
    if (k === "k" && !RED_K.includes(own)) bad.push(`${tag}：${p} 不在九宮（${s}）`);
    if (k === "a" && !RED_A.includes(own)) bad.push(`${tag}：${p} 不在士的格（${s}）`);
    if (k === "b" && !RED_B.includes(own)) bad.push(`${tag}：${p} 不在象的格（${s}）`);
    if (k === "p" && (rk < 3 || (rk <= 4 && "bdfh".includes(own[0])))) bad.push(`${tag}：${p} 不可能在 ${s}`);
  }
  for (const p in cnt) if (cnt[p] > LIMIT[p.toLowerCase()]) bad.push(`${tag}：${p} 有 ${cnt[p]} 個`);
  if (cnt.k !== 1 || cnt.K !== 1) bad.push(`${tag}：將帥各要一個`);
  if (XQ.inCheck(b, "b")) bad.push(`${tag}：紅先走，黑方卻已經被將（含王見王）`);
  if (XQ.inCheck(b, "r")) bad.push(`${tag}：開局紅方就被將`);
  if (!XQ.legal(b, "r").length) bad.push(`${tag}：紅方沒棋可走`);
  return bad;
}
function chibiProblems(F, full) {
  const bad = [];
  F.YS_CS.forEach((P, k) => {
    const b = XQ.parseFen(P.fen), L = P.lines, tag = "赤壁" + "甲乙"[k];
    if (!Array.isArray(L) || L.length !== 2) { bad.push(tag + "：要正好兩條解"); return }
    if (F.ysCsWing(L[0]) !== 0 || F.ysCsWing(L[1]) !== 1) bad.push(`${tag}：第一條要在左翼將死、第二條在右翼（實得 ${F.ysCsWing(L[0])}、${F.ysCsWing(L[1])}）`);
    for (const line of L) {
      let x = b; if (line.length !== 5) { bad.push(tag + "：每條解要 5 手（紅三手、黑兩手）"); continue }
      for (let j = 0; j < 5; j++) {
        const side = j % 2 ? "b" : "r", [f, t] = sq(line[j]);
        if (!XQ.legal(x, side).some(([a, c]) => a === f && c === t)) { bad.push(`${tag} ${line.join(" ")}：第 ${j + 1} 手 ${line[j]} 不合法`); break }
        if (side === "r" && full && j > 0) { const left = 3 - j / 2, M = mateFirst(x, "r", left); if (M.length !== 1 || !M.includes(line[j])) bad.push(`${tag} ${line.join(" ")}：第 ${j + 1} 手要是唯一能在 ${left} 手內殺的著法（實得 ${M.join(",")}）`) }
        x = XQ.make(x, f, t);
      }
      if (XQ.legal(x, "b").length || !XQ.inCheck(x, "b")) bad.push(`${tag} ${line.join(" ")}：最後要將死`);
    }
    if (full) {
      const M3 = mateFirst(b, "r", 3).sort(), want = [L[0][0], L[1][0]].sort();
      if (JSON.stringify(M3) !== JSON.stringify(want)) bad.push(`${tag}：三手內一定殺的第一手要正好是 ${want}，實得 ${M3}`);
      if (mateFirst(b, "r", 2).length) bad.push(`${tag}：不能有兩手以內的殺`);
    }
    if (L.some((l) => l[0] === P.demo)) bad.push(`${tag}：示範那一步不能是正解`);
  });
  return bad;
}

test("① 三關的局面都合法（含鏡像），示範那一步合法，要盯的子在對的格", () => {
  const F = loadYs(YSRC), bad = [];
  const all = [["長坂", F.YS_CB.fen, F.YS_CB.demo], ...F.YS_CS.map((P, k) => ["赤壁" + "甲乙"[k], P.fen, P.demo]), ["定軍山（右）", F.ysDjOf(1).fen, F.ysDjOf(1).demo], ["定軍山（左，鏡像）", F.ysDjOf(0).fen, F.ysDjOf(0).demo]];
  for (const [tag, fen, demo] of all) {
    bad.push(...posProblems(fen, tag));
    const b = XQ.parseFen(fen), [f, t] = sq(demo); if (!XQ.legal(b, "r").some(([a, c]) => a === f && c === t)) bad.push(`${tag}：示範 ${demo} 不合法`);
  }
  const cb = XQ.parseFen(F.YS_CB.fen); if (cb[XQ.parseSq(F.YS_CB.rook)] !== "R" || cb[XQ.parseSq(F.YS_CB.horse)] !== "n") bad.push("長坂：rook 要是紅俥、horse 要是黑馬");
  for (const w of [0, 1]) { const D = F.ysDjOf(w), b = XQ.parseFen(D.fen); if (b[XQ.parseSq(D.tgt)] !== "r") bad.push(`定軍山 wing=${w}：目標格 ${D.tgt} 要是黑車`); if (b.filter((p) => p === "r").length !== 1) bad.push("定軍山：黑車只能一輛（不會認錯夏侯淵）") }
  /* 定軍山：棄馬是必要的——兩手內一定吃到車的第一手只有棄子那一手，而且一手吃不到 */
  for (const w of [0, 1]) { const D = F.ysDjOf(w), b = XQ.parseFen(D.fen), tg = XQ.parseSq(D.tgt);
    if (XQ.legal(b, "r").some(([, t]) => t === tg)) bad.push("定軍山：第一手就吃得到車＝太簡單");
    const two = XQ.legal(b, "r").filter(([f, t]) => { const nb = XQ.make(b, f, t), R = XQ.legal(nb, "b"); return R.length && R.every(([f2, t2]) => { const nt = f2 === tg ? t2 : tg, x = XQ.make(nb, f2, t2); return XQ.legal(x, "r").some(([, t3]) => t3 === nt) || XQ.legal(x, "r").some(([a, c]) => !XQ.legal(XQ.make(x, a, c), "b").length) }) });
    if (two.length !== 1) bad.push(`定軍山 wing=${w}：兩手內一定吃到車的第一手要只有一個，實得 ${two.length}`);
    else { const [f, t] = two[0], nb = XQ.make(b, f, t); if (b[f] === "R" || !XQ.legal(nb, "b").some(([a, c]) => a === tg && c === t)) bad.push("定軍山：那一手要是棄子（不是俥、落在車吃得到的格）") } }
  assert.deepEqual(bad, []);
});

test("② 赤壁：每個局面正好兩條三步殺（左翼、右翼），第二、三手唯一、最後將死（窮舉，不靠引擎）", () => {
  assert.deepEqual(chibiProblems(loadYs(YSRC), true), []);
});

/* ---------- ③ 真的 relay 跑 ---------- */
function rig(o) {
  const els = {}, ctx = { board: null, tap: null, acts: null, fail: null, miss: 0 };
  const el = (q) => els[q] || (els[q] = { textContent: "", innerHTML: "", insertAdjacentHTML() { } });
  const x = vm.createContext({
    window: { XQCore: XQ }, console, Object, Array, JSON, Math, String, Promise, Set, Map, isFinite,
    setTimeout: (f) => setTimeout(f, 0), esc: (s) => String(s), vibrate() { }, actionBar: (box, items) => { ctx.acts = items },
    b2Eng: async (b, turn) => { const L = XQ.legal(b, turn); if (!L.length) return null; const q = (o.opp && o.opp(b, L)) || L[0]; return { f: q[0], t: q[1] } },
    XQEngine: { search: async () => ({ nopv: true, lines: [] }) }, b2EvalBar: () => ""
  });
  vm.runInContext((o.leg || legSrc(LEG)) + "\n" + (o.ys || YSRC) + ";this.F={" + NAMES + "}", x);
  const v = { isConnected: true, querySelector: (q) => el(q) };
  const X = { v, bd: { draw: (b, op) => { ctx.board = b; ctx.opts = op } }, boardPage() { }, stop() { }, next: () => { ctx.next = true }, failCard: (m) => { ctx.fail = m },
    miss() { ctx.miss++ }, useHint() { }, setTap: (f) => { ctx.tap = f }, siSet() { }, siGet: () => null };
  ctx.F = x.F; ctx.res = {};
  ctx.G = x.F.ysGame(o.i, o.set, false, XQ, ctx.res);
  ctx.run = () => vm.runInContext("jStepsB2", x)(X).relay(ctx.G.steps[0]);
  ctx.stat = () => el("#stat").textContent;
  ctx.play = async (u) => { assert.ok(ctx.tap, "輪到你走時要能點"); const [f, t] = sq(u); ctx.tap(f); ctx.tap(t); await tick() };
  return ctx;
}
async function chibiProblemsRelay(ys) {
  const bad = [];
  for (const k of [0, 1]) for (const which of [0, 1]) {
    const F = loadYs(ys), set = F.ysSetup(1, k, null, 1), c = rig({ i: 1, set, ys }), line = set.lines[which];
    c.run(); await tick();
    const [df, dt] = sq(set.demo); c.tap(df); c.tap(dt); await tick();
    if (c.miss !== 1) bad.push(`赤壁${"甲乙"[k]}：走示範那一步要記一次失誤`);
    for (let j = 0; j < 5; j += 2) await c.play(line[j]);
    if (!c.acts || c.acts[0][0] !== "next") bad.push(`赤壁${"甲乙"[k]} 第 ${which + 1} 條：走完要出「繼續」（實得 ${c.stat()}）`);
    if (c.res.wing !== which) bad.push(`赤壁${"甲乙"[k]} 第 ${which + 1} 條：要回報 wing=${which}，實得 ${c.res.wing}`);
  }
  return bad;
}
test("③ 赤壁在真的 relay 跑：兩條解都算對（第二條走 alts），回報哪一翼；示範那一步算走錯", async () => {
  assert.deepEqual(await chibiProblemsRelay(YSRC), []);
});

/* 長坂：電腦照劇本走（hunt＝把馬往河對岸跳；eat＝能吃俥就吃）；玩家照劇本走 */
async function changban(ys, mode) {
  const F = loadYs(ys), set = F.ysSetup(0, null, null, 0);   /* 聽書：6 步 */
  const horse = () => c.res.W.S.k, rook = () => c.res.W.S.r;
  const opp = (b, L) => {
    if (mode === "eat") { const e = L.find(([, t]) => t === rook()); if (e) return e }
    if (mode === "hunt") { const h = L.filter(([f]) => f === horse()).sort((a, z) => z[1] - a[1])[0]; if (h) return h }
    return L.find(([f]) => b[f] !== "n" && !b[L[0][1]]) || L.find(([f]) => b[f] !== "n") || L[0];
  };
  const c = rig({ i: 0, set, ys, opp }); c.run(); await tick();
  const myMove = async () => { const L = XQ.legal(c.board, "r"); let q;
    if (mode === "eat") q = L.find(([f, t]) => f === rook() && XQ.legal(XQ.make(c.board, f, t), "b").some(([, z]) => z === t));
    if (!q && mode === "hold") q = L.find(([f, t]) => c.board[f] === "P" || (c.board[f] === "A")) || L.find(([f]) => f !== rook());
    if (!q) q = L.find(([f]) => f !== rook()) || L[0];
    c.tap(q[0]); c.tap(q[1]); await tick() };
  for (let n = 0; n < set.n && !c.fail && !(c.acts && c.acts[0][0] === "next"); n++) await myMove();
  return c;
}
test("③ 長坂在真的 relay 跑：馬過河、俥被吃都重來；撐滿步數記下俥在哪半盤", async () => {
  const h = await changban(YSRC, "hunt"); assert.match(h.fail || "", /馬過河/);
  const e = await changban(YSRC, "eat"); assert.match(e.fail || "", /俥被吃/);
  const k = await changban(YSRC, "hold"); assert.equal(k.fail, null, String(k.fail)); assert.match(k.stat(), /撐住了！俥停在左半盤/); assert.equal(k.res.W.S.side, 0);
  assert.ok((k.opts.hint || []).includes(k.res.W.S.k), "要盯的馬一直用藍框標出來");
});
async function dingjun(ys, wing, take) {
  const F = loadYs(ys), set = F.ysSetup(2, null, wing, 4), c = rig({ i: 2, set, ys, opp: (b, L) => L.find(([f, t]) => f === c.res.W.S.t && b[t]) || L.find(([f]) => f !== c.res.W.S.t) || L[0] });
  c.run(); await tick();
  const sac = wing === 0 ? F.ysMirU("h5g7") : "h5g7";
  if (take) { await c.play(sac); const tg = c.res.W.S.t, q = XQ.legal(c.board, "r").find(([, t]) => t === tg); c.tap(q[0]); c.tap(q[1]); await tick() }
  else for (let n = 0; n < set.n && !c.fail; n++) { const q = XQ.legal(c.board, "r").find(([f, t]) => !c.board[t] && c.board[f] === "P") || XQ.legal(c.board, "r").find(([f, t]) => !c.board[t]); c.tap(q[0]); c.tap(q[1]); await tick() }
  return c;
}
test("③ 定軍山在真的 relay 跑：棄馬引車、俥吃車就過；步數用完重來", async () => {
  for (const w of [0, 1]) {
    const a = await dingjun(YSRC, w, true); assert.equal(a.fail, null, String(a.fail)); assert.match(a.stat(), /第 2 步吃下夏侯淵的車/); assert.equal(a.res.W.S.why, "took");
    const b = await dingjun(YSRC, w, false); assert.match(b.fail || "", /步內沒吃到夏侯淵的車/);
  }
});

/* ---------- ④ 跨關接上 ---------- */
function linkProblems(F) {
  const bad = [];
  if (F.ysSetup(1, 0, null, 2).fen !== F.YS_CS[0].fen || F.ysSetup(1, 1, null, 2).fen !== F.YS_CS[1].fen) bad.push("長坂俥停左半盤要接赤壁甲、右半盤接赤壁乙");
  if (F.ysSetup(1, null, null, 2).fen !== F.YS_CS[0].fen) bad.push("沒打長坂要用赤壁甲（預設）");
  if (F.YS_CS[0].fen === F.YS_CS[1].fen) bad.push("赤壁甲乙要是兩個不同的局面");
  const d0 = F.ysSetup(2, null, 0, 2), d1 = F.ysSetup(2, null, 1, 2), dn = F.ysSetup(2, null, null, 2);
  if (d1.fen !== F.YS_DJ.fen || d1.tgt !== F.YS_DJ.tgt) bad.push("赤壁右翼要接定軍山原局面（俥埋伏在右）");
  if (d0.fen !== F.ysMirFen(F.YS_DJ.fen) || d0.tgt !== F.ysMirSq(F.YS_DJ.tgt) || d0.fen === d1.fen) bad.push("赤壁左翼要接定軍山鏡像局面（俥埋伏在左）");
  if (dn.fen !== d1.fen) bad.push("沒打赤壁要用定軍山預設局面");
  const R0 = XQ.parseFen(d0.fen).findIndex((p) => p === "R"), R1 = XQ.parseFen(d1.fen).findIndex((p) => p === "R");
  if (!(R0 % 9 < 4 && R1 % 9 > 4)) bad.push("定軍山：左翼局面黃忠的俥要在左半盤、右翼在右半盤");
  if (F.ysCsWing(["a0a1", "a9d9"]) !== 0 || F.ysCsWing(["a0a1", "a9g9"]) !== 1) bad.push("赤壁：俥在 d 路將死算左翼、g 路算右翼");
  for (let lv = 0; lv < 5; lv++) { const s0 = F.ysSetup(0, null, null, lv), s2 = F.ysSetup(2, null, 1, lv); if (!(s0.n >= 6 && s0.n <= 15 && s0.ai >= 1 && s2.n >= 3 && s2.ai >= 1)) bad.push("難度表超出範圍：" + lv) }
  if (!(F.ysSetup(0, null, null, 4).n > F.ysSetup(0, null, null, 0).n && F.ysSetup(2, null, 1, 4).n < F.ysSetup(2, null, 1, 0).n)) bad.push("長坂越難步數越多、定軍山越難步數越少");
  return bad;
}
test("④ 跨關接上：長坂左右 → 赤壁甲乙；赤壁左右翼 → 定軍山鏡像／原局面；沒打前一關用預設", () => {
  assert.deepEqual(linkProblems(loadYs(YSRC)), []);
});

test("〔原始碼〕⑤ 試玩不寫戰役進度、修為、排位、雲端；紀錄只放 sessionStorage", () => {
  for (const w of ["battleMark", "battleSeals", "xpAdd", "addXP", "localStorage", "store.set", "rankAdd", "cloudPush", "saveNow"]) assert.ok(!YSRC.includes(w), "07g3 出現 " + w);
  assert.ok(YSRC.includes('sessionStorage.setItem("ysTrial"'), "紀錄只放 sessionStorage");
  assert.ok(YSRC.includes('rk:"jRunE"') && YSRC.includes('jRunSet(null,"jRunE")'), "棋局進度用 jRunE（不進接續小卡），每次開打前清掉");
});

test("⑥ 改壞驗證：拿掉 alts、鏡像、過河判定、哪一翼的判定，各自要被抓到", async () => {
  const swap = (s, a, b, nm) => { assert.equal(s.split(a).length, 2, nm + "：改前的寫法要剛好出現一次"); return s.replace(a, b) };
  /* a. 07-legend 拿掉 alts：第二條解變成走錯 */
  const legNoAlt = swap(LEG, "if(alt)sol=alt", "", "alts");
  { const F = loadYs(YSRC), set = F.ysSetup(1, 0, null, 1), c = rig({ i: 1, set, leg: legSrc(legNoAlt) }); c.run(); await tick(); await c.play(set.lines[1][0]);
    assert.ok(c.miss > 0 && c.res.wing == null, "拿掉 alts 卻沒抓到"); }
  /* b. 定軍山拿掉鏡像 */
  assert.ok(linkProblems(loadYs(swap(YSRC, "const m=wing===0;", "const m=false;", "鏡像"))).length > 0, "拿掉鏡像卻沒抓到");
  /* c. 長坂拿掉過河判定 */
  { const c = await changban(swap(YSRC, "if(ysRank(S.k)<=4)fin(\"lose\",\"horse\")", "", "過河"), "hunt"); assert.ok(!/馬過河/.test(c.fail || ""), "拿掉過河判定，馬過河照樣重來＝沒改到"); }
  /* d. 赤壁哪一翼的判定反過來 */
  assert.ok(chibiProblems(loadYs(swap(YSRC, "indexOf(u[2]);return c<4?0:c>4?1:null}", "indexOf(u[2]);return c<4?1:c>4?0:null}", "哪一翼")), false).length > 0, "哪一翼反過來卻沒抓到");
  /* 對照組：原版照樣全過 */
  assert.deepEqual(linkProblems(loadYs(YSRC)), []); assert.deepEqual(chibiProblems(loadYs(YSRC), false), []);
});

/* ⑦ #800 審查兩輪（iMac Claude 2，12/16）：長坂換子照 #798——兩個方向（對方吃俥你同格吃回＝xp；你先吃、對方同格吃俥＝mp），都比分值。
   用長坂真的開局盤面（ysFenBd），直接餵 ysCbWatch 走子事件（照 parseSq 的格號），不靠電腦。 */
/* 盤面 b0 走完 ms（紅先、輪流），再看紅方走 u 合不合法（core.js 的 legal，不靠 07g3） */
function legalAfter(b0, ms, u) {
  let b = b0.slice(), side = "r";
  for (const m of ms.split(" ").filter(Boolean)) { const [f, t] = sq(m); if (!XQ.legal(b, side).some(([a, c]) => a === f && c === t)) return false; b = XQ.make(b, f, t); side = other(side) }
  const [f, t] = sq(u); return side === "r" && XQ.legal(b, "r").some(([a, c]) => a === f && c === t);
}
function tradeProblems(F) {
  const bad = [], P = (s) => XQ.parseSq(s), msg = () => "", bd = F.ysFenBd(F.YS_CB.fen);
  const mk = (n = 12) => { const W = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), bd, n, msg }); W.init(0); return W };
  const play = (W, ms) => { let E = null; ms.split(" ").forEach((u, k) => { E = W.feed({ t: "move", f: P(u.slice(0, 2)), to: P(u.slice(2)), mine: k % 2 === 0 }) || E }); return E };
  /* a. 你先吃（mp）：俥吃車、對方馬同格吃回俥＝9 換 9，算換子（第二輪審查重現步） */
  { const W = mk(); const E = play(W, "e0e1 b9c7 e1e0 a9a5 e0e1 a5b5 b4b5 c7b5");
    if (E) bad.push("俥換車（你先吃、對方同格吃回）要算換子：" + E.why); if (!W.S.tr || W.S.r !== -1) bad.push("換子後俥不在盤上、記成換掉的");
    if (W.S.side !== 0) bad.push("換子後半盤照換子前（左）");
    const E2 = play(W, "e1e0"); if (E2) bad.push("換子之後繼續走不能判輸"); }
  /* b. 你先吃馬（4 分）、對方車同格吃俥，你再吃回車：#798 只算 4 分＝丟子 */
  { const W = mk(); const E = play(W, "e0e1 b9c7 e1e0 a9a5 e0e1 c7b5 b4b5 a5b5");
    if (!E || E.why !== "rook") bad.push("俥吃馬、車同格吃俥：只換回 4 分，要判丟子（" + (E && E.why) + "）"); }
  /* c. 對方車吃俥（xp），你下一手同格吃回＝換子；沒吃回＝丟子 */
  { const W = mk(); const E = play(W, "e0e1 a9a4 e1e0 a4b4"); if (E) bad.push("車吃俥當下要等你吃回：" + E.why);
    const E2 = W.feed({ t: "move", f: P("e1"), to: P("e0"), mine: true }); if (!E2 || E2.why !== "rook") bad.push("車吃俥、你下一手沒吃回要判丟子"); }
  /* 12/17 W346：原本放炮在 b1 走 b1b4 吃回，中間沒有砲架＝不合法；改放傌在 c2，c2b4 是合法的吃回（legalAfter 實際核對） */
  { const bd2 = bd.slice(); bd2[P("c2")] = "N"; const W = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), bd: bd2, n: 12, msg }); W.init(0);
    if (!legalAfter(bd2, "e0e1 a9a4 e1e0 a4b4", "c2b4")) bad.push("測試本身：傌 c2b4 吃回要是合法著法");
    const E = play(W, "e0e1 a9a4 e1e0 a4b4 c2b4"); if (E) bad.push("車吃俥、你傌同格吃回車＝換子：" + E.why);
    if (!W.S.tr) bad.push("xp 方向換子要記成換掉的"); }
  /* d. 馬、炮吃俥（分值比俥低），沒有先手可抵＝馬上丟子 */
  { const W = mk(); const E = play(W, "e0e1 h7h4 e1e0 h4b4"); if (!E || E.why !== "rook") bad.push("炮吃俥要馬上判丟子"); }
  /* e. 接續：車吃俥之後存檔、讀檔，下一手沒吃回照樣判丟子；吃回照樣換子 */
  for (const back of [false, true]) {
    const W = mk(); play(W, "e0e1 a9a4 e1e0 a4b4"); const s = JSON.parse(JSON.stringify(W.save())); if (back) s.bd[P("c2")] = "N";   /* 吃回的傌放在讀檔前的盤面上（#803 審查：讀檔後再改沒作用）；12/17 W346：原本炮 b1b4 沒有砲架不合法，改傌 c2b4 */
    if (back && !legalAfter(s.bd, "", "c2b4")) bad.push("測試本身：讀檔後傌 c2b4 吃回要是合法著法");
    const W2 = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), bd, n: 12, msg }); W2.load(s); W2.init(3);
    const E = W2.feed({ t: "move", f: P(back ? "c2" : "e0"), to: P(back ? "b4" : "e1"), mine: true });
    if (back ? !!E : !(E && E.why === "rook")) bad.push("讀檔後" + (back ? "吃回要算換子" : "沒吃回要判丟子"));
    if (back && !W2.S.tr) bad.push("讀檔後吃回換子要記成換掉的（tr）");
    if (!back) { const W3 = mk(); play(W3, "e0e1 b9c7 e1e0 a9a5 e0e1 a5b5 b4b5 c7b5"); const s3 = JSON.parse(JSON.stringify(W3.save())), W4 = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), bd, n: 12, msg }); W4.load(s3); W4.init(4); if (!W4.S.tr) bad.push("換過子再存讀檔，tr 要帶得過去") }
  }
  /* f. 換子後撐滿步數照樣過關，記成換掉的 */
  { const W = mk(8); play(W, "e0e1 b9c7 e1e0 a9a5 e0e1 a5b5 b4b5 c7b5 e1e0 i9i8 e0e1 i8i9 e1e0 i9i8 e0e1"); const E = W.due();
    if (!E || E.end !== "win" || !E.tr) bad.push("換子後撐滿步數要過關、tr=1"); }
  return bad;
}
test("⑦ 長坂換子照 #798：你先吃或對方先吃都算、都比分值；只換回小子算丟子；接續帶得過去", () => {
  const F = loadYs(YSRC);
  assert.deepEqual(tradeProblems(F), []);
  const B = F.ysFenBd(F.YS_CB.fen); assert.equal(B[XQ.parseSq("a9")], "r"); assert.equal(B[XQ.parseSq("b4")], "R"); assert.equal(B.filter(Boolean).length, 15, "開局盤面 15 子");
});
test("⑦ 改壞驗證：拿掉 mp 方向、拿掉 xp 方向、不比分值、存檔不帶 xp，各自要被抓到", () => {
  const swap = (s, a, b, nm) => { assert.equal(s.split(a).length, 2, nm + "：改前的寫法要剛好出現一次"); return s.replace(a, b) };
  const M = [
    ["mp 方向", "if(S.mp&&ev.to===S.mp.s){", "if(false){"],
    ["xp 方向", "else if(val(pc)>=RV)S.xp=ev.to;else", "else"],
    ["不比分值", "S.xc+=Math.min(RV,S.mp.v)", "S.xc+=RV"],
    ["存檔不帶 xp", "S.xp=P.xp==null?-1:P.xp;", ""],
    ["讀檔不帶 tr", "S.tr=P.tr?1:0;", ""],
  ];
  for (const [nm, a, b] of M) { const bad = tradeProblems(loadYs(swap(YSRC, a, b, nm))); assert.ok(bad.length > 0, nm + "：改壞卻沒抓到") }
  assert.deepEqual(tradeProblems(loadYs(YSRC)), [], "對照組：原版照樣全過");
});

/* ⑧ #800 第三輪審查：長坂換過子（ctr）要存進 sessionStorage，重新整理（重跑 ysLoad）後戰報照樣寫「俥換掉前」。用 vm 跑 07g3 原文，假的 sessionStorage 跨兩個 context 共用。 */
function ctrReload(src, tr = 1) {
  const store = {}, ss = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) } };
  const mk = () => { const c = { window: { XQCore: XQ }, Math, JSON, String, sessionStorage: ss, i18nLang: () => "zh" }; vm.createContext(c); vm.runInContext(src + ";this.F={ysDone,ysLoad,ysReport,YS}", c); return c.F };
  const A = mk(); A.ysDone(0, { side: 1, tr });
  const B = mk(); B.ysLoad(); return B.ysReport(false);
}
test("⑧ 長坂換過子，重新整理後戰報照樣寫「俥換掉前停在右半盤」", () => {
  assert.match(ctrReload(YSRC), /俥換掉前停在右半盤/);
});
test("⑧ 反向：沒換子（tr:0）重新整理後戰報寫「俥停在右半盤」，不寫「換掉前」", () => {
  const r = ctrReload(YSRC, 0); assert.match(r, /俥停在右半盤/); assert.doesNotMatch(r, /換掉前/);
});
test("⑧ 改壞驗證：ysLoad 清單拿掉 ctr，就抓得到", () => {
  const a = '"cross","ctr","wing"'; assert.equal(YSRC.split(a).length, 2, "改前的寫法要剛好出現一次");
  assert.doesNotMatch(ctrReload(YSRC.replace(a, '"cross","wing"')), /俥換掉前/);
});

/* ⑨ 12/17 W346（#803 審查留下的）：#803 改的兩處文字和戰報那一行，用 vm 跑 07g3 原文的畫面函式（YishouGo、ysPlay），
   假的 sessionStorage 先放長坂結果，jLevel 換成只記錄參數的替身，不靠瀏覽器。
   a. 赤壁說明頁的承接那一行：換過子寫「承接長坂：俥換掉前停在X」、沒換子寫「承接長坂：俥停在X」（中英文）。
   b. 長坂打完的那一行（jLevel 的 line()）：換過子寫「俥換掉前停在X」、沒換子寫「俥停在X」。
   c. 長坂打完的下一步按鈕是「前往赤壁 ›」／「On to Red Cliffs ›」，按了去 #/battle/yishou/1。 */
function ysUI(src, { cross, tr, lang = "zh" }) {
  const store = { ysTrial: JSON.stringify({ cross, ctr: tr ? 1 : 0, wing: null, dj: null, log: [] }) };
  const ss = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) } };
  const lv = []; const loc = { hash: "" };
  const v = { className: "", innerHTML: "", isConnected: true, querySelector: () => null, querySelectorAll: () => [] };
  const c = { window: { XQCore: XQ }, Math, JSON, String, sessionStorage: ss, i18nLang: () => lang, location: loc, esc: (s) => String(s),
    setTop() {}, setTabs() {}, vibrate() {}, jRunSet() {}, jLevel: (vv, s, o) => lv.push(o) };
  vm.createContext(c); vm.runInContext(src + ";this.F={YishouGo,ysPlay,ysSetup,YS}", c);
  const F = c.F;
  F.YishouGo(v, 1); const brief = v.innerHTML;
  F.YishouGo(v, 0); F.ysPlay(v, 0, F.ysSetup(0, null, null, F.YS.level)); const o = lv[lv.length - 1];
  o.next[1]();
  return { brief, line: o.line(), next: o.next[0], hash: loc.hash };
}
test("⑨ #803 的文字：赤壁承接、長坂打完那一行照換子改寫；下一步按鈕是「前往赤壁」", () => {
  const a = ysUI(YSRC, { cross: 1, tr: 1 }), b = ysUI(YSRC, { cross: 0, tr: 0 });
  assert.match(a.brief, /承接長坂：俥換掉前停在右半盤/); assert.match(b.brief, /承接長坂：俥停在左半盤/); assert.doesNotMatch(b.brief, /換掉前/);
  assert.equal(a.line, "俥換掉前停在右半盤，赤壁擺乙陣"); assert.equal(b.line, "俥停在左半盤，赤壁擺甲陣");
  assert.equal(a.next, "前往赤壁 ›"); assert.equal(a.hash, "#/battle/yishou/1");
  const e = ysUI(YSRC, { cross: 1, tr: 1, lang: "en" }), f = ysUI(YSRC, { cross: 0, tr: 0, lang: "en" });
  assert.match(e.brief, /Carried from Changban: chariot traded on the right half/); assert.match(f.brief, /Carried from Changban: chariot on the left half/);
  assert.match(e.line, /^Chariot traded on the right half: Red Cliffs formation B$/); assert.match(f.line, /^Chariot on the left half: Red Cliffs formation A$/);
  assert.equal(e.next, "On to Red Cliffs ›");
});
test("⑨ 改壞驗證：承接不分換子、line() 不分換子、按鈕改回舊字，各自要被抓到", () => {
  const swap = (s, a, b, nm) => { assert.equal(s.split(a).length, 2, nm + "：改前的寫法要剛好出現一次"); return s.replace(a, b) };
  const M = [
    ["承接不分換子", "(YS.ctr?T(`承接長坂：俥換掉前停在", "(false?T(`承接長坂：俥換掉前停在"],
    ["line() 不分換子", "line:()=>i===0?(YS.ctr?", "line:()=>i===0?(false?"],
    ["按鈕舊字", 'T("前往赤壁 ›","On to Red Cliffs ›")', 'T("下一關 ›","Next battle ›")'],
  ];
  for (const [nm, x, y] of M) {
    const bad = swap(YSRC, x, y, nm);
    assert.throws(() => { const a = ysUI(bad, { cross: 1, tr: 1 }); assert.match(a.brief, /承接長坂：俥換掉前停在右半盤/); assert.equal(a.line, "俥換掉前停在右半盤，赤壁擺乙陣"); assert.equal(a.next, "前往赤壁 ›") }, (err) => { console.log("  改壞「" + nm + "」被抓到：" + err.message.split("\n")[0]); return err instanceof assert.AssertionError }, nm + "：改壞卻沒抓到（或不是斷言失敗、是程式壞掉）");
  }
});

/* ⑩ 12/17 W346（#800 預驗意見）：jLevel 頂欄只有一段的關（一手千秋試玩三關都是一段）不寫「第 1／1 步」，多段的照舊寫第幾步；
   從 07-legend.js 切出 stepTx、hdr 用的那一行和 miss 更新頂欄的那一行，在 vm 跑。 */
function lvhText(L, N, k, miss) {
  const i = L.indexOf("const stepTx=()=>"), j = L.indexOf(";", L.indexOf('"";', i)) + 1;
  assert.ok(i > 0 && j > i, "07-legend.js 要有 stepTx");
  const c = { N, R: { k, miss, hint: false }, Math }; vm.createContext(c); vm.runInContext(L.slice(i, j) + ";this.t=stepTx()+`失誤 ${R.miss}`", c); return c.t;
}
test("⑩ 頂欄：只有一段不寫「第 1／1 步」，多段照舊；hdr 和失誤後更新頂欄都用同一個 stepTx", () => {
  assert.equal(lvhText(LEG, 1, 0, 0), "失誤 0");
  assert.equal(lvhText(LEG, 3, 1, 2), "第 2／3 步・失誤 2");
  const jl = cut(LEG, "function jLevel(", "const sayBox=");
  assert.equal((jl.match(/\$\{stepTx\(\)\}失誤 \$\{R\.miss\}/g) || []).length, 2, "hdr 和 miss() 兩處都用 stepTx");
  assert.doesNotMatch(jl, /第 \$\{Math\.min\(R\.k\+1,N\)\}／\$\{N\} 步・失誤/, "不能留下不分段數的寫法");
  /* 改壞：stepTx 改回一律寫步數，一段的關就會出現「第 1／1 步」 */
  const a = 'N>1?`第 ${Math.min(R.k+1,N)}／${N} 步・`:""'; assert.equal(LEG.split(a).length, 2);
  assert.equal(lvhText(LEG.replace(a, '`第 ${Math.min(R.k+1,N)}／${N} 步・`'), 1, 0, 0), "第 1／1 步・失誤 0", "改壞驗證要真的改到");
});
