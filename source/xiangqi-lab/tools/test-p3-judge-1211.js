// 12/11 判對錯盤查 P3（開發者回報「點對卻被判錯」後盤查所有判對錯的玩法）一次修七項：
//   ① 07z9j 築堤擺陣形💡提示：步數改在當下盤面算，被佔住的目標格跳過（vm 實跑）
//   ② 07z9c 雙馬守中宮：走滿 10 步時「先棄後取」寬限還沒過就繼續下（vm 實跑）
//   ③ 07z9c 幫學童挑錯著：沒收的著法不斷言玩家下得不好（原始碼）
//   ④ 07z9c 算盤：子力帳寫明算法（含過河兵 2），並用題庫核對真的照這套算（混合）
//   ⑤ 03-home-quiz 術語例局：題意只指這個術語的殺法（原始碼）
//   ⑥ 03-home-quiz 猜著法結算：「比最佳著法少」不是「比大師少」（原始碼）
//   ⑦ 07bht-td 舊塔防：帥令安軍、步步為營沒有效果，why() 直接擋（vm 實跑）
// 用法：node source/run-tests.js test-p3-judge-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const J = (x) => JSON.parse(JSON.stringify(x));

/* ---------- ① 築堤擺陣形提示 ---------- */
function loadFx() {
  const c = { window: { XQCore: C }, document: undefined, jhL: (zh) => zh, esc: (s) => String(s), jhWindDay: () => "2026-12-11",
    store: { get: (k, d) => d, set() {} } };
  vm.createContext(c);
  vm.runInContext(rd("xiangqi-db/m/07z9j-feixiang.js") + ";this.R={jhFxTargets,jhFxNearest,jhFxBlock:typeof jhFxBlock==='function'?jhFxBlock:null}", c);
  return c.R;
}
test("① 築堤擺陣形提示：目標格被自己的傌佔住，不能說仕 1 步到位；改指相", () => {
  const R = loadFx(), T = R.jhFxTargets({ B: [67], A: [76], P: [49] });
  const b = C.parseFen("3k5/9/9/9/9/4P4/9/5A3/4N4/4K1B2");
  assert.equal(b[76], "N"); assert.equal(b[68], "A"); assert.equal(b[87], "B");
  const n = R.jhFxNearest(b, T);
  assert.ok(n, "還有相可以提示");
  assert.notEqual(n.to, 76, "76 站著傌，不能當成仕的目的地");
  assert.deepEqual([n.at, n.to, n.d], [87, 67, 1], "相 87→67 一步到位");
});
test("① 築堤擺陣形提示：路被擋時照當下盤面算真的步數；只剩被佔住的框時改指擋路的子", () => {
  const R = loadFx(), T = R.jhFxTargets({ B: [67] });
  const b = new Array(90).fill(null); b[85] = "K"; b[3] = "k"; b[87] = "B"; b[77] = "A";   /* 象眼 77 被仕塞住 */
  const n = R.jhFxNearest(b, T);
  assert.ok(n && n.at === 87 && n.to === 67);
  assert.ok(n.d > 1, "塞象眼了，不能再說 1 步（實際 " + n.d + " 步）");
  const T2 = R.jhFxTargets({ A: [76] }), c = new Array(90).fill(null); c[85] = "K"; c[3] = "k"; c[68] = "A"; c[76] = "N";
  assert.equal(R.jhFxNearest(c, T2), null, "唯一的框被傌佔住：沒有能直接到位的子");
  assert.ok(R.jhFxBlock, "要有 jhFxBlock");
  assert.deepEqual(J(R.jhFxBlock(c, T2)), { at: 76, p: "N" }, "改指框裡擋路的傌");
});

/* ---------- ② 雙馬守中宮 ---------- */
const STILL = rd("xiangqi-db/m/00-util.js").replace(/\r\n/g, "\n").split("\n").find((l) => l.startsWith("function stillHere(")) || "";
function loadScr(store) {
  const mem = Object.assign({}, store), calls = { xp: [], toast: [] };
  const c = {
    window: { XQCore: C }, document: undefined, location: { hash: "#/journey/play" }, navKey: (h) => String(h).replace(/^#/, ""),
    jhL: (zh) => zh, jhT: (s) => s, esc: (s) => String(s), oscEn: () => false, i18nWxf: () => null, jhWindDay: () => "2026-12-11",
    store: { get: (k, d) => (k in mem ? J(mem[k]) : d), set: (k, v) => { mem[k] = v == null ? v : J(v) } },
    toast: (s) => calls.toast.push(s), setTimeout: (f) => f(), closeSheet() {}, addXP: (n, why, key) => calls.xp.push([n, key]), rsFin() {},
    lvWatch: () => {}, journeyGameEnd: () => {}, jName: (j) => j,
  };
  vm.createContext(c);
  vm.runInContext("let ROUTE_N=0;\n" + STILL + "\n" + rd("xiangqi-db/m/07z9c-screen.js") + ";this.R={JH_SCR_GUARD,lvWatch}", c);
  return { R: c.R, mem, calls };
}
const st = (b, n) => ({ id: "g1", human: "b", board: b, turn: "r", result: null, moves: Array.from({ length: n * 2 }, (_, i) => ({ by: i % 2 ? "r" : "b" })) });
const GP = (owe) => ({ jPending: { id: "jh:guard:screen", game: "g1", jhg: Object.assign({ limit: 10 }, owe == null ? {} : { owe }) } });
test("② 雙馬守中宮：第 10 步才棄子，提醒照出、寬限 2 步內取回就過關", () => {
  const L = loadScr(GP(null)), b0 = C.parseFen(L.R.JH_SCR_GUARD.fen), noHorse = b0.slice(); noHorse[b0.indexOf("n")] = null;
  L.R.lvWatch(st(noHorse, 10), {});
  assert.ok(L.mem.jPending, "走滿 10 步但剛棄子：寬限還沒過，不判輸");
  assert.equal(L.mem.jPending.jhg.owe, 10);
  assert.match(L.calls.toast.at(-1), /2 步內取回就不算輸/, "最後一步棄子也要提醒");
  const back = noHorse.slice(); back[back.indexOf("N")] = null;   /* 吃回紅傌 */
  L.R.lvWatch(st(back, 11), {});
  assert.equal(L.mem.jPending, null); assert.deepEqual(J(L.calls.xp), [[20, "guard:g1"]], "寬限內取回＝過關");
});
test("② 雙馬守中宮：寬限滿了還虧才判輸", () => {
  const L = loadScr(GP(9)), b0 = C.parseFen(L.R.JH_SCR_GUARD.fen), noHorse = b0.slice(); noHorse[b0.indexOf("n")] = null;
  L.R.lvWatch(st(noHorse, 10), {}); assert.ok(L.mem.jPending, "第 9 步虧、第 10 步寬限還沒過");
  L.R.lvWatch(st(noHorse, 11), {}); assert.equal(L.mem.jPending, null); assert.equal(L.calls.xp.length, 0);
  assert.match(L.calls.toast.at(-1), /2 步還沒取回/);
});

/* ---------- ③④ 挑錯著用詞、算盤子力帳 ---------- */
const SCR = rd("xiangqi-db/m/07z9c-screen.js");
test("〔原始碼〕③ 幫學童挑錯著：沒收的著法說「不是老師挑的那幾步」，不說「這樣走也不太好」（中英文）", () => {
  assert.ok(!SCR.includes("這樣走也不太好"), "舊用詞還在");
  assert.ok(SCR.includes('jhL("這步不是老師挑的那幾步。想想課上教的：屏風馬要先站穩，再試一次。","That isn\'t one of the moves the teacher picked.'));
  assert.ok(!SCR.includes('"Not quite. Remember the lesson'), "舊英文還在");
});
test("〔混合〕④ 算盤：子力帳寫明算法（過河兵 2），題庫 30 題的 mat 真的照這套算", () => {
  assert.ok(SCR.includes("子力帳（車 9、馬 4、炮 4.5、仕相各 2、兵 1、過河兵 2）："));
  assert.ok(SCR.includes("pawn across the river 2"));
  const V = { R: 9, N: 4, C: 4.5, A: 2, B: 2, P: 1 }, items = JSON.parse(rd("xiangqi-lab/site/data/zmhall/screen-abacus.json")).items;
  let plain = 0;
  for (const q of items) {
    const b = C.parseFen(q.fen.split(" ")[0]), m = { r: 0, b: 0 }, m0 = { r: 0, b: 0 };
    b.forEach((p, i) => {
      if (!p) return; const U = p.toUpperCase(), red = p === U, row = (i / 9) | 0;
      let v = V[U] || 0; m0[red ? "r" : "b"] += v;
      if (U === "P" && (red ? row <= 4 : row >= 5)) v = 2;
      m[red ? "r" : "b"] += v;
    });
    assert.deepEqual(J(q.mat), m, q.id);
    if (m0.r === m.r && m0.b === m.b) plain++;
  }
  assert.ok(plain < items.length, "要有題目真的用到過河兵 2（不然這條說明沒必要）");
});

/* ---------- ⑤⑥ 術語例局、猜著法結算 ---------- */
const QZ = rd("xiangqi-db/m/03-home-quiz.js");
test("〔原始碼〕⑤ 術語例局：題意只指這個術語的殺法（中英文），不再寫「走一步就能將死」", () => {
  assert.ok(!QZ.includes("走一步就能將死，想想看是哪一步？"), "舊題意還在");
  assert.ok(QZ.includes("`用「${t.n}」的殺法，${PLAYER[t.ex.side]}走一步將死。想想看是哪一步？`"));
  /* 12/11 #685 審查 P3：原本斷言英文題意要有 mate in one with the "${t.n}" pattern（英文介面夾中文術語名），改成英文題意走 rulesTermEn()、舊寫法不能再出現；實際每個術語的英文題意在下一項用 vm 實跑檢查 */
  assert.ok(!QZ.includes('mate in one with the "${t.n}" pattern'), "英文題意還直接放中文術語名");
  assert.ok(QZ.includes("mate in one with ${rulesTermEn(t.n)}. Which move is it?"), "英文題意要用 rulesTermEn()");
});
/* 12/11 #685 審查 P3：從原始碼抽出 RULES_TERM_EN、rulesTermEn() 和英文題意的樣板，對 terms.json 每個有例局的術語實際組出英文題意 */
function loadTermEn(i18nText) {
  const a = QZ.indexOf("const RULES_TERM_EN="), z = QZ.indexOf('"this pattern"}', a);
  assert.ok(a >= 0 && z > a, "找不到 RULES_TERM_EN／rulesTermEn");
  const m = QZ.match(/cap\.textContent=EN\?(`[^`]*`):/);
  assert.ok(m, "找不到英文題意樣板");
  const c = { i18nText }; vm.createContext(c);
  vm.runInContext(QZ.slice(a, z + '"this pattern"}'.length) + ";this.T=RULES_TERM_EN;this.f=rulesTermEn;this.cap=(t)=>" + m[1] + ";", c);
  return c;
}
const CJK = /[\u2e80-\u9fff\uf900-\ufaff\uff00-\uffef]/;
test("⑤ 術語例局英文題意：每個有例局的術語都用英文名，不含中日韓字元", () => {
  const D = JSON.parse(rd("xiangqi-lab/site/data/terms.json")), ex = D.items.filter((t) => t.ex);
  assert.ok(ex.length >= 14, "有例局的術語至少 14 個（實際 " + ex.length + "）");
  const c = loadTermEn(undefined), seen = new Set();
  for (const t of ex) {
    const s = c.cap(t);
    assert.ok(!CJK.test(s), t.n + " 的英文題意夾中文：" + s);
    assert.ok(c.T[t.n], t.n + " 沒有英文名，題意只會寫 this pattern");
    assert.ok(s.includes('"' + c.T[t.n] + '"'), t.n + " 題意沒放英文名：" + s);
    assert.match(s, /^(Red|Black) to move: mate in one with the ".+" pattern\. Which move is it\?$/);
    seen.add(c.T[t.n].toLowerCase());
  }
  assert.equal(seen.size, ex.length, "英文名不能重複");
  assert.notEqual(c.T["悶宮"].toLowerCase(), c.T["悶殺"].toLowerCase(), "悶宮、悶殺要分開");
  /* 查不到表時：i18nText 給英文就用、給中文或沒有就寫 this pattern */
  const g = loadTermEn((x) => (x === "新術語" ? "New Pattern" : x));
  assert.equal(g.f("新術語"), 'the "New Pattern" pattern');
  assert.equal(g.f("沒翻的術語"), "this pattern");
  assert.equal(loadTermEn(undefined).f("沒翻的術語"), "this pattern");
});
test("〔原始碼〕⑥ 猜著法結算：平均每步跟最佳著法比（中英文），不寫「比大師少」", () => {
  assert.ok(!QZ.includes("比大師少"), "舊字還在");
  assert.ok(QZ.includes("・平均每步比最佳著法少 ${Math.round(acpl)} 分"));
  assert.ok(QZ.includes("points per move below the best move"));
});

/* ---------- ⑦ 舊塔防兩招 ---------- */
test("⑦ 舊塔防：帥令安軍、步步為營沒有效果，why() 擋下、cast 不扣靈力", () => {
  const ctx = { console, Math, JSON }; vm.createContext(ctx);
  vm.runInContext(rd("xiangqi-db/m/07bht-td.js") + "\n;this.BHTD=BHTD;", ctx); const B = ctx.BHTD;
  const start = B.startFen(1, C), P = { start, startTurn: "r", board: C.parseFen(start), turn: "r", moves: [], human: "r" }; P.pos = [C.fen(P.board, "r")];
  P.td = B.boot({ lv: 1, ch: "x_bing", L: 30, diff: 2 }, P, C);
  P.td.sk = ["shen3", "bu4"]; P.td.me.sp = 60;
  assert.ok(P.board.includes("P"), "盤上有兵（步步為營原本找得到目標）");
  assert.match(B.why(P, "bu4", C) || "", /步步為營放了也沒效果/);
  assert.match(B.why(P, "shen3", C) || "", /帥令安軍沒有可以解的/);
  const sp = P.td.me.sp, r = B.cast(P, { k: "bu4", t: [P.board.indexOf("P")] }, C);
  assert.ok(r && r.err, "cast 要回錯誤"); assert.equal(P.td.me.sp, sp, "不扣靈力");
  assert.deepEqual(J(P.td.li), [], "沒寫進 li");
});
