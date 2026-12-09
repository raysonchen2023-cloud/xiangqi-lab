/* W90 第一支（12/2）十州棋館懸賞（m/07sfz-bounty.js）：長卷（十州棋館地圖）上每天照日期掛 1～2 個懸賞（📜 敵派戰書：掌門讓你一子；☁ 雲遊棋客：你讓掌門一子），
   點了進掌門對局（多一個讓子的起始局面），贏了給修為（每個懸賞每天一次）。
   07sfz-bounty.js 整支在 vm 裡跑；07z9-school 的 OSC、zmArgs，07sfz-secret2 的常遇春擺陣（sfzCySid）用真的程式，棋規用真的 core.js；
   存檔、修為、吐司、開局（jStart）、掌門結算（zmGameEnd，照原本的調強度寫法）用假的記下呼叫。畫面接線用原始碼比對（標〔原始碼〕）。
   最後一項是改壞驗證：把程式改壞幾種，同一套檢查都要抓得到。
   用法：node source/run-tests.js test-w90-bounty-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07sfz-bounty.js"), OS = rd("xiangqi-db/m/07z9-school.js"), SFZ = rd("xiangqi-db/m/07sfz-secret2.js"), JH = rd("xiangqi-db/m/07z9b-jianghu.js"), HTML = rd("xiangqi-db/m.html");
const COREP = [path.join(ROOT, "xiangqi-lab", "site", "core.js"), path.join(ROOT, "..", "core.js")].find((p) => fs.existsSync(p));
const CORE = COREP ? require(COREP) : null;
const J = (x) => JSON.parse(JSON.stringify(x));
const CJK = /[㐀-鿿豈-﫿]/;
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const between = (src, a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i + 1); assert.ok(i >= 0 && k > i, "找不到 " + a); return src.slice(i, k) };
const OSCSRC = OS.slice(OS.indexOf("const OSC=(()=>{"), OS.indexOf("/* ===== END osc-core"));
const ZMARGS = between(OS, "const zmLv=", "const zmSay=");
const CY = between(SFZ, "const sfzHash=", "/* 題目：");   /* 常遇春每天在哪一派（sfzHash、sfzSchIds、sfzDayN、sfzCySid） */
const day0 = "2026-12-02";

function load(o = {}, src = SRC) {
  const mem = Object.assign({}, o.store || {}), calls = { xp: [], toast: [], start: [], hash: [] };
  const loc = { _h: "#/jianghu", get hash() { return this._h }, set hash(v) { this._h = v; calls.hash.push(v) } };
  const c = {
    window: { XQCore: CORE }, location: loc, Math, JSON, Date, Number, String, Object, Array, Promise,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), closeSheet() {}, esc: (s) => String(s), setTimeout: (f) => { calls.toast.push("[延後]"); return 0 },
    addXP: (n, why, key) => calls.xp.push([n, key]), __day: o.day || day0, i18nLang: () => (o.en ? "en" : "zh"),
    ptyGet: () => ({ look: "x_bing" }), PTY: { has: () => true },
    jStart: (id, b, go) => { calls.start.push([id, J(b)]); go(o.fresh !== false) },
    jhKickHTML: (sid, cc) => "[kick:" + sid + "]", jhKickBind: () => {}, Jianghu: () => ({}),
    JOURNEY_KEYS: ["xp", "zm"], JK: new Set(["xp", "zm"]),
  };
  c.cjDay = () => c.__day;
  vm.createContext(c);
  /* 掌門結算的替身：照 07z9-school zmGameEnd 原本的寫法調強度（贏 +1、輸 -1）、記戰績，回傳 true；再下一盤照原本的 zmAgainArgs 重寫 zmCur（拿掉 bty） */
  const STUB = `
function zmGet(){return OSC.zmNorm(store.get("zm",null),["x_bing"])}
function zmGameEnd(st,P){const m=OSC.mst(P&&P.id);if(!m||!st||!st.result)return false;const C=store.get("zmCur",null),rl=C&&C.id===m.id?C.rl:OSC.zmRlv(zmGet(),m);
  const res=st.result.w===st.human?"w":st.result.w?"l":"d",z=zmGet();OSC.zmEnd(z,"x_bing",m,res,rl);store.set("zm",z);
  const cl=store.get("oscClaim",{})||{},xp=OSC.zmReward(cl,m,res,1);store.set("oscClaim",cl);if(xp)addXP(xp,"十派掌門","zm:"+st.id);return true}
function zmAgainArgs(j,dx){const m=OSC.mst(j);if(!m)return null;const rl=OSC.zmRlv(zmGet(),m);store.set("zmCur",{id:m.id,rl,c:"x_bing"});return zmArgs(m,rl,dx)}
`;
  vm.runInContext(OSCSRC + ";this.OSC=OSC;\n" + ZMARGS + "\n" + CY + "\n" + STUB + "\n" + src, c);
  const G = (n) => vm.runInContext(n, c);
  return { c, G, mem, calls, loc };
}
const ids10 = () => J(load().c.OSC.SCH.map((s) => s.id));
const days = (n, y = 2026, mo = 11, d = 1) => Array.from({ length: n }, (_, i) => ymd(new Date(y, mo, d + i)));
/* 下完一盤：照 07-legend 的接法呼叫 zmGameEnd(st, P)；w＝"me" 我贏、"opp" 對手贏、null 和 */
function finish(A, w, gid = "g1") {
  const C = A.mem.zmCur, m = A.c.OSC.MST.find((x) => x.id === C.id), human = A.calls.start.length ? A.calls.start[A.calls.start.length - 1][1].human : "r";
  return A.c.zmGameEnd({ id: gid, human, result: { w: w === "me" ? human : w === "opp" ? (human === "r" ? "b" : "r") : null } }, { id: "inn:" + m.id });
}

test("照日期決定：同一天算兩次、兩台裝置一樣；連續 60 天每天 1～2 個、兩個時不同派也不同種；跨日會換", () => {
  const A = load(), B = load(), ids = ids10();
  assert.equal(ids.length, 10);
  assert.deepEqual(J(A.c.btyPick(day0)), J(A.c.btyPick(day0)), "同一天算兩次");
  assert.deepEqual(J(A.c.btyPick(day0)), J(B.c.btyPick(day0)), "另一台裝置同一天");
  const sig = new Set(), ns = new Set(), kinds = new Set();
  for (const d of days(60)) {
    const L = J(A.c.btyPick(d));
    assert.ok(L.length === 1 || L.length === 2, d + " 個數 " + L.length); ns.add(L.length);
    for (const b of L) { assert.ok(ids.includes(b.sid), d + " " + b.sid); assert.ok(b.kind === "zs" || b.kind === "yy"); assert.equal(b.day, d); assert.equal(b.key, d + "|" + b.kind); assert.ok(b.pc >= 0 && b.pc < 4); kinds.add(b.kind) }
    if (L.length === 2) { assert.notEqual(L[0].sid, L[1].sid, d + " 兩個懸賞同一派"); assert.notEqual(L[0].kind, L[1].kind, d + " 兩個同一種") }
    sig.add(L.map((b) => b.sid + b.kind + b.pc).join(","));
  }
  assert.ok(sig.size >= 30, "60 天裡不同的組合太少：" + sig.size);
  assert.deepEqual([...ns].sort(), [1, 2], "1 個、2 個的日子都要有");
  assert.deepEqual([...kinds].sort(), ["yy", "zs"], "兩種懸賞都要出現");
  assert.ok(Array.isArray(A.c.btyPick("亂寫")), "日子讀不懂也不會壞");
  /* btyToday 照 cjDay（早上 4 點換日的那個日子）挑 */
  A.c.__day = "2026-12-05"; assert.deepEqual(J(A.G("btyToday()")), J(A.c.btyPick("2026-12-05")));
});

test("跟常遇春當天擺陣的那一派錯開（真的 sfzCySid，400 天）", () => {
  const A = load();
  let hit = 0;
  for (const d of days(400, 2026, 0, 1)) { const cy = A.c.sfzCySid(d); assert.ok(cy); for (const b of A.c.btyPick(d)) assert.notEqual(b.sid, cy, d + " 跟常遇春同一派 " + cy); if (A.c.btyPick(d, undefined, "").some((b) => b.sid === cy)) hit++ }
  assert.ok(hit > 0, "不避開的話本來會撞到（這項才有意義）：" + hit);
});

test("讓子盤面合法（真的 core.js）：開局擺好只少一子、雙方將帥都在、紅方有棋可走、沒被將；戰書少掌門的子、雲遊棋客少玩家的子", (t) => {
  if (!CORE) return t.skip("沒有 core.js");
  const A = load();
  assert.equal(A.G("BTY_START"), CORE.START.split(" ")[0], "開局盤面跟 core.js 一樣");
  const S0 = CORE.parseFen(CORE.START.split(" ")[0]);
  for (const side of ["r", "b"]) for (let pc = 0; pc < 4; pc++) {
    const f = A.c.btyFen(side, pc); assert.ok(f, side + pc);
    const b = CORE.parseFen(f); assert.equal(b.length, 90);
    assert.ok(b.includes("k") && b.includes("K"), side + pc + " 將帥都在");
    const diff = S0.map((x, i) => (x !== b[i] ? i : -1)).filter((i) => i >= 0);
    assert.equal(diff.length, 1, side + pc + " 只少一子"); assert.equal(b[diff[0]], null);
    const gone = S0[diff[0]]; assert.ok(side === "r" ? /[NC]/.test(gone) : /[nc]/.test(gone), side + pc + " 拿掉的是那一方的馬或炮：" + gone);
    assert.ok(CORE.legal(b, "r").length > 0 && !CORE.inCheck(b, "r") && !CORE.inCheck(b, "b"), side + pc + " 局面能下");
  }
  assert.equal(A.c.btyFen("x", 0), ""); assert.equal(A.c.btyFen("r", 9), "");
  /* 掌門有執紅的、有執黑的，兩種懸賞都對 */
  for (const m of A.c.OSC.MST) for (const kind of ["zs", "yy"]) {
    const b = { day: day0, sid: m.sid, kind, pc: 2, key: day0 + "|" + kind }, a = J(A.c.btyArgs(b, m, 10));
    const ms = A.c.OSC.mside(m), me = ms === "r" ? "b" : "r";
    assert.equal(a.human, me, "玩家執掌門的對面"); assert.equal(a.journey, "inn:" + m.id); assert.equal(a.lv.turn, "r");
    const bd = CORE.parseFen(a.lv.fen), loser = kind === "zs" ? ms : me, cann = loser === "r" ? "C" : "c";
    assert.equal(bd.filter((x) => x === cann).length, 1, m.sid + kind + " 少一門炮的是 " + loser);
    assert.equal(bd.filter((x) => x === (loser === "r" ? "c" : "C")).length, 2, m.sid + kind + " 另一方炮沒少");
  }
});

test("一天一次修為：同一天同一個懸賞贏兩次只給一次（鍵含日期）；隔天的懸賞可以再拿；同一天兩個懸賞各給一次", () => {
  const A = load(), b = A.c.btyPick(day0)[0];
  A.c.btyStart(b.sid, b.kind);
  assert.equal(A.calls.start.length, 1); assert.ok(A.calls.start[0][1].lv && A.calls.start[0][1].lv.fen, "開局帶讓子盤面");
  assert.equal(A.mem.zmCur.bty, day0 + "|" + b.kind + "|" + b.sid); assert.equal(A.loc.hash, "#/journey/play");
  finish(A, "me"); A.c.btyStart(b.sid, b.kind); finish(A, "me", "g2");
  assert.deepEqual(A.calls.xp, [[A.G("BTY_XP")[b.kind], "bty:" + day0 + ":" + b.kind]], "同一天只給一次");
  assert.ok(A.mem.sfzBty.w[day0 + "|" + b.kind]);
  /* 隔天：新的懸賞再拿 */
  const d1 = "2026-12-03"; A.c.__day = d1; const b1 = A.c.btyPick(d1)[0];
  A.c.btyStart(b1.sid, b1.kind); finish(A, "me", "g3");
  assert.equal(A.calls.xp.length, 2); assert.equal(A.calls.xp[1][1], "bty:" + d1 + ":" + b1.kind);
  /* 一天兩個懸賞的日子：兩個各給一次 */
  const d2 = days(60).find((d) => A.c.btyPick(d).length === 2); assert.ok(d2);
  const B = load({ day: d2 }), L = J(B.c.btyPick(d2));
  for (const x of L) { B.c.btyStart(x.sid, x.kind); finish(B, "me"); B.c.btyStart(x.sid, x.kind); finish(B, "me") }
  assert.deepEqual(B.calls.xp.map((x) => x[1]).sort(), L.map((x) => "bty:" + d2 + ":" + x.kind).sort());
  assert.deepEqual(B.calls.xp.map((x) => x[0]).sort((p, q) => p - q), [30, 60], "戰書 30、雲遊棋客 60");
  /* 存檔只留最近 8 筆 */
  const C = load(); const w = {}; for (const d of days(12)) w[d + "|zs"] = 1; C.mem.sfzBty = { w }; C.c.btySet(C.c.btyGet()); assert.equal(Object.keys(C.mem.sfzBty.w).length, 8);
});

test("輸、和、中途離開（接著下原本那一盤）、一般掌門盤、偽造別派的懸賞都不給修為", () => {
  const b = load().c.btyPick(day0)[0];
  for (const w of ["opp", null]) { const A = load(); A.c.btyStart(b.sid, b.kind); finish(A, w); assert.equal(A.calls.xp.filter((x) => /^bty:/.test(x[1])).length, 0, "結果 " + w); assert.ok(!A.mem.sfzBty, "沒記領過") }
  { const A = load({ fresh: false }); A.c.btyStart(b.sid, b.kind); assert.ok(!("bty" in A.mem.zmCur), "接著下原本那一盤：拿掉 bty"); finish(A, "me"); assert.equal(A.calls.xp.filter((x) => /^bty:/.test(x[1])).length, 0) }
  { const A = load(), m = A.c.OSC.MST.find((x) => x.sid === b.sid); A.mem.zmCur = { id: m.id, rl: 10, c: "x_bing" }; finish(A, "me"); assert.equal(A.calls.xp.filter((x) => /^bty:/.test(x[1])).length, 0, "一般掌門盤") }
  { const A = load(), other = ids10().find((s) => !A.c.btyPick(day0).some((x) => x.sid === s)), m = A.c.OSC.MST.find((x) => x.sid === other);
    A.mem.zmCur = { id: m.id, rl: 10, c: "x_bing", bty: day0 + "|zs|" + other }; finish(A, "me"); assert.equal(A.calls.xp.filter((x) => /^bty:/.test(x[1])).length, 0, "那一天沒掛在這一派");
    assert.equal(A.c.btyStart(other, "zs"), null, "沒掛懸賞的派開不了"); assert.equal(A.calls.start.length, 0) }
});

test("讓子盤不動掌門強度（zm.adj 還原成開局前）；一般掌門盤照舊調強度；戰績照記", () => {
  const A = load(), b = A.c.btyPick(day0)[0], m = A.c.OSC.MST.find((x) => x.sid === b.sid);
  A.c.btyStart(b.sid, b.kind); finish(A, "me");
  assert.ok(!A.mem.zm.adj || A.mem.zm.adj[m.id] === undefined, "懸賞盤贏了不調強"); assert.equal(A.mem.zm.r.x_bing[m.id].w, 1, "戰績照記");
  A.mem.zm.adj = { [m.id]: 12 }; A.c.btyStart(b.sid, b.kind); finish(A, "opp", "g2"); assert.equal(A.mem.zm.adj[m.id], 12, "懸賞盤輸了不調弱");
  A.mem.zmCur = { id: m.id, rl: 12, c: "x_bing" }; finish(A, "me", "g3"); assert.equal(A.mem.zm.adj[m.id], 13, "一般掌門盤照舊");
});

test("懸賞盤不算第一勝（開發者 12/02 選單）：懸賞盤贏了不給、也不記帳號第一勝 +30；之後一般掌門盤贏照樣拿到 +30", () => {
  const A = load(), b = A.c.btyPick(day0)[0], m = A.c.OSC.MST.find((x) => x.sid === b.sid);
  A.c.btyStart(b.sid, b.kind); finish(A, "me");
  assert.ok(!A.calls.xp.some((x) => /^zm:/.test(x[1])), "懸賞盤不給第一勝 +30"); assert.ok(!(A.mem.oscClaim || {})["zm:" + m.id], "也不寫 claim");
  assert.equal(A.calls.xp.filter((x) => /^bty:/.test(x[1])).length, 1, "懸賞自己的修為照給");
  A.mem.zmCur = { id: m.id, rl: 10, c: "x_bing" }; finish(A, "me", "g9");
  assert.deepEqual(A.calls.xp.filter((x) => /^zm:/.test(x[1])).map((x) => x[0]), [30], "一般掌門盤贏照樣 +30");
});

test("再下一盤：今天的懸賞照樣讓子、zmCur 補回 bty；換了日子就照一般掌門盤", () => {
  const A = load(), b = A.c.btyPick(day0)[0], m = A.c.OSC.MST.find((x) => x.sid === b.sid);
  A.c.btyStart(b.sid, b.kind); const lv0 = A.calls.start[0][1].lv;
  const r = J(A.c.zmAgainArgs("inn:" + m.id)); assert.deepEqual(r.lv, lv0); assert.equal(A.mem.zmCur.bty, day0 + "|" + b.kind + "|" + b.sid);
  A.c.__day = "2026-12-03"; const r2 = J(A.c.zmAgainArgs("inn:" + m.id)); assert.ok(!r2.lv, "隔天再下一盤不讓子"); assert.ok(!("bty" in A.mem.zmCur));
  const B = load(); B.mem.zmCur = { id: m.id, rl: 10, c: "x_bing" }; assert.ok(!J(B.c.zmAgainArgs("inn:" + m.id)).lv, "一般掌門盤不受影響");
});

test("山門小卡：有懸賞的派才有那一段、按鈕有旁白名稱、按了走 jStart；拿過變「再下一盤」；沒隊伍不給按；英文模式整段英文", () => {
  const A = load(), L = J(A.c.btyPick(day0)), b = L[0];
  const h = A.c.jhKickHTML(b.sid, "x_bing");
  assert.ok(h.includes('data-bty="' + b.kind + '"') && h.includes('data-btys="' + b.sid + '"') && /aria-label="[^"]+"/.test(h), h);
  assert.ok(h.endsWith("[kick:" + b.sid + "]"), "踢館戰書那一段照舊接在後面");
  assert.ok(h.includes(b.kind === "zs" ? "敵派戰書" : "雲遊棋客"));
  const none = ids10().find((s) => !L.some((x) => x.sid === s)); assert.equal(A.c.jhKickHTML(none, "x_bing"), "[kick:" + none + "]");
  assert.ok(!A.c.jhKickHTML(b.sid, "").includes("data-bty="), "沒隊伍不給按");
  /* 按鈕接線：假的 box */
  const btn = { dataset: { bty: b.kind, btys: b.sid }, onclick: null }, box = { querySelectorAll: (s) => (s === "[data-bty]" ? [btn] : []) };
  A.c.jhKickBind(box, "x_bing"); btn.onclick(); assert.equal(A.calls.start.length, 1); assert.equal(A.calls.start[0][0], "inn:" + A.c.OSC.MST.find((x) => x.sid === b.sid).id);
  finish(A, "me"); assert.ok(A.c.jhKickHTML(b.sid, "x_bing").includes("再下一盤"));
  const E = load({ en: true }), he = E.c.btyHTML(b.sid, "x_bing");
  assert.ok(he.length > 50 && !CJK.test(he), "英文模式沒有中文：" + he);
  assert.ok(!CJK.test(E.c.btyHTML(b.sid, "")));
});

test("〔原始碼〕接線：m.html 在 07sfz-secret2 後面 include；存檔鍵補進 JOURNEY_KEYS／JK；07z9b、07z9-school、05b 沒改；名稱都是 bty 開頭、別的模組沒有同名；沒有 // 註解、CRLF、控制字元", () => {
  assert.ok(HTML.includes("//#include m/07sfz-secret2.js\n//#include m/07sfz-bounty.js\n"));
  for (const k of ["07z9-school.js", "07z9b-jianghu.js", "07-legend.js", "07sfz-secret2.js"]) assert.ok(HTML.indexOf("//#include m/" + k) < HTML.indexOf("//#include m/07sfz-bounty.js"), k + " 要在前面");
  const A = load(); assert.ok(A.c.JOURNEY_KEYS.includes("m_sfzBty") && A.c.JK.has("m_sfzBty"));
  assert.ok(!JH.includes("bty") && !OS.includes("btyEnd") && !rd("xiangqi-db/m/05b-save.js").includes("sfzBty"), "07z9b、07z9-school、05b 沒改");
  for (const w of ["jhKickHTML", "jhKickBind", "Jianghu", "zmGameEnd", "zmAgainArgs"]) assert.ok(SRC.includes("!" + w + ".bty") && SRC.includes(w + ".bty=1"), w + " 只包一次");
  assert.ok(SRC.includes("btyDeco(v)") && SRC.includes('querySelectorAll(".jh-spot[data-sid]")'), "長卷標記");
  assert.ok(!SRC.includes("\r")); assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(SRC), "控制字元"); assert.ok(!SRC.includes("//"), "不准 // 註解");
  const names = [...SRC.matchAll(/^(?:const|let|function|async function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  assert.ok(names.length > 20);
  for (const n of names) assert.ok(/^(bty|BTY_)/.test(n), "名稱要 bty 開頭：" + n);
  const DIR = path.join(ROOT, "xiangqi-db", "m"), others = fs.readdirSync(DIR).filter((f) => f.endsWith(".js") && f !== "07sfz-bounty.js").map((f) => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n");
  /* W368（12/09）：原本 \s*(=|\() 連「呼叫」btyToday()、typeof btyToday=== 也算，別的模組一呼叫懸賞就紅；這一項要防的是同名定義互相蓋掉，
     改成只擋定義（function（含生成器 function*，#633 審查）／const／let／var／class）和賦值（名稱＝，不含 ==／===），呼叫可以 */
  const BTYN = "(?:bty[A-Z]\\w*|BTY_\\w+)";
  const DEF = new RegExp("\\b(?:function\\s*\\*?\\s*|(?:const|let|var|class)\\s+)" + BTYN + "\\b|\\b" + BTYN + "\\s*=(?!=)");
  assert.ok(!DEF.test(others), "別的模組沒有定義或賦值 bty 開頭的名稱");
  /* 自我檢查：定義、賦值要抓到；呼叫、typeof 比較不算 */
  for (const bad of ["function btyX(){}", "const btyX=1", "let BTY_A=[]", "var btyQ", "btyX=function(){}", "btyX = 2", "class btyK{}", "function*btyG(){}", "function *btyG(){}", "function* btyG(){}"]) assert.ok(DEF.test(bad), "要抓到：" + bad);
  for (const ok of ["if(typeof btyToday===\"function\")btyToday()", "const t=btyL(\"a\",\"b\")", "x=btyGet().w", "homeRecBty()", "f(btyToday)"]) assert.ok(!DEF.test(ok), "不該抓：" + ok);
});

/* 改壞驗證：同一套行為檢查（check）對原本的程式要全過，對每一種改壞的版本都要抓到 */
test("改壞驗證：挑選改成固定、不避開常遇春、修為不去重、輸了也給、盤面少了將、強度沒還原，都抓得到", (t) => {
  if (!CORE) return t.skip("沒有 core.js");
  function check(src) {
    try {
      const A = load({}, src), D = days(60);
      if (new Set(D.map((d) => J(A.c.btyPick(d)).map((b) => b.sid + b.kind).join())).size < 10) return "跨日不換";
      if (days(400, 2026, 0, 1).some((d) => A.c.btyPick(d).some((b) => b.sid === A.c.sfzCySid(d)))) return "撞常遇春";
      for (const side of ["r", "b"]) for (let pc = 0; pc < 4; pc++) { const f = A.c.btyFen(side, pc), b = f ? CORE.parseFen(f) : []; if (!f || !b.includes("k") || !b.includes("K") || b.filter(Boolean).length !== 31) return "盤面不合法" }
      const b = A.c.btyPick(day0)[0], m = A.c.OSC.MST.find((x) => x.sid === b.sid);
      const L = load({}, src); L.c.btyStart(b.sid, b.kind); finish(L, "opp"); if (L.calls.xp.length) return "輸了也給";
      A.c.btyStart(b.sid, b.kind); finish(A, "me"); A.c.btyStart(b.sid, b.kind); finish(A, "me"); if (A.calls.xp.filter((x) => /^bty:/.test(x[1])).length !== 1) return "修為不去重";
      { const F = load({}, src); F.c.btyStart(b.sid, b.kind); finish(F, "me"); if (F.calls.xp.some((x) => /^zm:/.test(x[1])) || (F.mem.oscClaim || {})["zm:" + m.id]) return "第一勝沒擋" }
      if (A.mem.zm.adj && A.mem.zm.adj[m.id] !== undefined) return "強度沒還原";
      return "";
    } catch (e) { return "例外：" + e.message }
  }
  assert.equal(check(SRC), "", "原本的程式要全過");
  const M = [
    [['h=btyHash("w90:"+day)', 'h=btyHash("w90:")'], ['btyHash("w90s:"+day+":"+i)', 'btyHash("w90s:"+i)'], ['btyHash("w90p:"+day+":"+i)', 'btyHash("w90p:"+i)'], "跨日不換"],
    [["const pool=ids.filter(x=>x!==cy)", "const pool=ids.filter(x=>x!==null)"], "撞常遇春"],
    [["const S=btyGet();if(S.w[b.key])return 0;", "const S=btyGet();"], "修為不去重"],
    [["if(st.result.w!==st.human)return 0;", ""], "輸了也給"],
    [['const BTY_PC=[["n",0,1],', 'const BTY_PC=[["k",0,4],'], "盤面不合法"],
    [["if(Number.isInteger(prev))z.adj[m.id]=prev;else delete z.adj[m.id];store.set(\"zm\",z)", ""], "強度沒還原"],
    [["if(C&&C.bty&&m&&C.id===m.id)return 0", "if(0)return 0"], "第一勝沒擋"],
  ];
  for (const row of M) {
    const want = row[row.length - 1]; let s = SRC;
    for (const [a, b] of row.slice(0, -1)) { assert.ok(s.includes(a), "改壞的位置要找得到：" + a); s = s.replace(a, b) }
    const got = check(s); console.log("改壞：" + want + " → 抓到「" + got + "」");
    assert.equal(got, want, "改壞：" + want);
  }
});
