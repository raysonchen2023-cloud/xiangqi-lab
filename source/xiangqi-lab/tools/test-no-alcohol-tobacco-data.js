"use strict";
/* 12/24 W523 資料版：網站 data/ 裡玩家看得到的文字沒有菸、酒、毒品（12/23 web-20261223-2239 已改完）；程式與原生字串由 test-no-alcohol-tobacco.js 查。
   賽事冠名（酒業杯等）由程式的 adName 在讀出時拿掉（test-no-alcohol-tobacco.js 有驗），這裡先過同一支再查。大棋譜庫（gmgames、tour-*）只放 CDN，不在這裡 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../site/data"), LOCAL = path.join(__dirname, "../src/local.js");
const ZH = /[酒醉酗醺酣醴釀觴觥菸]|酩酊|宿醉|飲一杯|飲宴|宴飲|痛飲|飲中八仙|壚|(?:抽|吸|戒|香|捲|鼻)煙(?!霧|細)|煙(?:草|斗|管|袋|槍|癮)|雪茄|檳榔|鴉片|大麻|罌粟|嗎啡|毒品|🍶|🍷|🍺|🚬/gu;
/* [檔, 原文片段, 理由] */
const ALLOW = [
  ["brilliant.json", "泰潤大酒店", "旅館名（賽事名稱）"], ["brilliant.json", "格林國際酒店", "旅館名（賽事名稱）"],
  ["canju.json", "策慈酣鬥", "「酣鬥」是打得正激烈，跟酒無關（引用目錄原文）"],
  ["shiqingyaqu.json", "醞釀時機", "「醞釀」是慢慢準備，跟酒無關"],
  ["eramap/places.json", "張掖、酒泉", "漢代河西四郡的地名"],
  ["canju/battles2.json", "喝醉的右賢王", "正本不動，程式載入後換句（07g8-rear12.js battleLineFix）"],
  ["quiz.json", "酒保安", "棋手本名"],
];
function files(d, out = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "docs") files(f, out) } else if (/\.(json|txt)$/.test(e.name)) out.push(f) } return out }
function strings(v, out = []) { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") for (const k in v) strings(v[k], out); return out }
function scan(name, list, ad, used) {
  const bad = [];
  for (const s0 of list) { const s = ad(s0); for (const m of s.matchAll(ZH)) { const near = s.slice(Math.max(0, m.index - 14), m.index + 16), k = ALLOW.findIndex(a => a[0] === name && near.includes(a[1])); if (k >= 0) { used.add(k); continue } bad.push(name + "：" + near.replace(/\n/g, " ")) } }
  return bad
}
const src = fs.readFileSync(LOCAL, "utf8"), i = src.indexOf("  const adName="), j = src.indexOf("  const AD_F=", i);
const ad = new Function(src.slice(i, j) + "return adName")();
test("〔混合〕data/ 裡玩家看得到的文字沒有菸、酒、毒品", () => {
  const used = new Set(), bad = []; for (const f of files(DATA)) { const t = fs.readFileSync(f, "utf8"), n = path.relative(DATA, f).split(path.sep).join("/"); if (n === "i18n-en.json" || /gmgames|^tour-|^qa\/qa\.json/.test(n)) continue; bad.push(...scan(n, /json$/.test(f) ? strings(JSON.parse(t)) : t.split("\n"), ad, used)) }
  assert.deepEqual(bad, [], bad.length + " 處：\n" + bad.join("\n")); ALLOW.forEach((a, k) => assert.ok(used.has(k), "用不到的例外：" + a[1]))
});
test("〔混合〕改壞驗證：珍品改回鼻煙壺、台詞改回烈酒要被抓到", () => {
  for (const s of ["鼻煙壺", "一壺烈酒一盤棋", "鴉片戰爭後的《南京條約》", "竹林醉臥"]) assert.ok(scan("x.json", [s], ad, new Set()).length > 0, s);
  assert.deepEqual(scan("x.json", ["一壺熱湯一盤棋", "香煙細細的", "烽煙", "內畫琉璃瓶"], ad, new Set()), [])
});
