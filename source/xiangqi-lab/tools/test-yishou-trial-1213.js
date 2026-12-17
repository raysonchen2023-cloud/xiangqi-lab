/* 一手千秋・三戰試玩（12/13，Astra 交接 ASTRA-300.2；開發者選單選「接，先做三場 2D 試玩」）：07g3-yishou.js 的判斷純函式＋入口接線。
   12/16 改版成真的下象棋（設計稿「一手千秋改版_象棋玩法_設計稿_20261216」）：舊玩法（長坂走格子、赤壁排令、定軍山轉日月盤）的純函式都拿掉了，
   這支檔照舊驗判斷、入口、主線流程，內容換成新玩法（局面、兩條正解、relay 實跑在 test-yishou-chess-1216.js）：
   ① 長坂、定軍山的每步判定：窮舉黑馬每一種走法（過河＝重來）、俥被吃、俥停哪半盤（中路不改）、撐滿步數；定軍山的車跟著走、吃到就過、步數用完重來。
   ② 入口：m.html 載入 07g3、BattleGo 把 #/battle/yishou/<n> 轉給 YishouGo、三國戰役清單有入口；試玩不寫 battleSeal、修為（battleMark、xpAdd 都沒出現）。（12/13 原樣保留）
   ③ 改壞驗證：拿掉長坂「馬過河」、長坂「俥換半盤」、定軍山「車跟著走」各一處，都要抓得到。
   ④ 主線流程：假的 view／sessionStorage／location／jLevel 真的跑 YishouGo，按「開始這一關」、照玩家打完的結果呼叫 done、按「下一關」換頁；
      長坂俥停右半盤 → 赤壁乙；赤壁走左翼 → 定軍山鏡像局面；換頁後讀回 sessionStorage 也帶得過去；三關打完出戰報。
   ⑤ 改壞驗證：長坂打完不記俥停哪半盤（ysDone 不寫 cross）要抓得到。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db");
const SRC = fs.readFileSync(path.join(M, "m", "07g3-yishou.js"), "utf8");
const ROOT = path.join(__dirname, "..", "..", "..");
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(ROOT, "core.js")].find((f) => fs.existsSync(f));
const XQ = require(CORE);
const load = (src) => { const c = { window: { XQCore: XQ }, Math, JSON }; vm.runInNewContext(src + ";this.F={ysCbWatch,ysDjWatch,ysHalf,YS_CB,YS_CS,YS_DJ,ysDjOf,ysMirFen}", c); return c.F };

function problems(F) {
  const bad = [], P = (s) => XQ.parseSq(s), msg = () => "";
  /* ① 長坂：黑馬從 b9 跳到棋盤上每一格（不管合不合法，判定只看落點），落點在紅方半盤（1～4 路以下的第 0～4 行）就要判「馬過河」 */
  for (let t = 0; t < 90; t++) {
    if (t === P("b4")) continue;   /* 跳到俥那一格＝吃俥，另外驗 */
    const W = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), n: 6, msg }); W.init(0);
    const E = W.feed({ t: "move", f: P("b9"), to: t, mine: false }), over = 9 - Math.floor(t / 9) <= 4;
    if (over !== !!(E && E.end === "lose" && E.why === "horse")) bad.push(`長坂：馬跳到第 ${9 - Math.floor(t / 9)} 行，判定錯（${E && E.why}）`);
  }
  { const W = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), n: 6, msg }); W.init(0); const E = W.feed({ t: "move", f: P("a9"), to: P("b4"), mine: false }); if (!E || E.why !== "rook") bad.push("長坂：俥被吃要重來") }
  { const W = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), n: 3, msg }); W.init(0);
    W.feed({ t: "move", f: P("b4"), to: P("h4"), mine: true }); if (W.S.side !== 1) bad.push("長坂：俥走到右半盤要記右");
    W.feed({ t: "move", f: P("h4"), to: P("e4"), mine: true }); if (W.S.side !== 1) bad.push("長坂：俥走到中路不改半盤");
    if (W.due() !== null && W.S.n < 3) bad.push("長坂：沒撐滿不能過");
    W.feed({ t: "move", f: P("e4"), to: P("a4"), mine: true }); const E = W.due(); if (!E || E.end !== "win" || E.side !== 0) bad.push("長坂：撐滿 3 步、俥在左半盤要過、記左") }
  { const W = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), n: 6, msg }); W.init(0); W.feed({ t: "move", f: P("b4"), to: P("b9"), mine: true });
    const E = W.feed({ t: "move", f: P("b9"), to: P("b3"), mine: false }); if (E && E.why === "horse") bad.push("長坂：馬被吃掉之後，那一格的子動了不算馬過河") }
  for (const [t, why] of [["mated", "mated"], ["oppMated", "mate"]]) { const W = F.ysCbWatch({ rook: P("b4"), horse: P("b9"), n: 6, msg }); W.init(0); const E = W.feed({ t }); if (!E || E.why !== why || E.end !== (t === "mated" ? "lose" : "win")) bad.push("長坂：" + t) }
  /* ① 定軍山：車跟著走、吃到就過、步數用完重來 */
  { const W = F.ysDjWatch({ tgt: P("g5"), n: 3, msg }); W.init(0);
    W.feed({ t: "move", f: P("h5"), to: P("g7"), mine: true }); W.feed({ t: "move", f: P("g5"), to: P("g7"), mine: false }); if (W.S.t !== P("g7")) bad.push("定軍山：車走了要跟著");
    const E = W.feed({ t: "move", f: P("h7"), to: P("g7"), mine: true }); if (!E || E.end !== "win" || E.why !== "took" || E.n !== 2) bad.push("定軍山：第 2 步吃到車要過") }
  { const W = F.ysDjWatch({ tgt: P("g5"), n: 2, msg }); W.init(0); W.feed({ t: "move", f: P("a0"), to: P("a1"), mine: true }); if (W.due() !== null) bad.push("定軍山：步數沒用完不能判");
    W.feed({ t: "move", f: P("a1"), to: P("g5"), mine: false }); W.feed({ t: "move", f: P("a1"), to: P("a2"), mine: true }); const E = W.due(); if (!E || E.end !== "lose" || E.why !== "time") bad.push("定軍山：步數用完要重來") }
  { const W = F.ysDjWatch({ tgt: P("g5"), n: 3, msg }); W.init(0); const E = W.feed({ t: "mated" }); if (!E || E.end !== "lose") bad.push("定軍山：被將死要重來") }
  return bad;
}

test("一手千秋：長坂、定軍山的每步判定（窮舉黑馬落點、俥被吃、俥停哪半盤、車跟著走）", () => { assert.deepEqual(problems(load(SRC)), []) });

test("一手千秋：入口接線，試玩不寫戰役進度、修為", () => {
  const html = fs.readFileSync(path.join(M, "m.html"), "utf8"), bt = fs.readFileSync(path.join(M, "m", "07g-battle.js"), "utf8");
  assert.ok(html.indexOf("//#include m/07g3-yishou.js") > html.indexOf("//#include m/07g-battle.js"), "m.html 要在 07g-battle 之後載入 07g3-yishou.js");
  assert.ok(bt.includes('function BattleGo(v,k,i){i=+i|0;if(k==="yishou"&&typeof YishouGo==="function")return YishouGo(v,i);'), "BattleGo 一進來就把 yishou 轉給 YishouGo（在朝代鎖、讀資料之前）");
  assert.ok(/k==="sanguo"&&typeof YishouGo==="function"\?`<a class="bt2-li bt2-ys" href="#\/battle\/yishou\/0"/.test(bt), "三國戰役清單要有入口");
  for (const w of ["battleMark", "battleSeals", "xpAdd", "localStorage", "store.set"]) assert.ok(!SRC.includes(w), "試玩不能寫進度：07g3 出現 " + w);
  assert.ok(SRC.includes('sessionStorage.setItem("ysTrial"'), "紀錄只放 sessionStorage");
  assert.ok(SRC.includes("body:has(.ys)>.xqbot{display:none!important}"), "試玩頁要藏小帥（不然會走到赤壁的靠岸格上）");
});

test("改壞驗證：三處規則各拿掉一個要抓得到", () => {
  const cuts = [
    ["長坂馬過河", 'if(ysRank(S.k)<=4)fin("lose","horse")', ""],
    ["長坂俥換半盤", "if(h!=null)S.side=h", ""],
    ["定軍山車跟著走", "else if(ev.f===S.t)S.t=ev.to", ""],
  ];
  for (const [nm, a, b] of cuts) {
    assert.equal(SRC.split(a).length, 2, nm + "：改前的寫法要剛好出現一次");
    const P = problems(load(SRC.replace(a, b)));
    assert.ok(P.length > 0, nm + "：改壞了卻沒抓到");
  }
  assert.deepEqual(problems(load(SRC)), [], "對照組：原版照樣全過");
});

/* 主線流程：假的 view／sessionStorage／location／jLevel 真的跑 YishouGo；按鈕照玩家的順序按；換頁時重新呼叫 YishouGo（跟 route() 一樣），
   jLevel 收到的關卡照玩家打完的結果呼叫 done（長坂：俥走到右半盤撐滿；赤壁：走第一條＝左翼；定軍山：第 2 步吃到車） */
/* 在真的盤面上照順序走（紅先、輪流），每一手都要是 core.js 認可的合法著法，走一手就把格號交給 cb(f,t,是不是紅方) */
function real(fen, ms, cb) {
  let b = XQ.parseFen(fen.split(" ")[0]), side = "r";
  for (const u of ms) { const f = XQ.parseSq(u.slice(0, 2)), t = XQ.parseSq(u.slice(2, 4));
    if (!XQ.legal(b, side).some(([x, y]) => x === f && y === t)) throw new Error(`不合法的著法 ${u}（${side === "r" ? "紅" : "黑"}方）`);
    b = XQ.make(b, f, t); cb(f, t, side === "r"); side = side === "r" ? "b" : "r" }
  return b;
}
function playMain(src) {
  const store = {}, ctx = { sessionStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) } },
    document: { getElementById: () => ({}), createElement: () => ({}), head: { appendChild() {} } }, i18nLang: () => "zh", setTop() {}, setTabs() {}, vibrate() {}, Math, JSON,
    window: { XQCore: XQ }, setTimeout: () => 0, clearTimeout() {}, esc: (s) => String(s), Board: () => ({ svg: {}, draw() {} }), jRunSet() {} };
  const lv = [];ctx.jLevel = (v, s, src) => lv.push({ v, s, src });
  ctx.location = { _h: "", get hash() { return this._h }, set hash(h) { this._h = h; const m = /^#\/battle\/yishou\/(\d)$/.exec(h); if (m) open(+m[1]) } };
  vm.createContext(ctx); vm.runInContext(src + ";this.YishouGo=YishouGo;this.YS=YS;this.F={YS_CS,YS_DJ,ysMirFen,ysMirSq}", ctx);
  let v = null, els = [];
  function open(n) {
    v = { isConnected: true, className: "", _h: "", get innerHTML() { return this._h }, set innerHTML(h) { this._h = h; els = [...h.matchAll(/<(button|select)([^>]*)data-a="([^"]+)"([^>]*)>/g)].map((m) => ({ dataset: { a: m[3] }, disabled: /disabled/.test(m[2] + m[4]), value: "1" })) },
      querySelector: () => ({ append() {} }), querySelectorAll: () => els };
    ctx.YishouGo(v, n);
  }
  const tap = (a) => { const b = els.find((e) => e.dataset.a === a && !e.disabled); if (!b) throw new Error("按不到 " + a); b.onclick() };
  const text = () => v.innerHTML.replace(/<[^>]+>/g, "");
  const P = (s) => XQ.parseSq(s), out = {};
  ctx.location.hash = "#/battle/yishou/0"; tap("play");
  /* 12/17 W346（#800 第四輪意見⑤）：原本餵假的走法（俥原地 h4→h4、黑方不走、定軍山 a0a1 再「自己」吃車）；改成在真的盤面上輪流走合法著法，每一手用 core.js 的 legal 核對 */
  { const L = lv.pop(), W = L.src.G.steps[0].segs[0].watch; out.cbFen = L.src.G.steps[0].start.fen; W.init(0);
    /* 紅：俥 b4h4，之後 h4、h3 來回；黑：車 a9、a8 來回（不碰俥、不動馬）。走到 due() 判過關為止，最多 20 回合 */
    const ms = ["b4h4", "a9a8"]; for (let k = 1; k < 20; k++) ms.push(k % 2 ? "h4h3" : "h3h4", k % 2 ? "a8a9" : "a9a8");
    let E = null, i = 0; real(out.cbFen, ms, (f, t, mine) => { if (E) return; E = W.feed({ t: "move", f, to: t, mine }); if (!E && !mine) E = W.due(); i++ });
    out.cbEnd = E; out.cbPlies = i;
    L.src.done(3); out.cbLine = L.src.line(3); L.src.next[1]() }
  out.coast = text(); tap("play");
  { const L = lv.pop(), seg = L.src.G.steps[0].segs[0]; out.csFen = L.src.G.steps[0].start.fen; seg.pick(seg.solution); L.src.done(3); L.src.next[1]() }
  out.peak = text(); tap("play");
  { const L = lv.pop(), seg = L.src.G.steps[0].segs[0], W = seg.watch; out.djFen = L.src.G.steps[0].start.fen; out.djTgt = W.S.t; W.init(0);
    /* 棄子引車：找第一手落在車吃得到的格、車吃下去之後俥（傌）吃得回車的著法，三手都在真的盤面上走 */
    const b0 = XQ.parseFen(out.djFen), tg = W.S.t; let line = null;
    for (const [f, t] of XQ.legal(b0, "r")) { const b1 = XQ.make(b0, f, t); if (!XQ.legal(b1, "b").some(([x, y]) => x === tg && y === t)) continue;
      const b2 = XQ.make(b1, tg, t), back = XQ.legal(b2, "r").find(([, y]) => y === t); if (back) { line = [XQ.iccs(f, t), XQ.iccs(tg, t), XQ.iccs(back[0], back[1])]; break } }
    if (!line) throw new Error("定軍山找不到棄子引車的真走法");
    let E = null; real(out.djFen, line, (f, t, mine) => { E = W.feed({ t: "move", f, to: t, mine }) || E }); out.djEnd = E; out.djLine = line.join(" ");
    L.src.done(3); L.src.next[1]() }
  out.end = text(); out.saved = JSON.parse(store.ysTrial || "{}"); out.F = ctx.F;
  return out;
}
function flowProblems(src) {
  const bad = [];let r;
  try { r = playMain(src) } catch (e) { return ["主線流程跑不完：" + e.message] }
  const F = r.F;
  if (!r.cbEnd || r.cbEnd.end !== "win" || r.cbEnd.side !== 1) bad.push("長坂：真的走法撐滿步數、俥停右半盤要過關記右，實得 " + JSON.stringify(r.cbEnd));
  if (!r.djEnd || r.djEnd.end !== "win" || r.djEnd.why !== "took" || r.djEnd.n !== 2) bad.push("定軍山：真的走法（" + r.djLine + "）第 2 步吃到車要過，實得 " + JSON.stringify(r.djEnd));
  if (!r.coast.includes("承接長坂：俥停在右半盤")) bad.push("長坂俥停右半盤進赤壁，要顯示「承接長坂：俥停在右半盤」");
  if (r.csFen !== F.YS_CS[1].fen) bad.push("長坂俥停右半盤，赤壁要擺乙局面");
  if (!r.peak.includes("承接赤壁：走了左翼（摺北）")) bad.push("赤壁走左翼進定軍山，要顯示「承接赤壁：走了左翼（摺北）」");
  if (r.djFen !== F.ysMirFen(F.YS_DJ.fen) || r.djTgt !== XQ.parseSq(F.ysMirSq(F.YS_DJ.tgt))) bad.push("赤壁走左翼，定軍山要擺鏡像局面、盯鏡像那一格的車");
  if (!/戰報/.test(r.end) || !r.end.includes("第 2 步取下夏侯淵的車")) bad.push("三關打完要出戰報、寫第幾步取車");
  if (r.saved.cross !== 1 || r.saved.wing !== 0 || !r.saved.dj) bad.push("sessionStorage 要記 cross=1、wing=0、定軍山結果，實得 " + JSON.stringify(r.saved));
  if (!(r.saved.log || []).some((x) => x.c === 1 && x.w === 0)) bad.push("三關連著打完要記進 log（雙線戰報用）");
  return bad;
}
test("一手千秋：主線流程換頁後因果帶得過去（長坂 → 赤壁 → 定軍山）", () => { assert.deepEqual(flowProblems(SRC), []) });
test("改壞驗證：長坂打完不記俥停哪半盤（ysDone 不寫 cross）要抓得到", () => {
  const a = "if(i===0){YS.cross=r.side==null?0:r.side;";
  assert.equal(SRC.split(a).length, 2);
  assert.ok(flowProblems(SRC.replace(a, "if(i===0){YS.cross=null;")).length > 0, "改壞了卻沒抓到");
});
