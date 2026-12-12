"use strict";
/* 12/12 英文盤查（開發者：「盤查英文支援程度是否也達到100%，如果沒有請修正」；正式站英文模式掃 59 個畫面）。
   根因：zh.js 在繁體模式（英文介面也是繁體模式）把 index.html 主程式那個內嵌 <script> 的文字節點當成畫面文字，用 OpenCC 簡→繁整段轉過才執行，
   「台」變「臺」、「萬里」變「萬裡」，畫面字跟外掛英文字典的鍵對不上（說唱台、烽火台、萬里長城、落地燭台、筆和硯台、秦朝擂台……都沒翻）。
   修法：src/zh.js 繁體模式不轉父元素是 SCRIPT、STYLE 這類的文字節點；m/07i18n.js 補修好後還剩的漏翻（字典＋整句句型）。
   檢查：① 用 vm 載入真的 src/zh.js（假 DOM，OpenCC 用真的 opencc-cn2t.js，沒有就用假的），模擬瀏覽器邊解析邊把 <script> 的文字節點送進 MutationObserver：
         繁體模式程式碼不動、畫面上的簡體字照轉；改壞驗證：拿掉那一行，程式碼就被轉成「萬裡長城」「烽火臺」。
         ② 07i18n 純函式區實跑：補的字串都翻得出、沒有中文；改壞驗證：拿掉補的那一段就翻不出。
   不開瀏覽器。用法 node source/run-tests.js test-en-gaps-1212.js */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const ZH = fs.readFileSync(path.join(__dirname, "..", "src", "zh.js"), "utf8").replace(/\r\n/g, "\n");
const I18N = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07i18n.js"), "utf8").replace(/\r\n/g, "\n");
const REAL = m => path.join(__dirname, "..", "site", m === "cn" ? "opencc-t2cn.js" : "opencc-cn2t.js");   /* zh.js 繁體模式載 cn2t、簡體模式載 t2cn */
const FIX = 'if(mode()!=="cn"&&codeTxt(n))return;';
const CODE = '"use strict";const SIGHT=["萬里長城","烽火台","說唱台"];const LANGS=["繁體中文","简体中文"];';

/* 假 DOM：只做 zh.js 用到的部分；文字節點有 parentNode（zh.js 要看父元素） */
function load(src, mode) {
  let obs = null, onl = null;
  const el = (name, kids) => { const e = { nodeType: 1, nodeName: name, attrs: {}, firstChild: null, nextSibling: null, isConnected: true, getAttribute(a) { return this.attrs[a] == null ? null : this.attrs[a] }, setAttribute(a, v) { this.attrs[a] = v }, closest() { return null } };
    (kids || []).forEach((k, i, a) => { k.parentNode = e; k.nextSibling = a[i + 1] || null }); e.firstChild = (kids || [])[0] || null; return e };
  const txt = v => ({ nodeType: 3, nodeName: "#text", nodeValue: v, isConnected: true, nextSibling: null, parentNode: null });
  const pText = txt("設定裡可以選简体中文");   /* 畫面上的字：有純簡體字，繁體模式要轉 */
  const body = el("BODY", [el("P", [pText])]);
  const ctx = { localStorage: { getItem: () => JSON.stringify(mode), setItem() {} }, document: { body, title: "象棋千秋", head: { append(s) { onl = s } }, createElement: () => ({}), addEventListener() {} },
    MutationObserver: class { constructor(f) { obs = f } observe() {} }, window: null, console };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx);
  /* 瀏覽器邊下載邊解析主程式：<script> 底下的文字節點以「新加的節點」送進 MutationObserver */
  const parse = () => { const t = txt(CODE); el("SCRIPT", [t]); obs([{ type: "childList", addedNodes: [t] }]); return t };
  const finish = () => {
    if (!onl) return false;
    if (fs.existsSync(REAL(mode))) { const m = { exports: {} }; new Function("exports", "module", fs.readFileSync(REAL(mode), "utf8"))(m.exports, m); ctx.OpenCC = m.exports }
    else if (mode === "cn") ctx.OpenCC = { Converter: () => t => t.replace(/[設裡選體]/g, c => ({ 設: "设", 裡: "里", 選: "选", 體: "体" })[c]) };
    else ctx.OpenCC = { Converter: () => t => t.replace(/[台里简体]/g, c => ({ 台: "臺", 里: "裡", 简: "簡", 体: "體" })[c]) };   /* 沒有建好的 site 時用假的：照 OpenCC cn→tw 實測的轉法 */
    onl.onload(); return true;
  };
  return { parse, finish, pText };
}
const tick = () => new Promise(r => setImmediate(r));

test("① 繁體模式：主程式 <script> 的文字節點不被 OpenCC 轉（OpenCC 載好前後送進來都一樣），畫面上的簡體字照轉", async () => {
  assert.ok(ZH.includes(FIX), "src/zh.js 找不到繁體模式跳過程式碼那一行：" + FIX);
  const L = load(ZH, "tw");
  const early = L.parse();                       /* OpenCC 還沒載好時送進來 */
  assert.ok(L.finish(), "畫面上有簡體字，應該要去載 OpenCC"); await tick(); await tick();
  const late = L.parse();                        /* OpenCC 載好以後才送進來 */
  for (const t of [early, late]) assert.equal(t.nodeValue, CODE, "程式碼被改了：" + t.nodeValue);
  assert.equal(L.pText.nodeValue, "設定裡可以選簡體中文", "畫面上的簡體字還是要轉成繁體（對照組）");
});

test("① 改壞驗證：拿掉那一行，主程式就被轉成「萬裡長城」「烽火臺」「說唱臺」（就是正式站英文模式看到的字）", async () => {
  const bad = ZH.replace(FIX, "");
  assert.notEqual(bad, ZH, "改壞沒有套上");
  const L = load(bad, "tw"); const early = L.parse(); L.finish(); await tick(); await tick(); const late = L.parse();
  for (const t of [early, late]) { assert.notEqual(t.nodeValue, CODE, "改壞後程式碼應該被轉"); assert.ok(/萬裡長城/.test(t.nodeValue) && /烽火臺/.test(t.nodeValue) && /說唱臺/.test(t.nodeValue), t.nodeValue) }
});

test("① 簡體模式不受影響：畫面上的字照樣轉成簡體", async () => {
  const L = load(ZH, "cn"); L.finish(); await tick(); await tick();
  assert.equal(L.pText.nodeValue, "设定里可以选简体中文");
});

/* ② 07i18n 純函式區 */
function tr(src) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={i18nText,I18N_KEY}", ctx); ctx.R.i18nText.KEY = ctx.R.I18N_KEY; return ctx.R.i18nText;
}
const CJK = /[㐀-鿿]/;
const CASES = [
  ["阿轍：她闖禍了，點她聽她說", "A-Zhe: She's in trouble. Tap to hear her out"],
  ["阿轍：她在等你", "A-Zhe: She's waiting for you"],
  ["【本站目標】翻開秦的《棋話》，看一頁棋理（0/1）", "【Goals at this stop】 Open the Chess Tales of Qin and read one page of theory (0/1)"],
  ["歸位之兆　石桌上的紅子：3／7", "Signs of Return: red pieces on the stone table: 3/7"],
  ["雲河七星的長篇故事，每一站一章，最後還有一章終章；在星槎每站或船艙書架都能讀。", null],
  ["書閣二樓的畫像長廊", "Portrait Gallery on the second floor of the Library Pavilion"],
  ["崇文書閣二樓的畫像長廊", "Portrait Gallery on the second floor of the Chongwen Library"],
  ["再解一次（不改成績）", "Replay (score kept)"],
  ["去解今天的 #12", "Solve today's #12"], ["到園子裡下一盤", "A game in the garden"],
  ["平面棋盤", "2D board"], ["換成平面棋盤：棋子比較大、比較好點", "Switch to the 2D board: bigger pieces, easier to tap"],
];

test("② 修好 zh.js 後還剩的漏翻：渡口讀屏名稱、本站目標、歸位之兆、《雲河七星》卡、畫像長廊圖說都翻得出、沒有中文", () => {
  const T = tr(I18N), bad = [];
  for (const [zh, en] of CASES) { const r = T(zh); if (r == null || CJK.test(r) || (en && r !== en)) bad.push(zh + " → " + r) }
  assert.deepEqual(bad, [], "翻不出或譯文不對：\n" + bad.join("\n"));
  /* 粗體標題單獨一段也照舊翻得出（i18nHalf 整句翻得出時，粗體那段自己翻） */
  assert.equal(T("歸位之兆"), "Signs of Return"); assert.ok(/Goals at this stop/.test(T("【本站目標】") || ""));
  /* 名字翻不出時照人名規則留原文，不整句放棄 */
  const r = T("小翠：她在等你"); assert.ok(r && r.endsWith(": She's waiting for you") && r.replace(/[\uE000\uE001]/g, "").startsWith("小翠"), "人名留原文：" + r);
});

test("② 改壞驗證：拿掉 12/12 補的那一段，這些字串就翻不出", () => {
  const a = I18N.indexOf("/* 12/12 英文盤查"), b = I18N.indexOf("/* #I18N-PURE-END */");
  assert.ok(a > 0 && b > a, "找不到 12/12 補的那一段");
  const T = tr(I18N.slice(0, a) + I18N.slice(b));
  const still = CASES.filter(([zh, en]) => { const r = T(zh); return r != null && !CJK.test(r) && (!en || r === en) }).map(([zh]) => zh);   /* 「再解一次（不改成績）」拿掉後會逐段翻成較長的舊英文，所以有指定譯文的看是不是還一樣 */
  assert.deepEqual(still, [], "拿掉以後還翻得出，測試沒測到補的那一段：" + still.join("、"));
});

/* ③ 挑戰電腦頂欄分頁鈕：英文「Practice room」在 320、375、390 寬折兩行 → 鈕上用 data-i18n 鍵寫短的 Practice；其他地方的「練功房」照舊 */
const CPU = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/08b-cpugame.js"), "utf8").replace(/\r\n/g, "\n");
test("③ 挑戰電腦分頁鈕：練功房那顆帶 data-i18n=\"cpu.segFree\"，英文是一個字的 Practice；別處的「練功房」照舊 Practice room", () => {
  assert.ok(/<button data-m="free" role="tab" data-i18n="cpu\.segFree"><span class="seg-ic" aria-hidden="true">📚 <\/span>練功房<\/button>/.test(CPU), "08b-cpugame.js 的分頁鈕沒有 data-i18n 鍵（中文照舊是練功房）");
  const T = tr(I18N);
  assert.equal(T.KEY["cpu.segFree"], "Practice");
  assert.equal(T("練功房"), "Practice room", "其他地方的練功房不受影響");
  const a = I18N.indexOf("/* 12/12 英文盤查"), b = I18N.indexOf("/* #I18N-PURE-END */");
  assert.equal(tr(I18N.slice(0, a) + I18N.slice(b)).KEY["cpu.segFree"], undefined, "改壞驗證：拿掉補的那一段就沒有這個鍵");
});

/* ④ 320 寬英文按鈕列（#731 版面案例在 CI 的 Linux Chrome＋Noto 量到）：對局按鈕列可以縮、照字長分寬；分頁鈕窄螢幕字小一點 */
test("④ 窄螢幕英文：對局按鈕列（#acts）flex:1 1 auto＋min-width:0＋12px；分頁鈕 .cpu-seg 12px（版面規則最小 12px）；只在 359px 以下、只在英文", () => {
  const i = I18N.indexOf("const I18N_CSS=["), j = I18N.indexOf("];", i); assert.ok(i > 0 && j > i);
  const css = I18N.slice(i, j);
  assert.ok(css.includes('"@media (max-width:359px){html[lang=en] #acts button{flex:1 1 auto;min-width:0;font-size:12px;padding-left:0;padding-right:0;letter-spacing:-.03em}}"'), "對局按鈕列的窄螢幕規則不見了");
  assert.ok(css.includes('"@media (max-width:359px){html[lang=en] .cpu-seg button{min-width:0;font-size:12px!important;letter-spacing:-.03em;padding:0 1px!important}}"'), "分頁鈕的窄螢幕規則不見了");
  assert.ok(css.indexOf("html[lang=en] #acts button{flex:1 1 auto") > css.indexOf('html[lang=en] #acts button{white-space:nowrap}'), "要排在原本 nowrap 那條後面");
});
