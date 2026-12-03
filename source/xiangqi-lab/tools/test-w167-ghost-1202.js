/* W167 第一支（12/02）古譜顯靈（m/07gp-ghost.js）：挑戰電腦、快速對局開局照古譜走，第 6 手以後、第 12 手為止吻合某局主變，就浮出書頁「《書名》・局名」＋一句書介紹；這盤沒輸就收進 gpSeen。
   W290：三本古譜的評註欄是現代網友加注、授權不明，這一檔不准讀那一欄；畫面上只能有古譜的局名和我們自己寫的書介紹。
   07gp-ghost.js 整支在 vm 裡跑；古譜用真的 data/juzhongmi.json、meihuapu.json、kaiju.json（另外自己獨立重算「標準開局、主變從第 1 手」來對局數），
   存檔、吐司、旁白用假的記下呼叫；沒有 document，所以顯靈走「只出一行吐司」那條路（書頁的畫面證據另附）。接線用原始碼比對（標〔原始碼〕）。
   最後一項是改壞驗證：把程式改壞幾種，同一套檢查都要抓得到。
   用法：node source/run-tests.js test-w167-ghost-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07gp-ghost.js"), HTML = rd("xiangqi-db/m.html"), CG = rd("xiangqi-db/m/08b-cpugame.js"), RS = rd("xiangqi-db/m/07m4-resume.js");
const DATA = [path.join(ROOT, "xiangqi-lab", "site", "data"), path.join(ROOT, "..", "data")].find((p) => fs.existsSync(path.join(p, "meihuapu.json")));
const BOOKS = DATA ? ["juzhongmi", "meihuapu", "kaiju"].map((k) => JSON.parse(fs.readFileSync(path.join(DATA, k + ".json"), "utf8"))) : null;
const J = (x) => JSON.parse(JSON.stringify(x));
/* 獨立重算用的標準開局（直接照 data 的排法寫出 90 格，不用模組裡的常數） */
const STD = [..."rnbakabnr", ...Array(9).fill(null), null, "c", null, null, null, null, null, "c", null, "p", null, "p", null, "p", null, "p", null, "p",
  ...Array(18).fill(null), "P", null, "P", null, "P", null, "P", null, "P", null, "C", null, null, null, null, null, "C", null, ...Array(9).fill(null), ..."RNBAKABNR"];
const isStd = (b) => Array.isArray(b) && b.length === 90 && b.every((x, i) => (x || null) === STD[i]);
const MARK = "【網友評註不准出現】";

function load(o = {}, src = SRC) {
  const mem = Object.assign({}, o.store || {}), calls = { toast: [], say: [], r0: 0 };
  const c = {
    Math, JSON, Date, Number, String, Object, Array, Promise, Map, Set,
    store: { get: (k, d) => (k in mem && mem[k] != null ? J(mem[k]) : d), set: (k, v) => { mem[k] = v == null ? v : J(v) } },
    toast: (s) => calls.toast.push(s), axSay: (s) => calls.say.push(s), esc: (s) => String(s),
    i18nLang: () => (o.en ? "en" : "zh"), blzOn: () => !!o.blitz, focusOn: () => !!o.focus,
    rsTouch: function () { calls.r0++ }, JOURNEY_KEYS: ["m_xp"], JK: new Set(["m_xp"]),
  };
  vm.createContext(c);
  vm.runInContext(src, c);
  const G = (n) => vm.runInContext(n, c);
  if (o.books !== false) { c.__B = o.books || BOOKS; G("GP_IDX=gpBuild(__B)") }
  return { c, G, mem, calls };
}
/* 一盤棋：挑戰電腦、玩家執紅；mv＝座標著法 */
const game = (id, mv, x = {}) => Object.assign({ id, kind: "cpu", human: "r", start: null, startTurn: "r", journey: null, arena: null, practice: null, result: null,
  moves: mv.map((m, i) => ({ f: m[0], t: m[1], by: i % 2 ? "b" : "r" })) }, x);
/* 照一手一手畫面更新那樣叫 rsTouch（從 from 手到 to 手各叫一次） */
function play(A, id, mv, from = 0, x = {}) { const got = []; for (let n = from; n <= mv.length; n++) { const t0 = A.calls.say.length; A.G("rsTouch")(game(id, mv.slice(0, n), x)); if (A.calls.say.length > t0) got.push(n) } return got }
const mainOf = (it) => it.lines.find((l) => l.parent == null).moves;
const item = (k, id) => BOOKS[["juzhongmi", "meihuapu", "kaiju"].indexOf(k)].items.find((x) => x.id === id);
const MH1 = BOOKS ? mainOf(item("meihuapu", "mh001")) : null;
/* 第 9 手走偏：找一步跟任何一局都對不上的（獨立重算：掃三本書所有主變的前 9 手） */
function offBook(pre) { const all = BOOKS.flatMap((B) => B.items.filter((x) => isStd(x.board)).map(mainOf)); const k = JSON.stringify(pre);
  for (const t of [[64, 65], [64, 66], [60, 51], [62, 53], [66, 57], [68, 59], [85, 76], [87, 76], [86, 76]]) { const mv = pre.concat([t]); if (!all.some((m) => JSON.stringify(m.slice(0, mv.length)) === JSON.stringify(mv))) return t }
  throw new Error("找不到走偏的那一手：" + k) }

test("索引：只收起始盤面是標準開局、主變從第 1 手開始的局；三本的局數跟獨立重算一樣", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  const A = load(), I = A.G("GP_IDX");
  const want = BOOKS.map((B) => B.items.filter((x) => isStd(x.board)).filter((x) => { const m = x.lines.find((l) => l.parent == null); return m && m.start === 1 && m.moves.length >= 6 }).length);
  const got = [0, 0, 0]; for (const e of I.E) got[e.b]++;
  assert.deepEqual(got, want);
  assert.equal(I.N, want[0] + want[1] + want[2]);
  console.log("索引局數（橘中秘、梅花譜、古典開局譜）：", got.join("、"), "共", I.N);
  /* 殘局（起始盤面不是標準開局）一局都不能進來 */
  const nonStd = new Set(BOOKS.flatMap((B) => B.items.filter((x) => !isStd(x.board)).map((x) => x.id)));
  assert.ok(nonStd.size > 100, "《橘中秘》有殘局部分，非標準開局的局要真的存在");
  assert.ok(!I.E.some((e) => nonStd.has(e.id)), "殘局混進索引");
  /* 每一局只收 b、id、no、title、part、mv 六個欄位，主變只留前 12 手 */
  for (const e of I.E) { assert.deepEqual(Object.keys(e).sort(), ["b", "id", "mv", "no", "part", "title"]); assert.ok(e.mv.length >= 6 && e.mv.length <= 12) }
});

test("挑法：同一個前綴對到多局時，取吻合最長的；一樣長照書序《橘中秘》→《梅花譜》→古典開局譜，同一本照局號小的", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  const base = [[70, 67], [7, 24], [88, 69], [1, 20], [89, 88], [8, 7], [88, 34], [33, 42], [34, 33], [25, 16], [33, 42], [16, 15]];
  const mk = (id, no, mv) => ({ id, no, title: "局" + id, part: "", board: STD, lines: [{ id: 0, parent: null, start: 1, moves: mv }] });
  const bk = (items) => ({ items });
  const alt = base.slice(0, 7).concat([[60, 51], [0, 1]]);
  /* ①書序：三本都有一樣的 8 手，選《橘中秘》；②同一本：局號 2 比 5 小，選 2（就算 5 在檔案裡排前面） */
  const A = load({ books: [bk([mk("j5", 5, base.slice(0, 8)), mk("j2", 2, base.slice(0, 8))]), bk([mk("m1", 1, base.slice(0, 8))]), bk([mk("k1", 1, base.slice(0, 8))])] });
  assert.equal(A.c.gpMatch(A.G("GP_IDX"), base.slice(0, 8)).e.id, "j2");
  /* ③最長：《梅花譜》那局吻合 10 手、《橘中秘》只吻合 7 手，就算書序在前也選《梅花譜》 */
  const B = load({ books: [bk([mk("j1", 1, base.slice(0, 7).concat([[60, 51]]))]), bk([mk("m9", 9, base.slice(0, 10))]), bk([])] });
  const m = B.c.gpMatch(B.G("GP_IDX"), base.slice(0, 10));
  assert.equal(m.e.id, "m9"); assert.equal(m.k, 10);
  assert.equal(B.c.gpMatch(B.G("GP_IDX"), alt).e.id, "j1", "走成《橘中秘》那條，就是它");
  /* 真資料：《梅花譜》第 1 局前 8 手，獨立重算吻合最長、書序最前的那局 */
  const all = []; BOOKS.forEach((Bk, bi) => Bk.items.filter((x) => isStd(x.board)).forEach((x) => { const mm = mainOf(x); let k = 0; while (k < 8 && k < mm.length && mm[k][0] === MH1[k][0] && mm[k][1] === MH1[k][1]) k++; all.push({ bi, no: x.no, id: x.id, k }) }));
  const best = all.filter((x) => x.k === 8).sort((a, b) => a.bi - b.bi || a.no - b.no)[0];
  const C = load(); assert.equal(C.c.gpMatch(C.G("GP_IDX"), MH1.slice(0, 8)).e.id, best.id);
});

test("《梅花譜》第 1 局主變走 8 手、第 9 手走偏：第 9 手才顯靈（第 6 手以後）、只顯靈一次，念「古譜顯靈：《梅花譜》局名」", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  const A = load(), mv = MH1.slice(0, 8).concat([offBook(MH1.slice(0, 8))]);
  const got = play(A, "g1", mv);
  assert.deepEqual(got, [9], "只在第 9 手（走偏那一手）顯靈一次");
  assert.equal(A.calls.r0, mv.length + 1, "原本的 rsTouch 每次照樣呼叫");
  const e = A.c.gpMatch(A.G("GP_IDX"), MH1.slice(0, 8)).e;
  assert.equal(A.calls.say[0], "古譜顯靈：《" + ["橘中秘", "梅花譜", "古典開局譜"][e.b] + "》" + e.title);
  assert.equal(A.mem.gpRun.e, ["juzhongmi", "meihuapu", "kaiju"][e.b] + ":" + e.id);
  /* 同一盤再畫幾次（電腦回一手、重整）不再顯靈 */
  const more = mv.concat([[0, 1]]); A.G("rsTouch")(game("g1", more)); A.G("rsTouch")(game("g1", more));
  assert.equal(A.calls.say.length, 1, "一盤只顯靈一次");
  /* 沒有 document（或快棋、專注棋盤）：只出一行吐司 */
  assert.equal(A.calls.toast.length, 1); assert.match(A.calls.toast[0], /^📜 古譜顯靈：《/);
});

test("一路照古譜走滿 12 手就在第 12 手顯靈；第 6 手以前走偏不顯靈；第 12 手以後才第一次看到這盤不顯靈；不到 6 手就下完不顯靈", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  const long = BOOKS[1].items.map(mainOf).find((m) => m.length >= 14);
  const A = load(); assert.deepEqual(play(A, "g12", long.slice(0, 14)), [12], "第 12 手比完就顯靈");
  /* 第 4 手走偏：前 4 手就對不上任何一局的話，後面怎麼走都不顯靈 */
  const B = load(), pre = MH1.slice(0, 3), dev = [[60, 51]];
  const all = BOOKS.flatMap((Bk) => Bk.items.filter((x) => isStd(x.board)).map(mainOf));
  assert.ok(!all.some((m) => JSON.stringify(m.slice(0, 4)) === JSON.stringify(pre.concat(dev))), "走偏那一手真的不在古譜裡");
  assert.deepEqual(play(B, "gdev", pre.concat(dev, MH1.slice(4, 10))), [], "中途走偏不再顯靈");
  /* 第 15 手才第一次看到（例如重整回到一盤早就過了開局的棋）：吻合 12 手也不顯靈 */
  const C = load(); C.G("rsTouch")(game("glate", long.slice(0, 15))); assert.equal(C.calls.say.length, 0, "第 12 手以後不再比");
  /* 照古譜走了 5 手就認輸：不到 6 手，不顯靈 */
  const D = load(); D.G("rsTouch")(game("g5", MH1.slice(0, 5), { result: { w: "b", why: "認輸" } })); assert.equal(D.calls.say.length, 0);
  /* 照古譜走 7 手就下完（還沒走偏）：下完那一刻顯靈 */
  const E = load(); assert.deepEqual(play(E, "g7", MH1.slice(0, 7)), []); E.G("rsTouch")(game("g7", MH1.slice(0, 7), { result: { w: "r", why: "對方認輸" } })); assert.equal(E.calls.say.length, 1);
});

test("〔混合〕殘局、古戰場、石桌往事、擂台、讓子盤（自訂起始盤）、線上對戰、練習、玩家執黑都不啟用", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  const mv = MH1.slice(0, 8).concat([offBook(MH1.slice(0, 8))]);
  const cases = { 古戰場: { kind: "journey", journey: "bt:feishui" }, 石桌往事: { kind: "journey", journey: "h01" }, 擂台: { kind: "arena", arena: "song" },
    讓子盤: { start: "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/1NBAKABNR", startTurn: "r" }, 線上對戰: { net: true }, 練習: { kind: "practice", practice: { base: 0 } },
    執黑: { human: "b" }, 塔防: { td: { lv: 1 } } };
  for (const [nm, x] of Object.entries(cases)) { const A = load(); assert.deepEqual(play(A, "x", mv, 0, x), [], nm + "不能顯靈"); assert.equal(A.mem.gpRun, undefined, nm + "不能動存檔") }
  /* 殘局頁（07c-canju）、線上對戰（09b PvpGame）根本不叫 rsTouch：只有挑戰電腦那一頁叫〔原始碼〕 */
  assert.ok(!rd("xiangqi-db/m/07c-canju.js").includes("rsTouch("), "殘局頁不叫 rsTouch");
  assert.ok(!rd("xiangqi-db/m/09b-preload.js").includes("rsTouch("), "線上對戰不叫 rsTouch");
  /* 對照組：一般挑戰電腦會顯靈 */
  const B = load(); assert.deepEqual(play(B, "x", mv), [9]);
});

test("收集：顯靈過、這盤贏或和才收進 gpSeen；輸了不收；同一局只收一次；沒顯靈的盤贏了也不收", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  const mv = MH1.slice(0, 8).concat([offBook(MH1.slice(0, 8))]);
  const run = (A, id, w) => { play(A, id, mv); A.G("rsTouch")(game(id, mv, { result: { w, why: "完" } })); A.G("rsTouch")(game(id, mv, { result: { w, why: "完" } })) };
  const A = load(); run(A, "w1", "r");
  const ids = Object.keys(A.mem.gpSeen || {}); assert.equal(ids.length, 1, "贏了收一局"); assert.equal(ids[0], A.mem.gpRun.e);
  const at = A.mem.gpSeen[ids[0]];
  run(A, "w2", null); assert.deepEqual(Object.keys(A.mem.gpSeen), ids, "和棋也算沒輸，同一局不重收"); assert.equal(A.mem.gpSeen[ids[0]], at, "第一次收的時間不被蓋掉");
  assert.ok(A.calls.toast.some((s) => /收進古譜收藏/.test(s)));
  const B = load(); run(B, "l1", "b"); assert.equal(B.mem.gpSeen, undefined, "輸了不收");
  const C = load(); run(C, "d1", null); assert.equal(Object.keys(C.mem.gpSeen).length, 1, "和棋收");
  const D = load(), off = [[64, 65], [0, 1], [65, 64], [1, 0], [64, 65], [0, 1], [65, 64], [1, 0]];
  play(D, "n1", off); D.G("rsTouch")(game("n1", off, { result: { w: "r", why: "完" } })); assert.equal(D.mem.gpSeen, undefined, "沒顯靈不收");
  /* 存檔鍵跟旅程走（05b JOURNEY_KEYS／JK），只補一次 */
  assert.ok(A.c.JOURNEY_KEYS.includes("m_gpSeen") && A.c.JK.has("m_gpSeen"));
  vm.runInContext(SRC.replace(/^const |^let /gm, "var "), vm.createContext(Object.assign({}, A.c)));
  assert.equal(A.c.JOURNEY_KEYS.filter((k) => k === "m_gpSeen").length, 1, "再載一次不重複補");
});

test("網友評註（comments）：模組原始碼不准提到那一欄；就算資料裡有評註，畫面、旁白、吐司、收藏清單都不出現", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  assert.ok(!/comments/i.test(SRC), "07gp-ghost.js 不准讀 comments 欄");
  assert.ok(!/\[\s*["'`]comm/.test(SRC), "也不准用字串拼出欄位名去讀");
  /* 每一局都塞一段評註，跑一遍顯靈＋收藏，任何輸出都不能有那段字 */
  const dirty = J(BOOKS); for (const B of dirty) for (const x of B.items) x.comments = { "0": MARK, "1": MARK, "8": MARK };
  const A = load({ books: dirty }), mv = MH1.slice(0, 8).concat([offBook(MH1.slice(0, 8))]);
  play(A, "c1", mv); A.G("rsTouch")(game("c1", mv, { result: { w: "r", why: "完" } }));
  const E = load({ books: dirty, en: true }); play(E, "c2", mv);
  const e = A.c.gpFind(A.mem.gpRun.e);
  const out = [...A.calls.say, ...A.calls.toast, ...E.calls.say, ...E.calls.toast, A.c.gpIntro(e), A.c.gpTitle(e), JSON.stringify(A.G("GP_IDX.E")), JSON.stringify(A.mem)].join("\n");
  assert.ok(A.calls.say.length === 1 && E.calls.say.length === 1, "這條路真的有跑到顯靈");
  assert.ok(!out.includes(MARK), "評註混進輸出了");
});

test("書介紹：三本各一句、中英都有、寫了出處；英文模式旁白是英文", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  const A = load(), Bs = A.G("GP_BOOKS");
  assert.deepEqual(J(Bs.map((b) => b.k)), ["juzhongmi", "meihuapu", "kaiju"]);
  for (const b of Bs) { assert.equal(b.d.length, 2); assert.ok(/[㐀-鿿]/.test(b.d[0]) && !/[㐀-鿿]/.test(b.d[1]), b.k + " 中英各一句"); assert.ok(b.src && b.src.length > 10, b.k + " 要寫出處") }
  assert.ok(!Bs[0].d[0].includes("1632"), "《橘中秘》1632 年出處待查，不寫");
  const kj = A.G("GP_IDX.E").find((e) => e.b === 2 && e.part);
  assert.match(A.c.gpIntro(kj), new RegExp("這一局出自〈" + kj.part + "〉"), "古典開局譜是合集，補上出自哪一種");
  const E = load({ en: true }), mv = MH1.slice(0, 8).concat([offBook(MH1.slice(0, 8))]); play(E, "en1", mv);
  assert.match(E.calls.say[0], /^Classic opening revealed: Meihua Pu|^Classic opening revealed: Juzhong Mi|^Classic opening revealed: Classical opening manuals/);
});

test("〔原始碼〕接線：m.html 在 10b-libmap.js 後面載入；挑戰電腦頁每次畫面更新用 typeof 叫 rsTouch；只包一次；不改共用檔", () => {
  const i = HTML.indexOf("//#include m/10b-libmap.js"), k = HTML.indexOf("//#include m/07gp-ghost.js");
  assert.ok(i > 0 && k > i, "07gp-ghost.js 要在 10b-libmap.js 後面");
  assert.ok(HTML.indexOf("//#include m/07m4-resume.js") < k && HTML.indexOf("//#include m/07-legend.js") < k && HTML.indexOf("//#include m/07z4-studymap.js") < k);
  assert.match(CG, /if\(typeof rsTouch==="function"\)try\{rsTouch\(s\)\}catch\(e\)\{\}/);
  assert.match(RS, /^function rsTouch\(s\)\{/m);
  assert.ok(SRC.includes("!rsTouch.gp") && SRC.includes("rsTouch.gp=1") && SRC.includes("!Me.gp") && SRC.includes("Me.gp=1"));
  assert.ok(!SRC.includes("\r"), "不能有 CRLF");
  assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(SRC), "不能有控制字元");
  assert.ok(!/[;)}]\s*\/\/[^\n]*$/m.test(SRC.replace(/"[^"\n]*"/g, "\"\"")), "程式後面不接 // 註解");
});

/* 改壞驗證：同一套行為檢查（check）對原本的程式要全過，對每一種改壞的版本都要抓到 */
test("改壞驗證：第 1 手就顯靈、一盤顯靈兩次、輸了也收、讀了網友評註、古戰場也啟用、不挑最長，都抓得到", (t) => {
  if (!BOOKS) return t.skip("沒有古譜資料");
  const mv = MH1.slice(0, 8).concat([offBook(MH1.slice(0, 8))]);
  const dirty = J(BOOKS); for (const B of dirty) for (const x of B.items) x.comments = { "0": MARK };
  function check(src) {
    try {
      if (/comments/i.test(src)) return "讀了評註";
      const A = load({ books: dirty }, src); const got = play(A, "a", mv);
      if (got.some((n) => n < 6)) return "太早顯靈";
      const A0 = load({}, src); if (play(A0, "a0", MH1.slice(0, 3).concat([[60, 51]], MH1.slice(4, 9))).length) return "太早顯靈";
      A.G("rsTouch")(game("a", mv.concat([[0, 1]]))); if (A.calls.say.length > 1) return "顯靈兩次";
      if ([...A.calls.say, ...A.calls.toast].some((s) => s.includes(MARK))) return "讀了評註";
      const B = load({}, src); play(B, "b", mv); B.G("rsTouch")(game("b", mv, { result: { w: "b", why: "完" } })); if (B.mem.gpSeen) return "輸了也收";
      const C = load({}, src); if (play(C, "c", mv, 0, { kind: "journey", journey: "bt:feishui" }).length) return "古戰場啟用";
      const base = [[70, 67], [7, 24], [88, 69], [1, 20], [89, 88], [8, 7], [88, 34], [33, 42], [34, 33], [25, 16]];
      const mk = (id, no, m) => ({ id, no, title: id, part: "", board: STD, lines: [{ id: 0, parent: null, start: 1, moves: m }] });
      const D = load({ books: [{ items: [mk("j1", 1, base.slice(0, 7).concat([[60, 51]]))] }, { items: [mk("m9", 9, base)] }, { items: [] }] }, src);
      if (D.c.gpMatch(D.G("GP_IDX"), base).e.id !== "m9") return "不挑最長";
      return "";
    } catch (e) { return "例外：" + e.message }
  }
  assert.equal(check(SRC), "", "原本的程式要全過");
  const M = [
    ["const GP_MIN=6,GP_MAX=12;", "const GP_MIN=1,GP_MAX=12;", "太早顯靈", "第 1 手就比"],
    ["if(!R.e){const m=gpDecide(s,GP_IDX);", "{const m=gpDecide(s,GP_IDX);", "顯靈兩次", "拿掉「這盤顯靈過了」的檢查"],
    ["const lost=!!(s.result.w&&s.result.w!==s.human);", "const lost=false;", "輸了也收", "輸贏都當沒輸"],
    ["title:String(x.title||x.name||\"\")", "title:String(x.title||x.name||\"\")+String(Object.values(x[\"comm\"+\"ents\"]||{})[0]||\"\")", "讀了評註", "局名後面接評註（欄位名拆開拼，原始碼掃不到）"],
    ["function gpOk(s){if(!s||!s.id||s.net||s.practice||s.td||s.start||s.journey||s.arena)return false;", "function gpOk(s){if(!s||!s.id)return false;return s.human===\"r\";", "古戰場啟用", "啟用條件一律放行（不看 kind、journey）"],
    ["for(let k=Math.min(GP_MAX,mv.length);k>=GP_MIN;k--)", "for(let k=GP_MIN;k<=Math.min(GP_MAX,mv.length);k++)", "不挑最長", "從短的找起"],
  ];
  for (const [a, b, want, what] of M) {
    assert.ok(SRC.includes(a), "改壞的位置要找得到：" + a);
    const bad = SRC.replace(a, b); assert.notEqual(bad, SRC, "改壞要真的套上：" + what);
    const r = check(bad); console.log("改壞（" + what + "）→ 抓到：" + (r || "（沒抓到）"));
    assert.equal(r, want, "改壞：" + what);
  }
});
