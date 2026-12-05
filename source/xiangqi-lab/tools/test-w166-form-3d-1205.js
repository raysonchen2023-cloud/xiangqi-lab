// W166 第 4 期（規格 source/specs/W166-W176_門派陣法連線與實戰絕學_規格.md 第 5、7、9 節）：3D 棋盤（park3d.js）的陣法連線 fm3Sync。
// 從 src/park3d.js 切出 fm3Sync 那一段（let FM3 起、function draw 前），用假的 THREE 物件在 vm 裡跑：
// 帶子、金環的數量與位置（跟棋子同一套 pos()、棋盤面 TOP 上方）、只在內容變了才重建、擺成淡入／斷開裂開淡出後拿掉、減少動態、色弱模式；
// 並確認 draw() 在翻盤更新之後呼叫 fm3Sync(o.form)；最後把關鍵處改壞，確認測試抓得到。
// 用法 node source/run-tests.js test-w166-form-3d-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "../src/park3d.js"), "utf8").replace(/\r\n/g, "\n");
const A = SRC.indexOf("    let FM3=null,FM3K=\"\";"), B = SRC.indexOf("    function draw(board,o,ex){o=o||{};ex=ex||{};drawn=true;");
const PART = SRC.slice(A, B);
/* 假的 THREE：只記下建了什麼 */
function mkT(log) {
  class O { constructor() { this.children = []; this.position = { set: (x, y, z) => { this.p = [x, y, z] } }; this.rotation = { x: 0, y: 0 }; this.userData = {} }
    add(c) { this.children.push(c); c.parent = this } traverse(f) { f(this); for (const c of this.children) c.traverse(f) } }
  class Mesh extends O { constructor(g, m) { super(); this.geometry = g; this.material = m } }
  const geo = (k) => class { constructor(...a) { this.k = k; this.a = a; log.geo++ } dispose() { log.free++ } };
  return { Group: O, Mesh, PlaneGeometry: geo("plane"), RingGeometry: geo("ring"),
    MeshBasicMaterial: class { constructor(o) { Object.assign(this, o) } dispose() {} }, DoubleSide: 2, AdditiveBlending: 2 };
}
function mk(src, opt) {
  opt = opt || {};
  const log = { geo: 0, free: 0 }, sc = { kids: [], add(g) { this.kids.push(g) }, remove(g) { this.kids = this.kids.filter((x) => x !== g) } };
  const ctx = vm.createContext({ T: mkT(log), sc, TOP: 0.56, GS: opt.GS || 1, flip: !!opt.flip, LOOK: opt.cb ? { cb: true } : null, RDM: !!opt.rm, anims: [], PI: Math.PI, Math, JSON, Set, Date, Array,
    pos: (i) => { const c = i % 9, r = (i / 9) | 0; return opt.flip ? [(4 - c), (4.5 - r)] : [(c - 4), (r - 4.5)] } });
  vm.runInContext(src + "\nthis.API={fm3Sync,get:()=>FM3};", ctx);
  return { A: ctx.API, ctx, sc, log };
}
const at = (u) => (9 - (+u[1])) * 9 + "abcdefghi".indexOf(u[0]);
const LINKS = [[at("e2"), at("e3")], [at("e2"), at("g2")]];
const meshes = (g, k) => { const r = []; g.traverse((x) => { if (x.geometry && x.geometry.k === k) r.push(x) }); return r };

test("切得出 fm3Sync 那一段；draw() 在翻盤更新之後呼叫 fm3Sync(o.form)", () => {
  assert.ok(A > 0 && B > A, "park3d.js 要有 FM3 那段、而且在 draw 前面");
  const i = SRC.indexOf("if(nf!==flip){flip=nf;prevB=null}try{fm3Sync(o.form)}catch(e){}");
  assert.ok(i > B, "draw() 裡翻盤更新完才呼叫 fm3Sync（位置才會跟著翻）");
});

test("擺成：每條連線兩層帶子（光暈＋實線）、每顆子一圈金環，鋪在棋盤面上方，位置跟棋子同一套 pos()", () => {
  const E = mk(PART); E.A.fm3Sync({ links: LINKS, ev: "form", at: Date.now() });
  const g = E.A.get(); assert.ok(g && E.sc.kids.includes(g));
  assert.equal(meshes(g, "plane").length, 4); assert.equal(meshes(g, "ring").length, 3, "e2、e3、g2 三顆子");
  for (const m of meshes(g, "plane").concat(meshes(g, "ring"))) { assert.ok(m.parent.p[1] > 0.56 && m.parent.p[1] < 0.6, "高度在棋盤面上方一點點"); assert.equal(m.material.depthWrite, false) }
  const rg = meshes(g, "ring").map((m) => m.parent.p.slice(0, 1).concat(m.parent.p[2]).join(",")).sort();
  assert.deepEqual(rg, [[0, 1.5], [0, 2.5], [2, 2.5]].map((x) => x.join(",")).sort(), "金環在 e3（z=1.5）、e2、g2（z=2.5；紅方視角、第 0 列＝黑方底線）");
  assert.equal(E.ctx.anims.length, 1, "擺成淡入一段動畫"); assert.equal(E.ctx.anims[0].d, 0.6); assert.equal(E.ctx.anims[0].rt, true);
  E.ctx.anims[0].f(0.5); assert.ok(Math.abs(meshes(g, "plane")[1].material.opacity - 0.475) < 1e-9, "淡入一半＝原本透明度的一半");
});

test("只在連線、翻盤、格距、色弱改變時才重建；同一個狀態重畫不重建", () => {
  const E = mk(PART), f = { links: LINKS, ev: "form", at: 1 };
  E.A.fm3Sync(f); const g1 = E.A.get(), n = E.log.geo;
  E.A.fm3Sync(f); E.A.fm3Sync(JSON.parse(JSON.stringify(f)));
  assert.equal(E.A.get(), g1); assert.equal(E.log.geo, n, "同一個狀態不重建");
  E.ctx.flip = true; E.A.fm3Sync(f); assert.notEqual(E.A.get(), g1, "翻盤要重建"); assert.ok(!E.sc.kids.includes(g1), "舊的要從場景拿掉"); assert.ok(E.log.free > 0, "舊的幾何要釋放");
  const g2 = E.A.get(); E.ctx.GS = 1.6; E.A.fm3Sync(f); assert.notEqual(E.A.get(), g2, "格距（黑洞巨盤）變了要重建");
  E.A.fm3Sync(null); assert.equal(E.A.get(), null); assert.equal(E.sc.kids.length, 0, "沒有陣型就整組拿掉");
});

test("斷開：帶子從中間裂成兩段、.4 秒淡出後從場景拿掉；自己走開（fade）整條淡出", () => {
  const E = mk(PART); E.A.fm3Sync({ links: LINKS, ev: "break", at: Date.now() });
  const g = E.A.get(); assert.equal(meshes(g, "plane").length, 8, "每條線裂兩段 × 兩層");
  const a = E.ctx.anims[0]; assert.equal(a.d, 0.4); a.f(0); assert.equal(meshes(g, "plane")[1].material.opacity, 0.95); a.f(1); assert.equal(meshes(g, "plane")[1].material.opacity, 0);
  a.end(); assert.equal(E.A.get(), null); assert.ok(!E.sc.kids.includes(g));
  const F = mk(PART); F.A.fm3Sync({ links: LINKS, ev: "fade", at: Date.now() }); assert.equal(meshes(F.A.get(), "plane").length, 4, "淡出不裂開");
});

test("減少動態：不放動畫，擺成直接出現、斷開直接拿掉；悔棋、接續（at=0）也不放動畫", () => {
  const E = mk(PART, { rm: true }); E.A.fm3Sync({ links: LINKS, ev: "form", at: Date.now() });
  assert.equal(E.ctx.anims.length, 0); assert.equal(meshes(E.A.get(), "plane")[1].material.opacity, 0.95);
  E.A.fm3Sync({ links: LINKS, ev: "break", at: Date.now() }); assert.equal(E.ctx.anims.length, 0); assert.equal(E.A.get(), null); assert.equal(E.sc.kids.length, 0);
  const n = E.log.geo; E.A.fm3Sync({ links: LINKS, ev: "break", at: Date.now() - 0 }); /* 同一個時間點 key 不同才會重建；這裡只確認不會留東西 */ assert.equal(E.sc.kids.length, 0);
  const F = mk(PART); F.A.fm3Sync({ links: LINKS, ev: "form", at: 0 }); assert.equal(F.ctx.anims.length, 0, "at=0 直接出現"); assert.ok(n >= 0);
});

test("色弱模式（LOOK.cb）換成黃色；黑洞巨盤（GS=1.6）帶子、金環跟著放大", () => {
  const a = mk(PART), b = mk(PART, { cb: true }), c = mk(PART, { GS: 1.6 });
  for (const E of [a, b, c]) E.A.fm3Sync({ links: LINKS, ev: "form", at: 0 });
  assert.notEqual(meshes(b.A.get(), "plane")[1].material.color, meshes(a.A.get(), "plane")[1].material.color);
  assert.ok(Math.abs(meshes(c.A.get(), "ring")[0].geometry.a[0] - 0.5 * 1.6) < 1e-9);
});

test("改壞驗證：把關鍵處改壞，上面的情境要變結果", () => {
  const MUTS = [
    ["每次都重建", "if(k===FM3K)return;", "", (E) => { const f = { links: LINKS, ev: "form", at: 1 }; E.A.fm3Sync(f); const g = E.A.get(); E.A.fm3Sync(f); return E.A.get() !== g }],
    ["斷開完不拿掉", "end:()=>{if(out&&FM3===g){FM3=null;fm3Free(g)}}", "end:()=>{}", (E) => { E.A.fm3Sync({ links: LINKS, ev: "break", at: Date.now() }); E.ctx.anims[0].end(); return E.sc.kids.length > 0 }],
    ["不管減少動態", "if(RDM||t0>=d)", "if(t0>=d)", (E) => { E.ctx.RDM = true; E.A.fm3Sync({ links: LINKS, ev: "form", at: Date.now() }); return E.ctx.anims.length > 0 }],
    ["斷開不裂開", "const segs=f.ev===\"break\"?", "const segs=false?", (E) => { E.A.fm3Sync({ links: LINKS, ev: "break", at: Date.now() }); return meshes(E.A.get(), "plane").length !== 8 }],
  ];
  for (const [nm, a, b, bad] of MUTS) {
    assert.equal(PART.split(a).length - 1, 1, "改壞前原文要剛好一處：" + nm);
    const m = PART.replace(a, b); assert.notEqual(m, PART, "改壞沒套上：" + nm);
    console.log("改壞：" + nm + "（" + a + " → " + (b || "（刪掉）") + "）");
    assert.ok(bad(mk(m)), "改壞後情境要出錯：" + nm); assert.ok(!bad(mk(PART)), "對照組要正常：" + nm);
  }
});
