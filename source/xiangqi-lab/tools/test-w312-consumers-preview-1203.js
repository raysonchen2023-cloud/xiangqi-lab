// W312 第二步（#440 iMac Claude 2 審查「要改」）：預覽站上 XQ_CDN＝預覽站自己，00-util 補抓改打 XQ_CDN_LIVE（正式 CDN），
// 消費端「00-util 剛改成 CDN：等那次結果」原本比 indexOf(XQ_CDN)，在預覽站永遠不成立、馬上退回原圖；fall／maze／jhgate 三處重試打 XQ_CDN＋r，在預覽站重抓同一個 404。
// 修法：消費端比對與重試都用 (typeof XQ_CDN_LIVE==="string"?XQ_CDN_LIVE:XQ_CDN)；正式站、App 上兩個值一樣，行為不變。
// 不開瀏覽器：沿用 test-w109 的做法，把整個 07z 和 00-util 真的那幾行載進 vm，但 location 換成預覽網域，照瀏覽器順序觸發（擷取監聽先、元素 onerror 後）；附改壞驗證。
// 用法 node --test xiangqi-lab/tools/test-w312-consumers-preview-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db", p), "utf8").replace(/\r\n/g, "\n");
const SRC_Z = M("m/07z-homemap.js"), U = M("m/00-util.js").split("\n");
const pick = re => { const l = U.find(x => re.test(x)); assert.ok(l, "00-util 找不到 " + re); return l };
const SRC_U = [pick(/^const XQ_CDN=/), pick(/^function xqNat\(\)/), pick(/^const xqCdnRel=/), pick(/^addEventListener\("error"/)].join("\n");
const LIVE = "https://xiangqi-cdn.pages.dev/", PREV = "https://abc123.xiangqi-pr-preview.pages.dev/";
const LV = '(typeof XQ_CDN_LIVE==="string"?XQ_CDN_LIVE:XQ_CDN)';

function env(srcZ, host) {
  let H = null;
  const base = host || PREV, u = new URL("m/x.html", base);
  const loc = { href: u.href, origin: u.origin, pathname: u.pathname, hostname: u.hostname, hash: "#/" };
  const ctx = vm.createContext({ setTimeout: () => 0, clearTimeout: () => { }, requestAnimationFrame: () => 0, cancelAnimationFrame: () => { }, isFinite, Math, Object, String, JSON, URL,
    addEventListener: (t, f) => { if (t === "error") H = f }, location: loc, navigator: { userAgent: "" }, window: {} });
  vm.runInContext("const SHW_PG0={W:768,H:1376,el:38,home:'home',look0:[45,90],h:[.045,60,.0009]};", ctx);
  vm.runInContext(SRC_U, ctx); vm.runInContext(srcZ || SRC_Z, ctx);
  const img = { tagName: "IMG", dataset: {}, _src: "", complete: false, naturalWidth: 0, onerror: null, L: [], getAttribute(n) { return n === "src" ? this._src : null },
    get src() { return this._src }, set src(v) { this._src = v; this.complete = false; this.naturalWidth = 0 }, get currentSrc() { return this._src }, addEventListener(t, f) { this.L.push([t, f]) } };
  const P = { dataset: {}, isConnected: true, style: { setProperty() { }, removeProperty() { } }, querySelector: q => q === ":scope>img" ? img : null, querySelectorAll: () => [] };
  const fire = () => { H({ target: img }); if (img.onerror) img.onerror() };
  return { P, img, fire, R: s => vm.runInContext(s, ctx) };
}
const ORIG = "data/homemap/home.webp?v=1";
/* 首頁換寬版、同源 404：回傳第一次 404 之後還在不在等 CDN（hmw 沒退回）、補抓打到哪 */
function scenario(srcZ, host) {
  const { P, img, fire, R } = env(srcZ, host);
  img._src = ORIG; P.dataset.hmw = ""; P._hmSrc0 = ORIG;
  R("hmwSet")(P, "l1610");
  img.complete = true; fire();
  const r = { waiting: P.dataset.hmw === "l1610", src: img._src, cdn: R("XQ_CDN"), live: R("XQ_CDN_LIVE") };
  img.complete = true; fire();
  r.fellBack = P.dataset.hmw === "" && img._src === ORIG;
  return r;
}

test("預覽站：XQ_CDN 是預覽站自己、XQ_CDN_LIVE 是正式 CDN（前提）", () => {
  const r = scenario();
  assert.ok(r.cdn.startsWith(PREV), "XQ_CDN 是預覽站自己：" + r.cdn); assert.equal(r.live, LIVE);
});
test("預覽站：首頁寬版同源 404 → 00-util 改打正式 CDN，07z 先等那次結果，不會馬上退回原圖（審查重現的 0/5）", () => {
  const r = scenario();
  assert.ok(r.src.startsWith(LIVE) && /home_l1610\.webp/.test(r.src), "補抓打正式 CDN：" + r.src);
  assert.ok(r.waiting, "還在等 CDN，不能馬上退回");
  assert.ok(r.fellBack, "CDN 那次也失敗才退回原圖");
});
test("正式站：行為跟原本一樣（兩個常數相同）", () => {
  const r = scenario(null, "https://xiangqi.example.test/");
  assert.equal(r.cdn, LIVE); assert.equal(r.live, LIVE);
  assert.ok(r.src.startsWith(LIVE) && r.waiting && r.fellBack);
});
test("退路：沒有定義 XQ_CDN_LIVE 的環境（舊測試的 vm、只抽一行的測試）退回 XQ_CDN", () => {
  const c = vm.createContext({ XQ_CDN: "https://only.test/" });
  assert.equal(vm.runInContext(LV, c), "https://only.test/");
  vm.runInContext('var XQ_CDN_LIVE="https://live.test/"', c);
  assert.equal(vm.runInContext(LV, c), "https://live.test/");
});
test("〔原始碼〕8 個消費端都改用 LIVE 退路、沒有殘留 indexOf(XQ_CDN)／XQ_CDN+r／XQ_CDN+src／XQ_CDN+w（三處重試打正式 CDN、07xsm 回傳與比對同前綴）", () => {
  const want = { "07f-ship.js": 2, "07sw-scenewide.js": 1, "07z-homemap.js": 1, "09b-preload.js": 1, "07xsm-ximarket.js": 3, "07z9m-fall.js": 1, "07z9m-maze.js": 1, "07z9n-jhgate.js": 1 };
  for (const [f, n] of Object.entries(want)) {
    const s = M("m/" + f);
    assert.equal(s.split(LV).length - 1, n, f + " 用 LIVE 退路的處數");
    assert.ok(!/indexOf\(XQ_CDN\)|XQ_CDN\+(r|src|w)\b/.test(s), f + " 還有舊寫法");
  }
});
/* 07xsm（#440 複審要改①）：抽 xsmCdnAs、xsmSwapBad 真的那幾行進 vm，預覽網域下 XQ_CDN＝預覽站、XQ_CDN_LIVE＝正式 CDN */
const SRC_X = M("m/07xsm-ximarket.js");
function xsmFns(src) {
  const L = src.split("\n"), i = L.findIndex(l => l.startsWith("function xsmCdnAs(")), j = L.findIndex(l => l.startsWith("function xsmSwapBad("));
  assert.ok(i >= 0 && j >= 0, "07xsm 找不到 xsmCdnAs／xsmSwapBad");
  return [L[i], L[j], L[j + 1]].join("\n");
}
function xsmEnv(src) {
  const ctx = vm.createContext({ XQ_CDN: PREV + "m/", XQ_CDN_LIVE: LIVE, SCW_BAD: {}, XSM_BAD: {}, set: [],
    scwEntry: k => ({ k }), scwSrc: () => "data/ximarket/xsm_l1610.webp?v=3", xsmWk: () => "w" });
  vm.runInContext("function scwSet(P,v){set.push(v)}", ctx);
  vm.runInContext(xsmFns(src), ctx);
  return ctx;
}
const XIMG = rel => ({ dataset: { cdnTry: "1" }, getAttribute: n => n === "src" ? LIVE + rel : null });
test("07xsm 預覽站：00-util 已補抓到正式 CDN 的圖，xsmCdnAs 換算成同一個正式 CDN 網址（不會把好圖當壞圖，#169 那件不回來）", () => {
  const c = xsmEnv(SRC_X);
  const out = vm.runInContext("xsmCdnAs", c)(XIMG("data/ximarket/xsm_day.webp"), "data/ximarket/xsm_day.webp?v=2");
  assert.equal(out, LIVE + "data/ximarket/xsm_day.webp");
});
test("07xsm 預覽站：07sw 橫式圖從正式 CDN 預載失敗，xsmSwapBad 認得是橫式圖、記 SCW_BAD 退回原圖，不誤記 XSM_BAD", () => {
  const c = xsmEnv(SRC_X), P = { _scw: { key: "ximarket" }, dataset: { scw: "1" }, isConnected: true };
  vm.runInContext("xsmSwapBad", c)(P, LIVE + "data/ximarket/xsm_l1610.webp", true);
  assert.equal(c.SCW_BAD.ximarket, 1); assert.deepEqual(c.set, [""]); assert.deepEqual(Object.keys(c.XSM_BAD), []);
});
test("改壞驗證：07xsm 回傳或比對改回 XQ_CDN＋，預覽站上兩項都抓得到", () => {
  const bad1 = SRC_X.replace(`return ${LV}+src.split("?")[0]}`, 'return XQ_CDN+src.split("?")[0]}');
  const bad2 = SRC_X.replace(`src===${LV}+w.split("?")[0]`, 'src===XQ_CDN+w.split("?")[0]');
  assert.notEqual(bad1, SRC_X); assert.notEqual(bad2, SRC_X);
  assert.notEqual(vm.runInContext("xsmCdnAs", xsmEnv(bad1))(XIMG("data/ximarket/xsm_day.webp"), "data/ximarket/xsm_day.webp?v=2"), LIVE + "data/ximarket/xsm_day.webp", "改壞的回傳不是正式 CDN");
  const c = xsmEnv(bad2), P = { _scw: { key: "ximarket" }, dataset: { scw: "1" }, isConnected: true };
  vm.runInContext("xsmSwapBad", c)(P, LIVE + "data/ximarket/xsm_l1610.webp", true);
  assert.equal(c.SCW_BAD.ximarket, undefined, "改壞後認不出橫式圖");
});
test("改壞驗證：07z 改回比 indexOf(XQ_CDN)，預覽站就會馬上退回（抓得到）；對照組原始碼照樣在等", () => {
  const bad = SRC_Z.split(LV).join("XQ_CDN");
  assert.notEqual(bad, SRC_Z, "改壞要真的改到");
  assert.equal(scenario(bad).waiting, false, "改壞後預覽站不再等 CDN");
  assert.equal(scenario().waiting, true, "對照組照樣在等");
});
