// 12/23 W520 棋社開放前的前端小修：
//   ① App 內英文說明（07gc-native XQDOC_EN）四份補棋社：還沒開放時也成立、數字跟伺服器 xq-account/club.js 一致、寫到的按鈕在棋社程式裡真的有。
//   ② 宋朝的驛站燈籠圖（🏮、🍵）只剩半片屋簷 → icoAt 改用元朝那張；其他朝代照舊用自己的。
//   ③ 視窗標題（.modal h2）放不下一行就縮字，最小 17px；再放不下照原本字級換行、不縮。
// 不開瀏覽器、不連網：真的函式放進 vm 跑，標題寬度用假版面算。每一項先用正本跑要過，再改壞要紅，印出改了什麼。
// 用法：node --test xiangqi-lab/tools/test-club-preopen-1223.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const GC = rd("07gc-native.js"), CLB = rd("07clb-club.js"), SH = rd("02-shell.js"), UT = rd("00-util.js");
const API = fs.readFileSync(path.join(__dirname, "xq-account", "club.js"), "utf8");
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞的地方要剛好一處：" + a); console.log("  改壞：" + a.slice(0, 70) + " → " + b.slice(0, 70)); return s.replace(a, () => b) };

function docs(src) {
  const a = src.indexOf("const XQDOC_EN="), b = src.indexOf("\n", src.indexOf("function xqDocEn(k,t)")), c = vm.createContext({ i18nLang: () => "en" });
  vm.runInContext(src.slice(a, b) + ";this.f=xqDocEn", c); const o = {}; for (const k of ["support", "privacy", "family", "report"]) o[k] = c.f(k, "t@example.com"); return o;
}
function chkDocs(src) {
  const D = docs(src), lim = k => { const m = new RegExp("\\b" + k + ": (\\d+)").exec(API); assert.ok(m, "伺服器找得到 " + k); return m[1] };
  for (const k in D) { assert.match(D[k], /Clubs are switched on by our server; if you don't see them, they aren't open yet\./, k + "：棋社還沒開時也要成立"); assert.ok(!/[㐀-鿿]/.test(D[k]), k + " 不可以夾中文") }
  assert.ok(!/play everything as a guest/.test(D.support), "棋社要登入，不能再寫訪客全部能玩"); assert.match(D.support, /Only Clubs need you to sign in/); assert.match(D.privacy, /only Clubs need it/);
  assert.match(D.support, /If you have used Clubs, your club titles, recommendations and block list are deleted too/); assert.match(D.support, new RegExp("other members have " + lim("orphanDays") + " days to take over"));
  assert.match(D.privacy, /the app asks the account server\. This request carries no account, name or device ID, and is sent automatically at most once each time you open the app/);
  assert.match(D.privacy, new RegExp(`Recommendations and usage counts: ${lim("postDays")} days\\. A shared game: at most ${lim("liveMinutes")} minutes\\. Reports and admin records: ${/REPORT_DAYS = (\d+)/.exec(API)[1]} days`));
  assert.match(D.privacy, new RegExp(`is kept for ${/GONE_DAYS = (\d+)/.exec(API)[1]} days`)); assert.match(D.privacy, /Kids mode closes the online lobby and Clubs/);
  assert.match(D.family, /Kids mode closes Clubs\./); assert.match(D.family, /tap "Unlock \(parent\)" within 10 minutes/); assert.match(API, /FRESH_MS = 10 \* MIN/);
  assert.match(D.report, new RegExp(`up to ${lim("reportsPerDay")} reports a day, and the same report counts once in ${lim("reportAgainDays")} days`)); assert.match(D.report, /Club reports are deleted after 180 days/);
  for (const [k, t] of [["report", "Report this club"], ["report", "Blocked members"], ["family", "Unlock (parent)"], ["family", "Show my club"], ["support", "🏮 Clubs"]]) { assert.ok(D[k].includes(`"${t}"`), k + " 要寫 " + t); assert.ok(CLB.includes(`"${t}"`), "棋社程式裡沒有這顆鈕：" + t) }
}
test("①四份英文說明都補了棋社，沒開放也成立，數字跟伺服器一致", () => chkDocs(GC));
test("①改壞：改回訪客全部能玩、期限寫錯、拿掉開關那句", () => {
  assert.throws(() => chkDocs(swap(GC, "You can play as a guest. Signing in", "You can play everything as a guest. Signing in")), /訪客全部能玩/);
  assert.throws(() => chkDocs(swap(GC, "Reports and admin records: 180 days", "Reports and admin records: 90 days")));
  assert.throws(() => chkDocs(swap(GC, "## Reports in Clubs\\n\\n- Clubs are switched on by our server; if you don't see them, they aren't open yet.", "## Reports in Clubs\\n\\n- Clubs are open.")), /還沒開時也要成立/);
});

function ico(src, era) {
  const L = src.split("\n"), g = h => { const x = L.find(l => l.startsWith(h)); assert.ok(x, h); return x }, c = vm.createContext({ store: { get: (k, d) => k === "era" ? era : d } });
  vm.runInContext([g("const ICO_GAP="), g("function icoAt("), g("const icoSrc=")].join("\n") + ";this.f=icoSrc", c); return c.f;
}
function chkIco(src) {
  assert.equal(ico(src, "song")("inn"), "data/icons/yuan/inn.webp", "宋朝的驛站燈籠圖是壞的，要改用元朝那張");
  for (const e of ["classic", "qin", "han", "sanguo", "weijin", "nanbei", "sui", "tang", "wudai", "yuan", "ming", "qing"]) assert.equal(ico(src, e)("inn"), `data/icons/${e}/inn.webp`, "別朝照舊用自己的");
  assert.equal(ico(src, "song")("home"), "data/icons/song/home.webp", "宋朝別的圖示照舊"); assert.equal(ico(src, "song")("e_cheer"), "data/icons/ming/e_cheer.webp", "沒畫的照舊借");
}
test("②宋朝的燈籠圖示改用完整的那張，其他照舊", () => {
  chkIco(SH); for (const e of ["🏮", "🍵"]) assert.match(SH, new RegExp(`"${e}":"inn"`), e + " 換成同一張圖");
});
test("②改壞：拿掉替換表", () => assert.throws(() => chkIco(swap(SH, '{"song/inn":"yuan"}', "{}")), /宋朝的驛站燈籠圖/));

/* 假版面：一個字寬＝0.5 倍字級，框寬 W；超過就多一行 */
function fit(src, text, W, o = {}) {
  const a = src.indexOf("const MDFIT_MIN="), b = src.indexOf("\n/* 外掛字典、字型比視窗晚到", a); assert.ok(a > 0 && b > a);
  const st = { fontSize: o.own || "" }, h = { style: st, querySelector: q => q === "br" && o.br ? {} : null, text };
  st.removeProperty = k => { if (k === "font-size") st.fontSize = ""; else delete st[k] }; st.setProperty = (k, v) => { st[k] = v };
  const fs2 = () => parseFloat(st.fontSize || "24"), c = vm.createContext({ parseFloat, Math, getComputedStyle: () => ({ fontSize: fs2() + "px" }),
    document: { createRange: () => ({ selectNodeContents() { }, getClientRects: () => Array.from({ length: Math.ceil(h.text.length * fs2() * .5 / W) }, (_, i) => ({ width: 50, top: i * fs2() * 1.5, bottom: (i + 1) * fs2() * 1.5 })) }) } });
  vm.runInContext(src.slice(a, b) + ";this.f=mdFit", c); const m = { querySelector: q => q === ".box>h2" ? h : null }; c.f(m); return { h, st, again: t => { h.text = t; c.f(m) } };
}
function chkFit(src) {
  const T = "Online lobby safety guide", A = fit(src, T, 232); assert.equal(A.st.fontSize, "18px", "放不下就縮到剛好一行"); assert.ok(!A.st["text-wrap"]);
  assert.equal(fit(src, T, 300).st.fontSize, "", "放得下的不動");
  const L = fit(src, "A very long story title that never fits on one line", 232); assert.equal(L.st.fontSize, "", "縮到最小還放不下：照原本字級"); assert.equal(L.st["text-wrap"], "balance");
  assert.equal(fit(src, T, 232, { own: "22px" }).st.fontSize, "22px", "自己寫了字級的不管"); assert.equal(fit(src, T, 232, { br: true }).st.fontSize, "");
  A.again("Lobby"); assert.equal(A.st.fontSize, "", "字變短了要還原");
}
test("③視窗標題放不下一行就縮字，太長的照舊換行", () => {
  chkFit(UT); const i = UT.indexOf("function modal(html"), j = UT.indexOf("try{mdFit(m)}catch", i); assert.ok(j > UT.indexOf("i18nApply(m.querySelector", i) && j < UT.indexOf("mdSay(m)", i), "換成英文以後才量");
  for (const e of ["resize", "xq-i18n-ext", "loadingdone"]) assert.ok(UT.includes(`"${e}",mdFitAll`), e + " 要再量");
});
test("③改壞：不縮、最小字級拿掉、不還原", () => {
  assert.throws(() => chkFit(swap(UT, "if(lines()<2)return;h._mdZ=1;", "return;h._mdZ=1;")), /縮到剛好一行/);
  assert.throws(() => chkFit(swap(UT, "const MDFIT_MIN=17;", "const MDFIT_MIN=5;")), /照原本字級/);
  assert.throws(() => chkFit(swap(UT, 'if(h._mdZ){h._mdZ=0;h.style.removeProperty("font-size");', "if(h._mdZ){")), /還原/);
});
