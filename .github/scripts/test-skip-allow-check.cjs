// check-skip-allow.cjs 的自我測試（W69 流程盤點高 7）：用假的白名單、假的倉庫檔案清單跑判斷；再開一個暫存 git 倉庫跑命令列。
// 用法：node --test .github/scripts/test-skip-allow-check.cjs
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const { judge, fileOf, tally, norm, stripComments, trackedIn } = require("./check-skip-allow.cjs");
const CHECK = path.join(__dirname, "check-skip-allow.cjs");

const E1 = "test-a.js：英文字典都有（沒有 xiangqi-db/i18n-en.json（只放 CDN））", E2 = "test-a.js：第二項（沒有 xiangqi-db/i18n-en.json（只放 CDN））", E3 = "test-b.js：上架文案（沒有 xiangqi-ios/appstore）";
const SRC = { "test-a.js": 'const p = "xiangqi-db/i18n-en.json";', "test-b.js": 'rd("xiangqi-ios/appstore/metadata.md")' };
const REPO = new Set(["source/xiangqi-ios/capacitor.config.json", "data/gmbios.json"]);
const base = (o) => judge(Object.assign({ allow: [E1, E2, E3], missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore"] }, baseAllow: [E1, E2, E3], baseHas: (f) => f in SRC, top: new Set(["source", "data", ".github"]),
  tracked: (p) => REPO.has(p) || [...REPO].some((f) => f.startsWith(p + "/")), onDisk: () => false, src: (f) => SRC[f] ?? null }, o));

test("每一條都寫了缺的檔、倉庫裡真的沒有、檔名出現在測試裡 → 通過", () => {
  const r = base({}); assert.deepEqual(r.bad, []); assert.deepEqual(r.grew, []); assert.equal(r.ok, true);
});

test("① 沒寫 missing、空陣列、不是陣列、空字串、不是字串 → 不成立", () => {
  for (const [m, why] of [[undefined, /沒寫缺哪個檔.*test-b\.js/], [[], /沒寫缺哪個檔.*test-b\.js/], ["x", /沒寫缺哪個檔.*test-b\.js/], [[""], /路徑是空的.*test-b\.js/], [[" "], /路徑是空的.*test-b\.js/], [[1], /不是字串.*test-b\.js/]]) {
    const missing = { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"] }; if (m !== undefined) missing[E3] = m;
    const r = base({ missing }); assert.equal(r.ok, false, JSON.stringify(m)); assert.match(r.bad.join("\n"), why, JSON.stringify(m));
  }
});

test("① 說缺的檔其實在倉庫裡（被追蹤，或是資料夾底下有檔，或是磁碟上有）→ 不成立", () => {
  const S2 = Object.assign({}, SRC, { "test-c.js": 'rd("xiangqi-lab/site/data/gmbios.json"); rd("xiangqi-ios/capacitor.config.json")' });
  const E4 = "test-c.js：小傳（沒有 data/gmbios.json）";
  let r = base({ allow: [E1, E2, E4], baseAllow: [E1, E2, E4], missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E4]: ["data/gmbios.json"] }, src: (f) => S2[f] ?? null });
  assert.match(r.bad.join("\n"), /說缺 data\/gmbios\.json，可是倉庫裡有/);
  r = base({ allow: [E1, E2, E4], baseAllow: [E1, E2, E4], missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E4]: ["source/xiangqi-ios"] }, src: (f) => S2[f] ?? null });
  assert.match(r.bad.join("\n"), /說缺 source\/xiangqi-ios，可是倉庫裡有/, "資料夾底下有被追蹤的檔，也算有");
  r = base({ onDisk: (p) => p === "source/xiangqi-ios/appstore" });
  assert.match(r.bad.join("\n"), /說缺 source\/xiangqi-ios\/appstore，可是倉庫裡有/, "磁碟上有也算");
});

test("① 缺檔的檔名沒出現在測試原始碼裡、路徑寫成絕對路徑或有 ..、找不到測試檔 → 不成立", () => {
  let r = base({ missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/隨便寫的.md"] } });
  assert.match(r.bad.join("\n"), /檔名「隨便寫的\.md」沒出現在 test-b\.js 裡/);
  r = base({ missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore/metadata.webp"] } });
  assert.match(r.bad.join("\n"), /檔名「metadata\.webp」沒出現/, "#62 複審：只有主檔名、副檔名 .webp 沒出現 → 不算（擋 core.jsx 這種改一個字）");
  r = base({ missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore/metadata.webp"] }, src: (f) => (f === "test-b.js" ? SRC[f] + '; const ext = ".webp"' : SRC[f] ?? null) });
  assert.deepEqual(r.bad, [], "主檔名 metadata 和副檔名 .webp 都出現（測試用程式拼）也算");
  r = base({ missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/rd.md"] } });
  assert.match(r.bad.join("\n"), /檔名「rd\.md」沒出現/, "主檔名太短（rd）不算");
  for (const [p, why] of [["/etc/passwd", /絕對路徑/], ["C:/x/appstore", /絕對路徑/], ["source/../appstore", /不能有 \. 或 \.\./], ["source/./appstore", /不能有 \. 或 \.\./], ["/", /絕對路徑/], ["//", /絕對路徑/], ["", /路徑是空的/], ["\\", /絕對路徑/]]) {
    r = base({ missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: [p] } });
    assert.equal(r.ok, false, JSON.stringify(p)); assert.match(r.bad.join("\n"), why, JSON.stringify(p));
  }
  /* #62 審查（Windows Claude 2）：路徑第一段要是倉庫真的有的頂層資料夾；倉庫外的檔寫 relD/x 這種假路徑，「倉庫裡沒有」永遠成立 */
  r = base({ missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["relD/appstore"] } });
  assert.match(r.bad.join("\n"), /第一段「relD」不是倉庫裡的頂層資料夾/);
  assert.deepEqual(norm("source//xiangqi-ios/appstore/"), { q: "source/xiangqi-ios/appstore" }, "多餘的斜線收掉");
  r = base({ src: (f) => (f === "test-b.js" ? null : SRC[f]) });
  assert.match(r.bad.join("\n"), /找不到測試檔 test-b\.js/);
});

test("① 檔名只寫在註解裡不算；寫在字串、regex 字面值裡算（PR #62 Codex 審查）", () => {
  const E = "test-c.js：某項（沒有 data/某檔）", M = { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore"] };
  const one = (code) => base({ allow: [E1, E2, E3, E], baseAllow: [E1, E2, E3, E], missing: Object.assign({ [E]: ["data/central.webp"] }, M), src: (x) => (x === "test-c.js" ? code : SRC[x] ?? null) });
  for (const code of ['// 讀 data/zm/central.webp\nassert.ok(1)', '/* central.webp */ assert.ok(1)', 'x(); /* 多行\n central.webp\n */ y()', '#!/usr/bin/env node // central.webp\nx()'])
    assert.match(one(code).bad.join("\n"), /檔名「central\.webp」沒出現在 test-c\.js 裡/, "只在註解：" + JSON.stringify(code));
  for (const code of ['rd("xiangqi-db/art/zm/central.webp")', "const p = 'central.webp' // 註解", "t.skip(`沒有 ${\"central\"}.webp`); x(`central.webp`)", 'if (/central\\.webp|central/.test(s)) x()'])
    assert.deepEqual(one(code).bad, [], "程式碼或字串裡有：" + JSON.stringify(code));
});

test("拿掉註解：字串、樣板字串、regex 字面值裡的 // 和 /* 照留；拿掉後倉庫裡每一支測試檔、.github 腳本都還能編譯", () => {
  assert.equal(stripComments('a("x // y") // z'), 'a("x // y") ');
  assert.equal(stripComments("const r = /\\/\\//g; // 註解"), "const r = /\\/\\//g; ");
  assert.equal(stripComments("x = `a ${'//' + b} /* c */`; /* d */ y"), "x = `a ${'//' + b} /* c */`;   y");
  assert.equal(stripComments("a = b / c; // 除法\nd = e / f"), "a = b / c; \nd = e / f", "除號不是 regex");
  assert.equal(stripComments("return /x\\/y/.test(s) /* 註解 */"), "return /x\\/y/.test(s)  ");
  /* W346（#62 第五輪審查不擋）：樣板字串 ${…} 裡的字串含 ${ 或 }、` 時，以前會讓樣板提早結束或一路吃到檔尾，後面的註解沒被拿掉（前兩條在 main 舊版是紅的） */
  assert.equal(stripComments("x = `${ \"${\" }`; // z\ny()"), "x = `${ \"${\" }`; \ny()");
  assert.equal(stripComments("x = `${ \"}\" + '`' }`; // z"), "x = `${ \"}\" + '`' }`; ");
  assert.equal(stripComments("x = `${ `in ${ 'q' } n` }`; /* c */ y"), "x = `${ `in ${ 'q' } n` }`;   y", "巢狀樣板（回歸檢查）");
  /* #606 複審：上面那條拿掉「${} 裡進巢狀樣板」也綠，下面這條才抓得到——內層樣板的 ' 不能被當成字串開頭 */
  assert.equal(stripComments("x = `${ `it's` }`; // z\ny()"), "x = `${ `it's` }`; \ny()", "${} 裡的巢狀樣板");
  /* #606 複審：${} 裡要數物件大括號，不然 {a:1} 的 } 會提早結束 ${}，後面的 ' 被當字串開頭 */
  assert.equal(stripComments("x = `${ {a:1}.a + '`' }`; // z\ny()"), "x = `${ {a:1}.a + '`' }`; \ny()", "${} 裡的物件大括號");
  assert.equal(stripComments("x = `${ {a:1}.a }`; // z"), "x = `${ {a:1}.a }`; ", "${} 裡的物件大括號（回歸檢查，main 舊版也綠）");
  /* 回歸檢查：頂層 regex 裡的引號（main 舊版也綠） */
  assert.equal(stripComments("a = /x'/.test(s); // z"), "a = /x'/.test(s); ", "regex 裡的引號");
  /* #606 複審（要改）：n++ / 2 的斜線是除號。${} 裡當成 regex 會一路吃到檔尾（main 舊版這條是綠的、這支第二版是紅的）；頂層同形狀一起鎖 */
  assert.equal(stripComments("x = `${ n++ / 2 }`; // central.webp\ny()"), "x = `${ n++ / 2 }`; \ny()", "${} 裡的 n++ / 2");
  assert.equal(stripComments("x = n++ / 2; // central.webp\ny()"), "x = n++ / 2; \ny()", "頂層的 n++ / 2");
  assert.equal(stripComments("x = a[i]-- / 2; // z"), "x = a[i]-- / 2; ", "頂層的 a[i]-- / 2");
  /* #606 第三輪：只有一個 + 時斜線照樣是 regex；regex 裡放單引號，regexOk 拿掉 + 就會把 ' 當字串開頭、後面的註解留下來 */
  assert.equal(stripComments("x = a + /'/.test(s); // z"), "x = a + /'/.test(s); ", "單一個 + 後面照樣是 regex");
  /* #606 第三輪不擋、順手補：++ 前後有空白、) 後面接 ++ 也是除號；regex 字元類 [...] 裡的 / 不結束 regex（main 舊版就有後者的漏洞） */
  assert.equal(stripComments("x = n ++ / 2; y = \"'\"; // z"), "x = n ++ / 2; y = \"'\"; ", "n ++ / 2（中間有空白）");
  assert.equal(stripComments("x = (a)++ / 2; y = \"'\"; // z"), "x = (a)++ / 2; y = \"'\"; ", "(a)++ / 2");
  assert.equal(stripComments("x = /[/']/.test(s); // z"), "x = /[/']/.test(s); ", "regex 字元類裡的 /");
  /* #606 複審不擋、順手補：${} 裡的行註解要拿掉；樣板跳脫要跳 2 個字；${} 裡的字串遇到換行就停 */
  assert.equal(stripComments("x = `${ a // it's }\n}`; // z\ny()"), "x = `${ a \n}`; \ny()", "${} 裡的行註解");
  assert.equal(stripComments("x = `a\\`${ 1 }`; // z\ny()"), "x = `a\\`${ 1 }`; \ny()", "樣板裡的 \\` 跳脫");
  assert.equal(stripComments("x = `${ 'a\n }`; // z\ny()"), "x = `${ 'a\n }`; \ny()", "${} 裡的字串遇到換行就停");
  /* #606 第一輪審查（要改，下面三條和 verify-release.js 那條擋的是這支 PR 的第一版寫法；main 舊版跑：/'/、/`/ 兩條和 verify-release.js 綠，it's 那條紅）：${…} 裡的 regex、區塊註解要跟頂層同一套判斷；只認字串的寫法會把 /'/、it's 的引號當字串開頭，樣板吃到檔尾、後面的註解留下來 */
  assert.equal(stripComments("x = `${ /'/.test(s) }`; // z\ny()"), "x = `${ /'/.test(s) }`; \ny()", "${} 裡的 regex 有單引號");
  assert.equal(stripComments("x = `${ a /* it's */ }`; // z\ny()"), "x = `${ a   }`; \ny()", "${} 裡的區塊註解有單引號");
  assert.equal(stripComments("x = `${ s.replace(/`/g, '') }`; // z\ny()"), "x = `${ s.replace(/`/g, '') }`; \ny()", "${} 裡的 regex 有反引號");
  {
    /* 倉庫實例：tools/verify-release.js 有 ${/type…["']?module/i.test(attr) ? … } 這種寫法，後面的「// 4. 跟原始碼一致」和區塊註解都要拿掉 */
    const vr = stripComments(fs.readFileSync(path.join(__dirname, "..", "..", "source", "xiangqi-lab", "tools", "verify-release.js"), "utf8"));
    assert.ok(!vr.includes("// 4. 跟原始碼一致") && !vr.includes("第 20 輪評比改善第 2 項"), "verify-release.js 樣板後面的註解沒拿掉");
  }
  const vm = require("vm"), ROOT = path.join(__dirname, "..", ".."), bad = [];
  for (const D of [path.join(ROOT, "source", "xiangqi-lab", "tools"), __dirname]) for (const n of fs.readdirSync(D).filter((x) => /\.c?js$/.test(x))) {
    try { new vm.Script("(function(){" + stripComments(fs.readFileSync(path.join(D, n), "utf8")) + "\n})") } catch (e) { bad.push(n + "：" + e.message) }
  }
  assert.deepEqual(bad, [], "拿掉註解後語法壞了，表示掃錯了");
});

test("② missing、outside 有、白名單沒有的舊條目 → 不成立", () => {
  let r = base({ missing: { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore"], "test-z.js：舊的": ["x"] } });
  assert.match(r.bad.join("\n"), /missing 有、白名單沒有.*test-z\.js：舊的/);
  r = base({ outside: { "test-z.js：舊的": ["暫存區/x"] } });
  assert.match(r.bad.join("\n"), /outside 有、白名單沒有.*test-z\.js：舊的/);
});

test("outside：倉庫外的檔照實寫；第一段是倉庫的資料夾要改寫進 missing；空路徑、檔名沒出現在測試 → 不成立；只有 outside 也算有寫", () => {
  const M2 = { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"] };
  let r = base({ missing: M2, outside: { [E3]: ["開發者電腦的暫存區/relD/appstore"] } });
  assert.deepEqual(r.bad, [], "只有 outside、而且檔名出現在測試裡，算有寫");
  r = base({ missing: M2, outside: { [E3]: ["source/xiangqi-ios/appstore"] } });
  assert.match(r.bad.join("\n"), /第一段「source」是倉庫裡的資料夾，要寫進 missing/);
  r = base({ missing: M2, outside: { [E3]: ["/"] } });
  assert.match(r.bad.join("\n"), /outside 的 "\/"：要寫相對路徑/);
  r = base({ missing: M2, outside: { [E3]: ["暫存區/隨便寫的.md"] } });
  assert.match(r.bad.join("\n"), /倉庫外的 暫存區\/隨便寫的\.md 檔名「隨便寫的\.md」沒出現/);
  r = base({ missing: M2, outside: { [E3]: [] } });
  assert.match(r.bad.join("\n"), /沒寫缺哪個檔（missing 或 outside）/, "兩邊都空");
});

test("#62 審查（iMac Claude 2）：missing／outside 寫萬用字元 → 不成立", () => {
  const M2 = { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"] };
  const S3 = Object.assign({}, SRC, { "test-b.js": 'rd("xiangqi-ios/appstore/metadata.md"); const all = "*"; const q = "?"' });
  for (const p of ["source/xiangqi-ios/*", "source/xiangqi-ios/appstore/*.md", "source/xiangqi-ios/app?tore", "source/[ab]/appstore", "source/{a,b}/appstore"]) {
    let r = base({ missing: Object.assign({ [E3]: [p] }, M2), src: (f) => S3[f] ?? null });
    assert.equal(r.ok, false, "missing " + p); assert.match(r.bad.join("\n"), /不能有萬用字元/, "missing " + p);
    r = base({ missing: M2, outside: { [E3]: ["開發者電腦的暫存區/" + p.replace(/^source\//, "")] }, src: (f) => S3[f] ?? null });
    assert.equal(r.ok, false, "outside " + p); assert.match(r.bad.join("\n"), /不能有萬用字元/, "outside " + p);
  }
  assert.deepEqual(norm("source/xiangqi-ios/*"), { err: "不能有萬用字元（* ? [ ] { }），要寫出確實的路徑" });
});

test("#62 審查（iMac Claude 2）：倉庫裡有的檔加假前綴寫進 outside → 不成立；outside 跟基準比只能減不能增", () => {
  const M2 = { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"] };
  const S3 = Object.assign({}, SRC, { "test-b.js": 'rd("xiangqi-ios/appstore/metadata.md"); rd("capacitor.config.json")' });
  const names = new Set([...REPO].map((f) => f.split("/").pop())), sameName = (n) => names.has(n);
  let r = base({ missing: M2, outside: { [E3]: ["暫存區/capacitor.config.json"] }, src: (f) => S3[f] ?? null, sameName });
  assert.equal(r.ok, false); assert.match(r.bad.join("\n"), /倉庫裡有同名的檔「capacitor\.config\.json」，要照實寫進 missing/);
  /* 基準已經有 outside：同一條目底下原有的路徑可以留、可以刪；多一條、換一條都不行 */
  const BO = { [E3]: ["開發者電腦的暫存區/relD/appstore"] };
  r = base({ missing: M2, outside: { [E3]: ["開發者電腦的暫存區/relD/appstore"] }, baseOutside: BO, sameName });
  assert.deepEqual(r.bad, [], "跟基準一樣，可以");
  r = base({ missing: M2, outside: { [E3]: ["開發者電腦的暫存區//relD/appstore/"] }, baseOutside: BO, sameName });
  assert.deepEqual(r.bad, [], "正規化後一樣，可以");
  r = base({ missing: M2, outside: { [E3]: ["開發者電腦的暫存區/relD/appstore", "開發者電腦的暫存區/relE/metadata.md"] }, baseOutside: BO, sameName });
  assert.match(r.bad.join("\n"), /outside 的 開發者電腦的暫存區\/relE\/metadata\.md：基準沒有這一條，outside 只能減、不能增/);
  r = base({ missing: Object.assign({ [E3]: ["source/xiangqi-ios/appstore"] }, M2), outside: { [E1]: ["開發者電腦的暫存區/i18n-en.json"] }, baseOutside: BO, sameName });
  assert.match(r.bad.join("\n"), /基準沒有這一條，outside 只能減、不能增/, "別的條目新加 outside 也不行");
  r = base({ missing: Object.assign({ [E3]: ["source/xiangqi-ios/appstore"] }, M2), outside: {}, baseOutside: BO, sameName });
  assert.deepEqual(r.bad, [], "刪掉 outside、改寫進 missing，可以");
});

test("#62 複審（iMac Claude 2）：missing 寫「假資料夾＋真檔名」→ 不成立；測試檔自己的資料夾、只有一層的照算", () => {
  const S4 = Object.assign({}, SRC, { "test-c.js": 'rd(path.join(ROOT, "src", "bossfx3d.js")); rd(path.join(__dirname, "lobby-bots.js")); rd("core.js")' });
  const E4 = "test-c.js：某項（沒有 bossfx3d.js）", M = { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore"] };
  const one = (ps) => base({ allow: [E1, E2, E3, E4], baseAllow: [E1, E2, E3, E4], missing: Object.assign({ [E4]: ps }, M), src: (f) => S4[f] ?? null });
  assert.deepEqual(one(["source/xiangqi-lab/src/bossfx3d.js"]).bad, [], "真路徑：上一層 src 和檔名都在測試裡");
  assert.match(one(["source/no-such-dir/bossfx3d.js"]).bad.join("\n"), /檔名「no-such-dir\/」沒出現/, "假資料夾＋真檔名");
  assert.match(one(["source/xiangqi-lab/src/core.jsx"]).bad.join("\n"), /檔名「core\.jsx」沒出現/, "改一個字的副檔名");
  assert.deepEqual(one(["source/xiangqi-lab/tools/lobby-bots.js"]).bad, [], "上一層就是測試檔自己的資料夾（用 __dirname 拼）");
  assert.deepEqual(one(["data/bossfx3d.js"]).bad, [], "只有一層（頂層資料夾底下），而且倉庫裡沒有同名檔");
});

test("#62 第三輪（iMac Claude 2）：倉庫裡有同名檔就要在 sameName 寫原因（擋 data/<檔名>、測試資料夾、測試裡出現過的資料夾名三種繞法）；sameName 只減不增、沒用到的要刪", () => {
  const S4 = Object.assign({}, SRC, { "test-c.js": 'rd(path.join(ROOT, "src", "bossfx3d.js")); rd(path.join(__dirname, "lobby-bots.js")); rd("capacitor.config.json")' });
  const E4 = "test-c.js：某項（沒有 bossfx3d.js）", M = { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore"] };
  const names = new Set(["bossfx3d.js", "lobby-bots.js", "capacitor.config.json"]), sameName = (n) => names.has(n);
  const one = (ps, o) => base(Object.assign({ allow: [E1, E2, E3, E4], baseAllow: [E1, E2, E3, E4], missing: Object.assign({ [E4]: ps }, M), src: (f) => S4[f] ?? null, sameName }, o || {}));
  for (const p of ["source/src/bossfx3d.js", "source/xiangqi-lab/tools/lobby-bots.js", "data/bossfx3d.js", "data/capacitor.config.json"]) {
    const r = one([p]); assert.equal(r.ok, false, p); assert.match(r.bad.join("\n"), /倉庫裡有同名的檔/, p);
  }
  const why = "cap sync 產生的 iOS 設定，倉庫裡同名的是原始設定，不是同一個檔";
  assert.deepEqual(one(["data/capacitor.config.json"], { sameOk: { "data/capacitor.config.json": why } }).bad, [], "寫了原因就放行（基準還沒有 sameName＝第一次加）");
  assert.match(one(["data/capacitor.config.json"], { sameOk: { "data/capacitor.config.json": "短" } }).bad.join("\n"), /倉庫裡有同名的檔/, "原因太短不算");
  assert.match(one(["data/capacitor.config.json"], { sameOk: { "data/capacitor.config.json": why }, baseSameOk: {} }).bad.join("\n"), /sameName 只能減、不能增/, "基準已有 sameName 時不能新增");
  assert.deepEqual(one(["data/capacitor.config.json"], { sameOk: { "data/capacitor.config.json": why }, baseSameOk: { "data/capacitor.config.json": why } }).bad, [], "基準就有這一條，可以留");
  assert.match(one(["data/capacitor.config.json"], { sameOk: { "data/capacitor.config.json": why, "data/old.json": why } }).bad.join("\n"), /sameName 有、missing 沒有用到/, "沒用到的要刪");
  /* 第四輪建議：檔名比對大小寫不分（Linux 上 Capacitor.Config.JSON 也要算同名） */
  const ci = (n) => names.has(String(n).toLowerCase());
  assert.match(one(["data/Capacitor.Config.JSON"], { sameName: ci }).bad.join("\n"), /倉庫裡有同名的檔/, "大小寫不同也算同名");
});

test("#62 複審建議 5：tracked 大小寫不分（Linux CI 分大小寫，SRC/ 不能被當成缺檔）", () => {
  const tr = trackedIn(["source/xiangqi-lab/src/bossfx3d.js", "data/a.json"]);
  for (const p of ["source/xiangqi-lab/src/bossfx3d.js", "source/xiangqi-lab/SRC/bossfx3d.js", "SOURCE/xiangqi-lab/src", "data/A.JSON"]) assert.equal(tr(p), true, p);
  for (const p of ["source/xiangqi-lab/src/bossfx3d.jsx", "source/xiangqi-lab/sr", "data/a"]) assert.equal(tr(p), false, p);
});

test("列出這次新增、刪掉的條目（給審查者逐條看）", () => {
  const r = base({ baseAllow: [E1, E2, "test-a.js：舊的那一條（舊原因）"] });
  assert.deepEqual(r.added, [E3]); assert.deepEqual(r.removed, ["test-a.js：舊的那一條（舊原因）"]);
});

test("③ 只能減不能增：總數變多、新的測試檔有略過 → 不成立；既有的檔改寫原因、拆成明列的略過（總數沒變多）、減少都可以", () => {
  let r = base({ baseAllow: [E1, E3] });
  assert.ok(r.grew.some((x) => /總數 2 → 3/.test(x)), r.grew.join("；"));
  assert.equal(r.ok, false);
  r = base({ baseAllow: [E1, E2, "test-z.js：別的（原因）"], baseHas: (f) => f === "test-a.js" });
  assert.ok(r.grew.some((x) => /test-b\.js：基準還沒有這支檔/.test(x)), "新的檔不能靠略過：" + r.grew.join("；"));
  assert.equal(r.ok, false);
  r = base({ baseAllow: [E1, "test-a.js：拆開前的那一項（舊原因）", "test-z.js：別處那一條（舊原因）"] });
  assert.deepEqual(r.grew, [], "既有的檔：test-b 原本 0 條、現在 1 條，但總數沒變多");
  r = judge({ allow: [E1], missing: { [E1]: ["source/xiangqi-db/i18n-en.json"] }, baseAllow: [E1, E2, E3], baseHas: () => true, top: new Set(["source"]), tracked: () => false, onDisk: () => false, src: (f) => SRC[f] });
  assert.equal(r.ok, true, "減少一定可以");
});

test("檔名解析、逐檔計數", () => {
  assert.equal(fileOf("test-x-1117.js：某項（原因）"), "test-x-1117.js"); assert.equal(fileOf("沒有檔名"), null);
  assert.deepEqual(tally([E1, E2, E3]), { "test-a.js": 2, "test-b.js": 1 });
});

test("命令列：暫存 git 倉庫裡跑；都對 0、條目不成立 1、變多 1、讀不到基準 2、沒給 --base 2", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-skipallow-"));
  try {
    const git = (...a) => cp.execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.autocrlf=false", ...a], { cwd: d });
    const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s) };
    const W = (allow, missing) => put(".github/test-skip-allow.json", JSON.stringify({ note: "x", allow, missing }, null, 1) + "\n");
    git("init", "-q");
    put("source/xiangqi-lab/tools/test-a.js", SRC["test-a.js"] + "\n"); put("source/xiangqi-lab/tools/test-b.js", SRC["test-b.js"] + "\n"); put("source/xiangqi-ios/capacitor.config.json", "{}\n");
    W([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore"] });
    git("add", "-A"); git("commit", "-q", "-m", "base"); git("branch", "-q", "base");
    const run = (...a) => cp.spawnSync(process.execPath, [CHECK, ...a], { cwd: d, encoding: "utf8" });
    let r = run("--base", "base"); assert.equal(r.status, 0, r.stdout + r.stderr);
    W([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios"] });
    r = run("--base", "base"); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /可是倉庫裡有/);
    W([E1, E2, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"], [E2]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore"] });
    r = run("--base", "base"); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /只能減、不能增/);
    /* #62 審查（iMac Claude 2）：命令列真的把倉庫檔名、基準的 outside 交給判斷，不是只有純函式會擋 */
    const WO = (allow, missing, outside) => put(".github/test-skip-allow.json", JSON.stringify({ note: "x", allow, missing, outside }, null, 1) + "\n");
    put("source/xiangqi-lab/tools/test-b.js", SRC["test-b.js"] + '; rd("capacitor.config.json"); rd("metadata.md")\n');
    WO([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"] }, { [E3]: ["暫存區/capacitor.config.json"] });
    r = run("--base", "base"); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /倉庫裡有同名的檔「capacitor\.config\.json」/);
    WO([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/*"] }, {});
    r = run("--base", "base"); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /不能有萬用字元/);
    WO([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"] }, { [E3]: ["開發者電腦的暫存區/relD/metadata.md"] });
    git("add", "-A"); git("commit", "-q", "-m", "outside"); git("branch", "-q", "base2");
    r = run("--base", "base2"); assert.equal(r.status, 0, "基準已有同一條 outside：" + r.stdout + r.stderr);
    WO([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"] }, { [E3]: ["開發者電腦的暫存區/relD/metadata.md", "開發者電腦的暫存區/relE/metadata.md"] });
    r = run("--base", "base2"); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /outside 只能減、不能增/);
    /* #62 複審建議 3：基準有 missing 鍵、沒有 outside 鍵（先把 outside 連鍵刪掉的那一版）＝當成空的，新增 outside 一樣擋 */
    WO([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"] }, { [E3]: ["開發者電腦的暫存區/relD/metadata.md"] });
    r = run("--base", "base"); assert.equal(r.status, 1, "基準沒有 outside 鍵：" + r.stdout + r.stderr); assert.match(r.stderr, /outside 只能減、不能增/);
    /* #62 複審建議 5：大小寫不同也算倉庫裡有 */
    W([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/XIANGQI-IOS/capacitor.config.json"] });
    r = run("--base", "base"); assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /可是倉庫裡有/);
    /* #62 第三輪：被 .gitignore 擋的檔在本機磁碟上有，不算「倉庫裡有」（CI 乾淨 checkout 本來就沒有）；沒被擋的照舊算 */
    put(".gitignore", "/source/xiangqi-db/i18n-en.json\n"); git("add", ".gitignore"); git("commit", "-q", "-m", "ignore"); git("branch", "-q", "base3");
    W([E1, E3], { [E1]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/appstore"] });
    put("source/xiangqi-db/i18n-en.json", "{}\n");
    r = run("--base", "base3"); assert.equal(r.status, 0, "被 .gitignore 擋的本機檔不算倉庫裡有：" + r.stdout + r.stderr);
    put("source/xiangqi-ios/appstore/x.md", "x\n");
    r = run("--base", "base3"); assert.equal(r.status, 1, "沒被擋的本機檔照樣算有：" + r.stdout + r.stderr); assert.match(r.stderr, /說缺 source\/xiangqi-ios\/appstore，可是倉庫裡有/);
    /* 第四輪建議：基準有 missing 鍵、沒有 sameName 鍵時，新增 sameName 一樣擋（命令列走 baseSameOk = {}） */
    const WS = (missing, sameName) => put(".github/test-skip-allow.json", JSON.stringify({ note: "x", allow: [E1, E3], missing, sameName }, null, 1) + "\n");
    put("source/xiangqi-lab/tools/test-b.js", SRC["test-b.js"] + '; rd("xiangqi-ios/cfg/capacitor.config.json")\n');
    WS({ [E1]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/cfg/capacitor.config.json"] }, { "source/xiangqi-ios/cfg/capacitor.config.json": "cap sync 產生的設定，倉庫裡那份是原始設定，不是同一個檔" });
    r = run("--base", "base3"); assert.equal(r.status, 1, "基準沒有 sameName 鍵也不能新增：" + r.stdout + r.stderr); assert.match(r.stderr, /sameName 只能減、不能增/);
    /* 第四輪建議：命令列的同名比對大小寫不分（倉庫有 capacitor.config.json，寫 Capacitor.Config.JSON 也要算同名） */
    put("source/xiangqi-lab/tools/test-b.js", SRC["test-b.js"] + '; rd("xiangqi-ios/cfg/Capacitor.Config.JSON")\n');
    WS({ [E1]: ["source/xiangqi-db/i18n-en.json"], [E3]: ["source/xiangqi-ios/cfg/Capacitor.Config.JSON"] }, undefined);
    r = run("--base", "base3"); assert.equal(r.status, 1, "大小寫不同也算同名：" + r.stdout + r.stderr); assert.match(r.stderr, /倉庫裡有同名的檔/);
    r = run("--base", "沒有這個分支"); assert.equal(r.status, 2, r.stdout + r.stderr);
    r = run(); assert.equal(r.status, 2);
    put(".github/test-skip-allow.json", "{壞掉"); r = run("--base", "base"); assert.equal(r.status, 2);
  } finally { fs.rmSync(d, { recursive: true, force: true }) }
});

test("〔原始碼〕verify.yml 兩種模式都跑這支，基準用環境變數傳；基準版守門兩組都跑", () => {
  const Y = fs.readFileSync(path.join(__dirname, "..", "workflows", "verify.yml"), "utf8");
  const i = Y.indexOf("check-skip-allow.cjs --base"), step = Y.slice(Y.lastIndexOf("- name:", i), Y.indexOf("\n      - name:", i));
  assert.ok(i > 0, "verify.yml 要跑 check-skip-allow.cjs");
  assert.doesNotMatch(step, /\n\s+if:/, "兩種模式都跑，不能用 if 跳過");
  assert.match(step, /--base "origin\/\$BASE_REF"/); assert.doesNotMatch(step, /\$\{\{/, "不直接嵌入欄位"); assert.match(Y, /\n      BASE_REF: \$\{\{ github\.base_ref/, "分支名走 job 的環境變數");
  assert.match(Y, /node --test [^\n]*\.github\/scripts\/test-skip-allow-check\.cjs/, "自我測試清單");
  const { STEPS } = require("./base-guard.cjs");
  for (const mode of ["feature", "release"]) assert.ok(STEPS("origin/main", mode).some(([, c]) => c.join(" ") === "node .github/scripts/check-skip-allow.cjs --base origin/main"), mode + " 模式要跑");
});
