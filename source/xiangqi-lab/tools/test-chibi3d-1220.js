/* 赤壁 3D 軍議（12/20 ASTRA-CHIBI-3D-2，開發者「周瑜、魯肅的3D歷史角色棋現在就開始整合」）：m/07g3-yishou.js 的 ysC3* ＋ 07-legend.js 解題模式的兩個掛鉤。
   ① 真的 relay（jStepsB2）＋真的 07g3：照 ysPlay 的接法（ysC3Wire）掛假舞台，赤壁甲乙兩局面、左右兩翼各走一遍，
      動作順序要是：點炮＝周瑜應召 → 炮對＝周瑜發令 → 點馬＝魯肅應召 → 馬對＝魯肅發令 → 點俥＝周瑜應召 → 殺完＝兩人致意；走錯（示範那一步）不發令；
      原本的「回報哪一翼」（pick）照舊。
   ② 舞台出錯不能擋棋：假舞台每個動作都丟錯，三手殺照樣走完、出「繼續」、回報哪一翼。
   ③ 舞台還沒載好（c3.c＝null）時事件不播也不出錯。
   ④ 靜態：預設關（只有 sessionStorage ysC3d＝"1" 才開，不寫 localStorage、不進存檔）；開關只在赤壁、WebGL 與 WebAssembly 都有時出現；
      模型路徑 data/chibi3d/{zhouyu,lusu}-meshopt.glb（Astra 交件的 meshopt 壓縮版，12/21 換回）、用遊戲現有的 GLTFLoader 加 meshopt 解碼器（setMeshoptDecoder，等 ready）；舞台不在頁面上就釋放（host.isConnected）、減少動態不播動作、載入失敗換成小字（fail）。
   ⑤ 改壞驗證：拿掉 07-legend 的 onSel、onOk 掛鉤，或把 ysC3Wire 的發令順序對調，① 都要抓到。
   用法 node source/run-tests.js test-chibi3d-1220.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "..");
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(ROOT, "core.js")].find((f) => fs.existsSync(f));
const XQ = require(CORE);
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const LEG = M("07-legend.js"), YSRC = M("07g3-yishou.js");
const cut = (s, a, b, keepEnd) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, keepEnd ? j + b.length : j) };
const RET = "return{judge,audit,simul,arrange,relay,duet,tapPt,place,grad}}";
const legSrc = (L) => [cut(L, "const B2_CN=", "\n"), cut(L, "function jStepsB2(X){", RET, 1), cut(L, "function lvBoard(", "\n/* ")].join("\n");
const tick = async (n = 40) => { for (let i = 0; i < n; i++) await new Promise((r) => setTimeout(r, 1)) };
const sq = (u) => [XQ.parseSq(u.slice(0, 2)), XQ.parseSq(u.slice(2, 4))];

function rig(o) {
  const els = {}, ctx = { tap: null, acts: null, fail: null, miss: 0, ev: [] };
  const el = (q) => els[q] || (els[q] = { textContent: "", innerHTML: "", insertAdjacentHTML() { } });
  const x = vm.createContext({
    window: { XQCore: XQ }, console, Object, Array, JSON, Math, String, Promise, Set, Map, isFinite,
    setTimeout: (f) => setTimeout(f, 0), esc: (s) => String(s), vibrate() { }, actionBar: (box, items) => { ctx.acts = items },
    b2Eng: async (b, turn) => { const L = XQ.legal(b, turn); return L.length ? { f: L[0][0], t: L[0][1] } : null },
    XQEngine: { search: async () => ({ nopv: true, lines: [] }) }, b2EvalBar: () => ""
  });
  vm.runInContext(legSrc(o.leg || LEG) + "\n" + (o.ys || YSRC) + ";this.F={ysSetup,ysGame,ysC3Wire}", x);
  const v = { isConnected: true, querySelector: (q) => el(q) };
  const X = { v, bd: { draw() { } }, boardPage() { }, stop() { }, next() { }, failCard: (m) => { ctx.fail = m },
    miss() { ctx.miss++ }, useHint() { }, setTap: (f) => { ctx.tap = f }, siSet() { }, siGet: () => null };
  ctx.res = {}; ctx.set = x.F.ysSetup(1, o.k, null, 1); ctx.G = x.F.ysGame(1, ctx.set, false, XQ, ctx.res);
  const stage = o.stage === null ? null : { ev: (w, a) => { if (o.boom) throw new Error("boom"); ctx.ev.push(w + ":" + a) } };
  x.F.ysC3Wire(ctx.G, { c: stage });
  ctx.run = () => vm.runInContext("jStepsB2", x)(X).relay(ctx.G.steps[0]);
  ctx.play = async (u) => { assert.ok(ctx.tap, "輪到你走時要能點"); const [f, t] = sq(u); ctx.tap(f); ctx.tap(t); await tick() };
  return ctx;
}
const WANT = ["z:select", "z:command", "l:select", "l:command", "z:select", "b:salute"];
async function chibiEvents(o = {}) {
  const bad = [];
  for (const k of [0, 1]) for (const which of [0, 1]) {
    const c = rig({ ...o, k }), line = c.set.lines[which], tag = `赤壁${"甲乙"[k]} 第 ${which + 1} 條`;
    c.run(); await tick();
    const [df, dt] = sq(c.set.demo); c.tap(df); c.tap(dt); await tick();   /* 走錯一次（示範那一步）：只算點起，不發令 */
    const afterMiss = c.ev.slice(); c.ev.length = 0;
    if (afterMiss.some((e) => /command|salute/.test(e))) bad.push(`${tag}：走錯不能發令（實得 ${afterMiss.join("、")}）`);
    for (let j = 0; j < 5; j += 2) await c.play(line[j]);
    if (!o.boom && o.stage !== null && c.ev.join() !== WANT.join()) bad.push(`${tag}：動作順序要 ${WANT.join("、")}，實得 ${c.ev.join("、")}`);
    if (!c.acts || c.acts[0][0] !== "next") bad.push(`${tag}：殺完要出「繼續」`);
    if (c.res.wing !== which) bad.push(`${tag}：要回報 wing=${which}，實得 ${c.res.wing}`);
  }
  return bad;
}

test("① 真的 relay：赤壁兩局面兩翼，棋局事件照順序播周瑜、魯肅的動作，走錯不發令、回報哪一翼照舊", async () => {
  assert.deepEqual(await chibiEvents(), []);
});
test("② 舞台每個動作都丟錯：三手殺照樣走完、回報哪一翼", async () => {
  assert.deepEqual(await chibiEvents({ boom: true }), []);
});
test("③ 舞台還沒載好（c3.c＝null）：事件不播也不出錯，棋照樣走完", async () => {
  assert.deepEqual(await chibiEvents({ stage: null }), []);
});

test("④ 靜態：預設關、只在赤壁、模型與解碼器位置、預存清單、釋放、減少動態、失敗降級", () => {
  const c3 = cut(YSRC, "const YS_C3H=", "\nfunction YishouGo(");
  assert.match(c3, /const ysC3On=\(\)=>\{try\{return sessionStorage\.getItem\("ysC3d"\)==="1"\}/, "只有 sessionStorage ysC3d＝1 才開");
  assert.doesNotMatch(YSRC, /localStorage/, "07g3 不寫 localStorage（試玩不進存檔）");
  assert.match(c3, /YS_C3=\{z:"data\/chibi3d\/zhouyu-meshopt\.glb",l:"data\/chibi3d\/lusu-meshopt\.glb"\}/, "換回 Astra 交件的壓縮版（新檔名，避開舊快取）");
  assert.match(YSRC, /const c3ok=i===1&&ysC3Ok\(\),c3on=c3ok&&ysC3On\(\);/, "開關只在赤壁（i===1）、而且有 WebGL");
  assert.match(c3, /getContext\("webgl2"\)\|\|c\.getContext\("webgl"\)/);
  assert.match(c3, /typeof WebAssembly!=="object"\)return false/, "解碼器要 WebAssembly，沒有就不出開關");
  assert.match(YSRC, /const c3=i===1&&ysC3Ok\(\)&&ysC3On\(\)\?\{c:null\}:null;/, "開打後也只在赤壁、開關開著才掛");
  assert.match(c3, /if\(!host\.isConnected\)return end\(\)/, "舞台離開頁面就釋放");
  assert.match(c3, /S\.r\.dispose\(\)/); assert.match(c3, /S\.P\[k\]\.dispose\(\)/);
  assert.match(c3, /prefers-reduced-motion: reduce/); assert.match(c3, /if\(!S\.ok\|\|S\.dead\|\|RM\)return/, "減少動態不播動作");
  assert.match(c3, /\}\)\(\)\.catch\(fail\);/, "載入任何一步失敗都走 fail（換成小字，棋照 2D）");
  assert.match(c3, /import\(u\("GLTFLoader\.mjs"\)\),import\(u\("meshopt_decoder\.mjs"\)\)\]\);await D\.MeshoptDecoder\.ready;/, "用遊戲現有的 GLTFLoader，加 meshopt 解碼器、等 WebAssembly 準備好");
  assert.match(c3, /const ld=new K\.GLTFLoader\(\);ld\.setMeshoptDecoder\(K\.MeshoptDecoder\);const g=await ld\.parseAsync\(buf,""\)/, "每顆角色棋的載入器都設解碼器");
  /* 解碼器要是 meshoptimizer 0.24.0 官方 js/meshopt_decoder.module.js 原檔（只改檔名）、授權全文是上游 LICENSE.md：SHA-256 跟 Astra 交件的 SHA256SUMS、npm meshoptimizer@0.24.0 一樣 */
  const sha256 = (f) => require("crypto").createHash("sha256").update(fs.readFileSync(path.join(__dirname, "..", "src", f))).digest("hex");
  assert.equal(sha256("meshopt_decoder.mjs"), "d7ecda608bd766b28abd3009dc740eeae3f4f72414b2eab460bb3c890815d5dd", "解碼器原始碼在 source/xiangqi-lab/src/（發布時複製到網站根目錄），內容逐位元同上游原檔");
  assert.equal(sha256("LICENSE-meshoptimizer.txt"), "e4a26033e3551fb2722888949fbb41e77aee628e8e8f04dcffeee301aa7e5634", "授權全文跟解碼器一起發布，內容逐位元同上游");
});

test("⑤ 改壞驗證：拿掉兩個掛鉤、對調發令順序，① 都要抓到", async () => {
  const noSel = LEG.replace("if(sel>=0&&g.onSel)try{g.onSel(sel,pos.b[sel])}catch(e){}", "");
  const noOk = LEG.replace("if(g.onOk)try{g.onOk(j-1,u0)}catch(e){}", "");
  const swap = YSRC.replace('c3.c.ev(j===0?"z":"l","command")', 'c3.c.ev(j===0?"l":"z","command")');
  for (const [name, o, src, orig] of [["拿掉 onSel", { leg: noSel }, noSel, LEG], ["拿掉 onOk", { leg: noOk }, noOk, LEG], ["對調發令", { ys: swap }, swap, YSRC]]) {
    assert.notEqual(src, orig, name + "：改壞要真的套上");
    const bad = await chibiEvents(o);
    assert.ok(bad.length > 0, name + "：要被抓到");
  }
});
