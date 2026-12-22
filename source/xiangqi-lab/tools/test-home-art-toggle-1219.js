// 12/19 首頁畫風「目前／寫實」一鍵切換（預設目前）：寫實版 232 張跟 data/homemap/ 檔名一模一樣，放在 CDN 的 data/homemap-real/。
//   07z-homemap.js hmDir()：store homeArt＝"real" 回 data/homemap-real/，其他（沒設、別的值、localStorage 丟錯）一律 data/homemap/；
//   組首頁圖網址的地方（07z、07hmp 長卷、07w7 換季轉場、07y 石桌過場、07gc 小工具節氣圖）都問 hmDir()，不准再寫死；
//   設定頁「首頁畫風」一列（05-settings，設定房間放在支摘窗 07s2 smWin）、首頁底部小膠囊（07z hmArtBtn）、英文（07i18n）。
// 驗法：vm 跑 07z hmDir／hmwSrc／hmArtBtn、07hmp hmpSrc、07y hbHomeGate、07gc gcnTermImg 的原文（store 用 00-util.js 原文那一行）；
//   靜態掃 m/*.js、src/*.js 去掉註解後的程式；附改壞驗證（把一處換回寫死，掃描和行為都要抓到）。
// 用法：node source/run-tests.js test-home-art-toggle-1219.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const rd = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8").replace(/\r\n/g, "\n");
const M = f => rd("xiangqi-db", "m", f);
const line = (s, re, what) => { const m = s.match(re); assert.ok(m, "找不到 " + what); return m[0] };
const U0 = M("00-util.js"), Z0 = M("07z-homemap.js"), HMP0 = M("07hmp-pano.js"), Y0 = M("07y-hubmap.js"), GC0 = M("07gc-native.js"), SET0 = M("05-settings.js"), SM0 = M("07s2-setmap.js"), I18N0 = M("07i18n.js");
const STORE = line(U0, /^const store=\{get\(k,d\)\{.*$/m, "00-util store");
const HMDIR = Z => line(Z, /^function hmDir\(\)\{.*$/m, "07z hmDir");
const REAL = "data/homemap-real/", NOW = "data/homemap/";

/* 假的 localStorage：o.art＝m_homeArt 存的值（JSON 原文；undefined＝沒存）；o.boom＝getItem 丟錯 */
function env(o = {}, extra = {}) {
  const ls = new Map(); if (o.art !== undefined) ls.set("m_homeArt", o.art);
  const c = vm.createContext(Object.assign({ localStorage: { getItem: k => { if (o.boom) throw Error("SecurityError"); return ls.has(k) ? ls.get(k) : null }, setItem: (k, v) => ls.set(k, v) } }, extra));
  vm.runInContext(STORE, c); c.__ls = ls; return c;
}
const dirOf = (o, Z = Z0) => { const c = env(o); vm.runInContext(HMDIR(Z) + ";this.d=hmDir()", c); return c.d };

test("hmDir：預設、存 real、存 now／別的值、localStorage 丟錯、store 本身丟錯", () => {
  assert.equal(dirOf({}), NOW, "沒存＝目前");
  assert.equal(dirOf({ art: JSON.stringify("real") }), REAL, "real＝寫實");
  assert.equal(dirOf({ art: JSON.stringify("now") }), NOW);
  assert.equal(dirOf({ art: JSON.stringify("REAL") }), NOW, "只認小寫 real");
  assert.equal(dirOf({ art: "{壞掉的 JSON" }), NOW, "存檔壞掉＝目前");
  assert.equal(dirOf({ boom: true }), NOW, "localStorage 丟錯＝目前");
  const c = vm.createContext({ store: { get() { throw Error("x") } } }); vm.runInContext(HMDIR(Z0) + ";this.d=hmDir()", c);
  assert.equal(c.d, NOW, "store.get 丟錯也回原路徑");
});

/* ---------- 靜態掃描：程式碼（去掉註解）裡不准寫死 "data/homemap/ 或 `data/homemap/（hmDir 那一行除外） ---------- */
/* 去註解：逐字走一遍，認字串（' " `，反引號裡的 ${…} 會巢狀回到程式）、正規式字面值、行註解與區塊註解；
   註解換成空白（換行保留），長度不變，位置對得回原文。字串裡的 "/*"、網址的 "//" 都不會被當成註解（12/19 審查 B3） */
const RX_BEFORE = /[(,=:[!&|?{};+\-*%<>~^]$|(^|[^\w$])(return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$/;
function stripComments(s) {
  const o = s.split(""), st = [];   /* st：反引號／${ 的巢狀堆疊 */
  let i = 0, mode = "code", q = "", depth = 0, last = "";
  const blank = (a, b) => { for (let k = a; k < b; k++) if (o[k] !== "\n") o[k] = " " };
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (mode === "str") { if (c === "\\") { i += 2; continue } if (c === q) mode = "code"; else if (q === "`" && c === "$" && d === "{") { st.push(depth); depth = 0; mode = "code"; i += 2; continue } i++; continue }
    if (mode === "re") { if (c === "\\") { i += 2; continue } if (c === "[") mode = "rec"; else if (c === "/") { mode = "code"; last = "x" } i++; continue }
    if (mode === "rec") { if (c === "\\") { i += 2; continue } if (c === "]") mode = "re"; i++; continue }
    /* code */
    if (c === "/" && d === "/") { const e = s.indexOf("\n", i); const j = e < 0 ? s.length : e; blank(i, j); i = j; continue }
    if (c === "/" && d === "*") { const e = s.indexOf("*/", i + 2); const j = e < 0 ? s.length : e + 2; blank(i, j); i = j; continue }
    if (c === "'" || c === '"' || c === "`") { mode = "str"; q = c; i++; continue }
    if (c === "/") { const pre = s.slice(Math.max(0, i - 12), i).replace(/\s+$/, ""); if (!pre || RX_BEFORE.test(pre)) { mode = "re"; i++; continue } }
    if (c === "{") depth++;
    if (c === "}") { if (depth === 0 && st.length) { depth = st.pop(); mode = "str"; q = "`"; i++; continue } depth--; }
    if (!/\s/.test(c)) last = c;
    i++;
  }
  return o.join("");
}
function scan(files) {
  const bad = [];
  for (const [f, s] of Object.entries(files)) {
    const C = stripComments(s); assert.equal(C.length, s.length);
    const re = /["'`]data\/homemap\//g; let m;
    while ((m = re.exec(s))) {
      const ls = s.lastIndexOf("\n", m.index) + 1, le = s.indexOf("\n", m.index), L = s.slice(ls, le < 0 ? s.length : le);
      if (/^function hmDir\(\)\{/.test(L)) continue;
      if (/^\s/.test(C.slice(m.index, m.index + 1))) continue;   /* 去註解後這個位置變成空白＝在註解裡 */
      bad.push(f + ":" + (s.slice(0, m.index).split("\n").length) + "：" + L.slice(Math.max(0, m.index - ls - 40), m.index - ls + 60));
    }
  }
  return bad;
}
function allFiles() {
  const out = {};
  for (const [d, rel] of [[path.join(SRC, "xiangqi-db", "m"), "m/"], [path.join(SRC, "xiangqi-lab", "src"), "src/"]])
    for (const f of fs.readdirSync(d).filter(f => f.endsWith(".js")).sort()) out[rel + f] = fs.readFileSync(path.join(d, f), "utf8").replace(/\r\n/g, "\n");
  return out;
}

test("〔原始碼〕m/*.js、src/*.js 的程式碼裡沒有寫死的首頁圖目錄（只有 hmDir 本身）", () => {
  const F = allFiles();
  assert.ok(Object.keys(F).length > 150, "要真的掃到模組（掃到 " + Object.keys(F).length + " 支）");
  assert.deepEqual(scan(F), []);
  /* hmDir 那一行真的只有一行、在 07z */
  const owners = Object.entries(F).filter(([, s]) => /^function hmDir\(\)\{/m.test(s)).map(([f]) => f);
  assert.deepEqual(owners, ["m/07z-homemap.js"]);
  /* 掃描本身會抓：註解裡的不算、程式裡的要算 */
  assert.deepEqual(scan({ a: '/* 舊的 "data/homemap/home.webp" */\nconst x=1;// "data/homemap/x"\n' }), [], "註解裡的不算");
  assert.equal(scan({ a: 'const u="data/homemap/home.webp";' }).length, 1, "雙引號");
  assert.equal(scan({ a: "const u=`data/homemap/${k}.webp`;" }).length, 1, "反引號");
  assert.equal(scan({ a: "const u='data/homemap/a.webp';" }).length, 1, "單引號");
  assert.equal(scan({ a: 'const r="https://x.y/a";const u="data/homemap/a.webp";' }).length, 1, "同一行前面有網址的 // 不算註解");
  assert.equal(scan({ a: 'const g="a/*b";const u="data/homemap/a.webp";/* "data/homemap/c" */' }).length, 1, "字串裡的 /* 不能把後面的程式當成註解（審查 B3）");
  assert.equal(scan({ a: 'const r=/["\']/g,u="data/homemap/a.webp";' }).length, 1, "正規式裡的引號不能把狀態弄亂");
  assert.equal(scan({ a: 'const t=`x${a?"/*":""}y`;const u="data/homemap/a.webp";' }).length, 1, "反引號 ${} 裡的字串");
  /* 去註解只拿掉註解：每一支去掉註解後還是合法的程式（vm.Script 編得過），而且非空白字元只少不多 */
  for (const [f, s0] of Object.entries(F)) {
    const C = stripComments(s0); assert.doesNotThrow(() => new vm.Script(C, { filename: f }), f + " 去註解後編不過＝去錯了");
  }
});

/* ---------- 各呼叫點在「寫實」時的網址 ---------- */
function hmwSrcOf(art, cw, Z = Z0) {
  const c = env({ art: JSON.stringify(art) }, { HM_IMGV: "hm", HMW_IMGV: "w", HMW_CL_IMGV: "cl", HMW: { p34: { f: "home_p34" }, l1610: { f: "home_l1610" } }, hmwClWv: () => cw || "" });
  vm.runInContext(HMDIR(Z) + "\n" + line(Z, /^const hmwSrc=k=>.*$/m, "07z hmwSrc") + ";this.f=hmwSrc", c); return c.f;
}
function hmpSrcOf(art, H = HMP0) {
  const c = env({ art: JSON.stringify(art) }, { HMP_IMGV: "p" });
  vm.runInContext(HMDIR(Z0) + "\n" + line(H, /^const hmpSrc=\(v,s\)=>.*$/m, "07hmp hmpSrc") + ";this.f=hmpSrc", c); return c.f;
}
test("寫實：07z hmwSrc（直版、橫版、經典橫版、原圖）、07hmp hmpSrc 都換成 homemap-real；目前照舊", () => {
  const r = hmwSrcOf("real"), n = hmwSrcOf("now");
  assert.equal(r("p34"), REAL + "home_p34.webp?v=w"); assert.equal(n("p34"), NOW + "home_p34.webp?v=w");
  assert.equal(r("l1610"), REAL + "home_l1610.webp?v=w");
  assert.equal(r(""), REAL + "home.webp?v=hm"); assert.equal(n(""), NOW + "home.webp?v=hm");
  assert.equal(hmwSrcOf("real", "classic_spring")("l1610"), REAL + "home_classic_spring_l1610.webp?v=cl");
  assert.equal(hmpSrcOf("real")("classic", "l"), REAL + "home_classic_pano_l.webp?v=p");
  assert.equal(hmpSrcOf("now")("classic", "r"), NOW + "home_classic_pano_r.webp?v=p");
});
test("寫實：07y 石桌過場（兩種世界）、07gc 小工具節氣圖都換成 homemap-real，石桌過場仍過得了 park3d 的篩選", () => {
  const P3 = rd("xiangqi-lab", "src", "park3d.js"), fm = P3.match(/imgs=\(G\.img\|\|\[\]\)\.filter\((u=>[^;]+)\);/); assert.ok(fm, "找不到 park3d 過場圖篩選");
  const keep = vm.runInNewContext("(" + fm[1] + ")");
  for (const [cl, nm] of [[false, "home"], [true, "home_classic"]]) {
    const c = env({ art: JSON.stringify("real") }, { HM_IMGV: "26121601", hbIsCl: () => cl });
    vm.runInContext(HMDIR(Z0) + "\n" + line(Y0, /^function hbHomeGate\(\)\{.*$/m, "07y hbHomeGate") + "\nthis.g=hbHomeGate()", c);
    const u = String(c.g.img[0]); assert.equal(u, REAL + nm + ".webp?v=26121601"); assert.ok(keep(u), "park3d 篩選要留下 " + u);
  }
  const a = GC0.indexOf("function gcnTermImg(t){"), b = GC0.indexOf("\nasync function gcnWidgetData(", a); assert.ok(a >= 0 && b > a, "找不到 gcnTermImg");
  for (const [art, want] of [["real", REAL], ["now", NOW]]) {
    const c = env({ art: JSON.stringify(art) }, { SW7_HSEA: { 冬至: "winter" }, hbIsCl: () => false, sw7HomeEra: () => "tang" });
    vm.runInContext(HMDIR(Z0) + "\n" + GC0.slice(a, b) + "\nthis.u=gcnTermImg('冬至')", c);
    assert.equal(c.u, want + "home_tang_winter.webp");
  }
});

/* ---------- 首頁小膠囊：顯示要切去的那一種，按一下存起來、toast、重跑路由 ---------- */
function artBtn(art) {
  const toasts = [], routes = [];
  const mkEl = () => ({ attrs: {}, setAttribute(k, v) { this.attrs[k] = String(v) } });
  const c = env({ art: art === undefined ? undefined : JSON.stringify(art) }, { document: { createElement: mkEl }, vibrate() {}, toast: t => toasts.push(t), route: () => routes.push(1) });
  const a = Z0.indexOf("const hmArtCur="), b = Z0.indexOf("\nfunction hmGoBar(", a); assert.ok(a >= 0 && b > a, "找不到 hmArtCur～hmArtBtn");
  vm.runInContext(HMDIR(Z0) + "\n" + Z0.slice(a, b) + "\nthis.mk=hmArtBtn", c);
  return { c, toasts, routes, mk: c.mk, art: () => JSON.parse(c.__ls.get("m_homeArt") || "null") };
}
test("首頁小膠囊：預設顯示「🖼 寫實」，按了存 real、toast、重畫首頁；之後顯示「🖼 目前」，再按切回", () => {
  const t = artBtn();
  const b1 = t.mk(); assert.equal(b1.textContent, "🖼 寫實"); assert.equal(b1.id, "hmArt"); assert.equal(b1.className, "hm-art", "12/21 搬到頂欄：不再是底部小膠囊 hm-inst"); assert.equal(b1.attrs["aria-label"], "首頁畫風：換成寫實"); assert.equal(b1.attrs["data-to"], "real", "窄螢幕圖示照狀態換（🖼／🖌）");
  let stopped = 0; b1.onclick({ stopPropagation: () => stopped++ });
  assert.equal(t.art(), "real"); assert.deepEqual(t.toasts, ["🖼 首頁換成寫實畫風"]); assert.equal(t.routes.length, 1, "重跑路由（不整頁重新載入）"); assert.equal(stopped, 1);
  const b2 = t.mk(); assert.equal(b2.textContent, "🖼 目前"); assert.equal(b2.attrs["data-to"], "now"); assert.equal(b2.attrs["aria-label"], "首頁畫風：換回目前");
  b2.onclick({ stopPropagation() {} }); assert.equal(t.art(), "now"); assert.equal(t.toasts[1], "🖼 首頁換回目前的畫風"); assert.equal(t.mk().textContent, "🖼 寫實");
});
test("〔原始碼〕12/21 切換鈕搬到頂欄：底部那一列不再放它；首頁才放、跟帳號鈕（☁）包在同一欄、畫風在前；帳號鈕照舊；400 寬以下上下疊", () => {
  const G = Z0.slice(Z0.indexOf("function hmGoBar("), Z0.indexOf("\n/* 完全沒下過棋"));
  assert.ok(!G.includes("hmArtBtn"), "底部那一列不再放畫風切換鈕");
  assert.ok(Z0.includes("try{if(!hub)hmArtTop()}catch(e){}"), "每次重畫首頁換新一顆");
  assert.ok(Z0.includes("#hmArtCol{display:contents}"), "寬螢幕：照常並排");
  assert.ok(Z0.includes('#hmArt[data-to=now]::before{content:"🖌"}'), "窄螢幕兩種狀態圖示不同");
  assert.ok(/@media \(min-width:500px\)\{#hmArt\{font-size:12\.5px;font-weight:800;line-height:1;padding:7px 10px;width:auto/.test(Z0), "500 寬以上顯示字樣");
  assert.ok(/@media \(max-width:400px\)\{#hmArtCol\{display:inline-flex;flex:none;flex-direction:column/.test(Z0), "400 寬以下上下疊");
  const A = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07m6-acct.js"), "utf8");
  assert.ok(A.includes('c.id="acctChip"') && A.includes("tr.before(c)"), "帳號鈕（12/09 5.1.1(v)）不動");
});
/* 頂欄放置：假 DOM（有子層）跑 hmArtTop／hmArtAdopt，看順序、只在首頁、換新不重複、帳號鈕早來晚來都收進同一欄、離開首頁放回原位 */
function topbar(hash, withAcct) {
  const all = new Set();
  const node = (id, tag) => { const e = { id, tag: tag || "button", attrs: {}, kids: [], parentNode: null, setAttribute(k, v) { this.attrs[k] = String(v) },
    _out() { if (this.parentNode) { const k = this.parentNode.kids; k.splice(k.indexOf(this), 1); this.parentNode = null } },
    before(x) { x._out(); const k = this.parentNode.kids; k.splice(k.indexOf(this), 0, x); x.parentNode = this.parentNode; all.add(x) },
    append(x) { x._out(); this.kids.push(x); x.parentNode = this; all.add(x) },
    prepend(x) { x._out(); this.kids.unshift(x); x.parentNode = this; all.add(x) },
    remove() { this._out(); all.delete(this); for (const c of this.kids) all.delete(c) } }; return e };
  const bar = node("topbar", "div"); const tr = node("topRight", "span"); bar.append(tr);
  const acct = () => { const a = node("acctChip"); tr.before(a); return a };
  if (withAcct) acct();
  const loc = { hash }, timers = [];
  const c = env({}, { location: loc, vibrate() {}, toast() {}, route() {}, setTimeout: (f) => timers.push(f),
    document: { createElement: (t) => node("", t), getElementById: id => [...all, tr].find(k => k.id === id && (k === tr || k.parentNode)) || null } });
  const a = Z0.indexOf("const hmArtCur="), b = Z0.indexOf("\nfunction hmGoBar(", a);
  const t0 = Z0.indexOf("function hmArtHome("), t1 = Z0.indexOf("\nif(typeof window", t0);
  assert.ok(a >= 0 && b > a && t0 > 0 && t1 > t0, "找不到 hmArtBtn／hmArtTop");
  vm.runInContext(HMDIR(Z0) + "\n" + Z0.slice(a, b) + "\n" + Z0.slice(t0, t1) + "\nthis.top=hmArtTop", c);
  const flat = (n) => n.kids.map(k => k.kids.length || k.tag === "span" && k.id === "hmArtCol" ? k.id + "[" + flat(k) + "]" : k.id).join(",");
  return { loc, top: c.top, acct, run: () => { while (timers.length) timers.shift()() }, ids: () => flat(bar) };
}
test("頂欄：畫風鈕跟帳號鈕同一欄、畫風在前；帳號鈕晚來也收進來；重畫不重複；別的頁不放；離開首頁帳號鈕放回原位", () => {
  const t = topbar("#/", true); t.top(); t.run(); assert.equal(t.ids(), "hmArtCol[hmArt,acctChip],topRight");
  t.top(); t.run(); assert.equal(t.ids(), "hmArtCol[hmArt,acctChip],topRight", "重畫首頁換新一顆、不重複");
  const u = topbar("", false); u.top(); assert.equal(u.ids(), "hmArtCol[hmArt],topRight");
  u.acct(); u.run(); assert.equal(u.ids(), "hmArtCol[hmArt,acctChip],topRight", "帳號鈕晚來（07m6 tr.before）也收進同一欄");
  u.loc.hash = "#/settings"; u.top(); assert.equal(u.ids(), "acctChip,topRight", "離開首頁：拿掉畫風鈕和這一欄，帳號鈕放回原位（之後由 07m6 自己拿掉）");
  const v = topbar("#/cpu", true); v.top(); v.run(); assert.equal(v.ids(), "acctChip,topRight", "別的頁不放");
});

test("〔原始碼〕頂欄接線：離開首頁靠 hashchange 清掉；500 寬以上有字時不再放圖示；hm-ic／hm-st 兩種收合樣式", () => {
  assert.ok(Z0.includes('addEventListener("hashchange",()=>setTimeout(hmArtTop,70))'), "離開首頁要靠 hashchange 拿掉畫風鈕");
  assert.ok(Z0.includes('addEventListener("resize",()=>{clearTimeout(hmArtFit.t);hmArtFit.t=setTimeout(hmArtFit,120)})'), "轉向、分割畫面改寬度要重量");
  assert.ok(Z0.includes('#hmArt::before,#hmArt[data-to=now]::before{content:none}'), "500 寬以上有字：不能再疊一個圖示");
  assert.ok(Z0.includes('#hmArtCol.hm-ic>#hmArt{font-size:0;padding:0;width:36px;min-height:36px}#hmArtCol.hm-ic>#hmArt::before{content:"🖼";font-size:17px}#hmArtCol.hm-ic>#hmArt[data-to=now]::before{content:"🖌"}'), "hm-ic：只剩圖示");
  assert.ok(/#hmArtCol\.hm-st\{display:inline-flex;flex:none;flex-direction:column/.test(Z0), "hm-st：上下疊");
  assert.ok(Z0.includes("#hmArtCol>#hmArt,#hmArtCol>#acctChip{position:relative;z-index:2}"), "鈕疊在星晷小字框（z-index 1）上面，一定點得到");
  assert.ok(Z0.includes('#hmArtCol.hm-st>#acctChip::before{content:"☁";font-size:14px;line-height:1}'), "hm-st：帳號鈕也縮成圖示");
});
/* hmArtFit 實跑：假頂欄，高度、標題截不截照收合方式算；先藏畫風鈕量 main 的樣子，挑第一個不比 main 差的 */
function fit(table) {
  const cls = new Set(), b = { style: { display: "" } }, h1 = {};
  const mode = () => (b.style.display === "none" ? "base" : cls.has("hm-st") ? "hm-st" : cls.has("hm-ic") ? "hm-ic" : "");
  Object.defineProperty(h1, "scrollWidth", { get: () => table[mode()].ov ? 200 : 100 }); h1.clientWidth = 100;
  const R = (l, r) => ({ left: l, right: r, top: 0, bottom: 40, width: r - l });
  const bx = { getClientRects: () => [1], getBoundingClientRect: () => R(0, 100) }, sm = { closest: () => bx, getBoundingClientRect: () => R(0, 100) };
  const kid = { style: {}, getBoundingClientRect: () => (table[mode()].ol ? R(60, 90) : R(200, 230)) };   /* ol：這一欄的鈕跟星晷小字重疊 */
  const tb = { getBoundingClientRect: () => ({ height: table[mode()].h }), querySelector: q => (q === "h1" ? h1 : sm) };
  const col = { children: [kid], classList: { add: k => cls.add(k), remove: (...k) => k.forEach(x => cls.delete(x)) } };
  const c = env({}, { document: { getElementById: id => ({ hmArtCol: col, hmArt: b, topbar: tb })[id] || null } });
  const t0 = Z0.indexOf("function hmArtFit("), t1 = Z0.indexOf("\nfunction hmArtTop(", t0); assert.ok(t0 > 0 && t1 > t0, "找不到 hmArtFit");
  let placed = 0; c.clkPlace = () => placed++;
  vm.runInContext(Z0.slice(t0, t1) + "\nhmArtFit()", c);
  assert.ok(placed >= 3, "每種擺法量之前、量完都要叫 clkPlace 重排星晷小字");
  assert.equal(b.style.display, "", "量完畫風鈕要放回來");
  return [...cls].join(",");
}
test("hmArtFit：照 CSS 放得下就不動；有字會截標題就只剩圖示；圖示還會擠到換行或被星晷小字蓋就上下疊；都不行挑最好的", () => {
  const ok = { h: 63, ov: false };
  assert.equal(fit({ base: ok, "": ok, "hm-ic": ok, "hm-st": ok }), "", "放得下：不收合");
  assert.equal(fit({ base: ok, "": { h: 63, ov: true }, "hm-ic": ok, "hm-st": ok }), "hm-ic", "英文 500～594：有字會截標題 → 只剩圖示");
  assert.equal(fit({ base: ok, "": { h: 83, ov: false }, "hm-ic": { h: 83, ov: false }, "hm-st": { h: 65, ov: false } }), "hm-st", "英文 440：圖示也會擠到換行 → 上下疊（多 2px 可以）");
  assert.equal(fit({ base: ok, "": { h: 83, ov: true }, "hm-ic": { h: 83, ov: true }, "hm-st": { h: 90, ov: true } }), "", "都不行：挑重疊最少、標題沒截、最矮的（這裡三種一樣截，挑最矮）");
  assert.equal(fit({ base: { h: 83, ov: true }, "": { h: 83, ov: true }, "hm-ic": ok, "hm-st": ok }), "", "main 本來就截、就換行：不比 main 差就不動");
  /* 12/22 第三、四輪審查：星晷小字框會蓋到鈕 */
  assert.equal(fit({ base: ok, "": { h: 63, ov: false, ol: 1 }, "hm-ic": { h: 63, ov: false, ol: 1 }, "hm-st": { h: 65, ov: false } }), "hm-st", "英文 466：並排會被小字蓋 → 上下疊");
  assert.equal(fit({ base: ok, "": { h: 63, ov: false, ol: 1 }, "hm-ic": { h: 63, ov: false }, "hm-st": ok }), "hm-ic", "只剩圖示就不蓋 → 用圖示");
  assert.equal(fit({ base: { h: 63, ov: false, ol: 1 }, "": { h: 63, ov: false, ol: 1 }, "hm-ic": ok, "hm-st": ok }), "", "main 帳號鈕本來就被蓋：不比 main 差就不動");
  assert.equal(fit({ base: ok, "": { h: 63, ov: false, ol: 1 }, "hm-ic": { h: 70, ov: false, ol: 1 }, "hm-st": { h: 90, ov: false, ol: 1 } }), "", "都會被蓋：挑重疊最少、再來最矮的");
  assert.equal(fit({ base: ok, "": { h: 63, ov: false, ol: 1 }, "hm-ic": { h: 70, ov: false, ol: 1 }, "hm-st": { h: 90, ov: false } }), "hm-st", "都不合格時，重疊少的優先於矮的");
});

/* ---------- 設定頁、英文 ---------- */
test("〔混合〕設定頁「首頁畫風」一列（目前／寫實），設定房間放在支摘窗；按鈕事件存 homeArt、更新 .on、toast", () => {
  assert.ok(SET0.includes(`<div class="sec-t">首頁畫風</div><div class="opt" id="hmArtO"></div>`));
  assert.ok(SET0.indexOf('id="hmArtO"') > SET0.indexOf('<div class="sec-t">深淺色</div>'), "排在深淺色後面");
  const EP = vm.runInNewContext("(" + line(SM0, /const SM_EP=\{[^;]*\}/, "SM_EP").replace("const SM_EP=", "") + ")");
  assert.deepEqual(Array.from(EP.smWin), ["sec:#pt", "sec:#hmArtO"]);
  /* 事件那段實跑：假的 #hmArtO，按「寫實」再按「目前」 */
  const a = SET0.indexOf('    {const ao=v.querySelector("#hmArtO");'), b = SET0.indexOf("\n", SET0.indexOf("\n", a) + 1); assert.ok(a >= 0 && b > a, "找不到 #hmArtO 事件");
  const toasts = [], btns = [];
  const ao = { set innerHTML(h) { btns.length = 0; for (const m of h.matchAll(/<button data-hma="(\w+)" class="(on)?">([^<]+)<\/button>/g)) btns.push({ dataset: { hma: m[1] }, on: !!m[2], txt: m[3], classList: { toggle(k, v) { this.o.on = !!v } } }); btns.forEach(x => (x.classList.o = x)) }, querySelectorAll: () => btns };
  const c = env({}, { v: { querySelector: s => (s === "#hmArtO" ? ao : null) }, vibrate() {}, toast: t => toasts.push(t) });
  vm.runInContext(SET0.slice(a, b), c);
  assert.deepEqual(btns.map(x => [x.dataset.hma, x.txt, x.on]), [["now", "目前", true], ["real", "寫實", false]], "預設「目前」亮");
  btns[1].onclick(); assert.equal(c.__ls.get("m_homeArt"), '"real"'); assert.deepEqual(btns.map(x => x.on), [false, true]); assert.equal(toasts[0], "🖼 首頁換成寫實畫風");
  btns[0].onclick(); assert.equal(c.__ls.get("m_homeArt"), '"now"'); assert.deepEqual(btns.map(x => x.on), [true, false]); assert.equal(toasts[1], "🖼 首頁換回目前的畫風");
});
test("英文字典：首頁畫風、目前、寫實、小膠囊讀螢幕名稱、兩句 toast 都有英文", () => {
  const L = line(I18N0, /^Object\.assign\(I18N_EN,\{"首頁畫風":[\s\S]*?\}\);$/m, "07i18n 首頁畫風那一段");
  const c = vm.createContext({ I18N_EN: {} }); vm.runInContext(L, c);
  for (const k of ["首頁畫風", "目前", "寫實", "首頁畫風：換回目前", "首頁畫風：換成寫實", "首頁換成寫實畫風", "首頁換回目前的畫風"]) {
    assert.equal(typeof c.I18N_EN[k], "string", "缺 " + k); assert.ok(c.I18N_EN[k].length && !/[一-鿿]/.test(c.I18N_EN[k]), k + " 要是英文");
  }
});

/* ---------- 改壞驗證：每一處換回寫死，掃描和行為都要抓到；對照組（原本的程式）全過 ---------- */
test("〔混合〕改壞驗證：把呼叫點換回寫死的 data/homemap/、hmDir 不認 real、設定頁拿掉那一列，都抓得到", () => {
  const F = allFiles();
  assert.deepEqual(scan(F), [], "對照組：原本的程式掃描乾淨");
  const MUT = [
    ["m/07hmp-pano.js", "`${hmDir()}home_${v}_pano_${s}", "`data/homemap/home_${v}_pano_${s}"],
    ["m/07z-homemap.js", "return HMW[k]?`${hmDir()}${HMW[k].f}", "return HMW[k]?`data/homemap/${HMW[k].f}"],
    ["m/07y-hubmap.js", 'img:[hmDir()+(cl?"home_classic.webp":"home.webp")', 'img:[(cl?"data/homemap/home_classic.webp":"data/homemap/home.webp")'],
    ["m/07gc-native.js", 'return hmDir()+"home_"+pre+sea+".webp"}', 'return"data/homemap/home_"+pre+sea+".webp"}'],
    ["m/07w7-seasons.js", '!era?im0.src:hmDir()+"home_"+', '!era?im0.src:"data/homemap/home_"+'],
    ["m/07z-homemap.js", 'srcs=[hmDir()+"home_"+wv+', 'srcs=["data/homemap/home_"+wv+'],
  ];
  for (const [f, a, b] of MUT) {
    assert.equal(F[f].split(a).length, 2, f + " 改壞點要剛好出現一次：" + a);
    const bad = scan(Object.assign({}, F, { [f]: F[f].replace(a, b) }));
    console.log("改壞 " + f + "：" + a + " → " + b + "；掃描抓到 " + bad.length + " 處");
    assert.ok(bad.length >= 1, f + " 換回寫死要被掃描抓到");
  }
  /* 行為也抓得到：hmpSrc、hmwSrc 換回寫死後，寫實模式還是 homemap */
  assert.equal(hmpSrcOf("real", HMP0.replace(MUT[0][1], MUT[0][2]))("classic", "l"), NOW + "home_classic_pano_l.webp?v=p", "改壞的 hmpSrc 真的換回寫死了");
  assert.notEqual(hmpSrcOf("real", HMP0.replace(MUT[0][1], MUT[0][2]))("classic", "l"), hmpSrcOf("real")("classic", "l"));
  assert.notEqual(hmwSrcOf("real", "", Z0.replace(MUT[1][1], MUT[1][2]))("p34"), REAL + "home_p34.webp?v=w", "hmwSrc 換回寫死，寫實模式網址就不對");
  /* hmDir 不認 real（一律回原路徑）：預設照舊，寫實就錯 */
  const Zb = Z0.replace('store.get("homeArt","now")==="real"', 'store.get("homeArt","now")==="realx"');
  assert.notEqual(Zb, Z0, "hmDir 改壞點要套上");
  assert.equal(dirOf({}, Zb), NOW); assert.notEqual(dirOf({ art: JSON.stringify("real") }, Zb), REAL);
  /* 設定頁拿掉那一列：原始碼檢查抓得到 */
  const S2 = SET0.replace(`<div class="sec-t">首頁畫風</div><div class="opt" id="hmArtO"></div>`, "");
  assert.notEqual(S2, SET0); assert.ok(!S2.includes('id="hmArtO"'));
});

/* ---------- 12/19 審查 B1：寫實模式「入夜色調照開，其他先關」（開發者選單決定）；B2：sw.js 外觀快取收寫實圖 ---------- */
const W70 = M("07w7-seasons.js"), W6B = M("07w6b-scenedata.js"), W6C = M("07w6c-scenepoem.js"), SW0 = rd("xiangqi-lab", "src", "sw.js");
const cutA = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到 " + a.slice(0, 30)); return s.slice(i, j) };
/* vm 跑 07w7 的 SW7_PAGES、sw7Page0、sw7Page、sw7Fill 原文；其他依賴給假的（不下雨雪、入夜程度 0.8），看 box 有沒有 sw7-night */
function nightTone(src, W7 = W70) {
  const box = { innerHTML: "", querySelector: () => null };
  const c = vm.createContext({ sw7On: () => true, sw7ImgOk: () => true, sw7HomeNightA: () => .8, SW7_HSEA: {}, sw7TermFor: () => "冬至", sw7WxFor: () => null, SW7_AMB: {}, sw7SeaOf: () => "", sw7RM: () => false,
    sw7TdHas: () => false, sw7ClWx: () => false, sw7Tint: () => null, sw7ClCloud: () => false, sw7PolyCss: () => "", esc: x => x, SW7: {}, sw7Size() {}, sw7Leaf() {}, sw7Box() {} });
  vm.runInContext(cutA(W7, "const SW7_PAGES=[", "\n/* W107-L") + "\n" + cutA(W7, "function sw7Page(src){", "\n") + "\n" + cutA(W7, "function sw7Fill(R){", "\n/* 掛到頁上") + "\nthis.f=sw7Fill", c);
  const R = { P: { classList: { contains: () => false }, dataset: {} }, box, img: { getAttribute: () => src }, sig: "" };
  c.f(R); return /class="sw7-night"/.test(box.innerHTML);
}
test("寫實模式入夜色調照開：sw7Fill 對 homemap-real 首頁圖有 sw7-night，跟 homemap 一樣（對照組）", () => {
  assert.equal(nightTone("data/homemap/home.webp?v=1"), true, "對照組：水墨首頁入夜有色調");
  assert.equal(nightTone("data/homemap-real/home.webp?v=1"), true, "寫實首頁入夜也有色調");
  assert.equal(nightTone("data/homemap-real/home_classic_winter.webp?v=1"), true);
  assert.equal(nightTone("data/homemap-real/home_night.webp?v=1"), false, "本來就是夜景圖不再疊色調（跟水墨一樣）");
  assert.equal(nightTone("data/homemap/home_night.webp?v=1"), false);
});
test("寫實模式刻意關閉（開發者 12/19 選單）：朝代殘影 cyPage、點圖物件卡與粉牆黛瓦小故事（07w6b）、夜景詩句（07w6c）不認 homemap-real；水墨照舊（對照組）", () => {
  const cy = vm.runInNewContext(line(Y0, /^function cyPage\(src\)\{.*$/m, "07y cyPage") + "\ncyPage");
  assert.equal(cy("data/homemap/home_classic_winter.webp"), "home"); assert.equal(cy("data/homemap-real/home_classic_winter.webp"), "");
  const re6b = vm.runInNewContext(line(W6B, /^\{re:\/data\\\/homemap\\\/home\[_\.\]\/.*$/m, "07w6b 首頁條目").match(/^\{re:(\/.*?\/),D:/)[1]);
  assert.ok(re6b.test("data/homemap/home.webp")); assert.ok(!re6b.test("data/homemap-real/home.webp")); assert.ok(!re6b.test("data/homemap-real/home_snow.webp"));
  const onWall = vm.runInNewContext("(" + line(W6B, /\{n:"粉牆黛瓦",on:P=>.*?\|\|""\)/, "粉牆黛瓦 on").replace(/^\{n:"粉牆黛瓦",on:/, "") + ")");
  const P = src => ({ querySelector: () => ({ src }) });
  assert.equal(onWall(P("http://x/data/homemap/home_spring.webp")), true); assert.equal(onWall(P("http://x/data/homemap-real/home_spring.webp")), false);
  const era = vm.runInNewContext(cutA(W6C, "function spmEra(src) {", "\n/* 登記") + "\nspmEra");
  assert.equal(era("data/homemap/home_tang_night.webp"), "tang"); assert.equal(era("data/homemap-real/home_tang_night.webp"), null);
  const reg = vm.runInNewContext(line(W6C, /^\s*\{ re: \/\\\/homemap\\\/home\[\\w\]\*_night\\\.webp\/,.*$/m, "07w6c 首頁夜景熱區").match(/re: (\/.*?\/),/)[1]);
  assert.ok(reg.test("data/homemap/home_night.webp")); assert.ok(!reg.test("data/homemap-real/home_night.webp"));
  for (const [f, s] of [["07y", Y0], ["07w6b", W6B], ["07w6c", W6C]]) assert.ok(s.includes("寫實模式刻意關閉，開發者 12/19 選單決定"), f + " 要寫明刻意關閉");
});
/* sw.js 外觀快取那一條正則（xqlab-look） */
const lookRe = S => new RegExp(line(S, /if\(\/\\\/data\\\/\(boards\|[^)]*\)\\\/\/.*$/m, "sw.js 外觀快取正則").match(/if\(\/(.*?)\/\.test\(url\.pathname\)/)[1]);
test("sw.js 外觀快取（xqlab-look）收 homemap-real：寫實圖跟水墨圖一樣不跟版本走；不相干的資料夾照舊不收", () => {
  const re = lookRe(SW0);
  assert.ok(re.test("/data/homemap/home.webp")); assert.ok(re.test("/data/homemap-real/home.webp")); assert.ok(re.test("/xiangqi-lab/data/homemap-real/home_classic_winter_l1610.webp"));
  assert.ok(!re.test("/data/homemap-realx/home.webp")); assert.ok(!re.test("/data/story1/c1_home.webp"));
  /* preload-list 刻意不列 homemap-real（寫實圖不進預先下載）：清單裡沒有，而且寫明原因 */
  const PL = rd("xiangqi-lab", "tools", "preload-list.js");
  assert.ok(!/"homemap-real"/.test(line(PL, /^const DIRS=\[.*$/m, "preload DIRS"))); assert.ok(PL.includes("這裡刻意不列——寫實圖不進預先下載"));
});
test("〔混合〕改壞驗證（B1、B2）：sw7Fill 不認 homeReal、sw.js 拿掉 homemap-real、該關的 cyPage 改成會認寫實，都抓得到", () => {
  const a = "/^(home|homeAlt|homeReal|learn|battle|lobby)$/.test(o.k)&&!/_(dawn";
  assert.equal(W70.split(a).length, 2, "改壞點要剛好一次");
  const W7b = W70.replace(a, "/^(home|homeAlt|learn|battle|lobby)$/.test(o.k)&&!/_(dawn");
  console.log("改壞 07w7 sw7Fill：拿掉 homeReal → 寫實入夜色調 " + nightTone("data/homemap-real/home.webp", W7b) + "，水墨對照 " + nightTone("data/homemap/home.webp", W7b));
  assert.equal(nightTone("data/homemap-real/home.webp", W7b), false); assert.equal(nightTone("data/homemap/home.webp", W7b), true);
  const b = "|homemap|homemap-real|lobbymap|"; assert.equal(SW0.split(b).length, 2);
  const SWb = SW0.replace(b, "|homemap|lobbymap|"); console.log("改壞 sw.js：拿掉 homemap-real → 寫實圖進外觀快取 " + lookRe(SWb).test("/data/homemap-real/home.webp"));
  assert.ok(!lookRe(SWb).test("/data/homemap-real/home.webp")); assert.ok(lookRe(SWb).test("/data/homemap/home.webp"));
  const c0 = "/homemap\\/home_classic/.test(src)"; assert.equal(Y0.split(c0).length, 2);
  const cyb = vm.runInNewContext(line(Y0.replace(c0, "/homemap(-real)?\\/home_classic/.test(src)"), /^function cyPage\(src\)\{.*$/m, "cyPage") + "\ncyPage");
  console.log("改壞 07y cyPage：改成認寫實 → 寫實網址回 " + JSON.stringify(cyb("data/homemap-real/home_classic.webp")));
  assert.notEqual(cyb("data/homemap-real/home_classic.webp"), "", "改壞後會啟用＝上面那項會紅");
});

/* ---------- 12/22 iOS 建置 25 驗收：英文 iPhone 402 寬疊成一欄時，星晷小字被縮到 96 寬、往上壓到標題 ---------- */
test("〔原始碼〕疊成一欄時這一欄和 #topRight 都靠上；07z 包住 07w8 的 clkFitH（先放寬小字框、再量、再把小字移到鈕下面）", () => {
  assert.ok(Z0.includes("#hmArtCol.hm-st{display:inline-flex;flex:none;flex-direction:column;align-self:flex-start;"), "這一欄靠上，頂欄變高時不往下移");
  assert.ok(Z0.includes("#hmArtCol.hm-st~#topRight,#hmArtCol.hm-up,#hmArtCol.hm-up>#hmArt,#hmArtCol.hm-up>#acctChip,#hmArtCol.hm-up~#topRight{align-self:flex-start}"), "#topRight 也靠上（不然置中會跟著往下移，又疊到小字）；並排加 hm-up 時兩顆鈕和 #topRight 靠上");
  assert.ok(/if\(typeof clkFitH==="function"\)\{const f0=clkFitH;clkFitH=function\(\)\{/.test(Z0), "要包住 07w8 的 clkFitH（clkPlace 用全域名字叫它）");
  assert.ok(M("07w8-shichen.js").includes("x.style.maxWidth=Math.max(160,h.offsetLeft+h.offsetWidth-L)+\"px\";clkFitH()}"), "07w8 clkPlace 最後叫 clkFitH（包裝才接得到）");
});
/* 假頂欄：小字一行一個矩形；鈕的位置、#topRight 右緣、標題的 padding／max-height 都可以設 */
function clr({ st = true, on = true, mw = "160px", trRight = 227, lines, btns, trBtns = [], pb = 36, mh = "76px", upBy = 0, hash = "", runs = 1 }, Z = Z0) {
  const R = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t });
  const h = { style: { paddingBottom: "", maxHeight: "", removeProperty(k) { this[k === "max-height" ? "maxHeight" : "paddingBottom"] = "" }, setProperty(k, v, pr) { assert.equal(pr, "important", k + " 要寫 important（英文 ≤360 留白是 !important）"); this[k === "max-height" ? "maxHeight" : "paddingBottom"] = v } } };
  const nodes = lines.map(l => ({ data: l.t, rects: l.r.map(x => R(...x)) }));
  const sm = {}, bx = { offsetLeft: 12, style: { maxWidth: mw }, getClientRects: () => [1], querySelector: () => sm };
  const tb = { classList: { contains: k => k === "clk-on" && on }, getBoundingClientRect: () => R(0, 0, 402, 145), querySelector: () => bx };
  const cls = new Set(st ? ["hm-st", "hm-up"] : ["hm-up"]);   /* hm-up 故意先放：前置步驟要拿掉 */
  const up = () => (cls.has("hm-up") && !cls.has("hm-st") ? upBy : 0);
  const col = { classList: { contains: k => cls.has(k), add: k => cls.add(k), remove: k => cls.delete(k) }, children: btns.map(b => ({ getClientRects: () => [1], getBoundingClientRect: () => R(b[0], b[1] - up(), b[2], b[3] - up()) })) };
  const tr = { getBoundingClientRect: () => R(183, 80, trRight, 124), querySelectorAll: () => trBtns.map(b => ({ getClientRects: () => [1], getBoundingClientRect: () => R(...b) })) };
  const c = env({}, {
    location: { hash },
    document: {
      getElementById: id => ({ hmArtCol: col, topbar: tb, title: h, topRight: tr })[id] || null,
      createTreeWalker: () => { let i = 0; return { nextNode: () => nodes[i++] || null } },
      createRange: () => { let n; return { selectNodeContents: x => (n = x), getClientRects: () => n.rects } }
    },
    getComputedStyle: () => ({ paddingBottom: (parseFloat(h.style.paddingBottom) || pb) + "px", maxHeight: h.style.maxHeight || mh })
  });
  const t0 = Z.indexOf("function hmClkClear("), t1 = Z.indexOf("\nfunction hmArtTop(", t0); assert.ok(t0 > 0 && t1 > t0, "找不到 hmClkClear");
  const order = [];
  c.clkFitH = function () { order.push("07w8:" + bx.style.maxWidth + (cls.has("hm-up") ? "+up" : "")); h.style.paddingBottom = "" };
  const a0 = Z.indexOf("function hmArtHome("), a1 = Z.indexOf("\n", a0); assert.ok(a0 > 0, "找不到 hmArtHome");
  vm.runInContext(Z.slice(a0, a1) + "\n" + Z.slice(t0, t1) + "\nclkFitH()".repeat(runs), c);
  return { mw: bx.style.maxWidth, pb: h.style.paddingBottom, mh: h.style.maxHeight, order, last: c.hmClkClear.last, up: cls.has("hm-up") };
}
test("hmClkClear：疊成一欄時小字框放寬到 #topRight 右緣，小字哪一行疊到鈕就把標題底下留白和 max-height 一起加到移到鈕下面", () => {
  /* 英文 402（建置 25 驗收實量）：鈕 147～175、64～122；「✶ Timeless on the Cloud」那行 110～126 疊到 ☁ */
  const ship = { t: "✶ Timeless on the Cloud River", r: [[76, 110, 221, 126], [76, 124, 106, 140]] }, land = { t: "1–3 am", r: [[76, 109, 123, 126]] };
  let o = clr({ lines: [land, ship], btns: [[147, 64, 175, 92], [147, 94, 175, 122]] });
  assert.deepEqual(o.order, ["07w8:215px"], "先放寬（402 寬：#topRight 右緣 227 − 框左 12 ＝ 215）再交給 07w8 量高度");
  assert.equal(o.pb, "50px", "留白 36 ＋ (122＋2−110＝14)");
  assert.equal(o.mh, "90px", "英文 ≤480 的 max-height 76 也要加 14，不然留白加不上去（建置 25 就是這樣往上壓到標題）");
  /* 沒疊到：小字整行都在鈕的左邊或下面 → 不動 */
  o = clr({ lines: [land, { t: "⛵ Day 1 · Dongzhi", r: [[76, 124, 192, 140]] }], btns: [[147, 64, 175, 92], [147, 94, 175, 122]] });
  assert.equal(o.pb, "", "沒疊到：不加留白"); assert.equal(o.mh, "", "沒疊到：不改 max-height");
  /* #topRight 的鈕也算（建置 25 實量：卷軸鈕 183～227、80～124） */
  o = clr({ lines: [ship], btns: [[147, 64, 175, 92]], trBtns: [[183, 80, 227, 124]] });
  assert.equal(o.pb, "52px", "#topRight 的鈕疊到也要移：124＋2−110＝16");
  /* 最多 28px */
  o = clr({ lines: [{ t: "x", r: [[150, 60, 170, 76]] }], btns: [[147, 64, 175, 122]] });
  assert.equal(o.pb, "64px", "最多加 28px（36＋28）");
  /* 框本來就比較寬：不縮 */
  o = clr({ mw: "300px", lines: [land], btns: [[147, 64, 175, 92]] });
  assert.deepEqual(o.order, ["07w8:300px"], "框本來比 #topRight 右緣寬：不縮");
});
test("hmClkClear：並排（英文 440、中文 320）疊到鈕 → 先加 hm-up 讓鈕靠上再量；靠上就讓開了就不加留白，還疊才加；前置步驟先拿掉上次的 hm-up", () => {
  const ship = { t: "✶ Timeless", r: [[76, 110, 221, 126]] }, btns = [[147, 94, 175, 122]];
  let o = clr({ st: false, lines: [ship], btns, upBy: 20 });
  assert.deepEqual(o.order, ["07w8:215px"], "並排也放寬；前置步驟拿掉上次的 hm-up（交給 07w8 時沒有 +up）");
  assert.ok(o.up, "疊到 → 加 hm-up"); assert.equal(o.pb, "", "靠上之後鈕底 102，小字 110 開始：讓開了，不加留白");
  o = clr({ st: false, lines: [ship], btns, upBy: 4 });
  assert.ok(o.up); assert.equal(o.pb, "46px", "靠上只移 4：還疊（118＋2−110＝10）→ 36＋10");
  o = clr({ st: false, lines: [{ t: "1–3 am", r: [[76, 109, 123, 126]] }], btns, upBy: 20 });
  assert.ok(!o.up, "沒疊到：不加 hm-up（照 main 置中）"); assert.equal(o.pb, "", "沒疊到：不加留白");
});
test("hmClkClear：星晷沒開、首頁沒有畫風鈕（別的頁），都跟 main 一樣不動", () => {
  const ship = { t: "✶", r: [[76, 110, 221, 126]] }, btns = [[147, 94, 175, 122]];
  const o = clr({ on: false, lines: [ship], btns });
  assert.deepEqual(o.order, ["07w8:160px"], "星晷沒開：小字框不放寬");
  assert.ok(!o.up, "星晷沒開：上次的 hm-up 也要拿掉"); assert.equal(o.pb, ""); assert.equal(o.mh, "");
  const c = env({}, { document: { getElementById: () => null } });
  const t0 = Z0.indexOf("function hmClkClear("), t1 = Z0.indexOf("\nfunction hmArtTop(", t0);
  let called = 0; c.clkFitH = () => called++;
  vm.runInContext(Z0.slice(t0, t1) + "\nclkFitH();clkFitH()", c);
  assert.equal(called, 2, "別的頁：照樣交給 07w8，不丟錯");
});
test("hmClkClear：換到別頁（這一欄 70ms 後才拿掉）不放寬、不量；連叫兩次 clkFitH 留白不疊加；#topRight 疊在星晷框上面點得到（審查 #876）", () => {
  const ship = { t: "✶", r: [[76, 110, 221, 126]] }, btns = [[147, 64, 175, 92], [147, 94, 175, 122]];
  let o = clr({ lines: [ship], btns, hash: "#/hub/battle" });
  assert.deepEqual(o.order, ["07w8:160px"], "別頁：小字框不放寬"); assert.equal(o.pb, ""); assert.equal(o.mh, "");
  o = clr({ lines: [ship], btns, runs: 2 });
  assert.equal(o.pb, "50px", "連叫兩次：留白還是 36＋14，不會變 64"); assert.equal(o.mh, "90px", "max-height 也不疊加");
  assert.ok(Z0.includes("#hmArtCol~#topRight{position:relative;z-index:2}"), "#topRight 要疊在星晷框（z-index 1）上面");
});
/* 改壞驗證用的實跑：CSS 兩組靠上都要在；疊成一欄時船上那行疊到 #topRight 的卷軸鈕 → 放寬到 215、留白 36＋16、max-height 76＋16；
   並排時疊到 ☁ → 加 hm-up，靠上只移 4 還疊 → 留白 36＋10 */
function clrCheck(Z) {
  assert.ok(Z.includes("#hmArtCol.hm-st{display:inline-flex;flex:none;flex-direction:column;align-self:flex-start;"), "這一欄靠上");
  assert.ok(Z.includes("#hmArtCol.hm-st~#topRight,#hmArtCol.hm-up,#hmArtCol.hm-up>#hmArt,#hmArtCol.hm-up>#acctChip,#hmArtCol.hm-up~#topRight{align-self:flex-start}"), "#topRight、hm-up 靠上");
  const ship = { t: "✶", r: [[76, 110, 221, 126]] };
  let o = clr({ lines: [ship], btns: [[147, 64, 175, 92]], trBtns: [[183, 80, 227, 124]] }, Z);
  assert.equal(o.mw, "215px", "放寬"); assert.equal(o.pb, "52px", "留白"); assert.equal(o.mh, "92px", "max-height");
  o = clr({ st: false, lines: [ship], btns: [[147, 94, 175, 122]], upBy: 4 }, Z);
  assert.ok(o.up, "並排疊到要加 hm-up"); assert.equal(o.pb, "46px", "並排靠上後還疊：加 10");
  o = clr({ on: false, lines: [ship], btns: [[147, 94, 175, 122]] }, Z);
  assert.ok(!o.up, "星晷關了：上次的 hm-up 要拿掉");
  o = clr({ lines: [ship], btns: [[147, 64, 175, 92]], trBtns: [[183, 80, 227, 124]], hash: "#/me" }, Z);
  assert.equal(o.mw, "160px", "別頁不放寬");
  assert.ok(Z.includes("#hmArtCol~#topRight{position:relative;z-index:2}"), "#topRight 疊在框上面");
}
test("〔混合〕改壞驗證：不放寬、不加 max-height、#topRight 的鈕不算、兩種靠上拿掉，都抓得到（原樣是對照組，要過）", () => {
  clrCheck(Z0);
  const bad = [
    ["不放寬", Z0.replace("if(w>(parseFloat(bx.style.maxWidth)||0))bx.style.maxWidth=w+\"px\"", "void w")],
    ["不加 max-height", Z0.replace("if(mh>0)h.style.setProperty(\"max-height\",(mh+dy)+\"px\",\"important\")", "void mh")],
    ["留白沒寫 important", Z0.replace("h.style.setProperty(\"padding-bottom\",(pb+dy)+\"px\",\"important\")", "h.style.setProperty(\"padding-bottom\",(pb+dy)+\"px\")")],
    ["#topRight 的鈕不算", Z0.replace("...(tr?tr.querySelectorAll(\"button,.ib,[role=button]\"):[])", "")],
    ["這一欄不靠上", Z0.replace("flex-direction:column;align-self:flex-start;", "flex-direction:column;")],
    ["#topRight 不靠上", Z0.replace("#hmArtCol.hm-st~#topRight,#hmArtCol.hm-up", "#hmArtCol.hm-up")],
    ["並排不加 hm-up", Z0.replace("if(dy>0&&!col.classList.contains(\"hm-st\")){col.classList.add(\"hm-up\");dy=need()}", "")],
    ["星晷關了不拿掉 hm-up", Z0.replace("if(pre&&col)col.classList.remove(\"hm-up\");", "")],
    ["hm-up 的 CSS 拿掉", Z0.replace(",#hmArtCol.hm-up>#hmArt,#hmArtCol.hm-up>#acctChip,#hmArtCol.hm-up~#topRight{align-self:flex-start}", "{align-self:flex-start}")],
    ["別頁也放寬", Z0.replace("  if(!hmArtHome())return;", "")],
    ["#topRight 沒疊在框上面", Z0.replace("#hmArtCol~#topRight{position:relative;z-index:2}", "")],
    ["不包 clkFitH", Z0.replace("if(typeof clkFitH===\"function\"){const f0=clkFitH;clkFitH=function(){", "if(0){const f0=clkFitH;clkFitH=function(){")]
  ];
  for (const [k, Z] of bad) {
    assert.notEqual(Z, Z0, k + "：改壞沒套上");
    assert.throws(() => clrCheck(Z), undefined, k + "：沒抓到");
  }
});
/* ===== 12/22 W513：寬 360 以下首頁頂欄分兩排（標題＋鈕／星晷＋小字＋角色牌） ===== */
/* 真的跑 hmArtFit、hmClkClear：w＝視窗寬、on＝有沒有星晷、mcH／mcL＝角色牌高度與左緣 */
function nwRun({ w = 320, on = true, mcH = 40, mcL = 214, hash = "" }, Z = Z0) {
  const R = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t }), set = a => { const s = new Set(a); return { contains: k => s.has(k), add: k => s.add(k), remove: (...k) => k.forEach(x => s.delete(x)), toggle: (k, v) => (v ? s.add(k) : s.delete(k)), s } };
  const vars = {}, sm = {}, bx = { offsetLeft: 18, style: { maxWidth: "160px" }, getClientRects: () => [1], querySelector: () => sm };
  const tb = { classList: set(on ? ["clk-on"] : []), style: { setProperty: (k, v) => (vars[k] = v) }, getBoundingClientRect: () => R(0, 0, w, 90), querySelector: q => (q === ".clk-box" ? bx : null) };
  const col = { classList: set(["hm-st"]), children: [] }, b = { style: {} }, h = { style: { removeProperty() {}, setProperty() {} } }, mc = { getBoundingClientRect: () => R(mcL, 47, w - 6, 47 + mcH) };
  const c = env({}, { innerWidth: w, location: { hash }, document: { getElementById: id => ({ hmArtCol: col, hmArt: b, topbar: tb, title: h, meChip: mc, topRight: { getBoundingClientRect: () => R(200, 2, w - 6, 46), querySelectorAll: () => [] } })[id] || null, createTreeWalker: () => ({ nextNode: () => null }) }, getComputedStyle: () => ({}) });
  const a0 = Z.indexOf("function hmArtHome("), a1 = Z.indexOf("\n", a0), t0 = Z.indexOf("function hmArtFit("), t1 = Z.indexOf("\nfunction hmArtTop(", t0); assert.ok(a0 > 0 && t0 > 0 && t1 > t0);
  c.clkFitH = () => {}; vm.runInContext(Z.slice(a0, a1) + "\n" + Z.slice(t0, t1) + "\nvar clkPlace=()=>clkFitH();hmArtFit()", c);
  return { nw: tb.classList.contains("hm-nw"), st: col.classList.contains("hm-st"), mw: bx.style.maxWidth, x: vars["--nwx"] };
}
function nwCheck(Z) {
  let o = nwRun({}, Z); assert.ok(o.nw && !o.st, "320：分兩排，不疊成一欄"); assert.equal(o.mw, "190px", "小字框只到角色牌左邊（214 − 18 − 6）"); assert.equal(o.x, "0px");
  o = nwRun({ mcH: 49, mcL: 152 }, Z); assert.equal(o.x, "9px", "官階名折三行（49 高）：第二排多留 9"); assert.equal(o.mw, "128px");
  assert.ok(nwRun({ w: 360 }, Z).nw, "360 也分兩排"); assert.ok(!nwRun({ w: 361 }, Z).nw, "361 起照舊"); assert.ok(!nwRun({ on: false }, Z).nw, "沒有星晷不分");
  for (const x of ["html body #topbar.hm-nw.clk-on.hm-nw #title{padding-left:6px!important;padding-bottom:calc(66px + var(--nwx,0px))!important;white-space:nowrap!important}", "#topbar.hm-nw #meChip{position:absolute;", "#topbar.hm-nw #hmArtCol{display:inline-flex;flex:none;flex-direction:row;"]) assert.ok(Z.includes(x), "CSS：" + x.slice(0, 40));
  assert.ok(Z.includes('if(!hmArtHome()){try{document.getElementById("topbar").classList.remove("hm-nw")}catch(e){}'), "離開首頁要拿掉 hm-nw");
}
test("W513：寬 360 以下首頁頂欄分兩排，標題一行不折不截；小字框到角色牌左邊；角色牌變高時多留位置；361 起、沒有星晷照舊", () => nwCheck(Z0));
test("〔混合〕W513 改壞驗證：每種改壞都要抓到（原樣是對照組）", () => {
  nwCheck(Z0);
  for (const [n, Z] of [
    ["門檻改 320", Z0.replace("<=360&&!!tb.classList", "<=319&&!!tb.classList")], ["不看有沒有星晷", Z0.replace('!!tb.classList&&tb.classList.contains("clk-on")', "!!tb.classList")],
    ["小字框不縮到角色牌左邊", Z0.replace('if(w>0)bx.style.maxWidth=w+"px";tb.style', "tb.style")], ["角色牌變高不多留", Z0.replace('Math.ceil(mc.getBoundingClientRect().height)-40', "0")],
    ["標題照樣可以折行", Z0.replace("var(--nwx,0px))!important;white-space:nowrap!important}", "var(--nwx,0px))!important}")], ["離開首頁不拿掉", Z0.replace('try{document.getElementById("topbar").classList.remove("hm-nw")}catch(e){}', "")]
  ]) { assert.notEqual(Z, Z0, n + "：改壞沒套上"); assert.throws(() => nwCheck(Z), undefined, n + "：沒抓到"); }
});
