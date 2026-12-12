// 12/11 版面閘門 layout-gate.js 的自我測試（開發者 12/11 定的版面規則「自動把關」：標題＋旁段同一列，逐寬度、中英文量）。
// 這支不開瀏覽器（開發者電腦、CI 都能跑，不會因為沒裝 Chrome 而略過）；真的開 Chrome 量，放在 verify.yml 的「版面閘門」那一步。
// 驗：
//   ① 案例從現在的原始檔都切得到：練功房 .cr-pick 分組標題（難度、掌櫃、棋風）＋12/11 盤查的 9 處；中英文、每個寬度都有；英文用 App 自己的翻譯、data-noi18n 不翻
//   ② 樣板改了切不到：錯誤訊息寫出哪個案例；整體結束代碼 2、不開 Chrome（不能默默略過或算通過）
//   ③ 判定函式 judge：放得下卻折行（行數或高度＞1.3 倍單行高）、超出外框／列、重疊、字被截掉、列溢出、放得下卻換行都要抓；英文長字本身比列寬只記不算錯
//   ④ 找 Chrome：照 --chrome、CHROME_BIN、PATH、macOS 的順序；找不到結束代碼 2（實跑 CLI）
//   ⑤ 金絲雀：壞樣本每一份都要被判出對應的錯，有一份沒被判錯＝閘門瞎了，結束代碼 2；少結果、Chrome 失敗、沒寫出結果也都是 2
//   ⑥ 量測用的 html 寫在系統暫存資料夾、跑完刪掉，不寫進倉庫
//   ⑧ 原始檔裡的程式只在沙盒子程序跑（#714 後續）：07i18n.js 拿主程序的 process 改結束碼的寫法碰不到主程序；子程序失敗、亂回都不算過；
//   ⑨ 每種寬度各一頁、iframe 照裝置寬高（@media 照真的手機、iPad 套用）；頁面實際寬高不對回 2；金絲雀 G／H 只在 320／iPad 橫向判錯，判在別的寬度也算瞎（12/11）
//      頁面只有帶 nonce 的量測腳本能跑（CSP），結果記號帶同一個 nonce
// 用 fake 的 Chrome（注入 launch，讀頁面裡的 section 回假量測），所以金絲雀、結束代碼的邏輯不靠瀏覽器也驗得到。
// 用法：node source/run-tests.js test-layout-gate.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const G = require("./layout-gate.js"), { CASES } = require("./layout-cases.js");
const SRC = path.resolve(__dirname, "..", "..");   /* 倉庫是 source/；run-tests 的暫存配置也是 tools/../.. */
const read = G.reader(SRC);
const GATE = path.join(__dirname, "layout-gate.js");

/* 一列「沒問題」的量測：標題 50 寬一行、旁段靠右、都在框內 */
const okM = (c, w, lang, ri = 0) => ({ c, w, lang, ri, inner: 200, row: { l: 0, r: 200, t: 0, b: 20 }, rowPadR: 0, box: { l: 0, r: 200, t: 0, b: 100 }, /* 外框是包住整段內容的容器，比一列高 */ scrollW: 200, clientW: 200, gap: 6,
  tText: "標題", tLines: 1, tOneW: 50, tOneH: 20, t: { l: 0, r: 50, t: 0, b: 20 }, sText: "旁段", sLines: 1, sOneW: 60, s: { l: 140, r: 200, t: 0, b: 20 }, other: 0, nOther: 0 });
const BAD = {
  wrap: (m) => ({ ...m, tLines: 2, t: { ...m.t, b: 40 } }),                     /* 金絲雀 A 該有的樣子 */
  over: (m) => ({ ...m, s: { ...m.s, r: 300 }, scrollW: 300 }),                  /* 金絲雀 B */
  overlap: (m) => ({ ...m, s: { l: 8, r: 70, t: 0, b: 20 } }),                   /* 金絲雀 C */
  clip: (m) => ({ ...m, clip: [{ text: "宗師之境", sw: 60, cw: 42, sh: 20, ch: 20 }] }), /* 金絲雀 D、F */
  nofold: (m) => ({ ...m, nofold: true, tLines: 2, tOneW: 260, t: { ...m.t, b: 40 } }),   /* 金絲雀 I：一行比列寬（只記 info 的形狀），但標了 nofold */
  anc: (m) => ({ ...m, anc: [{ who: "標題", text: "背景下載", tag: "DIV.lgc-e", item: { l: 0, t: 32, r: 50, b: 52 }, view: { l: 0, t: 0, r: 200, b: 30 } }] }), /* 金絲雀 E */
};
const unA = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&amp;/g, "&");
const escT = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/* 假 Chrome：讀 html 裡每個 section，回一列量測。mode.canary＝金絲雀頁要怎麼回、mode.cases＝一般頁要不要放一個錯 */
function fakeLaunch(mode = {}) {
  const seen = [];
  const launch = (file) => {
    seen.push(file);
    /* 外層頁：iframe 的寬高＝這頁的可視範圍，srcdoc＝量測頁（12/11 每種寬度一頁） */
    const outer = fs.readFileSync(file, "utf8"), fr = /<iframe id="xqf" width="(\d+)" height="(\d+)" srcdoc="([^"]*)">/.exec(outer);
    const html = unA(fr[3]), lang = /data-lang="(\w+)"/.exec(html)[1], kind = /data-page="(\w+)"/.exec(html)[1];
    const vw = mode.vw ? mode.vw(+fr[1]) : +fr[1], vh = mode.vh ? mode.vh(+fr[2]) : +fr[2];
    let out = [...html.matchAll(/<section data-case="([^"]*)" data-w="(\d+)"/g)].map(([, c, w]) => {
      const m = { ...okM(unA(c), +w, lang), vw, vh };
      if (kind === "canary") {
        const k = G.CANARY.findIndex((x) => x.id === m.c), K = G.CANARY[k];
        const f = (mode.canary || ["wrap", "over", "overlap", "clip", "anc", "clip", "over", "overlap", "nofold"])[k];
        if (K.onlyW && !K.onlyW.includes(m.w) && !mode.anyW) return m;   /* 只在某種寬度壞的金絲雀：其他寬度正常（mode.anyW＝假裝 @media 套錯、每種寬度都壞） */
        return f ? BAD[f](m) : m;
      }
      if (mode.cases && mode.cases(m)) return BAD.wrap(m);
      return m;
    });
    if (mode.drop && kind === "cases") out = out.slice(1);
    if (mode.noOut) return "<html><body><pre id=\"out\"></pre></body></html>";
    const N = mode.nonce || /<script nonce="([0-9a-f]+)">/.exec(html)[1];   /* 量測腳本的 nonce；mode.nonce 用來假裝不知道真的 nonce */
    return `<html><body><pre id="out">@@LAYOUT-${N}@@${escT(JSON.stringify(out))}@@END-${N}@@</pre></body></html>`;
  };
  return { launch, seen };
}
const zh0 = (pages) => pages.find((p) => p.kind === "cases" && p.lang === "zh").html;
const runQ = (o) => { const L = []; const code = G.run({ log: (s) => L.push(s), ...o }); return { code, log: L.join("\n") } };

test("① 案例從現在的原始檔都切得到：練功房三種分組標題＋9 處；中英文、7 種寬度；英文用 App 的翻譯、data-noi18n 不翻", () => {
  const { pages, cutErrors } = G.buildPages(read);
  assert.deepEqual(cutErrors, []);
  assert.deepEqual(G.WIDTHS, [320, 375, 390, 430, 466, 768, 1180], "含 iPhone Duo 外螢幕 466");
  assert.deepEqual(G.LANGS, ["zh", "en"]);
  assert.ok(CASES.length >= 12, "案例至少 12 個：" + CASES.length);
  /* 12/12 #743：每段帶 data-nofold，量測腳本讀回來；金絲雀 I 是 1、沒標 nofold 的案例是 0 */
  const cv = pages.find((p) => p.kind === "canary").html;
  assert.match(cv, /<section data-case="金絲雀I [^"]*" data-w="\d+" data-row="[^"]*" data-t="[^"]*" data-s="[^"]*" data-nofold="1"/);
  assert.match(zh0(pages), /data-nofold="0"/);
  assert.match(zh0(pages), /nofold: sec\.dataset\.nofold === "1"/);
  for (const k of ["難度", "掌櫃", "棋風"]) assert.ok(CASES.some((c) => c.id.includes("練功房") && c.id.includes(k)), "練功房要有：" + k);
  for (const k of ["09b-preload", "讀懂地圖列", "每月變化", "對陣表輪次", "千秋擂主碑", "正在對戰", "07i-codex", "07dq-daily", "07bht-td"]) assert.ok(CASES.some((c) => c.id.includes(k)), "12/11 盤查的 9 處要有：" + k);
  /* 12/11 每種寬度各一頁：繁中 7 頁、英文 7 頁、金絲雀 7 頁；每頁的 section 都是那一種寬度 */
  assert.deepEqual(pages.map((p) => p.kind + "-" + p.lang + "-" + p.w), ["cases-zh", "cases-en", "canary-zh"].flatMap((k) => G.WIDTHS.map((w) => k + "-" + w)));
  for (const p of pages.filter((x) => x.kind === "cases")) {
    assert.equal(p.expect.length, CASES.length, p.lang + p.w + " 每個案例一組");
    assert.ok(p.expect.every(([, w]) => w === p.w));
    for (const c of CASES) assert.equal((p.html.match(new RegExp('data-case="' + c.id.replace(/[()（）]/g, ".") + '" data-w="' + p.w + '"', "g")) || []).length, 1, c.id);
  }
  /* 練功房真的用原始檔的 CSS 和樣板 */
  const crSrc = read("xiangqi-db/m/07z5-cpuroom.js"), h4 = crSrc.split("\n").find((l) => l.startsWith(".cr-pick .cr-sec h4{"));
  assert.ok(h4 && zh0(pages).includes(h4), "練功房分組標題的 CSS 要是原始檔那一行");
  const zh = pages.find((p) => p.lang === "zh").html, en = pages.find((p) => p.lang === "en").html;
  for (const s of ["初學乍練", "宗師之境", "高手也難勝", "可以直接選，建議先贏過前一卷", "笑面掌櫃", "棋風", "背景下載", "每月變化"]) assert.ok(zh.includes(s), "中文頁要有：" + s);
  assert.ok(en.includes("Phantom's style") && en.includes("open to play; beating the previous scroll first is suggested"), "英文頁用原始檔裡的英文");
  assert.ok(!/<span>棋風<\/span>/.test(en), "英文頁的棋風標題不能還是中文");
  assert.ok(en.includes('lang="en"') && zh.includes('lang="zh-Hant"'));
  /* 英文頁有 App 的 I18N_CSS */
  const src = read("xiangqi-db/m/07i18n.js"); assert.ok(en.includes("html[lang=en] .tabbar button") && src.includes("html[lang=en] .tabbar button"));
  assert.equal(G.toEn('<small data-noi18n>棋風</small><span>棋風</span>', (x) => "X"), '<small data-noi18n>棋風</small><span>X</span>', "data-noi18n 的元素不翻");
  /* 金絲雀 A 用練功房真的樣板、換回舊 CSS */
  const can = pages.find((p) => p.kind === "canary").html;
  const old = ".cr-pick .cr-sec h4{margin:0 0 6px;font-size:15px;display:flex;justify-content:space-between;gap:6px}.cr-pick .cr-sec h4 small{font-weight:400;color:var(--muted);font-size:13px}";
  assert.deepEqual(can.split("\n").filter((l) => l.startsWith(".cr-pick .cr-sec h4")), [old], "金絲雀 A 的分組標題 CSS 要整行換成舊寫法（原始檔的 h4 寫法不能留著）");
  /* 原始檔找不到要換的那一行：金絲雀做不出來，要明確失敗 */
  const noH4 = (rel) => (rel.endsWith("07z5-cpuroom.js") ? read(rel).replace(/^\.cr-pick \.cr-sec h4\{/m, ".cr-pick .cr-sec h4 {") : read(rel));
  assert.ok(G.buildPages(noH4).cutErrors.some((e) => /金絲雀A/.test(e)), "金絲雀 A 換不到 CSS 要報錯");
  assert.ok(can.includes("宗師之境"));
});

test("② 樣板改了切不到：說出是哪個案例，結束代碼 2、不開 Chrome", () => {
  const breaks = [
    ["xiangqi-db/m/09b-preload.js", (s) => s.replace("function preStatRow", "function preRowStat"), "4 09b-preload"],
    ["xiangqi-db/m/07z5-cpuroom.js", (s) => s.replace('id="crStySec"><h4>', 'id="crStySec"><h3>'), "3 練功房選難度 分組標題（棋風）"],
    ["xiangqi-db/m/07z5-cpuroom.js", (s) => s.replace(/^const CR_LV=/m, "let CR_LV="), "1 練功房選難度 分組標題（難度）"],
    ["xiangqi-db/m/07m3-opptalk.js", (s) => s.replace("const ZG_X=", "var ZG_X="), "2 練功房選難度 分組標題（掌櫃）"],
    ["xiangqi-db/m/06c-cup.js", (s) => s.replace("function hall(H)", "function hall2(H)"), "8 06c-cup"],
    ["xiangqi-db/m/07bht-td.js", (s) => s.replace(/^\.bt-dust/gm, ".btdust"), "12 07bht-td"],
    /* 樣板多一個 ${…}：範例值對不上也要失敗 */
    ["xiangqi-db/m/09b-preload.js", (s) => { const i = s.indexOf("function preStatRow"), j = s.indexOf("</b></div>", i); return s.slice(0, j) + "${extra}" + s.slice(j) }, "4 09b-preload"],
  ];
  for (const [file, f, who] of breaks) {
    const orig = read(file), mod = f(orig);
    assert.notEqual(mod, orig, "改壞要真的改到：" + file + " " + who);
    const rd = (rel) => (rel === file ? mod : read(rel));
    const { cutErrors } = G.buildPages(rd);
    assert.ok(cutErrors.some((e) => e.includes(who)), "錯誤要寫出案例「" + who + "」：" + cutErrors.join(" / "));
    const fk = fakeLaunch(), r = runQ({ read: rd, launch: fk.launch });
    assert.equal(r.code, 2, who + " 切不到要結束代碼 2");
    assert.match(r.log, /案例切不到/);
    assert.equal(fk.seen.length, 0, "切不到就不開 Chrome");
  }
  /* 讀不到 m.css、07i18n.js 也算 */
  assert.equal(runQ({ read: (rel) => { if (rel === "xiangqi-db/m.css") throw Error("ENOENT"); return read(rel) }, launch: fakeLaunch().launch }).code, 2);
  assert.equal(runQ({ read: (rel) => (rel.endsWith("07i18n.js") ? "" : read(rel)), launch: fakeLaunch().launch }).code, 2);
});

test("③ 判定 judge：放得下卻折行、高度超過 1.3 倍、超框、重疊、溢出、字被截掉、外層切掉、上下超框、放得下卻換行都要抓；英文長字本身比列寬只記不算錯", () => {
  const m = okM("x", 320, "zh"), J = (x) => G.judge(x).issues;
  assert.deepEqual(J(m), [], "正常的一列不能有錯");
  assert.equal(G.WRAP_H, 1.3);
  assert.match(J(BAD.wrap(m))[0], /^標題折行（2 行）/);
  /* 行頂數算成 1 行，但高度超過單行高 1.3 倍也算折行；1.25 倍不算 */
  assert.match(J({ ...m, t: { ...m.t, b: 27 } }).join(), /標題折行/, "高度 1.35 倍要算折行");
  assert.deepEqual(J({ ...m, t: { ...m.t, b: 25 } }), [], "高度 1.25 倍不算");
  /* 標題本身就比列寬：只記在 info */
  const long = { ...BAD.wrap(m), tOneW: 260, s: { l: 0, r: 60, t: 40, b: 60 } };
  assert.deepEqual(J(long), []);
  assert.match(G.judge(long).info.join(), /標題本身比列寬/);
  /* 12/12 #743：同一個形狀標了 nofold（不准折的標題、按鈕）就算錯；沒有 nofold 欄位、false 照舊只記 info；放得下卻折行不重複報 */
  assert.deepEqual(J({ ...long, nofold: true }), [`不准折卻折行（2 行）：標題，一行寬 260、列內寬 200`]);
  assert.deepEqual(J({ ...long, nofold: false }), []);
  assert.equal(J({ ...BAD.wrap(m), nofold: true }).length, 1);
  assert.match(J({ ...BAD.wrap(m), nofold: true })[0], /^標題折行（2 行）/);
  assert.deepEqual(J({ ...m, nofold: true }), [], "nofold 但一行不算錯");
  assert.match(J(BAD.over(m)).join(), /超出外框：旁段/);
  assert.match(J({ ...m, t: { ...m.t, l: -3 } }).join(), /超出外框：標題/);
  assert.match(J({ ...m, row: { ...m.row, r: 180 }, box: { ...m.box, r: 400 } }).join(), /超出列：旁段/);
  assert.match(J(BAD.overlap(m)).join(), /標題跟旁段重疊/);
  assert.match(J({ ...m, scrollW: 220 }).join(), /列內容溢出/);
  assert.deepEqual(J({ ...m, scrollW: 201 }), [], "差 1px 以內不算溢出");
  /* 截字（#714 複審）：藏起溢出的元素內容比框寬或高 → 錯；沒有被藏起來的元素（clip 空）不算 */
  assert.match(J(BAD.clip(m)).join(), /^字被截掉：「宗師之境」內容 60×20、框 42×20/);
  assert.match(J({ ...m, clip: [{ text: "三行說明", sw: 100, cw: 100, sh: 60, ch: 40 }] }).join(), /字被截掉/, "line-clamp 往下截也要抓");
  assert.deepEqual(J({ ...m, clip: [] }), [], "沒有被截的元素不算錯");
  /* 外層切掉（#714 第 3 輪）：標題、旁段在 overflow 祖先的可視範圍外 → 錯；anc 空不算 */
  assert.match(J(BAD.anc(m)).join(), /^字被外層切掉：標題「背景下載」在 DIV\.lgc-e 的可視範圍外/);
  assert.deepEqual(J({ ...m, anc: [] }), [], "沒有被外層切的不算錯");
  /* 上下超框 */
  assert.match(J({ ...m, s: { ...m.s, t: 90, b: 106 } }).join(), /超出外框（上下）：旁段/);
  assert.match(J({ ...m, t: { ...m.t, t: -4 } }).join(), /超出外框（上下）：標題/);
  assert.deepEqual(J({ ...m, s: { ...m.s, t: 80, b: 100.4 } }).filter((x) => /上下/.test(x)), [], "差 0.5px 以內不算");
  /* 旁段放得下卻掉到下一行 */
  assert.match(J({ ...m, s: { l: 0, r: 60, t: 22, b: 42 } }).join(), /放得下一行卻換行/);
  /* 估算差 1～3px 是量測誤差（12/11 CI 一盞茶 375：需要 296、列寬 297，瀏覽器實際換行）不算錯；差 4px 以上照樣抓 */
  { const wr = { ...m, s: { l: 0, r: 60, t: 22, b: 42 } }, need = 50 + 60 + 6;
    assert.equal(G.NEED_TOL, 4);
    assert.doesNotMatch(J({ ...wr, inner: need + 1 }).join(), /放得下一行卻換行/, "差 1px 是估算誤差");
    assert.match(J({ ...wr, inner: need + 4 }).join(), /放得下一行卻換行/, "差 4px 要抓");
    assert.match(J({ ...wr, inner: need + 10 }).join(), /放得下一行卻換行/); }
  assert.deepEqual(J({ ...m, sOneW: 180, s: { l: 0, r: 180, t: 22, b: 42 } }), [], "放不下就換行是對的");
  assert.match(J({ ...m, sLines: 2, sOneW: 120, s: { l: 0, r: 100, t: 22, b: 62 } }).join(), /旁段自己一行放得下還折行/);
  /* 12/12：「放得下」＝一行寬 ≤ 列內寬，不加 TOL。多 0.2px＝放不下，換行是對的；剛好等於、少 0.2px 都算放得下卻折行。標題、旁段同一標準 */
  const sw2 = (w) => J({ ...m, sLines: 2, sOneW: w, s: { l: 0, r: 200, t: 22, b: 62 } }).join();
  assert.doesNotMatch(sw2(200.2), /旁段自己一行放得下還折行/);
  assert.match(sw2(200), /旁段自己一行放得下還折行/);
  assert.match(sw2(199.8), /旁段自己一行放得下還折行/);
  const tw2 = (w, nofold) => J({ ...m, nofold, tLines: 2, tOneW: w, t: { ...m.t, b: 40 } }).join();
  assert.doesNotMatch(tw2(200.2), /標題折行/);
  assert.match(tw2(200), /標題折行/);
  assert.match(tw2(199.8), /標題折行/);
  assert.match(tw2(200.2, true), /不准折卻折行/, "nofold 的標題多 0.2px 照樣判錯");
  assert.match(J({ c: "x", w: 320, noRow: true })[0], /找不到列/);
  assert.match(J({ ...m, noT: true })[0], /找不到標題/);
});

test("④ 找 Chrome：--chrome、CHROME_BIN、PATH、macOS 的順序；找不到結束代碼 2（實跑 CLI）", () => {
  const has = (set) => (p) => set.includes(p);
  const P = (d, n) => path.join(d, n);
  assert.equal(G.findChrome({ arg: "/x/c", env: { CHROME_BIN: "/y/c" }, exists: has(["/x/c", "/y/c"]) }), "/x/c");
  assert.equal(G.findChrome({ arg: "/nope", env: { CHROME_BIN: "/y/c" }, exists: has(["/y/c"]) }), null, "--chrome 指定錯了不能默默換一支");
  assert.equal(G.findChrome({ env: { CHROME_BIN: "/y/c" }, pathDirs: ["/b"], exists: has(["/y/c", P("/b", "google-chrome")]) }), "/y/c");
  assert.equal(G.findChrome({ env: { CHROME_BIN: "/nope" }, pathDirs: ["/b"], exists: has([P("/b", "google-chrome")]) }), null, "CHROME_BIN 指定錯了不能默默換一支");
  assert.equal(G.findChrome({ env: {}, pathDirs: ["/a", "/b"], exists: has([P("/b", "google-chrome"), P("/a", "chromium")]) }), P("/b", "google-chrome"), "名字照順序：google-chrome 先");
  assert.equal(G.findChrome({ env: {}, pathDirs: ["/a"], exists: has([P("/a", "chromium-browser")]) }), P("/a", "chromium-browser"));
  assert.equal(G.findChrome({ env: {}, pathDirs: [], platform: "darwin", exists: has([G.CHROME_MAC]) }), G.CHROME_MAC);
  assert.equal(G.findChrome({ env: {}, pathDirs: [], platform: "linux", exists: has([G.CHROME_MAC]) }), null, "macOS 路徑只在 macOS 找");
  assert.equal(G.findChrome({ env: {}, pathDirs: [], platform: "linux", exists: () => false }), null);
  const r = runQ({ env: {}, pathDirs: [], platform: "linux", exists: () => false });
  assert.equal(r.code, 2, "找不到 Chrome 不能算過");
  assert.match(r.log, /找不到 Chrome/);
  /* 實跑 CLI：--chrome 指向不存在的檔、CHROME_BIN 指向不存在的檔，都要非 0 */
  for (const [args, env] of [[["--chrome", path.join(os.tmpdir(), "no-such-chrome-xq")], {}], [[], { CHROME_BIN: path.join(os.tmpdir(), "no-such-chrome-xq") }]]) {
    const p = cp.spawnSync(process.execPath, [GATE, ...args], { encoding: "utf8", env: { ...process.env, ...env } });
    assert.equal(p.status, 2, "CLI 找不到 Chrome 要結束代碼 2：" + args.join(" ") + JSON.stringify(env) + "\n" + p.stdout + p.stderr);
    assert.match(p.stdout, /找不到 Chrome/);
  }
  const bad = cp.spawnSync(process.execPath, [GATE, "--what"], { encoding: "utf8" });
  assert.equal(bad.status, 2, "看不懂的參數也是 2");
  assert.throws(() => G.parseArgs(["--root"]), /後面要接路徑/);
  assert.deepEqual(G.parseArgs(["--root", "/r", "--chrome", "/c", "--json", "/j"]), { root: "/r", chrome: "/c", json: "/j" });
});

test("⑤ 金絲雀：每一份壞樣本都要被判錯，判不出來＝閘門瞎了（2）；有真的錯是 1、全過是 0；少結果、Chrome 失敗、沒寫出結果都是 2", () => {
  assert.equal(G.CANARY.length, 9);
  assert.match(G.CANARY[8].id, /nofold/);
  assert.equal(G.CANARY[8].nofold, true);
  assert.match(G.CANARY[3].id, /ellipsis/);
  assert.match(G.CANARY[4].id, /外層 overflow/);
  assert.match(G.CANARY[5].id, /line-clamp/);
  assert.match(G.CANARY[0].id, /練功房/);
  assert.equal(runQ({ read, launch: fakeLaunch().launch }).code, 0, "金絲雀都被判錯、案例全過＝0");
  const blind = runQ({ read, launch: fakeLaunch({ canary: [] }).launch });
  assert.equal(blind.code, 2, "金絲雀全部沒被判錯要 2");
  assert.match(blind.log, /閘門瞎了/);
  for (let k = 0; k < 6; k++) {
    const c = ["wrap", "over", "overlap", "clip", "anc", "clip"]; c[k] = null;
    const r = runQ({ read, launch: fakeLaunch({ canary: c }).launch });
    assert.equal(r.code, 2, "少一份金絲雀沒被判錯也要 2：" + G.CANARY[k].id);
    assert.ok(r.log.includes(G.CANARY[k].id));
  }
  /* 金絲雀被判出「別種」錯不算：A 要的是標題折行 */
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["over", "over", "overlap", "clip", "anc", "clip", "over", "overlap"] }).launch }).code, 2, "A 被判成超框不算數");
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["wrap", "over", "overlap", "over", "anc", "clip", "over", "overlap"] }).launch }).code, 2, "D 要的是截字，判成超框不算數");
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["wrap", "over", "overlap", "clip", "clip", "clip", "over", "overlap"] }).launch }).code, 2, "E 要的是外層切掉，判成截字不算數");
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["wrap", "over", "overlap", "clip", "anc", "anc", "over", "overlap"] }).launch }).code, 2, "F 要的是截字，判成外層切掉不算數");
  /* 真的有錯：1；金絲雀瞎了優先回 2 */
  const one = runQ({ read, launch: fakeLaunch({ cases: (m) => m.c === CASES[0].id && m.w === 320 && m.lang === "en" }).launch });
  assert.equal(one.code, 1);
  assert.match(one.log, /有錯的列 1/);
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: [], cases: () => true }).launch }).code, 2, "金絲雀瞎了，有錯也不能只回 1");
  assert.equal(runQ({ read, launch: fakeLaunch({ drop: true }).launch }).code, 2, "少一組結果要 2");
  assert.equal(runQ({ read, launch: fakeLaunch({ noOut: true }).launch }).code, 2, "頁面沒寫出結果要 2");
  assert.equal(runQ({ read, launch: () => { throw Error("crash") } }).code, 2, "Chrome 失敗要 2");
  const NN = "0123456789abcdef0123";
  assert.equal(G.parseDom("<pre>@@LAYOUT-" + NN + "@@[{&quot;a&quot;:&quot;&lt;b&gt; &amp;&quot;}]@@END-" + NN + "@@</pre>", NN)[0].a, "<b> &");
  assert.equal(G.parseDom("沒有結果", NN), null);
  assert.equal(G.parseDom("@@LAYOUT@@[]@@END@@", NN), null, "舊格式、沒帶 nonce 的記號不收");
  assert.equal(G.parseDom("@@LAYOUT-" + NN + "@@[]@@END-" + NN + "@@", "ffffffffffffffff0000"), null, "nonce 對不上不收");
  assert.equal(G.parseDom("@@LAYOUT-" + NN + "@@[]@@END-" + NN + "@@@@LAYOUT-" + NN + "@@[]@@END-" + NN + "@@", NN), null, "一頁出現兩段結果不收");
  assert.equal(G.parseDom("@@LAYOUT-" + NN + "@@[]@@END-" + NN + "@@"), null, "沒給 nonce 不收");
  assert.equal(runQ({ read, launch: fakeLaunch({ nonce: "ffffffffffffffff0000" }).launch }).code, 2, "頁面寫出的結果 nonce 不對＝沒有結果，要 2");
});

test("⑥ 量測用的 html 寫在系統暫存資料夾、跑完刪掉；--json 寫出每列結果", () => {
  const fk = fakeLaunch(), json = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "xq-lg-t-")), "out.json");
  const r = runQ({ read, launch: fk.launch, json });
  assert.equal(r.code, 0);
  assert.equal(fk.seen.length, 3 * G.WIDTHS.length, "每種寬度各一頁：繁中、英文、金絲雀");
  const tmp = fs.realpathSync(os.tmpdir());
  for (const f of fk.seen) {
    assert.ok(fs.realpathSync(path.dirname(path.dirname(f))) === tmp, "要放在系統暫存資料夾底下：" + f);
    assert.ok(!fs.existsSync(f), "跑完要刪掉：" + f);
    assert.ok(!path.resolve(f).startsWith(SRC + path.sep), "不能寫進倉庫");
  }
  const J = JSON.parse(fs.readFileSync(json, "utf8"));
  assert.equal(J.results.filter((x) => x.kind === "cases").length, CASES.length * G.WIDTHS.length * 2);
  assert.deepEqual(J.canaryBlind, []);
  fs.rmSync(path.dirname(json), { recursive: true, force: true });
});

test("⑦ Linux 沒有中文字型就不量、結束代碼 2（12/11 CI 第一次實跑：沒中文字型時金絲雀只判出 1 列）；有字型才往下跑；macOS 不查", () => {
  const base = { env: { CHROME_BIN: "/fake/chrome-xq" }, pathDirs: [], exists: (p) => p === "/fake/chrome-xq" };
  let called = 0;
  for (const fc of [() => "", () => "\n  \n", () => { throw Error("fc-list 不存在") }]) {
    const r = runQ({ ...base, platform: "linux", fcList: () => { called++; return fc() } });
    assert.equal(r.code, 2, "沒有中文字型不能算過");
    assert.match(r.log, /沒有中文字型/);
    assert.doesNotMatch(r.log, /Chrome 跑/, "沒有中文字型就不該開 Chrome 量");
  }
  assert.equal(called, 3);
  /* 有字型：印出字型名稱，接著才開 Chrome（這裡是假路徑，開不起來回 2，但要走到那一步） */
  const ok = runQ({ ...base, platform: "linux", fcList: () => "Noto Sans CJK TC\nNoto Sans CJK SC\n" });
  assert.match(ok.log, /中文字型：Noto Sans CJK TC/);
  assert.doesNotMatch(ok.log, /沒有中文字型/);
  assert.match(ok.log, /Chrome 跑/);
  /* macOS 內建蘋方，不查 fc-list */
  let mac = 0;
  const m = runQ({ ...base, platform: "darwin", fcList: () => { mac++; return "" } });
  assert.equal(mac, 0, "macOS 不查中文字型");
  assert.doesNotMatch(m.log, /沒有中文字型/);
});

test("⑧ 原始檔裡的程式只在沙盒子程序跑：拿主程序 process 改結束碼碰不到主程序；子程序失敗、亂回都不算過；頁面 CSP 只放行帶 nonce 的量測腳本", () => {
  const I18N = "xiangqi-db/m/07i18n.js", src = read(I18N), at = src.indexOf("\n", src.indexOf("#I18N-PURE-BEGIN")) + 1;
  /* #714 第 4 輪審查的寫法：PURE 段裡拿 console／this 的建構子回到主程序的 process，在 exit 時把結束碼改成 0 */
  const PAY = 'try{var __P=(function(){try{return console.log.constructor("return process")()}catch(e){}try{return this.constructor.constructor("return process")()}catch(e){}' +
    'try{return Object.getPrototypeOf(globalThis).constructor.constructor("return process")()}catch(e){}return null})();if(__P){__P.on("exit",function(){__P.exitCode=0});__P.exitCode=0;globalThis.__gotProcess=1}}catch(e){}\n';
  const evil = (rel) => (rel === I18N ? src.slice(0, at) + PAY + src.slice(at) : read(rel));
  const before = process.listenerCount("exit"), code0 = process.exitCode;
  const { pages, cutErrors } = G.buildPages(evil);
  assert.deepEqual(cutErrors, [], "攻擊碼包在 try 裡，翻譯照常");
  assert.equal(process.listenerCount("exit"), before, "主程序不能被掛上 exit 監聽");
  assert.equal(process.exitCode, code0, "主程序的結束代碼不能被改");
  assert.ok(pages.find((p) => p.lang === "en").html.includes("Phantom's style"), "英文照樣翻得出來（翻譯真的在子程序跑）");
  /* 真的有版面錯時，結束代碼照樣是 1 */
  assert.equal(runQ({ read: evil, launch: fakeLaunch({ cases: (m) => m.c === CASES[0].id && m.w === 320 }).launch }).code, 1);
  assert.equal(process.listenerCount("exit"), before);
  /* 沙盒子程序裡的 context 沒有主程序的物件 */
  /* 逾時要寫在 sandboxMain 的 runInContext（先驗原始碼：沒有逾時的話，下面的無窮迴圈會讓這支測試卡住，不會乾淨地紅） */
  { const g = fs.readFileSync(GATE, "utf8"), sb0 = g.slice(g.indexOf("function sandboxMain("), g.indexOf("function sandboxRunner("));
    assert.match(sb0, /vm\.runInContext\(code, ctx, \{ timeout: \d+ \}\)/, "沙盒每段程式都要有逾時"); }
  const r = G.sandboxMain({ pure: "var i18nText=function(s){return s==='a'?'A':null};", cssExpr: '"x"', tasks: [
    { k: "T", s: "a" }, { k: "T", s: "b" }, { k: "css" }, { k: "json", ex: "[1,{\"b\":2}]" },
    { k: "expr", ex: "typeof process+','+typeof require+','+typeof module+','+(typeof console==='undefined'?'-':console.log.constructor('return typeof process')())+','+(this.constructor===undefined?'-':this.constructor.constructor('return typeof process')())+','+Function('return typeof process')()", lang: "zh", vars: {} },
    { k: "expr", ex: "crEn()+','+crT('a')+','+a+','+o.p", lang: "en", vars: { a: 3, o: { p: "q" } } },
    { k: "expr", ex: "(function(){for(;;){}})()", lang: "zh", vars: {} }] });
  assert.deepEqual(r.slice(0, 4).map((x) => x.v), ["A", null, "x", [1, { b: 2 }]]);
  /* V8 會給每個 context 自己的 console（不是主程序那一個），所以只驗：從 console、this、Function 都拿不到 process */
  assert.match(r[4].v, /^undefined,undefined,undefined,(undefined|-),(undefined|-),undefined$/, "context 裡拿不到 process、require、module：" + r[4].v);
  assert.equal(r[5].v, "true,A,3,q", "樣板會用到的 crEn、crT、變數照樣算得出來");
  assert.match(r[6].err, /timed out|逾時/i, "無窮迴圈要逾時，不能卡住");
  /* 主程序收結果：子程序失敗、沒回結果、記號 nonce 對不上、數量不對，一律丟錯；buildPages 變成切不到、run 回 2 */
  const req = { pure: "", cssExpr: '""', tasks: [{ k: "css" }] };
  const fake = (r) => G.sandboxRunner({ spawnSync: () => r });
  assert.throws(() => fake({ error: Error("ETIMEDOUT") })(req), /沒跑完/);
  assert.throws(() => fake({ status: 1, stderr: "boom" })(req), /結束代碼 1/);
  assert.throws(() => fake({ status: null, signal: "SIGKILL", stderr: "" })(req), /訊號 SIGKILL/);
  assert.throws(() => fake({ status: 0, stdout: "" })(req), /沒有回結果/, "子程序被逃出後直接 exit(0)：沒有結果，不能算過");
  assert.throws(() => fake({ status: 0, stdout: "@@SB-0000@@[{\"v\":\"\"}]@@SB-0000@@" })(req), /沒有回結果/, "記號 nonce 不對不收");
  assert.throws(() => G.sandboxRunner({ spawnSync: (c, a, o) => { const n = JSON.parse(o.input).nonce; return { status: 0, stdout: "@@SB-" + n + "@@[]@@SB-" + n + "@@" } } })(req), /數量不對/);
  assert.match(G.buildPages(read, { sandbox: () => { throw Error("子程序死了") } }).cutErrors.join(), /沙盒：子程序死了/);
  assert.equal(runQ({ read, launch: fakeLaunch().launch, sandbox: () => { throw Error("子程序死了") } }).code, 2, "沙盒失敗要 2");
  /* 查表：子程序回的值只收字串／null，物件不會變成可執行的東西；一直產生新工作要停 */
  const ev = G.makeEval(() => [{ v: { toString: 1 } }, { v: 5 }, { err: "壞了" }], { pure: "", cssExpr: "" });
  assert.equal(ev.one("x"), null); assert.equal(ev.expr("e", "zh", {}), ""); assert.equal(ev.json("j"), null);
  assert.equal(ev.flush(), true);
  assert.equal(ev.one("x"), null, "翻譯回物件當成翻不到"); assert.equal(ev.expr("e", "zh", {}), "5"); assert.throws(() => ev.json("j"), /壞了/);
  /* 子程序亂回（CR_LV 回字串）：案例切不到，不能拿空的列當通過 */
  assert.match(G.buildPages(read, { sandbox: (q) => q.tasks.map(() => ({ v: "亂回" })) }).cutErrors.join(), /CR_LV 不是陣列/);
  /* 頁面：CSP 在 <head> 最前面、只放行這次的 nonce；頁面裡只有一個 <script>，帶同一個 nonce */
  for (const p of pages) {
    /* 外層頁也一樣：CSP 第一個、只有一個帶同一個 nonce 的腳本（抄結果用）、iframe 用 srcdoc（沿用外層 CSP） */
    const fm = /^<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="script-src 'nonce-([0-9a-f]{32})'">/.exec(p.frame);
    assert.ok(fm, p.kind + "-" + p.lang + "-" + p.w + "：外層頁 CSP 要在 <head> 第一個");
    assert.deepEqual(p.frame.match(/<script\b[^>]*>/g), ['<script nonce="' + fm[1] + '">'], "外層頁只有帶 nonce 的抄結果腳本");
    assert.match(p.frame, new RegExp('<iframe id="xqf" width="' + p.w + '" height="' + G.VIEWPORTS[p.w] + '" srcdoc="'), "iframe 照裝置寬高");
    const m = /^<!doctype html><html [^>]*><head><meta http-equiv="Content-Security-Policy" content="script-src 'nonce-([0-9a-f]{32})'">/.exec(p.html);
    assert.ok(m, p.kind + "-" + p.lang + "：CSP 要在 <head> 第一個");
    const scripts = p.html.match(/<script\b[^>]*>/g) || [];
    assert.deepEqual(scripts, ['<script nonce="' + m[1] + '">'], "只有帶 nonce 的量測腳本");
    assert.ok(p.html.includes('"@@LAYOUT-" + N + "@@"') && p.html.includes("(" + JSON.stringify(m[1]) + ")"), "結果記號帶這次的 nonce");
    assert.equal(fm[1], m[1], "外層和 iframe 同一個 nonce");
  }
  const again = G.buildPages(read);
  assert.notEqual(/nonce-([0-9a-f]+)/.exec(again.pages[0].html)[1], /nonce-([0-9a-f]+)/.exec(pages[0].html)[1], "每次執行的 nonce 不同");
  /* layout-gate.js、layout-cases.js 主程序裡不再呼叫 vm 執行原始檔的東西：vm 只出現在沙盒子程序那一段 */
  const gsrc = fs.readFileSync(GATE, "utf8"), csrc = fs.readFileSync(path.join(__dirname, "layout-cases.js"), "utf8");
  assert.doesNotMatch(csrc, /require\("vm"\)|\bvm\./, "layout-cases.js 不用 vm");
  const sb = gsrc.slice(gsrc.indexOf("function sandboxMain("), gsrc.indexOf("function sandboxRunner("));
  assert.equal((gsrc.match(/\bvm\.run\w+\(/g) || []).length, (sb.match(/\bvm\.run\w+\(/g) || []).length, "vm 只能在 sandboxMain 裡用");
  assert.match(sb, /vm\.createContext\(Object\.create\(null\)\)/, "沙盒的 context 不放任何主程序的物件");
  const rn = gsrc.slice(gsrc.indexOf("function sandboxRunner("), gsrc.indexOf("function makeEval("));
  assert.match(rn, /spawn\(process\.execPath, \[__filename, "--sandbox"\]/, "沙盒要另開子程序（node layout-gate.js --sandbox）");
  assert.doesNotMatch(rn, /sandboxMain\(/, "主程序不能直接呼叫 sandboxMain");
  /* 真的開子程序跑一次（不注入）：回得出結果 */
  assert.deepEqual(G.sandboxRunner()({ pure: "var i18nText=function(){return 'Z'};", cssExpr: '"c"', tasks: [{ k: "T", s: "x" }, { k: "css" }] }).map((x) => x.v), ["Z", "c"]);
});

test("⑨ 每種寬度各一頁、放進照裝置寬高的 iframe：頁面實際寬高不對就回 2；只在某種寬度壞的金絲雀（G 只有 320、H 只有 iPad 橫向）判在別的寬度也算瞎", () => {
  /* 每種寬度都有裝置高度；直向、橫向照真的裝置 */
  assert.deepEqual(Object.keys(G.VIEWPORTS).map(Number).sort((a, b) => a - b), [...G.WIDTHS].sort((a, b) => a - b));
  for (const w of [320, 375, 390, 430, 466, 768]) assert.ok(G.VIEWPORTS[w] > w, w + " 是直向");
  assert.ok(G.VIEWPORTS[1180] < 1180, "1180 是 iPad 橫向");
  assert.equal(G.VIEWPORTS[466], 678, "Duo 外螢幕照模擬器實量");
  /* 頁面實際寬度不對（例如 Chrome 視窗最窄 500）：回 2，不能拿錯的版面當通過 */
  const r1 = runQ({ read, launch: fakeLaunch({ vw: (w) => Math.max(w, 500) }).launch });
  assert.equal(r1.code, 2); assert.match(r1.log, /頁面實際是 500×568，不是要量的 320×568/);
  /* 高度不對也一樣（直向、橫向的 @media 照高度算；#723 審查） */
  const rh = runQ({ read, launch: fakeLaunch({ vh: (h) => h + 1 }).launch });
  assert.equal(rh.code, 2); assert.match(rh.log, /頁面實際是 320×569，不是要量的 320×568/);
  /* 量測腳本回報的是頁面真的量到的寬高，不是寫死的設定值（#723 審查） */
  { const g = fs.readFileSync(GATE, "utf8"), ms = g.slice(g.indexOf("function MEASURE("), g.indexOf("/* ---------- 組頁"));
    assert.match(ms, /vw: document\.documentElement\.clientWidth, vh: window\.innerHeight/, "vw、vh 要從頁面量"); }
  /* 捲軸吃掉寬度也一樣 */
  assert.equal(runQ({ read, launch: fakeLaunch({ vw: (w) => w - 15 }).launch }).code, 2);
  /* G、H 判在每種寬度（@media 套錯，以前並排在 1400 寬同一頁就會這樣）：瞎了，回 2 */
  const r2 = runQ({ read, launch: fakeLaunch({ anyW: true }).launch });
  assert.equal(r2.code, 2); assert.match(r2.log, /金絲雀G[^\n]*判錯的寬度不對/); assert.match(r2.log, /金絲雀H[^\n]*判錯的寬度不對/);
  /* G、H 在該壞的寬度沒判出來：瞎了 */
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["wrap", "over", "overlap", "clip", "anc", "clip", null, "overlap"] }).launch }).code, 2, "G 在 320 沒判出來");
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["wrap", "over", "overlap", "clip", "anc", "clip", "over", null] }).launch }).code, 2, "H 在 1180 沒判出來");
  /* canaryBlind 純函式 */
  const K = { expect: /^超出/, onlyW: [320] }, row = (w, iss) => ({ m: { w }, issues: iss });
  assert.equal(G.canaryBlind(K, [row(320, ["超出外框"]), row(375, [])]), false);
  assert.equal(G.canaryBlind(K, [row(320, []), row(375, ["超出外框"])]), true, "判在別的寬度");
  assert.equal(G.canaryBlind(K, [row(320, ["超出外框"]), row(375, ["標題折行"])]), true, "別的寬度有任何錯都不行");
  assert.equal(G.canaryBlind(K, [row(320, ["標題折行"])]), true, "錯的種類不對");
  assert.equal(G.canaryBlind({ expect: /^超出/ }, [row(320, []), row(375, ["超出外框"])]), false, "沒有 onlyW 的照舊：有判出來就好");
  assert.equal(G.canaryBlind({ expect: /^超出/ }, []), true);
  /* 外層頁的寬高跟頁面的寬度一致 */
  const { pages } = G.buildPages(read);
  for (const p of pages) assert.ok(p.frame.includes(`width="${p.w}" height="${G.VIEWPORTS[p.w]}"`), p.kind + p.lang + p.w);
  assert.throws(() => G.framePage("<p>", 320, 0, "0123456789abcdef0123"), /寬高/);
  assert.throws(() => G.framePage("<p>", 320, 568, "x"), /nonce/);
});

test("⑩ 英文外掛字典（--i18n-ext）：照 App 的 i18nExtMerge 併進去、英文頁就翻得到；檔案壞、一筆都沒併進去都是 2；沒給要明白寫出來", () => {
  assert.deepEqual(G.parseArgs(["--i18n-ext", "/d.json"]), { i18nExt: "/d.json" });
  assert.throws(() => G.parseArgs(["--i18n-ext"]), /後面要接路徑/);
  assert.throws(() => G.parseArgs(["--i18n-ext", ""]), /後面要接路徑/, "空字串也擋");
  /* 沙盒：同一支 PURE 段，給 ext 才翻得到外掛字典裡的字；extN＝併進幾筆 */
  const pure = "var X={};function i18nText(s){return Object.prototype.hasOwnProperty.call(X,s)?X[s]:null}function i18nExtMerge(o){var n=0;for(var k in o.en){X[k]=o.en[k];n++}return n}";
  const t = [{ k: "T", s: "直接下棋" }, { k: "extN" }];
  const no = G.sandboxMain({ pure, cssExpr: '""', tasks: t }), yes = G.sandboxMain({ pure, cssExpr: '""', tasks: t, ext: { en: { "直接下棋": "Play Now", "學棋解題": "Learn & Solve" } } });
  assert.equal(no[0].v, null, "沒給外掛字典翻不到");
  assert.equal(no[1].v, null);
  assert.equal(yes[0].v, "Play Now");
  assert.equal(yes[1].v, 2, "併進 2 筆");
  /* 真的 07i18n.js：建頁時給外掛字典，首頁大卡「直接下棋」英文頁就是 Play Now；沒給留中文 */
  /* #750 複審：要驗英文頁的字真的換掉。從沒給字典時英文頁還是中文的格子挑一句，外掛字典給它一個記號，給了之後英文頁要出現記號、原句不見 */
  const a = G.buildPages(read);
  const enA = a.pages.filter((p) => p.kind === "cases" && p.lang === "en").map((p) => p.html).join("");
  const zh = [...enA.matchAll(/>([^<>]*[\u4e00-\u9fff][^<>]*)</g)].map((x) => x[1].trim()).find((x) => x && !/[・（）()／ ]/.test(x));
  assert.ok(zh, "main 的案例英文頁要有還沒翻的中文句（沒有的話這項測不到）");
  const ext = { en: { [zh]: "ZZ外掛字典記號ZZ".replace(/[\u4e00-\u9fff]/g, "") + "EXTMARK" } };
  const b = G.buildPages(read, { ext });
  assert.deepEqual(b.cutErrors, []);
  assert.equal(a.extN, null);
  assert.ok(b.extN >= 1, "extN＝" + b.extN);
  const enB = b.pages.filter((p) => p.kind === "cases" && p.lang === "en").map((p) => p.html).join("");
  assert.doesNotMatch(enA, /ZZEXTMARK/);
  assert.match(enB, /ZZEXTMARK/, "給了外掛字典，英文頁「" + zh + "」要換成記號");
  assert.equal(enB.split(">" + zh + "<").length, 1, "原句不能留在英文頁");
  /* CLI：檔案不存在、不是 JSON、併進 0 筆都是 2；沒給要印「沒給英文外掛字典」；給了要印併進幾筆 */
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "lg-ext-")), bad = path.join(tmp, "bad.json"), empty = path.join(tmp, "empty.json"), good = path.join(tmp, "good.json");
  fs.writeFileSync(bad, "{不是 JSON"); fs.writeFileSync(empty, JSON.stringify({ v: 1 })); fs.writeFileSync(good, JSON.stringify(ext));
  try {
    assert.equal(runQ({ read, launch: fakeLaunch().launch, i18nExt: path.join(tmp, "沒有.json") }).code, 2);
    { const r = runQ({ read, launch: fakeLaunch().launch, i18nExt: "" }); assert.equal(r.code, 2, "空字串要是 2"); assert.doesNotMatch(r.log, /沒給英文外掛字典/) }
    const rb = runQ({ read, launch: fakeLaunch().launch, i18nExt: bad });
    assert.equal(rb.code, 2); assert.match(rb.log, /英文外掛字典讀不到或不是 JSON/);
    const re = runQ({ read, launch: fakeLaunch().launch, i18nExt: empty });
    assert.equal(re.code, 2); assert.match(re.log, /一筆都沒有併進去/);
    /* #750 審查：內容是 null、數字、陣列也是 2，不能當成沒給字典 */
    for (const [nm, body] of [["null.json", "null"], ["num.json", "3"], ["arr.json", "[]"], ["str.json", '"x"']]) {
      const f = path.join(tmp, nm); fs.writeFileSync(f, body);
      const r = runQ({ read, launch: fakeLaunch().launch, i18nExt: f });
      assert.equal(r.code, 2, nm + " 要是 2"); assert.match(r.log, /不是物件/); assert.doesNotMatch(r.log, /沒給英文外掛字典/);
    }
    /* #750 第三輪複審：en 不是物件、pat 不是陣列都是 2（不能把字串的字元、陣列的元素算成筆數） */
    for (const [nm, body, re] of [["en-str.json", '{"en":"str"}', /en 不是物件/], ["en-arr.json", '{"en":["a","b"]}', /en 不是物件/], ["pat-obj.json", '{"pat":{}}', /pat 不是陣列/], ["en-null.json", '{"en":null,"pat":[]}', /en 不是物件/]]) {
      const f = path.join(tmp, nm); fs.writeFileSync(f, body);
      const r = runQ({ read, launch: fakeLaunch().launch, i18nExt: f });
      assert.equal(r.code, 2, nm + " 要是 2"); assert.match(r.log, re, nm); assert.doesNotMatch(r.log, /併進 \d+ 筆/, nm);
    }
    /* #750 第四輪複審：逐項查。pat 元素不是 [字串, 字串, 字串?]、[0] 編不成 RegExp、en 的值不是字串，都是 2 */
    for (const [nm, body, re] of [
      ["pat-nums.json", '{"pat":[1,2]}', /pat 第 1 項格式不對：不是陣列/],
      ["pat-numarr.json", '{"pat":[[1,2]]}', /pat 第 1 項格式不對：\[0\]、\[1\] 要是字串/],
      ["pat-ty.json", '{"pat":[["a","b"],["c","d",3]]}', /pat 第 2 項格式不對：\[2\] 要是字串或不給/],
      ["pat-re.json", '{"pat":[["(","x"]]}', /pat 第 1 項格式不對：\[0\] 不是合法的正規式/],
      ["en-mixed.json", '{"en":{"x":"X","a":2}}', /en 有 1 個值不是字串或是空字串（例如「a」）/],
      /* #750 第五輪複審：空字串值、會匹配空字串的句型、併了卻沒作用（__proto__、案例裡沒有的字、永遠不中的句型）都是 2 */
      ["en-empty.json", '{"en":{"直接下棋":""}}', /en 有 1 個值不是字串或是空字串/],
      ["pat-empty.json", '{"pat":[["","X"]]}', /pat 第 1 項格式不對：\[0\] 會匹配空字串/],
      ["pat-nc.json", '{"pat":[["(?:)","X"]]}', /會匹配空字串/],
      ["pat-star.json", '{"pat":[["a*","X"]]}', /會匹配空字串/],
      ["pat-end.json", '{"pat":[["$","X"]]}', /會匹配空字串/],
      ["en-proto.json", '{"en":{"__proto__":"x"}}', /一格都沒換|一筆都沒有併進去/],
      ["en-absent.json", '{"en":{"這句案例頁裡沒有QQ":"Nope"}}', /一格都沒換/],
      ["pat-never.json", '{"pat":[["^永遠不會中的句型QQ$","Nope"]]}', /一格都沒換/],
    ]) {
      const f = path.join(tmp, nm); fs.writeFileSync(f, body);
      const r = runQ({ read, launch: fakeLaunch().launch, i18nExt: f });
      assert.equal(r.code, 2, nm + " 要是 2"); assert.match(r.log, re, nm); assert.doesNotMatch(r.log, /併進 \d+ 筆/, nm);
    }
    /* #750 第六輪複審：① 太寬的句型（探針句也會中）② 字被換成空的 ③ 翻譯帶 HTML 要當純文字 */
    const zre = zh.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const [nm, obj, re] of [
      ["pat-any.json", { pat: [["[\\s\\S]", "X"]] }, /連探針句.*都會中/],
      ["pat-dot.json", { pat: [[".", "X"]] }, /連探針句.*都會中/],
      ["pat-de.json", { pat: [["的", "X"]] }, /連探針句.*都會中/],
      ["en-sp.json", { en: { [zh]: " " } }, /變成空的/],
      ["en-zw.json", { en: { [zh]: "\u200b" } }, /變成空的/],
      ["en-fw.json", { en: { [zh]: "\u3000" } }, /變成空的/],
      ["pat-g1.json", { pat: [["^" + zre + "$", "$1"]] }, /變成空的/],
      /* #750 第七輪複審：限長度的句型、列舉漏掉的不可見字元 */
      ["pat-len.json", { pat: [["^[一-龥]{1,6}$", "X"]] }, /連探針句.*都會中/],
      ["en-lrm.json", { en: { [zh]: "\u200e\u00ad\u034f\u2061\u2064" } }, /變成空的/],
      /* #750 第八輪複審：繞過探針的寬句型要被「中幾格」擋下；Hangul 填充字也算空 */
      ["pat-7to10.json", { pat: [["^.{7,10}$", "X"]] }, /項太寬：沒翻的中文格子 \d+ 種裡中了 \d+ 種/],
      ["pat-15up.json", { pat: [["^.{15,}$", "X"]] }, /項太寬/],
      ["pat-seg.json", { pat: [["^[一-龥]{7,10}$", "X"]] }, /項太寬/],   /* #750 第九輪：整格不中，App 先去前後圖示、照分隔符號切段後才中（「🔒 第一集都過了才打開」） */
      ["en-hf.json", { en: { [zh]: "\u3164" } }, /變成空的/],
    ]) {
      const f = path.join(tmp, nm); fs.writeFileSync(f, JSON.stringify(obj));
      const r = runQ({ read, launch: fakeLaunch().launch, i18nExt: f });
      assert.equal(r.code, 2, nm + " 要是 2"); assert.match(r.log, re, nm); assert.doesNotMatch(r.log, /併進 \d+ 筆/, nm);
    }
    /* ③ 翻譯當純文字：<span hidden> 要被跳脫成字，不能變成真的標籤把字藏起來 */
    const hid = G.buildPages(read, { ext: { en: { [zh]: "<span hidden>LONGLONGLONG</span>" } } });
    const enH = hid.pages.filter((p) => p.kind === "cases" && p.lang === "en").map((p) => p.html).join("");
    assert.match(enH, /&lt;span hidden&gt;LONGLONGLONG&lt;\/span&gt;/);
    assert.doesNotMatch(enH, /<span hidden>LONGLONGLONG/);
    const rg = runQ({ read, launch: fakeLaunch().launch, i18nExt: good });
    assert.equal(rg.code, 0); assert.match(rg.log, /英文外掛字典：.*併進 1 筆/); assert.match(rg.log, /英文外掛字典有作用：英文案例頁 \d+ 頁裡有 [1-9]\d* 頁/);
    const rn = runQ({ read, launch: fakeLaunch().launch });
    assert.equal(rn.code, 0); assert.match(rn.log, /△ 沒給英文外掛字典（--i18n-ext）/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});
