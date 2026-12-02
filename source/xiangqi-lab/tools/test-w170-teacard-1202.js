/* 12/2 W170 第二支：借勢帖・開局前「這派的應法」小卡（m/07sfz-teacard.js）
   開發者 12/2 14:4x 選單選「開局前給一張『這派的應法』小卡」：開局前顯示掌門今天走的開局與我方照譜的前 2 步；不碰提示棋、不改掌門強度、不給修為。
   07sfz-teacard.js、07sfz-teawind.js 整支在 vm 裡跑；07z9-school.js 的 OSC 與英文派名（oscSchE）、07z9b-jianghu.js 的 jhWind／掌門暗樁 jhIntelSch／踢館 JH_KICK、
   07i18n.js 的 i18nWxf、core.js、倉庫裡的 data/npc-book.json 與 data/opening-school/*.json 都用真的；
   07-legend.js 的 hintInfo／useHint、/play/state、卡片（sheet）、存檔、計時器用假的記下呼叫。接線用原始碼比對（標〔原始碼〕）。
   最後一項是改壞驗證：把程式改壞幾種，同一套檢查都要抓得到。
   用法：node source/run-tests.js test-w170-teacard-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07sfz-teacard.js"), TW = rd("xiangqi-db/m/07sfz-teawind.js"), JH = rd("xiangqi-db/m/07z9b-jianghu.js"), OS = rd("xiangqi-db/m/07z9-school.js");
const I18 = rd("xiangqi-db/m/07i18n.js"), LOCAL = rd("xiangqi-lab/src/local.js"), HTML = rd("xiangqi-db/m.html");
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const SITE = path.join(ROOT, "xiangqi-lab", "site", "data");
const BOOK = JSON.parse(fs.readFileSync(path.join(SITE, "npc-book.json"), "utf8"));
const COURSE = {}; const course = (sid) => COURSE[sid] || (COURSE[sid] = JSON.parse(fs.readFileSync(path.join(SITE, "opening-school", sid + ".json"), "utf8")));
const between = (src, a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i + 1); assert.ok(i >= 0 && k > i, "找不到 " + a); return src.slice(i, k) };
const OSCSRC = between(OS, "const OSC=(()=>{", "/* ===== END osc-core");
const OSCEN = between(OS, "const oscEn=", "const oscPnE=");
const WIND = between(JH, "const JH_WIND=", "/* 進長卷時提示一次");
const KICK = between(JH, "const JH_KICK=", "function jhKickGet(");
const INTEL = between(JH, "function jhIntelLean(", "function jhIntelGot(");
const WXF = between(I18, "const I18N_PL=", "const I18N_NUM=") + between(I18, "const I18N_NUM=", "\n") + "\n" + between(I18, "function i18nCnNum(", "/* 中文標點 → 英文");
const ZMLEAN = between(LOCAL, "function zmLeanOrd(", "function npcKeyOf(");
const J = (x) => JSON.parse(JSON.stringify(x));
const H = 36e5, T0 = new Date(2026, 11, 2, 10, 0).getTime();
const CJK = /[㐀-鿿]/;

function load(o = {}, src = SRC) {
  const mem = Object.assign({}, J(o.store || {})), calls = { toast: [], use: 0, info: 0, listen: [], timers: [], sheet: [], close: 0, api: 0, fetch: [] };
  const loc = { _h: o.hash || "#/", get hash() { return this._h }, set hash(v) { this._h = v } };
  const NOW = o.now || T0;
  class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW) } static now() { return NOW } }   /* 時間固定在 o.now */
  const c = {
    location: loc, Math, JSON, Date: FD, Number, String, Object, Array, Promise, Set, RegExp, Error,
    XQCore: C, window: { XQCore: C },
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), vibrate() {}, esc: (s) => String(s),
    setTimeout: (f, ms) => { calls.timers.push([f, ms]); return 0 },
    cjDay: () => "2026-12-02",
    i18nLang: () => (o.en ? "en" : "zh"),
    addEventListener: (t, f) => calls.listen.push([t, f]),
    hintInfo: () => { calls.info++; return { L: 12, per: 2, left: mem.hLeft == null ? 0 : mem.hLeft, bonus: mem.hBonus || 0, full: false } },
    useHint: () => { calls.use++; if ((mem.hLeft || 0) > 0) { mem.hLeft--; return { full: false } } if ((mem.hBonus || 0) > 0) { mem.hBonus--; return { full: false } } return null },
    addXP() {}, JOURNEY_KEYS: [], JK: new Set(),
    api: async (u) => { calls.api++; if (u !== "/play/state") throw new Error("沒想到會叫 " + u); return o.state === undefined ? null : J(o.state) },
    fetch: async (u) => { calls.fetch.push(u); if (u === "data/npc-book.json") return { ok: true, json: async () => J(BOOK) }; const m = /^data\/opening-school\/(\w+)\.json$/.exec(u); if (m) return { ok: true, json: async () => J(course(m[1])) }; return { ok: false } },
    oscData: async (sid) => J(course(sid)),
    document: { querySelector: (q) => (o.busy && /#sheet|\.modal/.test(q) ? {} : null), getElementById: () => ({}), head: { append() {} } },
    sheet: (title, build) => { const ok = { onclick: null }; const b = { innerHTML: "", querySelector: (q) => (q === "#twcOk" ? ok : null) }; build(b); calls.sheet.push({ title, html: b.innerHTML, ok }); return {} },
    closeSheet: () => { calls.close++ },
    zmStart: function () { calls.zmStart = (calls.zmStart || 0) + 1 }, zmAgainArgs: function () { return o.again === undefined ? { human: "b" } : o.again },
  };
  vm.createContext(c);
  vm.runInContext(OSCSRC + ";this.OSC=OSC;\n" + OSCEN + "\nconst jhL=(a,b)=>a;const jhSch=sid=>typeof oscSchE===\"function\"?oscSchE(sid):OSC.sch(sid);\n" + WIND + "\n" + KICK + "\n" + INTEL + "\n" + WXF + "\n" + TW + "\n" + src, c);
  return { c, mem, calls, loc, G: (n) => vm.runInContext(n, c) };
}
const mstOf = (c, sid) => J(c.OSC.MST.find((m) => m.sid === sid));
/* 對局頁：tie＝帖子那一派、sid＝這一盤的掌門、kick＝踢館 A>B、state＝/play/state */
function inGame(sid, o = {}) {
  const A0 = load(), m = mstOf(A0.c, sid), ms = A0.c.OSC.mside(m), human = ms === "r" ? "b" : "r";
  const st = { twTie: o.noTie ? undefined : { d: "2026-12-02", s: o.tie || sid, t: o.tieAt || T0, u: 0, g: "" }, jPending: { id: "inn:" + m.id, game: "G1" }, zmCur: { id: m.id, rl: 3, c: "x", ...(o.kick ? { kick: o.kick } : {}) }, hLeft: 1, hBonus: 2, zm: { adj: { [m.id]: 7 } }, ...(o.store || {}) };
  if (o.noTie) delete st.twTie;
  const state = o.state !== undefined ? o.state : { id: "G1", human: o.human || human, moves: o.moves || [], result: null };
  return load({ store: st, hash: o.hash || "#/journey/play", now: o.now || T0 + H, state, en: o.en, busy: o.busy });
}
/* 獨立算一次課本主線（不用 07sfz-teacard 的程式） */
function mainLine(D, n, exId) {
  const L = D.lessons.find((x) => x.n === n), ex = L && L.ex.find((e) => e.id === exId); assert.ok(ex, "課本裡找不到第 " + n + " 課例題 " + exId);
  const mv = [...ex.pre]; let k = ex.root; while (k) { if (k.k === "mv" && k.ok && k.ok[k.h]) { mv.push(k.h); if (k.ok[k.h].r) mv.push(k.ok[k.h].r); k = k.ok[k.h].n } else k = k.n }
  return { mv, stu: ex.pre.length % 2 ? "b" : "r" };
}
function walk(seq) { let b = C.parseFen(C.START.split(" ")[0]), s = "r"; const out = []; for (const u of seq) { const f = C.parseSq(u.slice(0, 2)), t = C.parseSq(u.slice(2, 4)); assert.ok(b[f] && C.sideOf(b[f]) === s && C.legal(b, s).some(([x, y]) => x === f && y === t), "不合法：" + seq.join(" ") + " 的 " + u); out.push({ fen: C.fen(b, s), nt: C.notate(b, f, t), side: s }); b = C.make(b, f, t); s = s === "r" ? "b" : "r" } return out }
/* 找一天，那一派掌門那天走主修（lean 0）或副修（lean 1） */
function dayWithLean(A, sid, lean) { for (let i = 0; i < 40; i++) { const d = new Date(2026, 11, 2 + i, 10); if (A.c.jhIntelLean(sid, d) === lean) return d } throw new Error("找不到 " + sid + " lean " + lean) }

test("跳不跳：那一派有效帖＋那一派掌門盤或踢館那一派，我方第一手前跳一次；同一盤只跳一次；別派、沒帖、過期、用過、一般對局、已經走過、別的卡開著都不跳", async () => {
  const G = inGame("central");
  assert.equal(await G.c.twcCheck(), "shown"); assert.equal(G.calls.sheet.length, 1, "跳一張"); assert.equal(G.mem.twcSeen, "G1", "記下這一盤");
  assert.equal(await G.c.twcCheck(), "seen"); assert.equal(G.calls.sheet.length, 1, "同一盤不再跳");
  assert.match(G.calls.sheet[0].title, /借勢帖・中炮門的應法/);
  /* 換了一盤（再下一盤）會再跳 */
  const G2 = inGame("central", { store: { jPending: { id: "inn:zm_central", game: "G2" }, twcSeen: "G1" }, state: { id: "G2", human: "b", moves: [], result: null } });
  assert.equal(await G2.c.twcCheck(), "shown", "新的一盤會再跳");
  /* 踢館：A>B 開的是 B 派掌門盤，帖子是 B 派才跳 */
  const kicks = J(load().G("JH_KICK"));
  for (const k of kicks) {
    const human = load().c.OSC.side(k.a);   /* 踢館：玩家執 A 派那一方（07z9b jhKickArgs） */
    const KB = inGame(k.b, { kick: k.a + ">" + k.b, human }); assert.equal(await KB.c.twcCheck(), "shown", "踢館 " + k.a + ">" + k.b + " 那一派（B）要跳");
    const KA = inGame(k.b, { kick: k.a + ">" + k.b, tie: k.a, human }); assert.notEqual(await KA.c.twcCheck(), "shown", "帖子是下帖那一派（A）不跳"); assert.equal(KA.calls.sheet.length, 0);
  }
  const no = async (nm, X) => { const r = await X.c.twcCheck(); assert.notEqual(r, "shown", nm + "不該跳（" + r + "）"); assert.equal(X.calls.sheet.length, 0, nm + "不該跳") };
  await no("別派掌門", inGame("screen", { tie: "central" }));
  await no("沒帖", inGame("central", { noTie: true }));
  await no("過期", inGame("central", { tieAt: T0 + H - 24 * H - 6e4 }));
  await no("用過", inGame("central", { store: { twTie: { d: "2026-12-02", s: "central", t: T0, u: T0 + 1, g: "G0" } } }));
  await no("一般電腦對局", load({ store: { twTie: { d: "2026-12-02", s: "central", t: T0, u: 0 }, jPending: null }, hash: "#/cpu", now: T0 + H, state: { id: "C1", human: "r", moves: [], result: null } }));
  await no("驛站棋友", load({ store: { twTie: { d: "2026-12-02", s: "central", t: T0, u: 0 }, jPending: { id: "inn:tea", game: "G9" } }, hash: "#/journey/play", now: T0 + H, state: { id: "G9", human: "r", moves: [], result: null } }));
  await no("不在對局頁", inGame("central", { hash: "#/jianghu" }));
  await no("我方已經走過（接著下的舊盤）", inGame("central", { moves: [{ by: "r", f: 1, t: 2 }, { by: "b", f: 3, t: 4 }] }));
  await no("分完勝負", inGame("central", { state: { id: "G1", human: "b", moves: [], result: { w: "r" } } }));
  await no("/play/state 還是上一盤", inGame("central", { state: { id: "G0", human: "b", moves: [], result: null } }));
  /* 掌門執紅先走了一手，我方還沒走：照樣跳 */
  const R1 = inGame("central", { moves: [{ by: "r", f: 70, t: 67 }] }); assert.equal(await R1.c.twcCheck(), "shown", "掌門先走了一手、我方還沒走也要跳");
  /* 掌門執紅還沒走第一手：先等它走（最後一次就不等了） */
  const W1 = inGame("central", { state: { id: "G1", human: "b", turn: "r", moves: [], result: null } }); assert.equal(await W1.c.twcCheck(), "wait", "掌門還沒走，先等"); assert.equal(W1.calls.sheet.length, 0);
  assert.equal(await W1.c.twcCheck(true), "shown", "最後一次不等了照樣跳");
  const W2 = inGame("central", { state: { id: "G1", human: "b", turn: "b", moves: [{ by: "r", f: C.parseSq("b2"), t: C.parseSq("e2") }], result: null } });
  assert.equal(await W2.c.twcCheck(), "shown"); assert.match(W2.calls.sheet[0].html, /① 砲2平5　② 馬2進3/, "掌門走炮八平五，卡片照那一邊：" + W2.calls.sheet[0].html); assert.doesNotMatch(W2.calls.sheet[0].html, /左右對稱/);
  const W3 = inGame("screen", { state: { id: "G1", human: "r", turn: "r", moves: [], result: null } }); assert.equal(await W3.c.twcCheck(), "shown", "我方先走（掌門執黑）不用等");
  /* 別的卡片開著：晚一點再試（不記成跳過） */
  const B = inGame("central", { busy: true }); assert.equal(await B.c.twcCheck(), "wait"); assert.equal(B.mem.twcSeen, undefined);
  /* 進對局頁、開掌門盤、再下一盤都會排檢查 */
  assert.ok(G.calls.listen.some(([t]) => t === "hashchange"), "聽換頁");
  const S = inGame("central"); const n0 = S.calls.timers.length; S.c.zmStart({}); assert.equal(S.calls.zmStart, 1, "原本的 zmStart 照跑"); assert.ok(S.calls.timers.length > n0, "zmStart 之後排檢查");
  const n1 = S.calls.timers.length; S.c.zmAgainArgs("inn:zm_central"); assert.ok(S.calls.timers.length > n1, "再下一盤之後排檢查");
});

test("小卡內容跟資料一致：十派掌門走主修、走副修兩種日子、十組踢館，開局名＝jhIntelSch（跟引擎 zmLeanOrd 同算法）那一派的 op；兩步＝課本那一課主線上我方的第 1、2 手、從開局走得通；掌門那一方的著法照開局表", async () => {
  const A = load(), zl = new Function(ZMLEAN + ";return zmLeanOrd")();
  const rows = [];
  for (const m of J(A.c.OSC.MST)) for (const lean of [0, 1]) {
    const d = dayWithLean(A, m.sid, lean);
    assert.equal(zl("inn:" + m.id, d), lean, m.sid + "：App 的 jhIntelLean 跟引擎 zmLeanOrd 要一樣");
    const Y = lean ? m.sec : m.sid; assert.equal(A.c.jhIntelSch(m.sid, d), Y);
    const G = inGame(m.sid, { now: d.getTime(), tieAt: d.getTime() - H }); const ms = A.c.OSC.mside(m), ps = ms === "r" ? "b" : "r";
    const I = J(await G.c.twcInfo(G.c.twCtx(), { id: "G1", human: ps, moves: [] }));
    assert.ok(I && I.kind === "zm", m.sid + " lean " + lean + " 要有小卡（取不到課本的線）");
    assert.equal(I.Y, Y, "開局那一派＝今天的主修或副修"); assert.ok(I.src === Y || I.src === m.sid, "課本只從今天那一派或掌門主修那一派取");
    /* 課本：獨立算那一課主線，前 4 手一樣 */
    const L = mainLine(course(I.src), I.n, I.ex); assert.deepEqual(I.line, L.mv.slice(0, 4), "前 4 手跟課本那一課主線一樣");
    const W = walk(L.mv.slice(0, 4)); const mi = ps === "r" ? [0, 2] : [1, 3];
    assert.deepEqual(I.me, mi.map((i) => L.mv[i]), "我方兩步＝主線上我方的第 1、2 手");
    assert.deepEqual(I.meNt, mi.map((i) => W[i].nt), "中文記法照 core.js notate");
    for (const i of mi) assert.equal(W[i].side, ps, "兩步都是我方的著法");
    /* 掌門那一方：第一手一定在開局表裡（那一派），第二手表裡有那一格就要對得上 */
    const mm = mi.map((i) => i ^ 1).sort();
    const e0 = BOOK.pos[W[mm[0]].fen]; assert.ok(e0 && (e0[Y] || []).includes(L.mv[mm[0]]), m.sid + "：掌門第一手 " + L.mv[mm[0]] + " 要在開局表 " + Y + " 裡");
    const e1 = BOOK.pos[W[mm[1]].fen]; if (e1 && e1[Y]) assert.ok(e1[Y].includes(L.mv[mm[1]]), m.sid + "：掌門第二手要在開局表裡");
    /* 畫面：開局名＝那一派的 op、兩步的記法、課本出處 */
    const h = G.c.twcHTML(I), S = A.c.OSC.sch(Y), F = A.c.OSC.sch(I.src);
    assert.ok(h.includes("掌門今天的開局：</b>" + S.op), m.sid + " 開局名：" + h);
    assert.ok(h.includes(`① ${I.meNt[0]}　② ${I.meNt[1]}`), "兩步");
    assert.ok(h.includes(F.nm + "課本第 " + I.n + " 課"), "寫出課本出處");
    assert.ok(h.includes(ms === "r" ? "左右對稱" : "你先走"), "掌門執紅提醒對稱、執黑提醒你先走");
    rows.push([m.sid, lean, S.op, I.meNt.join(" ")]);
  }
  assert.equal(rows.length, 20, "十派 × 主修／副修都要有");
  /* 掌門執紅、跳卡前已經走了第一手（表裡左右兩邊都可能）：先找第一手一樣的線；課本沒有那一邊才退回原本那條、留對稱提醒 */
  let hit = 0, miss = [];
  for (const m of J(A.c.OSC.MST).filter((x) => A.c.OSC.mside(x) === "r")) for (const lean of [0, 1]) {
    const d = dayWithLean(A, m.sid, lean), Y = lean ? m.sec : m.sid, start = C.fen(C.parseFen(C.START.split(" ")[0]), "r");
    for (const u of BOOK.pos[start][Y]) {
      const f = C.parseSq(u.slice(0, 2)), t = C.parseSq(u.slice(2, 4)), G = inGame(m.sid, { now: d.getTime(), tieAt: d.getTime() - H });
      const I = J(await G.c.twcInfo(G.c.twCtx(), { id: "G1", human: "b", moves: [{ by: "r", f, t }] })), h = G.c.twcHTML(I);
      const L = mainLine(course(I.src), I.n, I.ex); assert.deepEqual(I.line, L.mv.slice(0, 4));
      if (I.m1) { hit++; assert.equal(I.line[0], u, "第一手對上"); assert.ok(!h.includes("左右對稱"), "對上了就不用對稱提醒") }
      else { miss.push(m.sid + "/" + Y + "/" + u); assert.ok(h.includes("左右對稱"), "對不上要留對稱提醒") }
    }
  }
  assert.ok(hit >= 6, "至少一半對得上：" + hit + "，對不上 " + miss.join("、"));
  /* 踢館：定式裡我方的前 2 手 */
  for (const k of J(A.G("JH_KICK"))) {
    const ps = A.c.OSC.side(k.a);   /* 踢館：玩家執 A 派那一方（07z9b jhKickArgs 的 human＝OSC.side(A)） */
    assert.ok(between(JH, "function jhKickArgs(", "function jhKickStart(").includes("human:OSC.side(k.a)"), "〔對照〕踢館玩家那一方照 jhKickArgs");
    const G = inGame(k.b, { kick: k.a + ">" + k.b, human: ps });
    const I = J(await G.c.twcInfo(G.c.twCtx(), { id: "G1", human: ps, moves: [] }));
    assert.equal(I.kind, "kick"); assert.equal(I.Y, k.b);
    const mv = k.mv.split(" "), W = walk(mv), mi = ps === "r" ? [0, 2] : [1, 3];
    assert.deepEqual(I.me, mi.map((i) => mv[i]), k.a + ">" + k.b + "：定式裡我方的前 2 手"); assert.deepEqual(I.meNt, mi.map((i) => W[i].nt));
    const h = G.c.twcHTML(I); assert.ok(h.includes(A.c.OSC.sch(k.b).op + "（踢館定式"), "開局名＝掌門那一派");
  }
});

test("不扣提示棋、不改掌門設定：跳卡、按「知道了」前後 hintInfo 一樣、沒呼叫 useHint、掌門強度與帖子存檔都沒動，不給修為", async () => {
  const G = inGame("central");
  const h0 = J(G.c.hintInfo()), mem0 = J(G.mem), use0 = G.calls.use;
  assert.equal(await G.c.twcCheck(), "shown");
  G.calls.sheet[0].ok.onclick(); assert.equal(G.calls.close, 1, "按「知道了」關卡片");
  assert.deepEqual(J(G.c.hintInfo()), h0, "hintInfo 前後一樣");
  assert.equal(G.calls.use, use0, "沒呼叫 useHint");
  const mem1 = J(G.mem); delete mem1.twcSeen; assert.deepEqual(mem1, mem0, "除了 twcSeen，存檔（掌門強度 zm、zmCur、借勢帖 twTie、提示棋）都沒動");
  assert.equal(G.mem.twTie.u, 0, "借勢帖沒用掉");
});

test("中英文：中文版有標題、開局、兩步、不用提示棋、「知道了」；英文版整張沒有中文、記法換 WXF；按鈕有旁白名稱", async () => {
  const Z = inGame("screen"); assert.equal(await Z.c.twcCheck(), "shown"); const z = Z.calls.sheet[0];
  assert.match(z.title, /🌬 借勢帖・屏風馬門的應法/);
  for (const s of ["掌門今天的開局：", "照譜應法前 2 步：", "這張卡不用提示棋。", ">知道了</button>"]) assert.ok(z.html.includes(s), "中文少了 " + s);
  assert.match(z.html, /<button[^>]*aria-label="知道了，開始下棋"/, "按鈕有旁白名稱");
  for (const sid of ["central", "screen", "pawn", "advisor_corner"]) {
    const E = inGame(sid, { en: true }); assert.equal(await E.c.twcCheck(), "shown"); const e = E.calls.sheet[0];
    assert.doesNotMatch(e.title + e.html, CJK, sid + " 英文版不該有中文：" + e.title + e.html);
    assert.match(e.title, /Borrowed Wind · Answering the /);
    for (const s of ["Master's opening today: ", "Book reply, first 2 moves: ", "This card doesn't use a hint stone.", ">Got it</button>"]) assert.ok(e.html.includes(s), "英文少了 " + s);
    assert.match(e.html, /<button[^>]*aria-label="Got it, start playing"/);
    assert.match(e.html, /① [+=-]?[KAEHRCP]\d?[+.-]\d  ② [+=-]?[KAEHRCP]\d?[+.-]\d/, "記法是 WXF：" + e.html);
  }
  const EK = inGame("central", { en: true, kick: "screen>central", human: "b" }); assert.equal(await EK.c.twcCheck(), "shown");
  assert.doesNotMatch(EK.calls.sheet[0].html, CJK, "踢館英文版沒有中文");
});

test("〔原始碼〕接線：m.html 排在 07sfz-teawind.js 後面；不改共用檔；包一層只包一次；名稱都是 twc 開頭；不碰修為、提示棋、掌門強度", () => {
  const a = HTML.indexOf("//#include m/07sfz-teawind.js"), b = HTML.indexOf("//#include m/07sfz-teacard.js");
  assert.ok(a > 0 && b > a, "include 在 07sfz-teawind.js 後面");
  for (const f of ["07z9-school.js", "07z9b-jianghu.js", "07-legend.js", "00-util.js"]) assert.ok(HTML.indexOf("//#include m/" + f) < b, f + " 要先載入");
  for (const fn of ["zmStart", "zmAgainArgs"]) assert.ok(SRC.includes(`typeof ${fn}==="function"&&!${fn}.twc`), fn + " 只包一次");
  /* 07sfz-teawind.js 的函式只用 typeof 讀 */
  assert.ok(SRC.includes('typeof twCtx==="function"?twCtx():null'), "twCtx 用 typeof 讀");
  const names = [...SRC.matchAll(/^(?:const|let|function|async function)\s+(\w+)/gm)].map((m) => m[1]);
  assert.ok(names.length > 10);
  for (const n of names) assert.ok(/^(twc|TWC_)/.test(n), "名稱要 twc 開頭：" + n);
  const DIR = path.join(ROOT, "xiangqi-db", "m"), others = fs.readdirSync(DIR).filter((f) => f.endsWith(".js") && f !== "07sfz-teacard.js").map((f) => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n");
  for (const n of names) assert.ok(!new RegExp("(?:const|let|function)\\s+" + n + "\\b").test(others), "別的模組也宣告了 " + n);
  assert.ok(!/\r/.test(SRC), "沒有 CRLF");
  assert.ok(!/addXP|useHint\(|hintUse|hintBonus|zmRlv|OSC\.zmEnd|store\.set\("zm"/.test(SRC), "不呼叫修為、提示棋、掌門強度");
});

/* 改壞驗證：同一套行為檢查（check）對原本的程式要全過，對每一種改壞的版本都要抓到 */
test("改壞驗證：別派也跳、跳兩次、兩步跟資料不一致、開局不看今天、跳卡就扣提示棋，都抓得到", async () => {
  async function check(src) {
    try {
      const O = inGame("screen", { tie: "central" }); const O2 = load({ store: J(O.mem), hash: "#/journey/play", now: T0 + H, state: { id: "G1", human: "r", moves: [], result: null } }, src);
      await O2.c.twcCheck(); if (O2.calls.sheet.length) return "別派也跳";
      const base = inGame("central"); const G = load({ store: J(base.mem), hash: "#/journey/play", now: T0 + H, state: { id: "G1", human: "b", moves: [], result: null } }, src);
      await G.c.twcCheck(); await G.c.twcCheck(); if (G.calls.sheet.length !== 1) return G.calls.sheet.length ? "跳兩次" : "沒跳";
      if (G.calls.use || G.mem.twTie.u || G.mem.hLeft !== 1 || G.mem.hBonus !== 2) return "扣提示棋";   /* 借勢帖包過 useHint：在那一派掌門盤叫 useHint 會先用掉帖子，所以帖子、提示棋都要看 */
      const A = load({}, src);
      for (const m of J(A.c.OSC.MST)) for (const lean of [0, 1]) {
        const d = dayWithLean(A, m.sid, lean), ms = A.c.OSC.mside(m), ps = ms === "r" ? "b" : "r";
        const b0 = inGame(m.sid, { now: d.getTime(), tieAt: d.getTime() - H }); const X = load({ store: J(b0.mem), hash: "#/journey/play", now: d.getTime() }, src);
        const I = J(await X.c.twcInfo(X.c.twCtx(), { id: "G1", human: ps, moves: [] }));
        if (!I) return "沒有小卡";
        if (I.Y !== A.c.jhIntelSch(m.sid, d)) return "開局不是今天的";
        const L = mainLine(course(I.src), I.n, I.ex), mi = ps === "r" ? [0, 2] : [1, 3], W = walk(L.mv.slice(0, 4));
        if (JSON.stringify(I.me) !== JSON.stringify(mi.map((i) => L.mv[i])) || JSON.stringify(I.meNt) !== JSON.stringify(mi.map((i) => W[i].nt))) return "兩步跟資料不一致";
      }
      return "";
    } catch (e) { return "例外：" + e.message }
  }
  assert.equal(await check(SRC), "", "原本的程式要全過");
  const M = [
    /* 不照 twCtx（帖子那一派）、改成「有帖、是掌門盤就跳」：兩處讀 twCtx 都換掉 */
    ['typeof twCtx==="function"?twCtx():null', '(()=>{const P=store.get("jPending",null),T=store.get("twTie",null);return P&&T&&/^inn:zm_/.test(String(P.id))?{game:P.game,T:{...T,s:String(P.id).replace("inn:zm_","")}}:null})()', "別派也跳", true],
    ['const twcSeen=g=>{try{return store.get("twcSeen",null)===g}catch(e){return false}};', "const twcSeen=g=>false;", "跳兩次"],
    ["meNt:mi.map(i=>w.nt[i]),m1:", "meNt:[w.nt[0],w.nt[2]],m1:", "兩步跟資料不一致"],
    ["const Y=twcToday(sid),B=await twcBook();", "const Y=sid,B=await twcBook();", "開局不是今天的"],
    ['twcMark(X.game);return"shown"', 'twcMark(X.game);try{useHint()}catch(e){}return"shown"', "扣提示棋"],
  ];
  for (const [a, b, want, all] of M) {
    assert.ok(SRC.includes(a), "改壞的位置要找得到：" + a);
    const bad = all ? SRC.split(a).join(b) : SRC.replace(a, b); assert.notEqual(bad, SRC, "真的改到了：" + want);
    assert.equal(await check(bad), want, "改壞：" + want);
  }
});
