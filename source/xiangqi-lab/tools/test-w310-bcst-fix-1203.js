/* W310＋W311（12/2 Windows Claude 2 預驗 #403 W168 發現的兩個 P3）：
   W310：3D「走進青石園」入園畫面（park3d 封面）還在時，冠名名牌浮在入園圖上、蓋到標題字 → 封面在就藏 #bcstOv（看 <html> 的 pk-veil，也直接看 #bbox 裡 .park3d 的封面那一層）。
   W311：名牌組合一變（走子、吃子）就 innerHTML 整個重建，新元素從 translate(0,0) 帶 0.28 秒 transition 從左上角飛進來 → 照冠名的子對上原本的元素，只增刪變動的；新建的先關 transition，放好位置的下一幀才打開。
   用真的 core.js、data/canju/battles2.json 跑 m/07g2-bcst.js，DOM 用下面的小假物件（只做 bcstFrame 用到的部分）；最後一個測試把修正改回去，要紅。
   用法 node --test xiangqi-lab/tools/test-w310-bcst-fix-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "..");
const SITE = [path.join(__dirname, "..", "site"), ROOT].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json"))) || ROOT;
const CORE = [path.join(__dirname, "..", "site", "core.js"), path.join(ROOT, "core.js")].find((f) => fs.existsSync(f));
const XQ = require(CORE), B = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "battles2.json"), "utf8"));
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07g2-bcst.js"), "utf8").replace(/\r\n/g, "\n");
const CARDS = Object.values(B.eras).flat(), card = (id) => CARDS.find((c) => c.id === id);
const sq = (s) => XQ.parseSq(s);

/* ---- 小假 DOM ---- */
class CL { constructor() { this.s = new Set() } add(c) { this.s.add(c) } remove(c) { this.s.delete(c) } contains(c) { return this.s.has(c) } toggle(c, on) { if (on === undefined ? !this.s.has(c) : on) this.s.add(c); else this.s.delete(c) } }
class El {
  constructor(tag) { this.tag = tag; this.children = []; this.parentElement = null; this.style = {}; this.dataset = {}; this.className = ""; this.textContent = ""; this.id = ""; this.classList = new CL(); this.rect = null; this.root = false }
  append(c) { if (c.parentElement) c.remove(); c.parentElement = this; this.children.push(c) }
  remove() { const p = this.parentElement; if (p) { p.children.splice(p.children.indexOf(this), 1); this.parentElement = null } }
  setAttribute() {}
  get isConnected() { let n = this; while (n) { if (n.root) return true; n = n.parentElement } return false }
  matches(sel) { return sel.split(",").some((s) => { s = s.trim(); return s[0] === "." ? (this.className.split(/\s+/).includes(s.slice(1)) || this.classList.contains(s.slice(1))) : this.tag === s }) }
  querySelector(sel) { for (const c of this.children) { if (c.matches(sel)) return c; const r = c.querySelector(sel); if (r) return r } return null }
  getBoundingClientRect() { return this.rect || { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } }
}
function load(src, o = {}) {
  const said = [], mem = {}, body = new El("body"), head = new El("head");
  body.root = head.root = true;
  const byId = (id) => { const walk = (n) => { if (n.id === id) return n; for (const c of n.children) { const r = walk(c); if (r) return r } return null }; return walk(body) || walk(head) };
  const html = { lang: o.lang || "zh-Hant", classList: new CL() };
  const doc = { documentElement: html, body, head, getElementById: byId, createElement: (t) => new El(t) };
  /* 對局頁：#bbox 裡一張 2D 棋盤（svg 560×620 原尺寸）；3D 時另外放一座 .park3d */
  const bb = new El("div"); bb.id = "bbox"; body.append(bb);
  const svg = new El("svg"); svg.rect = { left: 0, top: 0, right: 560, bottom: 620, width: 560, height: 620 }; bb.append(svg);
  const x = vm.createContext({
    window: { XQCore: XQ }, console, Object, Array, JSON, Math, String, Map, setTimeout: (f) => f(),
    document: doc, location: { hash: o.hash || "#/journey/play" }, toast: (t) => said.push(t), esc: (s) => String(s),
    requestAnimationFrame: () => 1, cancelAnimationFrame: () => {},
    store: { get: (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d, set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    battleCardJ: (j) => card(String(j).split(":")[2]) || null,
    lvWatch: () => "lw", battleHold: () => "bh", battleHoldOutro: () => "城守住了！"
  });
  vm.runInContext(src || SRC, x);
  Object.assign(x, { said, mem, html, bb, svg, x: (js) => vm.runInContext(js, x), ov: () => byId("bcstOv") });
  /* 3D：建一座 .park3d（封面 veil 是它底下含標題的那一層），PARK 指過去 */
  x.park = (veilCls) => {
    const pk = new El("div"); pk.className = "park3d"; pk.rect = { left: 0, top: 0, right: 2000, bottom: 2000, width: 2000, height: 2000 }; bb.append(pk);
    let veil = null; if (veilCls) { veil = new El("div"); const t = new El("div"); t.className = veilCls; veil.append(t); pk.append(veil) }
    x.PARK = { host: bb, v: { el: pk, screenOf: (q) => ({ x: 100 + (q % 9) * 60, y: 100 + ((q / 9) | 0) * 60 }) } };
    return { pk, veil };
  };
  return x;
}
const startOf = (c, rm) => { const b = XQ.parseFen(XQ.START); for (const q of rm) b[sq(q)] = null; return XQ.fen(b, "r").split(" ")[0] };
const odds = (moves, o = {}) => ({ id: o.id || "g1", journey: "bt:tang:tang_1", human: "r", start: startOf(card("tang_1"), o.rm || ["b0", "h0"]), moves, result: null });
const els = (x) => x.ov().children.slice();
const tf = (x, q) => { const g = x.bcstPlace(x.bcstXY(q), 60, false); return `translate(${g.x}px,${g.y}px) translate(-50%,${g.ay})` };
const m1 = { f: sq("a0"), t: sq("a8") }, m2 = { f: sq("a9"), t: sq("a8") };   /* 紅俥（尉遲敬德）走到 a8；黑車（王琬）吃掉它 */

/* ---- W311 ---- */
function w311(x) {
  x.lvWatch(odds([])); x.bcstFrame();
  const E0 = els(x); assert.equal(E0.length, 7, "虎牢七個名牌");
  for (const el of E0) {
    assert.equal(el.style.transition, "none", "新建的名牌第一次放位置時不帶 transition（不會從左上角滑過來）");
    assert.equal(el.style.transform, tf(x, +el.dataset.sq), "第一幀就在定位");
  }
  x.bcstFrame(); for (const el of els(x)) assert.equal(el.style.transition, "", "下一幀打開 transition（之後走子照舊滑動）");
  /* 走子（沒吃）：元素原封不動，只改格子 */
  x.lvWatch(odds([m1])); x.bcstFrame(); const E1 = els(x);
  assert.equal(E1.length, 7); for (const el of E0) assert.ok(E1.includes(el), "走子不重建：" + el.dataset.id);
  const yc = E1.find((el) => el.dataset.id === "a0"); assert.equal(+yc.dataset.sq, m1.t, "尉遲敬德的名牌跟著俥到 a8"); assert.equal(yc.style.transform, tf(x, m1.t));
  for (const el of E1) assert.equal(el.style.transition, "", "搬家的名牌照舊滑過去");
  /* 吃子：只拿掉被吃的那一個，其他元素不動、不新建 */
  x.lvWatch(odds([m1, m2])); x.bcstFrame(); const E2 = els(x);
  assert.equal(E2.length, 6); assert.ok(!E2.includes(yc), "尉遲敬德被吃：名牌拿掉");
  for (const el of E2) { assert.ok(E0.includes(el), "吃子不重建：" + el.dataset.id); assert.equal(el.style.transition, "") }
  assert.equal(+E2.find((el) => el.dataset.id === "a9").dataset.sq, m2.t, "王琬的名牌到 a8");
  /* 悔棋：被吃的子回來＝新建一個，第一幀就在定位、不帶 transition */
  x.lvWatch(odds([m1])); x.bcstFrame(); const E3 = els(x), nw = E3.find((el) => el.dataset.id === "a0");
  assert.equal(E3.length, 7); assert.ok(nw && !E0.includes(nw));
  assert.equal(nw.style.transition, "none", "回來的名牌不從左上角飛進來"); assert.equal(nw.style.transform, tf(x, m1.t));
  for (const el of E3) if (el !== nw) assert.equal(el.style.transition, "");
  x.bcstFrame(); assert.equal(nw.style.transition, "");
  assert.equal(nw.textContent, "尉遲敬德"); assert.equal(nw.className, "bcst r");
}
test("W311：新名牌第一幀就在定位、不帶 transition；走子、吃子不重建原本的名牌", () => w311(load()));

test("W311：切英文介面，名牌換英文字（同一個元素）", () => {
  const x = load(); x.lvWatch(odds([])); x.bcstFrame(); const E = els(x);
  x.html.lang = "en"; x.bcstFrame(); assert.deepEqual(els(x), E); assert.equal(E.find((el) => el.dataset.id === "e0").textContent, "Li Shimin");
});

/* ---- W310 ---- */
function w310(x) {
  x.lvWatch(odds([])); x.bcstFrame(); assert.equal(x.ov().style.visibility, "", "2D：名牌看得到");
  const { veil } = x.park("gt-t");   /* 「走進青石園」入口圖封面；pk-veil 不在（預驗看到的情況） */
  x.bcstFrame(); assert.equal(x.x("bcst3d()"), true); assert.equal(x.ov().style.visibility, "hidden", "封面還在：藏名牌（沒有 pk-veil 也要藏）");
  veil.style.opacity = "0"; x.bcstFrame(); assert.equal(x.ov().style.visibility, "", "封面淡出：名牌出來");
  veil.remove(); x.bcstFrame(); assert.equal(x.ov().style.visibility, "");
  x.html.classList.add("pk-veil"); x.bcstFrame(); assert.equal(x.ov().style.visibility, "hidden", "pk-veil 在也藏");
  x.html.classList.remove("pk-veil"); x.bcstFrame(); assert.equal(x.ov().style.visibility, "");
}
test("W310：3D 入園封面（入口圖、擂台、小帥走路）還在就藏名牌；封面淡出、拿掉就出來；pk-veil 照舊有效", () => {
  w310(load());
  for (const c of ["ag-t", "xw-t"]) { const x = load(); x.lvWatch(odds([])); x.park(c); x.bcstFrame(); assert.equal(x.ov().style.visibility, "hidden", c) }
  const y = load(); y.lvWatch(odds([])); const { pk } = y.park("gt-t"); pk.style.display = "none"; delete y.PARK;   /* 切回平面棋盤：園子藏起來，封面看不到，名牌照常 */
  y.bcstFrame(); assert.equal(y.ov().style.visibility, "");
  const z = load(); z.lvWatch(odds([])); z.park(null); z.bcstFrame(); assert.equal(z.ov().style.visibility, "", "沒封面的園子照常顯示");
});

test("〔原始碼〕CSS 的 .pk-veil 規則留著；bcstFrame 不再用 innerHTML 重建名牌；同一行沒有 // 註解", () => {
  assert.ok(SRC.includes(".pk-veil #bcstOv{visibility:hidden}"));
  const i0 = SRC.indexOf("function bcstFrame("), fr = SRC.slice(i0, SRC.indexOf("BCST_RAF=requestAnimationFrame(bcstFrame)}", i0));
  assert.ok(fr.length > 0 && !fr.includes("innerHTML"));
  assert.ok(!/^\s*\/\/(?!#include)/m.test(SRC.split("\n").filter((l) => !/^\s*\/\//.test(l)).join("\n")));
});

test("改壞驗證：W311、W310 的修正改回去，測試要紅", () => {
  const bad = (a, b) => { assert.equal(SRC.split(a).length, 2, "改壞點要剛好一處：" + a); return SRC.replace(a, () => b) };
  const fails = (src, fn) => { try { fn(load(src)); return false } catch (e) { return true } };
  assert.equal(fails(SRC, w311), false); assert.equal(fails(SRC, w310), false);
  assert.ok(fails(bad('el.style.transition="none";el._bcstNew=1;', ""), w311), "改壞：新建名牌帶 transition（從左上角飛進來）");
  assert.ok(fails(bad("let el=have.get(x.q);", "let el=null;"), w311), "改壞：每次都重建");
  assert.ok(fails(bad("if(el._bcstNew&&++el._bcstNew>2){el._bcstNew=0;el.style.transition=\"\"}", ""), w311), "改壞：transition 一直關著（走子不滑）");
  assert.ok(fails(bad('o.style.visibility=bcstVeil()?"hidden":"";', ""), w310), "改壞：封面在也不藏");
  assert.ok(fails(bad('for(const c of Array.from(p.children))if(c.querySelector&&c.querySelector(".gt-t,.ag-t,.xw-t"))return c.style.opacity!=="0";return false', "return false"), w310), "改壞：只看 pk-veil（預驗看到的狀況）");
});
