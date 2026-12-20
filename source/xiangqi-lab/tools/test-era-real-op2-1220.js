// 12/20 寫實開關接 Astra 兩包（開發者原話：「寫實用新版，預設目前保留原畫及原動畫，第一段不變」）：
//   包一 ASTRA-ERA-REAL-60-BH4（xiangqi-lab/src/park3d.js）：首頁畫風 homeArt＝寫實時，3D 場景的十二朝環景、天頂、地面、朝代地圖、黑洞層改讀 data/eramap-real、pano-real、park-real 同檔名，
//     黑洞遠景 2:1 畫布、五式遮篷（XQRealCanopy）；寫實圖載不到退同名原圖；預設「目前」網址、畫布、遮篷跟 main 一樣。
//   包二 ASTRA-OP2（xiangqi-db/m/07bh-blackhole.js）：第二段《七星歸槎》寫實時播新版（OP_FILM2R，圖讀 data/story0-real/），目前照舊 OP_FILM2、讀 data/story0/；第一段 OP_FILM1 兩種畫風完全一樣。
// 驗法：不開瀏覽器。park3d 抽 pkRealSet～loadImg 那段在 vm 跑（假 Image）；07bh 全文在 vm 跑（假 DOM：記背景圖、class、預載的圖），
//   再接 bhxAfter「循著茶香」看兩種畫風、減少動態、舊玩家各接到哪一段。最後一項是改壞驗證：拿掉分流、story0-real 改回 story0 等，檢查要紅。
// 用法：node source/run-tests.js test-era-real-op2-1220.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const rd = p => fs.readFileSync(path.join(SRC, p), "utf8").replace(/\r\n/g, "\n");
const P3 = rd("xiangqi-lab/src/park3d.js"), BH = rd("xiangqi-db/m/07bh-blackhole.js");
const ERAS = ["qin", "han", "sanguo", "weijin", "nanbei", "sui", "tang", "wudai", "song", "yuan", "ming", "qing"];
const ORIG64 = [...ERAS.flatMap(e => [`data/park/${e}_360.webp`, `data/pano/${e}_sky.webp`, `data/pano/${e}_ground.webp`, `data/eramap/${e}.webp`, `data/eramap/${e}_m.webp`]),
  "data/park/bh_far2.webp", "data/park/bh_layer2.webp", "data/park/bh_layer3b.webp", "data/park/blackhole_360.webp"];
const toReal = u => u.replace(/^data\/(park|pano|eramap)\//, "data/$1-real/");

/* ---------- park3d：抽 pkRealSet 到 loadImg 結尾 ---------- */
function parkKit(src, homeArt) {
  const a = src.indexOf("const pkRealSet="), l = src.indexOf("const loadImg=", a), b = src.indexOf("\n    return null};", l);
  assert.ok(a > 0 && l > a && b > l, "park3d 切不到 pkRealSet～loadImg");
  const made = [];
  class Img { constructor() { this.h = {}; this.naturalWidth = 0; this.complete = false; made.push(this) }
    addEventListener(t, f, o) { (this.h[t] = this.h[t] || []).push({ f, once: o && o.once }) }
    dispatchEvent(e) { const L = this.h[e.type] || []; this.h[e.type] = L.filter(x => !x.once); for (const x of L) x.f(e) }
    ok() { this.naturalWidth = 100; this.complete = true; this.dispatchEvent({ type: "load" }) }
    bad() { this.dispatchEvent({ type: "error" }) } }
  const ls = { getItem: k => k === "m_homeArt" ? (homeArt == null ? null : JSON.stringify(homeArt)) : null };
  const c = vm.createContext({ Image: Img, Event: class { constructor(t) { this.type = t } }, localStorage: ls, URL, location: { href: "https://app.test/" }, window: {}, setTimeout: () => 0 });
  vm.runInContext(src.slice(a, b + "\n    return null};".length) + "\nthis.K={pkRealSet,pkFailed,pkUseReal,pkRoute,loadImg,imgCache,inflight};", c);
  return Object.assign(c.K, { made });
}
function checkParkNow(src) {
  for (const art of [null, "now", "x"]) assert.equal(parkKit(src, art).pkUseReal(), false, "homeArt=" + art + " 不是寫實");
  const K = parkKit(src, "now");
  assert.equal(K.pkRealSet.size, 64, "登記 64 張");
  for (const u of ORIG64) { assert.ok(K.pkRealSet.has(u), "登記 " + u);
    for (const q of ["", "?v=3"]) assert.equal(K.pkRoute(u + q, K.pkUseReal()), u + q, "目前畫風網址不動：" + u + q) }
  K.loadImg("data/park/tang_360.webp", () => {});
  assert.deepEqual(K.made.map(m => m.src), ["data/park/tang_360.webp"], "目前畫風只載原圖一張");
  /* 畫布、遮篷：texH（2:1 畫布）只在寫實黑洞遠景真的載到 park-real 那張時設；原本遮篷在目前畫風照舊建 */
  const tex = src.match(/BI\.texH=/g) || [];
  assert.equal(tex.length, 1, "BI.texH 只有一處");
  assert.ok(src.includes('if(GIANT&&BI.src.split(/[?#]/)[0]==="data/park-real/bh_far2.webp"&&im.src.includes("park-real/")){'), "2:1 畫布只在寫實黑洞遠景");
  assert.ok(src.includes("const PANO=MOB?{W:2048,H:512,mt:32}:{W:4096,H:1024,mt:64};"), "原畫布 4:1 不變");
  assert.ok(src.includes("Hc=(cfg.texH||PANO.H)/ppu") && src.includes("th=BI.texH||PANO.H"), "沒有 texH 時照原本 PANO.H");
  assert.ok(src.includes("const realPark=pkUseReal(),artSrc=u=>pkRoute(u,realPark);"), "建場景讀一次畫風");
  assert.ok(src.includes("if(realPark&&!GIANT&&!opt.indoor&&!opt.bridge)try{") && src.includes("if(!CANO&&!opt.indoor&&!(realPark&&GIANT))try{"), "五式遮篷只在寫實；目前照原本遮篷");
}
function checkParkReal(src) {
  const K = parkKit(src, "real");
  assert.equal(K.pkUseReal(), true, "homeArt=real");
  for (const u of ORIG64) { assert.equal(K.pkRoute(u, true), toReal(u), "寫實換圖：" + u);
    assert.equal(K.pkRoute(u + "?v=7", true), toReal(u) + "?v=7", "保留 ?v=");
    assert.equal(K.pkRoute(toReal(u), true), toReal(u), "重複套不變") }
  for (const u of ["data/park/bh_river.webp", "data/pano/spots.json", "data/park/classic_360.webp", "data/hubmap/battle.webp"]) assert.equal(K.pkRoute(u, true), u, "沒登記的不換：" + u);
  K.loadImg(toReal("data/pano/song_sky.webp"), () => {});
  assert.deepEqual(K.made.map(m => m.src), ["data/pano-real/song_sky.webp"], "寫實先載 -real");
}
function checkParkFallback(src) {
  const K = parkKit(src, "real"), r = toReal("data/park/tang_360.webp");
  let cb = 0; assert.equal(K.loadImg(r, () => cb++), null);
  K.made[0].bad();
  assert.equal(K.made.length, 2, "載不到改載同名原圖");
  assert.equal(K.made[1].src, "data/park/tang_360.webp");
  K.made[1].ok();
  assert.equal(K.imgCache[r], K.made[1], "寫實那格換成原圖");
  assert.ok(cb >= 1, "原本的回呼照樣叫到");
  assert.ok(K.pkFailed.has("data/park/tang_360.webp"), "記住這張失敗");
  assert.equal(K.pkRoute("data/park/tang_360.webp", true), "data/park/tang_360.webp", "之後這張直接用原圖");
  assert.equal(K.pkRoute("data/park/song_360.webp", true), "data/park-real/song_360.webp", "別張照樣寫實");
}

/* ---------- 07bh：全文在 vm 跑，假 DOM ---------- */
function bhKit(src, art, rm) {
  const log = { imgs: [], els: [], calls: [], later: [] };
  log.drain = () => { for (let n = 0; log.later.length && n < 50; n++) log.later.shift()() };
  const NP = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => 0 : NP, apply: () => NP, set: () => true });
  class Sty { setProperty(k, v) { this[k] = v } }
  class El { constructor(tag) { this.tagName = String(tag).toUpperCase(); this.style = new Sty(); this.kids = []; this.cls = new Set(); this.dataset = {}; this.attrs = {}; this.clientWidth = 390; this.clientHeight = 844; this.isConnected = true; log.els.push(this) }
    get className() { return [...this.cls].join(" ") } set className(v) { this.cls = new Set(String(v).split(/\s+/).filter(Boolean)) }
    get classList() { const s = this.cls; return { add: (...a) => a.forEach(x => s.add(x)), remove: (...a) => a.forEach(x => s.delete(x)), contains: x => s.has(x), toggle: (x, f) => { if (f === undefined) f = !s.has(x); f ? s.add(x) : s.delete(x); return f } } }
    set innerHTML(h) { this.kids = []; this.html = String(h); for (const m of this.html.matchAll(/<(\w+)[^>]*class="([^"]+)"/g)) { const e = new El(m[1]); e.className = m[2]; e.parent = this; this.kids.push(e) } }
    get innerHTML() { return this.html || "" }
    setAttribute(k, v) { this.attrs[k] = v } getAttribute(k) { return this.attrs[k] }
    append(...a) { for (const e of a) if (e && typeof e === "object") { e.parent = this; this.kids.push(e) } } prepend(...a) { this.append(...a) }
    after(e) { (this.parent || this).append(e) } remove() { this.isConnected = false }
    all() { return this.kids.flatMap(k => [k, ...k.all()]) }
    querySelectorAll(sel) { const S = sel.split(",").map(x => x.trim().replace(/:not\(.*\)$/, "")); return this.all().filter(e => S.some(x => x.startsWith(".") && x.slice(1).split(".").every(c => e.cls.has(c)))) }
    querySelector(sel) { return this.querySelectorAll(sel)[0] || null }
    getContext() { return NP } addEventListener() {} removeEventListener() {} focus() {} getBoundingClientRect() { return { left: 0, top: 0, width: 390, height: 844 } } }
  const body = new El("body"), head = new El("head");
  const ST = { homeArt: art, bhXuOld: 0, bhxFresh: 1 };
  const c = vm.createContext({ console, Math, JSON, Date, Object, Array, Set, Map, String, Number, Promise, URL, performance: { now: () => 0 },
    document: { createElement: t => new El(t), body, head, addEventListener: () => {}, removeEventListener: () => {}, hidden: false, getElementById: () => null, documentElement: new El("html"), querySelector: () => null, querySelectorAll: () => [] },
    navigator: { userAgent: "x", platform: "x", maxTouchPoints: 0, hardwareConcurrency: 8, deviceMemory: 8 }, innerWidth: 390, innerHeight: 844, devicePixelRatio: 1,
    matchMedia: q => ({ matches: !!rm && /reduced-motion/.test(q) }),
    Image: class { set src(v) { this._s = v; log.imgs.push(String(v)) } get src() { return this._s } },
    requestAnimationFrame: () => 1, cancelAnimationFrame: () => {}, setTimeout: (f) => { log.calls.push(["setTimeout"]); if (typeof f === "function") log.later.push(f); return 1 }, clearTimeout: () => {}, setInterval: () => 1, clearInterval: () => {},
    store: { get: (k, d) => k in ST ? ST[k] : d, set: (k, v) => { ST[k] = v } } });
  vm.runInContext(src, c);
  const g = k => vm.runInContext(k, c);
  /* 給 bhxFilm、bhxAfter 用的外部函式（00-util、07z 等）；hmArtCur 照 07z 的定義（store homeArt＝"real" 才寫實） */
  Object.assign(c, { esc: s => String(s), vibrate: () => {}, opSfx: () => {}, toast: () => {}, preFilmHide: () => {}, MODAL_HOLD: 0,
    hmArtCur: () => ST.homeArt === "real" ? "real" : "now", journey: () => null, myChar: () => null, myName: () => null, defaultName: () => "x",
    journeyStart: (...a) => { log.calls.push(["journeyStart", a[1]]); return Promise.resolve() }, prologue: () => log.calls.push(["prologue"]),
    location: { hash: "" }, addEventListener: () => {}, removeEventListener: () => {} });
  return { c, g, log, ST, body };
}
const BHX = ["s0_14", "s0_15", "s0_16", "s0_3b", "s0_9", "s0_4n", "s0_4"];
/* 播一段電影：回傳第 0 鏡的背景、疊層、class、預載的圖 */
function film(src, art, which) {
  const K = bhKit(src, art, false);
  K.g(`bhxFilm(${which},()=>{})`);
  const o = K.body.kids.find(e => e.attrs && e.cls.has("fm")), bg = o.querySelectorAll(".fm-bg").find(e => !e.cls.has("fm-ly")), ly = o.querySelectorAll(".fm-ly").map(e => e.style.backgroundImage);
  return { cls: o.className, bg: bg.style.backgroundImage, bgSize: bg.style.backgroundSize, ly, imgs: K.log.imgs.slice().sort(), K };
}
function pages(src, art, keys, real) {
  const K = bhKit(src, art, true);
  K.c.__k = keys; K.c.__r = real;
  K.g(real === undefined ? "bhxPages(__k,()=>{})" : "bhxPages(__k,()=>{},false,__r)");
  const o = K.body.kids.find(e => e.attrs && e.attrs["aria-label"] === "第〇章");
  return { bg: o.style.backgroundImage, size: o.style.backgroundSize, imgs: K.log.imgs };
}
/* bhxAfter →「循著茶香」：記下接到哪一段 */
function after(src, art, rm, old) {
  const K = bhKit(src, art, rm); K.ST.bhXuOld = old ? 1 : 0;
  const got = []; let btn = null;
  Object.assign(K.c, { modal: (h, b) => { btn = b }, bhxFilm: (F, d) => { got.push(["film", F, d]) }, bhxPages: (...a) => { got.push(["pages", ...a]) },
    bhxBack: () => {}, opVol: () => {}, opPlay: () => {}, opStop: () => {}, bhxUnlock: () => {}, bhxEnd: () => {} });
  K.g("bhxAfter()");
  assert.ok(btn && btn[0][0] === "循著茶香", "結果卡有「循著茶香」");
  btn[0][1]();
  K.log.drain();
  return { got, K };
}
function checkBhNow(src) {
  const F2 = film(src, "now", "OP_FILM2");
  assert.equal(F2.cls, "fm on", "目前：沒有 jade-return");
  assert.equal(F2.bg, "url(data/story0/s0_14.webp),url(data/park/bh_far2.webp)", "目前：第二段第一鏡讀原圖");
  assert.equal(F2.bgSize, undefined, "目前：背景大小照 CSS 原樣");
  assert.deepEqual(F2.ly, ["url(data/story0/s0_15.webp)"], "目前：疊層讀原圖");
  assert.ok(!F2.imgs.some(u => u.includes("story0-real")), "目前：不預載寫實圖");
  const pg = pages(src, "now", ["p2", "p3", "p4"]);
  assert.equal(pg.bg, "url(data/story0/s0_14.webp),url(data/park/bh_far2.webp)", "目前：減少動態分頁讀原圖");
  for (const [rm, kind] of [[false, "film"], [true, "pages"]]) {
    const A = after(src, "now", rm, false);
    assert.equal(A.got.length, 1, "目前：接一段");
    assert.equal(A.got[0][0], kind);
    if (kind === "film") assert.equal(A.got[0][1], A.K.g("OP_FILM2"), "目前：播原本的 OP_FILM2");
    else assert.equal(A.got[0].length, 3, "目前：分頁版照原本兩個參數呼叫（keys、done）");
    A.got[0][2](); A.K.log.drain();
    assert.ok(A.K.log.calls.some(x => x[0] === "journeyStart"), "目前：播完接新旅程");
  }
  assert.deepEqual(after(src, "now", false, true).got, [], "目前：舊玩家補播不播第二段");
}
function checkBhReal(src) {
  const F2 = film(src, "real", "OP_FILM2R");
  assert.ok(F2.cls.split(" ").includes("jade-return"), "寫實：jade-return");
  assert.equal(F2.bg, "url(data/story0-real/s0_14.webp),url(data/story0/s0_14.webp),url(data/park/bh_far2.webp)", "寫實：讀 story0-real，下面墊同名原圖");
  assert.equal(F2.bgSize, "cover");
  assert.deepEqual(F2.ly, ["url(data/story0-real/s0_15.webp),url(data/story0/s0_15.webp)"], "寫實：疊層讀 story0-real");
  for (const n of BHX) assert.ok(F2.imgs.includes("data/story0-real/" + n + ".webp"), "寫實：預載 " + n);
  assert.equal(F2.K.g("OP_FILM2R.shots"), F2.K.g("OP_FILM2.shots"), "分鏡、字卡共用");
  const pg = pages(src, "real", ["p4"], true);
  assert.equal(pg.bg, "url(data/story0-real/s0_4n.webp),url(data/story0/s0_4n.webp),url(data/park/bh_far2.webp)", "寫實：減少動態分頁讀 story0-real");
  assert.equal(pg.size, "contain,contain,cover", "寫實：星圖 contain");
  for (const [rm, kind] of [[false, "film"], [true, "pages"]]) {
    const A = after(src, "real", rm, false);
    assert.equal(A.got.length, 1, "寫實：接一段");
    assert.equal(A.got[0][0], kind);
    if (kind === "film") assert.equal(A.got[0][1], A.K.g("OP_FILM2R"), "寫實：播新版 OP_FILM2R");
    else { assert.equal(JSON.stringify(A.got[0][1]), '["p2","p3","p4"]'); assert.equal(A.got[0][4], true, "寫實：分頁版帶 real") }
    A.got[0][2](); A.K.log.drain();
    assert.ok(A.K.log.calls.some(x => x[0] === "journeyStart"), "寫實：播完接新旅程");
  }
  assert.deepEqual(after(src, "real", false, true).got, [], "寫實：舊玩家補播不播第二段");
  /* 預載載不到：只剩原圖一層 */
  const K = bhKit(src, "real", false); K.g("bhxPreReal()");
  K.g('BHX_RPRE["data/story0/s0_14.webp"].onerror()');
  assert.equal(K.g('bhxRBg("data/story0/s0_14.webp",true)'), "url(data/story0/s0_14.webp)", "寫實圖載不到退原圖");
  assert.equal(K.g('bhxRBg("data/story0/s0_13.webp",true)'), "url(data/story0/s0_13.webp)", "第一段的圖沒有寫實版");
}
function checkFilm1(src) {
  const a = film(src, "now", "OP_FILM1"), b = film(src, "real", "OP_FILM1");
  for (const k of ["cls", "bg", "bgSize", "ly", "imgs"]) assert.deepEqual(b[k], a[k], "第一段兩種畫風一樣：" + k);
  assert.equal(a.bg, "url(data/story0/s0_0.webp),url(data/park/bh_far2.webp)");
  assert.ok(!a.imgs.concat(b.imgs).some(u => u.includes("story0-real")), "第一段不碰寫實圖");
  assert.ok(BH.includes("bhxFilm(OP_FILM1,bhxIntro)"), "第一段入口不變");
}

test("(a) 目前畫風：park3d 網址、畫布、遮篷跟 main 一樣；第二段走原本 OP_FILM2、讀 data/story0/", () => { checkParkNow(P3); checkBhNow(BH) });
test("(b) 寫實畫風：park3d 用 -real 圖；第二段走新版 OP_FILM2R、讀 data/story0-real/（電影、減少動態、接新旅程、舊玩家補播）", () => { checkParkReal(P3); checkBhReal(BH) });
test("(c) 寫實缺圖：park3d 退同名原圖、記住失敗、別張照舊寫實", () => checkParkFallback(P3));
test("(d) 第一段 OP_FILM1 兩種畫風完全一樣", () => checkFilm1(BH));
test("改壞驗證：拿掉分流、story0-real 改回 story0、拿掉退圖，對應檢查都要紅", () => {
  const mut = (s, a, b) => { assert.ok(s.includes(a), "改壞點找不到：" + a); return s.split(a).join(b) };
  const cases = [
    ["park3d 不看畫風（一律寫實）", checkParkNow, mut(P3, "(real&&!pkFailed.has(k)?", "(!pkFailed.has(k)?")],
    ["park3d -real 改回原資料夾", checkParkReal, mut(P3, '"$1-real"', '"$1"')],
    ["park3d 拿掉退原圖", checkParkFallback, mut(P3, "imgCache[src]=base;", "")],
    ["第二段拿掉分流（一律新版）", checkBhNow, mut(BH, "artR?bhxFilm(OP_FILM2R,d):bhxFilm(OP_FILM2,d)", "bhxFilm(OP_FILM2R,d)")],
    ["第二段拿掉分流（一律原版）", checkBhReal, mut(BH, "artR?bhxFilm(OP_FILM2R,d):bhxFilm(OP_FILM2,d)", "bhxFilm(OP_FILM2,d)")],
    ["第二段不看畫風", checkBhNow, mut(BH, 'const artR=typeof bhxArtReal==="function"&&bhxArtReal();', "const artR=true;")],
    ["story0-real 改回 story0", checkBhReal, mut(BH, '"data/story0-real/"', '"data/story0/"')],
    ["jade-return 不分畫風", checkBhNow, mut(BH, 'if(R){o.classList.add("jade-return");', '{o.classList.add("jade-return");')],
    ["第一段也走寫實", checkFilm1, mut(BH, "function bhxFilm(F,done){const R=!!(F&&F.real);", "function bhxFilm(F,done){const R=F===OP_FILM2R||(F===OP_FILM1&&bhxArtReal());")]];
  /* 對照組：同一個檢查拿原始碼要綠（上面四項已跑）；改壞點一定要找得到（在 mut 當場斷言，不會被算成「紅」） */
  for (const [n, f, bad] of cases) { let msg = "";
    assert.throws(() => { try { f(bad) } catch (e) { msg = e.message; throw e } }, assert.AssertionError, "改壞後應該紅：" + n);
    console.log("改壞「" + n + "」→ 紅：" + msg.split("\n")[0].slice(0, 80)) }
});
