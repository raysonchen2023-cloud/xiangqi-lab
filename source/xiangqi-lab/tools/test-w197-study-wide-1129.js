/* W197（11/27 15:52 外部唯讀審核第 10 項，P2）：書齋 iPad 橫向 12 件器物。
   ① 直點格子中央只有 10/12 直接開器物：第 3 格銅鼎中央開「修為」、第 12 格供石中央開「秘境棋友」（橫式圖的熱區整塊蓋在器物上）。
      改法（11/29 iMac Claude 1，hspass 照推薦）：這兩個熱區只留標籤那一條、放到格子外面（修為在第 3 格上緣之上、秘境棋友在第 12 格下緣之下），
      格子本身交給 07w6 跳器物說明。
   ② 夜間橫圖旁白（讀螢幕的人那排看不見的按鈕 .sci-sr）列 16 項、含橫式圖已經沒有的油盞，觸控只有 12 件：
      清單改照 cur()（給了橫式座標、又換成橫式圖時用橫式那份），換成橫式圖或換回直向就重排；「還有幾件沒看」也照目前那份算。
   用 vm 跑 07z4 真正組說明資料的那段、07w6 真正的 sciMount／sciLeft。
   既有的 test-ipad-scene-review-1126.js（W165）把第 3、12 格列成「可以被蓋住」的例外，那支不動；這支不給例外。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8");

/* 07z4：MZ_L、MZ_RELIC、MZ_SCI，以及交給 sciPage 的 D（跟 test-ipad-scene-review-1126.js 同一套切法） */
const SNIP_A = 'if(typeof sciPage==="function"){try{const CELLS=', SNIP_B = "}catch(e){}}";
function studyData(studySrc) {
  const pick = (a, b) => { const i = studySrc.indexOf(a); if (i < 0) throw new Error("07z4 找不到 " + a); return studySrc.slice(i, studySrc.indexOf(b, i)) };
  const c = { __D: null, Math, JSON, Object, Array, String, Number }; vm.createContext(c);
  vm.runInContext(pick("const MZ_W=", "if(typeof SCW") + "\n" + pick("const MZ_RELIC=[", "const mzDark="), c);
  const i = studySrc.indexOf(SNIP_A); if (i < 0) throw new Error("07z4 找不到組說明資料那段");
  const snip = studySrc.slice(i, studySrc.indexOf(SNIP_B, i) + SNIP_B.length);
  vm.runInContext(`(function(){const v={},src="studymap/study_day.webp",zOn=12;const sciPage=(v,D)=>{__D=D};${snip}})()`, c);
  if (!c.__D) throw new Error("07z4 沒有呼叫 sciPage");
  return { D: c.__D, L: vm.runInContext("MZ_L", c), relic: vm.runInContext("MZ_RELIC.map(r=>r[0])", c) };
}

/* ① 橫式：12 格中央不在任何熱區裡，也不在任何標籤大概會蓋到的地方。
   標籤（.mz-lb）錨點是 (ax,ay)；a＝在錨點上面、b＝在錨點下面、m＝以錨點為中心。標籤大小照最寬的情況估：左右各 90、高 90（橫式圖像素，約 iPad 上 41 CSS px） */
const LBW = 90, LBH = 90;
function lbBox([, , , , , , ax, ay, al]) { const y0 = al === "b" ? ay : al === "m" ? ay - LBH / 2 : ay - LBH; return [ax - LBW, y0, ax + LBW, y0 + LBH] }
const inR = (x, y, r) => x >= r[0] && x <= r[2] && y >= r[1] && y <= r[3];
function coverProblems(studySrc) {
  const { L, relic } = studyData(studySrc), bad = [];
  L.cells.forEach((q, i) => {
    const x = (q[0] + q[2]) / 2, y = (q[1] + q[3]) / 2;
    for (const s of L.spots) {
      if (inR(x, y, [s[1], s[2], s[3], s[4]])) bad.push(`第 ${i + 1} 格（${relic[i]}）中央被熱區 ${s[0]} 蓋住`);
      else if (inR(x, y, lbBox(s))) bad.push(`第 ${i + 1} 格（${relic[i]}）中央會被 ${s[0]} 的標籤蓋住`);
    }
  });
  for (const id of ["mzXp", "mzSecret"]) if (!L.spots.some((s) => s[0] === id)) bad.push(`橫式圖少了 ${id} 入口`);   /* 功能入口不能為了讓位就拿掉 */
  return bad;
}

/* ② 掛上 07w6 sciMount：記下 .sci-sr 的按鈕、MutationObserver 的回呼；P.dataset.scw 切換後觸發回呼 */
function mountSr(sciSrc, studySrc, scw, night) {
  const { D } = studyData(studySrc);
  const made = [], mos = [];
  const el = () => { const o = { style: {}, dataset: {}, classList: { add() {}, contains() { return false }, toggle() {} }, setAttribute() {}, append() {}, appendChild() {}, addEventListener() {}, querySelector() { return null }, querySelectorAll() { return [] }, innerHTML: "" }; made.push(o); return o };
  const c = { document: { getElementById: () => null, createElement: el, addEventListener() {}, head: { append() {}, appendChild() {} }, body: { append() {}, classList: { contains: () => false } } }, addEventListener() {}, removeEventListener() {},
    store: { get: (k, d) => d, set() {} }, esc: String, setTimeout: () => 0, Math, JSON, Set, Map, Date, String, Number, Array, Object,
    MutationObserver: function (f) { this.observe = () => mos.push(f); this.disconnect = () => {} } };
  c.window = c; vm.createContext(c); vm.runInContext(sciSrc, c);
  vm.runInContext("sciHint=function(){};", c);
  const P = { isConnected: true, dataset: scw ? { scw: "1" } : {}, classList: { contains: () => false }, contains: () => true, querySelector: () => null, append() {}, closest: () => null, addEventListener() {} };
  const I = { src: night ? "data/studymap/study_night_l1610.webp" : "data/studymap/study_day_l1610.webp", getBoundingClientRect: () => ({ left: 0, top: 0, width: 2560, height: 1600 }), complete: true, naturalWidth: 2560, addEventListener() {} };
  c.__P = P; c.__I = I; c.__D = D; vm.runInContext("sciMount(__P,__I,__D)", c);
  const sr = made.find((o) => o.className === "sci-sr");
  const names = () => (sr ? [...String(sr.innerHTML).matchAll(/<button[^>]*>([^<]*)<\/button>/g)].map((m) => m[1]) : null);
  const flip = (on) => { if (on) P.dataset.scw = "1"; else delete P.dataset.scw; for (const f of mos) f([{ type: "attributes", attributeName: "data-scw" }]) };
  const left = () => vm.runInContext("sciLeft(__D,__P,__I)", c);
  return { names, flip, left, D };
}

test("① 橫式：12 格中央都開器物（修為、秘境棋友的熱區和標籤不蓋在格子中央），兩個入口都還在", () => {
  assert.deepEqual(coverProblems(rd("07z4-studymap.js")), []);
});

test("② 橫式夜裡：讀螢幕清單只列 12 件器物、沒有油盞；還沒看的件數也是 12", () => {
  const r = mountSr(rd("07w6-sceneinfo.js"), rd("07z4-studymap.js"), true, true);
  const n = r.names();
  assert.ok(n, "沒有掛上 .sci-sr");
  assert.equal(n.length, 12, "橫式清單應該是 12 項，實際 " + n.length + "：" + n.join("、"));
  assert.ok(!n.some((x) => /油盞/.test(x)), "橫式清單不該有油盞");
  assert.equal(r.left(), 12, "橫式時「還有幾件沒看」要照橫式那份算");
});

test("③ 直向掛上、再轉成橫式（data-scw 變了）會重排清單；轉回直向又回到直向那份", () => {
  const r = mountSr(rd("07w6-sceneinfo.js"), rd("07z4-studymap.js"), false, true);
  const n0 = r.names().length;
  assert.ok(n0 > 12, "直向清單本來就比 12 多（亮格櫃等說明），實際 " + n0);
  r.flip(true);
  assert.equal(r.names().length, 12, "轉成橫式後要重排成 12 項");
  r.flip(false);
  assert.equal(r.names().length, n0, "轉回直向要回到直向那份");
});
