// 幻影棋客棋風（開發者 12/05 選單：「棋風選步＋自我對局校準」「挑戰電腦選級數時多一排」，另加棄子、纏鬥、騷擾、兵卒衝鋒四型）。
// 不開瀏覽器、不開引擎：把 src/local.js 的 /* STYLE2:BEGIN */～END 切出來跑（跟 output/style-train 訓練循環同一份），引擎結果用手做的候選清單代替。
// 驗：① 特徵算得對（挺兵、兌子、補仕相、將軍、捉沒人保護的子、走回頭路）；② 安全：被將軍、有殺棋、殘局、超出門檻、強度 0 一律走基準步；
//     ③ 各型在門檻內真的會換成自己的棋風那步；④ 只在挑戰電腦第 10～16 級、訓練校準過的格子生效（石桌往事、練習、擂台、笑面掌櫃、驛站旅人不套）；
//     ⑤ 練功房開新局帶 sty、笑面掌櫃不帶；⑥ 校準表形狀；⑦ 改壞驗證。
// 用法：node source/run-tests.js test-km-style-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const LAB = path.join(__dirname, ".."), M = path.join(LAB, "..", "xiangqi-db", "m");
const LOCAL = fs.readFileSync(path.join(LAB, "src/local.js"), "utf8").replace(/\r\n/g, "\n"), C = require("../site/core.js");
const CR = fs.readFileSync(path.join(M, "07z5-cpuroom.js"), "utf8").replace(/\r\n/g, "\n");
function cut(src, a, b) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j + b.length) }
const S2SRC = cut(LOCAL, "/* STYLE2:BEGIN */", "/* STYLE2:END */");
const mk = (src) => new Function("C", src + "\nreturn STYLE2(C);")(C);
const S2 = mk(S2SRC);
const B = (s) => C.parseFen(s);
const START = C.parseFen(C.START);
const L = (mv, v, extra) => Object.assign({ mv, v, pv: [mv], mate: null }, extra || {});
const one = () => 0.5;   /* 固定亂數：基準步抽到中間那條、抖動＝0 */

test("① 特徵：挺兵、兌子、補仕相、將軍、捉沒人保護的子、走回頭路", () => {
  const f = (b, s, mv, seen) => S2.feats(b, s, { mv, pv: [mv] }, seen);
  assert.equal(f(START, "r", "c3c4").pawnMv, 1); assert.equal(f(START, "r", "c3c4").fwd, 1);
  assert.equal(f(START, "r", "b2b9").exchange, 1, "炮打馬、對方回吃＝兌子");
  assert.equal(f(START, "r", "d0e1").ab, 1, "上仕");
  const K = B("4k4/9/9/9/9/9/9/9/9/R3K4");
  assert.equal(f(K, "r", "a0a9").chk, 1, "車到底線將軍");
  assert.equal(f(K, "r", "a0a5").chk, 0);
  const H = B("4k4/9/9/9/4n4/9/9/9/9/R3K4");
  assert.equal(f(H, "r", "a0a5").threat, 1, "車橫到第 5 排捉沒人保護的馬");
  assert.equal(f(H, "r", "a0a1").threat, 0);
  const b1 = C.make(START, C.parseSq("h2"), C.parseSq("e2"));
  assert.equal(f(START, "r", "h2e2", new Set([C.fen(b1, "b")])).rep, 1, "走完的局面出現過＝回頭路");
  assert.equal(f(START, "r", "h2e2", new Set()).rep, 0);
});

test("② 安全：被將軍、有殺棋、殘局、超出門檻、強度 0，一律走基準步", () => {
  const lv = { movetime: 300 }, T = { k: 2, gate: 30 };
  /* 開局：最佳 h2e2（基準步），挺兵 c3c4 差 10 分在門檻內 → 兵卒衝鋒型會換 */
  assert.equal(S2.pick({ lines: [L("h2e2", 30), L("c3c4", 20)] }, lv, START, "r", "pawn", T, one).mv, "c3c4");
  assert.equal(S2.pick({ lines: [L("h2e2", 30), L("c3c4", -10)] }, lv, START, "r", "pawn", T, one).mv, "h2e2", "差 40 分超出門檻 30");
  assert.equal(S2.pick({ lines: [L("h2e2", 30), L("c3c4", 20)] }, lv, START, "r", "pawn", { k: 0, gate: 30 }, one).mv, "h2e2", "強度 0＝預設");
  assert.equal(S2.pick({ lines: [L("h2e2", 30), L("c3c4", 20, { mate: 9 })] }, lv, START, "r", "pawn", T, one).mv, "h2e2", "有殺棋");
  const CK = B("rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P3P1P/1C5C1/4r4/RNBAKABNR");
  assert.ok(C.inCheck(CK, "r"));
  assert.equal(S2.pick({ lines: [L("e0e1", 30), L("d0e1", 25)] }, lv, CK, "r", "def", T, one).mv, "e0e1", "被將軍不換");
  const EG = B("4k4/9/9/9/9/2P6/9/9/9/R3K4");
  assert.equal(S2.pick({ lines: [L("a0a1", 30), L("c4c5", 25)] }, lv, EG, "r", "pawn", T, one).mv, "a0a1", "殘局（車馬炮 ≤ 4）不換");
  assert.equal(S2.pick({ lines: [L("h2e2", 30), L("c3c4", 20)] }, lv, START, "r", "nope", T, one).mv, "h2e2", "不認得的棋風");
});

test("②之二 基準步只從這一級的前 multipv 條裡抽（多要的候選只給棋風用），跟預設幻影棋客一樣", () => {
  const lv = { depth: 8, multipv: 2, margin: 50 }, seen = new Set();
  const r = { lines: [L("h2e2", 30), L("b2e2", 28), L("c3c4", 27), L("g3g4", 26), L("h0g2", 25)] };
  for (let i = 0; i < 50; i++) { const x = i / 50; const p = S2.pick(r, lv, START, "r", "atk", { k: 0.0001, gate: 1 }, () => x, seen); assert.ok(["h2e2", "b2e2"].includes(p.mv), p.mv) }
});

test("③ 各型在門檻內換成自己的那步", () => {
  const lv = { movetime: 300 }, T = { k: 2, gate: 40 };
  assert.equal(S2.pick({ lines: [L("c3c4", 30), L("d0e1", 25)] }, lv, START, "r", "def", T, one).mv, "d0e1", "防守型不挺兵、改補仕");
  assert.equal(S2.pick({ lines: [L("h2e2", 30), L("b2b9", 25, { pv: ["b2b9", "a9b9"] })] }, lv, START, "r", "grind", T, one).mv, "h2e2", "纏鬥型不兌子");
  { const F = S2.feats(START, "r", { mv: "b2b9", pv: ["b2b9", "a9b9"] }); assert.equal(F.exchange, 1);
    assert.ok(F.exchange * S2.W.def.exchange > 0 && F.exchange * S2.W.grind.exchange < 0, "兌子：防守型加分、纏鬥型扣分") }
  assert.equal(S2.pick({ lines: [L("c3c4", 30), L("d0e1", 25)] }, lv, START, "r", "pawn", T, one).mv, "c3c4", "兵卒衝鋒型照挺兵");
  const b1 = C.make(START, C.parseSq("h2"), C.parseSq("e2"));
  assert.equal(S2.pick({ lines: [L("h2e2", 30), L("b2e2", 25)] }, lv, START, "r", "grind", T, one, new Set([C.fen(b1, "b")])).mv, "b2e2", "纏鬥型不走回頭路");
});

test("④ 只在挑戰電腦第 10～16 級、校準過的格子生效", () => {
  const src = cut(LOCAL, "  const KM_STY=", "\n  /* 開新局帶 sty").replace("\n  /* 開新局帶 sty", "");
  const f = new Function("kindOf", "zgOn", "TUNE", src.replace(/const KM_STY_TUNE=[^;]*;/, "const KM_STY_TUNE=TUNE;") + "\nreturn kmStyTune;");
  const kt = f((G) => G.kind || "cpu", (G) => G.opp === "zhanggui", { 10: { atk: { k: 1, gate: 30 } }, 16: { def: { k: 2, gate: 40 } } });
  assert.deepEqual(kt({ level: 10, sty: "atk" }), { k: 1, gate: 30 });
  assert.equal(kt({ level: 9, sty: "atk" }), null, "第 9 級沒有");
  assert.equal(kt({ level: 10, sty: "def" }), null, "沒校準的型不開");
  assert.deepEqual(kt({ ranked: true, rk: 15, sty: "def" }), { k: 2, gate: 40 }, "晉級賽照段位那一級（rk 15＝第 16 級）");
  for (const g of [{ journey: "inn:x" }, { practice: {} }, { arena: "qin" }, { reward: 1 }, { opp: "zhanggui" }, { rlv: 9 }, { kind: "pvp" }])
    assert.equal(kt(Object.assign({ level: 10, sty: "atk" }, g)), null, JSON.stringify(g));
  assert.match(LOCAL, /zgSet\(b\);kmStySet\(b\);/, "/play/new 記下棋風");
  assert.match(LOCAL, /const sy=!zg&&!hp\?kmStyTune\(P\):null;/);
  assert.match(LOCAL, /Math\.max\(sy\?S2\.mpvOf\(lv\):1,zg\?SP\.mpvOf\(zl\):hp\?HP\.mpvOf\(lv\):lv\.multipv\|\|1\)/);
  assert.match(LOCAL, /if\(sy\)mv=S2\.pick\(r,lv,P\.board,P\.turn,P\.sty,sy,Math\.random,new Set\(P\.pos\|\|\[\]\)\)\.mv;/);
  assert.match(LOCAL, /sty:kmStyTune\(P\)\?P\.sty:null,styOk:/, "/play/state 回這盤的棋風與各級開了哪幾型");
});

test("⑤ 練功房：開新局帶 sty（笑面掌櫃不帶）；按鈕的型跟 local.js 一樣", () => {
  assert.match(CR, /\.\.\.\(crOpp\(\)!=="zhanggui"&&crSty\(\)\?\{sty:crSty\(\)\}:\{\}\)/);
  const ui = [...cut(CR, "const KM_STY_UI=", "]];").matchAll(/\["(\w*)","/g)].map((m) => m[1]).filter(Boolean);
  const ks = JSON.parse(LOCAL.match(/const KM_STY=(\[[^\]]*\]);/)[1]);
  assert.deepEqual(ui, ks);
  assert.match(CR, /crStyRow\(lv0\)/, "選難度表單有棋風一排");
  assert.match(CR, /id="crStyB"/, "卡片有棋風鈕（晉級賽沒有卷軸也能換）");
  assert.match(CR, /rk\|\|crStyOk\(crLevel\(\)\)\.includes\(crSty\(\)\)/, "卡片：這一級沒開的棋風顯示預設（預覽站 12/06 看到第 5 級還寫棄子型）");
});

test("⑥ 校準表：只有第 10～16 級、認得的型，k > 0、門檻 30～200", () => {
  const T = new Function("return " + LOCAL.match(/const KM_STY_TUNE=(\{[\s\S]*?\});\n/)[1])(), ks = JSON.parse(LOCAL.match(/const KM_STY=(\[[^\]]*\]);/)[1]);
  for (const [n, row] of Object.entries(T)) { assert.ok(+n >= 10 && +n <= 16, n); for (const [s, t] of Object.entries(row)) { assert.ok(ks.includes(s), s); assert.ok(t.k > 0 && t.gate >= 30 && t.gate <= 200, n + s) } }
});

test("⑦ 改壞驗證：拿掉被將軍保護、門檻、基準步限 multipv，各自要被抓到", () => {
  const swap = (a, b) => { assert.ok(S2SRC.includes(a), "找不到要改壞的原文：" + a); return mk(S2SRC.replace(a, b)) };
  const lv = { movetime: 300 }, T = { k: 2, gate: 30 }, CK = B("rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P3P1P/1C5C1/4r4/RNBAKABNR");
  const m1 = swap("||C.inCheck(b,s))return{mv:ref.mv,why:\"forced\"}", ")return{mv:ref.mv,why:\"forced\"}");
  const a1 = m1.pick({ lines: [L("e0e1", 30), L("d0e1", 25)] }, lv, CK, "r", "def", T, one).mv; console.log("改壞①（被將軍也換）：", a1); assert.equal(a1, "d0e1");
  const m2 = swap("if(x.v<floor||Math.abs(x.v-ref.v)>G)continue;", "");
  const a2 = m2.pick({ lines: [L("h2e2", 30), L("c3c4", -60)] }, lv, START, "r", "pawn", { k: 9, gate: 30 }, one).mv; console.log("改壞②（不看門檻）：", a2); assert.equal(a2, "c3c4");
  const m3 = swap("pool=lines.slice(0,Math.max(1,+(lv&&lv.multipv)||1)).filter", "pool=lines.filter");
  const r = { lines: [L("h2e2", 30), L("b2e2", 28), L("c3c4", 27), L("g3g4", 26), L("h0g2", 25)] }; let out = 0;
  for (let i = 0; i < 50; i++) { const x = i / 50; if (!["h2e2", "b2e2"].includes(m3.pick(r, { depth: 8, multipv: 2, margin: 50 }, START, "r", "atk", { k: 0.0001, gate: 1 }, () => x).mv)) out++ }
  console.log("改壞③（基準步從全部候選抽）：抽到前 2 條以外", out, "次"); assert.ok(out > 0);
  /* 對照組：原版三項都對 */
  assert.equal(S2.pick({ lines: [L("e0e1", 30), L("d0e1", 25)] }, lv, CK, "r", "def", T, one).mv, "e0e1");
  assert.equal(S2.pick({ lines: [L("h2e2", 30), L("c3c4", -60)] }, lv, START, "r", "pawn", { k: 9, gate: 30 }, one).mv, "h2e2");
});
