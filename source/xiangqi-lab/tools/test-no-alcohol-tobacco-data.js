"use strict";
/* 12/24 W523 資料版：網站 data/ 裡玩家看得到的文字沒有菸、酒、毒品（12/23 web-20261223-2239 已改完）；程式與原生字串由 test-no-alcohol-tobacco.js 查。
   賽事冠名（酒業杯等）由程式的 adName 在讀出時拿掉（test-no-alcohol-tobacco.js 有驗），這裡先過同一支再查。大棋譜庫（gmgames、tour-*）是真實賽事、隊名、人名的紀錄，另案決定，仍然跳過。
   12/24 殘留：問小帥的 data/qa/qa.json 原本也跳過，結果「三醉岳陽」等 12 個局名留在裡面沒人抓到 → 不再跳過，字表補上簡體寫法（qa.json 有簡體的賽事名、隊名）。
   qa.json 只放 CDN、不在倉庫，CI 掃不到檔：發布前在本機設 XQ_CDN_DATA＝CDN 鏡像的 data 資料夾（或素材資料夾的 data），整個資料夾一起掃 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const DATA = path.join(__dirname, "../site/data"), LOCAL = path.join(__dirname, "../src/local.js");
const CDN = process.env.XQ_CDN_DATA || "";
const ZH = /[酒醉酗醺酣醴釀酿觴觞觥菸]|酩酊|宿醉|飲一杯|飲宴|饮宴|宴飲|宴饮|痛飲|痛饮|飲中八仙|饮中八仙|壚|垆|(?:抽|吸|戒|香|捲|卷|鼻)[煙烟](?!霧|雾|細|细)|名[煙烟]|[煙烟](?:草|斗|管|袋|槍|枪|癮|瘾|廠|厂)|雪茄|檳榔|槟榔|鴉片|鸦片|大麻|罌粟|罂粟|嗎啡|吗啡|毒品|🍶|🍷|🍺|🚬/gu;
/* [檔, 原文片段, 理由] */
const ALLOW = [
  ["brilliant.json", "泰潤大酒店", "旅館名（賽事名稱）"], ["brilliant.json", "格林國際酒店", "旅館名（賽事名稱）"],
  ["canju.json", "策慈酣鬥", "「酣鬥」是打得正激烈，跟酒無關（引用目錄原文）"],
  ["shiqingyaqu.json", "醞釀時機", "「醞釀」是慢慢準備，跟酒無關"],
  ["eramap/places.json", "張掖、酒泉", "漢代河西四郡的地名"],
  ["canju/battles2.json", "喝醉的右賢王", "正本不動，程式載入後換句（07g8-rear12.js battleLineFix）"],
  ["quiz.json", "酒保安", "棋手本名"],
  ["qa/qa.json", "酒保安", "棋手本名"], ["qa/qa.json", "金陵人酒店", "旅館名（隊名）"],
  ["qa/qa.json", "泰潤大酒店", "旅館名（賽事名稱）"], ["qa/qa.json", "泰润大酒店", "旅館名（賽事名稱，簡體）"],
  ["qa/qa.json", "格林國際酒店", "旅館名（賽事名稱）"], ["qa/qa.json", "格林国际酒店", "旅館名（賽事名稱，簡體）"],
  ["qa/qa.json", "黑龍江哈爾濱市名煙總彙", "棋手代表過的真實隊名（只有一筆）；棋譜庫的菸酒隊名怎麼處理另案決定，決定後拿掉這條"],
];
function files(d, out = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "docs") files(f, out) } else if (/\.(json|txt)$/.test(e.name)) out.push(f) } return out }
function strings(v, out = []) { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") for (const k in v) strings(v[k], out); return out }
function scan(name, list, ad, used) {
  const bad = [];
  for (const s0 of list) { const s = ad(s0); for (const m of s.matchAll(ZH)) { const near = s.slice(Math.max(0, m.index - 14), m.index + 16), k = ALLOW.findIndex(a => a[0] === name && near.includes(a[1])); if (k >= 0) { used.add(k); continue } bad.push(name + "：" + near.replace(/\n/g, " ")) } }
  return bad
}
/* 一個資料夾掃完，回傳字眼清單；例外要用得到（檔案不在這個資料夾的不算，qa.json 只有 CDN 有） */
function sweep(dir) {
  const used = new Set(), bad = [], seen = new Set();
  for (const f of files(dir)) {
    const n = path.relative(dir, f).split(path.sep).join("/"); if (n === "i18n-en.json" || /gmgames|^tour-/.test(n)) continue;
    const t = fs.readFileSync(f, "utf8"); seen.add(n); bad.push(...scan(n, /json$/.test(f) ? strings(JSON.parse(t)) : t.split("\n"), ad, used))
  }
  return { bad, seen, idle: ALLOW.filter((a, k) => seen.has(a[0]) && !used.has(k)).map(a => a[0] + " " + a[1]) }
}
const src = fs.readFileSync(LOCAL, "utf8"), i = src.indexOf("  const adName="), j = src.indexOf("  const AD_F=", i);
const ad = new Function(src.slice(i, j) + "return adName")();
test("〔混合〕data/ 裡玩家看得到的文字沒有菸、酒、毒品", () => {
  /* 設了 XQ_CDN_DATA 就連 CDN 的整個 data 一起掃（問小帥 qa.json 只在那裡）；CI 沒有那些檔，只掃倉庫裡的 */
  for (const [dir, must] of [[DATA, ["canju.json", "quiz.json", "brilliant.json"]]].concat(CDN ? [[CDN, ["qa/qa.json", "canju.json"]]] : [])) {
    const r = sweep(dir); for (const n of must) assert.ok(r.seen.has(n), dir + " 沒掃到 " + n);
    assert.deepEqual(r.bad, [], dir + " " + r.bad.length + " 處：\n" + r.bad.join("\n")); assert.deepEqual(r.idle, [], "用不到的例外")
  }
});
test("〔混合〕改壞驗證：問小帥放回三醉岳陽等舊局名（繁體、簡體、問法代號）要被抓到；qa.json 不再整檔跳過", () => {
  const os = require("os"), dir = fs.mkdtempSync(path.join(os.tmpdir(), "xq-qa-")), put = rows => fs.writeFileSync(path.join(dir, "qa/qa.json"), JSON.stringify(rows));
  const row = n => [["局 " + n, n], 1, "《古典殘局譜》" + n, "《古典殘局譜》（淵深海闊）收錄的「" + n + "」，和局。", "g:canju/zx079"];
  fs.mkdirSync(path.join(dir, "qa"));
  try {
    put([row("第 79 局"), row("張掖渡口")]); assert.deepEqual(sweep(dir).bad, [], "改好的名稱要過");
    for (const n of ["三醉岳陽", "三醉岳阳", "連觥勸醉", "陽關載酒", "阳关载酒", "飲中八仙", "饮中八仙"]) { put([row("第 79 局"), row(n)]); assert.ok(sweep(dir).bad.length >= 3, "沒抓到 " + n) }
    put([["隊", "代表 寶雞菸廠"], ["隊", "代表 宝鸡烟厂"]]); assert.equal(sweep(dir).bad.length, 2, "例外只放哈爾濱那一筆，別的菸廠照抓");
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
});
test("〔混合〕改壞驗證：珍品改回鼻煙壺、台詞改回烈酒要被抓到", () => {
  for (const s of ["鼻煙壺", "一壺烈酒一盤棋", "鴉片戰爭後的《南京條約》", "竹林醉臥"]) assert.ok(scan("x.json", [s], ad, new Set()).length > 0, s);
  assert.deepEqual(scan("x.json", ["一壺熱湯一盤棋", "香煙細細的", "烽煙", "內畫琉璃瓶"], ad, new Set()), [])
});
