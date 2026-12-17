// 12/17 W346（玩法盤查 PA033）：屏風馬門雙馬守中宮，走滿 10 步的那一步（或先棄後取寬限期內第 11、12 步）直接將死電腦，
//   lvWatch 看到這盤已有結果就不判過關，journeyGameEnd 一律說「直接贏下來了！不過守中宮要走滿 10 步才算」，沒有過關紀錄、不給修為。
//   修法：journeyGameEnd 包裝裡，玩家贏了而且已經走滿 10 步，照「守住了」結算（jhScrGuardFin）。10 步內將死照舊不算（寫明的設計）。
// 驗法：照 test-jh-screen-1122.js，用 vm 跑真的 07z9c-screen.js，外面的存檔、修為、吐司用假的。
// 用法：node source/run-tests.js test-jh-screen-mate-full-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07z9c-screen.js");
const STILL = rd("xiangqi-db/m/00-util.js").replace(/\r\n/g, "\n").split("\n").find((l) => l.startsWith("function stillHere(")) || "";
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const J = (x) => JSON.parse(JSON.stringify(x));
function load(src) {
  const mem = { jPending: { id: "jh:guard:screen", game: "g1", jhg: { limit: 10 } } }, calls = { xp: [], toast: [], end0: 0 };
  const c = {
    window: { XQCore: C }, document: undefined, location: { hash: "#/journey/play" }, navKey: (h) => String(h).replace(/^#/, ""),
    jhL: (zh) => zh, jhT: (s) => s, esc: (s) => String(s), oscEn: () => false, i18nWxf: () => null, jhWindDay: () => "2026-12-17",
    store: { get: (k, d) => (k in mem ? J(mem[k]) : d), set: (k, v) => { mem[k] = v == null ? v : J(v) } },
    toast: (s) => calls.toast.push(s), setTimeout: (f) => f(), closeSheet() {}, addXP: (n, why, key) => calls.xp.push([n, key]), rsFin() {}, parkNpcLv: () => 4,
    jStart() {}, lvWatch() {}, journeyGameEnd: () => { calls.end0++ }, jName: (j) => j, JhHall: () => ({}),
    JH_HALL: { central: { v: "1122", seat: [387, 297], w: 72, spots: { hall: [384, 112], study: [226, 458], yard: [384, 1008], gate: [384, 1330] }, mates: [[296, 1150], [472, 1150]] } }, JH_HALL_WALK: { central: {} },
  };
  vm.createContext(c);
  vm.runInContext("let ROUTE_N=0;\n" + STILL + "\n" + (src || SRC) + ";this.R={JH_SCR_GUARD,jhScrGet,journeyGameEnd}", c);
  return { R: c.R, mem, calls };
}
/* 玩家（黑）走了 n 步、紅也走了 n 步，最後一步是玩家將死紅方 */
const st = (R, n) => ({ id: "g1", human: "b", board: C.parseFen(R.JH_SCR_GUARD.fen), turn: "r", result: { w: "b" }, moves: Array.from({ length: n * 2 }, (_, i) => ({ by: i % 2 ? "r" : "b" })) });
test("走滿 10 步那一步將死：算守住（記過關、第一次給 20 修為），不說「要走滿 10 步才算」", () => {
  const { R, calls } = load();
  R.journeyGameEnd(st(R, 10));
  assert.equal(calls.end0, 1, "原本的結算照跑");
  assert.ok(R.jhScrGet().g, "沒記過關"); assert.deepEqual(calls.xp.map((x) => x[0]), [20]);
  assert.ok(calls.toast.some((t) => /守住了/.test(t)), calls.toast.join("｜")); assert.ok(!calls.toast.some((t) => /要走滿 10 步才算/.test(t)));
});
test("寬限期內第 11、12 步將死也算守住", () => {
  for (const n of [11, 12]) { const { R } = load(); R.journeyGameEnd(st(R, n)); assert.ok(R.jhScrGet().g, n + " 步將死沒記過關") }
});
test("10 步內將死照舊不算（寫明的設計）：說要走滿 10 步、沒有過關紀錄、不給修為", () => {
  const { R, calls } = load();
  R.journeyGameEnd(st(R, 6));
  assert.ok(!R.jhScrGet().g); assert.equal(calls.xp.length, 0); assert.match(calls.toast.at(-1), /要走滿 10 步才算/);
});
test("改壞驗證：拿掉「已走滿就照守住結算」那一行，走滿 10 步將死就沒記過關", () => {
  const i = SRC.indexOf("if(P)try{const E0=jhScrGuardEval(st);"), j = SRC.indexOf("\n", i);
  assert.ok(i > 0, "找不到修正那一行"); const bad = SRC.slice(0, i) + SRC.slice(j + 1);
  const { R, calls } = load(bad); R.journeyGameEnd(st(R, 10));
  console.log("  改壞後吐司：" + calls.toast.at(-1));
  assert.ok(!R.jhScrGet().g, "改壞卻還記過關");
});
