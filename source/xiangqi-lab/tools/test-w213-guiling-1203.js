/* W213（12/2 開發者選單「兩手內將死才過關」）：古戰場桂陵之戰（qin_1）特製局。
   用 vm 載入真的 07c-canju.js（解題畫面、解答樹判定）和 07g-battle.js（挑題、特製局、battleXM、蓋印），讀真的 data/canju/battles2.json、canju-set.json、tags.json，
   假畫面上照玩家的點法一格一格點棋盤，看有沒有蓋上「已攻下」的印（battleSeal）、狀態列和說明寫什麼。
   盤面另外用 core.js 獨立重算（不讀特製局的解答樹）：俥九平四是唯一兩步殺、黑方只有車9平6、紅方第二手只有俥四進二殺。
   改壞驗證：把特製局的判定實際改壞（只要第一手對就過關、任何將軍都算、救傌也算、特製局沒接上、走錯不說明），同一套檢查要抓得到。
   用法 node --test xiangqi-lab/tools/test-w213-guiling-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json"))) || path.join(__dirname, "..", "site");
const C = require(path.join(SITE, "core.js"));
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const SRC = M("07g-battle.js"), CJ = M("07c-canju.js");
/* W159 起 07g 挑題讀難度表 DIFF（05b-save.js），照抄真的那一段，不自己編數字 */
const DIFFSRC = M("05b-save.js").match(/const DIFF=\[[\s\S]*?\];/)[0].replace("const DIFF=", "var DIFF=");
const FEN = "5k3/9/8r/9/R8/8N/9/9/9/4K4";

/* ---------- 載入：07c-canju.js＋07g-battle.js 整檔，其他模組用假的 ---------- */
function load(src) {
  const mem = {}, Q = [], el = {}, sheets = [], modals = [];
  const E = (id) => el[id] || (el[id] = { id, innerHTML: "", textContent: "", isConnected: true, append() { }, querySelector: () => null, querySelectorAll: () => [], scrollIntoView() { } });
  const fetchF = (u) => { const p = path.join(SITE, String(u)); return Promise.resolve(fs.existsSync(p) ? { ok: true, status: 200, json: () => Promise.resolve(JSON.parse(fs.readFileSync(p, "utf8"))) } : { ok: false, status: 404, json: () => Promise.reject(new Error("404")) }) };
  const x = {
    console: { log() { }, warn() { }, error() { } }, Promise, Date, Math, JSON, Object, Array, String, Number, Set, Map, Error, RegExp, Infinity, isNaN, parseInt, Symbol,
    XQCore: C, fetch: fetchF, location: { hash: "#/canju/b/qin/0" }, sessionStorage: { getItem: () => null, setItem() { }, removeItem() { } },
    setTimeout: (f) => { Q.push(f); return Q.length }, clearTimeout() { },
    document: { getElementById: () => ({}), createElement: () => ({ style: {} }), head: { append() { } }, documentElement: { lang: "zh-Hant" } },
    store: { get: (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d, set: (k, v) => { mem[k] = v == null ? v : JSON.parse(JSON.stringify(v)) } },
    diffNow: () => 3, diffOf: () => ({ band: [3, 5], n: "說書" }), SHIP_ROUTE: ["qin", "han"], SHIP_PLAN: {}, shipPuzzles: () => [], shipBank: () => Promise.resolve(),
    eraLocked: () => false, eraLockMsg: () => "", eraLabel: () => "秦", shipShort: () => "秦", esc: (s) => String(s == null ? "" : s),
    stillHere: (ms, f) => Q.push(f), modal: (h) => modals.push(h), sheet: (t, f) => { const bx = { innerHTML: "", querySelector: () => null, querySelectorAll: () => [] }; f(bx); sheets.push({ t, h: bx.innerHTML }) }, closeSheet() { },
    setTop() { }, setTabs() { }, toast() { }, vibrate() { }, actionBar() { }, navReplace() { }, route() { }, goUp() { }, confirmBox: (m, f) => f(),
    Board: (cb) => { x.tapBoard = cb; return { svg: {}, draw() { } } }
  };
  x.window = x; vm.createContext(x); vm.runInContext(DIFFSRC, x, { filename: "05b-save.js（DIFF）" });
  vm.runInContext(CJ, x, { filename: "07c-canju.js" }); vm.runInContext(src, x, { filename: "07g-battle.js" });
  x.cjXMode = (id) => { const m = /^b\/(\w+)\/(\d+)$/.exec(id); return m ? x.battleXM(m[1], +m[2]) : null };
  Q.length = 0;   /* 07c 檔尾的 cjGuardNote 計時器不跑 */
  const flush = async () => { for (let n = 0; n < 400; n++) { await new Promise((r) => setImmediate(r)); if (!Q.length) { await new Promise((r) => setImmediate(r)); if (!Q.length) return } else Q.shift()() } };
  return { x, mem, el, E, sheets, modals, flush };
}

/* 從古戰場頁打開桂陵之戰：先挑題（battlePicks），再開解題頁；moves＝玩家依序點的著法（ICCS），回傳畫面上看得到的東西 */
async function play(src, moves) {
  const L = load(src), { x, mem, E, flush } = L;
  await x.battlePicks("qin"); await flush();
  const pick = vm.runInContext('BATTLE_PK["qin|"+BTL_PK_DN][0]', x);
  const v = { className: "", innerHTML: "", isConnected: true, querySelector: (q) => E(q) };
  x.CanjuPlay(v, "b/qin/0"); await flush();
  const log = [];
  for (const u of moves) {
    const before = E("#stat").textContent;
    x.tapBoard(C.parseSq(u.slice(0, 2))); x.tapBoard(C.parseSq(u.slice(2, 4))); await flush();
    log.push({ u, stat: E("#stat").textContent, note: E("#note").textContent, moved: E("#stat").textContent !== before });
  }
  const seal = ((mem.battleSeal || {}).qin || {}).qin_1 || null;
  return { pick, log, seal, sheets: L.sheets, P: vm.runInContext("typeof BATTLE_D!=='undefined'&&BATTLE_D?BATTLE_D.byId[" + JSON.stringify(pick) + "]:null", x), x };
}

/* ---------- 檢查（回傳違反了哪幾條；真的程式要一條都沒有） ---------- */
async function violations(src) {
  const V = [], must = (ok, msg) => { if (!ok) V.push(msg) };
  try {
    /* ① 正解兩手過關、⑤ 黑方應著是 i7f7 */
    const a = await play(src, ["a5f5"]);
    must(a.pick === "btsp-guiling", "桂陵之戰沒換成特製局（配到 " + a.pick + "）");
    must(a.P && a.P.fen === FEN, "特製局盤面不對");
    must(!a.seal, "只走第一手就蓋印（應該要兩手）");
    must(/對方應：車9平6/.test(a.log[0].note), "第一手後黑方應著不是車9平6：" + a.log[0].note);
    const ok = await play(src, ["a5f5", "f5f7"]);
    must(!!ok.seal && ok.seal.id === "btsp-guiling", "走完正解沒蓋印");
    must(/解開/.test(ok.log[1].stat), "第二手後沒有解開：" + ok.log[1].stat);
    must(ok.sheets.some((s) => /圍魏救趙/.test(s.h) && /攻其必救/.test(s.h)), "解完卡沒寫圍魏救趙的說明");
    /* ② 第一手救傌：四種救法都不過關，要說明孫臏不硬碰最強的地方 */
    for (const u of ["i4h2", "i4g3", "i4g5", "i4h6"]) {
      const r = await play(src, [u, "f5f7"]);
      must(!r.seal, u + "（救傌）卻蓋印");
      must(/^✘/.test(r.log[0].stat), u + "（救傌）狀態不是走錯：" + r.log[0].stat);
      must(/救傌/.test(r.log[0].note) && /最強的地方/.test(r.log[0].note) && /回頭救/.test(r.log[0].note), u + "（救傌）說明不對：" + r.log[0].note);
    }
    /* ③ 第一手其他著法（含將軍 a5a9、動帥、平到別路）：不過關、有說明 */
    for (const u of ["a5a9", "a5e5", "a5a6", "e0e1", "e0d0"]) {
      const r = await play(src, [u]);
      must(!r.seal, u + " 卻蓋印"); must(/^✘/.test(r.log[0].stat), u + " 狀態不是走錯：" + r.log[0].stat);
      must(/非救不可/.test(r.log[0].note) && /回頭救/.test(r.log[0].note), u + " 說明不對：" + r.log[0].note);
    }
    /* ④ 第一手對、第二手走別的：不過關、有說明；走錯後再走對才過關 */
    for (const u of ["f5f6", "i4g5", "f5e5", "e0d0"]) {
      const r = await play(src, ["a5f5", u]);
      must(!r.seal, "第二手 " + u + " 卻蓋印"); must(/^✘/.test(r.log[1].stat), "第二手 " + u + " 狀態不是走錯：" + r.log[1].stat);
      must(/回頭擋將/.test(r.log[1].note), "第二手 " + u + " 說明不對：" + r.log[1].note);
    }
    const back = await play(src, ["a5f5", "f5f6"]);
    must(!back.seal, "第二手走錯就蓋印");
  } catch (e) { V.push("執行出錯：" + (e && e.message)) }
  return V;
}

test("桂陵之戰特製局：正解兩手過關、救傌或其他著法不過關且有說明（真的 07c 解題畫面＋07g 挑題）", async () => {
  assert.deepEqual(await violations(SRC), []);
});

test("走錯一次後退回重想、再走正解，照樣打下來（但記走錯、不算完美）", async () => {
  const L = load(SRC), { x, mem, E, flush } = L;
  /* 「退回重想」：走錯後 actionBar 收到的第一顆鈕 */
  let acts = null; x.actionBar = (el, a) => { acts = a };
  await x.battlePicks("qin"); await flush();
  const v = { className: "", innerHTML: "", isConnected: true, querySelector: (q) => E(q) };
  x.CanjuPlay(v, "b/qin/0"); await flush();
  const tap = async (u) => { x.tapBoard(C.parseSq(u.slice(0, 2))); x.tapBoard(C.parseSq(u.slice(2, 4))); await flush() };
  const backBtn = async () => { assert.ok(acts && acts[0][0] === "back", "走錯後有「退回重想」"); acts[0][3](); await flush() };
  await tap("i4g5"); assert.match(E("#stat").textContent, /^✘/); await backBtn();
  await tap("a5f5"); assert.match(E("#note").textContent, /對方應：車9平6/);
  await tap("f5f6"); assert.match(E("#stat").textContent, /^✘/); await backBtn();
  assert.equal(mem.battleSeal, undefined, "走錯兩次都還沒蓋印");
  await tap("f5f7");
  const s = mem.battleSeal.qin.qin_1; assert.equal(s.id, "btsp-guiling");
  assert.ok(L.sheets.some((q) => /走錯 2 次/.test(q.h)), "解完卡寫走錯 2 次");
});

test("其他場配到的題跟沒有特製局時一模一樣（特製局不擠掉別場的題）", async () => {
  const off = SRC.replace("const BTSP={qin_1:BTSP_GUILING};", "const BTSP={};");
  assert.notEqual(off, SRC);
  const a = load(SRC), b = load(off);
  await a.x.battlePicks("qin"); await b.x.battlePicks("qin");
  const pa = JSON.parse(vm.runInContext("JSON.stringify(BATTLE_PK)", a.x)), pb = JSON.parse(vm.runInContext("JSON.stringify(BATTLE_PK)", b.x));
  let diff = 0;
  for (const k of Object.keys(pb)) pb[k].forEach((id, i) => { if (pa[k][i] !== id) { diff++; assert.equal(k + ":" + i + ":" + pa[k][i], "qin|" + vm.runInContext("BTL_PK_DN", a.x) + ":0:btsp-guiling") } });
  assert.equal(diff, 1);
  assert.notEqual(pb["qin|" + vm.runInContext("BTL_PK_DN", a.x)][0], null, "沒有特製局時這一場本來有配題");
});

test("盤面用 core.js 獨立重算：俥九平四是唯一兩步殺、黑方只有車9平6、紅方第二手只有俥四進二殺；解答樹的錯著清單涵蓋全部合法著", () => {
  const b0 = C.parseFen(FEN), mv = (b, u) => C.make(b, C.parseSq(u.slice(0, 2)), C.parseSq(u.slice(2, 4)));
  const L = (b, s) => C.legal(b, s).map(([f, t]) => C.iccs(f, t));
  const mated = (b, s) => C.inCheck(b, s) && C.legal(b, s).length === 0;
  const mateIn1 = (b) => L(b, "r").filter((u) => mated(mv(b, u), "b"));
  const mateIn2 = (b) => L(b, "r").filter((u) => { const b1 = mv(b, u); if (mated(b1, "b")) return true; const R = L(b1, "b"); return R.length > 0 && R.every((r) => mateIn1(mv(b1, r)).length > 0) });
  assert.equal(L(b0, "r").length, 23);
  assert.deepEqual(mateIn1(b0), [], "沒有一步殺");
  assert.deepEqual(mateIn2(b0), ["a5f5"], "唯一兩步殺是俥九平四");
  const b1 = mv(b0, "a5f5");
  assert.ok(C.inCheck(b1, "b"), "俥九平四是將軍");
  assert.ok(L(b0, "b").includes("i7i4"), "開局黑車正在捉紅傌");
  assert.deepEqual(L(b1, "b"), ["i7f7"], "黑方唯一應著車9平6");
  const b2 = mv(b1, "i7f7");
  assert.deepEqual(mateIn1(b2), ["f5f7"], "唯一殺著俥四進二");
  assert.equal(C.notate(b0, C.parseSq("a5"), C.parseSq("f5")), "俥九平四");
  assert.equal(C.notate(b1, C.parseSq("i7"), C.parseSq("f7")), "車9平6");
  assert.equal(C.notate(b2, C.parseSq("f5"), C.parseSq("f7")), "俥四進二");
  /* 特製局資料（從 07g 實際載入）的解答樹：第一層、第二層的錯著＝全部合法著扣掉解答 */
  const { x } = load(SRC), P = JSON.parse(vm.runInContext("JSON.stringify(BTSP_GUILING)", x)), W = (n) => String(n.w).split(";").map((e) => e.split(" ")[0]).sort();
  assert.deepEqual(Object.keys(P.tree.o), ["a5f5"]); assert.equal(P.tree.o.a5f5[0], "i7f7");
  assert.deepEqual(W(P.tree), L(b0, "r").filter((u) => u !== "a5f5").sort());
  assert.deepEqual(Object.keys(P.tree.o.a5f5[1].o), ["f5f7"]); assert.equal(P.tree.o.a5f5[1].o.f5f7[1], null);
  assert.deepEqual(W(P.tree.o.a5f5[1]), L(b2, "r").filter((u) => u !== "f5f7").sort());
  assert.deepEqual(P.line, ["a5f5", "i7f7", "f5f7"]); assert.equal(P.n, 2); assert.equal(P.side, "r");
});

test("改壞驗證：只要第一手對就過關、任何將軍都算、救傌也算、特製局沒接上、走錯不說明，檢查都會抓到", async () => {
  const MUT = [
    ["只要第一手對就過關", 'tree:{o:{a5f5:["i7f7",{o:', 'tree:{o:{a5f5:["",null],x0x0:["i7f7",{o:'],
    ["任何將軍都算（俥九進四將軍也過關）", "tree:{o:{a5f5:", 'tree:{o:{a5a9:["",null],a5f5:'],
    ["救傌也算過關", "tree:{o:{a5f5:", 'tree:{o:{i4g5:["",null],a5f5:'],
    ["第二手任何著法都算", '{o:{f5f7:["",null]}', '{o:{f5f7:["",null],f5f6:["",null],f5e5:["",null],i4g5:["",null],e0d0:["",null]}'],
    ["特製局沒接上（照舊從題庫挑題）", "if(sp&&battleMode(c)===\"puzzle\")", "if(0&&sp)"],
    ["走錯不說明", "function btspWrong(P,u,step){", "function btspWrong(P,u,step){return\"\";"],
    ["救傌跟其他著法說同一句", "String(u).slice(0,2)===P.wh?P.w0h", "false?P.w0h"],
  ];
  for (const [nm, a, b] of MUT) {
    assert.ok(SRC.includes(a), "改壞「" + nm + "」找不到要改的字");
    const V = await violations(SRC.replace(a, b));
    if (process.env.W213_DEBUG) console.log("改壞「" + nm + "」抓到：" + V.join("｜"));
    assert.ok(V.length > 0, "改壞「" + nm + "」檢查沒抓到");
  }
});
