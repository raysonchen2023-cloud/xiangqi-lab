// W171②（12/05）：《雲河七星》閱讀頁「📜 引經據典」開關。
// 化用古籍的句子（data/canju/yunhe-allusions.json）包成 <span class="al">，點了跳出處卡片；預設關、只標原版正文；
// 資料檔載不到或那一章沒資料時，畫面跟以前一樣（不出按鈕、段落不變）。
// 用 vm 跑 07f-ship.js 真的 yunheKLW／yunheALW／yunheALon；ShipRead 的接線用原始碼檢查。不開瀏覽器、不連網路。
// 用法：node --test xiangqi-lab/tools/test-w171-allusions-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
/* 照 source/run-tests.js 的配置：xiangqi-db 在 tools 往上兩層，倉庫根目錄（data/）在 xiangqi-lab/site */
const DB = path.join(__dirname, "..", "..", "xiangqi-db"), SITE = path.join(__dirname, "..", "site");
const SRC = fs.readFileSync(path.join(DB, "m", "07f-ship.js"), "utf8").replace(/\r\n/g, "\n");
const CSS = fs.readFileSync(path.join(DB, "m.css"), "utf8");
const cut = (a, b) => { const i = SRC.indexOf(a), j = SRC.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "抽不出 " + a); return SRC.slice(i, j) };
const esc = (x) => String(x).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

function load(stored) {
  const ctx = { esc, store: { get: (k, d) => (k in stored ? stored[k] : d) } }; vm.createContext(ctx);
  vm.runInContext(cut("function yunheKLW(", "\n/* W171") + "\n" + cut("const yunheALon=", "\n/* 出處卡片") + "\nthis.KLW=yunheKLW;this.ALW=yunheALW;this.on=yunheALon;", ctx);
  return ctx;
}

test("沒資料（null、空陣列）時 yunheALW 原樣交回 W，段落不變", () => {
  const c = load({});
  assert.equal(c.ALW(esc, null), esc);
  assert.equal(c.ALW(esc, []), esc);
  const W = c.ALW(esc, [{ s: "正文裡找不到的句子", src: "x", note: "y" }]);
  assert.equal(W("江上的風<好大>"), "江上的風&lt;好大&gt;");
});

test("典故句包成 span.al（data-al 是第幾筆），裡外照樣跳脫，跟重點句疊得起來", () => {
  const c = load({});
  const A = [{ s: "千里之行，始於足下", src: "《老子》", note: "n" }, { s: "不存在", src: "z", note: "z" }, { s: "<車>", src: "y", note: "n2" }];
  const W = c.ALW(c.KLW(esc, ["始於足下"]), A);
  const o = W("他說：千里之行，始於足下。又說<車>。");
  assert.equal(o, '他說：<span class="al" data-al="0" role="button">千里之行，<strong class="kl">始於足下</strong></span>。又說<span class="al" data-al="2" role="button">&lt;車&gt;</span>。');
  // 重疊的兩筆只標前面那筆
  const W2 = c.ALW(esc, [{ s: "甲乙丙", src: "a" }, { s: "乙丙丁", src: "b" }]);
  assert.equal(W2("甲乙丙丁"), '<span class="al" data-al="0" role="button">甲乙丙</span>丁');
});

test("開關預設關：沒存過、存成 false 都算關，只有存 true 才開", () => {
  assert.equal(load({}).on(), false);
  assert.equal(load({ yunheAL: false }).on(), false);
  assert.equal(load({ yunheAL: "1" }).on(), false);
  assert.equal(load({ yunheAL: true }).on(), true);
});

test("〔原始碼〕ShipRead 接線：載 yunhe-allusions.json、只標原版、該章有資料才出按鈕、關著加 al-off、點了才跳卡片", () => {
  const R = cut("function ShipRead(", "\n  return{}}");
  assert.match(SRC, /fetch\("data\/canju\/yunhe-allusions\.json"\)\.then\(r=>r\.ok\?r\.json\(\):r\.status===404\?\{\}:null\)/, "404 要記成空資料（不再每章重抓）");
  assert.ok(R.includes("k?yunheAL():null]).then(([N,PV,RA,KL,AL])"), "Promise.all 要多載 yunheAL");
  assert.ok(R.includes("AL&&!V.pov&&AL.main&&Array.isArray(AL.main[c.n])&&AL.main[c.n].length"), "Ac 只在原版、那一章有資料時才有");
  assert.ok(R.includes('${alOn?"":" al-off"}'), "關著時 .shp-rd 要有 al-off");
  assert.ok(R.includes('${Ac?`<div class="shp-klbar shp-albar"><button class="lk shp-klsw shp-alsw" id="rdAl"'), "按鈕只在 Ac 有東西時出現");
  assert.ok(R.includes('yunheALW(yunheKLW(rdMarker(RA,"yh"),Lc),Ac)'), "段落要經過 yunheALW");
  assert.ok(/r\.classList\.contains\("al-off"\)\|\|!e\.target\.closest\|\|e\.target\.closest\("\.rd-w"\)\)return/.test(R), "關著、或點到名詞小辭典的字時不跳典故卡");
  assert.ok(R.includes('store.set("yunheAL",o);r.classList.toggle("al-off",!o)'), "按鈕切換要存起來、換 class");
  assert.ok(!cut("const V=yunheView(N.chapters[i],M)", "rdBind(").includes("V.side.map(p=>`<p>${W(p)}</p>`).join(\"\"))(yunheALW"), "「我在旁邊看見的」不標典故");
});

test("〔原始碼〕樣式：關著不畫底線；出處卡片借用 rd-pop", () => {
  assert.match(CSS, /\.shp-rd \.al\{text-decoration:underline;text-decoration-style:dotted/);
  assert.match(CSS, /\.shp-rd\.al-off \.al\{text-decoration:none;cursor:auto;background:none\}/);
  assert.match(CSS, /html\[data-theme=dark\]:not\(\[data-era\]\) \.shp-rd \.al[^{]*\{text-decoration-color:rgba\(134,214,170/, "深色主題底線要換亮綠");
  assert.ok(cut("function yunheALPop(", "\nfunction ShipRead(").includes('d.id="rdPop";d.className="rd-pop"'));
});

test("資料檔：每一筆的句子都在那一章原版正文裡，出處、白話都有寫", () => {
  const F = path.join(DB, "art", "canju", "yunhe-allusions.json");   /* 正本；發布時照原樣帶進 data/canju（data/ 不進一般 PR） */
  assert.ok(fs.existsSync(F), "缺資料檔正本 source/xiangqi-db/art/canju/yunhe-allusions.json");
  const A = JSON.parse(fs.readFileSync(F, "utf8")), N = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "yunhe-novel.json"), "utf8"));
  assert.equal(typeof A.main, "object");
  let n = 0;
  for (const [ch, L] of Object.entries(A.main)) {
    const c = N.chapters.find((x) => String(x.n) === ch); assert.ok(c, "沒有第 " + ch + " 章");
    for (const a of L) { n++; assert.ok(c.paras.some((p) => p.includes(a.s)), "第 " + ch + " 章找不到：" + a.s); assert.ok(a.src && a.note, "第 " + ch + " 章「" + a.s + "」缺出處或白話") }
  }
  assert.ok(n > 0, "資料檔有了就不能是空的");
});
