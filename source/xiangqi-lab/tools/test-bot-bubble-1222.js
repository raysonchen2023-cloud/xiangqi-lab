// 象棋千秋：小帥的對話泡泡不蓋標題、字牌、按鈕（12/22，P3 雜項；#784 預驗發現 320 寬英文書齋牆「千秋印譜」「園子棋友」被蓋住）
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
//
// 從 src/bot3d.js 切出「禁區掃描 koScan → 放泡泡 bubPlace／fitBub → 捲動 onScr → 說話 say」那一段真的程式，用假的畫面跑。
// 字牌座標是無頭 Chrome 在 320×568、英文「我的角色」捲到底（scrollTop 344）實量的。
"use strict";
const { test } = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const BOT = fs.readFileSync(path.join(__dirname, "..", "src", "bot3d.js"), "utf8");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "bot3d.js 找不到：" + a); return s.slice(i, j) };
const SEG = cut(BOT, "    const koScan=()=>{", "    const doAct=(a,auto)=>");

/* 書齋牆字牌（左、上、寬、高；scrollTop 0 時量的，用的時候減掉捲動量） */
const WALL = [["Treasures", 53, 678, 65, 29], ["Board", 171, 630, 42, 29], ["Hidden-realm players", 213, 640, 83, 42], ["Library", 166, 704, 48, 29], ["Winter-dispelling chart", 143, 519, 83, 54],
  ["Map", 256, 515, 34, 29], ["Qianqiu seal album", 47, 707, 83, 54], ["XP", 125, 789, 32, 29], ["Garden players", 131, 732, 83, 29], ["Qianqiu encyclopedia", 155, 819, 67, 42],
  ["Piece jar", 212, 730, 58, 29], ["Hint tokens", 228, 789, 61, 42], ["History cards", 231, 831, 83, 42]];
const at = (scroll) => WALL.map(([n, l, t, w, h]) => [n, l, t - scroll, l + w, t - scroll + h]);

/* seg＝要跑的程式片段；o：{ labels, text, x, y, bw, bh, boardMode, sheetMode } */
function kit(seg, o = {}) {
  const E = { labels: o.labels || [], text: o.text || [], scans: 0, dodges: 0, toasts: [], said: [], timers: [], now: 1000, bw: o.bw || 200, bh: o.bh || 44, evs: {} };
  const el = (r) => ({ closest: () => null, getBoundingClientRect: () => ({ left: r[1], top: r[2], right: r[3], bottom: r[4], width: r[3] - r[1], height: r[4] - r[2] }) });
  E.document = { querySelectorAll: (s) => { if (s === "C") E.scans++; return (s === "C" ? E.labels : s === "T" ? E.text : []).map(el) } };
  E.window = { addEventListener: (n, f, opt) => { E.evs[n] = [f, opt] }, dispatchEvent: (e) => E.said.push(e.detail) };
  E.bub = { style: {}, textContent: "", get offsetWidth() { return E.bw }, get offsetHeight() { return E.bh } };
  E.o = Object.assign({ x: 200, y: 400, boardMode: false, sheetMode: false }, o);
  const S = new Function("E", `"use strict";
    const {document,window,bub}=E,innerWidth=320,innerHeight=568,KO_B="B",KO_T="T",KO_C="C",W=87,H=109,koVis=()=>true,bVis=()=>true,BNAME=()=>"小帥",BP=()=>"帥",ACTS={};
    const performance={now:()=>E.now},setTimeout=(f,ms)=>{E.timers.push([f,E.now+ms]);return E.timers.length},toast=s=>E.toasts.push(s),CustomEvent=function(n,d){this.detail=d.detail};
    let KO=[],quietTxt=false,hid=false,x=E.o.x,y=E.o.y,boardMode=E.o.boardMode,sheetMode=E.o.sheetMode,celeb=0,bubT=0,talk=0,stopped=false;
    const dodgeTick=()=>{E.dodges++;koScan()};
${seg}
    return{go:()=>{koScan();wander();return[tx,ty]},koScan,say,fitBub,onScr,set:(a,b)=>{x=a;y=b},bubT:()=>bubT}`)(E);
  /* 泡泡在畫面上的長方形：照 translate 的偏移換算（基準＝小人頭上正中） */
  E.rect = () => { const m = /calc\(-50% \+ (-?\d+)px\),calc\(-100% \+ (-?\d+)px\)/.exec(E.bub.style.transform || "translate(calc(-50% + 0px),calc(-100% + 0px))");
    const cx = E.o.x + 87 / 2 + +m[1], b = E.o.y - 4 + +m[2]; return [cx - E.bw / 2, b - E.bh, cx + E.bw / 2, b] };
  E.shown = () => +E.bub.style.opacity === 1 && E.bub.style.visibility !== "hidden";
  E.covers = () => { const r = E.rect(); return E.labels.filter((q) => Math.min(r[2], q[3]) - Math.max(r[0], q[1]) > 1 && Math.min(r[3], q[4]) - Math.max(r[1], q[2]) > 1).map((q) => q[0]) };
  E.tick = (ms) => { E.now += ms; const L = E.timers.splice(0); for (const t of L) if (t[1] <= E.now) t[0](); else E.timers.push(t) };
  return Object.assign(E, { S });
}
const SAY = "Tap the pieces on the wall.";

/* 逐個站位、逐段捲動：泡泡看得到的時候不准碰到字牌。回傳 {蓋到幾次, 看得到幾次, 收起來幾次} */
function sweep(seg) {
  const R = { bad: 0, shown: 0, hidden: 0, names: new Set() };
  for (let sc = 0; sc <= 344; sc += 43) for (let y = 20; y <= 459; y += 73) for (const x of [0, 75, 150, 233]) {
    const E = kit(seg, { labels: at(sc), x, y }); E.S.koScan(); E.S.say(SAY, 5);
    if (!E.shown()) { R.hidden++; continue } R.shown++; const c = E.covers(); if (c.length) { R.bad++; c.forEach((n) => R.names.add(n)) }
  }
  return R;
}

test("320 寬英文書齋牆：每個站位、每段捲動，看得到的泡泡都不蓋字牌；讓不開就先收起來", () => {
  const R = sweep(SEG);
  assert.equal(R.bad, 0, "蓋到：" + [...R.names].join("、"));
  assert.ok(R.shown > 100, "不是整個不出現：看得到 " + R.shown + " 次"); assert.ok(R.hidden > 0, "字牌太密的地方要收起來");
});

test("別的模組叫 BOT.say 而泡泡沒地方放：改用 toast，話不會不見；有地方放就照舊冒泡泡", () => {
  const full = [["整片字牌", 0, 0, 320, 340], ["整片字牌", 0, 344, 320, 568]];
  const E = kit(SEG, { labels: full }); assert.equal(E.S.say(SAY, 4, false, 0, true), true);
  assert.deepEqual(E.toasts, [SAY]); assert.deepEqual(E.said, [SAY]); assert.notEqual(E.shown(), true);
  const F = kit(SEG, { labels: [] }); F.S.say(SAY, 4, false, 0, true); assert.deepEqual(F.toasts, []); assert.equal(F.shown(), true);
});

test("說明文字不算標題、按鈕：滿版文字的頁面，泡泡照舊出現", () => {
  const E = kit(SEG, { text: [["說明", 0, 0, 320, 568]] }); E.S.say(SAY, 4, false, 0, true);
  assert.equal(E.shown(), true); assert.deepEqual(E.toasts, []);
});

test("有棋盤、有對話框時照舊：不因為蓋到按鈕就收起來", () => {
  for (const k of ["boardMode", "sheetMode"]) { const E = kit(SEG, { labels: [["鈕", 0, 0, 320, 568 * .59]], text: [["棋盤", 0, 0, 320, 568]], [k]: true }); E.S.koScan(); E.S.say(SAY, 4, false, 0, true); assert.equal(E.shown(), true, k); assert.deepEqual(E.toasts, []) }
});

test("捲動：泡泡馬上收起來，捲動中一次都不量版面；停下 0.18 秒後只重掃一次、讓得開才再出現", () => {
  const E = kit(SEG, { labels: [], x: 200, y: 300 }); E.S.koScan(); E.S.say(SAY, 9); assert.equal(E.shown(), true);
  assert.deepEqual(E.evs.scroll[1], { capture: true, passive: true }); const n = E.scans;
  for (let i = 0; i < 60; i++) { E.evs.scroll[0](); E.S.fitBub(); E.tick(16); assert.equal(E.shown(), false, "捲動中第 " + i + " 格") }
  assert.equal(E.scans, n, "捲動中不掃"); E.tick(400); E.tick(400);
  assert.equal(E.scans, n + 1, "停下後掃一次"); assert.equal(E.dodges, 1); assert.equal(E.shown(), true); assert.equal(E.timers.length, 0, "停了就沒有計時器");
  E.evs.scroll[0](); E.labels = [["整片字牌", 0, 0, 320, 340], ["整片字牌", 0, 344, 320, 568]]; E.tick(400); assert.equal(E.shown(), false, "停下後那裡全是字牌＝繼續收著");
});

/* 散步：中間一道橫的字牌擋住上下兩塊空地，站在下面只能挑同一塊的地方走 */
const WSEG = SEG + cut(BOT, "    const pathFree=", "    /* 不蓋到禁區的站位") + "const parked=false;let tx=x,ty=y;const spots=()=>[[100,30],[0,430],[200,440]];";
const walk = (seg) => { const S = new Set(); for (let i = 0; i < 60; i++) { const E = kit(seg, { labels: [["橫字牌", 0, 250, 320, 290]], x: 100, y: 430 }); S.add(E.S.go().join()) } return S };
test("散步的路上不踩字牌：要穿過字牌才到得了的地方不去", () => {
  const S = walk(WSEG); assert.ok(!S.has("100,30"), "穿過字牌走上去了"); assert.ok(S.has("0,430") && S.has("200,440"), "同一塊空地照走");
});

test("〔原始碼〕書齋字牌帶 data-hs、bot3d 的 KO_C 認得；stop() 有拿掉捲動監聽", () => {
  const MZ = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07z4-studymap.js"), "utf8");
  assert.match(MZ, /class="mz-lb \$\{al\}" data-hs="1"/); assert.match(BOT, /const KO_C='[^']*\[data-hs\][^']*h1,h2,h3'/);
  assert.ok(cut(BOT, "stop(){stopped=true;", "box.remove()").includes('window.removeEventListener("scroll",onScr,true);clearTimeout(scrT)'));
});

test("改壞驗證：每一種改壞都確認套上，上面的檢查會抓到", () => {
  const mut = (a, b) => { assert.equal(SEG.split(a).length, 2, "改壞沒套上：" + a); return SEG.replace(a, b) };
  assert.ok(sweep(mut('bub.style.visibility=p.h||scrT?"hidden":"";', "")).bad > 0, "拿掉收起來，泡泡會蓋到字牌");
  let old = SEG; for (const [x, y] of [['bub.style.visibility=p.h||scrT?"hidden":"";', ""], ["h<best.h||h===best.h&&c<best.c", "c<best.c"], [/,\.\.\.\(free\?\[\]:\[\[-sd,.*?\]\]\)\]\)\{/, "]){"]]) { const s = old.replace(x, y); assert.notEqual(s, old, "改壞沒套上：" + x); old = s }
  const R0 = sweep(old);   /* 整套改回修前：六個位置裡挑蓋得最少的照放 */
  assert.ok(R0.names.has("Qianqiu seal album") && R0.names.has("Garden players"), "修前的樣子要重現工單那兩塊字牌，實得：" + [...R0.names].join("、"));
  assert.ok(sweep(mut('k==="c"?1:0', "0")).bad > 0, "字牌沒標成硬禁區");
  const W2 = WSEG.replace("if(pathFree(f))", "if(true)"); assert.notEqual(W2, WSEG, "改壞沒套上：pathFree"); assert.ok(walk(W2).has("100,30"), "不看路線就會穿過字牌");
  const noT = kit(mut("if(ext&&p.h)", "if(false)"), { labels: [["整片字牌", 0, 0, 320, 340], ["整片字牌", 0, 344, 320, 568]] }); noT.S.say(SAY, 4, false, 0, true); assert.deepEqual(noT.toasts, [], "拿掉 toast 後話就不見");
  const noS = kit(mut('if(bubT>0)bub.style.visibility="hidden"};window', "};window")); noS.S.say(SAY, 9); noS.evs.scroll[0](); assert.equal(noS.shown(), true, "拿掉捲動收起後，泡泡會留著");
});
