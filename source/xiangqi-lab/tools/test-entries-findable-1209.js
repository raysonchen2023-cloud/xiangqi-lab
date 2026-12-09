// 12/09 App Store 1.1 第二次 5.1.1(v) 退件後盤查入口（iMac Claude 1）：刪除資料、聯絡與支援、開源授權要一眼找得到。
// 驗：①隱私卡最上面的快捷列：兩顆紅框刪除鈕＋聯絡與支援，排在長說明和開關前面 ②快捷鈕綁到原本那顆（點了就點原本的；原本的不在就藏）
//     ③伺服器刪除鈕改紅框 ④設定房間文牒標題列補「📜 開源授權」，點了開 aboutLicSheet ⑤英文字典 ⑥改壞驗證
// 用法：node source/run-tests.js test-entries-findable-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SET = rd("05-settings.js"), I18N = rd("07i18n.js");
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 從 05-settings.js 抽出 setPvQuickHTML 單獨跑 */
function quick(S) {
  const m = S.match(/function setPvQuickHTML\(\)\{[\s\S]*?<\/div>'\}\n/);
  assert.ok(m, "找不到 setPvQuickHTML");
  const ctx = vm.createContext({}); vm.runInContext(m[0], ctx);
  return vm.runInContext("setPvQuickHTML()", ctx);
}
/* 快捷鈕綁定那一句，用假 DOM 跑 */
function bindLine(S) {
  const m = S.match(/v\.querySelectorAll\("\[data-pvgo\]"\)\.forEach\([\s\S]*?\}\}\);/);
  assert.ok(m, "找不到快捷鈕綁定");
  return m[0];
}
function runBind(S, have) {
  const clicks = [], els = {};
  for (const id of have) els[id] = { disabled: id === "#dis", click() { clicks.push(id) } };
  const qs = [{ dataset: { pvgo: "#srvDelB" } }, { dataset: { pvgo: "#wipeB" } }, { dataset: { pvgo: "#dis" } }];
  const v = { querySelector: s => els[s] || null, querySelectorAll: () => qs };
  vm.runInContext(bindLine(S), vm.createContext({ v }));
  return { qs, clicks };
}

test("①快捷列：兩顆紅框刪除鈕＋聯絡與支援，在隱私卡最前面", () => {
  const h = quick(SET);
  assert.match(h, /role="group" aria-label="資料刪除與聯絡"/);
  assert.match(h, /data-pvgo="#srvDelB"[^>]*color:var\(--red\)[^>]*>🗑 刪除伺服器上的資料</);
  assert.match(h, /data-pvgo="#wipeB"[^>]*color:var\(--red\)[^>]*>🗑 刪除這支手機的資料</);
  assert.match(h, /data-xqdoc="support"[^>]*>📮 聯絡與支援</);
  assert.ok((h.match(/min-height:44px/g) || []).length === 3, "三顆都要至少 44 高");
  const card = SET.indexOf("data-i18n=\"set.section.privacy\""), q = SET.indexOf("setPvQuickHTML()+", card), longTxt = SET.indexOf("App 每 7 天", card);
  assert.ok(card > 0 && q > card && q < longTxt, "快捷列要在隱私卡裡、排在長說明前面");
});

test("②快捷鈕點了就點原本那顆；原本的不在就藏；原本的停用時不點", () => {
  const r = runBind(SET, ["#wipeB", "#dis"]);
  assert.equal(r.qs[0].hidden, true, "網頁版沒有 #srvDelB，快捷鈕要藏");
  r.qs[1].onclick(); assert.deepEqual(r.clicks, ["#wipeB"]);
  r.qs[2].onclick(); assert.deepEqual(r.clicks, ["#wipeB"], "原本那顆停用時不要點");
  assert.ok(SET.indexOf(bindLine(SET)) > SET.indexOf('const wb=v.querySelector("#wipeB")'), "要在原本按鈕綁好之後才綁快捷鈕");
});

test("③伺服器刪除鈕改紅框（跟手機刪除鈕一樣）", () => {
  assert.match(SET, /id="srvDelB" style="[^"]*color:var\(--red\);border-color:var\(--red\)"/);
});

test("④設定房間文牒補「📜 開源授權」，點了開 aboutLicSheet", () => {
  const m = SET.match(/try\{const lt=setInterval\(\(\)=>\{try\{if\(!\/\^#\\\/settings\/[\s\S]*?\},700\);if\(lt&&lt\.unref\)lt\.unref\(\)\}catch\(e\)\{\}/);
  assert.ok(m, "找不到開源授權鈕的 setInterval");
  let tick, lic = 0, added = [];
  const h = { q: {}, querySelector(s) { return this.q[s] || null }, insertBefore(b) { added.push(b) }, append(b) { added.push(b) } };
  const doc = { querySelectorAll: () => [h], createElement: () => ({ style: {}, set textContent(t) { this.t = t }, get textContent() { return this.t } }) };
  const ctx = vm.createContext({ setInterval: f => { tick = f }, location: { hash: "#/settings" }, document: doc, aboutLicSheet: () => lic++, vibrate() {}, i18nLang: () => "zh" });
  vm.runInContext(m[0], ctx); tick();
  assert.equal(added.length, 1); assert.equal(added[0].textContent, "📜 開源授權"); assert.equal(added[0].className, "xq-hq-lic");
  added[0].onclick({ stopPropagation() {} }); assert.equal(lic, 1);
  h.q[".xq-hq-lic"] = added[0]; tick(); assert.equal(added.length, 1, "已經有就不再加");
  ctx.location.hash = "#/"; h.q = {}; tick(); assert.equal(added.length, 1, "不在設定頁不加");
  /* #645 第一次 CI：計時器沒 unref，載入本檔的 Node 測試結束不了、跑滿 1800 秒逾時 */
  let unref = 0; vm.runInContext(m[0], vm.createContext({ setInterval: () => ({ unref() { unref++ } }), location: { hash: "#/" }, document: doc }));
  assert.equal(unref, 1, "計時器要 unref");
});

test("⑤英文字典", () => {
  for (const k of ["🗑 刪除伺服器上的資料", "🗑 刪除這支手機的資料", "資料刪除與聯絡", "📮 聯絡與支援"])
    assert.ok(I18N.includes(JSON.stringify(k) + ":"), "缺英文：" + k);
});

test("⑥改壞驗證：拿掉快捷列、拿掉紅框、綁定不檢查停用、原本的不在卻不藏，都要抓到", () => {
  const card = S => { const c = S.indexOf("data-i18n=\"set.section.privacy\""), q = S.indexOf("setPvQuickHTML()+", c); if (!(c > 0 && q > c && q < S.indexOf("App 每 7 天", c))) throw new Error("快捷列不在說明前面") };
  card(SET);
  assert.throws(() => card(swap(SET, "setPvQuickHTML()+((typeof setNat", "((typeof setNat")), /./, "拿掉快捷列要被抓到");
  const noRed = swap(SET, "+(red?';color:var(--red);border-color:var(--red)':'')", "");
  assert.throws(() => assert.match(quick(noRed), /data-pvgo="#wipeB"[^>]*color:var\(--red\)/), /./, "拿掉紅框要被抓到");
  const noDis = swap(SET, "q.onclick=()=>{if(!t.disabled)t.click()}", "q.onclick=()=>{t.click()}");
  assert.throws(() => { const r = runBind(noDis, ["#dis"]); r.qs[2].onclick(); assert.deepEqual(r.clicks, []) }, /./, "停用時還點要被抓到");
  const noHide = swap(SET, "if(!t){q.hidden=true;return}", "if(!t)return;");
  assert.throws(() => assert.equal(runBind(noHide, []).qs[0].hidden, true), /./, "不藏要被抓到");
  console.log("改壞 4 種都有被抓到（對照組：原檔 ①～④ 通過）");
});
