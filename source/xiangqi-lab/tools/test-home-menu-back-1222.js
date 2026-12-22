// 12/22 W516：首頁開著「選單」或「地圖」時，返回鍵先收起、再按一次才退出；點選單外面只收選單，不會點進底下的入口；Esc 收選單、焦點回選單鈕。
// 驗法：vm 真的跑 07z6b-hometop.js 全文、07z6 的 xqHomeNav／stmClose、07w 的 xqPanelNav、00-util 的 popstate 監聽、Android XQBackHandler 的 BACK_JS，
//   配一份假的瀏覽紀錄（退上一頁跟真的一樣晚一點才到）；墊層的層級、頂欄點不到是靜態查樣式。真的觸控、滑鼠、鍵盤在無頭 Chrome 驗過（PR 附數字）。附改壞驗證。
// 用法：node source/run-tests.js test-home-menu-back-1222.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), rd = (...f) => fs.readFileSync(path.join(ROOT, ...f), "utf8").replace(/\r\n/g, "\n"), M = f => rd("xiangqi-db", "m", f);
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "切得到：" + a.slice(0, 40)); return s.slice(i, j + b.length) };
const SRC = { top: M("07z6b-hometop.js"), map: M("07z6-sitemap.js"), ship: M("07w-shipwalk.js"), util: M("00-util.js") };
const JAVA = rd("xiangqi-android", "android", "app", "src", "main", "java", "com", "raysonchen", "xiangqiqianqiu", "XQBackHandler.java");
const BACK = [...cut(JAVA, "static final String BACK_JS = ", ";\n").matchAll(/"((?:[^"\\]|\\.)*)"/g)].map(x => JSON.parse('"' + x[1] + '"')).join("");
/* 虛擬時鐘：計時器照排定的毫秒數、照順序跑，時間由 tick 推進，不看真的時鐘。CI 再忙也不會誤紅（#894 紅過一次），產品收得太慢照樣會紅 */
let NOW = 0, TID = 0; const Q = new Map();
const later = (f, ms) => { Q.set(++TID, { t: NOW + (+ms || 0), f }); return TID }, unlater = t => Q.delete(t);
const tick = async (ms = 15) => { const end = NOW + ms; for (;;) { await null; const n = [...Q].filter(([, q]) => q.t <= end).sort((a, b) => a[1].t - b[1].t || a[0] - b[0])[0]; if (!n) break; Q.delete(n[0]); NOW = n[1].t; n[1].f() } NOW = end };

function page(S = SRC, hash = "#/") {
  const E = {}, W = {}, D = { click: [], keydown: [] };
  const cls = () => { const s = new Set(); return { contains: k => s.has(k), add: (...k) => k.forEach(x => s.add(x)), remove: (...k) => k.forEach(x => s.delete(x)), toggle: (k, v) => { v = v === undefined ? !s.has(k) : v; v ? s.add(k) : s.delete(k); return v } } };
  const el = id => ({ id, attrs: {}, dataset: {}, style: { setProperty() {}, removeProperty() {} }, classList: cls(), up: null, isConnected: true, lastChild: {},
    setAttribute(k, v) { this.attrs[k] = v }, focus() { E.focus = this.id }, after(x) { x.up = this.up; E[x.id] = x }, before(x) { x.up = this.up; E[x.id] = x }, replaceChildren() {}, remove() { delete E[this.id] },
    getBoundingClientRect: () => ({ width: 100 }), closest(q) { for (let e = this; e; e = e.up) if (q.split(",").includes("#" + e.id)) return e; return null } });
  for (const id of ["topbar", "title", "hmArtCol", "hmArt", "acctChip", "meChip", "spot"]) E[id] = el(id);
  for (const id of ["title", "hmArtCol", "meChip"]) E[id].up = E.topbar; E.hmArt.up = E.acctChip.up = E.hmArtCol;
  const H = [{ s: { d: 0 }, h: hash }]; let at = 0;
  const loc = { get hash() { return H[at].h }, set hash(h) { H.length = ++at; H.push({ s: null, h }); later(() => fire("hashchange"), 1) }, get href() { return "https://x/" + H[at].h } };
  const fire = (k, e) => (W[k] || []).slice().forEach(f => f(e || {}));
  const go = n => later(() => { const a = at; at = Math.max(0, Math.min(H.length - 1, at + n)); if (a === at) return; fire("popstate"); if (H[a].h !== H[at].h) fire("hashchange") }, 4);
  const c = vm.createContext({ console, setTimeout: later, clearTimeout: unlater, innerWidth: 390, location: loc, NAV_D: 0, NAV_HOME: false, navKey: h => h.slice(1), navReplace() {}, $: () => null, closeSheet() {}, stmBar() {}, stmKey() {}, vibrate() {}, STM_N: 0,
    history: { get length() { return H.length + 1 }, get state() { return H[at].s }, pushState(s) { H.length = ++at; H.push({ s, h: H[at - 1].h }) }, replaceState(s) { H[at].s = s }, back: () => go(-1), forward: () => go(1) },
    addEventListener: (k, f) => (W[k] = W[k] || []).push(f), removeEventListener: (k, f) => { W[k] = (W[k] || []).filter(x => x !== f) },
    document: { head: { append() {} }, getElementById: id => E[id] || null, createElement: () => el(""), createTextNode: () => ({}), createRange: () => ({ selectNodeContents() {}, getBoundingClientRect: () => ({ width: 1 }) }), addEventListener: (k, f) => D[k].push(f), removeEventListener() {} },
    hmArtHome: () => /^(#\/?)?$/.test(H[at].h), CLK_ZHI: ["子"], clkIdx: () => 0 });
  const stmOpen = 'function stmOpen(){const o=document.createElement("div");o.id="stmOv";document.getElementById("spot").after(o);' + cut(S.map, "STM_UN=xqHomeNav", ";stmClose()});") + 'addEventListener("hashchange",stmClose)}';
  vm.runInContext([cut(S.util, 'addEventListener("popstate",()=>{const s1', "history.back()}});"), cut(S.ship, "let XQP_N=0;", "history.back()}catch(e){}}}"), cut(S.map, "let stmLast=null", "function stmKey(").replace(/function stmKey\($/, ""), stmOpen, S.top, "hmaSync()"].join("\n"), c);
  /* 換頁時 02-shell 會把新的一筆登記成 d＝上一層＋1 */
  W.hashchange.unshift(() => { const s = H[at].s; if (s) c.NAV_D = s.d; else { H[at].s = { d: ++c.NAV_D } } });
  /* 點一下：先跑 document 的捕獲監聽，沒被攔才輪到那顆鈕自己；回傳有沒有傳到 */
  const click = id => { let stop = false; const t = E[id], e = { target: t, stopPropagation() { stop = true }, preventDefault() {} }; D.click.forEach(f => f(e)); if (!stop && t.onclick) t.onclick({ stopPropagation() {} }); return !stop };
  return { c, E, click, open: () => E.topbar.classList.contains("hma-open"), key: k => D.keydown.forEach(f => f({ key: k })), back: async () => { const r = vm.runInContext(BACK, c); await tick(); return r }, at: () => at, run: s => vm.runInContext(s, c) };
}

async function backMenu(S) {
  const p = page(S);
  for (let i = 0; i < 2; i++) {
    p.click("hmMenu"); assert.ok(p.open() && p.E.hmaScr, "選單打開、有墊層");
    assert.equal(await p.back(), "back", "選單開著：返回鍵不退出"); assert.ok(!p.open() && !p.E.hmaScr && p.E.hmMenu.attrs["aria-expanded"] === "false" && p.at() === 0, "返回鍵收起選單、停在首頁");
  }
  assert.equal(await p.back(), "exit", "選單收起後再按：照原本退出");
}
async function backMap(S) {
  const p = page(S); p.run("stmOpen()"); assert.equal(await p.back(), "back", "地圖開著：返回鍵不退出"); await tick(220);
  assert.ok(!p.E.stmOv && p.at() === 0, "返回鍵收起地圖"); assert.equal(await p.back(), "exit");
  p.run("stmOpen();stmClose()"); await tick(); assert.ok(p.at() === 0 && p.c.NAV_D === 0, "用 ✕ 收起：登記的那一筆也退掉");
}
async function outside(S) {
  const p = page(S); let hit = 0; p.E.spot.onclick = p.E.meChip.onclick = () => hit++;
  for (const id of ["spot", "meChip", "hmaScr"]) { p.click("hmMenu"); p.click(id); assert.ok(!p.open() && !p.E.hmaScr && hit === 0, "點外面（" + id + "）只收選單"); await tick(); assert.ok(p.at() === 0 && p.c.NAV_D === 0, "登記的那一筆退掉") }
  p.click("spot"); assert.equal(hit, 1, "選單收起後，入口照常點得到");
  p.click("hmMenu"); p.key("Escape"); await tick(); assert.ok(!p.open() && p.E.focus === "hmMenu" && p.at() === 0, "Esc 收選單、焦點回選單鈕");
}
async function inside(S) {
  const p = page(S); let art = 0; p.E.hmArt.onclick = () => art++; p.E.acctChip.onclick = () => { p.c.location.hash = "#/settings" };
  p.click("hmMenu"); p.click("hmArt"); assert.ok(art === 1 && !p.open(), "畫風鈕照常做事、選單收起"); await tick(); assert.equal(p.at(), 0);
  p.click("hmMenu"); p.click("acctChip"); await tick(); assert.equal(p.c.location.hash, "#/settings", "帳號鈕換頁，不會被退回來");
  assert.equal(await p.back(), "back"); await tick(); assert.ok(p.c.location.hash === "#/" && p.c.NAV_D === 0 && p.at() === 0, "從設定按一次返回就回到首頁"); assert.equal(await p.back(), "exit");
}
function css(S) {
  const z = +/#hmaScr\{position:fixed;inset:0;z-index:(\d+)/.exec(S.top)?.[1], t = +/\.hma-open\{z-index:(\d+);pointer-events:none\}/.exec(S.top)?.[1];
  assert.ok(z >= 8000 && t === z + 1, "墊層蓋滿畫面，頂欄只高一層"); assert.ok(S.top.includes(".hma-open>*{pointer-events:none!important}") && S.top.includes(".hma-open>#hmArtCol{pointer-events:auto!important}"), "選單開著時，頂欄只有選單鈕和選單點得到");
}
const all = async S => { await backMenu(S); await backMap(S); await outside(S); await inside(S); css(S) };

test("選單開著按返回鍵：先收選單，再按一次才退出", () => backMenu(SRC));
test("地圖開著按返回鍵：先收地圖，再按一次才退出；✕ 收起不留多的一筆", () => backMap(SRC));
test("點選單外面、按 Esc：只收選單，底下的東西不會被點到", () => outside(SRC));
test("選單裡的畫風、帳號鈕照常；換頁後按一次返回就回首頁", () => inside(SRC));
test("別的頁開地圖不登記（迷宮、名冊自己管上一頁）", async () => { const p = page(SRC, "#/study"); p.run("stmOpen()"); assert.equal(p.at(), 0); assert.equal(p.c.NAV_D, 0) });
test("〔原始碼〕墊層樣式；真的 stmOpen 有登記返回鍵", () => { css(SRC); assert.ok(cut(SRC.map, "function stmOpen(){", "stmBar(true);").includes("STM_UN=xqHomeNav(")) });
test("〔混合〕改壞驗證：每種改壞都要抓到（原樣是對照組）", async () => {
  await all(SRC);
  for (const [n, f, a, b] of [
    ["選單不登記返回鍵", "top", "HMA_UN=xqHomeNav(", "HMA_UN=null;(x=>x)("], ["返回鍵只退不收選單", "top", "HMA_UN=null;hmaShut()})", "HMA_UN=null})"], ["收起不退那一筆", "top", "HMA_UN=null;f()}", "HMA_UN=null}"],
    ["點外面傳到底下", "top", "e.stopPropagation();e.preventDefault()}hmaShut()", "}hmaShut()"], ["沒有墊層", "top", "tb.after(s)", ""], ["選單裡的鈕也被攔", "top", 't.closest("#hmArtCol")', "false"], ["頂欄其他鈕點得到", "top", ".hma-open>*{pointer-events:none!important}", ""],
    ["地圖返回鍵不收", "map", "STM_UN=null;stmClose()})", "STM_UN=null})"], ["地圖收起不退那一筆", "map", "STM_UN=null;f()}", "STM_UN=null}"], ["馬上退、不等換頁（帳號鈕被退回來）", "map", "return()=>setTimeout(f,0)", "return f"],
    ["那一筆晚 0.1 秒才退", "map", "setTimeout(f,0)", "setTimeout(f,100)"], ["按返回後選單晚 1 秒才收", "top", "HMA_UN=null;hmaShut()})", "HMA_UN=null;setTimeout(hmaShut,1000)})"]
  ]) { const s = SRC[f].replace(a, () => b); assert.notEqual(s, SRC[f], n + "：改壞沒套上"); await assert.rejects(() => all({ ...SRC, [f]: s }), undefined, n + "：沒抓到"); }
});
