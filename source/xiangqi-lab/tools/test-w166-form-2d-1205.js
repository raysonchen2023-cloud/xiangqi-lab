// W166 第 3 期（規格 source/specs/W166-W176_門派陣法連線與實戰絕學_規格.md 第 4、5、9 節）：2D 棋盤畫線、古琴聲、報讀、英文。
// 整支 07z9n-formation.js 用 vm 跑（store、OSC、ptyLook、axSay、音效都換成假的），局面用 core.js 從開局實際走出來；
// 驗狀態機接到畫面後的行為（擺成只響第一次、對方打散有「啪」、自己走開不響、悔棋不響、超過 30 手淡出）、哪些對局不畫、畫出來的線不擋點選，
// 01-board、08b-cpugame 有接上，最後把關鍵幾行改壞，確認測試抓得到。
// 用法 node source/run-tests.js test-w166-form-2d-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "../../xiangqi-db/m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SRC = rd("07z9n-formation.js");
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(__dirname, "..", "..", "..", "core.js")].find((f) => fs.existsSync(f));
const C = require(CORE);
const F = "abcdefghi", at = (u) => (9 - (+u[1])) * 9 + F.indexOf(u[0]);
/* 從開局照 uci 一步一步走（紅先），每一步都檢查合規；回傳每一步之後的局面和 {f,t} 著法 */
function play(moves) {
  let b = C.parseFen(C.START || "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR"), s = "r";
  const steps = [{ b: b.slice(), moves: [] }], mv = [];
  for (const u of moves) { const f = at(u.slice(0, 2)), t = at(u.slice(2, 4));
    assert.ok(C.legal(b, s).some(([x, y]) => x === f && y === t), "測試的走法不合規：" + u + "（" + moves.join(" ") + "）");
    b = C.make(b, f, t); s = s === "r" ? "b" : "r"; mv.push({ f, t }); steps.push({ b: b.slice(), moves: mv.slice() }) }
  return steps;
}
/* 假的瀏覽器環境：記下報讀、音效、計時器 */
function mk(src, opt) {
  opt = opt || {};
  const R = { say: [], snd: [], timers: [], audio: 0 };
  const st = Object.assign({ capSound: true, mvSound: false, cbMode: false }, opt.store || {});
  const node = () => { const o = { connect: () => o, start() {}, stop() {}, type: "", buffer: null,
    frequency: { value: 0, setValueAtTime() {}, exponentialRampToValueAtTime() {} }, Q: { value: 0 },
    gain: { value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {} } }; return o };
  const AC = { currentTime: 0, sampleRate: 8000, destination: node(), createOscillator: node, createGain: node, createBiquadFilter: node, createBufferSource: node,
    createBuffer: (c, n) => ({ getChannelData: () => new Float32Array(n) }) };
  const doc = { _el: {}, getElementById(id) { return this._el[id] || null }, createElement() { return { id: "", textContent: "" } }, head: { append(e) { doc._el[e.id] = e } } };
  const ctx = vm.createContext({ Set, Array, Object, Math, Date, Float32Array, JSON, String, Number,
    store: { get: (k, d) => (k in st ? st[k] : d) }, sideOf: (p) => (p ? (p === p.toUpperCase() ? "r" : "b") : null),
    OSC: { act: (o, c) => (opt.sid === undefined ? "central" : opt.sid) }, oscGet: () => ({}), ptyLook: () => "x_swordboy",
    axSay: (t) => R.say.push(t), i18nLang: () => opt.lang || "zh",
    AC, withAudio: (fn) => { R.audio++; fn() }, sxmAllOff: () => !!opt.allOff, sxmGain: () => (opt.gain == null ? 1 : opt.gain), sxmDst: () => AC.destination,
    setTimeout: (fn, ms) => { R.timers.push({ fn, ms }); return R.timers.length },
    document: doc, matchMedia: () => ({ matches: !!opt.rm }), window: { matchMedia: () => ({ matches: !!opt.rm }) } });
  vm.runInContext(src + "\nthis.API={formTick,formSvg,formCtx,formUci,formSq,formQin,formSnap,FORM_MAX_PLY,getFMS:()=>FMS};", ctx);
  /* 把 formQin／formSnap 包一層，記下是哪一種聲音 */
  const A = ctx.API;
  vm.runInContext("formQin=(q=>function(){SND('qin');return q()})(formQin);formSnap=(q=>function(){SND('snap');return q()})(formSnap);", Object.assign(ctx, { SND: (k) => R.snd.push(k) }));
  return { A, R, ctx };
}
/* 一盤：照著 steps 逐手呼叫 formTick（像 08b draw 那樣），回傳每一手的 view */
function run(E, steps, base, from, to) {
  const out = [];
  for (let i = from; i <= to; i++) { const s = steps[i]; out.push(E.A.formTick(Object.assign({ id: "g1", human: "r" }, base || {}, { board: s.b, moves: s.moves }), "cpu", () => {})) }
  return out;
}
const CENTRAL = ["h2e2", "h9g7", "h0g2"];

test("擺成：中炮鎮中在第 3 手擺成，響古琴一次、報讀「陣法連線：中炮鎮中」、線接在炮—兵、炮—馬", () => {
  const E = mk(SRC), S = play(CENTRAL), v = run(E, S, null, 0, 3);
  assert.equal(v[0], null); assert.equal(v[2], null);
  assert.equal(v[3].ev, "form"); assert.ok(v[3].at > 0, "剛擺成要放動畫（at 有時間）");
  const sq = v[3].links.map(([a, b]) => E.A.formSq(a) + "-" + E.A.formSq(b)).sort();
  assert.equal(JSON.stringify(sq), JSON.stringify(["e2-e3", "e2-g2"]));
  assert.deepEqual(E.R.snd, ["qin"]); assert.deepEqual(E.R.say, ["陣法連線：中炮鎮中"]);
  /* 同一手重畫（每 1.5 秒）：不重算、不再響 */
  const again = E.A.formTick({ id: "g1", human: "r", board: S[3].b, moves: S[3].moves }, "cpu", () => {});
  assert.equal(again, v[3]); assert.equal(E.R.snd.length, 1);
});

test("對方吃掉陣型裡的子：斷開、響「啪」、報讀「陣型被打散」，0.46 秒後拿掉並重畫", () => {
  const E = mk(SRC), S = play(CENTRAL.concat(["b7e7", "i0i1", "e7e3"]));
  let redraw = 0;
  for (let i = 0; i <= 6; i++) E.A.formTick({ id: "g1", human: "r", board: S[i].b, moves: S[i].moves }, "cpu", () => redraw++);
  const v = E.A.getFMS().view;
  assert.equal(v.ev, "break"); assert.deepEqual(E.R.snd, ["qin", "snap"]);
  assert.deepEqual(E.R.say, ["陣法連線：中炮鎮中", "陣型被打散"]);
  const tm = E.R.timers.find((t) => t.ms === 460); assert.ok(tm, "要排一個 460ms 的計時器拿掉斷線");
  tm.fn(); assert.equal(E.A.getFMS().view, null); assert.equal(redraw, 1);
});

test("我方自己走開：淡出、不響、不報讀；再擺回來只畫線不響（同一盤同一個陣型只響第一次）", () => {
  const E = mk(SRC), S = play(CENTRAL.concat(["b9c7", "g2e1", "a9a8", "e1g2"]));
  const v = run(E, S, null, 0, 7);
  assert.equal(v[5].ev, "fade"); assert.deepEqual(E.R.snd, ["qin"]);
  assert.equal(v[7].ev, "form"); assert.deepEqual(E.R.snd, ["qin"], "第二次擺成不響");
  assert.deepEqual(E.R.say, ["陣法連線：中炮鎮中", "陣法連線：中炮鎮中"], "報讀照念");
});

test("悔棋：照當下重算，不響、不放動畫；剛進這盤（接續存檔）就已經是陣型也不響", () => {
  const E = mk(SRC), S = play(CENTRAL);
  run(E, S, null, 0, 3); assert.equal(E.R.snd.length, 1);
  const u = E.A.formTick({ id: "g1", human: "r", board: S[2].b, moves: S[2].moves }, "cpu", () => {});
  assert.equal(u, null); assert.equal(E.R.snd.length, 1);
  const r = E.A.formTick({ id: "g1", human: "r", board: S[3].b, moves: S[3].moves }, "cpu", () => {});
  assert.equal(r.ev, "form"); assert.equal(E.R.snd.length, 1, "悔棋後再走回來：已經響過，不再響");
  const E2 = mk(SRC), j = E2.A.formTick({ id: "g9", human: "r", board: S[3].b, moves: S[3].moves }, "cpu", () => {});
  assert.equal(j.ev, "form"); assert.equal(j.at, 0, "接續存檔：線直接出現，不放動畫"); assert.equal(E2.R.snd.length, 0); assert.equal(E2.R.say.length, 0);
});

test("超過第 30 手：已經有的線淡出、不響，之後不再判定", () => {
  const E = mk(SRC), S = play(CENTRAL);
  run(E, S, null, 0, 3);
  const fill = S[3].moves.concat(Array.from({ length: 28 }, () => ({ f: 0, t: 0 })));
  const v = E.A.formTick({ id: "g1", human: "r", board: S[3].b, moves: fill }, "cpu", () => {});
  assert.equal(fill.length, 31); assert.equal(v.ev, "fade"); assert.deepEqual(E.R.snd, ["qin"]);
});

test("不畫的情況：擂台、練習、盲棋、沒入派、門派沒有陣型表；英文報讀用英文名", () => {
  const S = play(CENTRAL);
  const none = (E, base, mode) => { let v; for (let i = 0; i <= 3; i++) v = E.A.formTick(Object.assign({ id: "g1", human: "r", board: S[i].b, moves: S[i].moves }, base || {}), mode || "cpu", () => {}); return v };
  assert.equal(none(mk(SRC), null, "arena"), null);
  assert.equal(none(mk(SRC), { practice: { drill: 1 } }), null);
  assert.equal(none(mk(SRC), { blind: true }), null);
  assert.equal(none(mk(SRC, { sid: "" })), null);
  assert.equal(none(mk(SRC, { sid: "nope" })), null);
  assert.equal(none(mk(SRC), null, "journey").ev, "form", "旅程對局要畫");
  const En = mk(SRC, { lang: "en" }); none(En); assert.deepEqual(En.R.say, ["Formation: Central Cannon"]);
});

test("聲音跟走子音效同一個開關：全部靜音、吃子和走子音效都關、棋子音量 0 都不響；畫線、報讀照舊", () => {
  const S = play(CENTRAL);
  for (const o of [{ allOff: true }, { store: { capSound: false, mvSound: false } }, { gain: 0 }]) {
    const E = mk(SRC, o); const v = run(E, S, null, 0, 3);
    assert.equal(v[3].ev, "form", JSON.stringify(o)); assert.equal(E.R.audio, 0, JSON.stringify(o)); assert.equal(E.R.say.length, 1) }
  const E = mk(SRC, { store: { capSound: false, mvSound: true } }); run(E, S, null, 0, 3); assert.equal(E.R.audio, 1, "只開走子音效也響");
});

test("畫出來的線：不擋點選、報讀器不念；擺成整條、斷開從中間裂成兩段；色弱模式加虛線；減少動態不放動畫", () => {
  const el = (t, a) => { const o = { t, a: Object.assign({}, a), kids: [], style: {}, append(c) { this.kids.push(c) }, setAttribute(k, v) { this.a[k] = v } }; return o };
  const X = (i) => 40 + (i % 9) * 60, Y = (i) => 40 + ((i / 9) | 0) * 60, L = [[at("e2"), at("e3")], [at("e2"), at("g2")]];
  const E = mk(SRC);
  const g = E.A.formSvg(el, X, Y, { links: L, ev: "form", at: Date.now() - 200 });
  assert.equal(g.a["pointer-events"], "none"); assert.equal(g.a["aria-hidden"], "true");
  const LN = (x) => x.kids.filter((k) => k.a.class === "fm-ln"), RG = (x) => x.kids.filter((k) => k.a.class === "fm-rg" && k.a.stroke !== "#3B2400");
  assert.equal(LN(g).length, 2, "兩條線"); assert.equal(RG(g).length, 3, "三顆子（e2、e3、g2）各一圈金環");
  assert.match(g.style.animation, /fmIn/); assert.ok(+g.style.animationDelay.replace("s", "") < -0.1, "重畫時接著播：負的延遲");
  assert.ok(!g.kids.some((k) => k.a["stroke-dasharray"]), "一般模式不畫虛線");
  const b = E.A.formSvg(el, X, Y, { links: L, ev: "break", at: Date.now() });
  assert.equal(LN(b).length, 4, "斷開：每條線裂成兩段"); assert.match(b.a.class, /brk/); assert.match(b.style.animation, /fmOut/);
  const cb = mk(SRC, { store: { cbMode: true } }).A.formSvg(el, X, Y, { links: L, ev: "form", at: Date.now() });
  assert.ok(LN(cb).every((k) => k.a["stroke-dasharray"]) && RG(cb).every((k) => k.a["stroke-dasharray"]), "色弱模式：實線、金環都改虛線");
  assert.notEqual(LN(cb)[0].a.stroke, LN(g)[0].a.stroke, "色弱模式換顏色");
  const rm = mk(SRC, { rm: true }).A;
  const r1 = rm.formSvg(el, X, Y, { links: L, ev: "form", at: Date.now() }), r2 = rm.formSvg(el, X, Y, { links: L, ev: "break", at: Date.now() });
  assert.equal(r1.style.animation, undefined); assert.equal(r2.style.animation, undefined); assert.equal(r2.a.opacity, "0", "減少動態：斷開直接消失");
  const st = mk(SRC).A.formSvg(el, X, Y, { links: L, ev: "form", at: 0 }); assert.equal(st.style.animation, undefined, "at=0（悔棋、接續）不放動畫");
});

test("合成的古琴聲、斷弦聲真的跑得完（假 AudioContext）；格名換算對得上 core.js 的 90 格", () => {
  const E = mk(SRC); assert.doesNotThrow(() => E.A.formQin()); assert.doesNotThrow(() => E.A.formSnap());
  assert.equal(E.A.formSq(0), "a9"); assert.equal(E.A.formSq(89), "i0"); assert.equal(E.A.formUci({ f: at("h2"), t: at("e2") }), "h2e2");
  assert.equal(E.A.formUci(null), "");
});

test("有接上：01-board 在棋子之前畫 o.form（線在棋子底下）、08b-cpugame 每次重畫前呼叫 formTick(st,MODE,draw)；m.html 有載入 07z9n-formation.js", () => {
  const B = rd("01-board.js"), G = rd("08b-cpugame.js"), H = fs.readFileSync(path.join(M, "..", "m.html"), "utf8");
  const i = B.indexOf("svg.append(formSvg(el,X,Y,o.form))"), j = B.indexOf("board.forEach((p,i)=>{if(!p)return;const up=i===o.sel");
  assert.ok(i > 0 && j > 0 && i < j, "formSvg 要在畫棋子之前");
  assert.ok(G.includes('o.form=formTick(st,MODE,draw)'));
  assert.ok(G.indexOf('o.form=formTick(st,MODE,draw)') < G.indexOf("bd.draw(st.board,o)"), "要在 bd.draw 之前算好");
  assert.ok(/\/\/#include m\/07z9n-formation\.js/.test(H));
});

test("改壞驗證：把關鍵判斷改壞，上面的情境要變結果", () => {
  const S1 = play(CENTRAL.concat(["b9c7", "g2e1"])), S2 = play(CENTRAL);
  const muts = [
    ["自己走開也當成對方打散", "r=formStep(FMS.prev,cur,byOpp,FMS.seen,n)", "r=formStep(FMS.prev,cur,true,FMS.seen,n)",
      (E) => { run(E, S1, null, 0, 5); return E.R.snd.join() !== "qin" }],
    ["拿掉悔棋分支", "if(FMS.n<0||n<FMS.n){", "if(FMS.n<0){",
      (E) => { run(E, S2, null, 0, 3); E.A.formTick({ id: "g1", human: "r", board: S2[2].b, moves: S2[2].moves }, "cpu", () => {}); E.A.formTick({ id: "g1", human: "r", board: S2[1].b, moves: S2[1].moves }, "cpu", () => {}); return E.R.say.length !== 1 || E.A.getFMS().view !== null }],
    ["拿掉音效開關", "if(!(store.get(\"capSound\",true)||store.get(\"mvSound\",false)))return;", "",
      (E) => false],
    ["線改成會擋點選", "\"pointer-events\":\"none\"", "\"pointer-events\":\"auto\"",
      (E) => { const el = (t, a) => ({ t, a, kids: [], style: {}, append(c) { this.kids.push(c) }, setAttribute(k, v) { this.a[k] = v } }); return E.A.formSvg(el, (i) => i, (i) => i, { links: [[1, 2]], ev: "form", at: 0 }).a["pointer-events"] !== "none" }],
  ];
  for (const [nm, a, b, bad] of muts) {
    assert.equal(SRC.split(a).length, 2, "改壞前要剛好找到一處：" + nm);
    const m = SRC.replace(a, b); assert.notEqual(m, SRC, "改壞沒套上：" + nm);
    console.log("改壞：" + nm + "（" + a.slice(0, 50) + " → " + (b || "（刪掉）").slice(0, 50) + "）");
    if (nm === "拿掉音效開關") { const E = mk(m, { store: { capSound: false, mvSound: false } }); run(E, S2, null, 0, 3); assert.equal(E.R.audio, 1, "改壞後兩個開關都關也會響（證明開關測試抓得到）"); continue }
    assert.ok(bad(mk(m)), "改壞後情境要出錯：" + nm);
    assert.ok(!bad(mk(SRC)), "對照組（沒改壞）要正常：" + nm);
  }
});
