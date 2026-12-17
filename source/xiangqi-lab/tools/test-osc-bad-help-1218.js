// 12/18 W346（PA057）開局門派上課：走了「吃虧著」、反駁線播完後，動作列同時畫「退回重想」和「提示／示範」，
//   但 busy 還是 true，hint／demo 開頭 if(busy…)return，按了完全沒有反應，要先按「退回重想」才有用。
//   修法：07z9-school.js oscPlay 吃虧著分支，提示／示範鈕改成先退回這一步（同「退回重想」），再給提示或示範。
// 驗法：xiangqi-db/m/07z7-lesson.js＋07z9-school.js 原文丟進 vm 真的跑（假 DOM、假 Board），用真的 data/opening-school/central.json：
//   中宮門第 3 課先看完常見錯法、回到錯著前，走題庫列的吃虧著「車九進一」，反駁線播完後按示範／提示：
//   要退回原局面並給示範（狀態列「👁 示範：…」），或給提示（狀態列「💡 提示」）。
//   改壞驗證：把修正拿掉（提示／示範鈕直接用 help() 原本的函式），按了要沒有反應。
// 用法：node source/run-tests.js test-osc-bad-help-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SITE = path.join(ROOT, "xiangqi-lab", "site");
const C = require(path.join(SITE, "core.js"));
const rd = p => fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", p), "utf8").replace(/\r\n/g, "\n");
const LESSON = rd("07z7-lesson.js"), SCHOOL = rd("07z9-school.js");
const FIX = '.concat(help().map(([k,ic,lb,fn])=>[k,ic,lb,()=>{if(!here()||node!==N)return;back();fn()}])))},OSC_BAD_PACE);return}';
const sleep = ms => new Promise(r => setTimeout(r, ms));

async function run(school) {
  const S = new Map(), st = { acts: [], note: "", stat: "", tap: null, draws: 0 };
  const mkEl = id => {
    const kids = {}; const e = {
      _t: "", style: {}, dataset: {}, isConnected: true, disabled: false, classList: { add() { }, remove() { }, toggle() { } }, append() { }, prepend() { }, remove() { }, setAttribute() { },
      querySelector(q) { return kids[q] || (kids[q] = mkEl(q)) }, querySelectorAll() { return [] },
      set innerHTML(h) { e._h = h; for (const k in kids) delete kids[k] }, get innerHTML() { return e._h || "" },
      set textContent(t) { e._t = t; if (id === "#oscN") st.note = t; if (id === "#oscS") st.stat = t }, get textContent() { return e._t }
    }; return e
  };
  const v = mkEl("view");
  const ctx = {
    console, Math, Date, JSON, Promise, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 3)), clearTimeout, XQCore: C, window: { XQCore: C },
    location: { hash: "#/school/x_swordboy/central_03" }, sessionStorage: { getItem: () => null, setItem() { } },
    document: { getElementById: () => ({}), createElement: () => mkEl("x"), createElementNS: () => mkEl("x"), querySelector: () => null, head: { append() { } }, body: { append() { } }, addEventListener() { } }, addEventListener() { },
    store: { get: (k, d) => S.has(k) ? JSON.parse(S.get(k)) : d, set: (k, val) => S.set(k, JSON.stringify(val)) }, esc: s => String(s == null ? "" : s), toast() { }, vibrate() { }, setTop() { }, setTabs() { }, navReplace() { }, goUp() { }, navKey: h => h,
    PTY: { ORDER: ["x_swordboy"], has: () => true }, WX_CHARS: { x_swordboy: { n: "齊轍", sx: "m" } }, i18nLang: () => "zh", addXP() { },
    Board: tap => { st.tap = tap; return { svg: { querySelectorAll: () => [], append() { } }, draw() { st.draws++ } } }, actionBar: (el, a) => { st.acts = a },
    fetch: async u => { const t = fs.readFileSync(path.join(SITE, u), "utf8"); return { ok: true, json: async () => JSON.parse(t) } }
  };
  vm.createContext(ctx);
  vm.runInContext(LESSON + "\n" + school + ";this.API={oscPlay,OSC,oscGet,oscSave}", ctx);
  const { OSC, oscGet, oscSave, oscPlay } = ctx.API;
  const o = oscGet(); OSC.enroll(o, "x_swordboy", "central", 1);
  for (const n of [1, 2]) o.m.x_swordboy.s.central.l["central_0" + n] = { d: ["a"], pr: [], p: 1, md: "solo" };
  oscSave(o);
  oscPlay(v, "x_swordboy", "central_03");
  for (let i = 0; i < 200 && !st.acts.some(a => a[0] === "back"); i++) await sleep(5);   // 第 3 課開頭是常見錯法示範，播完才有「回到錯著前」
  const back0 = st.acts.find(a => a[0] === "back"); assert.ok(back0, "沒等到錯著示範播完：" + st.acts.map(a => a[0]));
  back0[3](); await sleep(20);
  assert.equal(st.stat, "換你走");
  const tapU = u => { st.tap(C.parseSq(u.slice(0, 2))); st.tap(C.parseSq(u.slice(2, 4))) };
  tapU("a0a1");   // 題庫列的吃虧著：車九進一（丟馬）
  for (let i = 0; i < 200 && !st.acts.some(a => a[0] === "back"); i++) await sleep(5);
  const labels = st.acts.map(a => a[2]);
  const help = st.acts.find(a => a[0] === "demo" || a[0] === "hint");
  assert.ok(st.acts.some(a => a[0] === "back") && help, "反駁線播完要有退回重想＋提示／示範：" + labels.join("、"));
  const s0 = st.stat, n0 = st.note, d0 = st.draws;
  help[3](); await sleep(60);
  return { kind: help[0], label: help[2], before: s0, after: st.stat, noteChanged: st.note !== n0, redrawn: st.draws !== d0, labels };
}

test("走了吃虧著、反駁線播完後按提示／示範：退回這一步並給提示或示範", async () => {
  const r = await run(SCHOOL);
  console.log("動作列：", r.labels.join("、"), "｜按「" + r.label + "」前：", r.before, "｜按了之後：", r.after);
  assert.match(r.before, /^✘ /);
  if (r.kind === "demo") assert.match(r.after, /^👁 示範：/, "示範要走出那一步");
  else assert.equal(r.after, "💡 提示");
  assert.ok(r.redrawn, "棋盤要重畫");
});

test("改壞驗證：拿掉修正（提示／示範直接用 help() 原本的函式），按了沒有反應", async () => {
  assert.equal(SCHOOL.split(FIX).length, 2, "改壞點要剛好出現一次");
  const bad = SCHOOL.replace(FIX, () => ".concat(help()))},OSC_BAD_PACE);return}");
  assert.notEqual(bad, SCHOOL);
  console.log("改壞：吃虧著分支的提示／示範鈕改回 help() 原本的函式（busy 還是 true）");
  const r = await run(bad);
  console.log("  改壞後按「" + r.label + "」：狀態列", r.after === r.before ? "沒變" : "變成 " + r.after);
  assert.equal(r.after, r.before);
  assert.equal(r.noteChanged, false);
  assert.equal(r.redrawn, false);
});
