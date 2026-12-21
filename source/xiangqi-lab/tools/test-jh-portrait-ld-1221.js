// 12/21 P3 十州棋館灰框：進十州棋館時，長卷上十面門派牌旗裡的掌門立繪（data/npc/zm_<派>.webp，只在 CDN、不在 preload.json）
// 還沒載到時，只剩 30px 的底色圓框＋派色邊框，看起來像破圖，停 3～6 秒才出圖。
// 修法（m/07z9b-jianghu.js）：① 立繪先帶 class="ld"，onload 才拿掉；.ld 透明、沒有底色和邊框，寬高照舊佔位（牌旗寬度不變）。
//                           ② jhWarm：首頁掛上入口 4 秒後、按入口（jhGo）時先抓 10 張立繪，每次開 App 只抓一次，省流量模式不抓。
// 這支：vm 跑 07z9b 的 jhPortraits／jhWarm 原文（假 Image、假 OSC），真的組出 Jianghu 牌旗那一行的 HTML、把 onload 拿去 new Function 用假 img 實跑；
//       CSS 用原文解析 .jh-spot .bn img.ld 的規則。
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07z9b-jianghu.js"), "utf8");
const LINES = SRC.split("\n");

function warmCtx({ saveData = false, mst } = {}) {
  const made = [];
  class FakeImage { constructor() { made.push(this) } }
  const ctx = {
    Image: FakeImage, navigator: { connection: { saveData } }, made,
    OSC: { MST: mst || [{ id: "zm_central", sid: "central" }, { id: "zm_screen", sid: "screen" }, { id: "zm_nosite", sid: "nosite" }] },
    JH_SITE: { central: {}, screen: {} }
  };
  vm.createContext(ctx);
  const a = LINES.findIndex(l => l.startsWith("let JH_WARM=false;")), b = LINES.findIndex(l => l.startsWith("function jhWarm("));
  assert.ok(a >= 0 && b > a, "07z9b 要有 JH_WARM、jhPortraits、jhWarm");
  vm.runInContext(LINES.slice(a, b + 2).join("\n").replace("let JH_WARM=false;", "var JH_WARM=false;"), ctx);
  return ctx;
}

test("jhWarm 先抓長卷上有駐地的掌門立繪，同一次開 App 只抓一次", () => {
  const c = warmCtx();
  assert.deepEqual(Array.from(c.jhPortraits()), ["data/npc/zm_central.webp", "data/npc/zm_screen.webp"], "只抓 JH_SITE 有駐地的派");
  c.jhWarm();
  assert.deepEqual(c.made.map(i => i.src), ["data/npc/zm_central.webp", "data/npc/zm_screen.webp"]);
  assert.ok(c.made.every(i => i.decoding === "async"));
  c.jhWarm(); c.jhWarm();
  assert.equal(c.made.length, 2, "第二次以後不再抓");
});

test("省流量模式不先抓；OSC 還沒載好（沒有名單）也不會壞，之後還能再抓", () => {
  const s = warmCtx({ saveData: true }); s.jhWarm(); assert.equal(s.made.length, 0, "saveData 不先抓");
  const e = warmCtx({ mst: [] }); e.jhWarm(); assert.equal(e.made.length, 0);
  e.OSC.MST.push({ id: "zm_central", sid: "central" }); e.jhWarm();
  assert.equal(e.made.length, 1, "沒有名單那次不算抓過，名單到了照樣先抓");
});

test("〔混合〕按入口（jhGo）和首頁掛上入口後都會叫 jhWarm", () => {
  const go = LINES.find(l => l.startsWith("function jhGo("));
  assert.ok(go && /jhCss\(\);jhWarm\(\);/.test(go), "jhGo 一開始就先抓");
  const a = LINES.findIndex(l => l.startsWith("function jhHomeSpot(")), b = LINES.findIndex((l, i) => i > a && l.startsWith("if(typeof Home===\"function\")"));
  assert.ok(a >= 0 && b > a && LINES.slice(a, b).join("\n").includes("setTimeout(jhWarm,4000)"), "首頁入口掛上後 4 秒先抓");
});

test("牌旗立繪：先帶 ld，onload 拿掉 ld；onerror 交給 jhImgBad", () => {
  const line = LINES.find(l => l.includes('b.innerHTML=`<span class="bn">${m?`<img'));
  assert.ok(line, "Jianghu 牌旗那一行");
  const tpl = line.match(/\$\{m\?`(<img[^`]*>)`:""\}/);
  assert.ok(tpl, "牌旗裡要有掌門立繪");
  const html = vm.runInNewContext("`" + tpl[1] + "`", { m: { id: "zm_central" } });
  assert.match(html, /class="ld"/);
  assert.match(html, /src="data\/npc\/zm_central\.webp"/);
  const on = html.match(/onload="([^"]*)"/), er = html.match(/onerror="([^"]*)"/);
  assert.ok(on && er, "要有 onload、onerror");
  assert.ok(!on[1].includes("\\"), "onload 不能有反斜線");
  const cls = new Set(["ld"]), img = { classList: { remove: k => cls.delete(k) }, removed: false, remove() { this.removed = true } };
  new Function(on[1]).call(img); assert.ok(!cls.has("ld"), "載好就拿掉 ld");
  const run = (im, xq) => { const c = warmCtx(); c.XQ_CDN = xq; c.im = im; vm.runInContext(`(function(){${er[1]}}).call(im)`, c) };
  const cdn = { dataset: { cdnTry: "1" }, removed: false, getAttribute: () => "https://cdn.example/data/npc/zm_central.webp", remove() { this.removed = true } };
  run(cdn, "https://cdn.example/"); assert.equal(cdn.removed, false, "牌旗的 onerror 不能在 CDN 補抓剛開始時就拿掉圖");
  const plain = { dataset: {}, removed: false, getAttribute: () => "data/npc/zm_central.webp", remove() { this.removed = true } };
  run(plain, "https://cdn.example/"); assert.ok(plain.removed, "沒有 CDN 補抓時，載不到照舊拿掉");
});

test("立繪 404：00-util 剛把 src 換成 CDN（cdnTry）那一次放過，CDN 也失敗才拿掉", () => {
  const CDN = "https://cdn.example/";
  const mk = src => ({ dataset: { cdnTry: "1" }, removed: false, getAttribute: () => src, remove() { this.removed = true } });
  const c = warmCtx(); c.XQ_CDN = CDN;
  const im = mk(CDN + "data/npc/zm_central.webp"); c.im = im;
  vm.runInContext("jhImgBad(im)", c); assert.equal(im.removed, false, "同一個錯誤事件裡 CDN 補抓剛開始，不能拿掉");
  vm.runInContext("jhImgBad(im)", c); assert.equal(im.removed, true, "CDN 那次也 404 才拿掉");
  const same = mk("data/npc/zm_central.webp"); c.im = same;
  vm.runInContext("jhImgBad(im)", c); assert.equal(same.removed, true, "src 不是 CDN（補抓沒發生）就直接拿掉");
});

test("〔原始碼〕.ld 時透明、沒有底色和邊框，載好淡入；寬高規則不動（牌旗寬度不變，fit 避讓不受影響）", () => {
  const base = SRC.match(/\.jh-spot \.bn img\{([^}]*)\}/), ld = SRC.match(/\.jh-spot \.bn img\.ld\{([^}]*)\}/);
  assert.ok(base && ld, "兩條規則都要在");
  assert.match(base[1], /width:30px;height:30px/);
  assert.match(base[1], /transition:opacity/);
  assert.match(ld[1], /opacity:0/); assert.match(ld[1], /background:transparent/); assert.match(ld[1], /border-color:transparent/);
  assert.doesNotMatch(ld[1], /width|height|display:none/, ".ld 不能改寬高或拿掉佔位");
});
