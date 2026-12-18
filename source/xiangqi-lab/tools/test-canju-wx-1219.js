// W509（12/19，玩法盤查 PA003 後半、PA004）：題目在每日名冊（daily-roster.json 記整棵樹的雜湊），題庫不能改，改在載入時處理。
//   PA003：23 個「還有強制殺、只是超過剩下步數」的著法，說明代碼 w（讓對方的將逃掉了）載入時改成 x（N 步之內收不下來），照舊判錯。
//   PA004：jc106、sq423c8 標困斃，部分正解收在將死：題目說明補「有些變化最後是將死，一樣算過關」，英文跟著換。
// 驗法：真的 data/canju/canju-set.json；vm 跑 07c-canju.js 的 cjSplit、CJ_WX、cjWx、cjTask、cjWhy 原文和 07i18n 的翻譯。
// 用法：node source/run-tests.js test-canju-wx-1219.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const rd = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8").replace(/\r\n/g, "\n");
const dataFile = (...p) => [path.join(__dirname, "..", "site", "data", ...p), path.join(SRC, "..", "data", ...p)].find((f) => fs.existsSync(f));
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const S0 = rd("xiangqi-db", "m", "07c-canju.js");
const CJF = dataFile("canju", "canju-set.json");
const items = () => JSON.parse(fs.readFileSync(CJF, "utf8")).items;
function ctx(S) {
  const c = vm.createContext({});
  vm.runInContext(cut(S, "const CJ_WX=", "function cjData(){") + "\n" + cut(S, "/* W509（盤查 PA004）", "function cjW(") + "\nthis.CJ_WX=CJ_WX;this.cjWx=cjWx;this.cjTask=cjTask;this.cjWhy=cjWhy;", c);
  return c;
}
function codeAt(x, p, u) {
  let N = x.tree; const mv = p.match(/.{4}/g) || [];
  for (let i = 0; N && i < mv.length; i += 2) { const c = N.o && N.o[mv[i]]; N = c && c[0] === mv[i + 1] ? c[1] : null }
  assert.ok(N && typeof N.w === "string", x.id + " 路徑 " + p + " 找不到節點");
  const e = N.w.split(";").map((z) => z.split(" ")).find((q) => q[0] === u); assert.ok(e, x.id + " " + p + " 找不到 " + u); return e[1];
}
function run(S) {
  const c = ctx(S), L = items(), by = Object.fromEntries(L.map((x) => [x.id, x])); const out = [];
  for (const [id, m] of Object.entries(c.CJ_WX)) { const x = by[id]; assert.ok(x, "題庫沒有 " + id); const before = {};
    for (const [p, us] of Object.entries(m)) for (const u of us) before[p + "|" + u] = codeAt(x, p, u);
    c.cjWx(x); for (const [p, us] of Object.entries(m)) for (const u of us) out.push([id, p, u, before[p + "|" + u], codeAt(x, p, u)]) }
  return { c, out };
}
test("PA003：名冊裡 23 個著法載入後代碼從 w 改成 x，說明是「N 步之內收不下來」", () => {
  const { c, out } = run(S0);
  assert.equal(out.length, 23);
  for (const [id, p, u, b, a] of out) { assert.ok(b === "w" || b === "d", id + " " + u + " 原本是 " + b); assert.equal(a, "x", id + " " + p + " " + u) }
  assert.equal(c.cjWhy({ n: 3 }, "x"), "對方緩過氣來，3 步之內收不下來了。");
});
test("PA003：同一節點其他著法不受影響；沒列的題不動", () => {
  const c = ctx(S0), L = items(), x = L.find((i) => i.id === "lk047"), w0 = x.tree.w; c.cjWx(x);
  const a = w0.split(";").map((z) => z.split(" ")), b = x.tree.w.split(";").map((z) => z.split(" "));
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) { if (c.CJ_WX.lk047[""].includes(a[i][0])) continue; assert.deepEqual(b[i], a[i]) }
  const y = L.find((i) => i.id === "sq447"), t0 = JSON.stringify(y.tree); c.cjWx(y); assert.equal(JSON.stringify(y.tree), t0);
});
test("PA004：jc106、sq423c8 題目說明補將死也算；其他困斃題照舊；英文有對應", () => {
  const c = ctx(S0), L = items();
  for (const id of ["jc106", "sq423c8"]) { const x = L.find((i) => i.id === id); if (!x) continue; const t = c.cjTask(x); assert.match(t, /困斃對方/); assert.match(t, /有些變化最後是將死，一樣算過關/) }
  const other = L.filter((x) => x.kill === "困斃" && x.n > 1 && !["jc106", "sq423c8"].includes(x.id));
  assert.ok(other.length >= 8); for (const x of other) assert.doesNotMatch(c.cjTask(x), /有些變化/);
  const I = rd("xiangqi-db", "m", "07i18n.js"), e = vm.createContext({});
  vm.runInContext(I.slice(I.indexOf("const I18N_CJK"), I.indexOf("/* #I18N-PURE-END")) + ";this.translate=i18nStoryText;", e);
  assert.match(e.translate("6 步之內困斃對方：走到對方沒有棋可走，有些變化最後是將死，一樣算過關（對方每步都會用最頑強的應法）", "en"), /^Stalemate the opponent within 6 moves: .*some lines end in checkmate/);
});
test("改壞驗證：cjWx 不改代碼（main 版的行為），23 個都還是 w／d", () => {
  const A = 'if(us.includes(q[0])&&(q[1]==="w"||q[1]==="d"))q[1]="x";';
  assert.equal(S0.split(A).length, 2, "改後的寫法要找得到");
  const { out } = run(S0.replace(A, ""));
  const n = out.filter(([, , , , a]) => a !== "x").length; console.log("  改壞：拿掉改代碼那句 → 還是 w／d 的著法 " + n + " 個"); assert.equal(n, 23);
});
