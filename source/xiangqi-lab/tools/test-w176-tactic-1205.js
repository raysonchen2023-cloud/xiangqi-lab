// W176 實戰觸發門派絕學（規格 source/specs/W166-W176_門派陣法連線與實戰絕學_規格.md 第 6 節）第一塊：純函式 OSC_TAC／tacFind／oscDengtang。
// 從 07z9n-formation.js 切出 BEGIN／END osc-tac 那段，用 vm 跑；每個局面的那一步都用 core.js 檢查合規（不合規直接報錯）。
// 登堂判定另外用 07z9-school.js 的 osc-core（OSC.enroll／finish）實際把六課走完，產生的存檔再交給 oscDengtang。
// 最後做改壞驗證：把關鍵條件改掉，確認測試抓得到、沒改的對照組照常通過。
// 用法 node source/run-tests.js test-w176-tactic-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07z9n-formation.js"), "utf8").replace(/\r\n/g, "\n");
const B0 = "/* BEGIN osc-tac */", E0 = "/* END osc-tac */";
const PART = SRC.slice(SRC.indexOf(B0), SRC.indexOf(E0));
const SCH = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07z9-school.js"), "utf8").replace(/\r\n/g, "\n");
const OSC_SRC = SCH.slice(SCH.indexOf("const OSC=(()=>{"), SCH.indexOf("/* ===== END osc-core ===== */"));
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(__dirname, "..", "..", "..", "core.js")].find((f) => fs.existsSync(f));
const C = require(CORE);
const load = (src) => { const c = vm.createContext({ Array, Object, Math, Number }); vm.runInContext(src + "\nthis.API={OSC_TAC,tacFind,oscDengtang};", c); return c.API };
const API = load(PART);
const OSC = (() => { const c = vm.createContext({ Array, Object, Math, Number, String, Set }); vm.runInContext(OSC_SRC + "\nthis.OSC=OSC;", c); return c.OSC })();

const F = "abcdefghi", at = (u) => (9 - (+u[1])) * 9 + F.indexOf(u[0]);
/* 從 FEN 走一步（uci），走法要合規；回傳走完的棋盤、這一步（core.js stateApply 的 {f,t,cap} 形狀）、走的一方 */
function pos(fen, u) {
  const b = C.parseFen(fen), f = at(u.slice(0, 2)), t = at(u.slice(2, 4)), s = C.sideOf(b[f]);
  assert.ok(s, "起點沒有子：" + fen + " " + u);
  assert.ok(C.legal(b, s).some(([x, y]) => x === f && y === t), "測試的走法不合規：" + fen + " " + u);
  return { b: C.make(b, f, t), m: { f, t, cap: b[t] }, s };
}
/* 十派：每派一個會觸發、兩個不該觸發（差一個條件）。紅方視角，FEN 第一列是黑方底線 */
const CASES = {
  central: { ok: ["4k4/4a4/9/4p4/9/9/4P4/4C4/9/3K5", "e2e6"],
    no: [["4k4/9/9/4p4/9/9/4P4/4C4/9/3K5", "e2e6", "吃了中卒但沒有將軍（沒有炮架）"], ["4k4/4a4/9/C1P1p4/9/9/9/9/9/3K5", "a6e6", "炮從旁邊橫著平到中路吃卒將軍（不是中炮直進）"], ["4k4/4a4/9/p8/P8/9/C8/9/9/3K5", "a3a6", "a 線的炮吃卒"]] },
  screen: { ok: ["4k4/9/2n3n2/4p4/c1P3P2/9/9/9/9/3K5", "a5g5"],
    no: [["4k4/9/2nr2n2/4p4/c1P3P2/9/9/9/9/3K5", "a5g5", "一匹馬的馬腳被塞住，只有一匹護中卒"], ["4k4/9/2n3n2/4p4/9/c1P3P2/9/9/9/3K5", "a4g4", "打的兵沒過河"]] },
  palace_horse: { ok: ["4k4/9/4N4/9/9/9/C8/9/9/3K5", "a3e3"],
    no: [["4k4/9/4P4/9/9/9/C8/9/9/3K5", "a3e3", "炮架是兵、不是馬"], ["4k4/9/4N4/9/9/9/C8/9/9/3K5", "a3b3", "炮沒有將軍"]] },
  same_cannon: { ok: ["4k4/9/9/9/4C4/9/9/C8/9/3K5", "a2e2"],
    no: [["4k4/9/4p4/9/4C4/9/9/C8/9/3K5", "a2e2", "中間隔了兩顆子，沒將軍"], ["4k4/9/9/9/4N4/9/9/C8/9/3K5", "a2e2", "炮架是馬（那是馬後炮）"]] },
  opposite_cannon: { ok: ["4k4/1R7/9/9/8R/9/9/9/9/3K5", "i5i9"],
    no: [["4k4/9/1R7/9/8R/9/9/9/9/3K5", "i5i9", "另一部車在九宮那三條橫線裡，但不在隔壁橫線"], ["4k4/9/9/9/8R/9/9/9/9/3K5", "i5i9", "只有一部車"]] },
  pawn: { ok: ["3k5/9/9/9/9/9/9/4p4/9/4K4", "e2e1"],
    no: [["3k5/9/9/9/9/9/9/4p4/9/4K4", "e2d2", "兵橫走沒將軍"], ["3k5/9/9/9/9/9/9/2p6/9/4K4", "c2c1", "過河兵直進但沒將軍"]] },
  elephant: { ok: ["4k4/9/9/9/9/2n6/9/4B4/9/3K5", "e2c4"],
    no: [["4k4/9/9/9/9/2p6/9/4B4/9/3K5", "e2c4", "相吃的是卒"], ["4k4/9/9/9/9/2n6/9/4B4/9/3K5", "e2g4", "相沒吃子"]] },
  horse: { ok: ["4k4/9/9/1N7/9/9/9/9/9/3K5", "b6c8"],
    no: [["4k4/9/9/1N7/9/9/9/9/9/3K5", "b6d7", "掛角馬將軍，不是臥槽"], ["3k5/9/9/N8/9/9/9/9/9/4K4", "a6c7", "c 線的馬將軍，但不在臥槽那條橫線"],["4k4/3r5/9/1N7/9/9/9/9/9/5K3", "b6c8", "跳到臥槽但馬腳被塞，沒將軍"]] },
  cross_palace: { ok: ["3ak4/9/9/9/C8/9/9/9/9/3K5", "a5a9"],
    no: [["4k4/9/9/9/C8/9/9/9/9/3K5", "a5a9", "沉到底線但沒有炮架、沒將軍"], ["4k4/4a4/9/9/C8/9/9/9/9/3K5", "a5e5", "炮將軍但不在底線"]] },
  advisor_corner: { ok: ["4k4/9/9/9/4N4/9/9/4R4/9/3K5", "e5c6"],
    no: [["4k4/9/9/9/4N4/9/9/R8/9/3K5", "e5c6", "後面沒有車，沒將軍"], ["4k4/9/9/9/9/9/9/R8/9/3K5", "a2e2", "車自己走過去將軍（不是閃將）"], ["4k4/9/9/9/9/2N6/9/4C4/9/3K5", "c4e5", "馬走進來當炮架（架炮將，不是閃將）"]] },
};
const SIDS = Object.keys(CASES);
/* 跑全部局面，回傳不符合的清單（改壞驗證也用這一支） */
function runCases(api) {
  const bad = [];
  for (const [sid, K] of Object.entries(CASES)) {
    const id = api.OSC_TAC[sid][0].id, p = pos(K.ok[0], K.ok[1]);
    const got = api.tacFind(p.b, [p.m], p.s, sid); if (got !== id) bad.push(sid + " 應該觸發 " + id + "，得到 " + got);
    for (const [fen, u, why] of K.no) { if (!u) continue; const q = pos(fen, u), g = api.tacFind(q.b, [q.m], q.s, sid); if (g !== null) bad.push(sid + " 不該觸發（" + why + "），得到 " + g) }
  }
  return bad;
}

test("戰術表：十派都有、每派 1～2 個，id 不重複，題字與說明有中英文", () => {
  assert.deepEqual(Object.keys(API.OSC_TAC).sort(), SIDS.slice().sort());
  const ids = new Set();
  for (const sid of SIDS) { const T = API.OSC_TAC[sid]; assert.ok(T.length >= 1 && T.length <= 2, sid);
    for (const a of T) { assert.ok(!ids.has(a.id), "id 重複：" + a.id); ids.add(a.id);
      assert.equal(a.nm.length, 2); assert.equal([...a.nm[0]].length, 4, "題字四個字：" + a.nm[0]); assert.ok(/^[A-Z]/.test(a.nm[1]), a.id);
      assert.ok(a.say[0].length >= 6 && a.say[1].length >= 10, a.id) } }
});

for (const sid of SIDS) test(sid + "：會觸發的局面觸發、差一個條件的不觸發", () => {
  const K = CASES[sid], id = API.OSC_TAC[sid][0].id, p = pos(K.ok[0], K.ok[1]);
  assert.equal(API.tacFind(p.b, [p.m], p.s, sid), id, sid + " 應該觸發");
  for (const [fen, u, why] of K.no) { if (!u) continue; const q = pos(fen, u); assert.equal(API.tacFind(q.b, [q.m], q.s, sid), null, sid + " 不該觸發：" + why) }
  /* 別的派不會認成自己的（同一步只有本派的戰術算） */
  for (const o of SIDS) if (o !== sid) { const g = API.tacFind(p.b, [p.m], p.s, o); assert.ok(g === null || g === API.OSC_TAC[o][0].id) }
});

test("執黑上下翻轉：同一個戰術黑方也認得（屏風馬、兵臨城下用的就是黑方；這裡再把中炮翻成黑方）", () => {
  const p = pos("3k5/9/4c4/4p4/9/4P4/9/9/4A4/4K4", "e7e4");
  assert.equal(p.s, "b"); assert.equal(API.tacFind(p.b, [p.m], "b", "central"), "c_zhong");
  assert.equal(API.tacFind(p.b, [p.m], "r", "central"), null, "side 給錯（這一步不是紅方走的）不算");
});

test("著法格式：uci 字串、[f,t,cap]、{f,t,cap} 都收；字串沒帶被吃的子就當沒吃（吃子戰術不觸發）", () => {
  const K = CASES.central, p = pos(K.ok[0], K.ok[1]);
  assert.equal(API.tacFind(p.b, [[p.m.f, p.m.t, p.m.cap]], "r", "central"), "c_zhong");
  assert.equal(API.tacFind(p.b, ["a0a1", K.ok[1]], "r", "central"), null, "字串沒有被吃的子");
  const q = pos(CASES.palace_horse.ok[0], CASES.palace_horse.ok[1]);
  assert.equal(API.tacFind(q.b, [CASES.palace_horse.ok[1]], "r", "palace_horse"), "ph_mahou", "不吃子的戰術用字串也認得");
  assert.equal(API.tacFind(q.b, [], "r", "palace_horse"), null, "沒有著法");
  assert.equal(API.tacFind(q.b, ["zz"], "r", "palace_horse"), null, "壞著法");
  assert.equal(API.tacFind(q.b, [CASES.palace_horse.ok[1]], "r", "nope"), null, "不認得的派");
  assert.equal(API.tacFind(q.b.slice(0, 89), [CASES.palace_horse.ok[1]], "r", "palace_horse"), null, "棋盤格數不對");
  assert.equal(API.tacFind(q.b, ["e3a3"], "r", "palace_horse"), null, "這一步的起點還有子、終點沒有子：著法跟棋盤對不上");
  /* 不改棋盤、不改著法 */
  const snap = JSON.stringify([p.b, p.m]); API.tacFind(p.b, [p.m], "r", "central"); assert.equal(JSON.stringify([p.b, p.m]), snap);
});

test("效能：十派各判一次 < 1ms（跑 1000 次量平均）", () => {
  const p = pos(CASES.advisor_corner.ok[0], CASES.advisor_corner.ok[1]); const t0 = process.hrtime.bigint();
  for (let i = 0; i < 1000; i++) for (const sid of SIDS) API.tacFind(p.b, [p.m], p.s, sid);
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 1000; assert.ok(ms < 1, "平均 " + ms + " ms");
});

test("登堂：用 osc-core 實際把入門六課走完才算；五課不算；看指定角色；舊存檔只有六課 p 沒有 g 也算", () => {
  const o = OSC.blank(); OSC.enroll(o, "x_shuai", "central", 1);
  assert.equal(API.oscDengtang(o, "central", "x_shuai"), false, "剛入派");
  for (let n = 1; n <= 5; n++) { OSC.begin(o, "x_shuai", "central", n, "e" + n); OSC.finish(o, "x_shuai", "central", n, "e" + n, 1, 100 + n) }
  assert.equal(API.oscDengtang(o, "central", "x_shuai"), false, "只過五課");
  OSC.begin(o, "x_shuai", "central", 6, "e6"); const r = OSC.finish(o, "x_shuai", "central", 6, "e6", 1, 106); assert.equal(r.grad, 1, "osc-core 判定剛完成入門");
  assert.equal(API.oscDengtang(o, "central", "x_shuai"), true, "六課都過");
  assert.equal(API.oscDengtang(o, "central"), true, "不指定角色：任何一位登堂就算");
  assert.equal(API.oscDengtang(o, "central", "x_shi"), false, "別的角色沒登堂");
  assert.equal(API.oscDengtang(o, "screen", "x_shuai"), false, "別的派沒登堂");
  /* 存檔經過 OSC.norm（讀檔）之後一樣認得 */
  assert.equal(API.oscDengtang(OSC.norm(JSON.parse(JSON.stringify(o)), ["x_shuai", "x_shi"]), "central", "x_shuai"), true, "讀檔後");
  const old = JSON.parse(JSON.stringify(o)); delete old.m.x_shuai.s.central.g;
  assert.equal(API.oscDengtang(old, "central", "x_shuai"), true, "舊存檔沒有 g、六課都有 p");
  delete old.m.x_shuai.s.central.l.central_06.p; assert.equal(API.oscDengtang(old, "central", "x_shuai"), false, "第 6 課沒過");
  for (const bad of [null, undefined, 1, "x", {}, { m: null }, { m: { x_shuai: { s: { central: null } } } }]) assert.equal(API.oscDengtang(bad, "central", "x_shuai"), false, JSON.stringify(bad));
});

test("〔原始碼〕純函式：辨識段不碰 DOM、localStorage、store、時間", () => {
  for (const w of ["document", "window", "localStorage", "store.", "Date", "setTimeout", "fetch"]) assert.ok(!PART.includes(w), "osc-tac 裡出現 " + w);
});

/* 改壞驗證：每一項把原文剛好一處換掉，確認字串真的變了；改壞的版本要被 runCases 或登堂檢查抓到，對照組（原文）要全過 */
test("改壞驗證：關鍵條件改掉，測試要抓得到；原文對照組全過", () => {
  assert.deepEqual(runCases(API), [], "對照組（原文）要全過");
  const dengOk = (api) => { const o = OSC.blank(); OSC.enroll(o, "x_bing", "pawn", 1); for (let n = 1; n <= 5; n++) { OSC.begin(o, "x_bing", "pawn", n, "e"); OSC.finish(o, "x_bing", "pawn", n, "e", 1, 1) }
    const s = o.m.x_bing.s.pawn; delete s.g; return api.oscDengtang(o, "pawn", "x_bing") === false };
  assert.ok(dengOk(API), "對照組：五課不算登堂");
  const MUT = [
    ["中炮門：e 線條件改成 d 線", "x.f%9===4&&x.t%9===4", "x.f%9===3&&x.t%9===3", "cases"],
    ["屏風馬門：兩匹馬都要護改成一匹就好", "ns.every(n=>tacHit(x.b,n,i))", "ns.some(n=>tacHit(x.b,n,i))", "cases"],
    ["屏風馬門：過河兵條件拿掉", "tacRk(x.t,x.side)>4)return false", "false)return false", "cases"],
    ["馬腳：不檢查馬腳", "return!b[leg]}", "return true}", "cases"],
    ["炮：一個炮架改成不用炮架", "if(t===\"C\")return tacBetween(b,i,j)===1;", "if(t===\"C\")return tacBetween(b,i,j)<=1;", "cases"],
    ["雙車錯：另一部車不檢查隔壁線", "Math.abs(row(j)-row(x.t))===1&&", "", "cases"],
    ["閃將：不檢查走開的子原本擋在中間", "if(y===x.f)return true;return false})", "return true})", "cases"],
    ["臥槽：不檢查橫線 8", "tacRk(x.t,x.side)===8&&", "", "cases"],
    ["沉底炮：不檢查底線", "x.p===\"C\"&&tacRk(x.t,x.side)===9&&", "x.p===\"C\"&&", "cases"],
    ["飛相：卒也算", "(x.cap===\"R\"||x.cap===\"N\"||x.cap===\"C\")", "!!x.cap", "cases"],
    ["登堂：只看前五課", "for(let n=1;n<=6;n++)", "for(let n=1;n<=5;n++)", "deng"],
  ];
  for (const [what, from, to, kind] of MUT) {
    assert.equal(PART.split(from).length, 2, "改壞「" + what + "」：原文要剛好出現一處：" + from);
    const mut = PART.replace(from, to); assert.notEqual(mut, PART, "改壞「" + what + "」：字串要真的變了");
    const api = load(mut), caught = kind === "cases" ? runCases(api).length > 0 : !dengOk(api);
    console.log("  改壞「" + what + "」：" + from + " → " + (to || "（刪掉）") + "：" + (caught ? "抓到" : "沒抓到"));
    assert.ok(caught, "改壞「" + what + "」測試沒抓到");
  }
});
