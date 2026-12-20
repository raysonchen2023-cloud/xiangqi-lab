// 12/20 寫實開關接 Astra ASTRA-SALON-13 十三棋席（經典站＋十二朝的 3D 棋桌、棋盤及周邊，156 張貼圖在 data/park3d-real/<朝>/）：
//   首頁畫風 homeArt＝寫實時，3D 庭園的桌、榻、凳、茶盞、燈、石砌收邊、樹改由 XQRealSalon 建，各讀這一朝 12 張貼圖；
//   預設「目前」時 salon＝null，一切照 main 原本 buildFurn；缺圖時家具留實色、棋盤照原本 drawBoard、樹退 data/park3d/ 原圖。
//   排除：黑洞巨盤、室內、橋上、星空／黑洞環景、2D（不建 park3d）、自選棋盤、高對比、色弱（棋盤照原本畫）。
// 驗法：不開瀏覽器。park3d.js 開頭的 XQRealSalon 模組整段在 vm 跑（假 Three、假 Kit、假載圖），
//   useSalon 判斷式、drawLocalBoard 從原始碼切出來在 vm 跑；最後一項是改壞驗證：拿掉寫實判斷、拿掉退圖，檢查要紅。
// 用法：node source/run-tests.js test-salon13-real-1220.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const P3 = fs.readFileSync(path.join(SRC, "xiangqi-lab/src/park3d.js"), "utf8").replace(/\r\n/g, "\n");
const ERAS = ["classic", "qin", "han", "sanguo", "weijin", "nanbei", "sui", "tang", "wudai", "song", "yuan", "ming", "qing"];
/* 交件 SALON.json／catalog.json：每一站同樣 12 個檔名（13×12＝156） */
const NAMES = ["board", "cup", "glaze", "lamp", "screen", "seat", "silk", "stone", "table", "tree1", "tree2", "wood"];
const filesOf = era => NAMES.map(n => `data/park3d-real/${era}/${n}.webp`).sort();

/* ---------- 假 Three：只記下貼圖跟材質，幾何一律用「什麼都接得住」的代理物件 ---------- */
function auto() {
  const store = {};
  const p = new Proxy(function () {}, {
    get(t, k) {
      if (k in store) return store[k];
      if (k === Symbol.toPrimitive) return () => 0;
      if (k === Symbol.iterator) return function* () {};
      if (k === "then") return undefined;
      return (store[k] = auto());
    },
    set(t, k, v) { store[k] = v; return true },
    apply: () => auto(), construct: () => auto()
  });
  return p;
}
function fakeThree() {
  const mats = [], texs = [];
  class Obj { constructor() { this.children = []; this.userData = {}; this.parent = null; this.position = auto(); this.rotation = auto(); this.scale = auto(); this.name = "" }
    add(o) { o.parent = this; this.children.push(o); return this }
    traverse(f) { f(this); for (const c of this.children) c.traverse(f) }
    removeFromParent() { if (this.parent) this.parent.children = this.parent.children.filter(c => c !== this); this.parent = null } }
  class Group extends Obj {}
  class Mesh extends Obj { constructor(g, m) { super(); this.geometry = g || auto(); this.material = m; this.isMesh = true } }
  class Sprite extends Obj { constructor(m) { super(); this.material = m } }
  class Mat { constructor(o = {}) { this.map = null; Object.assign(this, o); this.color = { hex: o.color, setHex(h) { this.hex = h } }; this.emissive = { setHex() {} }; mats.push(this) } dispose() { this.disposed = true } }
  class Texture { constructor(im) { this.image = im; this.repeat = {}; texs.push(this) } dispose() { this.disposed = true } }
  const known = { Group, Mesh, Sprite, MeshStandardMaterial: Mat, MeshBasicMaterial: Mat, SpriteMaterial: Mat, Texture, CanvasTexture: Texture, SRGBColorSpace: "srgb", DoubleSide: 2, AdditiveBlending: 2, MirroredRepeatWrapping: 3 };
  const T = new Proxy({}, { get: (t, k) => k in known ? known[k] : function () { return auto() } });
  class Kit { constructor() { this.list = [] } add(g, m) { this.list.push(new Mesh(g, m)) } at() {} build(o) { for (const m of this.list) o.add(m); this.list = [] } }
  return { T, Kit, Group, mats, texs };
}
/* 整段 XQRealSalon 模組在 vm 跑 */
function salonModule(src) {
  const a = src.indexOf("/* ASTRA-SALON-13"), b = src.indexOf("})(window);", a);
  assert.ok(a >= 0 && b > a, "park3d 切不到 XQRealSalon 模組");
  const win = {};
  const doc = { createElement: () => ({ width: 0, height: 0, getContext: () => auto() }) };
  vm.runInContext(src.slice(a, b + "})(window);".length), vm.createContext({ window: win, document: doc, Math, Object, Set, JSON }));
  assert.ok(win.XQRealSalon && typeof win.XQRealSalon.create === "function", "註冊 window.XQRealSalon");
  return win.XQRealSalon;
}
/* 建一站：fail(src) 回 true 的那張當作載不到 */
function build(src, era, fail = () => false) {
  const S = salonModule(src), F = fakeThree(), reads = [], infos = [], bills = [], fades = [];
  let boards = 0;
  const load = (u, ok, err) => { reads.push(u); if (fail(u)) { err && err(); return } ok({ src: u, naturalWidth: 512, naturalHeight: 1024 }) };
  const sc = new F.Group();
  const salon = S.create({ T: F.T, Kit: F.Kit, sc, era, load, infos, bills, fades, onBoard: () => boards++ });
  return { S, F, salon, reads, infos, bills, fades, boards, sc };
}

/* ---------- park3d 裡的判斷式切出來跑 ---------- */
function useSalonOf(src, ctx) {
  const line = (src.match(/\n\s*const useSalon=[^\n]*;/) || [])[0];
  assert.ok(line, "找不到 useSalon 判斷");
  const sky = (src.match(/function parkSkyBg\(bg\)\{[^\n]*/) || [])[0];
  assert.ok(sky, "找不到 parkSkyBg");
  const c = vm.createContext(Object.assign({ window: { XQRealSalon: { designs: Object.fromEntries(ERAS.map(e => [e, []])) } }, String }, ctx));
  return vm.runInContext(sky + line + "\nuseSalon", c);
}
function drawOf(src, { salon, LOOK, theme }) {
  const a = src.indexOf("const drawLocalBoard="), b = src.indexOf("\n    };", a);
  assert.ok(a > 0 && b > a, "切不到 drawLocalBoard");
  const log = [];
  const c = vm.createContext({ salon, LOOK, JSON,
    localStorage: { getItem: k => k === "m_boardTheme" ? (theme == null ? null : JSON.stringify(theme)) : null },
    drawBoard: () => log.push("drawBoard"), salonRiver: () => null,   /* 12/20 河界（test-salon-river-1220.js 驗）：這裡只看用不用寫實素底 */
    window: { XQRealSalon: { board: (g, w, h, im) => log.push("salon:" + (im && im.src)) } } });
  vm.runInContext(src.slice(a, b + "\n    };".length) + "\ndrawLocalBoard({},10,10,null)", c);
  return log;
}
const SALON = { boardImage: { src: "data/park3d-real/tang/board.webp" } };

/* (a) 目前畫風：不建棋席、不讀 park3d-real，其餘每一處都走原本的路 */
function checkNow(src) {
  const base = { GIANT: false, opt: {}, EK: "tang" };
  for (const r of [false, null, undefined]) for (const EK of ERAS) assert.equal(useSalonOf(src, { ...base, EK, realPark: r }), false, "目前畫風不建棋席：" + EK);
  assert.deepEqual(drawOf(src, { salon: null, LOOK: null }), ["drawBoard"], "目前畫風棋盤照原本 drawBoard");
  /* park3d-real 只出現在 XQRealSalon 模組裡（模組要 create 才會讀圖） */
  const a = src.indexOf("/* ASTRA-SALON-13"), b = src.indexOf("})(window);", a);
  const rest = src.slice(0, a) + src.slice(b);
  assert.ok(!/["'`][^"'`\n]*park3d-real/.test(rest), "模組外不讀 park3d-real");
  { const i = src.indexOf("if(useSalon){"), j = src.indexOf("salon=window.XQRealSalon.create(");
    assert.ok(i > 0 && j > i && j - i < 300 && src.split("XQRealSalon.create(").length === 2, "只有 useSalon 才 create") }
  assert.ok(src.includes("let salon=null,updateBoard=null;"), "預設 salon＝null");
  /* salon＝null 時每個分岔都回原本那條 */
  for (const s of ["const salon=X.salon,f=salon||(F[EK]||F.classic)();", "if(salon){if(EK===\"classic\")paint();return salon}",
    "const use=(n,fn)=>{if(salon&&n!==\"ghost\")return;", "const cel=X.salon?X.salon.glaze:new T.MeshStandardMaterial({color:0x8FB8A2,",
    "if(!opt.indoor&&!useSalon){const curb=", "const wood=salon?salon.wood:M(furn.frame,{roughness:.55})", "if(!salon){teaCup(0,-6.85);teaCup(.4,7.0)}",
    "if(m.userData.pkCloth||m.userData.pkSalon)continue;", "if(salon){salon.dispose();salon=null}"]) assert.ok(src.includes(s), "分岔在：" + s.slice(0, 50));
}
/* (b) 寫實：13 站各讀自己那 12 張，貼圖真的貼上 */
function checkReal(src) {
  const base = { GIANT: false, opt: {}, realPark: true };
  for (const EK of ERAS) {
    assert.equal(useSalonOf(src, { ...base, EK }), true, "寫實建棋席：" + EK);
    const R = build(src, EK);
    assert.deepEqual([...R.reads].sort(), filesOf(EK), "讀這一站 12 張：" + EK);
    assert.equal(R.salon.boardImage && R.salon.boardImage.src, `data/park3d-real/${EK}/board.webp`, "棋盤素底：" + EK);
    assert.equal(R.boards, 1, "棋盤圖到了通知重畫：" + EK);
    const mapped = new Set(R.F.mats.filter(m => m.map).map(m => m.map.image.src));
    for (const n of ["table", "wood", "silk", "glaze", "stone", "cup", "lamp", "seat", "screen", "tree1", "tree2"]) assert.ok(mapped.has(`data/park3d-real/${EK}/${n}.webp`), `貼上 ${EK}/${n}`);
    assert.ok(R.salon.wood.map && R.salon.glaze.map, "盤框、香爐釉面也換：" + EK);
    assert.equal(R.bills.length, 3, "樹三處沿用立牌轉向：" + EK);
    assert.ok(R.infos.length > 0, "點得到：" + EK);
    assert.deepEqual(drawOf(src, { salon: R.salon, LOOK: null }), [`salon:data/park3d-real/${EK}/board.webp`], "棋盤用寫實素底：" + EK);
    R.salon.dispose();
    assert.equal(R.sc.children.length, 0, "dispose 拆掉：" + EK);
    assert.ok(R.F.texs.every(t => t.disposed), "dispose 釋放貼圖：" + EK);
  }
}
/* (c) 缺圖：家具留實色、棋盤照原本、樹退原圖 */
function checkFallback(src) {
  for (const EK of ERAS) {
    const R = build(src, EK, u => u.includes("park3d-real/"));
    assert.ok(R.F.mats.every(m => !m.map || !String(m.map.image && m.map.image.src).includes("park3d-real")), "沒貼上缺的圖：" + EK);
    assert.equal(R.salon.boardImage, null, "棋盤圖缺");
    assert.equal(R.boards, 0);
    assert.deepEqual(drawOf(src, { salon: R.salon, LOOK: null }), ["drawBoard"], "棋盤圖缺照原本 drawBoard：" + EK);
    const back = R.reads.filter(u => !u.includes("park3d-real/")).sort();
    const want = EK === "classic" ? ["data/park3d/classic/tree1.webp", "data/park3d/classic/tree1.webp"] : [`data/park3d/${EK}/tree1.webp`, `data/park3d/${EK}/tree2.webp`];
    assert.deepEqual(back, want, "樹退 data/park3d 原圖：" + EK);
    assert.equal(R.bills.length, 3, "樹照樣放三處：" + EK);
  }
  /* 只缺一張：別張照樣寫實 */
  const R = build(src, "song", u => u.endsWith("/song/table.webp"));
  const mapped = new Set(R.F.mats.filter(m => m.map).map(m => m.map.image.src));
  assert.ok(!mapped.has("data/park3d-real/song/table.webp") && mapped.has("data/park3d-real/song/wood.webp"), "只缺桌面：其餘照樣寫實");
}
/* (d) 排除情境 */
function checkExclude(src) {
  const base = { GIANT: false, opt: {}, realPark: true, EK: "ming" };
  assert.equal(useSalonOf(src, { ...base, GIANT: true }), false, "黑洞巨盤不換");
  assert.equal(useSalonOf(src, { ...base, opt: { indoor: true } }), false, "室內不換");
  assert.equal(useSalonOf(src, { ...base, opt: { bridge: true } }), false, "橋上不換");
  for (const bg of ["data/park/blackhole_360.webp", "data/park/bh_far2.webp?v=2"]) assert.equal(useSalonOf(src, { ...base, opt: { bg } }), false, "星空／黑洞環景不換：" + bg);
  assert.equal(useSalonOf(src, { ...base, EK: "mars" }), false, "沒有設計的朝代不換");
  assert.equal(useSalonOf(src, { ...base, window: {} }), false, "模組沒載到不換");
  /* 棋盤：高對比、色弱、自選棋盤主題、自訂棋盤圖都照原本 drawBoard */
  for (const [n, o] of [["高對比", { LOOK: { hc: true } }], ["色弱", { LOOK: { cb: true, hc: true } }], ["色弱（只有 cb）", { LOOK: { cb: true } }],
    ["自選棋盤主題", { theme: "jade" }], ["自訂棋盤圖", { LOOK: { img: "data:image/png;base64,xx" } }], ["自訂棋盤網址", { LOOK: { img: "https://x/y.png" } }]])
    assert.deepEqual(drawOf(src, { salon: SALON, ...o }), ["drawBoard"], "棋盤不換：" + n);
  /* 自動、3D 木紋主題、內建棋盤／棋子組圖：照樣用寫實素底（棋子不經過這裡，模組也不碰棋子） */
  for (const o of [{ theme: "auto" }, { theme: "wood3d" }, { LOOK: { img: "data/boards/b1.webp" } }, { LOOK: { img: "data/pset/p2/board.webp", pieces: { r: "x", b: "y" } } }])
    assert.deepEqual(drawOf(src, { salon: SALON, ...o }), ["salon:data/park3d-real/tang/board.webp"], "內建主題用寫實：" + JSON.stringify(o));
  const a = src.indexOf("/* ASTRA-SALON-13"), b = src.indexOf("})(window);", a), mod = src.slice(a, b);
  assert.ok(!/makePiece|pieces\[|faceCache/.test(mod), "模組不碰棋子");
}

test("(a) 目前畫風：不建棋席、不讀 park3d-real，每個分岔照 main 原本那條", () => checkNow(P3));
test("(b) 寫實畫風：經典站＋十二朝各讀自己那 12 張（13×12＝156），貼圖貼上、棋盤用寫實素底、dispose 釋放", () => checkReal(P3));
test("(c) 寫實缺圖：家具留實色、棋盤照原本 drawBoard、樹退 data/park3d 原圖；只缺一張其餘照樣寫實", () => checkFallback(P3));
test("(d) 排除：黑洞巨盤、室內、橋上、星空環景、沒設計的朝代不建；高對比、色弱、自選棋盤、自訂棋盤圖照原本棋盤", () => checkExclude(P3));
test("改壞驗證：拿掉寫實判斷、拿掉退圖、拿掉排除，對應檢查都要紅", () => {
  const mut = (s, a, b) => { assert.ok(s.includes(a), "改壞點找不到：" + a); return s.split(a).join(b) };
  const cases = [
    ["拿掉寫實判斷（realPark&&）", checkNow, mut(P3, "const useSalon=!!(realPark&&", "const useSalon=!!(")],
    ["寫實判斷改成一律寫實", checkNow, mut(P3, "const useSalon=!!(realPark&&", "const useSalon=!!(true&&")],
    ["拿掉樹的退圖", checkFallback, mut(P3, "load(prefix+name+'.webp',done,()=>{if(!disposed&&name.startsWith('tree'))load('data/park3d/'+era+'/'+(era==='classic'?'tree1':name)+'.webp',done)})", "load(prefix+name+'.webp',done)")],
    ["拿掉棋盤退圖（沒圖也畫寫實）", checkFallback, mut(P3, "if(salon?.boardImage&&!LOOK?.hc", "if(salon&&!LOOK?.hc")],
    ["貼圖讀錯資料夾（park3d-real→park3d）", checkReal, mut(P3, "const prefix='data/park3d-real/'+era+'/';", "const prefix='data/park3d/'+era+'/';")],
    ["拿掉高對比排除", checkExclude, mut(P3, "&&!LOOK?.hc&&", "&&")],
    ["拿掉巨盤排除", checkExclude, mut(P3, "realPark&&!GIANT&&", "realPark&&")],
    ["目前畫風也不放原本茶杯", checkNow, mut(P3, "if(!salon){teaCup(0,-6.85);teaCup(.4,7.0)}", "if(false){teaCup(0,-6.85);teaCup(.4,7.0)}")]];
  /* 對照組：同一個檢查拿原始碼要綠（上面四項已跑）；改壞點一定要找得到（在 mut 當場斷言，不會被算成「紅」） */
  for (const [n, f, bad] of cases) { let msg = "";
    assert.throws(() => { try { f(bad) } catch (e) { msg = e.message; throw e } }, assert.AssertionError, "改壞後應該紅：" + n);
    console.log("改壞「" + n + "」→ 紅：" + msg.split("\n")[0].slice(0, 80)) }
});

/* 12/20 驗收代理發現：XQRealSalon 回傳的 tick（燈火微閃）原本沒人呼叫。繪製迴圈要在 furn.tick 旁邊呼叫 salon.tick；
   目前畫風 salon＝null 不呼叫。改壞驗證：把呼叫拿掉要紅 */
function checkTick(src) {
  const i = src.indexOf("furn.tick(s);");
  assert.ok(i > 0, "繪製迴圈找不到 furn.tick(s)");
  const near = src.slice(i, i + 120);
  assert.match(near, /if\(salon\)try\{salon\.tick\(s\)\}/, "繪製迴圈沒有呼叫 salon.tick(s)（寫實棋席燈火不會閃）");
  assert.match(src, /tick\(s\)\{for\(let \[o,p\] of blink\)/, "XQRealSalon 沒有 tick(s) 燈火微閃");
}
test("(e) 寫實棋席的燈火微閃：繪製迴圈每幀呼叫 salon.tick(s)，目前畫風 salon＝null 不呼叫", () => checkTick(P3));
test("改壞驗證：拿掉 salon.tick 呼叫要紅", () => {
  const bad = P3.split("if(salon)try{salon.tick(s)}").join("");
  assert.ok(bad !== P3, "改壞點找不到");
  let red = false; try { checkTick(bad) } catch (e) { red = true; console.log("改壞「拿掉 salon.tick 呼叫」→ 紅：" + e.message.split("\n")[0].slice(0, 60)) }
  assert.ok(red, "拿掉 salon.tick 呼叫後檢查沒紅");
});
