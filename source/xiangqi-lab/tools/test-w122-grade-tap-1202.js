/* W122（12/2）：評等教學在手機直向永遠不主動出現。根因：W121-5 之後 tmxFirst 傳 TMX_AV（棋盤、狀態列、工具列不能蓋），
   直向對局頁著法條夾在狀態列和工具列中間，上下的空隙都比泡泡矮，兩邊都蓋到就不跳；而點評等字那條路只講白話、不補教學的兩句，也不記 tmxSeen。
   開發者 11/25 選「第一次點評等時出現」：不主動跳，第一次點評等字時出現一次完整說明，之後照現在。
   vm 跑真的 01-board.js tmxBub、tmxTap、tmxFirst 和點擊監聽。用法 node --test xiangqi-lab/tools/test-w122-grade-tap-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/01-board.js"), "utf8").replace(/\r\n/g, "\n");
const HINT = "著法條上的評等字，點一下可以再看說明", PW = "不是盤上棋子的數目";
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
/* 375×812 是 W121 真人視角截圖量的座標；另外兩種照同一套 CSS 推估：棋盤寬＝畫面寬－16（平板最多 860），直向放不下時棋盤自己縮，著法條底貼著工具列 */
const LAY = {
  "375x812": { w: 375, h: 812, bbox: [133, 527], stat: [585, 615], strip: [645, 688], acts: [733, 812] },
  "412x915": { w: 412, h: 915, bbox: [133, 568], stat: [626, 656], strip: [686, 729], acts: [836, 915] },
  "820x1180": { w: 820, h: 1180, bbox: [133, 940], stat: [998, 1028], strip: [1058, 1101], acts: [1101, 1180] }
};
const rc = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t });
/* 泡泡的高度照字數估：內文寬 273，14.5px 字每行約 18 個中文字（英文 0.55 個），small 12px 每行 22 個 */
const wid = (s) => [...s].reduce((a, ch) => a + (ch.charCodeAt(0) < 0x2000 ? 0.55 : 1), 0);
function bubH(html) {
  const m = html.match(/<small>([\s\S]*?)<\/small>/), main = html.replace(/<small>[\s\S]*<\/small>/, ""), L = (t, n) => t.split("<br>").reduce((a, x) => a + (x ? Math.ceil(wid(x) / n) : 0), 0);
  return L(main, 18) * 23.2 + (m ? L(m[1], 22) * 19.2 + 3 : 0) + 21;
}
function rig(src, o = {}) {
  const y = LAY[o.lay || "375x812"], db = { ...(o.db || {}) }, bubs = [], lis = {}; let clk = 1e7;
  const el = (r, x = {}) => { const e = { getBoundingClientRect: () => r, isConnected: true, offsetParent: {}, contains: (q) => q === e, dataset: {}, ...x }; return e };
  const strip = el(rc(0, y.strip[0], y.w, y.strip[1])), E = { "#stat": el(rc(0, y.stat[0], y.w, y.stat[1])), "#bbox": el(rc(8, y.bbox[0], y.w - 8, y.bbox[1])), "#acts": el(rc(0, y.acts[0], y.w, y.acts[1])) };
  const mkq = (g, d = {}) => { const q = el(rc(60, y.strip[0] + 10, 84, y.strip[1] - 10), { dataset: { tq: g, ...d } }); q.closest = (s) => (s.includes(".q[data-tq]") ? q : null); return q };
  const qs = [];
  Object.assign(strip, { querySelector: () => null, lastElementChild: null, querySelectorAll: () => qs });
  const c = {
    innerWidth: y.w, innerHeight: y.h, Date: { now: () => (clk += 5000) }, setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, removeEventListener() {}, vibrate() {}, isFinite, esc: (s) => String(s),
    store: { get: (k, d) => (k in db ? JSON.parse(JSON.stringify(db[k])) : d), set: (k, v) => { db[k] = JSON.parse(JSON.stringify(v)) } },
    pawnAbout: () => "約 2 個兵", pawnN: () => "2", evLink: () => "", i18nLang: () => (o.en ? "en" : "zh"), i18nText: () => null,
    document: {
      body: { append: (b) => { b.isConnected = true; bubs.push(b) } }, addEventListener: (n, f) => { (lis[n] = lis[n] || []).push(f) }, querySelector: () => null,
      querySelectorAll: (s) => (s === ".tmx-bub" ? [] : s.split(",").map((k) => E[k.trim()]).filter(Boolean)),
      createElement: () => { const b = { cls: [], dataset: {}, style: { setProperty() {} }, isConnected: false, offsetWidth: 300, setAttribute() {}, remove() { b.isConnected = false }, get offsetHeight() { return bubH(b.innerHTML) } }; b.classList = { add: (...a) => b.cls.push(...a) }; return b }
    }
  };
  vm.createContext(c);
  vm.runInContext(cut(src, "const TMX_QS=", "/* 包住 renderStrip") + cut(src, "const TMX_AV=", "/* ChatGPT 評審 11/11（失著") + cut(src, 'document.addEventListener("click",e=>{const t=e.target;if(!t||!t.closest)return;\n  const q=t.closest(".chip .q', "/* ③ 記譜提示：畫面上") + ";this.tmxFirst=tmxFirst", c);
  const up = () => bubs.filter((b) => b.isConnected);
  return { db, y, bubs, up, mkq, first: (...q) => { qs.length = 0; qs.push(...q); c.tmxFirst(strip) },
    tap: (q) => { const n = bubs.length; lis.click[0]({ target: q, preventDefault() {}, stopPropagation() {} }); return bubs.length > n ? bubs[bubs.length - 1] : null } };
}
test("根因：375×812 直向，自己跳的說明上下都會蓋到 → 不跳，也沒記看過", () => {
  const R = rig(SRC); R.first(R.mkq("正著")); assert.equal(R.bubs.length, 1, "有試著放"); assert.equal(R.up().length, 0); assert.equal(R.db.tmxSeen, undefined);
});
test("對照：同一套假畫面，空間夠（412×915 短說明）時照舊自己跳", () => {
  const R = rig(SRC, { lay: "412x915" }); R.first(R.mkq("正著")); assert.equal(R.up().length, 1); assert.deepEqual(R.db.tmxSeen, ["正著"]);
});
test("第一次點評等字：出現完整說明（白話＋「點一下可以再看說明」），記 tmxSeen", () => {
  for (const lay of Object.keys(LAY)) {
    const R = rig(SRC, { lay }), b = R.tap(R.mkq("正著"));
    assert.ok(b.isConnected); assert.ok(b.innerHTML.includes("「正著」＝")); assert.ok(b.innerHTML.includes("<small>" + HINT + "</small>"), lay); assert.deepEqual(R.db.tmxSeen, ["正著"]);
  }
});
test("之後照現在：第二次點同一個字、點別的字，只講白話，不再補那一句", () => {
  const R = rig(SRC); R.tap(R.mkq("正著"));
  for (const g of ["正著", "穩著", "妙著"]) { const b = R.tap(R.mkq(g)); assert.ok(b.innerHTML.startsWith("「" + g + "」＝")); assert.ok(!b.innerHTML.includes("<small>"), g) }
});
test("自己跳出來過的（大畫面、以前的版本）：點的時候照現在，不再補", () => {
  const R = rig(SRC, { db: { tmxSeen: ["穩著"], tmxPw: true } }), b = R.tap(R.mkq("失著", { tl: "200" })); assert.ok(!b.innerHTML.includes("<small>"));
});
test("第一次講到「約幾個兵」補一句不是棋子數（沿用 tmxPw），只補一次", () => {
  const R = rig(SRC); R.tap(R.mkq("正著"));
  const b = R.tap(R.mkq("失著", { tl: "200" })); assert.ok(b.innerHTML.includes(PW)); assert.ok(!b.innerHTML.includes(HINT)); assert.equal(R.db.tmxPw, true);
  assert.ok(!R.tap(R.mkq("敗著", { tl: "500" })).innerHTML.includes(PW));
  const Q = rig(SRC), d = Q.tap(Q.mkq("失著", { tl: "200", tr: "這手讓對方下一手可以吃你的車" }));
  assert.ok(d.innerHTML.includes(PW) && d.innerHTML.includes(HINT) && d.innerHTML.includes("⚠ 這手讓"), "第一次就點到失著：全部一次講完");
});
test("點過的字，之後畫面放得下也不會再自己跳一次", () => {
  const R = rig(SRC, { lay: "412x915" }); R.tap(R.mkq("正著")).remove();
  const n = R.bubs.length; R.first(R.mkq("正著")); assert.equal(R.bubs.length, n);
});
test("英文版：完整說明是英文、沒有中文；第二次照現在", () => {
  const R = rig(SRC, { en: true }), b = R.tap(R.mkq("失著", { tl: "200" }));
  assert.match(b.innerHTML, /Tap a rating word on the move bar to see its explanation/); assert.match(b.innerHTML, /not the number of pieces on the board/);
  assert.ok(!/[一-鿿]/.test(b.innerHTML.replace("失著", "")), b.innerHTML);
  assert.ok(!R.tap(R.mkq("失著", { tl: "200" })).innerHTML.includes("<small>"));
});
test("位置：三種直向版面，最長的完整說明都在畫面裡，不蓋狀態列、著法條、工具列按鈕", () => {
  for (const lay of Object.keys(LAY)) for (const en of [false, true]) {
    const R = rig(SRC, { lay, en }), b = R.tap(R.mkq("失著", { tl: "200", tr: en ? "This move lets the opponent capture your Chariot next move (R8+3)" : "這手讓對方下一手可以吃你的車（車8進3）" })), t = parseFloat(b.style.top), h = b.offsetHeight, x = parseFloat(b.style.left);
    const hit = ([a, z]) => t < z && t + h > a;
    assert.ok(t >= 8 && t + h <= R.y.h - 8, lay); assert.ok(x >= 8 && x + 300 <= R.y.w - 8, lay);
    assert.ok(!hit(R.y.stat) && !hit(R.y.strip) && !hit(R.y.acts), lay + " 泡泡 " + t + "～" + (t + h));
  }
});
test("改壞驗證：不補、每次都補、不記 tmxSeen，都會被抓到", () => {
  const mut = (a, b) => { const s = SRC.replace(a, b); assert.notEqual(s, SRC, "找不到 " + a); return s };
  const one = (s) => { const R = rig(s); const a = R.tap(R.mkq("正著")).innerHTML, b = R.tap(R.mkq("穩著")).innerHTML; return [a.includes(HINT), b.includes(HINT), (R.db.tmxSeen || []).length] };
  assert.deepEqual(one(SRC), [true, false, 2]);
  assert.notDeepEqual(one(mut("full=!seen.length", "full=false")), [true, false, 2]);
  assert.notDeepEqual(one(mut("full=!seen.length", "full=true")), [true, false, 2]);
  assert.notDeepEqual(one(mut("if(!seen.includes(g)){seen.push(g)", "if(false){seen.push(g)")), [true, false, 2]);
});
