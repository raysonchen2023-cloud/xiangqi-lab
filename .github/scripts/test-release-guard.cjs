// 發布 PR 產物守門 guard-release-pr.cjs 的自我測試（W69 流程盤點第 2 項）
//   用假的查詢函式（src、素材原始資料、CDN 清單、preload、evidence.md）逐條驗判斷規則，主流程用假的 git 與 CDN 跑；不連網、不讀倉庫。
// 用法：node --test .github/scripts/test-release-guard.cjs
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const { parseArgs, dailyMismatch, judgeOne, judge, staleRoot, coreStale, parseNameStatus, preloadMismatch, runReleaseGuard } = require("./guard-release-pr.cjs");
const CG = require("./core-gen.cjs");
const { STEPS } = require("./base-guard.cjs");
const NUL = String.fromCharCode(0);

/* 假的倉庫：src 有 park3d.js（同一份）與 net.js（不同）；art 有 zmhall/screen-errata.json（同）與 zmhall/screen-abacus.json（不同）；
   CDN 清單有 data/canju/a.json（大小 10、sha12 aaaaaaaaaaaa）與 engine/pikafish.wasm；preload 有沒有對不上由 preBad 決定；evidence.md 只引用 01_首頁.png */
function mkCtx(o = {}) {
  return {
    manifest: { "data/canju/a.json": [10, "aaaaaaaaaaaa"], "engine/pikafish.wasm": [99, "bbbbbbbbbbbb"] },
    srcHas: (f) => f === "park3d.js" || f === "net.js",
    srcSame: (f) => f === "park3d.js",
    artHas: (r) => r === "zmhall/screen-errata.json" || r === "zmhall/screen-abacus.json",
    artSame: (r) => r === "zmhall/screen-errata.json",
    info: (f) => f === "data/canju/a.json" ? { size: 10, sha12: "aaaaaaaaaaaa" } : { size: 99, sha12: "cccccccccccc" },
    preloadBad: () => o.preBad || [],
    evidenceRefs: (name) => name === "01_首頁.png",
    /* W116：src 檔案清單與根目錄有沒有同名檔；預設只有 park3d.js（跟 src 同一份），既有主流程測試不受影響 */
    srcList: () => o.srcList || ["park3d.js"],
    rootHas: (f) => (o.root || ["park3d.js", "net.js"]).includes(f),
    /* W507：根目錄 core.js 跟從裁判正本產生的比；預設一樣（[]），既有測試不受影響 */
    coreBad: () => o.coreBad || [],
  };
}
const ctx = mkCtx();
const J1 = (status, p, c = ctx) => judgeOne({ status, path: p }, c);
const ok = (status, p, c) => assert.equal(J1(status, p, c).ok, true, status + " " + p + " 應該放行");
const no = (status, p, c) => assert.equal(J1(status, p, c).ok, false, status + " " + p + " 應該擋");

test("發布產物放行；驗證紀錄可以以新換舊，其他發布產物不能刪", () => {
  for (const p of ["index.html", "sw.js", "release.json", "data/docs/evidence.md", "data/docs/foss.md", "source/STAGE-MANIFEST.json", "source/verification-log-20261122-0804.txt"]) ok("M", p);
  ok("A", "source/verification-log-20261123-1200.txt");
  ok("M", "data/docs/verification-log.txt");   /* W69 流程盤點第 12 項：驗證紀錄改放 data/docs（CI 版，跟 evidence.md 同號） */
  ok("D", "source/verification-log-20261121-0643.txt");
  for (const p of ["index.html", "release.json", "data/docs/evidence.md", "source/STAGE-MANIFEST.json"]) no("D", p);
});

test("根目錄 js 要跟 source/xiangqi-lab/src 同一份；src 沒有的根目錄檔不准", () => {
  ok("M", "park3d.js");
  no("M", "net.js");
  no("A", "evil.js");
  no("M", "core.js", mkCtx({ coreBad: ["跟從裁判正本產生的不一樣"] }));   /* W507 起 core.js 改由 J 判：src 沒有它，但跟重產的不一樣照樣擋；一樣才放行見 J 的測試 */
  no("M", "zh-extra.js");   /* src 沒有、也不是 core.js 的根目錄 js 照舊不准 */
  no("D", "park3d.js");
});

test("data 有素材原始資料就要跟原始資料同一份；CDN 有登記就要大小與雜湊都一樣", () => {
  ok("A", "data/zmhall/screen-errata.json");
  no("A", "data/zmhall/screen-abacus.json");
  ok("M", "data/canju/a.json");
  no("M", "engine/pikafish.wasm");
});

test("只放 GitHub 的小檔各有核對：preload 每筆要對得上；證據截圖要 evidence.md 有引用；banlist 標要逐行看；刪 data 標會影響 P0-IMG", () => {
  ok("M", "data/preload.json", mkCtx({ preBad: [] }));
  const pb = J1("M", "data/preload.json", mkCtx({ preBad: ["data/xs/a.webp", "data/xs/b.webp"] }));
  assert.equal(pb.ok, false); assert.match(pb.why, /preload\.json 有 2 筆跟素材對不上/);
  ok("A", "data/docs/evidence/01_首頁.png");
  no("A", "data/docs/evidence/99_沒人引用.png");
  ok("M", "data/big-books.json");
  const bl = J1("M", "data/banlist.json"); assert.equal(bl.ok, true); assert.match(bl.why, /停權名單.*要逐行看/);
  const dl = J1("D", "data/canju/old.json"); assert.equal(dl.ok, true); assert.match(dl.why, /會影響 P0-IMG/);
  no("A", "data/canju/new-unknown.json");
  no("A", "engine/other.bin");
});

test("preload 逐筆核對：倉庫有那個檔就比大小與雜湊前 8 碼；只在 CDN 就比 CDN；兩邊都沒有算對不上", () => {
  const info = (f) => f === "data/a.webp" ? { size: 5, sha12: "1234567890ab" } : null;
  const man = { "data/b.webp": [7, "abcdef012345"] };
  const pre = { items: [["data/a.webp", 5, "12345678", 0], ["data/b.webp", 7, "abcdef01", 1]], big: [] };
  assert.deepEqual(preloadMismatch(pre, info, man), []);
  assert.deepEqual(preloadMismatch({ items: [["data/a.webp", 5, "99999999", 0]] }, info, man), ["data/a.webp"], "倉庫的檔雜湊不同");
  assert.deepEqual(preloadMismatch({ items: [["data/b.webp", 8, "abcdef01", 1]] }, info, man), ["data/b.webp"], "CDN 的大小不同");
  assert.deepEqual(preloadMismatch({ big: [["data/c.json", 1, "00000000"]] }, info, man), ["data/c.json"], "兩邊都沒有");
});

test("source/ 的程式、.github/、releases/ 等一律擋（要走功能 PR）", () => {
  for (const p of ["source/xiangqi-db/m/02-shell.js", "source/xiangqi-lab/tools/testkinds.js", ".github/scripts/check-test-skips.cjs", ".github/workflows/verify.yml",
    ".github/test-skip-allow.json", "README.md", "releases/android.md", "source/xiangqi-db/art/zmhall/screen-errata.json"]) no("M", p);
  const R = judge([{ status: "M", path: "index.html" }, { status: "M", path: ".github/workflows/verify.yml" }], ctx);
  assert.deepEqual(R.map((x) => x.ok), [true, false]);
  assert.ok(R[1].why.includes("功能 PR"));
});

test("讀 git diff --name-status -z：狀態取第一個字、路徑照原樣（含中文）", () => {
  const z = ["M", "index.html", "A", "data/docs/evidence/02_中文.png", "D", "source/verification-log-x.txt", ""].join(NUL);
  assert.deepEqual(parseNameStatus(z), [{ status: "M", path: "index.html" }, { status: "A", path: "data/docs/evidence/02_中文.png" }, { status: "D", path: "source/verification-log-x.txt" }]);
});

/* 主流程（PR #46 審查 A）：用假的 git、CDN 跑 runReleaseGuard */
const fakeGit = (pairs, throws) => (...a) => { if (throws) throw new Error("沒有基準"); if (a[0] !== "diff") throw new Error("沒預期的 git"); return pairs.flat().join(NUL) + NUL };
async function run(pairs, { manifest = {}, throws = false, c } = {}) {
  let asked = 0;
  const code = await runReleaseGuard({ base: "origin/main", git: fakeGit(pairs, throws), getManifest: async () => { asked++; return manifest }, makeCtx: (m) => ({ ...(c || ctx), manifest: m || {} }), log: () => {} });
  return { code, asked };
}

test("主流程：改到 data／engine 卻抓不到 CDN 清單回 3（缺驗，不當通過）", async () => {
  const r = await run([["M", "data/canju/a.json"]], { manifest: null });
  assert.equal(r.code, 3);
});

/* W354 改了這條：原本「只刪檔、只改發布產物時不用抓 CDN 清單」。H 要核對沒改到的 preload.json，preload 有只在 CDN 的檔，所以每個發布 PR 都要抓清單；抓不到回 3，不能當通過 */
test("主流程（W354）：只刪檔、只改發布產物時也要抓 CDN 清單；抓不到回 3，抓得到照常判斷", async () => {
  const pairs = [["D", "data/canju/old.json"], ["M", "index.html"], ["D", "source/verification-log-20261121-0643.txt"]];
  const r0 = await run(pairs, { manifest: null });
  assert.equal(r0.code, 3, "抓不到清單沒辦法核對 preload，算缺驗");
  assert.equal(r0.asked, 1, "沒改到 data／engine 也要抓清單");
  const r = await run(pairs, { manifest: {} });
  assert.equal(r.code, 0);
  assert.equal(r.asked, 1);
});

test("主流程：有一個檔對不到來源回 1；全部對得到回 0；讀不到差異回 2", async () => {
  const man = { "data/canju/a.json": [10, "aaaaaaaaaaaa"] };
  assert.equal((await run([["M", "index.html"], ["M", "data/canju/a.json"]], { manifest: man })).code, 0);
  assert.equal((await run([["M", "index.html"], ["A", "data/canju/new.json"]], { manifest: man })).code, 1);
  assert.equal((await run([["M", "index.html"], ["M", "source/xiangqi-db/m/02-shell.js"]], { manifest: man })).code, 1);
  assert.equal((await run([], { throws: true })).code, 2);
});

/* W116（2026-11-30）：1525、0528 兩次發布只重組 index.html，src 改了根目錄沒跟上、舊版上線。PR 沒改到的根目錄檔也要跟 src 一樣 */
test("G（W116）：根目錄沒改到、跟 src 不一樣的檔要擋；PR 改到的、發布產物、根目錄沒有的、子資料夾不算", () => {
  const c = mkCtx({ srcList: ["park3d.js", "net.js", "sw.js", "only-src.js", "sub/x.js"], root: ["park3d.js", "net.js", "sw.js", "sub/x.js"] });
  assert.deepEqual(staleRoot([], c), ["net.js"], "net.js 跟 src 不一樣又沒改到＝忘了複製；sw.js 是發布產物（蓋版號）、only-src.js 根目錄沒有、sub/x.js 不在根目錄");
  assert.deepEqual(staleRoot([{ status: "M", path: "net.js" }], c), [], "PR 改到的交給 B 判，不重複算");
  assert.deepEqual(staleRoot([], mkCtx({ srcList: ["park3d.js"] })), [], "跟 src 同一份就不算");
  const noList = { ...c }; delete noList.srcList;
  assert.throws(() => staleRoot([], noList), /srcList/, "少了 srcList 要丟錯，不能當成沒事");
  const noRoot = { ...c }; delete noRoot.rootHas;
  assert.throws(() => staleRoot([], noRoot), /rootHas/, "少了 rootHas 也要丟錯");
});

test("主流程（W116）：根目錄有檔沒跟上 src 回 1，就算改到的檔都對得到來源；ctx 少了 srcList 回 2", async () => {
  const stale = mkCtx({ srcList: ["park3d.js", "net.js"], root: ["park3d.js", "net.js"] });
  assert.equal((await run([["M", "index.html"]], { c: stale })).code, 1, "net.js 沒跟上 src");
  assert.equal((await run([["M", "index.html"], ["M", "net.js"]], { c: stale })).code, 1, "改到 net.js 但跟 src 不一樣，B 照樣擋");
  assert.equal((await run([["M", "index.html"]], { c: mkCtx({ srcList: ["park3d.js", "net.js"], root: ["park3d.js"] }) })).code, 0, "根目錄沒有 net.js 就不算");
  const bad = mkCtx(); delete bad.srcList;
  assert.equal((await run([["M", "index.html"]], { c: bad })).code, 2, "沒辦法檢查不能回 0");
});

/* W354（2026-12-07）：功能 PR 換了 CDN 圖、發布 PR 改了 data 檔卻沒動 preload，E 只在改到 preload 時才查，#587 第一輪才一次抓到 16 筆 */
test("H（W354）：沒改到 preload.json 也要核對；改到的交給 E、刪掉的交給 F，不重複算；ctx 少了 preloadBad 要丟錯", () => {
  const { preloadStale } = require("./guard-release-pr.cjs");
  const c = mkCtx({ preBad: ["data/shipmap/novel/ch02_1.webp"] });
  assert.deepEqual(preloadStale([{ status: "M", path: "index.html" }], c), ["data/shipmap/novel/ch02_1.webp"], "沒改到 preload 照樣要抓到落差");
  assert.deepEqual(preloadStale([], c), ["data/shipmap/novel/ch02_1.webp"], "什麼都沒改也要查");
  assert.deepEqual(preloadStale([{ status: "M", path: "data/preload.json" }], c), [], "改到的由 E 判");
  assert.deepEqual(preloadStale([{ status: "D", path: "data/preload.json" }], c), [], "刪掉的由 F 標要確認");
  assert.deepEqual(preloadStale([], mkCtx()), [], "對得上就沒事");
  const noPre = mkCtx(); delete noPre.preloadBad;
  assert.throws(() => preloadStale([], noPre), /preloadBad/, "少了 preloadBad 不能當成沒事");
});

test("主流程（W354）：preload 有落差，就算 PR 沒改到 preload、改到的檔都對得到來源也回 1；ctx 少了 preloadBad 回 2；改到 preload 時由 E 擋、一樣回 1", async () => {
  const man = { "data/canju/a.json": [10, "aaaaaaaaaaaa"] }, drift = mkCtx({ preBad: ["data/canju/canju-set.json"] });
  assert.equal((await run([["M", "index.html"]], { manifest: man, c: drift })).code, 1, "#587 那種：只改發布產物，preload 跟 CDN 對不上");
  assert.equal((await run([["M", "index.html"], ["M", "data/canju/a.json"]], { manifest: man, c: drift })).code, 1, "#468 那種：改了 data 檔沒動 preload");
  assert.equal((await run([["M", "index.html"], ["M", "data/preload.json"]], { manifest: man, c: drift })).code, 1, "改到 preload 但還是對不上，E 擋");
  assert.equal((await run([["M", "index.html"]], { manifest: man })).code, 0, "對得上就過");
  const noPre = mkCtx(); delete noPre.preloadBad;
  assert.equal((await run([["M", "index.html"]], { manifest: man, c: noPre })).code, 2, "沒辦法核對不能回 0");
});

test("H（W354）：真的 preloadMismatch 加上 preload-sync 的補正——對不上的補正後要對得上，兩邊都找不到的留著", () => {
  const { planSync } = require("../../source/xiangqi-lab/tools/preload-sync.js");
  const repo = { "data/canju/canju-set.json": { size: 100, sha12: "3efdbc4d0000" } };
  const info = (f) => repo[f] || null;
  const man = { "data/shipmap/novel/ch02_1.webp": [900, "849941a31111"], "data/icons/a.webp": [5, "abcdef012222"] };
  const pre = { items: [["data/canju/canju-set.json", 100, "3f9c8f1e", 1], ["data/shipmap/novel/ch02_1.webp", 1000, "72f50643", 1], ["data/icons/a.webp", 5, "abcdef01", 0], ["data/gone.webp", 1, "00000000", 1]], big: [] };
  assert.deepEqual(preloadMismatch(pre, info, man), ["data/canju/canju-set.json", "data/shipmap/novel/ch02_1.webp", "data/gone.webp"]);
  const R = planSync(pre, info, man);
  assert.deepEqual(R.fixed.map((x) => x.f), ["data/canju/canju-set.json", "data/shipmap/novel/ch02_1.webp"]);
  assert.deepEqual(R.missing, ["data/gone.webp"], "兩邊都沒有的不刪不猜");
  assert.deepEqual(preloadMismatch(R.pre, info, man), ["data/gone.webp"], "補正後只剩兩邊都找不到的那一筆");
});

test("I（12/10）：每日殘局網頁要整組跟重產的一樣才放行；不能刪；名字不對、ctx 少了 dailyBad 都擋", () => {
  const good = { ...mkCtx(), dailyBad: () => [] }, bad = { ...mkCtx(), dailyBad: () => ["不一樣 daily/2026-12-10.html"] };
  for (const p of ["sitemap.xml", "daily/index.html", "daily/2026-12-10.html"]) { ok("A", p, good); ok("M", p, good); no("D", p, good); no("M", p, bad); no("M", p, mkCtx()) }
  for (const p of ["daily/x.html", "daily/2026-12-10.js", "daily/a/2026-12-10.html", "daily/2026-12-10.html.bak", "sitemap.xml.js", "x/sitemap.xml", "daily.html"]) no("A", p, good);
});

test("I（12/10）：真的用 daily-pages.js 重產比對：一樣才過；改一個字、少一頁、多未來一頁、版號不對、題庫壞掉都抓到", () => {
  const os = require("os"), tool = require("../../source/xiangqi-lab/tools/daily-pages.js"), data = require("../../source/xiangqi-lab/tools/verify-daily.js").findData();
  const F = { "release.json": '{"version":"20261210-2116"}', "data/canju/canju-set.json": fs.readFileSync(path.join(data, "canju/canju-set.json"), "utf8"), "data/daily-roster.json": fs.readFileSync(path.join(data, "daily-roster.json"), "utf8") };
  const all = (to) => tool.build(JSON.parse(F["data/canju/canju-set.json"]), JSON.parse(F["data/daily-roster.json"]), to);
  const run = (edit, o = {}) => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xq-rg-"));
    try { const P = all("2026-12-10"); edit(P); for (const [f, s] of P) { fs.mkdirSync(path.dirname(path.join(dir, f)), { recursive: true }); fs.writeFileSync(path.join(dir, f), s) } return dailyMismatch(dir, tool, (f) => ({ ...F, ...o })[f]) }
    finally { fs.rmSync(dir, { recursive: true, force: true }) }
  };
  assert.deepEqual(run(() => {}), []);
  assert.deepEqual(run((P) => P.set("daily/2026-12-01.html", P.get("daily/2026-12-01.html") + "<script>1</script>")), ["不一樣 daily/2026-12-01.html"]);
  assert.deepEqual(run((P) => P.delete("daily/2026-12-01.html")), ["缺 daily/2026-12-01.html"]);
  assert.deepEqual(run((P) => P.set("daily/2026-12-11.html", all("2026-12-11").get("daily/2026-12-11.html"))), ["多出 daily/2026-12-11.html"]);
  assert.ok(run(() => {}, { "release.json": '{"version":"20261211-0900"}' }).length, "版號是隔天，頁面沒跟上");
  assert.match(run(() => {}, { "release.json": '{"version":"x"}' })[0], /版號/);
  assert.match(run(() => {}, { "data/canju/canju-set.json": "{" })[0], /重產失敗/);
});

test("verify.yml 在發布模式跑這支、分支名不直接嵌進指令；基準版守門的發布那一組也跑這支", () => {
  const y = fs.readFileSync(path.join(__dirname, "..", "workflows", "verify.yml"), "utf8");
  const i = y.indexOf("guard-release-pr.cjs");
  assert.ok(i > 0, "verify.yml 要跑 guard-release-pr.cjs");
  const block = y.slice(y.lastIndexOf("- name:", i), i + 60);
  assert.match(block, /if: steps\.mode\.outputs\.mode == 'release'/);
  assert.match(block, /run: node \.github\/scripts\/guard-release-pr\.cjs "origin\/\$BASE_REF"/);
  assert.ok(STEPS("origin/main", "release").some(([, c]) => c.join(" ") === "node .github/scripts/guard-release-pr.cjs origin/main"), "base-guard 發布組要有這支（PR #46 審查⑥）");
  assert.ok(!STEPS("origin/main", "feature").some(([, c]) => c.join(" ").includes("guard-release-pr")), "功能組不用");
});

/* W507（12/19）：根目錄 core.js 是 build-site.js 從 xiangqi-referee.js 抄出來的產物，發布沒重產，11/12 起的裁判修正（#741、PA026）沒上線 */
test("J（W507）：改到 core.js 要跟重產的一樣才放行；不能刪；ctx 少了 coreBad 要擋", () => {
  ok("M", "core.js");
  no("M", "core.js", mkCtx({ coreBad: ["跟從裁判正本產生的不一樣"] }));
  no("D", "core.js");
  const noCore = mkCtx(); delete noCore.coreBad;
  no("M", "core.js", noCore);
  assert.match(J1("M", "core.js", mkCtx({ coreBad: ["X"] })).why, /^core\.js X/);
});
test("J（W507）：沒改到 core.js 也要比；改到的交給 judgeOne，不重複算；ctx 少了 coreBad 要丟錯", () => {
  const c = mkCtx({ coreBad: ["舊的"] });
  assert.deepEqual(coreStale([{ status: "M", path: "index.html" }], c), ["舊的"]);
  assert.deepEqual(coreStale([{ status: "M", path: "core.js" }], c), [], "改到的由 judgeOne 判");
  assert.deepEqual(coreStale([], mkCtx()), []);
  const noCore = mkCtx(); delete noCore.coreBad;
  assert.throws(() => coreStale([], noCore), /coreBad/, "少了 coreBad 不能當成沒事");
});
test("J（W507 審查第一輪問題 1）：守門的 coreBad 要在子程序產生，不能在守門自己的程序跑 build-site.js 那一段", () => {
  const G = fs.readFileSync(path.join(__dirname, "guard-release-pr.cjs"), "utf8");
  const line = G.split("\n").find((l) => /^\s*coreBad:/.test(l));
  assert.ok(line, "makeCtx 要有 coreBad");
  assert.match(line, /\.childGenerate\("\."\)/);
  assert.doesNotMatch(line, /\.generate\(/, "同程序的 generate 會被 process.exit(0) 繞過整支守門");
});
test("J（W507 複審問題 1）：這支自我測試也不在自己的程序跑 build-site.js 那一段（process.exit(0) 會讓整支測試檔提早以 0 結束）", () => {
  const T = fs.readFileSync(__filename, "utf8"), dot = ".", gen = "generate(";
  assert.ok(!T.includes("CG" + dot + gen), "要用 CG.childGenerate");
  assert.ok(T.includes("CG" + dot + "child" + gen[0].toUpperCase() + gen.slice(1)));
});
test("主流程（W507）：core.js 沒重產回 1，就算改到的檔都對得到來源；改到 core.js 但不一樣也回 1；ctx 少了 coreBad 回 2", async () => {
  const stale = mkCtx({ coreBad: ["舊的"] });
  assert.equal((await run([["M", "index.html"]], { c: stale })).code, 1);
  assert.equal((await run([["M", "index.html"], ["M", "core.js"]], { c: stale })).code, 1);
  assert.equal((await run([["M", "index.html"], ["M", "core.js"]], { c: mkCtx() })).code, 0);
  const noCore = mkCtx(); delete noCore.coreBad;
  assert.equal((await run([["M", "index.html"]], { c: noCore })).code, 2);
});
test("core-gen（W507）：真的從倉庫的 build-site.js＋xiangqi-referee.js 產生；改裁判一個字就對不上；標記不唯一要丟錯", () => {
  const repo = path.join(__dirname, "..", "..");
  const core = CG.childGenerate(repo);
  assert.match(core, /^\/\/ 自動產生，請勿直接修改：來源是 xiangqi-referee\.js/);
  assert.ok(core.includes("function stateRebuild(") && core.includes("var XQCore="));
  assert.equal(CG.childGenerate(repo), core, "同一份來源產生兩次要一樣");
  assert.deepEqual(CG.mismatch(core, core), []);
  assert.match(CG.mismatch(core.replace("function stateRebuild(", "function stateRebuild2("), core)[0], /第 \d+ 行起/);
  assert.deepEqual(CG.mismatch(null, core), ["根目錄沒有 core.js"]);
  /* 主審複審 1：長度不變、只改一個字也要抓到（不能只比長度） */
  const same = core.replace("function stateRebuild(", "function stateRebuilD(");
  assert.equal(same.length, core.length); assert.notEqual(same, core);
  assert.match(CG.mismatch(same, core)[0], /第 \d+ 行起/);
  /* 假倉庫：複製 build-site.js 與裁判，改裁判一個字，產生的就要跟原本的不一樣 */
  const os = require("os"), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "core-gen-"));
  try {
    const put = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), txt) };
    const BS = fs.readFileSync(path.join(repo, "source/xiangqi-lab/tools/build-site.js"), "utf8"), REF = fs.readFileSync(path.join(repo, "source/xiangqi-referee.js"), "utf8");
    put("source/xiangqi-lab/tools/build-site.js", BS); put("source/xiangqi-referee.js", REF);
    assert.equal(CG.childGenerate(tmp), core, "假倉庫同樣來源要產生一樣的");
    const A = "function stateRebuild(S){"; assert.ok(REF.includes(A));
    put("source/xiangqi-referee.js", REF.replace(A, A + "/*改*/"));
    const changed = CG.childGenerate(tmp);
    console.log("  改壞：裁判 stateRebuild 加一段註解 → 產生的 core.js " + (changed === core ? "一樣（沒抓到）" : "不一樣"));
    assert.notEqual(changed, core);
    /* 審查第一輪問題 1：build-site.js 那一段放 process.exit(0)，在守門程序裡跑會讓整支守門以 0 結束；子程序產生要丟錯、不能當成一樣 */
    put("source/xiangqi-referee.js", REF);
    assert.equal(CG.childGenerate(tmp), core, "子程序產生跟同程序一樣");
    put("source/xiangqi-lab/tools/build-site.js", BS.replace(/(\/\/ ---------- 1\. core\.js[^\n]*\n)/, "$1process.exit(0);\n"));
    assert.throws(() => CG.childGenerate(tmp), /子程序沒有正常產生（結束代碼 0/, "提早以 0 結束要丟錯");
    put("source/xiangqi-lab/tools/build-site.js", BS.replace(/(\/\/ ---------- 1\. core\.js[^\n]*\n)/, "$1process.exit(3);\n"));
    assert.throws(() => CG.childGenerate(tmp), /結束代碼 3/);
    /* 主審第一輪 3：先印出完整內容和結尾記號、再以 3 結束，也要算失敗（不能只看結尾記號） */
    put("source/xiangqi-lab/tools/build-site.js", BS.replace(/(\/\/ ---------- 1\. core\.js[^\n]*\n)/, "$1process.stdout.write(\"var XQCore=1\"+" + JSON.stringify(CG.TAIL) + ");process.exit(3);\n"));
    assert.throws(() => CG.childGenerate(tmp), /結束代碼 3/, "印了結尾記號但結束代碼不是 0");
    put("source/xiangqi-lab/tools/build-site.js", BS + "\n" + CG.START + "\n");
    assert.throws(() => CG.childGenerate(tmp), /唯一/, "開頭標記兩個要丟錯");
    put("source/xiangqi-lab/tools/build-site.js", BS.replace(CG.END, "// 別的註解"));
    assert.throws(() => CG.childGenerate(tmp), /唯一/, "結尾標記不見要丟錯");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});

/* P3（W507 審查時發現）：沒給 --manifest 時第一個參數（比較基準）被跳過，node guard-release-pr.cjs HEAD~1 實際比 origin/main */
test("指令列參數：比較基準不管有沒有 --manifest 都照給的算", () => {
  const eq = (args, base, man) => assert.deepEqual(parseArgs(args), { base, man }, JSON.stringify(args));
  eq([], "origin/main", null);
  eq(["HEAD~1"], "HEAD~1", null);
  eq(["origin/main"], "origin/main", null);
  eq(["HEAD~1", "--manifest", "m.json"], "HEAD~1", "m.json");
  eq(["--manifest", "m.json", "HEAD~2"], "HEAD~2", "m.json");
  eq(["--manifest", "m.json"], "origin/main", "m.json");
  /* CLI 那一段要真的用 parseArgs，不能又自己解析一次 */
  const src = fs.readFileSync(path.join(__dirname, "guard-release-pr.cjs"), "utf8");
  const cli = src.slice(src.indexOf("if (require.main !== module) return;"));
  assert.match(cli, /=\s*parseArgs\(process\.argv\.slice\(2\)\)/);
  assert.doesNotMatch(cli, /indexOf\("--manifest"\)/);
  /* #827 審查建議（iMac Claude 2）：CLI 呼叫了 parseArgs 卻不用它的 base 時，上面的正則照樣過。實跑：不給 --manifest、比較基準給不存在的 ref，要回 2 並印出那個 ref（不用連網，讀 diff 就失敗） */
  const r = require("child_process").spawnSync(process.execPath, [path.join(__dirname, "guard-release-pr.cjs"), "nope-ref-827"], { cwd: path.join(__dirname, "..", ".."), encoding: "utf8" });
  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.match(r.stdout, /讀不到跟 nope-ref-827 的差異/);
});

/* 主審第一輪 1、2（iMac Claude 2）：上面 J 的測試都用 mkCtx 注入結果，真的 makeCtx、core-gen 沒被測到（coreBad 改成一律 []、catch 改回 [] 測試照樣全過）。
   這裡做一個小 git 倉庫，實跑守門指令：舊 core.js 要回 1、重產後回 0、沒改到但已是重產的回 0、重產失敗回非 0 */
test("J 端到端（W507 主審第一輪）：小倉庫實跑 guard-release-pr.cjs，舊 core.js、重產、重產失敗三種結束代碼", () => {
  const { execFileSync, spawnSync } = require("child_process"), os = require("os");
  const repo = path.join(__dirname, "..", ".."), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "guard-j-"));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: tmp, encoding: "utf8" });
  const put = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), txt) };
  const cp = (rel) => put(rel, fs.readFileSync(path.join(repo, rel)));
  const guard = () => spawnSync(process.execPath, [".github/scripts/guard-release-pr.cjs", "origin/main", "--manifest", "man.json"], { cwd: tmp, encoding: "utf8" });
  try {
    for (const f of [".github/scripts/guard-release-pr.cjs", ".github/scripts/core-gen.cjs", "source/xiangqi-lab/tools/build-site.js", "source/xiangqi-referee.js"]) cp(f);
    fs.mkdirSync(path.join(tmp, "source/xiangqi-lab/src"), { recursive: true }); put("source/xiangqi-lab/src/.keep", "");
    put("man.json", JSON.stringify({ files: {} })); put("data/preload.json", JSON.stringify({ items: [] })); put("index.html", "v1");
    const fresh = CG.childGenerate(tmp);
    /* 主審複審 2：預期值不能只拿 core-gen 自己產的比自己。在假倉庫實跑 build-site.js --core-only（原本的產生方式），要逐位元相同 */
    const bs = spawnSync(process.execPath, ["source/xiangqi-lab/tools/build-site.js", "--core-only"], { cwd: tmp, encoding: "utf8" });
    assert.equal(bs.status, 0, "build-site --core-only：" + bs.stderr);
    assert.ok(fs.readFileSync(path.join(tmp, "source/xiangqi-lab/site/core.js")).equals(Buffer.from(fresh, "utf8")), "core-gen 跟 build-site --core-only 要逐位元相同");
    fs.rmSync(path.join(tmp, "source/xiangqi-lab/site"), { recursive: true, force: true });
    /* --check 的結束代碼：一樣 0、不一樣 1 */
    const chk = (f) => spawnSync(process.execPath, [".github/scripts/core-gen.cjs", "--check", f], { cwd: tmp, encoding: "utf8" }).status;
    put("c-ok.js", fresh); put("c-bad.js", fresh.replace("function stateRebuild(", "function stateRebuilD("));
    assert.equal(chk("c-ok.js"), 0); assert.equal(chk("c-bad.js"), 1, "長度不變改一個字，--check 要回 1"); assert.equal(chk("c-none.js"), 1, "沒有檔要回 1");
    fs.rmSync(path.join(tmp, "c-ok.js")); fs.rmSync(path.join(tmp, "c-bad.js"));
    put("core.js", fresh.replace("function stateRebuild(", "function stateRebuildOld("));   /* 基準版：舊的 core.js */
    git("init", "-q"); git("add", "-A"); git("commit", "-qm", "base"); git("update-ref", "refs/remotes/origin/main", "HEAD");
    /* ① 發布 PR 只改 index.html，core.js 是舊的 → 1 */
    put("index.html", "v2"); git("commit", "-qam", "rel");
    let r = guard(); assert.equal(r.status, 1, "舊 core.js 要擋：\n" + r.stdout + r.stderr); assert.match(r.stdout, /沒改 core\.js/);
    /* ② 同一支 PR 再重產 core.js → 0 */
    put("core.js", fresh); git("commit", "-qam", "regen");
    r = guard(); assert.equal(r.status, 0, "重產後要過：\n" + r.stdout + r.stderr); assert.match(r.stdout, /✔ M core\.js/);
    /* ②b 長度不變、只改一個字 → 1 */
    put("core.js", fresh.replace("function stateRebuild(", "function stateRebuilD(")); git("commit", "-qam", "same-len");
    r = guard(); assert.equal(r.status, 1, "長度不變改一個字要擋：\n" + r.stdout); assert.match(r.stdout, /✘ M core\.js/);
    put("core.js", fresh); git("commit", "-qam", "regen2");
    /* ③ 基準已是重產的、這支 PR 沒改 core.js → 0 */
    git("update-ref", "refs/remotes/origin/main", "HEAD"); put("index.html", "v3"); git("commit", "-qam", "rel2");
    r = guard(); assert.equal(r.status, 0, "沒改但一樣要過：\n" + r.stdout + r.stderr); assert.match(r.stdout, /✔ 根目錄 core\.js 跟從裁判正本產生的一樣/);
    /* ③b 刪掉根目錄 core.js → 1 */
    fs.rmSync(path.join(tmp, "core.js")); git("commit", "-qam", "rm-core");
    r = guard(); assert.equal(r.status, 1, "刪 core.js 要擋：\n" + r.stdout); assert.match(r.stdout, /core\.js 不能刪/);
    put("core.js", fresh); git("add", "-A"); git("commit", "-qm", "back");
    /* ④ build-site.js 那一段結尾標記不見（重產失敗）→ 非 0，不能當成一樣 */
    put("source/xiangqi-lab/tools/build-site.js", fs.readFileSync(path.join(repo, "source/xiangqi-lab/tools/build-site.js"), "utf8").replace(CG.END, "// 別的註解"));
    r = guard(); assert.notEqual(r.status, 0, "重產失敗不能回 0：\n" + r.stdout); assert.match(r.stdout, /重產失敗/);
    /* ⑤ 那一段 process.exit(0) → 非 0（守門程序本身不會被結束） */
    put("source/xiangqi-lab/tools/build-site.js", fs.readFileSync(path.join(repo, "source/xiangqi-lab/tools/build-site.js"), "utf8").replace(/(\/\/ ---------- 1\. core\.js[^\n]*\n)/, "$1process.exit(0);\n"));
    r = guard(); assert.notEqual(r.status, 0, "exit(0) 不能讓守門過：\n" + r.stdout); assert.match(r.stdout, /重產失敗/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});

/* dailyBad 端到端（#820 審查時 iMac Claude 2 提的，記在 P3 雜項；12/20 補）：上面 I 的測試都用 mkCtx 注入 dailyBad 的結果，
   真的 makeCtx 那一行、dailyMismatch 讀 release.json 算日期、daily-pages.js 重產比對都沒被測到（dailyBad 改成一律 []、catch 改回 [] 測試照樣全過）。
   這裡做一個小 git 倉庫，實跑守門指令：改一個字、多一頁還沒到的題、刪一頁、改 sitemap 都要回 1；整組重產回 0；重產失敗、daily-pages.js 載入失敗要回非 0 */
test("I 端到端（dailyBad）：小倉庫實跑 guard-release-pr.cjs，每日殘局網頁改字、多頁、刪頁、重產、重產失敗的結束代碼", () => {
  const { execFileSync, spawnSync } = require("child_process"), os = require("os");
  const repo = path.join(__dirname, "..", ".."), tmp = fs.mkdtempSync(path.join(os.tmpdir(), "guard-i-"));
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: tmp, encoding: "utf8" });
  const put = (rel, txt) => { fs.mkdirSync(path.dirname(path.join(tmp, rel)), { recursive: true }); fs.writeFileSync(path.join(tmp, rel), txt) };
  const cp = (rel) => put(rel, fs.readFileSync(path.join(repo, rel)));
  const guard = () => spawnSync(process.execPath, [".github/scripts/guard-release-pr.cjs", "origin/main", "--manifest", "man.json"], { cwd: tmp, encoding: "utf8" });
  const DP = require(path.join(repo, "source/xiangqi-lab/tools/daily-pages.js"));
  const bank = JSON.parse(fs.readFileSync(path.join(repo, "data/canju/canju-set.json"), "utf8")), roster = JSON.parse(fs.readFileSync(path.join(repo, "data/daily-roster.json"), "utf8"));
  /* 版號那一天取名冊裡第 3 個出題日，下一個出題日當「還沒到的題」；不綁死今天的日期，名冊往後延也照樣能跑 */
  const day = roster.days[2][0], next = roster.days[3][0], ver = day.replace(/-/g, "") + "-1200";
  const pages = DP.build(bank, roster, day), later = DP.build(bank, roster, next);
  const one = `daily/${day}.html`, first = `daily/${roster.days[0][0]}.html`;
  assert.ok(pages.has(one) && pages.has(first) && !pages.has(`daily/${next}.html`) && later.has(`daily/${next}.html`), "名冊前 4 天要能產出頁面");
  const writeAll = () => { for (const [f, s] of pages) put(f, s) };
  try {
    for (const f of [".github/scripts/guard-release-pr.cjs", ".github/scripts/core-gen.cjs", "source/xiangqi-lab/tools/build-site.js", "source/xiangqi-referee.js",
      "source/xiangqi-lab/tools/daily-pages.js", "source/xiangqi-lab/tools/verify-daily.js", "data/canju/canju-set.json", "data/daily-roster.json"]) cp(f);
    put("source/xiangqi-lab/src/.keep", "");
    put("man.json", JSON.stringify({ files: {} })); put("data/preload.json", JSON.stringify({ items: [] })); put("index.html", "v1");
    put("core.js", CG.childGenerate(tmp));   /* J 要過，才看得出結束代碼是 I 給的 */
    put("release.json", JSON.stringify({ version: ver }));
    writeAll();
    git("init", "-q"); git("add", "-A"); git("commit", "-qm", "base"); git("update-ref", "refs/remotes/origin/main", "HEAD");
    const back = () => { git("reset", "-q", "--hard", "refs/remotes/origin/main") }, esc = (x) => x.replace(/[.]/g, "\\.");
    /* ⓪ 對照組：整組正確、這支 PR 只改 index.html → 0 */
    put("index.html", "v2"); git("commit", "-qam", "rel");
    let r = guard(); assert.equal(r.status, 0, "整組正確、沒改到每日殘局要過：\n" + r.stdout + r.stderr);
    back();
    /* ① 改一頁的一個字 → 1，原因要是 I 給的 */
    put(one, pages.get(one).replace("</h1>", "！</h1>")); git("commit", "-qam", "edit");
    r = guard(); assert.equal(r.status, 1, "改一個字要擋：\n" + r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp("✘ M " + esc(one) + ".*每日殘局網頁跟重產的不一樣（不一樣 " + esc(one)));
    /* ② 把 ① 當基準（那一頁是錯的），這支 PR 照 daily-pages.js 重產回去 → 0，而且 I 真的判了這一頁（✔ M） */
    git("update-ref", "refs/remotes/origin/main", "HEAD"); writeAll(); git("commit", "-qam", "regen");
    r = guard(); assert.equal(r.status, 0, "重產後要過：\n" + r.stdout + r.stderr);
    assert.match(r.stdout, new RegExp("✔ M " + esc(one) + ".*整組每日殘局網頁跟 daily-pages\\.js 重產的一樣"));
    git("reset", "-q", "--hard", "HEAD~2"); git("update-ref", "refs/remotes/origin/main", "HEAD");
    /* ③ 多放一頁還沒到的題（版號那一天之後）→ 1 */
    put(`daily/${next}.html`, later.get(`daily/${next}.html`)); git("add", "-A"); git("commit", "-qm", "future");
    r = guard(); assert.equal(r.status, 1, "放還沒到的題要擋：\n" + r.stdout); assert.match(r.stdout, new RegExp("多出 daily/" + next));
    back();
    /* ④ 刪掉一頁 → 1 */
    fs.rmSync(path.join(tmp, first)); git("commit", "-qam", "rm");
    r = guard(); assert.equal(r.status, 1, "刪頁要擋：\n" + r.stdout); assert.match(r.stdout, /每日殘局網頁不能刪/);
    back();
    /* ⑤ 改 sitemap.xml → 1 */
    put("sitemap.xml", pages.get("sitemap.xml").replace("</urlset>", "<url><loc>https://example.com/</loc></url>\n</urlset>")); git("commit", "-qam", "sm");
    r = guard(); assert.equal(r.status, 1, "改 sitemap 要擋：\n" + r.stdout); assert.match(r.stdout, /不一樣 sitemap\.xml/);
    back();
    /* ⑥ release.json 版號讀不出日期，又改到一頁 → 1，不能當成一樣 */
    put("release.json", JSON.stringify({ version: "nope" })); put(one, pages.get(one) + "\n"); git("commit", "-qam", "badver");
    r = guard(); assert.notEqual(r.status, 0, "版號讀不出日期不能過：\n" + r.stdout); assert.match(r.stdout, /release\.json 的版號讀不出日期/);
    back();
    /* ⑦ 重產失敗（名冊記的題面雜湊跟題庫不同）：在基準就壞掉，PR 改一頁 → 非 0，原因寫重產失敗 */
    const r2 = JSON.parse(JSON.stringify(roster)); r2.days[0][4] = "0000000000000000"; put("data/daily-roster.json", JSON.stringify(r2));
    git("commit", "-qam", "badroster"); git("update-ref", "refs/remotes/origin/main", "HEAD");
    put(one, pages.get(one) + "\n"); git("commit", "-qam", "edit3");
    r = guard(); assert.notEqual(r.status, 0, "重產失敗不能過：\n" + r.stdout); assert.match(r.stdout, /重產失敗：.*雜湊/);
    git("reset", "-q", "--hard", "HEAD~2"); git("update-ref", "refs/remotes/origin/main", "HEAD");
    /* ⑧ daily-pages.js 載入就丟錯：在基準就壞掉，PR 改一頁 → 非 0，原因寫載入失敗 */
    put("source/xiangqi-lab/tools/daily-pages.js", 'throw new Error("壞掉的 daily-pages");\n'); git("commit", "-qam", "baddp"); git("update-ref", "refs/remotes/origin/main", "HEAD");
    put(one, pages.get(one) + "\n"); git("commit", "-qam", "edit4");
    r = guard(); assert.notEqual(r.status, 0, "daily-pages.js 載入失敗不能過：\n" + r.stdout); assert.match(r.stdout, /daily-pages\.js 載入失敗：壞掉的 daily-pages/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});
