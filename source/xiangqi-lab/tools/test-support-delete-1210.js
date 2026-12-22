// 12/10（W78 審查 #666 的後續）：App Store 的支援網址就是 support.html。W261 加登入時這頁漏改，還寫「沒有帳號」，也沒寫怎麼刪帳號。
// 檢查：中英文都有刪除帳號步驟，按鈕的字跟 App 程式一樣，不能寫回「沒有帳號」，檢舉編號範例是現行格式。每一項都做改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-support-delete-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8");
const SUP = rd("xiangqi-lab/src/support.html"), ACCT = rd("xiangqi-db/m/07m6-acct.js"), DICT = rd("xiangqi-db/m/07i18n.js"), SAFE = rd("xiangqi-db/m/07x4-lobbysafe.js");

/* 12/22（W514）首頁頂欄改版：帳號鈕收進右上角「選單」（07z6b-hometop.js）。收進 m.html 的那一版，支援頁必須寫新路徑、不能留舊的；還沒收進來的版本照舊必須寫「手機只有圖示」 */
const MENU = /^\/\/#include m\/07z6b-hometop\.js$/m.test(rd("xiangqi-db/m.html"));
const HINT = MENU ? { zh: "按右上角的「選單」（扇子圖示），再按「☁ 帳號」", en: 'tap "Menu" (the fan icon) at the top right, then "☁ Account"' } : { zh: "手機上只顯示 ☁ 圖示", en: "on phones, only the ☁ icon is shown" };
const STALE = MENU ? /手機上只顯示 ☁ 圖示|only the ☁ icon is shown/ : /按右上角的「選單」|tap "Menu"/;
/* 支援頁提到的按鈕：中文要在帳號程式裡，英文要是字典裡那個中文鍵的翻譯 */
const WORDS = [["☁ 帳號・刪除帳號", "☁ Account · Delete account"], ["刪除帳號", "Delete account"], ["繼續", "Continue"], ["帳號已刪除", "Account deleted"]];
const sect = (h, id) => { const i = h.indexOf('<h3 id="' + id + '">'); if (i < 0) return ""; const j = h.indexOf("<h3", i + 4); return h.slice(i, j < 0 ? h.length : j) };
function problems(h) {
  const o = [], zh = sect(h, "zh-delete-account"), en = sect(h, "en-delete-account");
  if (!zh) o.push("沒有中文刪除帳號段"); if (!en) o.push("沒有英文刪除帳號段");
  for (const [z, e] of WORDS) { if (!zh.includes(z)) o.push("中文段少了 " + z); if (!en.includes(e)) o.push("英文段少了 " + e) }
  if (!zh.includes(HINT.zh)) o.push("中文沒說首頁的帳號鈕在哪");
  if (!en.includes(HINT.en)) o.push("英文沒說首頁的帳號鈕在哪");
  if (STALE.test(h)) o.push("寫的是另一版頂欄的位置");
  if (!h.includes("只刪掉 App 不會刪掉雲端帳號")) o.push("中文沒說刪 App 不等於刪帳號");
  if (!h.includes("Deleting the app alone does not delete your cloud account")) o.push("英文沒說刪 App 不等於刪帳號");
  if (/不用註冊帳號，也沒有雲端備份|沒有雲端備份|There is no account|no cloud backup/i.test(h)) o.push("又寫回沒有帳號");
  for (const m of h.match(/R-\d+-[0-9A-Z]{4}/g) || ["沒有範例"]) if (!/^R-20\d{6}-/.test(m)) o.push("檢舉編號範例不是現行格式：" + m);
  return o }

test("支援頁：刪除帳號步驟、手機圖示、刪 App 不等於刪帳號、檢舉編號", () => assert.deepEqual(problems(SUP), []));

test("支援頁的按鈕字跟 App 一樣（中文在帳號程式，英文在字典）", () => {
  for (const [z, e] of WORDS) {
    assert.ok(ACCT.includes(z), "07m6-acct.js 找不到「" + z + "」");
    assert.ok(DICT.includes(JSON.stringify(z) + ":" + JSON.stringify(e)), "07i18n.js 沒有「" + z + "」→ " + e) }
  assert.ok(SAFE.includes("R-20261111-7K3Q"), "檢舉編號格式改了，支援頁的範例也要改") });

test("改壞驗證：每一種改壞都要抓到", () => {
  const B = [["拿掉中文段", 'id="zh-delete-account"', 'id="x"'], ["拿掉英文段", 'id="en-delete-account"', 'id="x"'], ["英文按鈕改字", "☁ Account · Delete account", "Account page"],
    ["完成畫面改字", "帳號已刪除", "完成"], ["中文拿掉位置說明", HINT.zh, ""], ["英文拿掉位置說明", HINT.en, ""],
    ["混進另一版頂欄的位置", '<section id="en" lang="en">', '<section id="en" lang="en"><p>' + (MENU ? "only the ☁ icon is shown" : 'tap "Menu"') + "</p>"],
    ["寫回沒有帳號", '<section id="en" lang="en">', '<section id="en" lang="en"><p>There is no account and no cloud backup.</p>'], ["舊編號", "R-20261111-7K3Q", "R-1111-7K3Q"],
    ["拿掉中文刪 App 說明", "只刪掉 App 不會刪掉雲端帳號", ""], ["拿掉英文刪 App 說明", "Deleting the app alone does not delete your cloud account", ""]];
  for (const [n, a, b] of B) { const bad = SUP.split(a).join(b); assert.notEqual(bad, SUP, n + "：沒有套上"); assert.ok(problems(bad).length > 0, n + "：沒抓到") } });
