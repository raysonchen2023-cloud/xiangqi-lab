"use strict";
/* W477（12/17 盤查 PA001）：古譜校錯 fx-zx150-0-17 走俥四進一（f9f8）是 16 回合殺，題庫應法樹卻標成 w（贏不下來），
   玩家走了被判走錯、說明寫「還有優勢，但贏不下來了」。題庫檔不改；07c-canju.js 載入時用 cjWSlow 把 Pikafish 證實是殺的 w 步移到 tree.s，
   走 move() 既有的「也能贏，但還有更快的殺法（不算走錯）」那一支。真的贏不下來的 w 步照舊判錯。 */
const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const src = fs.readFileSync(path.resolve(__dirname, "../../xiangqi-db/m/07c-canju.js"), "utf8");
const cut = (a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, "切不到：" + a); return src.slice(i, j) };
const ctx = vm.createContext({});
vm.runInContext(cut("function cjFitN(", "function cjData(") + cut("const cjWhy=", "function cjHint1(") + ";this.fix=cjWSlow;this.W=cjW;this.why=cjWhy;", ctx);
const loadD = () => { const f = path.join(__dirname, "..", "site", "data", "canju", "canju-set.json");
  assert.ok(fs.existsSync(f), "網站 data 要有一盞茶題庫"); return JSON.parse(fs.readFileSync(f, "utf8")) };
/* 照 move() 的判定順序：o＝正解、s＝也能贏但較慢（不算走錯）、其餘＝走錯（wrong） */
const judge = (node, u) => node.o && node.o[u] ? "ok" : node.s && node.s[u] ? "slow" : "wrong";

test("fx-zx150-0-17：f9f8 不算走錯、不再說贏不下來，記 16 回合殺", () => {
  const P = loadD().items.find(x => x.id === "fx-zx150-0-17");
  assert.ok(P, "題庫要有 fx-zx150-0-17");
  assert.equal(P.t, "古譜校錯");
  assert.equal(judge(P.tree, "f9f8"), "wrong", "修之前（原始資料）f9f8 是走錯——資料變了這支測試要重看");
  assert.equal(ctx.W(P.tree).f9f8.c, "w");
  delete P.tree._w;
  ctx.fix(P);
  assert.equal(judge(P.tree, "f9f8"), "slow");
  assert.equal(P.tree.s.f9f8, 16);
  assert.equal(ctx.W(P.tree).f9f8, undefined, "f9f8 不能再留在 w（不會出現「贏不下來了」）");
  assert.deepEqual(Object.keys(P.tree.o), ["f9d9"], "正解照舊");
});

test("反向：真的贏不下來的 w 步照舊判錯、說明照舊", () => {
  const D = loadD();
  const P = D.items.find(x => x.id === "fx-zx034-0-14");
  ctx.fix(P);
  for (const u of ["c9a7", "e7c5", "e5i5"]) { assert.equal(judge(P.tree, u), "wrong", u); assert.equal(ctx.W(P.tree)[u].c, "w", u) }
  assert.equal(ctx.why(P, "w"), "還有優勢，但贏不下來了。");
  const Q = D.items.find(x => x.id === "fx-zx150-0-17");
  ctx.fix(Q);
  for (const u of ["g8f8", "f9e9", "f9f1"]) assert.equal(judge(Q.tree, u), "wrong", "同題其他錯步照舊：" + u);
  assert.equal(ctx.W(Q.tree).f9e9.c, "m4");
});

test("同類 fx-ys377-0-4：e1f1（mate 11）改不算走錯；e1e0 只是優勢照舊判錯", () => {
  const P = loadD().items.find(x => x.id === "fx-ys377-0-4");
  ctx.fix(P);
  assert.equal(judge(P.tree, "e1f1"), "slow"); assert.equal(P.tree.s.e1f1, 11);
  assert.equal(judge(P.tree, "e1e0"), "wrong"); assert.equal(ctx.W(P.tree).e1e0.c, "w");
});

test("整個題庫只動到這兩題的這兩步；跑兩次結果一樣", () => {
  const D = loadD(), moved = [];
  for (const x of D.items) { const b = JSON.stringify(x.tree); ctx.fix(x); ctx.fix(x); if (JSON.stringify(x.tree) !== b) moved.push(x.id + ":" + Object.keys(x.tree.s || {}).join(",")) }
  assert.deepEqual(moved.sort(), ["fx-ys377-0-4:e1f1", "fx-zx150-0-17:f9f8"]);
});

test("〔原始碼〕載入時有呼叫；move() 先看 s（也能贏、不算走錯）再判走錯", () => {
  assert.match(cut("function cjData(){", "const cjDN="), /d\.byId\[x\.id\]=x;cjWSlow\(x\);/);
  const m = cut("  function move(u){", "  function wrong(u){");
  const i = m.indexOf("if(node.s&&node.s[u])"), j = m.lastIndexOf("wrong(u)");
  assert.ok(i > 0 && j > i, "move() 要先判 node.s 再 wrong");
  assert.match(m.slice(i, j), /也能贏（\$\{node\.s\[u\]\} 回合殺）.*不算走錯/);
  assert.doesNotMatch(m.slice(i, j), /R\.mist\+\+/);
});
