"use strict";
/* 12/24 W523 資料版：網站 data/ 裡玩家看得到的文字沒有菸、酒、毒品（12/23 web-20261223-2239 已改完）；程式與原生字串由 test-no-alcohol-tobacco.js 查，中英文字表共用 noalc-words.js。
   賽事冠名（酒業杯等）由程式的 adName 在讀出時拿掉（test-no-alcohol-tobacco.js 有驗），這裡先過同一支再查。大棋譜庫（gmgames、tour-*）是真實賽事的紀錄，旅館名、人名帶酒字的很多，不逐字掃；菸酒企業隊名由 adTeam 換成地名，test-team-names-1224.js 有驗。
   12/24 殘留：問小帥的 data/qa/qa.json 原本也跳過，結果「三醉岳陽」等 12 個局名留在裡面沒人抓到 → 不再跳過。
   qa.json 和英文字典 i18n-en.json 只放 CDN、不在倉庫，CI 掃不到檔。qa.json 把「最後掃過的那一份」記在 QA_SCANNED，跟程式載的 ?h= 比對：換檔沒重掃就紅。換 qa.json 的步驟：
     1. XQ_CDN_DATA=<新的 data 資料夾> node source/run-tests.js test-no-alcohol-tobacco-data.js（整個資料夾一起掃，字乾淨才會走到比雜湊那一步，紅字會寫出新雜湊）
     2. 09-askbot.js 的 ?h= 和下面的 QA_SCANNED 在同一支 PR 一起換成新雜湊；線上那份的舊雜湊寫進 QA_PENDING，發布後拿掉 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const { hits } = require("./noalc-words.js");
const DATA = path.join(__dirname, "../site/data"), LOCAL = path.join(__dirname, "../src/local.js"), ASK = path.join(__dirname, "../../xiangqi-db/m/09-askbot.js");
const CDN = process.env.XQ_CDN_DATA || "", QA = "qa/qa.json", DICT = "i18n-en.json", CDN_ONLY = [QA, DICT];
/* 最後掃過、沒有菸酒字的 qa.json：sha1 前 8 碼（跟 ?h= 同一種算法）。2026-12-24 掃 */
const QA_SCANNED = "c1584bba";
/* 換 qa.json 時，線上那份待發布的舊指紋寫在這裡，發布後改回 ""。12/24 web-20261224-0918 已換成 QA_SCANNED，現在沒有待發布的 */
const QA_PENDING = "";
/* 換掉的舊檔（有「三醉岳陽」等 12 個舊局名），只給改壞對照用 */
const QA_OLD = "c8b0d2a4";
const sha8 = b => crypto.createHash("sha1").update(b).digest("hex").slice(0, 8), askH = s => (/fetch\("data\/qa\/qa\.json\?h=([0-9a-f]{8})"\)/.exec(s) || [])[1];
/* [檔, 原文片段, 理由]。命中的字要整個落在片段裡才放行，旁邊的照抓 */
const ALLOW = [
  ["brilliant.json", "泰潤大酒店", "旅館名（賽事名稱）"], ["brilliant.json", "格林國際酒店", "旅館名（賽事名稱）"],
  ["canju.json", "策慈酣鬥", "「酣鬥」是打得正激烈，跟酒無關（引用目錄原文）"],
  ["shiqingyaqu.json", "醞釀時機", "「醞釀」是慢慢準備，跟酒無關"],
  ["eramap/places.json", "張掖、酒泉", "漢代河西四郡的地名"],
  ["canju/battles2.json", "喝醉的右賢王", "正本不動，程式載入後換句（07g8-rear12.js battleLineFix）"],
  ["quiz.json", "酒保安", "棋手本名"],
  ["park-novel.json", "香煙細細的", "一炷線香的煙，不是抽的香煙"],
  ["canju/yunhe-novel.json", "鎖邊有水煙", "水面上的霧氣，不是抽的水煙"],
  ["relics/relics.json", "耳杯", "珍品「漆耳杯」：說明已寫成漢代人盛湯、盛羹、吃飯用的杯子，沒有酒字"], ["fixes.json", "漢代耳杯", "修正紀錄寫場景器物，同上"],
  ["qa/qa.json", "酒保安", "棋手本名"], ["qa/qa.json", "金陵人酒店", "旅館名（隊名）"],
  ["qa/qa.json", "泰潤大酒店", "旅館名（賽事名稱）"], ["qa/qa.json", "泰润大酒店", "旅館名（賽事名稱，簡體）"],
  ["qa/qa.json", "格林國際酒店", "旅館名（賽事名稱）"], ["qa/qa.json", "格林国际酒店", "旅館名（賽事名稱，簡體）"],
];
function files(d, out = []) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== "docs") files(f, out) } else if (/\.(json|txt)$/.test(e.name)) out.push(f) } return out }
function strings(v, out = []) { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") for (const k in v) strings(v[k], out); return out }
function scan(name, list, used) {
  const ad = adOf(name), bad = []; for (const s0 of list) { const s = ad(s0); for (const { i, w } of hits(name, s, ALLOW, used)) bad.push(name + "「" + w + "」" + s.slice(Math.max(0, i - 14), i + w.length + 14).replace(/\n/g, " ")) }
  return bad
}
/* 英文字典：鍵是中文原文（程式和其他 data 的字，那邊已經掃過），這裡掃玩家看到的英文值，含句型的替換字 */
const enValues = d => strings(d.en).concat(d.pat.map(p => p[1]));
/* 一個資料夾掃完，回傳字眼清單；例外要用得到（只有 CDN 有的檔不在這個資料夾就不算；其他例外的檔案不准不見，見 MUST） */
function sweep(dir) {
  const used = new Set(), bad = [], seen = new Set();
  for (const f of files(dir)) {
    const n = path.relative(dir, f).split(path.sep).join("/"); if (/gmgames|^tour-/.test(n)) continue;
    const t = fs.readFileSync(f, "utf8"); seen.add(n);
    bad.push(...scan(n, n === DICT ? enValues(JSON.parse(t)) : /json$/.test(f) ? strings(JSON.parse(t)) : t.split("\n"), used))
  }
  return { bad, seen, idle: ALLOW.filter((a, k) => seen.has(a[0]) && !used.has(k)).map(a => a[0] + " " + a[1]) }
}
const MUST = [...new Set(["canju.json", "quiz.json", "brilliant.json", ...ALLOW.map(a => a[0])])].filter(n => !CDN_ONLY.includes(n));
const src = fs.readFileSync(LOCAL, "utf8"), i = src.indexOf("  const adName="), j = src.indexOf("  const AD_F=", i);
const body = src.slice(i, j), RAW = body.replace("adTeam(s0):s0", "s0:s0"), mk = s => new Function(s + "return adName")(), adQa = mk(body), adRaw = mk(RAW);
assert.notEqual(RAW, body, "local.js 的 adName 改寫過，這裡拿不掉 adTeam 了");
/* 菸酒企業隊名換地名（adTeam）只有真的經過 adName 才顯示得到的檔能套：這個資料夾裡只有問小帥。小說、題庫、台詞是直接顯示的，寫到「杏花村汾酒」玩家就看得到，要抓 */
const adOf = n => n === QA ? adQa : adRaw;
const check = (dir, must) => { const r = sweep(dir); for (const n of must) assert.ok(r.seen.has(n), dir + " 沒掃到 " + n);
  assert.deepEqual(r.bad, [], dir + " " + r.bad.length + " 處：\n" + r.bad.join("\n")); assert.deepEqual(r.idle, [], "用不到的例外") };
test("〔混合〕data/ 裡玩家看得到的文字沒有菸、酒、毒品（中文、英文）", t => {
  check(DATA, MUST);
  if (!CDN) { const w = "注意：" + CDN_ONLY.join("、") + " 沒掃（只放 CDN；要掃請設 XQ_CDN_DATA）。qa.json 最後掃過的是 " + QA_SCANNED; t.diagnostic(w); console.log(w); return }
  check(CDN, [...CDN_ONLY, ...MUST]);
  assert.equal(sha8(fs.readFileSync(path.join(CDN, QA))), QA_SCANNED, "這份 qa.json 字是乾淨的，但不是記錄的那一份：QA_SCANNED 和 09-askbot.js 的 ?h= 要一起換")
});
test("〔混合〕問小帥載的 qa.json（09-askbot.js 的 ?h=）就是最後掃過的那一份；換檔沒重掃要紅", () => {
  const s = fs.readFileSync(ASK, "utf8"), h = askH(s); assert.equal(h, QA_SCANNED, "問小帥載的 qa.json 沒掃過，步驟看檔頭");
  assert.equal((s.match(/fetch\([^)]*qa\.json/g) || []).length, 1, "載 qa.json 的地方不只一處，每一處都要比對");
  assert.notEqual(askH(s.replace("h=" + h, "h=" + QA_OLD)), QA_SCANNED, "改壞對照：換回線上舊檔（有三醉岳陽）")
});
/* preload.json 的指紋是發布時照真的檔算的（sha1 前 8 碼），CI 靠它知道網站上那份 qa.json 有沒有被換過 */
const preH = p => p.items.filter(x => x[0] === "data/" + QA).map(x => x[2]), okH = L => L.length === 1 && [QA_SCANNED, QA_PENDING].filter(Boolean).includes(L[0]);
test("〔混合〕網站 preload.json 記的 qa.json 指紋是掃過的那一份，或註明待發布的舊檔；別的都要紅", () => {
  const p = JSON.parse(fs.readFileSync(path.join(DATA, "preload.json"), "utf8")), L = preH(p); assert.ok(okH(L), "preload.json 的 qa.json 指紋是 " + L + "，沒掃過：步驟看檔頭");
  const bad = { items: p.items.map(x => x[0] === "data/" + QA ? [x[0], x[1], "deadbeef", x[3]] : x) }; assert.deepEqual(preH(bad), ["deadbeef"]); assert.ok(!okH(preH(bad)), "改壞對照：換了檔沒掃"); assert.ok(!okH([QA_OLD]), "改壞對照：退回有舊局名的舊檔"); assert.ok(!okH([]), "清單裡沒有 qa.json 也要紅")
});
/* 12/24 從 qa.json 改掉的 12 個局名：[繁, 簡] */
const OLD = [["竹香齋初集－第67局樽前細雨", "竹香斋初集－第67局樽前细雨"], ["醉按紅牙", "醉按红牙"], ["副三醉", "副三醉"], ["陽關載酒", "阳关载酒"], ["飲中八仙", "饮中八仙"], ["三醉岳陽", "三醉岳阳"], ["二醉岳陽", "二醉岳阳"],
  ["第330局一醉岳陽改圖着法", "第330局一醉岳阳改图着法"], ["第330局一醉岳陽原譜着法", "第330局一醉岳阳原谱着法"], ["蹇驢馱醉", "蹇驴驮醉"], ["連觥勸醉-紅勝", "连觥劝醉-红胜"], ["牲醴三獻-紅勝", "牲醴三献-红胜"]];
test("〔混合〕改壞驗證：12 個舊局名（繁、簡）、英文酒字放回去都要被抓到；字典的英文值也掃", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xq-qa-")), put = rows => fs.writeFileSync(path.join(dir, QA), JSON.stringify(rows));
  const row = n => [["局 " + n, n], [], "《古典殘局譜》" + n, "《古典殘局譜》（淵深海闊）收錄的「" + n + "」，和局。", "g:canju/zx079"], n = x => { put([row("第 79 局"), row(x)]); return sweep(dir).bad.length };
  fs.mkdirSync(path.join(dir, "qa"));
  try {
    for (const ok of ["張掖渡口", "竹香齋初集－第67局", "第 92 局-紅勝", "Game 79", "Winning Line", "Smoke Signal Tower"]) assert.equal(n(ok), 0, "改好的名稱、一般英文要過：" + ok);
    assert.equal(OLD.length, 12); for (const x of OLD.flat()) assert.ok(n(x) >= 4, "沒抓到 " + x);
    for (const x of ["Wine at Yang Pass", "Drunk Three Times at Yueyang", "Eight Drunkards", "Tobacco Ferry", "The Tavern", "🍷 79"]) assert.ok(n(x) >= 4, "沒抓到 " + x);
    put([["隊", "代表 洛陽菸廠"], ["隊", "代表 宝鸡烟厂"]]); assert.equal(sweep(dir).bad.length, 2, "adTeam 對照表以外的菸廠照抓");
    const D = d => { fs.writeFileSync(path.join(dir, DICT), JSON.stringify(d)); put([]); return sweep(dir).bad.length };
    assert.equal(D({ en: { "舊名醉": "Listening to the Sword" }, pat: [["^第(.+)局$", "Game $1", "n"]] }), 0, "鍵是中文原文，不算");
    assert.equal(D({ en: { "甲": "Drunken Sword" }, pat: [["^乙$", "Wine $1", "n"]] }), 2, "英文值、句型替換字都要掃")
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
});
test("〔混合〕改壞驗證：例外只放行片段裡的字，旁邊真的寫到酒要抓到；合併字表沒有比原本兩支鬆", () => {
  const n = (f, x) => scan(f, [x], new Set()).map(b => b.slice(f.length + 1).split("」")[0]);
  for (const [f, ok, bad] of [["relics/relics.json", "漆耳杯是漢代人盛湯的杯子", "漆耳杯是漢代人盛酒的杯子"], ["fixes.json", "漢代耳杯", "漢代耳杯裝酒"], ["quiz.json", "酒保安", "酒保安醉酒"], [QA, "代表 黑龍江哈爾濱市名煙總彙", "代表 黑龍江哈爾濱市名煙總彙醉酒隊"], ["brilliant.json", "泰潤大酒店", "泰潤大酒店酒會"], ["eramap/places.json", "張掖、酒泉", "張掖、酒泉的美酒"]]) {
    assert.deepEqual(n(f, ok), [], "原文要過：" + ok); assert.ok(n(f, bad).length > 0, "沒抓到 " + bad) }
  for (const x of ["抽煙火", "香煙花", "吸煙細", "水煙細", "捲煙", "旱煙", "wineries", "breweries", "vodka", "rum", "champagne", "cocktail", "liqueur", "a cup of sake", "coins for warm sake", "asked for sake", "sake of Kyoto"]) assert.ok(n("x.json", x).length > 0, "沒抓到 " + x)
});
test("〔混合〕改壞驗證：菸酒企業隊名只有問小帥會換成地名，小說、題庫、台詞寫到要抓到", () => {
  const n = (f, x) => scan(f, [x], new Set()).length;
  for (const w of ["杏花村汾酒", "汾酒集團", "杏花酒廠", "如意菸酒", "寶雞菸廠", "黑龍江哈爾濱市名煙總匯", "黑龍江名煙總匯長白山"]) { for (const f of ["park-novel.json", "quiz.json", "canju.json", "npc.json", "x.txt"]) assert.ok(n(f, "一壺" + w) > 0, f + " 沒抓到 " + w); assert.equal(n(QA, "代表 " + w), 0, "問小帥顯示時會換掉：" + w) }
});
test("〔混合〕改壞驗證：珍品改回鼻煙壺、台詞改回烈酒要被抓到", () => {
  for (const s of ["鼻煙壺", "一壺烈酒一盤棋", "鴉片戰爭後的《南京條約》", "竹林醉臥"]) assert.ok(scan("x.json", [s], new Set()).length > 0, s);
  assert.deepEqual(scan("x.json", ["一壺熱湯一盤棋", "烽煙", "內畫琉璃瓶"], new Set()), [])
});
