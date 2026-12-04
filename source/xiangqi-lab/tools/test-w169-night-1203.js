/* 12/3 W169 古戰場夜戰版（m/07gnt-night.js）：4 場夜戰可開關；電腦降 2 級；暗處敵子只剩黑影（只影響畫面）；讓子強制平面棋盤；贏了另記夜戰標記。
   07gnt-night.js 整支在 vm 跑，XQCore 用真的（site/core.js）；07g 的 battleHoldCfg／battleOddsCfg／battleHold／battleOdds／battleMark／battleOddsEnd、Board、bhtlFlat 用假的記下呼叫。
   最後一項是改壞驗證：把關鍵判斷各自改壞，對應檢查要紅（原版當對照組要綠）。
   用法：node source/run-tests.js test-w169-night-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07gnt-night.js"), "utf8").replace(/\r\n/g, "\n");
const HTML = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m.html"), "utf8");
const C = require("../site/core.js");
const START = C.parseFen("rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR");
const CARDS = { sanguo: [{ id: "sanguo_11", name: "長社之戰" }], sui: [{ id: "sui_24", name: "七里井之戰" }], tang: [{ id: "tang_4", name: "雍丘之戰" }], ming: [{ id: "ming_11", name: "沈兒峪之戰" }], han: [{ id: "han_1", name: "別的仗" }] };

function el(tag) { return { tag, attrs: {}, children: [], style: {}, className: "", innerHTML: "", setAttribute(k, v) { this.attrs[k] = v; if (k === "class") this.className = v }, append(...k) { this.children.push(...k) }, prepend(x) { this.children.unshift(x) },
  remove() { if (this.parent) this.parent.children = this.parent.children.filter((c) => c !== this) },
  querySelector(q) { const cls = q.replace(/^\./, ""); const f = (n) => { for (const c of n.children || []) { if ((c.className || "").split(" ").includes(cls)) return c; const r = f(c); if (r) return r } return null }; const r = f(this); return r } } }
function load(o = {}, src = SRC) {
  const mem = JSON.parse(JSON.stringify(o.store || {})), calls = { draw: [], route: 0, toast: [], hold: 0, odds: 0, mark: 0, end: 0, strip: [] };
  const loc = { hash: o.hash || "#/" };
  const c = {
    console, Math, JSON, Date, Object, Array, Set, String, Number, globalThis: null, location: loc, XQCore: C,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), vibrate() {}, route: () => calls.route++, i18nLang: () => (o.en ? "en" : "zh"),
    JOURNEY_KEYS: ["m_xp"], JK: new Set(["m_xp"]),
    document: { createElementNS: (ns, t) => el(t), createElement: (t) => { const e = el(t); e.querySelector = function (q) { return q === ".gnt-tg" ? (this._tg || (this._tg = { onclick: null })) : null }; return e } },
    Board: () => { const svg = el("svg"); svg.append = function (...k) { for (const x of k) { x.parent = svg; svg.children.push(x) } }; return { svg, draw: (b, op) => calls.draw.push({ b: b.slice(), o: op }) } },
    battleCard: (k, i) => (CARDS[k] || [])[i] || null,
    battleJ: (j) => { const p = String(j).split(":"), k = p[1], id = p[2], i = (CARDS[k] || []).findIndex((x) => x.id === id); return { k, id, i } },
    battleHoldCfg: (B, cd) => ({ n: 8, ai: o.ai || 4, fen: "x" }), battleOddsCfg: (B, cd) => ({ lv: o.lv || 5, rm: [] }), bhtlFlat: (st) => !!(st && st.practice),
    battleMark: (k, i, id, op) => { calls.mark++; return o.markRes === undefined ? { n: 1 } : o.markRes }, battleOddsEnd: (st, P) => { calls.end++ },
    renderStrip: (box, moves, cur, onPick) => { calls.strip.push(moves.map((m) => ({ ...m }))) },
    openingCue: (moves) => (moves.length === 1 ? ["紅方開局", "中炮"] : moves.length === 2 ? ["黑方應對", "卒底炮"] : null),
    battleHold: (v, k, i, cd, B) => { calls.hold++ }, battleOdds: (v, k, i, cd, B) => { calls.odds++ },
  };
  c.globalThis = c;
  vm.createContext(c); vm.runInContext(src + "\n;this.__lit=gntLit;this.__hid=gntHidden;this.__act=gntActive;", c);
  return { c, mem, calls, loc };
}
const ON = (id) => ({ btNight: { [id]: 1 } });

test("電腦降 2 級：只有這 4 場、只在夜戰版開著時；最低 1 級", () => {
  const E = load({ store: { btNight: { sanguo_11: 1, tang_4: 1, han_1: 1 } } });
  assert.equal(E.c.battleOddsCfg({}, CARDS.sanguo[0]).lv, 3);
  assert.equal(E.c.battleHoldCfg({}, CARDS.tang[0]).ai, 2);
  assert.equal(E.c.battleOddsCfg({}, CARDS.sui[0]).lv, 5, "七里井沒開夜戰版：照舊");
  assert.equal(E.c.battleHoldCfg({}, CARDS.han[0]).ai, 4, "不是夜戰的仗，存檔就算寫了也不降");
  const L = load({ store: { btNight: { sanguo_11: 1, tang_4: 1 } }, lv: 2, ai: 1 });
  assert.equal(L.c.battleOddsCfg({}, CARDS.sanguo[0]).lv, 1, "原本 2 級，降 2 也只到 1");
  assert.equal(L.c.battleHoldCfg({}, CARDS.tang[0]).ai, 1, "原本 1 級，不會變 0 或負的");
});

test("迷霧：標準開局，紅方看得到的只有炮隔子吃得到的兩匹黑馬，其他 14 顆黑子藏成黑影；紅子、九宮都看得到", () => {
  const E = load({ store: ON("sanguo_11"), hash: "#/journey/play" });
  E.mem.jPending = { id: "bt:sanguo:sanguo_11" };
  const H = E.c.__hid(C, START, "r");
  const vis = START.map((p, s) => (p && C.sideOf(p) === "b" && !H.includes(s) ? s : -1)).filter((s) => s >= 0);
  assert.deepEqual(vis.map((s) => START[s]), ["n", "n"], "看得到的黑子只有兩匹馬");
  assert.equal(H.length, 14);
  const L = E.c.__lit(C, START, "r"); for (const s of [66, 67, 68, 75, 76, 77, 84, 85, 86]) assert.ok(L.has(s), "九宮 " + s);
  const bd = E.c.Board(); bd.draw(START, { last: { f: H[0], t: H[0] } });
  const d = E.calls.draw.at(-1); assert.equal(d.b.filter((p) => p && C.sideOf(p) === "b").length, 2, "畫出來的黑子只剩 2 顆");
  assert.equal(d.b.filter((p) => p && C.sideOf(p) === "r").length, 16, "紅子全畫");
  assert.equal(d.o.last, null, "上一手落在暗處：不標");
  const g = bd.svg.children.find((x) => x.className === "gnt-sh"); assert.ok(g && g.children.length === 14, "14 顆黑影");
  assert.equal(g.attrs["aria-hidden"], "true");
  bd.draw(START, {}); assert.equal(bd.svg.children.filter((x) => x.className === "gnt-sh").length, 1, "重畫不疊兩層");
  assert.equal(START.filter(Boolean).length, 32, "對局用的盤面沒被改");
});

test("什麼時候有迷霧：讓子＝對局頁而且 jPending 是開著夜戰版的那一場；守城＝停在那一場；其他時候照常畫", async () => {
  const cnt = (E) => { const bd = E.c.Board(); bd.draw(START, {}); return E.calls.draw.at(-1).b.filter(Boolean).length };
  { const E = load({ store: { ...ON("sanguo_11"), jPending: { id: "bt:sanguo:sanguo_11" } }, hash: "#/journey/play" }); assert.equal(cnt(E), 18) }
  { const E = load({ store: { jPending: { id: "bt:sanguo:sanguo_11" } }, hash: "#/journey/play" }); assert.equal(cnt(E), 32, "夜戰版沒開") }
  { const E = load({ store: { ...ON("sanguo_11"), jPending: { id: "cpu:1" } }, hash: "#/journey/play" }); assert.equal(cnt(E), 32, "別的對局") }
  { const E = load({ store: { ...ON("sanguo_11"), jPending: { id: "bt:sanguo:sanguo_11" } }, hash: "#/cpu" }); assert.equal(cnt(E), 32, "不在對局頁") }
  { const E = load({ store: ON("tang_4"), hash: "#/battle/tang/0" }); E.c.battleHold(E.c.document.createElement("div"), "tang", 0, CARDS.tang[0], {}); assert.equal(cnt(E), 18, "守城停在這一場");
    E.loc.hash = "#/battle"; assert.equal(cnt(E), 32, "離開就沒有") }
});

test("讓子強制平面棋盤；原本的判斷照舊", () => {
  const E = load({ store: ON("sui_24") });
  assert.equal(E.c.bhtlFlat({ journey: "bt:sui:sui_24" }), true);
  assert.equal(E.c.bhtlFlat({ journey: "bt:sanguo:sanguo_11" }), false, "沒開夜戰版");
  assert.equal(E.c.bhtlFlat({ practice: 1 }), true, "原本的條件照舊");
  assert.equal(E.c.bhtlFlat({ journey: "cpu:1" }), false);
});

test("夜戰標記：讓子贏了、守城撐過才記；輸了、沒開夜戰版不記；原本的戰役印照舊呼叫", () => {
  { const E = load({ store: ON("sanguo_11") }); E.c.battleOddsEnd({ result: { w: "r" }, human: "r" }, { id: "bt:sanguo:sanguo_11" }); assert.ok(E.mem.btNightSeal.sanguo_11 > 0); assert.equal(E.calls.end, 1) }
  { const E = load({ store: ON("sanguo_11") }); E.c.battleOddsEnd({ result: { w: "b" }, human: "r" }, { id: "bt:sanguo:sanguo_11" }); assert.equal(E.mem.btNightSeal, undefined) }
  { const E = load({}); E.c.battleOddsEnd({ result: { w: "r" }, human: "r" }, { id: "bt:sanguo:sanguo_11" }); assert.equal(E.mem.btNightSeal, undefined, "沒開夜戰版") }
  { const E = load({ store: ON("ming_11"), hash: "#/battle/ming/0" }); E.c.battleHold(E.c.document.createElement("div"), "ming", 0, CARDS.ming[0], {}); E.c.battleMark("ming", 0, "hold:CP", {}); assert.ok(E.mem.btNightSeal.ming_11 > 0); assert.equal(E.calls.mark, 1) }
  { const E = load({ store: ON("ming_11"), hash: "#/battle/ming/0", markRes: null }); E.c.battleHold(E.c.document.createElement("div"), "ming", 0, CARDS.ming[0], {}); E.c.battleMark("ming", 0, "hold:CP", {}); assert.equal(E.mem.btNightSeal, undefined, "沒攻下不記") }
  { const E = load({ store: { ...ON("ming_11"), btNightSeal: { ming_11: 5 } } }); assert.ok(E.c.JOURNEY_KEYS.includes("m_btNight") && E.c.JOURNEY_KEYS.includes("m_btNightSeal") && E.c.JK.has("m_btNightSeal"), "跟旅程走") }
});

test("開關卡：只有這 4 場加在頁面最上面；按了切換、存檔、重畫；英文", () => {
  const E = load({ hash: "#/battle/tang/0" }), v = E.c.document.createElement("div");
  E.c.battleHold(v, "tang", 0, CARDS.tang[0], {}); assert.equal(E.calls.hold, 1);
  assert.equal(v.children.length, 1); assert.match(v.children[0].innerHTML, /夜戰版：關/);
  v.children[0]._tg.onclick(); assert.equal(E.mem.btNight.tang_4, 1); assert.equal(E.calls.route, 1);
  const v2 = E.c.document.createElement("div"); E.c.battleHold(v2, "tang", 0, CARDS.tang[0], {}); assert.match(v2.children[0].innerHTML, /夜戰版：開/);
  const v3 = E.c.document.createElement("div"); E.c.battleOdds(v3, "han", 0, CARDS.han[0], {}); assert.equal(v3.children.length, 0, "別的仗不加");
  const F = load({ en: true }), v4 = F.c.document.createElement("div"); F.c.battleOdds(v4, "sui", 0, CARDS.sui[0], {}); assert.match(v4.children[0].innerHTML, /Night battle/);
  assert.ok(HTML.indexOf("//#include m/07gnt-night.js") > HTML.indexOf("//#include m/07g-battle.js"), "m.html 在 07g 後面載入");
  assert.ok(HTML.indexOf("//#include m/07bhtl-tdlearn.js") < HTML.indexOf("//#include m/07gnt-night.js"), "bhtlFlat 先載入");
});

const MV = [{ cn: "炮二平五", by: "r", f: 70, t: 67 }, { cn: "砲3進7", by: "b", f: 19, t: 46 }, { cn: "馬二進三", by: "r", f: 79, t: 62 }];
test("文字不露出暗處的棋：夜戰中著法紀錄的電腦著法換成「暗處一步」、黑方應對開局名不秀；紅方的照舊；沒在打夜戰時原樣（#487 預驗）", () => {
  const night = (o = {}) => load({ store: { ...ON("sanguo_11"), jPending: { id: "bt:sanguo:sanguo_11" } }, hash: "#/journey/play", ...o });
  { const E = night(); E.c.renderStrip({}, MV, 2);
    assert.deepEqual(E.calls.strip[0].map((m) => m.cn), ["炮二平五", "暗處一步", "馬二進三"]);
    assert.equal(E.calls.strip[0][1].f, 19, "其他欄位照舊"); assert.equal(MV[1].cn, "砲3進7", "不改到對局用的原陣列");
    assert.equal(E.c.openingCue(MV.slice(0, 2)), null, "黑方應對不秀"); assert.deepEqual(E.c.openingCue(MV.slice(0, 1)), ["紅方開局", "中炮"], "紅方開局照秀") }
  { const E = night({ en: true }); E.c.renderStrip({}, MV, 2); assert.equal(E.calls.strip[0][1].cn, "A move in the dark") }
  { const E = night(); E.c.renderStrip({}, [{ cn: "炮二平五" }, { cn: "砲3進7" }], 1); assert.deepEqual(E.calls.strip[0].map((m) => m.cn), ["炮二平五", "暗處一步"], "沒有 by 照單雙數算") }
  { const E = load({ store: { jPending: { id: "bt:sanguo:sanguo_11" } }, hash: "#/journey/play" }); E.c.renderStrip({}, MV, 2);
    assert.deepEqual(E.calls.strip[0].map((m) => m.cn), ["炮二平五", "砲3進7", "馬二進三"], "夜戰版沒開"); assert.deepEqual(E.c.openingCue(MV.slice(0, 2)), ["黑方應對", "卒底炮"]) }
  { const E = load({ store: { ...ON("sanguo_11"), jPending: { id: "bt:sanguo:sanguo_11" } }, hash: "#/cpu" }); E.c.renderStrip({}, MV, 2); assert.equal(E.calls.strip[0][1].cn, "砲3進7", "不在對局頁") }
});

test("改壞驗證：拿掉藏子、九宮不算、讓子不鎖平面、降級改成 0、著法不遮、黑方開局名照秀，對應檢查都要紅；原版當對照組要綠", () => {
  const bad = {
    hide: SRC.replace("for(const s of H)nb[s]=null;", ""),
    palace: SRC.replace("for(const r of rows)for(const c of[3,4,5])L.add(r*9+c);", ""),
    flat: SRC.replace("return gntOn(typeof battleCard===\"function\"?battleCard(J.k,J.i):null)", "return false"),
    lv: SRC.replace("lv:Math.max(1,(+r.lv||1)-2)", "lv:+r.lv||1"),
    strip: SRC.replace("if(Array.isArray(moves)&&gntActive())moves=", "if(0)moves="),
    cue: SRC.replace("moves.length>=2&&gntActive()?null:r", "false?null:r"),
  };
  for (const [k, s] of Object.entries(bad)) { assert.notEqual(s, SRC, k + "：改壞有套上"); console.log("改壞：" + k) }
  const fog = (src) => { const E = load({ store: { ...ON("sanguo_11"), jPending: { id: "bt:sanguo:sanguo_11" } }, hash: "#/journey/play" }, src); const bd = E.c.Board(); bd.draw(START, {}); return E.calls.draw.at(-1).b.filter(Boolean).length };
  assert.equal(fog(SRC), 18); assert.equal(fog(bad.hide), 32, "hide：不藏子會被抓到");
  { const E = load({}, bad.palace); const L = E.c.__lit(C, START, "r"); assert.ok(![66, 68, 75, 77].every((s) => L.has(s)), "palace：九宮空格不亮會被抓到") }
  assert.equal(load({ store: ON("sui_24") }, bad.flat).c.bhtlFlat({ journey: "bt:sui:sui_24" }), false, "flat：不鎖平面會被抓到");
  const nt = (src) => load({ store: { ...ON("sanguo_11"), jPending: { id: "bt:sanguo:sanguo_11" } }, hash: "#/journey/play" }, src);
  { const E = nt(SRC); E.c.renderStrip({}, MV, 2); assert.equal(E.calls.strip[0][1].cn, "暗處一步", "對照組") }
  { const E = nt(bad.strip); E.c.renderStrip({}, MV, 2); assert.equal(E.calls.strip[0][1].cn, "砲3進7", "strip：不遮著法會被抓到") }
  assert.equal(nt(SRC).c.openingCue(MV.slice(0, 2)), null, "對照組"); assert.deepEqual(nt(bad.cue).c.openingCue(MV.slice(0, 2)), ["黑方應對", "卒底炮"], "cue：秀黑方開局名會被抓到");
  assert.equal(load({ store: ON("sanguo_11") }, bad.lv).c.battleOddsCfg({}, CARDS.sanguo[0]).lv, 5, "lv：不降級會被抓到");
});
