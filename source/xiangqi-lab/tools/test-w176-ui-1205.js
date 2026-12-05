// W176 第 5 期畫面（規格 source/specs/W166-W176_門派陣法連線與實戰絕學_規格.md 第 6 節；開發者選：登堂＝入門六課、加倍每派每天 1 次）：
// 07z9n-formation.js 的 osc-tac-ui（tacTick 觸發、題字卡、報讀；tacGameEnd 結算加倍）。整支檔用 vm 跑，store、OSC、文件都換成假的；
// 局面用 core.js 實際走出來。驗：登堂才觸發、只看自己剛走的那一步、哪些對局不算、接續存檔不回頭判、一盤一次、一派一天加倍一次、英文、減少動態；
// 08b-cpugame 有接上；最後把關鍵條件改壞，確認測試抓得到。
// 用法 node source/run-tests.js test-w176-ui-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "../../xiangqi-db/m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("07z9n-formation.js"), CPU = rd("08b-cpugame.js");
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(__dirname, "..", "..", "..", "core.js")].find((f) => fs.existsSync(f));
const C = require(CORE);
const F = "abcdefghi", at = (u) => (9 - (+u[1])) * 9 + F.indexOf(u[0]);
/* 中炮門「炮鎮中宮」：炮沿 e 線直進吃中卒、將軍（同 test-w176-tactic-1205.js 的局面） */
function hitPos() {
  const b = C.parseFen("4k4/4a4/9/4p4/9/9/4P4/4C4/9/3K5"), f = at("e2"), t = at("e6");
  assert.ok(C.legal(b, "r").some(([x, y]) => x === f && y === t));
  return { before: b, after: C.make(b, f, t), mv: { f, t, cap: b[t], by: "r" } };
}
const DENG = { v: 1, m: { x_swordboy: { act: "central", s: { central: { g: 1 } } } } };
function mk(opt) {
  opt = opt || {};
  const R = { say: [], xp: [], cards: [] }, st = Object.assign({ xp: 100 }, opt.store || {});
  const el = () => { const e = { id: "", className: "", textContent: "", kids: [], cls: new Set(), isConnected: false, attrs: {},
    classList: { add: (c) => e.cls.add(c) }, setAttribute: (k, v) => { e.attrs[k] = v }, append: (k) => e.kids.push(k), addEventListener() {},
    remove: () => { e.isConnected = false; delete doc._el[e.id] } }; return e };
  const doc = { _el: {}, getElementById(id) { return this._el[id] || null }, createElement: el,
    head: { append(e) { doc._el[e.id] = e } }, body: { append(e) { e.isConnected = true; doc._el[e.id] = e; R.cards.push(e) } } };
  const ctx = vm.createContext({ Set, Array, Object, Math, Date, JSON, String, Number, Float32Array,
    store: { get: (k, d) => (k in st ? JSON.parse(JSON.stringify(st[k])) : d), set: (k, v) => { st[k] = JSON.parse(JSON.stringify(v)) } },
    sideOf: (p) => (p ? (p === p.toUpperCase() ? "r" : "b") : null),
    OSC: { act: () => (opt.sid || "central") }, oscGet: () => (opt.osc === undefined ? DENG : opt.osc), ptyLook: () => "x_swordboy",
    axSay: (t) => R.say.push(t), i18nLang: () => opt.lang || "zh", localDay: () => opt.day || "2026-12-05",
    addXP: (n, why, key) => { R.xp.push([n, why, key]); st.xp += n },
    sxmAllOff: () => true, setTimeout: () => 0, document: doc,
    matchMedia: () => ({ matches: !!opt.rm }), window: { matchMedia: () => ({ matches: !!opt.rm }) } });
  vm.runInContext((opt.src || SRC) + "\nthis.API={tacTick,tacGameEnd};", ctx);
  return { A: ctx.API, R, st, doc };
}
/* 先在走之前看一次（一盤開始），再走那一步 */
function play(E, opt) {
  opt = opt || {}; const P = hitPos(), g = { id: opt.id || "g1", human: opt.human || "r", board: P.before, moves: [] };
  E.A.tacTick(g, opt.mode || "cpu");
  g.board = P.after; g.moves = [Object.assign({}, P.mv, opt.by ? { by: opt.by } : {})];
  return { g, r: E.A.tacTick(g, opt.mode || "cpu") };
}

test("登堂的中炮門使出炮鎮中宮：題字卡、報讀、存下這盤觸發（今天可加倍）", () => {
  const E = mk(), { r } = play(E);
  assert.ok(r && r.tac === "c_zhong" && r.dbl === true && r.id === "g1");
  assert.deepEqual(E.st.tacHit, { id: "g1", sid: "central", tac: "c_zhong", dbl: true, day: "2026-12-05" });
  assert.equal(E.R.cards.length, 1); const c = E.R.cards[0];
  assert.equal(c.attrs["aria-hidden"], "true", "卡片本身不給報讀，報讀走 axSay");
  assert.deepEqual(c.kids.map((k) => k.textContent), ["絕學", "炮鎮中宮", "中炮打掉中卒，順勢將軍。", "本盤修為 ×2"]);
  assert.ok(E.R.say.some((s) => s.startsWith("使出絕學：炮鎮中宮") && s.endsWith("這盤修為加倍。")), E.R.say.join("|"));
  assert.ok(E.doc.getElementById("tacCss"), "樣式只插一次");
});

test("沒登堂、別的對局、對方走的、錯棋重練、盲棋、已分勝負：都不觸發", () => {
  const none = (E, o) => { const { r } = play(E, o); assert.equal(r, null); assert.equal(E.R.cards.length, 0); assert.equal(E.st.tacHit, undefined) };
  none(mk({ osc: { v: 1, m: { x_swordboy: { act: "central", s: { central: { l: {} } } } } } }));
  none(mk(), { mode: "online" }); none(mk(), { mode: "pvp" });
  none(mk(), { by: "b" });
  for (const k of ["practice", "blind", "result"]) {
    const E = mk(), P = hitPos(), g = { id: "g1", human: "r", board: P.before, moves: [], [k]: k === "result" ? { w: "r" } : true };
    E.A.tacTick(g, "cpu"); g.board = P.after; g.moves = [P.mv]; assert.equal(E.A.tacTick(g, "cpu"), null, k); assert.equal(E.R.cards.length, 0, k);
  }
});

test("接續存檔（第一次看到這盤就已經走過那一步）不回頭判；同一盤只觸發一次、重畫不重出卡", () => {
  const E = mk(), P = hitPos(), g = { id: "g1", human: "r", board: P.after, moves: [P.mv] };
  assert.equal(E.A.tacTick(g, "cpu"), null); assert.equal(E.R.cards.length, 0);
  const F2 = mk(), x = play(F2); F2.A.tacTick(x.g, "cpu"); F2.A.tacTick(x.g, "cpu");
  x.g.moves = x.g.moves.concat([{ f: 0, t: 1, by: "b" }]); F2.A.tacTick(x.g, "cpu");
  assert.equal(F2.R.cards.length, 1);
  /* 關掉 App 再回來：存檔裡的 tacHit 還認得這盤 */
  const G = mk({ store: { tacHit: F2.st.tacHit } }); assert.equal(G.A.tacTick(x.g, "cpu").tac, "c_zhong"); assert.equal(G.R.cards.length, 0);
});

test("結算：這盤修為再加一份；一派一天一次；同一盤不重複；隔天再給", () => {
  const E = mk(), { g } = play(E); E.st.xp = 130;
  assert.equal(E.A.tacGameEnd(g, 100), 30); assert.deepEqual(E.R.xp, [[30, "絕學加倍", "tac|g1"]]); assert.equal(E.st.tacDay.central, "2026-12-05");
  assert.equal(E.A.tacGameEnd(g, 100), 0, "同一盤只結一次");
  const x2 = play(E, { id: "g2" }); assert.equal(x2.r.dbl, false, "今天這派加倍過了：卡片照出、不寫 ×2");
  assert.deepEqual(E.R.cards[1].kids.map((k) => k.textContent).slice(-1), ["中炮打掉中卒，順勢將軍。"]);
  E.st.xp = 200; assert.equal(E.A.tacGameEnd(x2.g, 150), 0); assert.equal(E.R.xp.length, 1);
  const T = mk({ day: "2026-12-06", store: { tacDay: { central: "2026-12-05" } } }), x3 = play(T, { id: "g3" }); T.st.xp = 160;
  assert.equal(T.A.tacGameEnd(x3.g, 100), 60, "隔天再給");
  const S = mk({ store: { tacDay: { screen: "2026-12-05" } } }), x4 = play(S, { id: "g4" }); S.st.xp = 110;
  assert.equal(S.A.tacGameEnd(x4.g, 100), 10, "別派今天加倍過不影響中炮門");
  const Z = mk(), x5 = play(Z, { id: "g5" }); assert.equal(Z.A.tacGameEnd(x5.g, 100), 0, "這盤沒加到修為就不加倍"); assert.equal(Z.st.tacDay, undefined);
  const N = mk(); N.st.xp = 150; assert.equal(N.A.tacGameEnd({ id: "g9" }, 100), 0, "沒觸發的盤");
});

test("英文：題字卡、報讀換英文；減少動態不放動畫", () => {
  const E = mk({ lang: "en", rm: true }); play(E); const c = E.R.cards[0];
  assert.deepEqual(c.kids.map((k) => k.textContent)[1], "Cannon Rules the Center"); assert.ok(c.cls.has("en") && c.cls.has("rm"));
  assert.ok(E.R.say[0].startsWith("Signature move: Cannon Rules the Center") && E.R.say[0].endsWith("Growth doubled this game."));
  assert.ok(E.doc.getElementById("tacCss").textContent.includes("#tacCard.rm{animation:none}"));
});

test("08b-cpugame 有接上：每次重畫跑 tacTick；結果視窗算修為前先結算加倍、並標出「絕學加倍」", () => {
  assert.ok(CPU.includes('o.form=formTick(st,MODE,draw)}catch(e){}try{if(typeof tacTick==="function")tacTick(st,MODE)}catch(e){}'));
  const i = CPU.indexOf('tacX=tacGameEnd(st,xp0)'), j = CPU.indexOf('const xpD=store.get("xp",0)-xp0');
  assert.ok(i > 0 && j > i, "加倍要在算 xpD 之前，結果視窗的 +N 才含加倍的那一份");
  assert.ok(CPU.includes('${tacX?`<small class="tcx">${formEn()?"Signature move ×2":"絕學加倍"}</small>`:""}'));
});

test("改壞驗證：把關鍵條件改掉，上面的情境要變結果", () => {
  const MUTS = [
    ["不看登堂", "if(!oscDengtang(oscGet(),ctx.sid,c))return null;", "", () => { const E = mkM({ osc: { v: 1, m: {} } }); return play(E).r !== null }],
    ["對方走的也算", "if(!last||last.by!==ctx.side)return null;", "if(!last)return null;", () => play(mkM(), { by: "b" }).r !== null],
    ["接續存檔回頭判", "TACS={key,n,hit:", "TACS={key,n:-1,hit:", () => { const E = mkM(), P = hitPos(); return E.A.tacTick({ id: "g1", human: "r", board: P.after, moves: [P.mv] }, "cpu") !== null }],
    ["一天不限次", "if(D[h.sid]===day)return 0;", "", () => { const E = mkM({ store: { tacDay: { central: "2026-12-05" } } }), x = play(E); E.st.xp = 130; return E.A.tacGameEnd(x.g, 100) !== 0 }],
    ["同一盤重複結算", "h.done=1;store.set(\"tacHit\",h);", "", () => { const E = mkM(), x = play(E); E.st.xp = 130; E.A.tacGameEnd(x.g, 100); E.st.tacDay = {}; return E.A.tacGameEnd(x.g, 100) !== 0 }],
  ];
  let cur = SRC;
  function mkM(opt) { return mk(Object.assign({}, opt || {}, { src: cur })) }
  for (const [nm, a, b, bad] of MUTS) {
    assert.equal(SRC.split(a).length - 1, 1, "改壞前原文要剛好一處：" + nm);
    const m = SRC.replace(a, b); assert.notEqual(m, SRC, "改壞沒套上：" + nm);
    console.log("改壞：" + nm + "（" + a + " → " + (b || "（刪掉）") + "）");
    cur = m; assert.ok(bad(), "改壞後情境要出錯：" + nm);
    cur = SRC; assert.ok(!bad(), "對照組要正常：" + nm);
  }
});

/* #566 預驗（iMac Claude 2，12/05）：實戰 /play/state 的走子紀錄經過 xiangqi-referee.js 的 moveOut，只帶 f、t、by…，不帶 cap。
   tacTick 要從上一次看到的棋盤推出被吃的子；隔了不只一步的舊棋盤不能拿來推 */
const OUT = (m) => ({ f: m.f, t: m.t, by: m.by });   /* moveOut 的形狀（不帶 cap） */
const FIX = "hist=st.moves.slice(0,-1).concat([{f:lm.f,t:lm.t,cap:pb[lm.t]}]);";

test("實戰的走子紀錄不帶 cap（referee moveOut 的形狀）：從上一次的棋盤推出吃了中卒，照樣觸發炮鎮中宮", () => {
  const E = mk(), P = hitPos(), g = { id: "g1", human: "r", board: P.before, moves: [] };
  E.A.tacTick(g, "cpu");
  g.board = P.after; g.moves = [OUT(P.mv)];
  assert.ok(!("cap" in g.moves[0]), "餵進去的真的沒有 cap");
  const r = E.A.tacTick(g, "cpu");
  assert.ok(r && r.tac === "c_zhong", "要觸發；拿到 " + JSON.stringify(r));
  assert.equal(E.R.cards.length, 1);
});

test("隔了不只一步才看到（舊棋盤不準）：不拿舊棋盤推吃子，不亂觸發", () => {
  const E = mk(), P = hitPos(), g = { id: "g1", human: "r", board: P.before, moves: [] };
  E.A.tacTick(g, "cpu");
  g.board = P.after; g.moves = [{ f: 0, t: 0, by: "b" }, { f: 0, t: 0, by: "r" }, OUT(P.mv)];   /* 中間兩步沒看到 */
  assert.equal(E.A.tacTick(g, "cpu"), null);
  assert.equal(E.R.cards.length, 0);
});

test("改壞驗證：拿掉「從上一次棋盤推吃子」那一句，moveOut 形狀就觸發不了（#566 預驗看到的樣子）", () => {
  assert.equal(SRC.split(FIX).length, 2, "07z9n-formation.js 要剛好一處：" + FIX);
  const bad = SRC.replace(FIX, ";");   /* 換成空敘述（直接刪會讓 if 沒有本體，整支檔語法錯） */
  assert.notEqual(bad, SRC, "改壞要真的套上");
  console.log("改壞：" + FIX + " → ;");
  const E = mk({ src: bad }), P = hitPos(), g = { id: "g1", human: "r", board: P.before, moves: [] };
  E.A.tacTick(g, "cpu"); g.board = P.after; g.moves = [OUT(P.mv)];
  assert.equal(E.A.tacTick(g, "cpu"), null, "拿掉之後應該觸發不了");
});
