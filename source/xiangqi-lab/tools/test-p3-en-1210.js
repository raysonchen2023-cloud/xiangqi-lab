// 12/10 英文掃頁 P3 小修（iMac Claude 2）：
//   ① 小帥的閒聊補英文（m/07i18nb-bot.js）：bot3d.js 的 LINES、EXTRA、HINTS、動作與固定台詞全部翻得出；data/ 組出來的句子（術語、棋手、公園故事）至少 95%（資料只有發布才動，改幾句不擋發布，沒補的照舊藏起來）
//   ② 猜著法、每週回顧、驛站三處小字；粗體把一句話切開時，前半句先翻成英文，粗體那段也要翻（i18nHalf 用原文比對）
//   ③ 開頭畫面登入卡文字對比至少 4.5:1；④ 不知道性別的棋友寫 their；⑤ 茶杯、驛站的預習卷與棋譜；⑥ 圓棋子上的棋子字不翻；⑦ 我的角色英文名牌不跑出木牌
// 每一項都有改壞驗證（swap 找不到要改的字就失敗，確定真的改到）。不開瀏覽器、不連網。用法 node source/run-tests.js test-p3-en-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../.."), rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n"), M = f => rd("xiangqi-db/m/" + f);
const I = M("07i18n.js"), BOT = M("07i18nb-bot.js"), B3 = rd("xiangqi-lab/src/bot3d.js"), ACC = M("07m6-acct.js"), LEG = M("07-legend.js"), CSS = rd("xiangqi-db/m.css"), CJK = /[㐀-鿿]/;
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞要剛好改到一處：" + a.slice(0, 40)); return s.replace(a, () => b) };
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "切不到：" + a); return s.slice(i, j) };

/* 跑真的 07i18n 純函式區＋換字那幾支＋小帥字典 */
function kit(src = I, bot = BOT) {
  const p = src.indexOf("#I18N-PURE-BEGIN"), q = src.indexOf("/* #I18N-PURE-END */"), c = vm.createContext({});
  vm.runInContext("function i18nLang(){return'en'}" + src.slice(src.indexOf("\n", p) + 1, q) + "\n" + cut(src, "const I18N_ATTR=[", "let I18N_MO=null") + "\n" + bot + "\n;this.T=i18nText;this.A=i18nApply;this.R=i18nRevert;this.X=i18nExtMerge", c);
  return c;
}
const K = kit(), ok = (T, s) => { const r = T(s); return r != null && !CJK.test(r) }, miss = (T, L) => L.filter(s => CJK.test(s) && !ok(T, s));

/* 小型 DOM：只有這幾支函式用到的部分 */
function dom(html) {
  const mk = (name, at) => ({ nodeType: 1, nodeName: name.toUpperCase(), at, childNodes: [], parentNode: null,
    get firstChild() { return this.childNodes[0] || null }, get textContent() { return this.childNodes.map(n => n.nodeType === 3 ? n.nodeValue : n.textContent).join("") },
    classList: { contains: c => (at.class || "").split(" ").includes(c) }, hasAttribute: a => a in at, getAttribute: a => a in at ? at[a] : null, setAttribute(a, v) { at[a] = v },
    closest(sel) { for (let e = this; e; e = e.parentNode) for (const s of sel.split(",")) { const t = s.trim(); if (t[0] === "." ? e.classList.contains(t.slice(1)) : t[0] === "[" ? t.slice(1, -1) in e.at : e.nodeName === t.toUpperCase()) return e } return null } });
  const root = mk("div", {}); let cur = root; const add = n => { n.parentNode = cur; const l = cur.childNodes[cur.childNodes.length - 1]; if (l) l.nextSibling = n; n.nextSibling = null; cur.childNodes.push(n) };
  for (const m of html.matchAll(/<(\/?)([a-z0-9]+)((?:\s+[\w-]+="[^"]*")*)\s*>|([^<]+)/g)) {
    if (m[4]) add({ nodeType: 3, nodeValue: m[4] }); else if (m[1]) cur = cur.parentNode; else { const e = mk(m[2], Object.fromEntries([...m[3].matchAll(/([\w-]+)="([^"]*)"/g)].map(x => [x[1], x[2]]))); add(e); cur = e } }
  assert.equal(cur, root, "標籤要成對"); return root;
}
const show = (html, k = K) => { const d = dom(html); k.A(d); const t = d.textContent; k.R(d); assert.equal(d.textContent, dom(html).textContent, "切回中文要還原"); return t };

/* ① 小帥的句子：照 bot3d.js 的寫法組 */
const lines = new Function(cut(B3, "const LINES=", "  // 意見回饋 165") + ";return LINES")(), extra = new Function(cut(B3, "const EXTRA=", "  let ALL=") + ";return EXTRA")();
const hints = new Function("return " + B3.match(/const HINTS=(\[.*?\]);/)[1])();
const says = [...new Set([...B3.matchAll(/say:"([^"]+)"/g), ...B3.matchAll(/\bsay\("([^"]+)"/g), ...[...B3.matchAll(/say\(ML\("\w+"\)\|\|pick\(\[([^\]]+)\]/g)].flatMap(m => [...m[1].matchAll(/"([^"]+)"/g)])].map(m => m[1]))];
const SRC = [...lines, ...extra, ...hints, ...says];
function fromData() {
  const J = f => JSON.parse(rd("xiangqi-lab/site/data/" + f)), c = new Function(cut(B3, "const cut=(t,n)=>", "\n") + ";return cut")(), out = [];
  for (const x of J("terms.json").items) out.push(`術語小教室：「${x.n}」——${c(x.d, 40)}`);
  for (const x of Object.values(J("gmbios.json"))) { if (!x || !x.zh || /撤銷/.test(x.bio || "") || x.revoked) continue; if (x.gm) out.push(`你知道嗎？${x.zh}在 ${x.gm} 年獲授特級大師`); if (x.titles && x.titles[0]) out.push(`${x.zh}拿過「${c(x.titles[0], 26)}」`); if (x.from) out.push(`${x.zh}：${c(x.from, 24)}`); if (x.style) out.push(`${x.zh}的棋風：${c(x.style, 26)}`) }
  return out.concat(rd("xiangqi-lab/site/data/qa/park-tales.txt").split("\n").map(x => x.trim()).filter(Boolean));
}
test("①小帥：bot3d.js 裡的每一句都有英文（不靠外掛字典）", () => {
  assert.ok(lines.length > 280 && extra.length > 280 && says.length >= 50, [lines.length, extra.length, says.length].join("、")); assert.deepEqual(miss(K.T, SRC), []);
});
test("①小帥：術語、棋手、公園故事組出來的句子至少 95% 有英文", t => {
  const D = fromData(), m = miss(K.T, D); assert.ok(D.length > 1000); t.diagnostic(`data/ 組出 ${D.length} 句，缺英文 ${m.length} 句`);
  assert.ok(m.length <= D.length * .05, "缺 " + m.length + " 句，例：" + m.slice(0, 5).join(" / "));
});
test("①小帥：改名、棋子字、升降官的句型", () => {
  for (const c of "帥仕相車馬炮兵將士象卒") for (const g of ["", "妹"]) for (const s of SRC.filter(x => x.includes("小帥"))) assert.ok(ok(K.T, s.split("小帥").join("小" + c + g)), s + " → 小" + c + g);
  assert.equal(K.T("我是小兵妹，請多指教！"), "I'm Xiao Bing Girl. Nice to meet you!");
  assert.equal(K.T("嗨！我是小車。長按我，可以問我任何象棋問題！"), "Hi, I'm Xiao Che! Press and hold me to ask me any xiangqi question.");
  assert.equal(K.T("我的身體是一顆相"), "My body is an Elephant piece");
  const c = { window: {} }; vm.createContext(c); vm.runInContext(cut(M("06-cpu.js"), "const RANK_T=", "const RANK_NOTE=") + cut(M("06-cpu.js"), "window.RANKT=", "\n"), c);
  for (const e of ["qin", "han", "tang"]) for (let g = 1; g <= 9; g++) for (const s of [`升官了！我現在是${c.window.RANKT(e, g)}！`, `降成${c.window.RANKT(e, g)}了…再加油！`]) assert.ok(ok(K.T, s), s);
});
test("①小帥：字典格式、載入順序、不同名、最後才查", () => {
  const c = vm.createContext({}); vm.runInContext("const I18N_CACHE=new Map();" + BOT, c); const D = c.I18N_BOT;
  assert.equal((BOT.match(/^  "/gm) || []).length, Object.keys(D).length, "沒有重複的鍵"); for (const k in D) assert.ok(D[k] && !CJK.test(D[k]), k);
  assert.ok(!/\r|[\x00-\x08\x0b-\x1f]/.test(BOT)); assert.ok(rd("xiangqi-db/m.html").includes("//#include m/07rv-review.js\n//#include m/07i18nb-bot.js\n"));
  const all = fs.readdirSync(path.join(ROOT, "xiangqi-db/m")).filter(f => f.endsWith(".js")).map(M).join("\n");
  for (const n of ["I18N_BOT", "I18N_BOT_GM", "I18N_BOT_NM", "I18N_BOT_RK"]) assert.equal(all.split("var " + n + "=").length, 2, n);
  for (const n of ["i18nBotLook", "i18nBotName"]) assert.equal(all.split("function " + n + "(").length, 2, n);
  const k = kit(); k.X({ en: { "下棋囉～": "From the pack" }, pat: [] }); assert.equal(k.T("下棋囉～"), "From the pack", "外掛字典有的照外掛");
  assert.equal(kit(I, "").T("下棋囉～"), null, "沒有小帥字典也不丟錯");
});

/* ② 三處小字 */
const GUESS = cut(M("03-home-quiz.js"), "<p>跟著大師的實戰對局，", "</p>") + "</p>";
const WK = M("04c-weekly.js").match(/📌 怎麼算的：[^\n]*?看了答案的殘局不算「解開」。/)[0], WKP = '<p class="muted">' + WK.replace(/\$\{[^}]*?"(遊玩時間[^"]+)"[^}]*\}/, "$1") + "</p>", WKP2 = '<p class="muted">' + WK.replace(/\$\{[^}]*\}/, "") + "</p>";
const INNSUB = "旅人歇腳、書信往來；要去各朝，從星槎的千秋石枰啟程";
function chkSmall(k) {
  assert.equal(show(GUESS, k), "Follow a master's real game: you play the winning side. Before each move, guess what the master played, then see the real move. The opponent's moves are played automatically from the game.");
  for (const h of [WKP, WKP2]) { assert.ok(!h.includes("${")); const t = show(h, k); assert.ok(!CJK.test(t), t); assert.match(t, /last 7 days that have a date \(endgames/); assert.equal(/Nov 8/.test(t), h === WKP); assert.ok(!/  |\.[A-Z]/.test(t), "不黏字、不重複空格：" + t) }
  assert.ok(M("07m-yizhan.js").includes(INNSUB)); assert.ok(ok(k.T, INNSUB));
}
test("②猜著法、每週回顧、驛站小字整句英文，粗體那段也翻", () => chkSmall(K));
test("②整句翻不出的照舊：粗體短詞不單獨翻", () => assert.equal(show("<p>這裡隨便寫一句<b>紅方</b>查不到的話</p>"), "這裡隨便寫一句紅方查不到的話"));

/* ③ 對比 */
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), lum = c => c.map(x => (x /= 255) <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4).reduce((a, x, i) => a + x * [.2126, .7152, .0722][i], 0);
const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + .05) / (y + .05) }, over = (c, a, b) => c.map((x, i) => x * a + b[i] * (1 - a));
function contrast(src) {
  const card = src.match(/\.acc-card\{([^}]*)\}/)[1], bg = card.match(/background:rgba\((\d+),(\d+),(\d+),([\d.]+)\)/).slice(1).map(Number), T = CSS.match(/#xqTitle\{[^}]*\}/)[0];
  const ink = (card.match(/;color:(#\w{6})/) || T.match(/;color:(#\w{6})/))[1], mu = (src.match(/\.acc-card p\.muted\{color:(#\w{6})\}/) || T.match(/--muted:(#\w{6})/))[1];
  let low = 99; for (const b of ["#F3ECDD", "#FFFFFF", "#000000", "#15110D", "#6E6E6E"]) for (const c of [ink, mu]) low = Math.min(low, ratio(hex(c), over(bg.slice(0, 3), bg[3], hex(b)))); return low;
}
test("③開頭畫面登入卡：淺色、深色、中間色背景上標題和說明都至少 4.5:1", t => { const r = contrast(ACC); t.diagnostic("最低 " + r.toFixed(2)); assert.ok(r >= 4.5, r.toFixed(2)) });

/* ④ 不知道性別的棋友 */
const THEIR = { "他的線上戰績": "Their online record", "他的線上棋譜": "Their online games", "還沒有他的戰績資料": "No record data for them yet", "他上線時會更新": "it updates when they're online", "從大廳讀取他的對局": "Loading their games from the lobby", "棋譜庫裡還沒有他的對局": "No games by this player in the record library yet" };
function chkTheir(k) { assert.equal(k.X({ en: { "甲乙丙丁句": "x" }, pat: [] }), 1, "外掛真的有併進去"); k.X({ en: Object.fromEntries(Object.keys(THEIR).map(z => [z, "His thing"])), pat: [] }); for (const z in THEIR) assert.equal(k.T(z), THEIR[z], z) }
test("④棋友資料寫 their：外掛字典寫 his 也蓋不過內建", () => {
  chkTheir(kit()); const S = M("04-stats.js");
  for (const m of S.matchAll(/>(他還沒[^<]+)</g)) { const t = K.T(m[1].replace("${N}", "3")); assert.ok(t && !CJK.test(t) && !/\b(he|his|him)\b/i.test(t), m[1] + " → " + t) }
});

/* ⑤ 茶杯、驛站：旅人與關卡名從 07-legend.js 取；關卡名的英文在外掛字典（只放 CDN），這裡用代用名 */
const INN = new Function(cut(LEG, "const INN=[", "];") + "];return INN")(), LV = ["JL", "JL2"].flatMap(n => new Function(cut(LEG, "const " + n + "=[", "\n") + ";return " + n)().map(x => x[0]));
const paras = fn => [...cut(LEG, "function " + fn + "(", "\nfunction ").matchAll(/<p[^>]*>([\s\S]*?)<\/p>/g)].map(m => "<p>" + m[1] + "</p>");
function chkDrop(k) {
  k.X({ en: Object.fromEntries(LV.map((n, i) => [n, "Stage No. " + (i + 1)])), pat: [] }); let n = 0;
  for (const w of INN) { assert.ok(ok(k.T, w.name), w.name); assert.ok(ok(k.T, w.say), w.say) }
  for (const fn of ["cupDrop", "innDrop"]) for (const p of paras(fn)) for (const w of fn === "innDrop" ? INN : INN.slice(0, 1)) for (const lv of p.includes("你下一關") || p.includes("同型") ? [LV[0], LV[5], LV[36], LV[71]] : [LV[0]]) {
    const h = p.replace(/\$\{[^}]*\bic\b[^}]*\}/g, w.ic).replace(/\$\{[^}]*(?:lvName|nm)[^}]*\}/g, lv).replace(/\$\{[^}]*name[^}]*\}/g, w.name); if (h.includes("${")) continue;
    const t = show(h, k); assert.ok(!CJK.test(t), h + " → " + t); if (h.includes(lv)) assert.match(t, /Stage No\. \d/); n++; }
  return n;
}
test("⑤茶杯、驛站的預習卷與棋譜視窗整句英文，帶旅人名與關卡名", t => { const n = chkDrop(kit()); t.diagnostic("核對 " + n + " 段"); assert.ok(n >= 20, "核對到 " + n + " 段") });

/* ⑥ 圓棋子 */
const PCS = [..."帥將仕士相象傌馬俥車炮砲包兵卒"];
function chkPc(src) { const k = kit(src); k.X({ en: Object.fromEntries([...PCS, "棋"].map(c => [c, "The " + c.codePointAt(0)])), pat: [] });
  for (const c of PCS) { assert.equal(show(`<button id="mePc"><span class="pc r">${c}</span></button>`, k), c, c + "：棋子字不翻"); assert.notEqual(show(`<span>${c}</span>`, k), c, c + "：別處照翻") }
  assert.notEqual(show('<span class="pc">棋</span>', k), "棋", "不是棋子字照翻"); assert.equal(show('<span class="obk-pc">帥</span>', k), "The " + "帥".codePointAt(0), "只認 .pc") }
test("⑥圓棋子上的 15 種棋子字不翻，其他字、其他地方照翻", () => { assert.equal(PCS.length, 15); assert.ok(/id="mePc"[^\n]*<span class="pc /.test(LEG)); chkPc(I) });

/* ⑦ 我的角色名牌：只在英文、窄螢幕縮字並可折行 */
const chkPlate = src => { const r = src.match(/@media \(max-width:540px\)\{html\[lang=en\] \.me-name b\{([^}]*)\}\}/); assert.ok(r, "名牌樣式"); assert.match(r[1], /white-space:normal/, "名牌要能折行"); assert.match(r[1], /font-size:15px/) };
test("⑦英文名牌在窄螢幕縮字、可折兩行", () => chkPlate(I));

/* ⑧ Apple 登入鈕：深色底換白色款 */
function chkTone(src) {
  const i = src.indexOf("function acctAppleDark("), j = src.indexOf("function acctDeleteGuest("); assert.ok(i > 0 && j > i, "找得到 acctAppleDark");
  const run = chain => { let on = null; const el = chain.reduceRight((p, bg) => ({ bg, parentElement: p }), null), b = { parentElement: el, classList: { toggle: (c, v) => { assert.equal(c, "apw"); on = v } } };
    new Function("document", "getComputedStyle", src.slice(i, j) + ";acctAppleTone()")({ querySelectorAll: () => [b] }, e => ({ backgroundColor: e.bg })); return on };
  const T = "rgba(0, 0, 0, 0)";
  assert.equal(run([T, "rgb(33, 26, 19)", "rgb(255, 255, 255)"]), true, "深色視窗用白色款");
  assert.equal(run([T, "rgb(255, 248, 236)", "rgb(0, 0, 0)"]), false, "淺色視窗維持黑色款");
  assert.equal(run([T, T]), false, "找不到底色維持黑色款");
  assert.match(src, /\.accm-apple\.apw\{background:#fff;color:#000;/); assert.match(src, /\.accm-apple\.apw::before\{filter:invert\(1\)\}/, "標誌也要變黑");
  assert.equal(src.split("setTimeout(acctAppleTone,0)").length - 1, 2, "帳號卡、刪除視窗都要套");
}
test("⑧Apple 登入鈕在深色底換白底黑字，淺色底維持黑色", () => chkTone(ACC));

test("改壞驗證：拿掉任何一項修正都會被抓到", () => {
  assert.throws(() => chkTone(swap(ACC, "c[2]*.114)<110}", "c[2]*.114)<0}")), /深色視窗用白色款/, "⑧不判深色"); assert.throws(() => chkTone(swap(ACC, "(c.length>3&&c[3]<.5)", "false")), "⑧透明也算底色");
  assert.throws(() => chkPlate(swap(I, "letter-spacing:0;white-space:normal;text-align:center}}", "letter-spacing:0;text-align:center}}")), /名牌要能折行/, "⑦");
  assert.ok(miss(kit(I, swap(BOT, '  "下棋囉～":', '  "下棋囉":')).T, SRC).includes("下棋囉～"), "①少一句");
  assert.ok(miss(kit(swap(I, "r=i18nBotLook(s,x=>i18nText(x))", "r=null")).T, SRC).length > 500, "①沒有接上");
  assert.throws(() => chkSmall(kit(swap(I, "return i18nText(og(bl).trim())==null}", "return true}"))), /you play the winning side|strictly equal/, "②不看原文");
  assert.throws(() => chkSmall(kit(swap(I, '"Follow a master\'s real game: ",', '"Follow a master\'s real game:",'))), "②黏字");
  assert.ok(contrast(swap(ACC, "background:rgba(255,248,236,.94);color:#2A1F15;", "background:rgba(0,0,0,.35);")) < 4.5, "③底色"); assert.ok(contrast(swap(ACC, ".acc-card p.muted{color:#5A4632}", ".acc-card p.muted{color:#B0A08C}")) < 4.5, "③說明字色");
  assert.throws(() => chkTheir(kit(swap(I, '  "他的線上戰績":"Their online record",\n', ""))), /他的線上戰績/, "④");
  assert.throws(() => chkDrop(kit(swap(I, "  [/^：古譜裡跟下一關「(.+)」同型的例局。$/", "  [/^：古譜裡「(.+)」$/"))), "⑤");
  assert.throws(() => chkPc(swap(I, 'pe.closest(".pc"))return;', 'pe.closest(".pcx"))return;')), /棋子字不翻/, "⑥"); assert.throws(() => chkPc(swap(I, '"帥將仕士相象傌馬俥車炮砲包兵卒".includes', '"帥".includes')), /棋子字不翻/, "⑥只擋帥");
});
