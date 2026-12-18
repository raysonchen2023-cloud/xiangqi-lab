/* 12/18 W346（玩法盤查 PA037）借勢帖的「這派的應法」照譜小卡：懸賞讓子盤（例：中炮門雲遊棋客、我方少左炮）也照標準開局出譜，
   小卡寫「① 砲2平5 ② 馬2進3」，這盤根本沒有 2 路砲；掌門少子的盤一樣走不出來。
   修法：07sfz-teacard.js twcInfo——這一盤的起始局面不是標準開局（/play/state 的 start），就不出照譜小卡（踢館在前面另有自己的計畫，不受影響）。
   載入骨架照 test-w170-teacard-1202.js（07sfz-teacard、07sfz-teawind、07z9 的 OSC、07z9b、07i18n、core.js、倉庫裡的 npc-book、opening-school 都用真的）。
   用法：node source/run-tests.js test-teacard-handicap-1218.js */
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

const HCAP = "rnbakabnr/9/7c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR";   /* 盤查原文的讓子局面：黑方少 2 路砲 */
async function info(sid, start, src) {
  const A0 = load(), m = mstOf(A0.c, sid), ms = A0.c.OSC.mside(m), human = ms === "r" ? "b" : "r";
  const G = src ? load({ store: { twTie: { d: "2026-12-02", s: sid, t: T0, u: 0, g: "" }, jPending: { id: "inn:" + m.id, game: "G1" }, zmCur: { id: m.id, rl: 3, c: "x" }, hLeft: 1 }, hash: "#/journey/play", now: T0 + H }, src) : inGame(sid);
  return J(await G.c.twcInfo(G.c.twCtx(), { id: "G1", human, moves: [], ...(start ? { start } : {}) }));
}
test("標準開局的掌門盤照舊有小卡；讓子局面（少一門砲）的盤不出小卡", async () => {
  for (const sid of ["central", "screen"]) {
    assert.ok(await info(sid), sid + " 標準開局要有小卡");
    assert.equal(await info(sid, HCAP + " w"), null, sid + " 讓子盤不該出照譜小卡");
  }
  const std = C.START.split(" ")[0] + " w"; assert.ok(await info("central", std), "start 寫的是標準開局也照常出");
});
test("改壞驗證：拿掉起始局面的檢查，讓子盤照樣出小卡", async () => {
  const NEW = 'if(s.start&&String(s.start).split(" ")[0]!==C.START.split(" ")[0])return null;';
  assert.equal(SRC.split(NEW).length, 2, "改後的寫法要剛好一處");
  const I = await info("central", HCAP + " w", SRC.replace(NEW, ""));
  console.log("  改壞後讓子盤的小卡：" + (I ? "有（" + (I.meNt || []).join("、") + "）" : "沒有")); assert.ok(I);
});
