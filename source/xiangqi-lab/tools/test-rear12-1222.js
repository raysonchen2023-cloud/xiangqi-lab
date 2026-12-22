/* 古戰場殿後 12 場（m/07g8-rear12.js）：每朝一場、局面合法、加場的開放條件、不影響「千古名將」與一卷 5 場的獎勵、英文齊全。
   用法 node --test xiangqi-lab/tools/test-rear12-1222.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), M = (f) => fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", f), "utf8");
const core = [path.join(ROOT, "..", "core.js"), path.join(ROOT, "xiangqi-lab", "site", "core.js"), path.join(ROOT, "xiangqi-lab", "src", "core.js")].find((p) => fs.existsSync(p));
const C = require(core), SRC = M("07g8-rear12.js"), G = M("07g-battle.js");
const ERAS = ["qin", "han", "sanguo", "weijin", "nanbei", "sui", "tang", "wudai", "song", "yuan", "ming", "qing"];
function load(src) { return vm.runInNewContext("let battleData=async()=>({B:{eras:{}}});" + src + ";({REAR12_CARDS,REAR12_POS,REAR12_EN,rear12Merge})", {}) }
const R = load(SRC), J = (x) => JSON.parse(JSON.stringify(x));

const cut = (a, z) => { const i = G.indexOf(a), j = G.indexOf(z, i); assert.ok(i >= 0 && j > i, a); return G.slice(i, j) };

/* 局面檢查：回問題清單 */
function bad(P) {
  const o = [], b = C.parseFen(P.fen), g = C.parseSq(P.guard), goal = P.goal ? C.parseSq(P.goal) : -1, K = b.indexOf("K"), k = b.indexOf("k");
  const n = {}; for (const p of b) if (p) n[p] = (n[p] || 0) + 1;
  for (const [p, m] of Object.entries({ K: 1, k: 1, R: 2, r: 2, N: 2, n: 2, C: 2, c: 2, A: 2, a: 2, B: 2, b: 2, P: 5, p: 5 })) if ((n[p] || 0) > m) o.push(p + " 太多");
  if (K < 0 || k < 0) return ["缺將帥"];
  if (K % 9 === k % 9) { let hit = 0; for (let i = k + 9; i < K; i += 9) if (b[i]) hit++; if (!hit) o.push("將帥對臉") }
  if (C.inCheck(b, "r") || C.inCheck(b, "b")) o.push("開局就在將軍");
  if (!b[g] || b[g] !== b[g].toUpperCase() || b[g] === "K") o.push("護送的子不是紅方的子");
  if (C.legal(b, "b").some(([, t]) => t === g)) o.push("黑方第一步就吃得到護送的子");
  if (goal >= 0 && (b[goal] || goal === g)) o.push("目標格有子");
  if (P.turn !== "b") o.push("要黑方先走");
  b.forEach((p, i) => { const r = i / 9 | 0, c = i % 9;
    if (p === "K" || p === "A") { if (r < 7 || c < 3 || c > 5) o.push("帥仕出九宮") } if (p === "k" || p === "a") { if (r > 2 || c < 3 || c > 5) o.push("將士出九宮") }
    if (p === "A" && !["9,3", "9,5", "8,4", "7,3", "7,5"].includes(r + "," + c) || p === "a" && !["0,3", "0,5", "1,4", "2,3", "2,5"].includes(r + "," + c)) o.push("士位不對");
    if (p === "B" && !["9,2", "9,6", "7,0", "7,4", "7,8", "5,2", "5,6"].includes(r + "," + c) || p === "b" && !["0,2", "0,6", "2,0", "2,4", "2,8", "4,2", "4,6"].includes(r + "," + c)) o.push("象位不對");
    if (p === "P" && (r > 6 || r > 4 && c % 2) || p === "p" && (r < 3 || r < 5 && c % 2)) o.push("兵位不對") });
  return o;
}

test("〔原始碼〕12 朝各一場，欄位齊全，出處寫到篇名或卷次", () => {
  assert.deepEqual(Object.keys(R.REAR12_CARDS), ERAS);
  for (const k of ERAS) { const c = R.REAR12_CARDS[k];
    assert.equal(c.id, k + "_r1"); assert.equal(c.vol, 6); assert.equal(c.ext, 1); assert.deepEqual(J(c.play), { t: "rear", rp: c.id });
    for (const f of ["name", "year", "sides", "line", "trick", "lesson", "img", "at", "histSrc"]) assert.ok(typeof c[f] === "string" && c[f].trim(), k + " 缺 " + f);
    assert.match(c.histSrc, /《[^》]+．[^》]+》|《資治通鑑》卷/); assert.ok(c.xy.length === 2 && c.xy.every((v) => v > 0 && v < 100), k + " 地圖位置") }
  assert.match(R.REAR12_CARDS.weijin.line + R.REAR12_CARDS.weijin.hist, /三萬人/);   /* 敗仗照實寫 */
  assert.match(R.REAR12_CARDS.sui.hist, /為虜所敗/);
});

test("〔行為〕12 個局面都合法：子數、九宮、士象兵位、沒有對臉、開局沒有將軍、護送的子第一步不會被吃", () => {
  assert.equal(Object.keys(R.REAR12_POS).length, 12);
  for (const [id, P] of Object.entries(R.REAR12_POS)) { assert.deepEqual(bad(P), [], id); assert.ok(P.gname && P.say, id) }
});

test("改壞驗證：對臉、護送格寫錯、目標格有子，都會被抓到", () => {
  const P = J(R.REAR12_POS.han_r1);
  assert.ok(bad({ ...P, fen: "4k4/9/9/9/9/9/9/9/9/4K4" }).includes("將帥對臉"));
  assert.ok(bad({ ...P, guard: "e5" }).length); assert.ok(bad({ ...P, goal: P.guard }).includes("目標格有子"));
});

test("〔行為〕併進戰役資料：每朝最後加一張、重複呼叫不會多加、正本 battles2.json 照舊 300 張", () => {
  const art = path.join(ROOT, "xiangqi-db", "art", "canju", "battles2.json"), B = JSON.parse(fs.readFileSync(art, "utf8")), n0 = Object.values(B.eras).flat().length;
  assert.equal(n0, 300); R.rear12Merge(B); R.rear12Merge(B); assert.equal(Object.values(B.eras).flat().length, 312);
  for (const k of ERAS) { assert.equal(B.eras[k].length, 26); assert.equal(B.eras[k][25].id, k + "_r1") }
  assert.equal(new Set(Object.values(B.eras).flat().map((c) => c.id)).size, 312); assert.equal(Object.keys(B.rears).length, 12);
});

test("〔行為〕步數：局面有寫 ns 就照它，沒寫照規格 8～16；五級都在 8～16 之間，不比規格長", () => {
  const cfg = cut("const BTG2_CFG=", "/* 新的一盤的判定狀態 */") + cut("function battleRearCfg", "/* 卡片用：");
  const run = (P, d) => { const c = vm.createContext({ diffNow: () => d, window: { XQCore: C } }); vm.runInContext(cfg + ";this.f=battleRearCfg", c); return c.f({ rears: { a: P } }, { play: { rp: "a" } }) };
  const SPEC = [8, 10, 12, 14, 16];
  for (const [id, P] of Object.entries(R.REAR12_POS)) for (let d = 1; d <= 5; d++) { const n = run(J(P), d).n; assert.equal(n, P.ns ? P.ns[d - 1] : SPEC[d - 1], id + " " + d); assert.ok(n >= 8 && n <= SPEC[d - 1], id + " " + d) }
  assert.equal(R.REAR12_POS.qin_r1.ns.length, 5); assert.equal(run(J(R.REAR12_POS.han_r1), 5).n, 16);
});

/* 開放條件：只取 07g-battle.js 真的函式來跑 */
function openCtx(src) {
  const cards = [...Array(25)].map((_, i) => ({ id: "x" + i, vol: 1 + (i / 5 | 0) })).concat({ id: "x_r1", vol: 6, ext: 1 }), S = {};
  const c = vm.createContext({ BATTLE_CARDS: { x: cards }, battleSeals: () => ({ x: S }), btgEn: () => false, store: { get: (k, d) => d, set() {} } });
  vm.runInContext(src + ";this.open=battleOpen;this.txt=battleLockTxt;this.nm=battleVolNm", c); return { c, S };
}
const OPEN = cut("const battleOpen=(k,i,S)", "function battleVolSeals") + cut("function battleVolSeals", "const battleHref");

test("〔行為〕打下任何 3 場，殿後就開；沒到 3 場鎖著，說明寫清楚；不影響卷二到卷五", () => {
  const { c, S } = openCtx(OPEN);
  assert.equal(c.open("x", 25), false); assert.equal(c.txt("x", 25), "先打下任何 3 場，殿後才會開"); assert.equal(c.nm("x", 6), "殿後"); assert.equal(c.nm("x", 2), "卷二");
  S[0] = S[1] = {}; assert.equal(c.open("x", 25), false); S[2] = {}; assert.equal(c.open("x", 25), true);
  assert.equal(c.open("x", 5), true); assert.equal(c.open("x", 10), false);
});

test("〔行為〕千古名將只看原本 25 場，加場沒打也給", () => {
  const f = new Function("C", "E", "return C.every(z=>z.ext||E[z.id])"); assert.ok(G.includes("C.every(z=>z.ext||E[z.id])"));
  const L = [...Array(25)].map((_, i) => ({ id: "x" + i })).concat({ id: "r", ext: 1 }), E = Object.fromEntries(L.slice(0, 25).map((z) => [z.id, 1]));
  assert.equal(f(L, E), true); delete E.x3; assert.equal(f(L, E), false);
});

test("〔原始碼〕英文：名稱、雙方、說明、計謀、道理、護送的子、台詞、地點都有，沒有漏中文", () => {
  for (const k of ERAS) { const c = R.REAR12_CARDS[k], P = R.REAR12_POS[c.id];
    for (const s of [c.name, c.sides, c.line, c.trick, c.lesson, c.at, c.year + "・" + c.sides, c.trick + "：" + c.line, P.gname, P.say, ...(c.hist ? [c.hist] : [])]) { const e = R.REAR12_EN[s]; assert.ok(e, k + " 沒有英文：" + s); assert.ok(!/[\u4e00-\u9fff]/.test(e), e) } }
  assert.ok(M("07i18n.js").includes("Object.assign(I18N_EN,REAR12_EN"));
  const H = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m.html"), "utf8"); assert.ok(H.indexOf("m/07g8-rear12.js") > H.indexOf("m/07g-battle.js"));
});
