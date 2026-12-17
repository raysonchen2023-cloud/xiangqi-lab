// 12/18 W346（玩法盤查 PA067）園子路人「照輸贏微調難度」（意見回饋 588）從來不會動：
//   jStart 開園子盤時把 jPending 存成 null，journeyGameEnd 在「沒有 jPending 就 return」先走掉，原本寫在後面的 parkAdj 調整永遠走不到，
//   連贏、連輸幾盤，園子路人的級數（parkLv）都不變。
//   修法：07-legend.js journeyGameEnd 把調整移到 jPending 檢查之前、改照 st.journey 判斷：journey==="park" 的盤贏了 +1（最多 +2）、輸了 −1（最少 −2）、和棋不動；
//   同一盤只調一次（parkNpc 紀錄是這一盤的才調，調過記 adj）。
// 驗法：xiangqi-db/m/07-legend.js 的 parkLv、jStart、journeyGameEnd 原文丟進 vm 真的跑（假 api、假 store），
//   用 jStart("park",…) 開盤、結算，看 parkAdj 與 parkLv() 怎麼變。
//   改壞驗證：把修正拿掉（調整放回 jPending 檢查之後原本的位置），連贏 3 盤 parkAdj 要一直是 0。
// 用法：node source/run-tests.js test-park-adj-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const LEG = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07-legend.js"), "utf8").replace(/\r\n/g, "\n");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到段落：" + a); return s.slice(i, j) };
const FIX_A = '  if(st.journey==="park"&&st.result.w)try{', FIX_B = '  const P=store.get("jPending",null);if(!P||P.game!==st.id)return;';
const fixOf = s => { const i = s.indexOf(FIX_A), j = s.indexOf(FIX_B, i); assert.ok(i > 0 && j > i, "找不到修正段"); return s.slice(i, j) };
const OLD = '  if(P.id==="park"&&st.result.w){const a=store.get("parkAdj",0)||0;store.set("parkAdj",st.result.w===st.human?Math.min(2,a+1):Math.max(-2,a-1))}   /* 588：園子路人照輸贏微調難度 */\n';
const ANCHOR = '  const s=jStages().find(x=>x.id===P.id);if(!s)return;\n';

function mk(src) {
  const S = new Map();
  let n = 0, cur = null;
  const api = async (u, b) => {
    if (u === "/play/state") return cur ? { ...cur } : { others: [] };
    if (u === "/play/new") { n++; cur = { id: "g" + n, human: "r", level: b.level, journey: b.journey, moves: [], result: null, others: [] }; return { ...cur } }
    throw new Error("沒有這個 api：" + u);
  };
  const ctx = {
    console, Math, Date, JSON, Promise, setTimeout: () => 0,
    store: { get: (k, d) => S.has(k) ? JSON.parse(S.get(k)) : d, set: (k, v) => S.set(k, JSON.stringify(v)) },
    api, toast() { }, modal() { }, addXP() { }, stillHere() { }, location: { hash: "#/port" },
    xpInfo: () => ({ L: 9 }), parkNpcNew: (game, lv) => { ctx.store.set("parkNpc", { game, id: "amah", lv }); return { id: "amah" } },
    jRetTake() { }, jRetDrop() { }, jRedoKeep() { }, INN: [], SECRETS: [], jRunGet: () => null, jStages: () => []
  };
  vm.createContext(ctx);
  vm.runInContext(cut(src, "const parkLv=", "function jName(") + "\n" + cut(src, "async function jStart(", "/* 結果視窗、新局") + "\n" + cut(src, "function journeyGameEnd(st){", "function Journey(v,sid){") +
    ";this.API={parkLv,jStart,journeyGameEnd}", ctx);
  const A = ctx.API;
  // 開一盤園子棋、下 12 步、照 w 結束、結算；回傳這一盤結算後的狀態
  const play = async (w, twice) => {
    await new Promise(r => A.jStart("park", { human: "r", level: A.parkLv(), journey: "park" }, r, false));
    const pend = ctx.store.get("jPending", null);
    const st = { ...cur, moves: new Array(12).fill({ by: "r" }), result: { w, why: w ? "將死" : "和棋" } };
    cur = null;   // 這一盤收掉，下一輪才開新盤
    A.journeyGameEnd(st); if (twice) A.journeyGameEnd(st);
    return { pend, adj: ctx.store.get("parkAdj", 0), lv: A.parkLv() };
  };
  return { play, A };
}

test("園子連贏 3 盤：parkAdj 0→1→2→2（最多 +2），parkLv 跟著升；連輸 5 盤降到 −2 為止；和棋不動", async () => {
  const { play, A } = mk(LEG);
  const lv0 = A.parkLv(); assert.equal(lv0, 4);
  const w = []; for (let i = 0; i < 3; i++) w.push(await play("r"));
  console.log("連贏：", w.map(x => `jPending＝${JSON.stringify(x.pend)}｜parkAdj＝${x.adj}｜parkLv＝${x.lv}`).join("；"));
  assert.equal(w[0].pend, null, "園子盤開局照舊不記 jPending");
  assert.deepEqual(w.map(x => x.adj), [1, 2, 2]);
  assert.deepEqual(w.map(x => x.lv), [5, 6, 6]);
  const d = await play(null); assert.equal(d.adj, 2, "和棋不動");
  const l = []; for (let i = 0; i < 5; i++) l.push((await play("b")).adj);
  console.log("和棋後 parkAdj＝" + d.adj + "；連輸：", l.join("→"));
  assert.deepEqual(l, [1, 0, -1, -2, -2]);
  assert.equal(A.parkLv(), 2);
});

test("同一盤結算兩次（重新整理後結果視窗再跑一次）只調一次", async () => {
  const { play } = mk(LEG);
  const r = await play("r", true);
  console.log("同一盤結算兩次後 parkAdj＝" + r.adj);
  assert.equal(r.adj, 1);
});

test("改壞驗證：拿掉修正（調整放回 jPending 檢查之後原本的位置），連贏 3 盤 parkAdj 一直是 0", async () => {
  const FIX = fixOf(LEG);
  assert.equal(LEG.split(FIX).length, 2, "改壞點要剛好出現一次");
  assert.equal(LEG.split(ANCHOR).length, 2);
  const bad = LEG.replace(FIX, "").replace(ANCHOR, () => OLD + ANCHOR);
  assert.notEqual(bad, LEG);
  console.log("改壞：journeyGameEnd 拿掉移到前面的那段，588 那一行放回 jPending 檢查之後");
  const { play } = mk(bad);
  const w = []; for (let i = 0; i < 3; i++) w.push(await play("r"));
  console.log("  改壞後連贏 3 盤：", w.map(x => `parkAdj＝${x.adj}｜parkLv＝${x.lv}`).join("；"));
  assert.deepEqual(w.map(x => x.adj), [0, 0, 0]);
  assert.deepEqual(w.map(x => x.lv), [4, 4, 4]);
});
