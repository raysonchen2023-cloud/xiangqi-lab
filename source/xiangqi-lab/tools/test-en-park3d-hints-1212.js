"use strict";
/* 12/12 iPad 實機英文模式：序局將死後底部跳出「小帥：「咦？這圓石台底下好像畫著什麼？」一直按「－」看看」沒翻。
   來源是 src/park3d.js 的地圖提示 MH（mhShow）：剛進園子「〇〇到〇〇有多遠？按「－」看地圖」、電腦想棋時星樞／幻影棋客的話、拉遠的朱印標籤「原來我們在這裡・〇〇」。
   這些都是掛在園子容器上的 DOM（不是畫布），07i18n 的 MutationObserver 看得到，只是內建字典沒有（外掛字典只有一部分，外掛沒載到就整段中文）。
   修一處查全部：同檔其他掛在畫面上的中文提示也補（進場操作提示、疆域開關與圖例、擂台過場、棋距、望遠鏡、疊子選單、點不準、＋－鈕讀屏名稱、黑洞巨盤視角選單）。
   檢查：① 從 park3d.js 原始碼抽出 mhShow 的字串、城市名表，每座園子的城市代進去，07i18n 純函式區實跑都翻得出、沒有中文；
         ② 同檔其他畫面字串（先確認原始碼裡真的有那段字）都翻得出；
         ③ 假 DOM 照 mhShow 的樣子（div＋<small>）跑 07i18n 的 i18nApply，兩個文字節點都換成英文；
         ④ 改壞驗證：拿掉 07i18n.js 補的那一段，①② 新補的字串就翻不出；
         ⑤ 簡體模式：zh.js 會把 mh-tip 的兩個文字節點都轉（假 OpenCC）。
   不開瀏覽器。用法 node source/run-tests.js test-en-park3d-hints-1212.js */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const rd = p => fs.readFileSync(path.join(__dirname, "..", "..", p), "utf8").replace(/\r\n/g, "\n");
const PK = rd("xiangqi-lab/src/park3d.js"), I18N = rd("xiangqi-db/m/07i18n.js"), ZH = rd("xiangqi-lab/src/zh.js");
const CJK = /[㐀-鿿]/;
const MARK = "/* 12/12 iPad 實機英文模式：3D 園子（src/park3d.js）的地圖提示 MH 沒翻";

/* 07i18n 純函式區（＋要用 DOM 時，加上 I18N_ATTR 到 I18N_MO 前那一段的文字節點處理函式） */
function load(src, dom) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */"); assert.ok(i >= 0 && j > i, "找不到純函式區");
  let code = src.slice(src.indexOf("\n", i) + 1, j);
  if (dom) { const a = src.indexOf("const I18N_ATTR="), b = src.indexOf("let I18N_MO="); assert.ok(a > j && b > a, "找不到文字節點處理函式"); code += "\n" + src.slice(a, b) }
  const ctx = {}; vm.createContext(ctx); vm.runInContext(code + ";this.R={T:i18nText" + (dom ? ",apply:i18nApply" : "") + "}", ctx); return ctx.R;
}

/* ① 從原始碼抽 mhShow 的字串與城市表 */
const cityTab = () => { const m = PK.match(/const MH_CITY=(\{[^\n]*?\});/); assert.ok(m, "park3d.js 找不到 MH_CITY"); return vm.runInNewContext("(" + m[1] + ")") };
function mhTexts() {
  const T = [], re = /mhShow\("mh-[a-z]+",([^;]*?),\d+\)/g; let m;
  while ((m = re.exec(PK))) for (const t of m[1].match(/`[^`]*`/g) || []) T.push(t.slice(1, -1));
  assert.ok(T.length >= 4, "park3d.js 的 mhShow 字串少於 4 個：" + T.length);
  const out = new Set(), C = cityTab();
  const lab = PK.match(/<div class="mh-lab">([^<]*)<\/div>/); assert.ok(lab, "找不到朱印標籤 mh-lab"); T.push(lab[1]);
  for (const k of Object.keys(C)) { const a = C[k][0][0], b = C[k][1][0];   /* mhNm＝c[0]：畫面寫第一個名字 */
    for (const t of T) for (const seg of t.split(/<\/?small>/)) { const s = seg.replace(/\$\{C\[0\]\}/g, a).replace(/\$\{C\[1\]\}/g, b).trim(); if (s && CJK.test(s)) out.add(s) }
    out.add(b);   /* 第二個地名 mh-lab2 單獨一個標籤 */ }
  return [...out];
}

/* ② 同檔其他掛在畫面上的字：[原始碼裡要找得到的那段, 畫面上的字] */
const OTHER = [
  ['"點棋子走棋・點物件看介紹・拖曳轉頭・兩指縮放"', "點棋子走棋・點物件看介紹・拖曳轉頭・兩指縮放"],
  ['"最鼎盛時的疆域"', "最鼎盛時的疆域"], ['(RE.btn||"疆域")+(RON?"：開":"：關")', "疆域：開"], ['(RE.btn||"疆域")+(RON?"：開":"：關")', "疆域：關"],
  ['>擂台開擂<', "擂台開擂"], ['>擂主登台中<', "擂主登台中"], ['`棋距<input', "棋距"],
  ['"望遠鏡：兩指或＋放大（最多 40 倍），拖曳轉方向"', "望遠鏡：兩指或＋放大（最多 40 倍），拖曳轉方向"], ['"回到棋盤視角"', "回到棋盤視角"],
  ['"這裡疊了幾顆子，選一顆"', "這裡疊了幾顆子，選一顆"], ['"選哪顆？"', "選哪顆？"], ['"兩個位置一樣近，請點準一點"', "兩個位置一樣近，請點準一點"],
  ['["＋",.8,"放大"]', "放大"], ['["－",1.25,"縮小"]', "縮小"],
  ...["🌌 全盤", "🏔 低角度", "🪞 側看上下鏡像", "🔄 棋盤背面", "🔭 從底下仰望", "✨ 星空俯瞰", "🕳 望向黑洞", "🧍 主帥近景"].map(s => ['"' + s + '"', s]),
];
/* 疆域圖例（data/eramap/realms.json 的 title、btn、legend，由 park3d 寫進 DOM）裡連外掛字典也翻不出的幾句；
   其他朝代圖例「魏（約 262 年）」這類靠外掛字典的朝代名＋「約 N 年」句型（CDN 實測翻得出），這裡不重複 */
const LEGEND = ["陣法：開", "陣法：關", "千秋石桌・北斗陣眼", "北斗七星（開陽、搖光要等千秋歸位才亮）", "西漢（約前 60 年）", "西域都護府（前 60 年設）", "南朝宋（約 449 年）", "唐的都護府（羈縻地區）", "南方各國（十國）", "明的羈縻衛所"];

const bad = (T, list) => list.filter(s => { const r = T(s); return r == null || CJK.test(r) }).map(s => s + " → " + T(s));

test("① mhShow 地圖提示、朱印標籤：每座園子的城市代進去，都翻得出、沒有中文", () => {
  const { T } = load(I18N), L = mhTexts();
  assert.ok(L.includes("小帥：「咦？這圓石台底下好像畫著什麼？」") && L.includes("一直按「－」看看"), "抽出的字串少了回報的那一句：" + L.join("｜"));
  assert.deepEqual(bad(T, L), [], "翻不出");
  assert.equal(T("小帥：「咦？這圓石台底下好像畫著什麼？」"), "Xiao Shuai: \"Huh? Is something drawn under this round stone table?\"");
  assert.equal(T("南京到北京有多遠？"), "How far is it from Nanjing to Beijing?");
  assert.equal(T("原來我們在這裡・咸陽"), "We're here · Xianyang");
  assert.equal(T("長安到不存在有多遠？"), null, "城市翻不出時整句不換（不出現半中半英）");
});

/* realms.json：倉庫根目錄 data/ 或建好的 site/data/（run-tests 的暫存目錄可能兩個都沒有，那就只驗字典） */
const REALMS = ["../../data/eramap/realms.json", "../site/data/eramap/realms.json", "../../../data/eramap/realms.json"].map(p => path.join(__dirname, p)).find(p => fs.existsSync(p));
test("〔混合〕② 同檔其他畫面字串、疆域圖例：原始碼找得到、都翻得出", t => {
  const miss = OTHER.filter(([k]) => !PK.includes(k)).map(([k]) => k);
  assert.deepEqual(miss, [], "park3d.js 找不到（原文改了，字典要跟著改）");
  const { T } = load(I18N);
  assert.deepEqual(bad(T, [...OTHER.map(x => x[1]), ...LEGEND]), [], "翻不出");
  if (!REALMS) { t.diagnostic("找不到 data/eramap/realms.json，跳過圖例跟資料的對照"); return }
  const RJ = JSON.parse(fs.readFileSync(REALMS, "utf8")), inData = new Set();
  for (const k of Object.keys(RJ)) { const o = RJ[k]; if (!o || typeof o !== "object") continue; if (o.title) inData.add(o.title); if (o.btn) { inData.add(o.btn + "：開"); inData.add(o.btn + "：關") } for (const it of o.legend || []) inData.add(it.g) }
  assert.deepEqual(LEGEND.filter(s => !inData.has(s)), [], "realms.json 找不到這些圖例字");
});

/* ③ 假 DOM：照 mhShow 的樣子（div.mh-tip 裡一段字＋<small>） */
function el(name, cls, kids) {
  const e = { nodeType: 1, nodeName: name, attrs: {}, classList: { contains: c => (cls || "").split(" ").includes(c) }, firstChild: null, nextSibling: null, parentNode: null, childNodes: kids || [],
    hasAttribute(a) { return a in this.attrs }, getAttribute(a) { return a in this.attrs ? this.attrs[a] : null }, setAttribute(a, v) { this.attrs[a] = v },
    get textContent() { return this.childNodes.map(c => c.nodeType === 3 ? c.nodeValue : c.textContent).join("") },
    closest(sel) { for (let n = this; n && n.nodeType === 1; n = n.parentNode) for (const s of sel.split(",")) { const q = s.trim();
      if (q[0] === "." ? n.classList.contains(q.slice(1)) : q[0] === "[" ? n.hasAttribute(q.slice(1, -1)) : n.nodeName === q.toUpperCase()) return n } return null } };
  (kids || []).forEach((k, i, a) => { k.parentNode = e; k.nextSibling = a[i + 1] || null }); e.firstChild = (kids || [])[0] || null; return e;
}
const txt = v => ({ nodeType: 3, nodeName: "#text", nodeValue: v, parentNode: null, nextSibling: null });
const tip = (a, b) => { const t1 = txt(a), t2 = txt(b), d = el("DIV", "mh-tip mh-say", [t1, el("SMALL", "", [t2])]); el("DIV", "park3d", [d]); return { d, t1, t2 } };

test("③ 假 DOM：mh-tip 的大字和 <small> 小字都被 i18nApply 換成英文（MutationObserver 新加節點走的同一條路）", () => {
  const R = load(I18N, true);
  const A = tip("小帥：「咦？這圓石台底下好像畫著什麼？」", "一直按「－」看看"); R.apply(A.d);
  assert.equal(A.t1.nodeValue, "Xiao Shuai: \"Huh? Is something drawn under this round stone table?\"");
  assert.equal(A.t2.nodeValue, "Keep tapping \"－\" and see");
  const B = tip("咸陽到邯鄲有多遠？", "按「－」看地圖"); R.apply(B.d);
  assert.equal(B.t1.nodeValue, "How far is it from Xianyang to Handan?"); assert.equal(B.t2.nodeValue, "Tap \"－\" to see the map");
  /* 朱印本身標了 data-noi18n（印上的字照舊中文） */
  const s = txt("咸<br>陽"), seal = el("DIV", "mh-seal", [s]); seal.attrs["data-noi18n"] = ""; el("DIV", "mh-cer", [seal]); R.apply(seal.parentNode);
  assert.equal(s.nodeValue, "咸<br>陽");
  assert.ok(/class="mh-seal" data-noi18n/.test(PK), "park3d.js 的朱印要留 data-noi18n");
});

test("④ 改壞驗證：拿掉 07i18n.js 補的那一段，新補的字串就翻不出", () => {
  const a = I18N.indexOf(MARK), b = I18N.indexOf("/* #I18N-PURE-END */", a);
  assert.ok(a > 0 && b > a, "找不到補的那一段");
  const cut = I18N.slice(0, a) + I18N.slice(b); assert.ok(cut.length < I18N.length - 1000, "改壞沒有套上");
  const { T } = load(cut);
  const pre = new Set(["咸陽", "長安", "洛陽", "成都", "建康", "揚州", "金陵", "汴京", "臨安", "大都"]);   /* 這些地名本來就翻得出 */
  const L = [...mhTexts().filter(s => !pre.has(s)), ...OTHER.map(x => x[1]), ...LEGEND];
  const still = L.filter(s => { const r = T(s); return r != null && !CJK.test(r) });
  assert.deepEqual(still, [], "拿掉以後還翻得出，測試沒測到補的那一段");
  assert.ok(L.length >= 50, "改壞驗證的字串太少：" + L.length);
});

test("⑤ 簡體模式：zh.js 把 mh-tip 的大字和 <small> 小字都轉成簡體（園子容器沒被跳過）", async () => {
  const A = tip("小帥：「咦？這圓石台底下好像畫著什麼？」", "一直按「－」看看");
  const body = el("BODY", "", [A.d.parentNode]); let onl = null, obs = null;
  const ctx = { localStorage: { getItem: () => JSON.stringify("cn"), setItem() {} }, document: { body, title: "象棋千秋", head: { append(s) { onl = s } }, createElement: () => ({}), addEventListener() {} },
    MutationObserver: class { constructor(f) { obs = f } observe() {} }, navigator: {}, window: null, console };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(ZH, ctx);
  assert.ok(onl, "簡體模式要去載 OpenCC");
  const MAP = { 帥: "帅", 這: "这", 圓: "圆", 臺: "台", 畫: "画", 著: "着", 麼: "么" };
  ctx.OpenCC = { Converter: () => t => t.replace(/./gu, c => MAP[c] || c) }; onl.onload();
  for (let i = 0; i < 4; i++) await new Promise(r => setImmediate(r));
  assert.equal(A.t1.nodeValue, "小帅：「咦？这圆石台底下好像画着什么？」");
  /* 後來才加進來的 mh-tip（MutationObserver 新加的節點）也照轉 */
  const B = tip("小帥：「咦？這圓石台底下好像畫著什麼？」", "一直按「－」看看"); obs([{ type: "childList", addedNodes: [B.d] }]);
  assert.equal(B.t1.nodeValue, "小帅：「咦？这圆石台底下好像画着什么？」");
});
