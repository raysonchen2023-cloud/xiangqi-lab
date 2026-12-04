// W28（12/2）：原生 App「設定 → 關於」的檢查更新鈕，一畫出來就寫「新版由 App Store／應用程式商店更新」而且不能按；網頁版照舊「檢查更新」
// 用法：node source/run-tests.js test-w28-upd-btn-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = f => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", f), "utf8").replace(/\r\n/g, "\n");
const SET = M("05-settings.js"), PASS = M("07s4-passmap.js"), I18N = M("07i18n.js");
const lineOf = (src, head) => { const l = src.split("\n").find(x => x.startsWith(head)); assert.ok(l, "找不到 " + head); return l };
const UA = { ios: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_0) XQQianqiuApp/1", android: "Mozilla/5.0 (Linux; Android 16; wv) Chrome/140 XQQianqiuApp/1", web: "Mozilla/5.0 (Linux; Android 16) Chrome/140" };
/* 設定頁「版本」那一列的按鈕：把樣板裡 ${OFF?…} 的真運算式拿出來跑 */
const EXPR = (() => { const row = SET.split("\n").find(l => l.includes('${aboutK("版本")}')); assert.ok(row, "找不到版本那一列"); const m = row.match(/<\/b>\$\{(OFF\?.*?)\}<\/span><\/div>/); assert.ok(m, "找不到版本列的按鈕"); return m[1] })();
function draw(ua, opt) {
  opt = opt || {}; const ctx = { window: opt.native ? { XQ_NATIVE: true } : {}, navigator: { userAgent: ua }, OFF: opt.off !== false }; vm.createContext(ctx);
  const fns = (opt.src || [lineOf(SET, "function setNat(){"), lineOf(SET, "function updNatTxt(){"), lineOf(SET, "function updBtnHtml(){")]).join("\n");
  return vm.runInContext(fns + "\n;(" + EXPR + ")", ctx);
}
const IOS = '<button class="pill" id="aUpd" disabled>新版由 App Store 更新</button>', AND = '<button class="pill" id="aUpd" disabled>新版由應用程式商店更新</button>', WEB = '<button class="pill" id="aUpd">檢查更新</button>';

test("〔行為〕iOS 原生：不用按，畫出來就是「新版由 App Store 更新」、不能按（只看 UA 或只有 XQ_NATIVE 都認得）", () => {
  assert.equal(draw(UA.ios), IOS); assert.equal(draw("Mozilla/5.0 (iPhone)", { native: true }), IOS);
  assert.equal(draw("Mozilla/5.0 (Macintosh; Intel Mac OS X) XQQianqiuApp/1"), IOS, "iPad 的桌面版 UA 也是 App Store");
});
test("〔行為〕Android 原生寫「應用程式商店」，不提 App Store；兩邊都不提 Google Play（2.3.10）", () => {
  assert.equal(draw(UA.android), AND); assert.ok(!/Google|Android/.test(draw(UA.ios) + draw(UA.android)));
});
test("〔行為〕網頁版照舊「檢查更新」、可以按；非離線版（OFF 為 false）照舊沒有這顆鈕", () => {
  assert.equal(draw(UA.web), WEB); assert.equal(draw("Mozilla/5.0 (iPhone) Safari"), WEB); assert.equal(draw(UA.ios, { off: false }), "");
});
test("〔行為〕畫好的字跟 iOS 按下去 updCheck 寫的同一句；文牒朱印（07s4）照抄文字與 disabled；英文有翻", () => {
  const i = SET.indexOf("async function updCheck(b){"), ctx = { window: { XQ_NATIVE: true } }; vm.createContext(ctx);
  vm.runInContext(SET.slice(i, SET.indexOf("\n/*", i)), ctx); const b = {}; ctx.b = b; vm.runInContext("updCheck(b)", ctx);
  assert.deepEqual([b.textContent, b.disabled], ["新版由 App Store 更新", true]);
  assert.ok(PASS.includes('class="hq-upd"${u.disabled?" disabled":""}>${esc(u.textContent.trim())}'));
  for (const k of ["新版由 App Store 更新", "新版由應用程式商店更新"]) assert.match(I18N, new RegExp('"' + k + '":"[A-Z][^"\u4e00-\u9fff]+"'), k);
});
test("〔行為〕改壞會被抓到：不看 setNat、不加 disabled、不分 Android，畫出來都不對", () => {
  const s = lineOf(SET, "function setNat(){"), t = lineOf(SET, "function updNatTxt(){"), h = lineOf(SET, "function updBtnHtml(){");
  const t1 = t.replace("!setNat()", "true"), h1 = h.replace(" disabled", ""), t2 = t.replace("/Android/i", "/NoSuch/i");
  assert.ok(t1 !== t && h1 !== h && t2 !== t, "改壞樣本沒套到");
  assert.notEqual(draw(UA.ios, { src: [s, t1, h] }), IOS); assert.notEqual(draw(UA.ios, { src: [s, t, h1] }), IOS); assert.notEqual(draw(UA.android, { src: [s, t2, h] }), AND);
});
