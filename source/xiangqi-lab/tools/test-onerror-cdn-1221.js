/* 12/21 P3：元素自己的 onerror 不能吃掉 00-util 的 CDN 補抓。
   00-util.js 在 window 擷取階段監聽 error：同源 data/、engine/ 的圖載不到，先把 src 換成 XQ_CDN、設 dataset.cdnTry；同一個錯誤事件接著才輪到元素的 onerror。
   以前很多地方寫 onerror="this.remove()"（或藏起來、換別張圖），CDN 補抓剛開始就把圖拿掉，沒有 service worker、圖只在 CDN 時整張不見。
   現在一律先問 00-util 的 xqImgCdnWait(im)：這次是 CDN 補抓剛開始就先 return，CDN 也失敗才照原本的備援走。
   這支：① vm 跑 00-util 原文（CDN 補抓監聽、xqCdnRel、xqImgCdnWait），把 m/*.js 真的 onerror 屬性拿出來編譯，用假 img 照瀏覽器的順序（擷取監聽→onerror）實跑；
         ② 掃 m/*.js：每個 HTML 的 onerror 屬性都要先過 xqImgCdnWait（十州棋館 07z9b 由 #866 另外修，迷宮獎勵 07z9p 自己處理），
            九處掛在畫面上的 im.onerror＝ 也要先過；
         ③ 改壞驗證：xqImgCdnWait 一律回 false、某處 onerror 改回 this.remove()、JS 那幾處拿掉判斷，都要抓得到。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8");
const XQ_CDN = "https://xiangqi-cdn.pages.dev/";

/* 00-util 裡要用的幾段原文：XQ_CDN、xqNat、xqCdnRel、圖片錯誤監聽、xqImgCdnWait */
function utilSrc(util) {
  const L = util.split("\n"), pick = (p) => { const l = L.find((x) => x.startsWith(p)); assert.ok(l, "00-util.js 要有：" + p); return l };
  const i = L.findIndex((x) => x.startsWith("function xqImgCdnWait(")); assert.ok(i >= 0, "00-util.js 要有 function xqImgCdnWait(");
  let j = i; while (j < L.length && !L[j].startsWith("{const f0=window.fetch")) j++;
  return [pick("const XQ_CDN="), pick("function xqNat("), pick("const xqCdnRel="), pick('addEventListener("error",'), L.slice(i, j).join("\n")].join("\n");
}
function load(patch) {
  let util = rd("00-util.js"); if (patch) util = patch(util);
  const ls = [];
  const c = { location: { href: "http://x.test/m.html", origin: "http://x.test", pathname: "/m.html" }, navigator: { userAgent: "Mozilla/5.0" }, URL, decodeURI, String };
  c.window = c; c.addEventListener = (t, f, cap) => { if (t === "error") ls.push(f) };
  vm.createContext(c); vm.runInContext(utilSrc(util), c);
  assert.equal(ls.length, 1, "00-util 要掛一支 error 監聽");
  return { c, listen: ls[0] };
}
/* 假 img：src 設成相對路徑時照瀏覽器換成絕對網址；getAttribute("src") 回設的原字串 */
function fakeImg(src) {
  const im = { tagName: "IMG", dataset: {}, removed: false, hidden: false, replaced: null, _attr: "", _src: "", parentElement: { classList: { remove() {} } }, parentNode: { classList: { remove() {} } }, classList: { add() {}, remove() {} }, style: {},
    getAttribute(k) { return k === "src" ? this._attr : null }, remove() { this.removed = true }, replaceWith(n) { this.replaced = n } };
  Object.defineProperty(im, "src", { get() { return this._src }, set(v) { this._attr = String(v); this._src = new URL(String(v), "http://x.test/m.html").href }, enumerable: true });
  Object.defineProperty(im, "currentSrc", { get() { return this._src } });
  im.src = src; return im;
}
/* 照瀏覽器的順序：window 擷取監聽先跑，接著元素自己的 onerror */
const fire = (L, im, onerr) => { L.listen({ target: im }); onerr.call(im) };
/* 從原始碼把某一處 onerror 屬性的內容拿出來，編譯成 vm 裡的函式（this＝元素） */
function attrOf(file, needle) {
  const s = rd(file), i = s.indexOf(needle); assert.ok(i >= 0, file + " 找不到：" + needle);
  const m = s.slice(i).match(/onerror="([^"]*)"/); assert.ok(m, file + " 那一處要有 onerror 屬性"); return m[1];
}
const compile = (L, code, vars) => vm.runInContext("(function(){" + (vars || "") + "return function(){" + code + "}})()", L.c);

test("同源 data/ 的圖載不到：00-util 改去 CDN 時 onerror 先不拿掉，CDN 也失敗才拿掉（07d-garden 真的 onerror）", () => {
  const L = load(), code = attrOf("07d-garden.js", 'src="data/npc/${esc(N.id)}.webp"'), h = compile(L, code);
  const im = fakeImg("data/npc/n01.webp");
  fire(L, im, h);
  assert.equal(im.dataset.cdnTry, "1", "00-util 要設 cdnTry"); assert.equal(im.src, XQ_CDN + "data/npc/n01.webp", "改去 CDN");
  assert.equal(im.removed, false, "CDN 補抓剛開始，不能拿掉");
  fire(L, im, h);
  assert.equal(im.removed, true, "CDN 那次也失敗：才拿掉");
});

test("不會補抓的網址（blob:、別的網域、非 data/ 路徑）：照原本的備援馬上走", () => {
  const L = load(), h = compile(L, "if(xqImgCdnWait(this))return;this.remove()");
  for (const u of ["blob:http://x.test/abc", "https://other.test/a.webp", "img/a.webp"]) {
    const im = fakeImg(u); fire(L, im, h);
    assert.equal(im.dataset.cdnTry, undefined, u + "：00-util 不補抓"); assert.equal(im.removed, true, u + "：直接拿掉");
  }
});

test("藏起來、換表情文字、退回別張圖的寫法也先等 CDN（05b-save、06-cpu、07y 夜景退日景）", () => {
  const L = load();
  { const h = compile(L, attrOf("05b-save.js", 'src="${slotImg(M.c)}"')), im = fakeImg("data/xs/prev_x_a.webp");
    fire(L, im, h); assert.notEqual(im.style.visibility, "hidden", "第一次不藏"); fire(L, im, h); assert.equal(im.style.visibility, "hidden", "CDN 也失敗才藏"); }
  { const code = attrOf("06-cpu.js", 'class="ti" src="${src}"').replace("${emo}", "X"), h = compile(L, code, "const document={createTextNode:t=>({text:t})};"), im = fakeImg("data/icons/qin/cpu.webp");
    fire(L, im, h); assert.equal(im.replaced, null, "第一次不換文字"); fire(L, im, h); assert.equal(JSON.stringify(im.replaced), JSON.stringify({ text: "X" }), "CDN 也失敗才換文字"); }
  { const h = compile(L, attrOf("07y-hubmap.js", 'alt="${esc(D.cap)}"')), im = fakeImg("data/hub/hall_night.webp");
    fire(L, im, h); assert.equal(im.src, XQ_CDN + "data/hub/hall_night.webp", "第一次留著 CDN 的夜景");
    fire(L, im, h); assert.equal(im.src, XQ_CDN + "data/hub/hall.webp", "CDN 夜景也失敗才退日景"); }
});

test("同一張 img 換了網址（07ar 寫實退原圖會清 cdnTry、換 src）：新網址的 CDN 補抓也照樣先等", () => {
  const L = load(), h = compile(L, "if(xqImgCdnWait(this))return;this.remove()"), im = fakeImg("data/a-real/x.webp");
  fire(L, im, h); assert.equal(im.removed, false);
  delete im.dataset.cdnTry; im.src = "data/a/x.webp";   /* 模擬 07ar：寫實那張 CDN 也壞，換回原圖、stopImmediatePropagation（onerror 沒跑） */
  fire(L, im, h); assert.equal(im.removed, false, "原圖改去 CDN 時也先等"); assert.equal(im.src, XQ_CDN + "data/a/x.webp");
  fire(L, im, h); assert.equal(im.removed, true, "原圖 CDN 也失敗才拿掉");
});

/* ---------- 原始碼掃描 ---------- */
const SKIP_FILES = new Set(["07z9b-jianghu.js"]);   /* 十州棋館：#866 另外修 */
const OK_ATTR = /^(if\(xqImgCdnWait\(this\)\)return;|if\(typeof xqImgCdnWait=='function'&&xqImgCdnWait\(this\)\)return;|jhMzPrizeFail\(this\))/;
function badAttrs(get) {
  const bad = [];
  for (const f of fs.readdirSync(M).filter((f) => f.endsWith(".js") && !SKIP_FILES.has(f))) {
    const s = get(f);
    for (const m of s.matchAll(/onerror="([^"]*)"/g)) if (!OK_ATTR.test(m[1])) bad.push(f + ":" + (s.slice(0, m.index).split("\n").length) + "：" + m[1].slice(0, 50));
  }
  return bad;
}
/* 掛在畫面上的 img（00-util 收得到錯誤事件）用 .onerror= 拿掉、換圖、換文字的九處 */
const JS_SITES = [["02-shell.js", "im.onerror=()=>{", "const c=+(im.dataset.c||0)"], ["02-shell.js", "im.onerror=()=>{", "const n=+(im.dataset.c||0)"],
  ["07bht-td.js", "im1.onerror=()=>{", "im1.replaceWith("], ["07bht-td.js", "im.onerror=()=>{", "im.replaceWith(Object.assign"],
  ["07gxt-guanxing.js", "im.onerror=()=>{", "const kk=P.dataset.gxt"], ["07hmp-pano.js", "wi.onerror=()=>{", "HMP_BAD[v]=1"],
  ["07s4-passmap.js", "bg.onerror=m?()=>{", "if(pn._m){HQ_LBAD=true", 1], ["07t2-tabink.js", "im.onerror=()=>{", "ic.textContent=ic.dataset.emo"],
  ["07ulk-unlockfx.js", "im.onerror=()=>{", "im.remove();go()"]];
function badJs(get) {
  const bad = [];
  for (const [f, head, body, guard] of JS_SITES) {   /* guard：既有測試在 vm 裡單獨跑那支模組（沒有 00-util），要先問 typeof */
    const s = get(f), v = head.slice(0, head.indexOf(".")), want = head + "if(" + (guard ? 'typeof xqImgCdnWait=="function"&&' : "") + "xqImgCdnWait(" + v + "))return;" + body;
    if (!s.includes(want)) bad.push(f + "：" + head + body.slice(0, 30));
  }
  return bad;
}

test("〔原始碼〕m/*.js 每個 onerror 屬性都先過 xqImgCdnWait（07z9b 由 #866 修、07z9p 自己處理）", () => {
  assert.deepEqual(badAttrs(rd), []);
});
test("〔原始碼〕掛在畫面上的九處 .onerror＝ 都先過 xqImgCdnWait", () => {
  assert.deepEqual(badJs(rd), []);
});
test("〔原始碼〕xqImgCdnWait 只在 00-util.js 定義一次（不跟別的模組同名互蓋）", () => {
  const n = fs.readdirSync(M).filter((f) => f.endsWith(".js")).reduce((a, f) => a + (rd(f).match(/function xqImgCdnWait\(|(?:const|let|var)\s+xqImgCdnWait\b|xqImgCdnWait\s*=(?!=)/g) || []).length, 0);
  assert.equal(n, 1);
});

/* ---------- 改壞驗證 ---------- */
test("改壞驗證：xqImgCdnWait 一律回 false（等於沒修）→ 第一次就被拿掉，要抓得到", () => {
  const L = load((u) => { const p = u.replace("function xqImgCdnWait(im){", "function xqImgCdnWait(im){return false;"); assert.notEqual(p, u, "改壞要套得上"); console.log("改壞：xqImgCdnWait 開頭插 return false"); return p });
  const h = compile(L, attrOf("07d-garden.js", 'src="data/npc/${esc(N.id)}.webp"')), im = fakeImg("data/npc/n01.webp");
  fire(L, im, h); assert.equal(im.removed, true, "改壞的版本第一次就拿掉（對照組）");
  const L2 = load(), h2 = compile(L2, attrOf("07d-garden.js", 'src="data/npc/${esc(N.id)}.webp"')), im2 = fakeImg("data/npc/n01.webp");
  fire(L2, im2, h2); assert.equal(im2.removed, false, "正式版本沒拿掉（對照組）");
});
test("〔原始碼〕改壞驗證：某處 onerror 改回 this.remove()、某處 JS 拿掉判斷，掃描要抓得到", () => {
  const A = "07d-garden.js", B = "07ulk-unlockfx.js";
  const get = (f) => { const s = rd(f); if (f === A) { const p = s.replace('onerror="if(xqImgCdnWait(this))return;this.remove()"', 'onerror="this.remove()"'); assert.notEqual(p, s, "改壞要套得上"); return p }
    if (f === B) { const p = s.replace("im.onerror=()=>{if(xqImgCdnWait(im))return;im.remove();go()}", "im.onerror=()=>{im.remove();go()}"); assert.notEqual(p, s, "改壞要套得上"); return p } return s };
  const a = badAttrs(get), j = badJs(get);
  console.log("改壞：" + A + " 一處 onerror 改回 this.remove()、" + B + " 拿掉 xqImgCdnWait；抓到 " + a.join("、") + "；" + j.join("、"));
  assert.equal(a.length, 1); assert.ok(a[0].startsWith(A + ":"));
  assert.equal(j.length, 1); assert.ok(j[0].startsWith(B));
});
