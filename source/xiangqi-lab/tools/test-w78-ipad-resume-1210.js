// W78（12/10，建置 16 的 iPad Air 4 實機，iPadOS 26.2）：切到別的 App 再回來，整頁停在 1.673 倍（820／490），開頭畫面破版，「還原大小」也救不回。
// 修法：iOS App 一開就把 viewport 的最大倍數固定在 1（m/07x-zoom.js zmNatLock）。網頁版、Android 不動。
// 同一個原因的第二個症狀：100vw 停在 490、100lvw 是 820，3D 棋盤只剩左邊 490 寬。修法：量到不同才把樣式單位換成 lvw、lvh（zmVuFix）。
// 這支在 vm 裡跑 07x 整份，看載入後 viewport 變成什麼；系統夾住倍數的效果只有實機驗得到（原版 6 輪壞 5 輪，修正後 8 輪都正常）。
// 用法：node --test xiangqi-lab/tools/test-w78-ipad-resume-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07x-zoom.js"), "utf8").replace(/\r\n/g, "\n");
const VP = "width=device-width,initial-scale=1,viewport-fit=cover,user-scalable=no";
function load(win, content, src) {
  let c = content, writes = 0; const timers = [];
  const meta = { getAttribute: k => k === "content" ? c : null, setAttribute(k, v) { assert.equal(k, "content"); writes++; c = v } };
  const vv = { scale: 1, addEventListener() { } };
  const ctx = vm.createContext({
    window: Object.assign({ visualViewport: vv }, win), addEventListener() { }, setTimeout: f => { timers.push(f); return 1 }, requestAnimationFrame() { },
    document: { addEventListener() { }, querySelector: s => s === 'meta[name="viewport"]' && content !== null ? meta : null, querySelectorAll: () => [] }
  });
  vm.runInContext(src || SRC, ctx);
  return { ctx, vv, get c() { return c }, get writes() { return writes }, run() { while (timers.length) timers.shift()() } };
}
const cap = p => ({ XQ_NATIVE: true, Capacitor: { getPlatform: () => p } });

test("W78 iOS App：載入 07x 後 viewport 最大倍數固定在 1，原本的設定都還在，只寫一次；再呼叫不重複加", () => {
  const e = load(cap("ios"), VP);
  assert.equal(e.c, VP + ",maximum-scale=1"); assert.equal(e.writes, 1);
  assert.equal(e.ctx.zmNatLock(), false); assert.equal(e.c, VP + ",maximum-scale=1");
});

test("W78 iOS App：「還原大小」、回首頁那條救援跑完，最大倍數還是鎖著，不會被換掉", () => {
  const e = load(cap("ios"), VP); e.vv.scale = 1.673;
  e.ctx.zmFixAll(true); e.run();
  assert.equal(e.c, VP + ",maximum-scale=1");
});

test("W78 網頁版、Android 不動 viewport：網頁的「還原大小」照舊暫時加 maximum-scale 再換回", () => {
  for (const [nm, w] of [["網頁", {}], ["網頁（XQ_NATIVE=false）", { XQ_NATIVE: false, Capacitor: { getPlatform: () => "web" } }], ["Android", cap("android")], ["沒有 Capacitor", { XQ_NATIVE: true }]]) {
    const e = load(w, VP); assert.equal(e.c, VP, nm); assert.equal(e.writes, 0, nm);
  }
  const e = load({}, VP); e.vv.scale = 1.8;
  assert.equal(e.ctx.zmVVReset(), true); assert.equal(e.c, VP + ",maximum-scale=1"); e.run(); assert.equal(e.c, VP);
});

test("W78 找不到 viewport、getPlatform 丟錯都不會讓 07x 載入失敗", () => {
  assert.equal(load(cap("ios"), null).ctx.zmNatLock(), false);
  const e = load({ XQ_NATIVE: true, Capacitor: { getPlatform() { throw new Error("x") } } }, VP);
  assert.equal(e.c, VP); assert.equal(typeof e.ctx.zmAttach, "function");
});

test("W78 改壞驗證：拿掉載入時那一行呼叫，iOS App 的 viewport 就不會鎖", () => {
  const bad = SRC.replace("\nzmNatLock();\n", "\n"); assert.notEqual(bad, SRC, "改壞有套上");
  assert.equal(load(cap("ios"), VP, bad).c, VP);
});

/* ---------------- vw 卡住 ---------------- */
// 假的樣式表＋量測框：VW＝100vw 實際算出來的寬，LW＝100lvw
function vu(o) {
  o = Object.assign({ plat: "ios", VW: 490, VH: 1180, LW: 820, LH: 1180, sup: true }, o);
  const L = {}, DL = {}, timers = [], mo = []; let fired = 0;
  const on = M => (t, f) => (M[t] = M[t] || []).push(f);
  const px = v => ({ "100vw": o.VW, "100lvw": o.LW, "100vh": o.VH, "100lvh": o.LH })[v];
  const probe = () => { const st = { set cssText(t) { for (const [, k, v] of t.matchAll(/(width|height):([^;]+)/g)) st[k] = v } }; return { style: st, get offsetWidth() { return px(st.width) }, get offsetHeight() { return px(st.height) }, remove() { } } };
  const rule = (css, kids) => ({ style: css == null ? undefined : { cssText: css }, cssRules: kids });
  const el = (tag, style, sheet, kids) => ({ nodeType: 1, tagName: tag, sheet, style0: style, getAttribute(k) { return k === "style" ? this.style0 : null }, setAttribute(k, v) { this.style0 = v }, querySelectorAll: () => kids || [] });
  const main = rule("width: 100vw !important; height: min(100vh, 50vmin); left: 10dvw"), media = rule(null, [rule("max-width: calc(94vw - 10px)")]), inl = el("DIV", "width:min(58vw,300px);top:5px");
  const root = el("HTML", null, null, [inl]); root.append = () => { };
  const ctx = vm.createContext({
    window: Object.assign({ visualViewport: { scale: 1, addEventListener() { } }, CSS: {} }, o.plat === "web" ? {} : cap(o.plat)), CSS: { supports: () => o.sup },
    addEventListener: on(L), setTimeout: f => { timers.push(f); return 1 }, requestAnimationFrame() { }, Event: class { constructor(t) { this.type = t } }, dispatchEvent: () => { fired++ },
    MutationObserver: class { constructor(f) { mo.push(f) } observe() { } },
    document: { hidden: false, documentElement: root, styleSheets: [{ get cssRules() { throw new Error("別的網域的樣式表讀不到") } }, { cssRules: [main, media] }], createElement: probe, addEventListener: on(DL), querySelector: () => null, querySelectorAll: () => [] }
  });
  vm.runInContext(o.src || SRC, ctx);
  return { o, ctx, L, DL, mo, main, media, inl, rule, el, get fired() { return fired }, vis() { for (const f of DL.visibilitychange || []) f(); while (timers.length) timers.shift()() } };
}
const M0 = "width: 100vw !important; height: min(100vh, 50vmin); left: 10dvw";

test("W78 vw 卡在 490：切回來就把樣式表（含 @media 裡面）、行內樣式換成 lvw／lvh／lvmin，dvw 不動；讀不到的樣式表跳過；通知版面重排一次", () => {
  const e = vu(); e.vis();
  assert.equal(e.main.style.cssText, "width: 100lvw !important; height: min(100lvh, 50lvmin); left: 10dvw");
  assert.equal(e.media.cssRules[0].style.cssText, "max-width: calc(94lvw - 10px)");
  assert.equal(e.inl.style0, "width:min(58lvw,300px);top:5px"); assert.equal(e.fired, 1);
  e.vis(); assert.equal(e.fired, 1, "再切一次不重做"); assert.equal(e.mo.length, 1);
});

test("W78 換過之後才加進來的樣式、元件，還有改寫內容的 <style> 也會換", () => {
  const e = vu(); e.vis();
  const r1 = e.rule("width: 40vw"), r2 = e.rule("height: 30vh"), box = e.el("DIV", "max-width:70vw");
  e.mo[0]([{ target: e.el("HEAD"), addedNodes: [e.el("STYLE", null, { cssRules: [r1] }), box, { nodeType: 3 }] }, { target: e.el("STYLE", null, { cssRules: [r2] }), addedNodes: [] }]);
  assert.equal(r1.style.cssText, "width: 40lvw"); assert.equal(r2.style.cssText, "height: 30lvh"); assert.equal(box.style0, "max-width:70lvw");
});

test("W78 沒卡住、網頁版、Android、iOS 太舊沒有 lvw：樣式一個字都不動；視窗變大小時才卡住也修得到", () => {
  for (const [nm, o] of [["沒卡住", { VW: 820 }], ["網頁", { plat: "web" }], ["Android", { plat: "android" }], ["沒有 lvw", { sup: false }]]) {
    const e = vu(o); e.vis(); assert.equal(e.ctx.zmVuFix(), false, nm); assert.equal(e.main.style.cssText, M0, nm); assert.equal(e.mo.length, 0, nm);
  }
  const e = vu({ VW: 820 }); e.vis(); e.o.VW = 490; for (const f of e.L.resize) f();
  assert.match(e.main.style.cssText, /100lvw/);
});

test("W78 改壞驗證：拿掉切回來時的檢查，樣式就不會換", () => {
  const bad = SRC.replace(/\nif\(zmIosApp\(\)\)\{addEventListener\("resize",zmVuFix\)[^\n]*\n/, "\n"); assert.notEqual(bad, SRC, "改壞有套上");
  const e = vu({ src: bad }); e.vis(); assert.equal(e.main.style.cssText, M0);
});

test("〔原始碼〕W78 黑洞全螢幕平面棋盤的「3D 場景」鈕：m.css 墊的深色底（::before）收起來，留原本的亮底深字", () => {
  const bh = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07bh-blackhole.js"), "utf8");
  assert.match(bh, /\nbody\.bhx-full \.pk3d-back button\{[^}]*background:rgba\(255,248,232,\.94\)!important;color:#3a2618!important\}\nbody\.bhx-full \.pk3d-back button::before\{display:none!important\}/);
});
