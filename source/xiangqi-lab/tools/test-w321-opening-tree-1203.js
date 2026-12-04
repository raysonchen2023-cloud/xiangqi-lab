/* W321（12/03）開局樹第一版（m/10e-otree.js）：開發者 12/03 選單定案——每一層 3 種走法；評分用文字＋顏色長條、不顯示數字；
   入口放「♟ 局面還原」頁（10d-coach.js）和檢討頁「Pikafish 分析」底單（10-db.js）；第一版不跟開局門派連。
   10e-otree.js 的 #OTR-PURE 區段（樹、引擎佇列、畫面 HTML）整段在 vm 裡跑；象棋規則用真的 core.js，評語用 00-util.js 真的 evt／pawnN 那兩行；
   引擎是假的 /an/engine（記下每次呼叫，回覆由測試決定什麼時候給）；英文用 07i18n.js 真的 #I18N-PURE 區段翻。
   入口按鈕、路由、m.html 組版用原始碼比對（標〔原始碼〕）；其他都是 vm 實跑〔行為〕。
   最後一項是改壞驗證：把程式改壞幾種（multipv 改 1、拿掉節點快取、層數上限改 99、拿掉 token 判斷、長條正負號弄反、評語不拿掉兵數、拿掉入口鈕），同一套檢查都要抓得到。
   用法：node --test xiangqi-lab/tools/test-w321-opening-tree-1203.js（或在倉庫根目錄 node source/run-tests.js test-w321-opening-tree-1203.js） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("xiangqi-db/m/10e-otree.js"), UTIL = rd("xiangqi-db/m/00-util.js"), COACH = rd("xiangqi-db/m/10d-coach.js"), DBV = rd("xiangqi-db/m/10-db.js"),
  SHELL = rd("xiangqi-db/m/02-shell.js"), HTML = rd("xiangqi-db/m.html"), I18N = rd("xiangqi-db/m/07i18n.js");
const COREP = [path.join(ROOT, "xiangqi-lab", "site", "core.js"), path.join(ROOT, "..", "core.js")].find((p) => fs.existsSync(p));
assert.ok(COREP, "找不到 core.js");
const C = require(COREP);
const CJK = /[㐀-鿿豈-﫿]/;
const START = C.START + " w";

/* ---------- 載入 ---------- */
const cutLine = (src, head, what) => { const l = src.split("\n").find((x) => x.startsWith(head)); assert.ok(l, "找不到 " + what); return l };
const cutTo = (src, head, end, what) => { const i = src.indexOf(head), j = src.indexOf(end, i); assert.ok(i >= 0 && j > i, "找不到 " + what); return src.slice(i, j) };
const EVT = cutTo(UTIL, "const evt=(v,s)=>", "\n/* 評比循環第 1 輪", "00-util.js 的 evt") + "\n" + cutLine(UTIL, "function pawnN(cp)", "00-util.js 的 pawnN");
function pure(src) { const i = src.indexOf("#OTR-PURE-BEGIN"), j = src.indexOf("/* #OTR-PURE-END */"); assert.ok(i > 0 && j > i, "找不到 #OTR-PURE 區段"); return src.slice(src.indexOf("\n", i) + 1, j) }
function load(src = SRC) {
  const c = { window: { XQCore: C }, Math, JSON, Object, Array, String, Number, Promise, URLSearchParams, decodeURIComponent, encodeURIComponent, Date };
  vm.createContext(c);
  vm.runInContext(EVT + "\n" + pure(src) + "\n;this.O={OTR_N,OTR_MS,OTR_MS2,OTR_MAXD,otrNode,otrV,otrBar,otrTxt,otrLines,otrSugg,otrChild,otrPath,otrTree,otrHtml,otrQuery,otrUrl,otrBack,evt};", c, { filename: "10e-otree(純函式)" });
  return c.O;
}
function loadI18n() {
  const i = I18N.indexOf("#I18N-PURE-BEGIN"), j = I18N.indexOf("/* #I18N-PURE-END */");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(I18N.slice(I18N.indexOf("\n", i) + 1, j) + ";this.R={i18nText}", ctx, { filename: "07i18n(純函式)" });
  return ctx.R.i18nText;
}
const esc = (s) => String(s).replace(/[&<>"']/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]));
/* 畫面上看得到的字（拿掉標籤；aria-label 另外收） */
const texts = (h) => String(h).replace(/<[^>]*>/g, "\n").split("\n").map((s) => s.trim()).filter(Boolean);
const visible = (h) => texts(h).join(" ");
const arias = (h) => [...String(h).matchAll(/aria-label="([^"]*)"/g)].map((m) => m[1]);

/* 假引擎：每個局面給前幾個合法著法，分數照 VR 表（紅方視角）；回覆要等測試呼叫 flush 才送出 */
function fakeApi(o = {}) {
  const calls = [], pend = [];
  const VR = o.vr || [120, 40, -10, -60, -200];
  const api = (url, body) => {
    calls.push({ url, body: JSON.parse(JSON.stringify(body)) });
    return new Promise((res, rej) => pend.push({ res, rej, body }));
  };
  const answer = (body) => {
    const lg = C.legal(body.board, body.side);
    if (!lg.length) return { lines: [], dead: true };
    const n = o.n || 5;
    const lines = lg.slice(0, n).map(([f, t], k) => ({ mv: C.iccs(f, t), vr: VR[k % VR.length], mate: null, depth: 12, cn: C.notate(body.board, f, t), pv: [], pvm: [] }));
    if (o.junk) lines.unshift({ mv: "a0a9", vr: 999, mate: null, depth: 1, cn: "x" });   /* 不合法的著法：要被濾掉 */
    return { ms: body.ms, multipv: body.multipv, lines };
  };
  const flush = async () => { while (pend.length) { const p = pend.shift(); if (o.fail) p.rej(new Error(o.fail)); else p.res(answer(p.body)) } await new Promise((r) => setImmediate(r)); await new Promise((r) => setImmediate(r)) };
  return { api, calls, pend, flush };
}
function mkTree(O, fen = START, ao) {
  const k = C.parseFen(fen.split(" ")[0]), side = fen.split(" ")[1] === "b" ? "b" : "r";
  const E = fakeApi(ao), on = []; const T = O.otrTree(C, E.api, O.otrNode(C, k, side, null, null, ""), (n) => on.push(n));
  return { T, E, on };
}

/* ---------- 各項檢查（改壞驗證會拿同一套再跑一次） ---------- */
/* ① 根節點只呼叫一次 /an/engine（ms 1500、multipv 3）；點回同一個節點不再呼叫；子節點也只在點到時才算 */
async function chkEngineOnce(src = SRC) {
  const O = load(src), { T, E } = mkTree(O);
  T.go(T.root); T.go(T.root);
  assert.equal(E.calls.length, 1, "根節點呼叫了 " + E.calls.length + " 次");
  assert.equal(E.calls[0].url, "/an/engine");
  assert.equal(E.calls[0].body.ms, 1500); assert.equal(E.calls[0].body.multipv, 3, "multipv 不是 3"); assert.equal(E.calls[0].body.fresh, false);
  await E.flush();
  assert.equal(E.calls.length, 1, "根節點算完後，不應該預先展開孩子節點");
  T.go(T.root); assert.equal(E.calls.length, 1, "已經算過的根節點又呼叫引擎");
  const k1 = T.pick(1); assert.equal(E.calls.length, 2, "點第 2 條要算那一個新節點");
  await E.flush();
  T.go(T.root); const k1b = T.pick(1);
  assert.equal(k1b, k1, "同一條分支再點一次要回原本那個節點");
  assert.equal(E.calls.length, 2, "點回已經算過的節點不該再呼叫引擎");
  /* 重新分析＝ms 3000、fresh */
  T.need(T.cur, true); assert.equal(E.calls.length, 3); assert.equal(E.calls[2].body.ms, 3000); assert.equal(E.calls[2].body.fresh, true);
  await E.flush();
}
/* ② 每一層列 3 種（引擎給 5 條、多一條不合法的也一樣）；棋盤箭頭（sugg）跟列出的走法一致 */
async function chkThree(src = SRC) {
  const O = load(src), { T, E } = mkTree(O, START, { n: 5, junk: true });
  T.go(T.root); await E.flush();
  for (let d = 0; d < 3; d++) {
    const L = O.otrLines(C, T.cur); assert.equal(L.length, 3, "第 " + d + " 層列了 " + L.length + " 種");
    const h = O.otrHtml(T, esc); assert.equal((h.match(/data-otr="/g) || []).length, 3, "畫面上的分支不是 3 列");
    const S = JSON.parse(JSON.stringify(O.otrSugg(C, T.cur)));
    assert.deepEqual(S, [...L].map((l) => ({ f: C.parseSq(l.mv.slice(0, 2)), t: C.parseSq(l.mv.slice(2, 4)) })), "箭頭跟列表對不上");
    for (const l of L) assert.ok(C.legal(T.cur.board, T.cur.side).some(([f, t]) => f === l.f && t === l.t), "列出不合法的著法 " + l.mv);
    T.pick(0); await E.flush();
  }
}
/* ③ 點分支後新節點＝XQCore.make 走那一步的結果、輪走方換邊；麵包屑一路記著 */
async function chkChild(src = SRC) {
  const O = load(src), { T, E } = mkTree(O);
  T.go(T.root); await E.flush();
  const L = O.otrLines(C, T.root)[2], k = T.pick(2);
  assert.equal(k.fen, C.fen(C.make(T.root.board, L.f, L.t), "b"));
  assert.equal(k.side, "b"); assert.equal(k.d, 1); assert.equal(k.par, T.root); assert.equal(k.cn, L.cn);
  assert.deepEqual(JSON.parse(JSON.stringify(k.mv)), { f: L.f, t: L.t });
  await E.flush(); T.pick(0); await E.flush();
  const h = O.otrHtml(T, esc); assert.equal((h.match(/data-cr="/g) || []).length, 3, "麵包屑要有 開始＋2 步");
  assert.match(visible(h), /開始/); assert.ok(visible(h).includes(L.cn));
}
/* ④ 第 6 層不再往下長：沒有可點的分支、出現提示字，pick 不動、不呼叫引擎 */
async function chkDepth(src = SRC) {
  const O = load(src), { T, E } = mkTree(O);
  T.go(T.root); await E.flush();
  for (let i = 0; i < 6; i++) { assert.ok(T.pick(0), "第 " + i + " 層點不下去"); await E.flush() }
  assert.equal(T.cur.d, 6);
  const h = O.otrHtml(T, esc), n0 = E.calls.length;
  assert.equal((h.match(/data-otr="/g) || []).length, 0, "第 6 層還能往下點");
  assert.match(visible(h), /再往下請按「從這裡和電腦下」或「開檢討頁」/);
  assert.equal(O.otrLines(C, T.cur).length, 3, "第 6 層照樣列出評分");
  assert.equal(T.pick(0), null); assert.equal(E.calls.length, n0, "第 6 層之後不該再呼叫引擎");
  /* 第 5 層還能點 */
  T.go(T.cur.par); assert.equal((O.otrHtml(T, esc).match(/data-otr="/g) || []).length, 3);
}
/* ⑤ 沒有合法著法：不呼叫引擎，顯示將死／困斃 */
async function chkDead(src = SRC) {
  const O = load(src);
  const MATE = "3k5/4R4/3R5/9/9/9/9/9/9/4K4 b", STALE = "3k5/4R4/9/9/9/9/9/9/9/4K4 b";
  for (const [fen, want] of [[MATE, "黑方被將死了"], [STALE, "黑方無子可動（困斃）"]]) {
    const b = C.parseFen(fen.split(" ")[0]); assert.equal(C.legal(b, "b").length, 0, "測試局面要真的沒有合法著法：" + fen);
    assert.equal(C.inCheck(b, "b"), want.includes("將死"), "測試局面將軍與否不對：" + fen);
    const { T, E } = mkTree(O, fen); T.go(T.root);
    assert.equal(E.calls.length, 0, "沒有合法著法還呼叫引擎");
    assert.ok(visible(O.otrHtml(T, esc)).includes(want), "沒顯示「" + want + "」");
  }
}
/* ⑥ 換頁（token 換掉）後才回來的引擎結果不寫進節點、不重畫；回來（resume）重新算 */
async function chkToken(src = SRC) {
  const O = load(src), { T, E, on } = mkTree(O);
  T.go(T.root); const n0 = on.length; T.stop(); await E.flush();
  assert.equal(T.root.an, null, "離開頁面後回來的結果寫進樹裡");
  assert.equal(on.length, n0, "離開頁面後還在重畫");
  assert.equal(T.root.busy, false);
  T.resume(() => {}); assert.equal(E.calls.length, 2, "回到樹頁要重新請引擎算"); await E.flush();
  assert.ok(T.root.an && T.root.an.lines.length, "回來後的結果要寫進去");
}
/* ⑦ 一次只發一個引擎工作：連點兩個節點，第二個等第一個回來才送 */
async function chkQueue(src = SRC) {
  const O = load(src), { T, E } = mkTree(O);
  T.go(T.root); await E.flush();
  T.pick(0); T.go(T.root); T.pick(1);
  assert.equal(E.pend.length, 1, "同時送出了 " + E.pend.length + " 個引擎工作");
  await E.flush(); assert.equal(E.calls.length, 3); await E.flush();
  assert.ok(Object.values(T.root.kids).every((k) => k.an), "排隊的節點最後都要算到");
}
/* ⑧ 長條：均勢一半、紅好往右長、黑好往左縮、±600 封頂、有殺滿格／空格 */
function chkBar(src = SRC) {
  const O = load(src);
  assert.equal(O.otrBar(0), 50); assert.equal(O.otrBar(300), 75); assert.equal(O.otrBar(-300), 25);
  assert.equal(O.otrBar(600), 100); assert.equal(O.otrBar(5000), 100); assert.equal(O.otrBar(-5000), 0);
  assert.equal(O.otrBar(25000), 100); assert.equal(O.otrBar(-25000), 0);
  assert.equal(O.otrBar(10, 3), 100, "紅方有殺要滿格"); assert.equal(O.otrBar(-10, -2), 0, "黑方有殺要整條黑");
  assert.ok(O.otrBar(-120) < 50 && O.otrBar(120) > 50);
  assert.equal(O.otrV({ vr: 50, mate: 4 }) >= 20000, true); assert.equal(O.otrV({ vr: -50, mate: -4 }) <= -20000, true);
}
/* ⑨ 評分是文字＋顏色長條，畫面上沒有分數數字（按「詳細」才看得到兵數） */
async function chkNoNumber(src = SRC) {
  const O = load(src);
  for (const vr of [[0, 20, -25], [120, 260, 900], [-80, -400, -2500], [30000, -30000, 75]]) {
    const { T, E } = mkTree(O, START, { vr }); T.go(T.root); await E.flush();
    const h = O.otrHtml(T, esc), rows = h.match(/<button class="otr-ln"[\s\S]*?<\/button>/g) || [];
    assert.equal(rows.length, 3);
    for (const r of rows) {
      assert.match(r, /class="otr-ev">[^<]+</, "每列要有評語文字"); assert.match(r, /class="otr-bar" role="img"/, "每列要有顏色長條");
      const ev = /class="otr-ev">([^<]*)</.exec(r)[1];
      assert.ok(!/[0-9０-９]/.test(ev), "評語出現數字：" + ev); assert.ok(!/個兵/.test(ev), "評語出現兵數：" + ev);
    }
    const vis = visible(h).replace(/\b[1-3]\.(?=\s)/g, "");
    assert.ok(!/[0-9]/.test(vis), "畫面上出現數字：" + vis);
    assert.ok(!/[0-9]/.test(arias(h).join(" ")), "讀螢幕的字出現數字");
    T.det = true; assert.match(visible(O.otrHtml(T, esc)), /往後算 12 步/, "按「詳細」要看得到細節");
  }
}
/* ⑩ 不出現負面字眼（程式裡的字、各種分數畫出來的字） */
const BAD = ["必敗", "必輸", "輸定", "垃圾", "爛", "笨", "蠢", "臭棋", "廢", "敗著", "錯誤的走法", "白癡"];
async function chkKind(src = SRC) {
  const O = load(src);
  for (const w of BAD) assert.ok(!src.includes(w), "10e-otree.js 出現負面字眼「" + w + "」");
  for (const vr of [[-30000, -2500, -700], [-200, -40, 0], [80, 400, 30000]]) {
    const { T, E } = mkTree(O, START, { vr }); T.go(T.root); await E.flush(); T.det = true;
    const v = visible(O.otrHtml(T, esc)); for (const w of BAD) assert.ok(!v.includes(w), "畫面出現「" + w + "」");
    assert.match(v, /分數是電腦算的參考，差不多的走法都可以下/);
  }
}
/* ⑪ 網址與返回 */
function chkUrl(src = SRC) {
  const O = load(src), f = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR w";
  assert.equal(O.otrQuery(O.otrUrl(f)), f); assert.equal(O.otrQuery("#/tree?fen=" + f), f); assert.equal(O.otrQuery("#/pos?fen=" + f), null); assert.equal(O.otrQuery("#/tree"), null);
  assert.ok(!O.otrUrl(f).slice(2).includes("/"), "FEN 的斜線要編碼，路由才不會切開");
  assert.equal(O.otrBack({ h: "#/db/tmp/pos", at: 1000 }, 2000), "#/db/tmp/pos"); assert.equal(O.otrBack(null), "#/pos");
  assert.equal(O.otrBack({ h: "#/tree?fen=x", at: 1000 }, 2000), "#/pos"); assert.equal(O.otrBack({ h: "#/db", at: 0 }, 7 * 36e5), "#/pos");
}
/* ⑫〔原始碼〕兩個入口都有按鈕、路由與組版；對局中的擺盤推演沒有入口 */
function chkEntry(coach = COACH, dbv = DBV) {
  assert.match(coach, /<button class="btn ghost" id="prT"[^>]*>🌳 開局樹・比較走法<\/button>/, "局面還原頁沒有「🌳 開局樹・比較走法」");
  assert.match(coach, /querySelector\("#prT"\);if\(t\)t\.disabled=!ck\.ok/, "局面不合法時開局樹鈕要停用");
  assert.match(coach, /querySelector\("#prT"\);if\(t\)t\.onclick=\(\)=>\{if\(ck\.ok\)otrGo\(b,side\)\}/, "開局樹鈕沒有帶局面進樹頁");
  const sh = dbv.slice(dbv.indexOf("function anSheet("), dbv.indexOf("async function gradeLine("));
  assert.ok(sh.length > 100, "找不到 10-db.js anSheet");
  assert.match(sh, /<button id="re">🔄 重新分析<\/button><button id="gr">📊 評等這條著法<\/button>\$\{typeof otrGo==="function"\?'<button id="otr">🌳 展開成樹<\/button>'/, "分析底單沒有「🌳 展開成樹」");
  assert.match(sh, /querySelector\("#otr"\);if\(t\)t\.onclick=\(\)=>\{closeSheet\(\);otrGo\(pos\.board,pos\.side\)\}/, "展開成樹沒有帶目前局面");
  assert.match(SHELL, /if\(\/\^tree\(\\\?\|\$\)\/\.test\(p\[0\]\|\|""\)&&typeof OtrPage==="function"\)return screen=OtrPage\(v\);/, "02-shell.js 沒有 #/tree 路由");
  const a = HTML.indexOf("//#include m/10d-coach.js"), b = HTML.indexOf("//#include m/10e-otree.js");
  assert.ok(a > 0 && b > a, "m.html 要在 10d-coach.js 後面組進 10e-otree.js");
  const M = path.join(ROOT, "xiangqi-db", "m");
  for (const f of fs.readdirSync(M).filter((x) => x.endsWith(".js"))) {
    if (/otrGo\(/.test(fs.readFileSync(path.join(M, f), "utf8"))) assert.ok(["10d-coach.js", "10-db.js", "10e-otree.js"].includes(f), f + " 也呼叫了 otrGo（入口只放局面還原與檢討頁）");
  }
}
/* ⑬ 英文模式：樹頁、入口的字都翻得出英文（不留中文） */
async function chkEnglish(src = SRC) {
  const O = load(src), T18 = loadI18n(), miss = [];
  const want = (s) => { if (!CJK.test(s)) return; const r = T18(s); if (r == null || CJK.test(r)) miss.push(s) };
  const pages = [];
  { const { T, E } = mkTree(O); T.go(T.root); pages.push(O.otrHtml(T, esc)); await E.flush(); pages.push(O.otrHtml(T, esc)); T.det = true; pages.push(O.otrHtml(T, esc)); T.det = false;
    for (let i = 0; i < 6; i++) { T.pick(i % 3); await E.flush() } pages.push(O.otrHtml(T, esc)); }
  for (const vr of [[0, 25, -20], [30000, -30000, 160], [-2500, 450, -900]]) { const { T, E } = mkTree(O, START, { vr }); T.go(T.root); await E.flush(); pages.push(O.otrHtml(T, esc)) }
  for (const fen of ["3k5/4R4/3R5/9/9/9/9/9/9/4K4 b", "3k5/4R4/9/9/9/9/9/9/9/4K4 b", "4k4/9/9/9/9/9/9/3r5/4r4/5K3 w"]) { const { T } = mkTree(O, fen); T.go(T.root); pages.push(O.otrHtml(T, esc)) }
  for (const h of pages) { texts(h).forEach(want); arias(h).forEach(want) }
  /* 入口與樹頁外框的字 */
  ["🌳 開局樹・比較走法", "🌳 展開成樹", "🌳 開局樹", "這個局面讀不懂，或不合規則。先到「♟ 局面還原」擺一個局面。", "♟ 去局面還原", "電腦沒有給出走法，請按「重新分析」。"].forEach(want);
  for (const s of ["🌳 開局樹・比較走法", "🌳 展開成樹"]) assert.ok((src + COACH + DBV).includes(s));
  assert.deepEqual(miss, [], "英文模式翻不出來：\n" + miss.join("\n"));
  /* 抽查幾句的英文 */
  assert.equal(T18("分數是電腦算的參考，差不多的走法都可以下"), "The scores are the computer's estimate; moves that score about the same are all fine to play");
  assert.match(T18("紅方稍好"), /^Red slightly better$/);
}

/* ---------- 測試 ---------- */
test("〔行為〕根節點只呼叫一次 /an/engine（ms 1500、multipv 3），點到才算、算過不重算", () => chkEngineOnce());
test("〔行為〕每一層列 3 種走法，藍色箭頭跟列表一致，不合法、多出來的濾掉", () => chkThree());
test("〔行為〕點分支：新局面＝XQCore.make 的結果、輪走方換邊，麵包屑記著", () => chkChild());
test("〔行為〕最多 6 層：第 6 層照樣評分但不能再往下點，顯示提示字", () => chkDepth());
test("〔行為〕將死、困斃不呼叫引擎，直接寫出來", () => chkDead());
test("〔行為〕離開頁面後才回來的引擎結果丟掉；回來重新算", () => chkToken());
test("〔行為〕引擎一次只算一個節點，其他排隊", () => chkQueue());
test("〔行為〕長條：均勢一半、±600 封頂、有殺滿格、黑方好往左縮", () => chkBar());
test("〔行為〕評分＝文字＋顏色長條，畫面上沒有分數數字（「詳細」才展開）", () => chkNoNumber());
test("〔行為〕不出現負面字眼，列表上方有「電腦算的參考」說明", () => chkKind());
test("〔行為〕網址 #/tree?fen=… 與返回鍵", () => chkUrl());
test("〔原始碼〕入口：局面還原頁「🌳 開局樹・比較走法」、檢討頁分析底單「🌳 展開成樹」、#/tree 路由、m.html 組版；對局中沒有入口", () => chkEntry());
test("〔行為〕英文模式：樹頁和入口的字都翻成英文", () => chkEnglish());

test("〔行為〕改壞驗證：每一種改壞都要被抓到", async () => {
  const bad = async (name, fn, from, to, base = SRC) => {
    assert.ok(base.includes(from), "改壞驗證找不到要改的字：" + from);
    const s = base.split(from).join(to);
    await assert.rejects(async () => { await fn(s) }, undefined, name + "：改壞了卻沒被抓到");
  };
  await bad("multipv 改 1", chkEngineOnce, "OTR_N=3,", "OTR_N=1,");
  await bad("multipv 改 1（每層 3 種）", chkThree, "OTR_N=3,", "OTR_N=1,");
  await bad("拿掉節點快取", chkEngineOnce, "if(!fresh&&(n.an||n.busy))return;", "");
  await bad("層數上限改 99", chkDepth, "OTR_MAXD=6,", "OTR_MAXD=99,");
  await bad("拿掉 token 判斷", chkToken, "if(tk!==T.tok)return;n.an=", "n.an=");
  await bad("長條正負號弄反", chkBar, "const c=Math.max(-OTR_CAP,Math.min(OTR_CAP,v));", "const c=Math.max(-OTR_CAP,Math.min(OTR_CAP,-v));");
  await bad("評語不拿掉兵數", chkNoNumber, 'return t.replace(/，(約)?領先.*$/,"")', "return t");
  await bad("同時送出多個引擎工作", chkQueue, "if(T.run)return;const job", "const job");
  await bad("將死也呼叫引擎", chkDead, "if(!n||n.dead)return;", "if(!n)return;");
  await assert.rejects(async () => chkEntry(COACH.replace(/\$\{typeof otrGo==="function"\?'<button class="btn ghost" id="prT"[^}]*\}/, ""), DBV), undefined, "拿掉局面還原頁入口鈕沒被抓到");
  await assert.rejects(async () => chkEntry(COACH, DBV.replace(`\${typeof otrGo==="function"?'<button id="otr">🌳 展開成樹</button>':""}`, "")), undefined, "拿掉分析底單入口鈕沒被抓到");
});
