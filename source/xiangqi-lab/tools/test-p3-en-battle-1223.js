// 12/23 發布候選版實看（imac1）：
//   ① 英文版的下棋進度、結算、判定這一類「數字＋步／次／題／段」還是中文（「你走（4／10 步）」「失誤 0 次」）→ 07i18n.js 補句型
//   ② 古戰場地圖：英文 320 寬卷分頁蓋住「Conquered 3/26」；打開卡片時選中的標記被推到卷分頁底下 → 07g-battle.js 的 bar()、pan()；開關卡片名稱不會越排越小（btUndo、btBox）
// 每一項都有改壞驗證（swap 找不到要改的字就失敗，確定真的改到）。不開瀏覽器、不連網；真的畫面用無頭 Chrome 另外量，表在 PR 描述。
// 用法 node source/run-tests.js test-p3-en-battle-1223.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../.."), rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n"), I = rd("xiangqi-db/m/07i18n.js"), G = rd("xiangqi-db/m/07g-battle.js"), CSS = rd("xiangqi-db/m.css"), CJK = /[㐀-鿿]/;
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞要剛好改到一處：" + a.slice(0, 40)); return s.replace(a, () => b) };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "切不到：" + a); return s.slice(i, j) };
const T_ = (src = I, ctx) => { const p = src.indexOf("#I18N-PURE-BEGIN"), q = src.indexOf("/* #I18N-PURE-END */"), c = vm.createContext({}); assert.ok(p > 0 && q > p); vm.runInContext(src.slice(src.indexOf("\n", p) + 1, q) + "\n;this.T=i18nText;this.X=i18nExtMerge;this.wait=v=>{I18N_WAIT=v;I18N_CACHE.clear()};this.noLate=()=>{I18N_LATE.length=0;for(const k in I18N_LATEX)delete I18N_LATEX[k];I18N_CACHE.clear()}", c); return ctx ? c : c.T };
const T = T_(), ok = (f, s) => { const r = f(s); return r != null && !CJK.test(r) };

/* 外掛字典 i18n-en.json 只放 CDN，倉庫沒有：這裡抄錄幾條正式字典的句型當樣本；本機有整份字典（XQ_EXT 或 xiangqi-db/i18n-en.json）時改用整份 */
const EXT0 = { en: {}, pat: [["^執(紅|黑) (\\d+) 勝／(\\d+) 盤$", "As $1: $2 wins / $3 games", "t--"], ["^第 ?(\\d+)／(\\d+) 題$", "Puzzle $1/$2", "--"], ["^第 ?(\\d+) 段$", "Section $1", "-"], ["^連猜 (\\d+) 步$", "Guess $1 moves in a row", "-"]] };
const EXTF = [process.env.XQ_EXT, path.join(ROOT, "xiangqi-db/i18n-en.json")].find(f => f && fs.existsSync(f)), EXT = EXTF ? JSON.parse(fs.readFileSync(EXTF, "utf8")) : EXT0;
/* 各頁真的會出現的句子；原本（內建字典）都翻不出 */
const SAY = [
  "第 1 段・你走（4／10 步）",
  "失誤 0 次",
  "・你走了 3／12 步",
  "默契 3 次",
  "走滿 10 步，仕、相不能丟",
  "仕、相不能丟，這一段重來。",
  "6 步內沒有贏下來，這一段重來。",
  "6 步內沒有贏，再試一次。",
  "第 2／5 題・紅方走",
  "第 2 / 5 題",
  "紅方走，找出最好的一步",
  "（答對 3 題才過關）",
  "紅方 3 步殺",
  "第 4 手，這一步對嗎？",
  "錯了 2 顆（棋盤上是正確的擺法）",
  "🎁 讓子：先拿掉 2 顆",
  "⚔ 對手：業9的電腦・你執紅",
  "⚔ 對手：初級的電腦・你執紅",
  "連猜 3 步　● ◎ ○",
  "🔒 第十二回還沒打開：先過第十一回的棋。",
  "🔒 第三回還沒打開：第一集 36 關都過了，第二集才會打開。",
  "過了這一回的棋，就能讀第二回。",
  "📖 讀第三回",
  "📖 回到第三回的正文",
  "🔒 這一卷要 Lv 5 或棋罐 20 子：下船到 🏮 驛站找人下棋練等，或回前面的回多收幾顆子。",
  "12／80 修為・累積 1200",
  "用 3 張手稿換一條線索",
  "📝 散佚手稿 1／3：在園子裡點東西有機會撿到，贏施耐庵一盤一定給一張；湊滿 3 張換一條線索。",
  "📝 石燈籠邊上掉了一張沾了墨的手稿，像是誰寫故事寫到一半掉的（散佚手稿 1 張，湊滿 3 張可以換一條秘境棋友的線索）",
  "📝 施耐庵塞給你一張手稿：「這一回寫的是別人藏身的地方，你拿去吧。」（散佚手稿 2 張）",
  "（已解 4 局）",
  "🎴 最後一將用錯了子。這一步沒過，從 2 步前重下",
  "🔒 卷一先打下 3 場，卷二才會開",
  "紅先 3 步殺",
  "✔ 題目做好了：黑先 3 步殺",
  "朋友出的象棋題，紅先 3 步殺，你解得開嗎？",
  "我解開了朋友出的象棋題：紅先 3 步殺，一次就對",
  "我解開了朋友出的象棋題：紅先 3 步殺，走錯 2 次",
  "電腦在這個局面找不到 3 步內的殺法。",
  "其實 2 步就殺得到，要改成 2 步殺嗎？",
  "✔ 電腦確認 3 步殺得到。",
  "3 步殺，開始走正解",
  "・你走紅方，黑方由電腦應・還剩 2 步",
  "這步之後 2 步內殺不到，換一步。",
  "🔴 紅方（你）走・第 2／9 步",
  "紅方走・第 2／7 步・一步都不能錯",
  "試走結束（走了 6 步）",
  "今日茶單 1／3",
  "・今天還能走 2 站",
  "冬至 12/21 開始・還有 3 天",
  "已染 2／81・下一個冬至還有 300 天",
  "消寒圖已染 2／81 瓣",
  "⛵ 唐朝還有 3 題殘局",
  "「今天接著講《石桌往事》第三回。」",
  "找到 2／6 位。還沒找到的藏在各朝代的園子裡；點將台可以用將令換線索。",
  "第 5 級・下過 2 盤，贏 1 盤、輸 1 盤・今天路過，明天就不一定在了",
  "👪 家長加了 10 分鐘，好好玩！",
  "你已經連續玩了 40 分鐘囉。看看窗外遠的地方，讓眼睛也休息。",
  "已通關 3／10 級",
  "・平均每步比最佳著法少 12 分（20 步有評到）",
  "執紅 3 勝／5 盤",
  "📤 匯出這 12 盤的棋譜（PGN／中文記譜）",
  "用過提示或悔棋的 3 盤不算。",
  "車輪戰、盲棋的 2 盤不算。",
  "大概在 61～72 分之間",
  "第 12 回合你走炮二平五之後，局勢轉成你有利。",
  "⬇ 正在下載新版　3／12",
  "👥 熟面孔（1／4 在線上）",
  "🏆 贏了　積分 +16　→ 1216 分（升為 業9）",
  "輸了　積分 -9　→ 1200 分",
  "特殊成就 2／8",
  "⚠ 第 3 桌被將軍！",
  "・剩餘元氣 12／30",
  "定軌力 3／5・星芒 1／6",
  "🔎 這盤最關鍵的一步：第 12 步你走「炮二平五」【敗著】",
  "起點局面（第 12 步之後）。按 ▶ 或往左滑，一步一步看；點棋子可以自己改走。",
  "🧑‍🏫 作業第 1／5 題：",
  "輪到你（紅方）走・第 3 步",
  "同桌對弈下到第 12 手。要接著下，還是開一盤新的？",
  "⚖ 裁判看盤…",
  "測驗 2 次・猜著法 3 局・練習量約 40 盤",
  "紅黑勢力相當的中局，你執紅：撐過 6 步，不被將死、車一輛都不能丟（對手：第 3 級電腦）",
  "他走了「炮二平五」，你下一手就「馬8進7」。"
];

test("〔行為〕①進度、結算、判定的句子都有英文，不會半中半英", () => {
  assert.ok(SAY.length >= 80); assert.deepEqual(SAY.filter(s => !ok(T, s)), []);
  assert.equal(T("第 1 段・你走（4／10 步）"), "Section 1 · Your move (4/10)"); assert.equal(T("失誤 0 次"), "Mistakes 0"); assert.equal(T("走滿 10 步，仕、相不能丟"), "Play 10 moves without losing: Advisor, Elephant");
});
test("〔行為〕①裡面有一段翻不出就整句留中文；不相干的句子不會被這批句型吃掉", () => {
  assert.equal(T("下一場：沒有這場仗甲乙 ›"), null); assert.equal(T("先打下「沒有這場仗甲乙」才開"), null); assert.equal(T("走子要 3 步"), null);
});

test("〔行為〕①外掛字典、內建字典原本就有的英文一個字都不變；字典還在下載時先不補，載完再補", t => {
  const N = T_(I, 1), O = T_(I, 1); N.X(EXT); O.X(EXT); O.noLate();   /* O＝同一份程式把補漏句型清空，等於原本的翻法 */
  const L = SAY.concat(SAY.flatMap(s => s.split("・")), SAY.map(s => s.replace(/\d+/g, "1")), ["執紅 3 勝／5 盤", "執黑 1 勝／2 盤", "第 2／5 題", "第 1 段", "連猜 3 步"]), was = L.filter(s => O.T(s) != null);
  assert.ok(was.length >= 5); assert.deepEqual(was.filter(s => N.T(s) !== O.T(s)), []); t.diagnostic((EXTF ? "整份外掛字典" : "抄錄的字典樣本") + "：比對 " + was.length + " 句");
  assert.equal(N.T("執紅 3 勝／5 盤"), "As Red: 3 wins / 5 games"); assert.equal(N.T("第 2／5 題"), "Puzzle 2/5"); assert.equal(N.T("第 1 段"), O.T("第 1 段")); assert.equal(N.T("連猜 3 步"), "Guess 3 moves in a row");
  const W = T_(I, 1); W.wait(1); assert.equal(W.T("第 2／5 題"), null); assert.equal(W.T("失誤 0 次"), null); W.X(EXT); W.wait(0); assert.equal(W.T("第 2／5 題"), "Puzzle 2/5"); assert.equal(W.T("失誤 0 次"), "Mistakes 0");
  assert.match(I, /\nI18N_WAIT=1;/); assert.match(I, /\.catch\(\(\)=>null\)\.then\(o=>\{I18N_WAIT=0;I18N_CACHE\.clear\(\);const n=i18nExtMerge\(o\)/);
});
test("〔行為〕①單數", () => { assert.match(T("用 1 張手稿換一條線索"), /1 manuscript for/); assert.match(T("🔒 卷一先打下 1 場，卷二才會開"), /1 battle in/); assert.equal(T("等 1 場"), "1 battle in all"); assert.equal(T("等 5 場"), "5 battles in all") });

/* 假的頂欄標題：一行放得下 W px，字寬照字級算 */
function fitTitle(src, len, o) { const st = { fs: o.fs || 16, inl: o.inl || null }, T = { style: { removeProperty(k) { if (k === "font-size") st.inl = null }, setProperty(k, v, pr) { if (k !== "font-size") { (o.pad = o.pad || {})[k] = v; return } assert.equal(pr, "important"); st.inl = parseFloat(v) } }, querySelector: () => o.btn || null }, now = () => st.inl || st.fs;
  const doc = { getElementById: id => id === "title" ? T : { classList: { contains: () => false } }, createRange: () => ({ selectNodeContents() {}, getClientRects: () => Array.from({ length: Math.ceil(len * now() * .5 / o.w) }, (_, i) => ({ width: 50, top: i * 20, bottom: i * 20 + 18 })) }) };
  new Function("document", "innerWidth", "getComputedStyle", "i18nLang", cut(src, "function i18nTitleFit(", "function i18nTitleWatch(") + ";i18nTitleFit()")(doc, o.vw || 320, () => ({ fontSize: now() + "px", whiteSpace: "normal" }), () => o.lang || "en"); return now() }
test("〔行為〕頂欄英文標題：兩行內放得下的維持原本字級，超過兩行才縮、最小 12px；中文、寬螢幕、標題是按鈕的不動", () => {
  assert.equal(fitTitle(I, 13, { w: 116 }), 16); assert.equal(fitTitle(I, 28, { w: 116 }), 16); assert.equal(fitTitle(I, 32, { w: 116 }), 14); assert.equal(fitTitle(I, 90, { w: 116 }), 12);
  assert.equal(fitTitle(I, 32, { w: 116, lang: "zh-Hant" }), 16); assert.equal(fitTitle(I, 32, { w: 116, vw: 768 }), 16); assert.equal(fitTitle(I, 32, { w: 116, btn: {} }), 16);
  assert.equal(fitTitle(I, 15, { w: 116, inl: 14 }), 14, "首頁自己設的字級不能清掉"); assert.equal(fitTitle(swap(I, "if(T._i18nZ){", "{"), 15, { w: 116, inl: 14 }), 16, "改壞對照：一律清掉就變回大字、壓到右邊的鈕");
  assert.match(cut(I, "function i18nTitleWatch(", "\nfunction "), /T\.parentNode,\{attributes:true,attributeFilter:\["class"\]\}/);
  assert.equal(fitTitle(swap(I, "z>=12&&lines()>2", "z>=12&&z>12"), 13, { w: 116 }), 13, "改壞對照：不看放不放得下就縮");
});

/* ② 用假的版面跑真的 bar()、uiBox()、pan()：框都是螢幕座標；地圖 svg 的框跟著 translateY 走 */
const FN = (src = G) => cut(src, "  const bar=()=>{", "  const fit=()=>{if(!W.isConnected)");
const FIX = (src = G) => cut(src, "function btFix(", "function btFixSoon(");
function stage(src, o) {
  let off = 0; const cl = (...a) => { const s = new Set(a); return { add: x => s.add(x), remove: x => s.delete(x), contains: x => s.has(x) } };
  const R = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t });
  const fix = (b, c = cl()) => ({ classList: c, style: {}, getBoundingClientRect: () => R(...b) }), mapped = (b, ...c) => ({ classList: cl(...c), getBoundingClientRect: () => R(b[0], b[1] - off, b[2], b[3] - off) });
  /* 頁名條：標題自然寬 h 隨字級縮放，放不下跟進度折成兩行就變高 */
  const h2 = { style: {}, get offsetWidth() { return this.style.display === "none" ? 0 : o.hw * (parseFloat(this.style.fontSize) || 15) / 15 } };
  const bar = { clientWidth: 246, offsetTop: 10, get offsetHeight() { return this.h() }, h: () => h2.style.display === "none" ? 31 : h2.offsetWidth + 100 > 222 ? 58 : 35, querySelector: () => h2, classList: cl(), getBoundingClientRect() { return R(10, 70, 256, 70 + this.h()) } };
  const vt = { style: { top: "62px" }, getBoundingClientRect() { const t = 60 + parseFloat(this.style.top); return R(10, t, 310, t + 56) } };
  const vb = { classList: cl(), parentNode: vt, getBoundingClientRect: () => { const q = vt.getBoundingClientRect(); return R(10, q.top + 2, 330, q.bottom - 2) } }, info = fix([266, 70, 310, 114]);
  const mk = m => { const kids = [mapped(m.dot), mapped(m.name, "bt-mn"), mapped([m.dot[0] - 9, m.dot[1] - 9, m.dot[2] + 9, m.dot[3] + 9], "bt-selr")]; return { classList: cl("bt-mk"), children: kids, querySelectorAll: s => kids.filter(k => s.split(",").some(x => k.classList.contains(x.trim().slice(1)))) } };
  const marks = o.marks.map(mk), lands = (o.lands || []).map(b => mapped(b, "bt-ml")), all = [...marks, ...marks.flatMap(m => m.children), ...lands];
  const sv = { style: { set transform(v) { const m = /translateY\((-?[\d.]+)px\)/.exec(v); off = m ? -m[1] : 0 } }, getBoundingClientRect: () => R(0, 60 - off, 320, 568 - off),
    querySelectorAll: s => s === ".ov" ? all.filter(e => e.classList.contains("ov")) : s === "g.bt-mk" ? marks : s === "text.bt-ml" ? lands : assert.fail(s) };
  const M = { querySelector: s => s === "svg" ? sv : marks[+/"(\d+)"/.exec(s)[1]], getBoundingClientRect: () => R(0, 60, 320, 568) };
  const W = { querySelector: s => s === ".bt2-bar" ? bar : s === "#bt2V" ? vt : null, querySelectorAll: () => [bar, info, vb], getBoundingClientRect: () => R(0, 60, 320, 568) }, Sh = { hidden: !!o.closed, classList: cl() };
  const F = new Function("W", "M", "Sh", "wide", "sel", "off", FIX() + src + "\n;return{bar,pan}")(W, M, Sh, () => false, 0, 0); F.bar(); F.pan();
  const B = e => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom] }, hit = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1], UI = [bar, info, vb].map(B);
  return { barOverTab: hit(B(bar), B(vb)), title: h2, off, covered: e => e.classList.contains("ov") ? false : UI.some(u => hit(B(e), u)), overSheet: e => B(e)[3] > 568 - 508 * .6, marks, lands, Sh, F };
}
/* 寬 320 的真實形狀：標記在畫面下半，抽屜占下面六成 */
const LOW = { hw: 200, marks: [{ dot: [150, 380, 174, 404], name: [180, 380, 260, 404] }, { dot: [60, 300, 84, 324], name: [88, 300, 150, 312] }], lands: [[100, 310, 160, 322], [100, 560, 160, 566]] };
test("〔行為〕②頁名條變高時卷分頁往下排，不蓋住進度字；標題放不下先縮字（最小 12px）再收起來", () => {
  for (const hw of [100, 200, 230, 262, 400]) { const r = stage(FN(), { ...LOW, hw }), z = parseFloat(r.title.style.fontSize) || 15; assert.equal(r.barOverTab, false, "標題寬 " + hw); assert.ok(z >= 12); assert.ok(r.title.style.display === "none" || r.title.offsetWidth <= 222, "標題超框 " + hw) }
  assert.equal(stage(FN(), { ...LOW, hw: 400 }).title.style.display, "none"); assert.ok(!stage(FN(), { ...LOW, hw: 230 }).title.style.display);
});
test("〔行為〕②打開卡片：選中的標記和名稱在卷分頁下緣到抽屜上緣之間；別的標記、地名壓到就先藏，收起抽屜都回來", () => {
  const r = stage(FN(), LOW), [a, b] = r.marks; assert.ok(r.off > 0);
  for (const e of a.children) { assert.equal(e.classList.contains("ov"), false); assert.equal(r.covered(e), false); assert.equal(r.overSheet(e), false) }
  assert.ok(b.classList.contains("ov") && r.lands[0].classList.contains("ov") && !r.lands[1].classList.contains("ov"));
  const o0 = r.off; r.F.pan(); assert.ok(o0 > 0 && b.classList.contains("ov"), "再排一次結果一樣"); r.Sh.hidden = true; r.F.pan(); assert.ok(!b.classList.contains("ov") && !r.lands[0].classList.contains("ov"));
  const up = stage(FN(), { ...LOW, marks: [{ dot: [150, 200, 174, 224], name: [180, 200, 260, 224] }] }); assert.equal(up.off, 0, "本來就看得到的不推");
});
/* 真的 battleMapHTML 排出來的地圖，做成假的 svg（字寬用估的）：星形、光暈、選中圈每量一次大小都不同；卡片開著時整張圖往上推 */
const site = f => JSON.parse(rd("xiangqi-lab/site/data/" + f));
function maps(lang) {
  const src = cut(G, "function btEn(", "/* 11/17 測試員 D 第 9 輪 P3-1"), BJ = site("canju/battles2.json"), LJ = site("eramap/labels.json"), out = [];
  const c = vm.createContext({ document: { documentElement: { lang } }, i18nText: s => lang === "en" ? T(s) : null, battleOpen: (k, i, S) => i === 0 || !!S[i - 1] || !!S[i], store: { get: (k, d) => d, set() {} }, matchMedia: () => ({ matches: false }), innerWidth: 390, esc: s => String(s == null ? "" : s), eraLabel: k => k });
  vm.runInContext(src + ";this.H=battleMapHTML", c);
  for (const era in BJ.eras) { const all = BJ.eras[era]; for (const vo of [...new Set(all.map(b => b.vol || 1))]) { const idx = all.map((b, j) => j).filter(j => (all[j].vol || 1) === vo);
    out.push([era + " 卷" + vo, c.H(era, idx.map(j => all[j]), Object.fromEntries(idx.slice(0, 2).map(j => [j, {}])), null, LJ, { A: 390 / 785, bare: 1, px: 390, top: 116, bot: 68, k: 1.3, idx, sk: era })]) } }
  return out;
}
function fakeSvg(html, st) {
  const [vx, vy, w, h] = html.match(/viewBox="([-\d.]+) ([-\d.]+) ([\d.]+) ([\d.]+)"/).slice(1).map(Number), s = 390 / w, H = h * s, box = (l, t, r, b) => ({ left: l, top: t, right: r, bottom: b, width: r - l, height: b - t });
  const at = (x, y) => [(x - vx) * s, 59 + (y - vy) * s - st.off], cls = c => ({ contains: x => c.split(" ").includes(x) }), cw = t => [...t].reduce((a, ch) => a + (CJK.test(ch) ? 1.05 : .6) * st.big, 0);
  const shape = (c, X, Y, r) => ({ tagName: "path", classList: cls(c), parentNode: { getScreenCTM: () => ({ a: s }) }, getBBox: () => ({ width: r * 2, height: r * 2 }), getBoundingClientRect: () => { const [x, y] = at(X, Y), k = c ? .8 + (st.t = (st.t * 7 + 3) % 11) / 11 * .4 : 1, R = r * s * k; return box(x - R, y - R, x + R, y + R) } });
  const text = (c, X, Y, x, y, fs, anc, body) => { const A = { y: String(y), "font-size": String(fs) }, Z = [...body.matchAll(/<tspan[^>]*dy="([-\d.]+)"[^>]*>/g)].map(m => { const a = { dy: m[1] }; return { getAttribute: k => a[k] == null ? null : a[k], setAttribute: (k, v) => { a[k] = String(v) }, removeAttribute: k => { delete a[k] } } }), L = body.includes("<tspan") ? body.split("</tspan>").map(z => z.replace(/<[^>]*>/g, "")).filter(Boolean) : [body];
    return { tagName: "text", body, classList: cls(c), A, Z, getAttribute: k => A[k] == null ? null : A[k], setAttribute: (k, v) => { A[k] = String(v) }, removeAttribute: k => { delete A[k] }, querySelectorAll: () => Z,
      getBoundingClientRect: () => { const f = +A["font-size"], wd = Math.max(...L.map(cw)) * f * s, [px, py] = at(X + x, Y + +A.y), l = anc === "start" ? px : anc === "end" ? px - wd : px - wd / 2; return box(l, py - f * .9 * s, l + wd, py + ((L.length - 1) * 1.25 + .3) * f * s) } } };
  const G = [...html.matchAll(/<g class="bt-mk([^"]*)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"[^>]*>(.*?)<\/g>/g)].map(m => { const X = +m[2], Y = +m[3], r = w * .027, n = /<text x="([-\d.]+)" y="([-\d.]+)" font-size="([\d.]+)"[^>]*text-anchor="(\w+)" class="bt-mn[^"]*">(.*?)<\/text>/.exec(m[4]);
    return { children: [...(/bt-star/.test(m[4]) ? [shape("bt-glow", X, Y, r * 3), shape("bt-star", X, Y, r * 2.3)] : []), shape("", X, Y, r), ...(n ? [text("bt-mn", X, Y, +n[1], +n[2], +n[3], n[4], n[5])] : [])] } });
  const mn = G.map(g => g.children[g.children.length - 1]).filter(e => e.tagName === "text"), ml = [...html.matchAll(/<text x="([-\d.]+)" y="([-\d.]+)" font-size="([\d.]+)"[^>]*class="bt-ml[^"]*">(.*?)<\/text>/g)].map(m => text("bt-ml", 0, 0, +m[1], +m[2], +m[3], "middle", m[4]));
  const sv = { viewBox: { baseVal: { width: w, height: h } }, getBoundingClientRect: () => box(0, 59 - st.off, 390, 59 + H - st.off), querySelectorAll: q => q === "g.bt-mk" ? G : q === "text.bt-mn" ? mn : q === "text.bt-ml" ? ml : assert.fail(q) };
  const ui = [[10, 69, 326, 120], [10, 121, 380, 180], [336, 69, 380, 113]].map(b => ({ hidden: false, getClientRects: () => [1], getBoundingClientRect: () => box(...b) }));
  return { M: { querySelector: () => sv, getBoundingClientRect: () => box(0, 59, 390, 59 + H) }, W: { querySelectorAll: () => ui }, get: () => [...mn, ...ml].map(t => [t.body, t.A.y, t.A["font-size"], t.A.visibility || "", t.Z.map(z => z.getAttribute("dy")).join()].join("|")), n: mn.length + ml.length };
}
/* 每一卷：第一次排完記下來，之後卡片開（往上推 180px）、關各 8 次，每次都重排一遍；回傳跟第一次不同的字。big＝2 是把字放寬一倍的擠壓情況（真實字型比估的寬、字擠成一團時，第一次排不開的才會越排越小） */
function toggles(src) {
  let n = 0, adj = 0; const bad = [], fix = new Function(FIX(src) + ";return btFix")();
  for (const lang of ["zh-Hant", "en"]) for (const [tag, html] of maps(lang)) for (const big of [1, 2]) { const st = { off: 0, t: 1, big }, D = fakeSvg(html, st), raw = D.get(); fix(D.M, D.W); const a = D.get(); n += D.n; adj += a.filter((x, i) => x !== raw[i]).length;
    for (let q = 0; q < 16; q++) { st.off = q % 2 ? 0 : 180; fix(D.M, D.W); const b = D.get(); const i = b.findIndex((x, j) => x !== a[j]); if (i >= 0) { bad.push(`${lang} ${tag} 第 ${(q >> 1) + 1} 次${q % 2 ? "關" : "開"}：${a[i]} → ${b[i]}`); break } } }
  return { n, adj, bad };
}
test("〔行為〕②十二朝每一卷、中英文：卡片開關 8 次，戰役名、地名的字級、y、行距、藏不藏跟第一次一模一樣", t => {
  const r = toggles(G); t.diagnostic(`${r.n} 個字，其中 ${r.adj} 個需要調整`); assert.ok(r.n > 500 && r.adj > 10, r.n + "／" + r.adj); assert.deepEqual(r.bad, []);
});
test("〔原始碼〕②按鈕、標題不折行；英文用短字；標題有圖示時高度上限放寬，字級只在超過兩行時才縮", () => {
  assert.match(CSS, /\.bt2-bar h2\{flex:none;white-space:nowrap;/); assert.match(CSS, /\.bt2-nav \.btn\{white-space:nowrap;/); assert.match(CSS, /\.bt2-lh\{display:flex;flex-wrap:wrap;/); assert.match(CSS, /\.bt2-map \.ov,\.bt2-map \.ov \*\{visibility:hidden!important/);
  assert.ok(G.includes('btgEn()?"‹ Prev":"‹ 上一場"') && G.includes('btgEn()?"Next ›":"下一場 ›"')); assert.match(I, /html\[lang=en\] #title:has\(\.eic\)\{max-height:calc\(2\.35em \+ 13px\)\}/);
  assert.ok(!/#title \.eic\{margin-top:-/.test(I) && !/max-width:374px\)\{html\[lang=en\] #title\{/.test(I)); assert.ok(cut(I, "function i18nTitleFit(", "function i18nTitleWatch(").includes("z>=12&&lines()>2;z--")); assert.ok(I.includes("try{i18nTitleWatch()}catch(e){}"));
  assert.match(cut(G, "  const close=()=>{", "\n"), /^(?!.*btFixSoon)/); assert.ok(cut(G, "  function lhFit(){", "\n").includes("z>=12&&H.clientWidth&&b.offsetWidth>H.clientWidth;z--"));
  assert.match(cut(G, "  const fit=()=>{if(!W.isConnected)", "  const tabs=()=>"), /bar\(\);const A=/);
});
test("〔改壞〕每一處拿掉都會被上面的檢查抓到", () => {
  const t1 = T_(swap(I, "[/^你走（(\\d+)／(\\d+) 步）$/", "[/^不會有這句 (\\d+)／(\\d+)$/")); assert.equal(ok(t1, "你走（4／10 步）"), false);
  assert.ok(toggles(swap(G, "  btUndo(sv);\n", "")).bad.length > 0, "拿掉還原：名稱越排越小"); assert.ok(toggles(swap(G, "b[1]+dy0,b[2],b[3]+dy0", "b[1],b[2],b[3]")).bad.length > 0, "卡片開著時按鈕位置沒換算"); assert.ok(toggles(swap(G, '(c.contains("bt-star")||c.contains("bt-selr")||c.contains("bt-glow"))', "false")).bad.length > 0, "星形照動畫當下的大小量");
  { const N = T_(I.replace("R.some(x=>x==null)?null:f(...R)};\nI18N_LATE.push(", "R.some(x=>x==null)?null:f(...R)};\nI18N_PAT.push("), 1); N.X(EXT); assert.notEqual(N.T("第 2／5 題"), "Puzzle 2/5", "放回內建句型就蓋掉外掛字典") }
  const s = FN(), low = { ...LOW, hw: 200 };
  assert.equal(stage(swap(s, 'if(T)T.style.top=Math.max(62,B0.offsetTop+B0.offsetHeight+2)+"px"', ""), low).barOverTab, true, "卷分頁固定 62px 就蓋住頁名條");
  assert.ok(!stage(swap(s, 'if(over())h.style.display="none";', ""), { ...LOW, hw: 400 }).title.style.display);
  const p = stage(swap(s, "(tb+top)/2", "(mr.top+top)/2"), low); assert.ok(p.marks[0].children.some(e => p.covered(e)), "照舊放在地圖上緣和抽屜中間＝推到分頁底下");
  const q = stage(swap(s, 'if(z!==g&&hid(bx(shp(z))))z.classList.add("ov")', 'if(0)0'), low); assert.equal(q.marks[1].classList.contains("ov"), false);
});
test("〔行為〕①整句有現成英文的不先拆句：外掛字典有「對→vs.」時，選對的提示仍是整句", () => {
  const X = { en: { "對": "vs. " }, pat: [] }, S = "✔ 對，就是這一步", W = "✔ Yes, this is the move";
  const t1 = T_(I, 1); t1.X(X); assert.equal(t1.T(S), W);
  const t2 = T_(swap(I, "{if(x===2&&I18N_LATEX[s])return I18N_LATEX[s];", "{"), 1); t2.X(X); assert.notEqual(t2.T(S), W, "拿掉先查整句就壞");
});
test("〔原始碼〕英文頂欄標題的字尾有留白、頂欄不變高：下內距和外距互相抵掉，高度上限一起加", () => {
  const m = I.match(/html\[lang=en\] #topbar:not\(\.clk-on\) #title:not\([^{]*\{padding-bottom:(\d)px;margin-bottom:-(\d)px\}[^"]*max-height:calc\(2\.35em \+ (\d)px\)/); assert.ok(m && +m[1] >= 3 && m[1] === m[2] && m[1] === m[3]);
});
test("〔行為〕縮到 12px 還超過兩行的標題拿掉字尾留白（第三行才不會露出來）；兩行內的不動", () => {
  const pad = (src, len) => { const o = { w: 116 }; fitTitle(src, len, o); return o.pad || null };
  assert.deepEqual(pad(I, 90), { "padding-bottom": "0px", "margin-bottom": "0px" }); assert.equal(pad(I, 13), null); assert.equal(pad(I, 32), null);
  assert.equal(pad(swap(I, "if(lines()>2&&B&&", "if(0&&B&&"), 90), null, "改壞對照：拿掉就還是留 3px");
});
