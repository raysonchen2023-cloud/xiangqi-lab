// 12/11 版面閘門 layout-gate.js 的自我測試（開發者 12/11 定的版面規則「自動把關」：標題＋旁段同一列，逐寬度、中英文量）。
// 這支不開瀏覽器（開發者電腦、CI 都能跑，不會因為沒裝 Chrome 而略過）；真的開 Chrome 量，放在 verify.yml 的「版面閘門」那一步。
// 驗：
//   ① 案例從現在的原始檔都切得到：練功房 .cr-pick 分組標題（難度、掌櫃、棋風）＋12/11 盤查的 9 處；中英文、每個寬度都有；英文用 App 自己的翻譯、data-noi18n 不翻
//   ② 樣板改了切不到：錯誤訊息寫出哪個案例；整體結束代碼 2、不開 Chrome（不能默默略過或算通過）
//   ③ 判定函式 judge：放得下卻折行（行數或高度＞1.3 倍單行高）、超出外框／列、重疊、字被截掉、列溢出、放得下卻換行都要抓；英文長字本身比列寬只記不算錯
//   ④ 找 Chrome：照 --chrome、CHROME_BIN、PATH、macOS 的順序；找不到結束代碼 2（實跑 CLI）
//   ⑤ 金絲雀：壞樣本每一份都要被判出對應的錯，有一份沒被判錯＝閘門瞎了，結束代碼 2；少結果、Chrome 失敗、沒寫出結果也都是 2
//   ⑥ 量測用的 html 寫在系統暫存資料夾、跑完刪掉，不寫進倉庫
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
  anc: (m) => ({ ...m, anc: [{ who: "標題", text: "背景下載", tag: "DIV.lgc-e", item: { l: 0, t: 32, r: 50, b: 52 }, view: { l: 0, t: 0, r: 200, b: 30 } }] }), /* 金絲雀 E */
};
const unA = (s) => s.replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&amp;/g, "&");
const escT = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/* 假 Chrome：讀 html 裡每個 section，回一列量測。mode.canary＝金絲雀頁要怎麼回、mode.cases＝一般頁要不要放一個錯 */
function fakeLaunch(mode = {}) {
  const seen = [];
  const launch = (file) => {
    seen.push(file);
    const html = fs.readFileSync(file, "utf8"), lang = /data-lang="(\w+)"/.exec(html)[1], kind = /data-page="(\w+)"/.exec(html)[1];
    let out = [...html.matchAll(/<section data-case="([^"]*)" data-w="(\d+)"/g)].map(([, c, w]) => {
      const m = okM(unA(c), +w, lang);
      if (kind === "canary") { const k = G.CANARY.findIndex((x) => x.id === m.c); const f = (mode.canary || ["wrap", "over", "overlap", "clip", "anc", "clip"])[k]; return f ? BAD[f](m) : m }
      if (mode.cases && mode.cases(m)) return BAD.wrap(m);
      return m;
    });
    if (mode.drop && kind === "cases") out = out.slice(1);
    if (mode.noOut) return "<html><body><pre id=\"out\"></pre></body></html>";
    return `<html><body><pre id="out">@@LAYOUT@@${escT(JSON.stringify(out))}@@END@@</pre></body></html>`;
  };
  return { launch, seen };
}
const runQ = (o) => { const L = []; const code = G.run({ log: (s) => L.push(s), ...o }); return { code, log: L.join("\n") } };

test("① 案例從現在的原始檔都切得到：練功房三種分組標題＋9 處；中英文、7 種寬度；英文用 App 的翻譯、data-noi18n 不翻", () => {
  const { pages, cutErrors } = G.buildPages(read);
  assert.deepEqual(cutErrors, []);
  assert.deepEqual(G.WIDTHS, [320, 375, 390, 430, 466, 768, 1180], "含 iPhone Duo 外螢幕 466");
  assert.deepEqual(G.LANGS, ["zh", "en"]);
  assert.ok(CASES.length >= 12, "案例至少 12 個：" + CASES.length);
  for (const k of ["難度", "掌櫃", "棋風"]) assert.ok(CASES.some((c) => c.id.includes("練功房") && c.id.includes(k)), "練功房要有：" + k);
  for (const k of ["09b-preload", "讀懂地圖列", "每月變化", "對陣表輪次", "千秋擂主碑", "正在對戰", "07i-codex", "07dq-daily", "07bht-td"]) assert.ok(CASES.some((c) => c.id.includes(k)), "12/11 盤查的 9 處要有：" + k);
  assert.deepEqual(pages.map((p) => p.kind + "-" + p.lang), ["cases-zh", "cases-en", "canary-zh"]);
  for (const p of pages.slice(0, 2)) {
    assert.equal(p.expect.length, CASES.length * G.WIDTHS.length, p.lang + " 每個案例×寬度一組");
    for (const c of CASES) assert.equal((p.html.match(new RegExp('data-case="' + c.id.replace(/[()（）]/g, ".") + '"', "g")) || []).length, G.WIDTHS.length, c.id);
  }
  /* 練功房真的用原始檔的 CSS 和樣板 */
  const crSrc = read("xiangqi-db/m/07z5-cpuroom.js"), h4 = crSrc.split("\n").find((l) => l.startsWith(".cr-pick .cr-sec h4{"));
  assert.ok(h4 && pages[0].html.includes(h4), "練功房分組標題的 CSS 要是原始檔那一行");
  const zh = pages[0].html, en = pages[1].html;
  for (const s of ["初學乍練", "宗師之境", "高手也難勝", "可以直接選，建議先贏過前一卷", "笑面掌櫃", "棋風", "背景下載", "每月變化"]) assert.ok(zh.includes(s), "中文頁要有：" + s);
  assert.ok(en.includes("Phantom's style") && en.includes("open to play; beating the previous scroll first is suggested"), "英文頁用原始檔裡的英文");
  assert.ok(!/<span>棋風<\/span>/.test(en), "英文頁的棋風標題不能還是中文");
  assert.ok(en.includes('lang="en"') && zh.includes('lang="zh-Hant"'));
  /* 英文頁有 App 的 I18N_CSS */
  const src = read("xiangqi-db/m/07i18n.js"); assert.ok(en.includes("html[lang=en] .tabbar button") && src.includes("html[lang=en] .tabbar button"));
  assert.equal(G.toEn('<small data-noi18n>棋風</small><span>棋風</span>', (x) => "X"), '<small data-noi18n>棋風</small><span>X</span>', "data-noi18n 的元素不翻");
  /* 金絲雀 A 用練功房真的樣板、換回舊 CSS */
  const can = pages[2].html;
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
  assert.equal(G.CANARY.length, 6);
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
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["over", "over", "overlap", "clip", "anc", "clip"] }).launch }).code, 2, "A 被判成超框不算數");
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["wrap", "over", "overlap", "over", "anc", "clip"] }).launch }).code, 2, "D 要的是截字，判成超框不算數");
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["wrap", "over", "overlap", "clip", "clip", "clip"] }).launch }).code, 2, "E 要的是外層切掉，判成截字不算數");
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: ["wrap", "over", "overlap", "clip", "anc", "anc"] }).launch }).code, 2, "F 要的是截字，判成外層切掉不算數");
  /* 真的有錯：1；金絲雀瞎了優先回 2 */
  const one = runQ({ read, launch: fakeLaunch({ cases: (m) => m.c === CASES[0].id && m.w === 320 && m.lang === "en" }).launch });
  assert.equal(one.code, 1);
  assert.match(one.log, /有錯的列 1/);
  assert.equal(runQ({ read, launch: fakeLaunch({ canary: [], cases: () => true }).launch }).code, 2, "金絲雀瞎了，有錯也不能只回 1");
  assert.equal(runQ({ read, launch: fakeLaunch({ drop: true }).launch }).code, 2, "少一組結果要 2");
  assert.equal(runQ({ read, launch: fakeLaunch({ noOut: true }).launch }).code, 2, "頁面沒寫出結果要 2");
  assert.equal(runQ({ read, launch: () => { throw Error("crash") } }).code, 2, "Chrome 失敗要 2");
  assert.equal(G.parseDom("<pre>@@LAYOUT@@[{&quot;a&quot;:&quot;&lt;b&gt; &amp;&quot;}]@@END@@</pre>")[0].a, "<b> &");
  assert.equal(G.parseDom("沒有結果"), null);
});

test("⑥ 量測用的 html 寫在系統暫存資料夾、跑完刪掉；--json 寫出每列結果", () => {
  const fk = fakeLaunch(), json = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "xq-lg-t-")), "out.json");
  const r = runQ({ read, launch: fk.launch, json });
  assert.equal(r.code, 0);
  assert.equal(fk.seen.length, 3, "三頁：繁中、英文、金絲雀");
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
