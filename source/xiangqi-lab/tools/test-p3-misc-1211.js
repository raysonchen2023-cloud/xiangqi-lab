// 12/11 PR #685（盤查判對錯 P3（二））審查時發現的小問題，一次修三項：
//   ① 07z9c 雙馬守中宮：「走滿 10 步了，大子還虧」那支判輸跑不到，拿掉；寬限內第 11 步才取回過關時，吐司照實際步數寫（vm 實跑）
//   ② 07z9j 築堤擺陣形💡提示：路被擋死、退回空盤估計時不再報「最快 n 步」，改指出擋路的子（vm 實跑）
//   ③ 07bht-td 舊塔防：帥令安軍、步步為營沒有效果，開局帶招、學會的招、絕招都不列（vm 實跑）
// 用法：node source/run-tests.js test-p3-misc-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const J = (x) => JSON.parse(JSON.stringify(x));

/* ---------- ① 雙馬守中宮 ---------- */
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
const GP = () => ({ jPending: { id: "jh:guard:screen", game: "g1", jhg: { limit: 10 } } });
test("① 雙馬守中宮：第 10 步棄子、第 11 步取回過關，吐司寫「走了 11 步」，不寫「走滿 10 步」", () => {
  const L = loadScr(GP()), b0 = C.parseFen(L.R.JH_SCR_GUARD.fen), noHorse = b0.slice(); noHorse[b0.indexOf("n")] = null;
  L.R.lvWatch(st(noHorse, 10), {});
  assert.ok(L.mem.jPending, "第 10 步剛棄子：寬限還沒過，不判");
  const back = noHorse.slice(); back[back.indexOf("N")] = null;
  L.R.lvWatch(st(back, 11), {});
  assert.equal(L.mem.jPending, null, "第 11 步取回：過關");
  const last = L.calls.toast.at(-1);
  assert.match(last, /守住了！走了 11 步/);
  assert.doesNotMatch(last, /走滿 10 步/);
});
test("① 雙馬守中宮：正好走滿 10 步沒虧，吐司照舊寫 10 步", () => {
  const L = loadScr(GP()), b0 = C.parseFen(L.R.JH_SCR_GUARD.fen);
  L.R.lvWatch(st(b0, 10), {});
  assert.equal(L.mem.jPending, null);
  assert.match(L.calls.toast.at(-1), /守住了！走了 10 步/);
});
test("① 雙馬守中宮：寬限過了還虧，判輸用的是寬限那句（走滿還虧那支已拿掉）", () => {
  const L = loadScr(GP()), b0 = C.parseFen(L.R.JH_SCR_GUARD.fen), noHorse = b0.slice(); noHorse[b0.indexOf("n")] = null;
  L.R.lvWatch(st(noHorse, 10), {}); L.R.lvWatch(st(noHorse, 11), {});
  assert.ok(L.mem.jPending, "第 11 步還在寬限內");
  L.R.lvWatch(st(noHorse, 12), {});
  assert.equal(L.mem.jPending, null, "第 12 步寬限滿了還虧：判輸");
  assert.match(L.calls.toast.at(-1), /2 步還沒取回/);
  assert.ok(!rd("xiangqi-db/m/07z9c-screen.js").includes("大子還虧，中宮沒守住"), "跑不到的判輸分支要拿掉");
});

/* ---------- ② 築堤擺陣形提示 ---------- */
function loadFx() {
  const c = { window: { XQCore: C }, document: undefined, jhL: (zh) => zh, esc: (s) => String(s), jhWindDay: () => "2026-12-11",
    store: { get: (k, d) => d, set() {} } };
  vm.createContext(c);
  vm.runInContext(rd("xiangqi-db/m/07z9j-feixiang.js") + ";this.R={jhFxTargets,jhFxNearest,jhFxMove,jhFxUnblock:typeof jhFxUnblock==='function'?jhFxUnblock:null}", c);
  return c.R;
}
test("② 築堤擺陣形提示：相的兩個象眼都被塞住（路擋死），標 blocked、改指擋路的子，讓開後就有真的步數", () => {
  const R = loadFx(), T = R.jhFxTargets({ B: [67] });
  const b = new Array(90).fill(null); b[85] = "K"; b[3] = "k"; b[87] = "B"; b[77] = "A"; b[79] = "N";   /* 87 的相：往 67 的象眼 77、往 71 的象眼 79 都塞住 */
  const n = R.jhFxNearest(b, T);
  assert.ok(n && n.at === 87 && n.to === 67, "還是指這顆相");
  assert.equal(n.blocked, 1, "路擋死、退回空盤估計時要標 blocked（提示不報步數）");
  assert.ok(R.jhFxUnblock, "要有 jhFxUnblock");
  const u = R.jhFxUnblock(b, n);
  assert.ok([77, 79].includes(u), "擋路的是仕或傌（實際 " + u + "）");
  const moves = C.legal(b, "r").filter(([f, t]) => f === u && !b[t]);
  const ok = moves.some(([f, t]) => { const n2 = R.jhFxNearest(R.jhFxMove(b, f, t), T); return n2 && !n2.blocked && n2.at === 87; });
  assert.ok(ok, "把擋路的子讓開一步，相就有真的路");
});
test("② 築堤擺陣形提示：路沒擋死時不標 blocked", () => {
  const R = loadFx(), T = R.jhFxTargets({ B: [67] });
  const b = new Array(90).fill(null); b[85] = "K"; b[3] = "k"; b[87] = "B";
  const n = R.jhFxNearest(b, T);
  assert.ok(n && !n.blocked && n.d === 1);
});

/* ---------- ③ 舊塔防兩招不列 ---------- */
function loadTd(look) {
  const ctx = { console, Math, JSON, ptyLook: () => look, xpInfo: () => ({ L: 30 }) }; vm.createContext(ctx);
  vm.runInContext(rd("xiangqi-db/m/07bht-td.js") + "\n;this.R={BHTD,bhtdLearned,bhtdUlt};", ctx);
  return ctx.R;
}
test("③ 舊塔防：帥令安軍、步步為營不帶上場（boot 的 td.sk），其他同等級的招照帶", () => {
  const { BHTD: B } = loadTd("x_shuai");
  for (const [ch, off, keep] of [["x_shuai", "shen3", "shen4"], ["x_bing", "bu4", "bu5"]]) {
    const start = B.startFen(1, C), P = { start, startTurn: "r", board: C.parseFen(start), turn: "r", moves: [], human: "r" };
    const td = B.boot({ lv: 1, ch, L: 30, diff: 2, sq: null }, P, C);
    assert.ok(!td.sk.includes(off), ch + " 不帶 " + off + "（實際 " + td.sk.join(",") + "）");
    assert.ok(td.sk.includes(keep), ch + " 照帶 " + keep + "（實際 " + td.sk.join(",") + "）");
  }
  assert.ok(B.SKM.shen3 && B.SKM.bu4, "SKM 留著，舊盤查得到名字");
});
test("③ 舊塔防：學會的招（選關頁、急襲帶的招）不列這兩招；舊盤 td.sk 帶著也不會被選成絕招", () => {
  const S = loadTd("x_shuai"), ids = S.bhtdLearned().map((s) => s.id);
  assert.ok(ids.includes("shen1") && ids.includes("shen4"), "帥的其他招照列（實際 " + ids.join(",") + "）");
  assert.ok(!ids.includes("shen3"));
  const B2 = loadTd("x_bing"), ids2 = B2.bhtdLearned().map((s) => s.id);
  assert.ok(ids2.includes("bu5") && !ids2.includes("bu4"), "兵（實際 " + ids2.join(",") + "）");
  assert.equal(S.bhtdUlt({ sk: ["shen2", "shen3"] }), "shen2", "shen3 跟 shen2 同耗靈、修為較高，原本會被選成絕招");
});
