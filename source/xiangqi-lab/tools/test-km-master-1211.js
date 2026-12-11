// 幻影棋客大師棋風（開發者 12/11 選單：「開局庫＋權重＋逐步吻合度」「虛構名號，不寫本名」「跟現有棋風一樣 10～16 級」）。
// 不開瀏覽器、不開引擎：切 src/local.js 的 STYLE2、KM_MST 那幾行、練功房 07z5-cpuroom.js 的大師按鈕來跑；開局庫讀 tools/master-style/books/（發布時複製成 data/masters/）。
// 驗：① 大師棋風照自己擬合的權重換步（T.w），沒有權重的不認得；② 只在挑戰電腦、校準過的級數生效，回傳帶權重；③ 校準表、權重表形狀；
//     ④ 開局庫：每位都有、格式讀得懂、每一步都合法、前 20 手才查；⑤ 十位的開局、權重彼此明顯不同；⑥ 練功房：十個按鈕中英文都有、id 跟 local.js 一樣、不寫本名；⑦ 改壞驗證。
// 用法：node source/run-tests.js test-km-master-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const LAB = path.join(__dirname, ".."), M = path.join(LAB, "..", "xiangqi-db", "m"), BOOKS = path.join(__dirname, "master-style", "books");
const LOCAL = fs.readFileSync(path.join(LAB, "src/local.js"), "utf8").replace(/\r\n/g, "\n"), C = require("../site/core.js");
const CR = fs.readFileSync(path.join(M, "07z5-cpuroom.js"), "utf8").replace(/\r\n/g, "\n");
function cut(src, a, b) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j + b.length) }
const S2SRC = cut(LOCAL, "/* STYLE2:BEGIN */", "/* STYLE2:END */"), SPSRC = cut(LOCAL, "/* STYLEPICK:BEGIN */", "/* STYLEPICK:END */");
const mk = (src) => new Function("C", src + "\nreturn STYLE2(C);")(C);
const S2 = mk(S2SRC), SP = new Function("C", SPSRC + "\nreturn STYLEPICK(C);")(C);
const ev = (re) => new Function("return " + LOCAL.match(re)[1])();
const KM_MST = ev(/const KM_MST=(\[[^\]]*\])/), MST_W = ev(/const KM_MST_W=\/\*MSTW\*\/(\{[^;]*\});/), MST_T = ev(/const KM_MST_TUNE=\/\*MSTT\*\/(\{[^;]*\});/);
const START = C.parseFen(C.START), L = (mv, v, extra) => Object.assign({ mv, v, pv: [mv], mate: null }, extra || {}), one = () => 0.5;
const FEATS = ["chk", "cap", "fwd", "cross", "press", "guard", "ab", "ret", "exchange", "sac", "sacAtk", "threat", "pawnMv", "pawnHalf", "rep"];
/* 這一段 src 裡 KM_STY～kmStyTune（不含笑面掌櫃之後），注入 kindOf、zgOn */
const tuneFn = (src) => new Function("kindOf", "zgOn", "SP", "BASE", src.slice(src.indexOf("  const KM_STY="), src.indexOf("\n  /* 開新局帶 sty")) + "\nreturn kmStyTune;")((G) => G.kind || "cpu", (G) => G.opp === "zhanggui", SP, "./");

test("① 大師棋風：照自己的權重（T.w）換步；沒帶權重的大師 id 不換", () => {
  const lv = { movetime: 300 }, r = { lines: [L("h2e2", 30), L("c3c4", 20)] };
  assert.equal(S2.pick(r, lv, START, "r", "m01", { k: 1, gate: 30, w: { pawnMv: 40 } }, one).mv, "c3c4", "愛挺兵的權重 → 挺兵");
  assert.equal(S2.pick(r, lv, START, "r", "m01", { k: 1, gate: 30, w: { pawnMv: -40 } }, one).mv, "h2e2", "不愛挺兵 → 當頭炮");
  assert.equal(S2.pick(r, lv, START, "r", "m01", { k: 1, gate: 30 }, one).mv, "h2e2", "沒有權重＝不認得，走基準步");
  assert.equal(S2.pick(r, lv, START, "r", "pawn", { k: 2, gate: 30 }, one).mv, "c3c4", "六型照舊");
});

test("② 只在挑戰電腦第 10～16 級、校準過的格子生效；回傳帶這位的權重", () => {
  const kt = tuneFn(LOCAL);
  const [lvn, row] = Object.entries(MST_T)[0], id = Object.keys(row)[0];
  const t = kt({ level: +lvn, sty: id });
  assert.deepEqual(t, Object.assign({}, row[id], { w: MST_W[id] }));
  assert.equal(kt({ level: 9, sty: id }), null, "第 9 級沒有");
  assert.equal(kt({ level: +lvn, sty: "m99" }), null, "不認得的 id");
  for (const g of [{ journey: "inn:x" }, { practice: {} }, { arena: "qin" }, { reward: 1 }, { opp: "zhanggui" }, { rlv: 9 }, { kind: "pvp" }])
    assert.equal(kt(Object.assign({ level: +lvn, sty: id }, g)), null, JSON.stringify(g));
  assert.ok(kt({ level: 10, sty: "atk" }) === null || !("w" in kt({ level: 10, sty: "atk" })), "六型不帶權重");
  assert.match(LOCAL, /if\(\(KM_STY\.includes\(s\)\|\|KM_MST\.includes\(s\)\)&&kindOf\(P\)==="cpu"/, "/play/new 記得下大師 id");
  assert.match(LOCAL, /\.\.\.KM_MST\.filter\(k=>\(KM_MST_TUNE\[n\]\|\|\{\}\)\[k\]\)/, "/play/state 的 styOk 列出各級開了哪幾位大師");
});

test("③ 校準表、權重表：十位都有權重；只有第 10～16 級、k > 0、門檻 20～80；每一級至少開 8 位", () => {
  assert.equal(KM_MST.length, 10); assert.equal(new Set(KM_MST).size, 10);
  for (const id of KM_MST) { assert.ok(MST_W[id] && Object.keys(MST_W[id]).length >= 5, id); for (const [k, v] of Object.entries(MST_W[id])) { assert.ok(FEATS.includes(k), id + k); assert.ok(Number.isFinite(v) && Math.abs(v) <= 400, id + k + v) } }
  for (const [n, row] of Object.entries(MST_T)) { assert.ok(+n >= 10 && +n <= 16, n);
    for (const [id, t] of Object.entries(row)) { assert.ok(KM_MST.includes(id), id); assert.ok(t.k > 0 && t.gate >= 20 && t.gate <= 80, n + id) } }
  for (let n = 10; n <= 16; n++) assert.ok(Object.keys(MST_T[n] || {}).length >= 8, `第 ${n} 級只開 ${Object.keys(MST_T[n] || {}).length} 位`);
});

const BK = Object.fromEntries(KM_MST.map((id) => [id, JSON.parse(fs.readFileSync(path.join(BOOKS, id + ".json"), "utf8"))]));
test("④ 開局庫：每位都有、讀得懂、每一步都合法；只在前 20 手、不是排局時查", () => {
  for (const id of KM_MST) { const j = BK[id], B = SP.bookParse(j); assert.equal(j.id, id); assert.equal(B.maxPly, 20); assert.ok(Object.keys(B.pos).length > 300, id);
    for (const [k, ms] of Object.entries(B.pos)) { const [fen, s] = k.split(" "), b = C.parseFen(fen), side = s === "w" ? "r" : "b", lg = C.legal(b, side);
      for (const [u] of ms) { const f = C.parseSq(u.slice(0, 2)), t = C.parseSq(u.slice(2, 4)); assert.ok(lg.some(([x, y]) => x === f && y === t), id + " " + k + " " + u) } }
    assert.ok(SP.bookPick(B, START, "r", one), id + " 開局第一手查得到") }
  assert.match(LOCAL, /const mb=!zg&&!P\.start&&n<MST_BOOK_PLY&&KM_MST\.includes\(P\.sty\)&&kmStyTune\(P\)\?await mstBookLoad\(P\.sty\):null/);
  assert.match(LOCAL, /fetch\(BASE\+"data\/masters\/"\+id\+"\.json"\)/);
  assert.match(LOCAL, /,MST_BOOK_PLY=20;/);
});

test("⑤ 十位彼此明顯不同：紅方第一手分布、權重兩兩都有差距", () => {
  const first = {}; for (const id of KM_MST) { const ms = SP.bookParse(BK[id]).pos[C.fen(START, "r")], tot = ms.reduce((a, [, n]) => a + n, 0); first[id] = Object.fromEntries(ms.map(([u, n]) => [u, n / tot])) }
  const l1 = (a, b) => { let d = 0; for (const k of new Set([...Object.keys(a), ...Object.keys(b)])) d += Math.abs((a[k] || 0) - (b[k] || 0)); return d };
  const wd = (a, b) => { let d = 0; for (const k of FEATS) d += Math.abs((a[k] || 0) - (b[k] || 0)); return d };
  for (let i = 0; i < 10; i++) for (let j = i + 1; j < 10; j++) { const a = KM_MST[i], b = KM_MST[j];
    assert.ok(l1(first[a], first[b]) + wd(MST_W[a], MST_W[b]) / 100 >= 0.3, `${a} 和 ${b} 太像：第一手差 ${l1(first[a], first[b]).toFixed(2)}、權重差 ${wd(MST_W[a], MST_W[b])}`) }
});

test("⑥ 練功房：十個大師按鈕中英文都有、id 跟 local.js 一樣、不寫本名", () => {
  const ui = new Function("return " + CR.match(/const KM_MST_UI=\/\*MSTUI\*\/(\[[\s\S]*?\]\]);/)[1])();
  assert.deepEqual(ui.map((x) => x[0]), KM_MST);
  for (const x of ui) { assert.equal(x.length, 5); for (const s of x.slice(1)) assert.ok(typeof s === "string" && s.length >= 2, x[0]);
    assert.match(x[1] + x[2], /[一-鿿]/); assert.doesNotMatch(x[3] + x[4], /[一-鿿]/, x[0] + " 英文不能有中文") }
  /* 不寫本名：拿網站 data/gmbios.json 的大師名單比對（測試檔本身也不寫名字） */
  const site = [path.join(LAB, "site", "data", "gmbios.json"), path.join(LAB, "..", "..", "data", "gmbios.json")].find((f) => fs.existsSync(f));
  if (site) { const names = Object.keys(JSON.parse(fs.readFileSync(site, "utf8"))).filter((n) => n.length >= 2), txt = JSON.stringify(ui);
    assert.ok(names.length > 50); for (const n of names) assert.ok(!txt.includes(n), "畫面不能寫本名") }
  assert.match(CR, /const crStyAll=\(\)=>KM_STY_UI\.concat\(KM_MST_UI\);/);
  assert.match(CR, /return crStyAll\(\)\.some\(x=>x\[0\]&&x\[0\]===s\)\?s:""/, "存的大師 id 認得");
  assert.match(CR, /LM=KM_MST_UI\.filter\(x=>ok\.includes\(x\[0\]\)\)/, "只列這一級校準過的大師");
});

test("⑦ 改壞驗證：拿掉 T.w、kmStyTune 不帶權重、練功房不認得大師 id，各自要被抓到", () => {
  const lv = { movetime: 300 }, r = { lines: [L("h2e2", 30), L("c3c4", 20)] };
  const a = "w=T.w||W[style];"; assert.ok(S2SRC.includes(a));
  const m1 = mk(S2SRC.replace(a, "w=W[style];")).pick(r, lv, START, "r", "m01", { k: 1, gate: 30, w: { pawnMv: 40 } }, one).mv;
  console.log("改壞①（不用 T.w）：", m1); assert.equal(m1, "h2e2");
  const b = "return t&&ms?Object.assign({},t,{w:KM_MST_W[G.sty]}):t"; assert.ok(LOCAL.includes(b));
  const [lvn, row] = Object.entries(MST_T)[0], id = Object.keys(row)[0], t2 = tuneFn(LOCAL.replace(b, "return t"))({ level: +lvn, sty: id });
  console.log("改壞②（不帶權重）：", JSON.stringify(t2)); assert.ok(!t2.w, "改壞後沒有權重");
  assert.ok(tuneFn(LOCAL)({ level: +lvn, sty: id }).w, "對照組：原版有權重");
  const c = 'return crStyAll().some(x=>x[0]&&x[0]===s)?s:""'; assert.ok(CR.includes(c));
  const sty = (src) => { const i = src.indexOf("const KM_STY_UI="), j = src.indexOf("const crStyNm="); return new Function("store", src.slice(i, j) + "\nreturn crSty();")({ get: () => "m03" }) };
  const g1 = sty(CR.replace(c, 'return KM_STY_UI.some(x=>x[0]&&x[0]===s)?s:""')); console.log("改壞③（練功房不認得大師 id）：", JSON.stringify(g1)); assert.equal(g1, "");
  assert.equal(sty(CR), "m03", "對照組：原版認得");
});
