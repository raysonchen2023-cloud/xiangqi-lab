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
/* 判斷某個位置在不在註解裡：同一行前面有 //（不是 :// 網址）、或在還沒關的 /* 裡、或在 HTML 註解 <!-- --> 裡 */
function inComment(s, i) {
  const ls = s.lastIndexOf("\n", i) + 1, pre = s.slice(ls, i);
  for (let k = pre.indexOf("//"); k >= 0; k = pre.indexOf("//", k + 1)) {   /* 前面不是「:」（網址），而且 // 前面的引號都成對（不在字串裡） */
    const h = pre.slice(0, k); if (pre[k - 1] === ":") continue;
    if (['"', "'", "`"].every(q => (h.split(q).length - 1) % 2 === 0)) return true;
  }
  const bo = s.lastIndexOf("/*", i), bc = s.lastIndexOf("*/", i); if (bo > bc) return true;
  const ho = s.lastIndexOf("<!--", i), hc = s.lastIndexOf("-->", i); if (ho > hc && ho >= ls) return true;
  return false;
}
function scan(files) {
  const bad = [];
  for (const [f, s] of Object.entries(files)) {
    const re = /["'`]data\/homemap\//g; let m;
    while ((m = re.exec(s))) {
      const ls = s.lastIndexOf("\n", m.index) + 1, le = s.indexOf("\n", m.index), L = s.slice(ls, le < 0 ? s.length : le);
      if (/^function hmDir\(\)\{/.test(L)) continue;
      if (inComment(s, m.index)) continue;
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
  const b1 = t.mk(); assert.equal(b1.textContent, "🖼 寫實"); assert.equal(b1.id, "hmArt"); assert.match(b1.className, /\bhm-inst\b/); assert.equal(b1.attrs["aria-label"], "首頁畫風：換成寫實");
  let stopped = 0; b1.onclick({ stopPropagation: () => stopped++ });
  assert.equal(t.art(), "real"); assert.deepEqual(t.toasts, ["🖼 首頁換成寫實畫風"]); assert.equal(t.routes.length, 1, "重跑路由（不整頁重新載入）"); assert.equal(stopped, 1);
  const b2 = t.mk(); assert.equal(b2.textContent, "🖼 目前"); assert.equal(b2.attrs["aria-label"], "首頁畫風：換回目前");
  b2.onclick({ stopPropagation() {} }); assert.equal(t.art(), "now"); assert.equal(t.toasts[1], "🖼 首頁換回目前的畫風"); assert.equal(t.mk().textContent, "🖼 寫實");
});
test("〔原始碼〕小膠囊放進底部那一條：有「加到主畫面」時同一列；沒有時照樣放在快速對局上面、下載 App 照舊不出", () => {
  const G = Z0.slice(Z0.indexOf("function hmGoBar("), Z0.indexOf("\n/* 完全沒下過棋"));
  assert.ok(G.includes("let ab=null;try{ab=hmArtBtn()}catch(e){}if(ab)row.append(ab);"));
  assert.ok(G.includes("if(!ib&&ab){if(ap)ap.remove();bar.insertBefore(row,b)}"));
  assert.ok(Z0.includes(".hm-pills{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}"), "一列放不下會換行");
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
