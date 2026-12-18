// 12/18 W346（玩法盤查 PA026）循環預警跟判決用同一套：長將方每圈從不同路線回到同一局面時，也要先預警「再走會判負」。
//   原本 repetitionWarning 只看「輪到我時眼前局面」是不是第 2（臺灣棋規第 3）次出現；長將方每圈換路線時眼前局面都只出現一次，
//   判決（repetitionVerdict、twRepetitionVerdict 的 !same 分支）卻在第 3（第 4）次出現時直接判長將方負，畫面沒有先警告。
//   修法：xiangqi-referee.js repetitionWarning 原本那套沒預警時，再看眼前每個合法著法，只挑走了會讓局面出現到要判次數的，交給同一個 judgeState 判；判我輸才預警。
// 驗法：core 用 xiangqi-referee.js 現場組（照 build-site.js 的組法），不讀根目錄的 core.js。
// 用法：node source/run-tests.js test-rep-warn-route-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const TOOLS = __dirname, LAB = path.join(TOOLS, ".."), ROOT = path.join(LAB, "..");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const REF_PATH = path.join(ROOT, "xiangqi-referee.js"), REF = rd(REF_PATH);
const BS = rd(path.join(TOOLS, "build-site.js"));
const BS_CORE = BS.slice(0, BS.indexOf('if(process.argv.includes("--core-only"))')).replace(/^#!.*\n/, "");
assert.ok(BS_CORE.length > 1000 && BS_CORE.includes("const core="), "build-site.js 找不到組 core 的那一段");
function buildCore(refText) {
  const fsx = Object.assign({}, fs, { readFileSync: (p, ...a) => path.resolve(String(p)) === path.resolve(REF_PATH) ? refText : fs.readFileSync(p, ...a) });
  const req = n => n === "fs" ? fsx : require(n);
  const core = new Function("require", "__dirname", "process", BS_CORE + ";return core;")(req, TOOLS, { argv: [] });
  const ctx = { module: { exports: null } }; vm.createContext(ctx);
  vm.runInContext(core + ";module.exports=XQCore;", ctx, { filename: "core.js" });
  return ctx.module.exports;
}
const C = buildCore(REF);
const FEN = "3ak4/4a4/9/9/2r6/9/9/4C4/4R4/3K5";
/* 千秋休閒：紅炮五步都將軍，黑士一次 d7、一次 f7，輪到紅方的局面每個只出現一次；第 9 手同一局面第 3 次出現判紅負 */
const CASUAL = { rc: null, turn: "r", mv: "e2e6 e8d7 e6f6 d7e8 f6e6 e8f7 e6d6 f7e8 d6e6" };
/* 臺灣棋規：16 手，第 4 次出現判紅負 */
const TW = { rc: "tw113", turn: "b", mv: "e9f9 e1f1 c5f5 e2f2 f5c5 f2d2 c5f5 d2f2 f5h5 f2d2 h5f5 d2f2 f5h5 f2c2 h5f5 c2f2" };
function walk(K, c, extra) {
  const S = Object.assign({ id: "t", start: FEN, startTurn: c.turn, moves: [] }, extra || {}); if (c.rc) S.rc = K.ruleConfig(c.rc, "casual"); K.stateRebuild(S);
  const warns = [], list = c.mv.split(" ");let j = null;
  for (const u of list) {
    if (S.turn === "r") { const w = K.repetitionWarning(Object.assign({}, S, { result: null }), "r"); warns.push({ ply: S.moves.length + 1, w }) }
    const f = K.parseSq(u.slice(0, 2)), t = K.parseSq(u.slice(2, 4));
    assert.ok(K.legal(S.board, S.turn).some(([a, b]) => a === f && b === t), "棋步要合法：" + u);
    K.stateApply(S, f, t); j = K.judgeState(S);
  }
  return { S, warns, j, last: list[list.length - 1] };
}
const J = x => JSON.parse(JSON.stringify(x));

test("千秋休閒：路線不同的長將，判負那一步之前紅方收到 loss 預警，判詞跟實際判決一字不差", () => {
  const r = walk(C, CASUAL);
  assert.equal(r.j.w, "b"); assert.match(r.j.why, /紅方長將判負（循環路線不同，但每步都將軍）/);
  const last = r.warns[r.warns.length - 1];assert.equal(last.ply, 9);
  assert.ok(last.w, "第 9 手前要預警"); assert.equal(last.w.type, "repetition-warning"); assert.equal(last.w.kind, "loss"); assert.equal(last.w.side, "r");
  assert.equal(last.w.why, r.j.why, "預警判詞照抄裁判");
  assert.equal(C.iccs(last.w.move.f, last.w.move.t), r.last, "預警指出的就是會被判負的那一步");
  for (const x of r.warns.slice(0, -1)) assert.equal(x.w, null, "第 " + x.ply + " 手前局面還不會被判，不預警");
});
test("臺灣棋規：路線不同的長將，第 16 手前紅方收到 loss 預警，判詞跟實際判決一致", () => {
  const r = walk(C, TW);
  assert.equal(r.j.w, "b"); assert.match(r.j.why, /^臺灣棋規：紅方長將/);
  const last = r.warns[r.warns.length - 1];assert.equal(last.ply, 16);
  assert.ok(last.w, "第 16 手前要預警"); assert.equal(last.w.kind, "loss"); assert.equal(last.w.why, r.j.why);
  for (const x of r.warns.slice(0, -1)) assert.equal(x.w, null, "第 " + x.ply + " 手前不預警");
});
test("預警指出的著法真的走下去，judgeState 判的跟預警裡的 verdict 一樣（同一套判斷）", () => {
  for (const c of [CASUAL, TW]) {
    const S = { id: "t", start: FEN, startTurn: c.turn, moves: [] }; if (c.rc) S.rc = C.ruleConfig(c.rc, "casual"); C.stateRebuild(S);
    const list = c.mv.split(" ");for (const u of list.slice(0, -1)) C.stateApply(S, C.parseSq(u.slice(0, 2)), C.parseSq(u.slice(2, 4)));
    const w = C.repetitionWarning(S, "r");assert.ok(w);
    C.stateApply(S, w.move.f, w.move.t);const j = C.judgeState(S);
    assert.deepEqual(J({ w: j.w, why: j.why }), J({ w: w.verdict.w, why: w.verdict.why }));
  }
});
test("被將的一方、輪不到的一方、已經結束的對局、不判長將的關（noPerp）都不預警", () => {
  const r = walk(C, CASUAL), S = r.S;
  /* 退回第 8 手後（輪到紅方） */
  const T = { id: "t", start: FEN, startTurn: "r", moves: S.moves.slice(0, 8).map(m => ({ f: m.f, t: m.t })) };C.stateRebuild(T);
  assert.ok(C.repetitionWarning(T, "r"));
  assert.equal(C.repetitionWarning(T, "b"), null, "輪不到黑方");
  assert.equal(C.repetitionWarning(Object.assign({}, T, { result: { w: "r" } }), "r"), null, "已結束");
  assert.equal(C.repetitionWarning(Object.assign({}, T, { noPerp: true }), "r"), null, "noPerp 關卡");
});
test("原本同路線循環的預警不變：還是那套「照上一輪走一圈」的事件（沒有 move 欄）", () => {
  const sq = C.parseSq, S = { id: "t", start: "5k3/9/4R4/9/9/9/9/9/9/3K5", startTurn: "r", moves: [] };C.stateRebuild(S);
  for (const u of ["e7f7", "f9e9", "f7e7", "e9f9"]) C.stateApply(S, sq(u.slice(0, 2)), sq(u.slice(2)));
  const w = C.repetitionWarning(S, "r");assert.ok(w);assert.equal(w.kind, "loss");assert.equal(w.move, undefined);
});
test("改壞驗證：拿掉補的那道（repetitionWarningStep），兩個例子都沒預警", () => {
  const NEW = "  return repetitionWarningStep(st,me)}";
  assert.equal(REF.split(NEW).length, 2, "改後的寫法要剛好一處");
  const BAD = REF.replace(NEW, "  return null}");
  console.log("# 改壞：把「" + NEW.trim() + "」換成「return null}」");
  const K = buildCore(BAD);
  for (const c of [CASUAL, TW]) { const r = walk(K, c);assert.equal(r.j.w, "b", "判決不變");assert.ok(r.warns.every(x => x.w === null), (c.rc || "千秋休閒") + "：改壞版應該一次都沒預警") }
});
