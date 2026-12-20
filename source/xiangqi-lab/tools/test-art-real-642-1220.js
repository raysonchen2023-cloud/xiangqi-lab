// 12/20 寫實開關擴到學習、對戰、大廳、渡口場景（開發者 12/20 選單「併進同一個寫實開關」，642 張）：
//   首頁「🖼 寫實／目前」開關（07z hmArtCur，store homeArt，預設目前）切到寫實時，data/hubmap、lobbymap、shipmap、levels 有寫實版的那幾張，
//   改用 data/<資料夾>-real/ 同檔名；沒有寫實版的照舊。新模組 m/07ar-artreal.js（artReal／artRealKey／artRealBg／artRealList，排在 00-util 前面）。
// 驗法：vm 跑 07ar 全文、07z hmDir／hmArtCur 原文（store 用 00-util 原文）、00-util 的 CDN 補抓監聽原文，加上各頁組網址的函式原文
//   （07x2 LM_IMG、07y hbCupSrc／hbGate、07sw scwKey／scwSrc、07f shpPage／shpPxHtml）；靜態掃 m/*.js、src/*.js 去掉註解後的程式；附改壞驗證。
// 用法：node source/run-tests.js test-art-real-642-1220.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const SRC = path.join(__dirname, "..", "..");
const rd = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8").replace(/\r\n/g, "\n");
const M = f => rd("xiangqi-db", "m", f);
const line = (s, re, what) => { const m = s.match(re); assert.ok(m, "找不到 " + what); return m[0] };
const U0 = M("00-util.js"), Z0 = M("07z-homemap.js"), AR0 = M("07ar-artreal.js"), X20 = M("07x2-lobbymap.js"), Y0 = M("07y-hubmap.js"), SW0 = M("07sw-scenewide.js"), F0 = M("07f-ship.js");
const STORE = line(U0, /^const store=\{get\(k,d\)\{.*$/m, "00-util store");
const CDN = line(U0, /^const XQ_CDN=.*$/m, "00-util XQ_CDN");
const NAT = line(U0, /^function xqNat\(\)\{.*$/m, "00-util xqNat");
const REL = line(U0, /^const xqCdnRel=.*$/m, "00-util xqCdnRel");
const UERR = line(U0, /^addEventListener\("error",.*cdnTry.*$/m, "00-util 圖片錯誤監聽");
const HMDIR = line(Z0, /^function hmDir\(\)\{.*$/m, "07z hmDir"), HMCUR = line(Z0, /^const hmArtCur=.*$/m, "07z hmArtCur");
const { build, expand } = require("./gen-artreal-list.js");

/* 假的 <img>：src 照寫入原樣存；dataset 是一般物件 */
function img(src) { const o = { tagName: "IMG", dataset: {}, _s: src, onerror: null, getAttribute(k) { return k === "src" ? this._s : null } };
  Object.defineProperty(o, "src", { get() { return this._s.startsWith("http") ? this._s : "https://app.test/" + this._s }, set(v) { this._s = String(v) } });
  Object.defineProperty(o, "currentSrc", { get() { return this.src } }); return o }
/* 環境：照 m.html 的順序先跑 07ar、再跑 00-util 那幾行（錯誤監聽照登記順序輪），07z 的開關原文；art＝m_homeArt 存的值 */
function env(art, ar = AR0, extra = "") {
  const ls = new Map(); if (art !== undefined) ls.set("m_homeArt", JSON.stringify(art));
  const hs = [];
  const c = vm.createContext({ URL, location: { href: "https://app.test/", origin: "https://app.test", pathname: "/" }, navigator: { userAgent: "test" },
    localStorage: { getItem: k => ls.has(k) ? ls.get(k) : null, setItem: (k, v) => ls.set(k, v) },
    addEventListener: (t, f, cap) => { if (t === "error") hs.push(f) } });
  vm.runInContext(`${ar}\n${STORE}\n${CDN}\n${NAT}\n${REL}\n${UERR}\n${HMDIR}\n${HMCUR}\n${extra}\n` +
    "this.artReal=artReal;this.artRealKey=artRealKey;this.artRealBg=artRealBg;this.artRealList=artRealList;this.artRealHas=artRealHas;this.artRealHtml=artRealHtml;this.AR_BAD=AR_BAD;this.XQ=XQ_CDN;this.arSet=arSet;this.store=store;", c);
  /* 發一次錯誤事件：window 擷取監聽照登記順序，stopImmediatePropagation 之後都不輪；沒被擋才輪到元素自己的 onerror */
  c.fire = t => { let stop = false; const e = { target: t, stopImmediatePropagation() { stop = true }, stopPropagation() { stop = true } };
    for (const f of hs) { f(e); if (stop) break } if (!stop && typeof t.onerror === "function") t.onerror(e); return stop };
  c.nh = hs.length; return c;
}
const listOf = s => { const i = s.indexOf("/*AR_LIST_BEGIN*/"), j = s.indexOf("/*AR_LIST_END*/"); assert.ok(i >= 0 && j > i, "07ar 找不到 AR_LIST 記號"); return JSON.parse(JSON.stringify(vm.runInNewContext("(" + s.slice(i + 17, j) + ")"))) };

/* 每個資料夾各挑一張有寫實版、一張沒有的（hubmap 現有的 492 張全部都有寫實版，「沒有」挑學習頁不存在的宋朝版） */
const PICK = [["hubmap", "learn_classic_spring_night.webp", "learn_song.webp"], ["lobbymap", "lobby_tang_night_l1610.webp", "table_empty.webp"],
  ["shipmap", "port_qin_f.webp", "book1_cover.webp"], ["levels", "lv01_bg_dark.webp", "b2cg01_dawn_sweep.webp"]];

test("寫實清單：642 張、四個資料夾的張數對、內容雜湊對（少一筆、多一筆都會紅）", () => {
  const S = expand(listOf(AR0)), n = d => [...S].filter(k => k.startsWith(d + "/")).length;
  assert.equal(S.size, 642); assert.deepEqual([n("hubmap"), n("lobbymap"), n("shipmap"), n("levels")], [516, 52, 64, 10]);
  assert.equal(crypto.createHash("sha256").update([...S].sort().join("\n")).digest("hex"), "0f4c5a0e2e8c28a02b0e4d1e0315e86c41fe6944a2f3276c03ec63c47bf154e3");
  /* 07ar 自己的解法（arSet）跟產生腳本的 expand 一樣 */
  const c = env("real"); assert.deepEqual([...c.arSet()].sort(), [...S].sort());
  /* 產生腳本來回：build(展開) 就是原清單 */
  assert.deepEqual(build([...S].map(k => "data/" + k)), listOf(AR0));
  /* iMac 本機有 Astra 原始清單時，逐檔對照（CI 沒有這幾份檔，略過這段） */
  const O = path.join(SRC, "..", "output"), F = ["學習對戰/Astra-寫實-20261216/ASTRA-HUB-492-清單.json", "學習對戰/Astra-寫實-20261216/ASTRA-CUP-24-清單.json", "場景/Astra-續繪-20261216/ASTRA-LOBBYMAP-清單.json", "場景/Astra-續繪-20261216/ASTRA-SCENE-74-清單.json"].map(f => path.join(O, f));
  if (F.every(f => fs.existsSync(f))) assert.deepEqual([...S].sort(), F.flatMap(f => JSON.parse(fs.readFileSync(f, "utf8")).map(x => x.f.slice(5))).sort());
});

test("(a) 預設（沒存、存 now）網址一律不變；(b) 存 real：有寫實版的換到 -real、沒有的不換，?v= 照留", () => {
  for (const art of [undefined, "now", "xyz"]) { const c = env(art);
    for (const [d, y, n] of PICK) for (const f of [y, n]) { const u = "data/" + d + "/" + f + "?v=12"; assert.equal(c.artReal(u), u, String(art) + " " + u) } }
  const c = env("real");
  for (const [d, y, n] of PICK) {
    assert.equal(c.artReal("data/" + d + "/" + y + "?v=12"), "data/" + d + "-real/" + y + "?v=12", "有寫實版：" + d + "/" + y);
    assert.equal(c.artReal("data/" + d + "/" + y), "data/" + d + "-real/" + y, "沒有 ?v= 也行");
    assert.equal(c.artReal("data/" + d + "/" + n + "?v=12"), "data/" + d + "/" + n + "?v=12", "沒有寫實版：" + d + "/" + n);
  }
  /* 子資料夾、別的資料夾、首頁寫實資料夾都不碰；重複套不變；切回目前時 -real 網址退回原圖 */
  for (const u of ["data/shipmap/novel/ch01_3.webp", "data/shipmap/layers/sm_star.webp", "data/libmap/lib.webp", "data/homemap/home.webp", "data/homemap-real/home.webp", "", "x"]) assert.equal(c.artReal(u), u);
  assert.equal(c.artReal(c.artReal("data/hubmap/battle.webp?v=1")), "data/hubmap-real/battle.webp?v=1");
  assert.equal(c.artRealKey("data/hubmap-real/battle.webp?v=1"), "data/hubmap/battle.webp?v=1");
  c.store.set("homeArt", "now"); assert.equal(c.artReal("data/hubmap-real/battle.webp?v=1"), "data/hubmap/battle.webp?v=1", "切回目前：已經組好的 -real 網址也退回");
  c.store.set("homeArt", "real");
  /* CSS 背景兩層、過場清單、hmArtCur 不存在時 */
  assert.equal(c.artRealBg("data/shipmap/port_qin.webp"), "url(data/shipmap-real/port_qin.webp),url(data/shipmap/port_qin.webp)");
  assert.equal(c.artRealBg("data/shipmap/qq_ship.webp"), "url(data/shipmap/qq_ship.webp)");
  assert.deepEqual([...c.artRealList(["data/parkgate/yard.webp", "data/hubmap/battle_qin.webp", "data/hubmap/battle.webp"])],
    ["data/parkgate/yard.webp", "data/hubmap-real/battle_qin.webp", "data/hubmap/battle_qin.webp", "data/hubmap-real/battle.webp", "data/hubmap/battle.webp"]);
  const z = vm.createContext({ addEventListener() {} }); vm.runInContext(AR0 + ";this.r=artReal('data/hubmap/battle.webp')", z);
  assert.equal(z.r, "data/hubmap/battle.webp", "沒有 07z（hmArtCur）照原樣");
});

/* 各頁組網址的函式原文（不是自己重寫）：寫實時真的拿到 -real */
test("各頁組網址的函式：07x2 LM_IMG、07y hbCupSrc／hbGate、07sw scwSrc／scwKey、07f shpPage／shpPxHtml", () => {
  const LM = line(X20, /^const LM_IMG=.*$/m, "07x2 LM_IMG"), LMV = line(X20, /^const LM_IMGV=.*$/m, "LM_IMGV");
  const CUP = line(Y0, /^const hbCupSrc=.*$/m, "07y hbCupSrc"), GATE = line(Y0, /^function hbGate\(.*$/m, "07y hbGate");
  const KEY = line(SW0, /^const scwKey=.*$/m, "07sw scwKey"), SRCF = line(SW0, /^const scwSrc=.*$/m, "07sw scwSrc");
  const PAGE = line(F0, /^function shpPage\(.*$/m, "07f shpPage"), PX = F0.slice(F0.indexOf("function shpPxHtml(){"), F0.indexOf("function shpPxApply("));
  const ext = `const HB_IMGV="0700",SCW_IMGV="1125";const hbImg=(a)=>a;\n${LMV}\n${LM}\n${CUP}\n${GATE}\n${KEY}\n${SRCF}\n${PAGE}\n${PX}\nconst matchMedia=()=>({matches:false}),SHP_MOTE=[];\n` +
    "this.LM_IMG=LM_IMG;this.hbCupSrc=hbCupSrc;this.hbGate=hbGate;this.scwKey=scwKey;this.scwSrc=scwSrc;this.shpPage=shpPage;this.shpPxHtml=shpPxHtml;";
  const now = env("now", AR0, ext), real = env("real", AR0, ext);
  assert.match(now.LM_IMG("lobby_tang"), /^data\/lobbymap\/lobby_tang\.webp\?v=/); assert.match(real.LM_IMG("lobby_tang"), /^data\/lobbymap-real\/lobby_tang\.webp\?v=/);
  assert.match(real.LM_IMG("table_empty"), /^data\/lobbymap\/table_empty\.webp/, "棋桌小圖沒有寫實版");
  const P = s => ({ dataset: s ? { scw: "l1610" } : {} });
  assert.equal(now.hbCupSrc(P(1), "battle_red_qin"), "data/hubmap/battle_red_qin_l1610.webp?v=1125");
  assert.equal(real.hbCupSrc(P(1), "battle_red_qin"), "data/hubmap-real/battle_red_qin_l1610.webp?v=1125", "千秋盃橫式（CUP-24）");
  assert.equal(real.hbCupSrc(P(0), "battle_red"), "data/hubmap-real/battle_red.webp?v=0700");
  assert.deepEqual([...real.hbGate("⚔", "t", "s").img], ["data/hubmap-real/battle.webp", "data/hubmap/battle.webp"]);
  assert.deepEqual([...now.hbGate("⚔", "t", "s").img], ["data/hubmap/battle.webp"]);
  /* 橫式圖：鍵照原圖（寫實網址也找得到條目），網址照畫風 */
  assert.equal(real.scwKey("data/hubmap-real/learn_qin.webp?v=0700"), "hubmap/learn_qin");
  assert.equal(real.scwSrc({ f: "hubmap/learn_qin_l1610" }), "data/hubmap-real/learn_qin_l1610.webp?v=1125");
  assert.equal(now.scwSrc({ f: "hubmap/learn_qin_l1610" }), "data/hubmap/learn_qin_l1610.webp?v=1125");
  assert.equal(real.scwSrc({ f: "studymap/study_l1610" }), "data/studymap/study_l1610.webp?v=1125", "別的場景不碰");
  assert.match(real.shpPage("port_qin", "c", "s", []), /<img src="data\/shipmap-real\/port_qin\.webp"/);
  assert.match(now.shpPage("port_qin", "c", "s", []), /<img src="data\/shipmap\/port_qin\.webp"/);
  assert.equal(real.shpPxHtml(), "", "寫實星槎不疊原圖切的立體圖層"); assert.match(now.shpPxHtml(), /shp-px/);
  /* 07f 星槎頁：整段模板經過 artRealHtml；甲板底圖換寫實、別的圖不動 */
  assert.match(F0, /v\.innerHTML=\(typeof artRealHtml==="function"\?artRealHtml:String\)\(`<div class="pad shp">/);
  const H = '<img class="shp-base" src="data/shipmap/ship_map.webp?v=2300" alt=""><img src="data/shipmap/layers/sm_star.webp"><img src="data/stones/qin.webp">';
  assert.equal(real.artRealHtml(H), H.replace("data/shipmap/ship_map", "data/shipmap-real/ship_map")); assert.equal(now.artRealHtml(H), H);
});

test("(c) 寫實圖載不到：先讓 00-util 去 CDN 補抓，CDN 也失敗才換回原圖（補回 ?v=）、記住不再試，頁面自己的 onerror 不會當成原圖壞了", () => {
  const c = env("real"); assert.equal(c.nh, 2, "07ar、00-util 各掛一支");
  const u = c.artReal("data/hubmap/learn_qin.webp?v=0700"); assert.equal(u, "data/hubmap-real/learn_qin.webp?v=0700");
  let own = 0; const im = img(u); im.onerror = () => own++;
  assert.equal(c.fire(im), false); assert.equal(im.getAttribute("src"), c.XQ + "data/hubmap-real/learn_qin.webp", "第一次：00-util 改去 CDN");
  assert.equal(own, 1, "頁面 onerror 照舊輪到（07sw scwFail 這類會自己等 CDN）"); assert.equal(c.AR_BAD["hubmap/learn_qin.webp"], undefined);
  assert.equal(c.fire(im), true, "CDN 也失敗：07ar 接手、擋住後面");
  assert.equal(im.getAttribute("src"), "data/hubmap/learn_qin.webp?v=0700", "換回同名原圖、補回 ?v=");
  assert.equal(own, 1, "換回原圖那次不輪到頁面 onerror"); assert.equal(im.dataset.cdnTry, undefined, "清掉 cdnTry：原圖本機也載不到時 00-util 還能補抓");
  assert.equal(c.AR_BAD["hubmap/learn_qin.webp"], 1);
  /* 記住之後：同一張不再試，別張照舊 */
  assert.equal(c.artReal("data/hubmap/learn_qin.webp?v=1"), "data/hubmap/learn_qin.webp?v=1");
  assert.equal(c.artReal("data/hubmap-real/learn_qin.webp?v=1"), "data/hubmap/learn_qin.webp?v=1", "已經組好的寫實網址也退回");
  assert.equal(c.artReal("data/hubmap/learn_han.webp?v=1"), "data/hubmap-real/learn_han.webp?v=1");
  /* 原圖再載不到：07ar 不插手，照舊 00-util 補抓 */
  assert.equal(c.fire(im), false); assert.equal(im.getAttribute("src"), c.XQ + "data/hubmap/learn_qin.webp");
  /* 已知壞掉的寫實圖又被別的 <img> 用到（舊網址）：第一次就換，不再等 CDN */
  const im2 = img("data/hubmap-real/learn_qin.webp?v=0700"); assert.equal(c.fire(im2), true); assert.equal(im2.getAttribute("src"), "data/hubmap/learn_qin.webp?v=0700");
  /* 頁面 onerror 在等 CDN 時換了網址（07y 夜景退日景：直接換成 CDN 上的日景寫實圖）：那張也失敗就換回原圖，不會卡住 */
  const n = c.artReal("data/lobbymap/lobby_tang_night.webp?v=2215"), im3 = img(n);
  im3.onerror = function () { this.onerror = null; this.src = this.src.replace("_night.", ".") };
  c.fire(im3); assert.equal(im3.getAttribute("src"), c.XQ + "data/lobbymap-real/lobby_tang.webp");
  assert.equal(c.fire(im3), true); assert.equal(im3.getAttribute("src"), "data/lobbymap/lobby_tang.webp?v=2215", "?v= 照資料夾補回");
  assert.equal(c.AR_BAD["lobbymap/lobby_tang_night.webp"], undefined, "夜景寫實沒在 CDN 真的試過，不記壞");
  /* 原圖、別的資料夾、首頁寫實：07ar 不插手 */
  for (const s of ["data/hubmap/battle.webp?v=1", "data/scene/x.webp", "data/homemap-real/home.webp?v=1"]) { const t = img(s); assert.equal(c.fire(t), false); assert.equal(t.getAttribute("src"), c.XQ + s.replace(/\?.*$/, "")) }
  assert.deepEqual(Object.keys(c.AR_BAD).sort(), ["hubmap/learn_qin.webp", "lobbymap/lobby_tang.webp"]);
  assert.equal(c.store.get("homeArt"), "real", "不動畫風設定");
});

/* ---------- (d) 靜態掃描：程式碼（去掉註解）裡組這四個資料夾網址的地方都要經過 artReal ---------- */
/* 去註解（照 test-home-art-toggle-1219.js 那一支，同一套）：認字串、反引號 ${}、正規式字面值；註解換成空白、長度不變 */
const RX_BEFORE = /[(,=:[!&|?{};+\-*%<>~^]$|(^|[^\w$])(return|typeof|case|do|else|in|of|new|delete|void|throw|yield|await)$/;
function stripComments(s) {
  const o = s.split(""), st = []; let i = 0, mode = "code", q = "", depth = 0;
  const blank = (a, b) => { for (let k = a; k < b; k++) if (o[k] !== "\n") o[k] = " " };
  while (i < s.length) {
    const c = s[i], d = s[i + 1];
    if (mode === "str") { if (c === "\\") { i += 2; continue } if (c === q) mode = "code"; else if (q === "`" && c === "$" && d === "{") { st.push(depth); depth = 0; mode = "code"; i += 2; continue } i++; continue }
    if (mode === "re") { if (c === "\\") { i += 2; continue } if (c === "[") mode = "rec"; else if (c === "/") mode = "code"; i++; continue }
    if (mode === "rec") { if (c === "\\") { i += 2; continue } if (c === "]") mode = "re"; i++; continue }
    if (c === "/" && d === "/") { const e = s.indexOf("\n", i); const j = e < 0 ? s.length : e; blank(i, j); i = j; continue }
    if (c === "/" && d === "*") { const e = s.indexOf("*/", i + 2); const j = e < 0 ? s.length : e + 2; blank(i, j); i = j; continue }
    if (c === "'" || c === '"' || c === "`") { mode = "str"; q = c; i++; continue }
    if (c === "/") { const pre = s.slice(Math.max(0, i - 12), i).replace(/\s+$/, ""); if (!pre || RX_BEFORE.test(pre)) { mode = "re"; i++; continue } }
    if (c === "{") depth++;
    if (c === "}") { if (depth === 0 && st.length) { depth = st.pop(); mode = "str"; q = "`"; i++; continue } depth--; }
    i++;
  }
  return o.join("");
}
/* 刻意不套的（檔、該行要有的字、原因） */
const ALLOW = [
  ["m/07mnf-mainfilm.js", "MNF_IMG=", "開場電影的鏡頭圖，跟 story1 其他鏡頭一套，不換畫風"],
  ["m/07mnf-mainfilm.js", "novel:{u:", "開場電影的鏡頭圖（小說插畫），不換畫風"],
  ["m/07f-ship.js", "PZ_SRC0=\"data/shipmap/page_canju.webp\"", "常數；用的地方（pzSet、pzScw）都套 artReal"],
  ["m/07s-qqgate.js", "QQG_SHIP=\"data/shipmap/qq_ship.webp\"", "常數；用的地方（qqg-sh）套 artReal"],
  ["m/07-legend.js", "fb:\"data/levels/", "常數；用的地方（bk-fb 背景）套 artRealBg"],
  ["m/07f-ship.js", 'src0="data/shipmap/port_"+k+(full?"_f":"")+".webp",pre=scwPre(v,src0);', "渡口 portScw：只當橫式圖的鍵和原圖網址；底圖 shpPage、橫式圖 scwSrc、換回直圖 07sw scwSet 都已套（原文給 test-w107-port-l1610 對照）"],
  ["m/07f-ship.js", 'scwSrc(LE):"data/shipmap/ship_map.webp?v="+SHP_IMGV}', "星槎頁模板跨好幾行，整段 innerHTML 經過 artRealHtml（下面另外確認；原文給 test-ship-map-l1610-1128 對照）"],
];
const LIT = /data\/(hubmap|lobbymap|shipmap|levels)\//g;
function scan(files) {
  const bad = [], used = new Set();
  for (const [f, s] of Object.entries(files)) {
    const C = stripComments(s); assert.equal(C.length, s.length);
    let m; LIT.lastIndex = 0;
    while ((m = LIT.exec(s))) {
      if (/^\s/.test(C[m.index])) continue;   /* 在註解裡 */
      const ls = s.lastIndexOf("\n", m.index) + 1, le = s.indexOf("\n", m.index), L = s.slice(ls, le < 0 ? s.length : le), CL = C.slice(ls, le < 0 ? s.length : le);
      if (/artReal/.test(CL)) continue;
      const a = ALLOW.find(([af, w]) => af === f && L.includes(w)); if (a) { used.add(a); continue }
      bad.push(f + ":" + (s.slice(0, m.index).split("\n").length) + "：" + L.slice(Math.max(0, m.index - ls - 40), m.index - ls + 60));
    }
  }
  return { bad, used };
}
function allFiles() {
  const out = {};
  for (const [d, rel] of [[path.join(SRC, "xiangqi-db", "m"), "m/"], [path.join(SRC, "xiangqi-lab", "src"), "src/"]])
    for (const f of fs.readdirSync(d).filter(f => f.endsWith(".js")).sort()) out[rel + f] = fs.readFileSync(path.join(d, f), "utf8").replace(/\r\n/g, "\n");
  return out;
}

test("(d)〔原始碼〕m/*.js、src/*.js 組 data/hubmap、lobbymap、shipmap、levels 網址的地方都經過 artReal（漏掉的列出來）", () => {
  const F = allFiles(); assert.ok(Object.keys(F).length > 150, "要真的掃到模組（掃到 " + Object.keys(F).length + " 支）");
  const { bad, used } = scan(F);
  assert.deepEqual(bad, [], "沒經過 artReal：\n" + bad.join("\n"));
  assert.equal(used.size, ALLOW.length, "刻意不套的清單每一條都還用得到（沒用到的要拿掉）");
  /* 掃不到字面值、要另外確認的：07sw scwSrc 用 "data/"+e.f 組橫式圖網址、scwSet 換回直圖 */
  assert.match(line(SW0, /^const scwSrc=.*$/m, "scwSrc"), /artReal\(u\)/);
  assert.match(SW0, /const src=k\?scwSrc\(e\):typeof artReal==="function"\?artReal\(o\.src0\):o\.src0;/);
  /* 有套 artReal 的地方數一數（少了表示有人改回去；多了請更新這個數字） */
  const n = Object.values(F).reduce((a, s) => a + (stripComments(s).match(/\bartReal(Bg|List|Has)?\(/g) || []).length, 0);
  assert.ok(n >= 30, "artReal* 呼叫數 " + n);
  /* 07ar 排在 00-util 前面（錯誤監聽要先輪到） */
  const H = rd("xiangqi-db", "m.html"), a = H.indexOf("//#include m/07ar-artreal.js"), u = H.indexOf("//#include m/00-util.js");
  assert.ok(a > 0 && a < u, "m.html：07ar 要排在 00-util 前面");
  /* 掃描本身會抓 */
  assert.equal(scan({ a: 'const u="data/hubmap/a.webp";' }).bad.length, 1, "雙引號");
  assert.equal(scan({ a: "const u=`url(data/shipmap/port_${k}.webp)`;" }).bad.length, 1, "反引號");
  assert.equal(scan({ a: '/* "data/levels/a.webp" */\nconst x=1;// data/lobbymap/x\n' }).bad.length, 0, "註解裡的不算");
  assert.equal(scan({ a: 'const r=/data\\/hubmap\\/learn/;' }).bad.length, 0, "正規式（跳脫的斜線）不算");
  assert.equal(scan({ a: 'const u=artReal("data/hubmap/a.webp");' }).bad.length, 0);
});

test("改壞驗證：拿掉一處 artReal、拿掉清單一筆、拿掉錯誤監聽的擋下、scwKey 不認寫實，都要被抓到", () => {
  /* ① 07x2 LM_IMG 改回寫死：掃描抓到、行為也抓到 */
  const LM = line(X20, /^const LM_IMG=.*$/m, "LM_IMG"), LMbad = "const LM_IMG=n=>`data/lobbymap/${n}.webp?v=${LM_IMGV}`;";
  console.log("改壞①：" + LM.slice(0, 60) + "… → " + LMbad);
  const F = allFiles(); F["m/07x2-lobbymap.js"] = F["m/07x2-lobbymap.js"].replace(LM, LMbad);
  assert.notEqual(F["m/07x2-lobbymap.js"], X20, "改壞有套上");
  assert.equal(scan(F).bad.length, 1, "掃描要抓到 07x2");
  const c1 = env("real", AR0, `const LM_IMGV="1";${LMbad};this.LM_IMG=LM_IMG;`), c0 = env("real", AR0, `const LM_IMGV="1";${LM};this.LM_IMG=LM_IMG;`);
  assert.notEqual(c1.LM_IMG("lobby"), c0.LM_IMG("lobby"), "行為：改壞後拿不到寫實網址"); assert.equal(c0.LM_IMG("lobby"), "data/lobbymap-real/lobby.webp?v=1");
  /* ② 清單拿掉一筆（lobbymap 的 lobby）：張數、雜湊都紅，lobby 拿不到寫實 */
  const L = listOf(AR0), L2 = Object.assign({}, L, { lobbymap: L.lobbymap.replace(/(^| )lobby\*( |$)/, "$1lobby!$2") });
  assert.notEqual(L2.lobbymap, L.lobbymap, "改壞有套上");
  const AR2 = AR0.replace(/\/\*AR_LIST_BEGIN\*\/[\s\S]*?\/\*AR_LIST_END\*\//, "/*AR_LIST_BEGIN*/" + JSON.stringify(L2) + "/*AR_LIST_END*/");
  console.log("改壞②：lobbymap 的 lobby* → lobby!（拿掉 lobby.webp 一筆）");
  assert.equal(expand(L2).size, 641); assert.equal(env("real", AR2).artReal("data/lobbymap/lobby.webp"), "data/lobbymap/lobby.webp");
  /* ③ 錯誤監聽不擋：頁面 onerror 會在換回原圖那次也被叫到；④ 監聽拿掉：CDN 失敗後不換回原圖 */
  const AR3 = AR0.replace("if(artRealOnErr(e.target)&&e.stopImmediatePropagation)e.stopImmediatePropagation()", "artRealOnErr(e.target)");
  const AR4 = AR0.replace(/^if\(typeof addEventListener==="function"\)addEventListener\("error".*$/m, "");
  assert.notEqual(AR3, AR0, "改壞③有套上"); assert.notEqual(AR4, AR0, "改壞④有套上"); console.log("改壞③：拿掉 stopImmediatePropagation；改壞④：拿掉錯誤監聽");
  for (const [ar, what] of [[AR3, "③"], [AR4, "④"]]) {
    const c = env("real", ar); let own = 0; const im = img(c.artReal("data/shipmap/port_qin.webp")); im.onerror = () => own++;
    c.fire(im); c.fire(im);
    assert.ok(own === 2 || im.getAttribute("src") !== "data/shipmap/port_qin.webp", "改壞" + what + "要被抓到");
  }
  /* ⑤ scwKey 不認寫實網址：寫實圖找不到橫式圖條目 */
  const KEY = line(SW0, /^const scwKey=.*$/m, "scwKey"), KEYbad = 'const scwKey=src=>{const m=/(?:^|\\/)data\\/([^?#]+?)\\.webp(?:[?#]|$)/.exec(src||"");return m?m[1]:""};';
  console.log("改壞⑤：scwKey 拿掉 artRealKey");
  const k0 = env("real", AR0, KEY + ";this.k=scwKey('data/hubmap-real/learn.webp?v=1')").k, k1 = env("real", AR0, KEYbad + ";this.k=scwKey('data/hubmap-real/learn.webp?v=1')").k;
  assert.equal(k0, "hubmap/learn"); assert.notEqual(k1, k0, "改壞⑤要被抓到");
});

/* 12/20 iMac Claude 1 預驗發現：渡口上色 07p pcSet 的退圖鏈（全彩 _f → 上色 _c → 原圖）同源第一次 404 就跳下一張，
   不等 00-util 去 CDN 補抓；寫實圖只放 CDN，結果三張寫實都被跳過、AR_BAD 記錯，渡口永遠是原圖。修法跟 07z hmwFail 同一招：
   src 已經指到 XQ_CDN、cdnTry 剛設好，先等 CDN 那一次，CDN 也失敗才換下一張。 */
const P0 = M("07p-portcolor.js");
function pcRun(src07p) {
  const fn = line(src07p, /^function pcSet\(img,src,orig\)\{.*(\n  .*)?$/m, "07p pcSet");
  const img = { dataset: {}, closest: () => null, onerror: null, src: "" };
  const ctx = { XQ_CDN: "https://cdn.example/", pcIfx() {}, img };
  vm.runInNewContext(fn + "\npcSet(img,['data/shipmap-real/port_tang_f.webp','data/shipmap-real/port_tang_c.webp'],'data/shipmap/port_tang.webp');", ctx);
  const seen = [img.src];
  /* 模擬：同源 404 → 00-util 擷取監聽先改去 CDN（設 cdnTry），接著輪到元素自己的 onerror */
  const fail = () => { if (!img.dataset.cdnTry && !img.src.startsWith(ctx.XQ_CDN)) { img.dataset.cdnTry = "1"; img.src = ctx.XQ_CDN + img.src } if (img.onerror) img.onerror(); seen.push(img.src) };
  fail();
  return { img, seen, fail };
}
test("渡口上色退圖鏈：同源載不到先等 00-util 的 CDN 補抓，不馬上跳下一張；CDN 也失敗才換下一張", () => {
  const r = pcRun(P0);
  assert.equal(r.seen[1], "https://cdn.example/data/shipmap-real/port_tang_f.webp", "第一次錯誤後應該停在 CDN 的全彩寫實圖");
  r.fail();   /* CDN 那次也失敗 */
  assert.equal(r.img.src, "data/shipmap-real/port_tang_c.webp", "CDN 也失敗才換上色那張");
  assert.equal(r.img.dataset.cdnTry, undefined, "換下一張要清掉 cdnTry，00-util 才會再去 CDN 補抓");
});
test("改壞驗證：pcSet 拿掉「先等 CDN」那一段，第一次錯誤就跳下一張，抓得到", () => {
  const a = 'if(img.dataset&&img.dataset.cdnTry&&typeof XQ_CDN==="string"&&u.indexOf(XQ_CDN)===0&&img._pcCdn!==u){img._pcCdn=u;return}';
  assert.equal(P0.split(a).length, 2, "改壞點要剛好出現一次");
  const r = pcRun(P0.replace(a, ""));
  assert.notEqual(r.seen[1], "https://cdn.example/data/shipmap-real/port_tang_f.webp");
});
