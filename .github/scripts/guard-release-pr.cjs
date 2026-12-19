// 發布 PR 的產物守門（W69 流程盤點第 2 項，2026-11-22）：
//   為什麼：ci-mode.cjs 只看分支名，release/ 開頭就是發布模式，原本的「功能 PR 只准改 source/」守門不跑；
//   任何分支取名 release/x 就能直接改網站上的 data/、engine/、根目錄 js，而組版比對只管 index.html，這些檔沒有原始碼對照。
//   這支在發布模式逐檔核對「發布 PR 改到的每一個檔」都對得到來源，對不到就擋：
//     A. 發布產物本身：index.html、sw.js、release.json、data/docs/evidence.md、data/docs/foss.md、source/STAGE-MANIFEST.json、
//        source/verification-log-*.txt（另有組版比對、版號一致、證據重產、發布同步檢查把關）；驗證紀錄可以以新換舊，其他不能刪
//     B. 根目錄跟 source/xiangqi-lab/src/ 同名的檔（build-site.js 整包複製）：要跟 src 那份逐字相同
//     C. data/<路徑> 在 source/xiangqi-db/art/<路徑> 有素材原始資料：要跟原始資料逐字相同
//     D. data/、engine/ 在 CDN 的 cdn-manifest.json 有登記：大小與 SHA-1 前 12 碼要跟 CDN 一樣（先上 CDN、再發布）
//     E. 只放 GitHub、不上 CDN 的小檔，各有自己的核對（PR #46 審查）：
//        data/preload.json＝素材雜湊的標準，每一筆的大小與雜湊前 8 碼都要對得上倉庫的檔或 CDN 清單；
//        data/docs/evidence/*.png＝只准 evidence.md 有引用的檔名；data/big-books.json＝放行；
//        data/banlist.json＝停權名單，公開倉庫沒有正本，放行但標「要逐行看」
//     F. 刪除 data/ 的檔：放行，但標「會影響 P0-IMG（安裝包素材），要確認」
//     其他一律擋：source/ 的程式、.github/、releases/、README、對不到來源的根目錄檔與 data 檔——這些要走功能 PR
//     G. （W116，2026-11-30）根目錄跟 src 同名、這個 PR **沒改到**的檔，也要跟 src 一樣：1525、0528 兩次發布只重組 index.html，
//        src 的 local.js、net.js、park3d.js、privacy.html、zh.js 改了，根目錄沒跟上，舊版照樣上線（#174 才補）。上面 B 只管 PR 改到的檔，管不到「忘了複製」
//     H. （W354，2026-12-07）PR **沒改到** data/preload.json 也要核對它：上面 E 只在發布 PR 改到 preload 時才查。功能 PR 換了 CDN 圖（W299 #497、W351 #499）、
//        發布 PR 改了倉庫的 data 檔（#468 的 canju-set.json）卻沒動 preload，落差一路留到下一次有人改 preload 才被抓（#587 第一輪 16 筆）。
//        所以每個發布 PR 都要抓 CDN 清單（抓不到回 3），對不上就擋，並提示用 source/xiangqi-lab/tools/preload-sync.js 照同一套規則補正
//     I. （12/10 下載量 PDCA v4）每日殘局的獨立網頁 daily/index.html、daily/日期.html 和 sitemap.xml：整組要跟 source/xiangqi-lab/tools/daily-pages.js
//        重產的逐字相同，日期算到 release.json 版號那一天；缺一頁、多一頁、改一個字、放了還沒到的題都擋。不能刪。發布 PR 沒改到這組就不查
//     J. （W507，2026-12-19）根目錄 core.js 是 build-site.js 從 source/xiangqi-referee.js 抄出來的產物：不管這個 PR 有沒有改到，都要跟
//        .github/scripts/core-gen.cjs 重產的逐字相同；不能刪。以前發布沒重產，11/12 以後改在裁判正本的修正（#741 記譜、PA026）合了卻沒上線
// 用法：node .github/scripts/guard-release-pr.cjs [比較基準，預設 origin/main] [--manifest <cdn-manifest.json>]
// 結束代碼：0＝每個檔都對得到來源；1＝有對不到的；2＝用法或環境錯誤；3＝抓不到 CDN 清單（缺驗；W354 起每個發布 PR 都要抓，因為 H 要核對 preload.json）
"use strict";
const { execFileSync } = require("child_process");
const fs = require("fs"), crypto = require("crypto");

const CDN = "https://xiangqi-cdn.pages.dev/";
const PRODUCTS = [/^index\.html$/, /^sw\.js$/, /^release\.json$/, /^data\/docs\/(evidence|foss)\.md$/, /^data\/docs\/verification-log\.txt$/, /^source\/STAGE-MANIFEST\.json$/, /^source\/verification-log-[0-9-]+\.txt$/];

const DAILY = /^(?:sitemap\.xml|daily\/(?:index|\d{4}-\d{2}-\d{2})\.html)$/;

/* 判斷一個檔：c＝{status:"A"|"M"|"D", path}；ctx 提供查詢函式（測試可以注入）。回傳 {ok, why} */
function judgeOne(c, ctx) {
  const f = c.path;
  /* 驗證紀錄每版換新（#31 刪了 0643 那份、加了 0804 那份），可以刪；其他發布產物不能刪 */
  if (PRODUCTS.some((r) => r.test(f))) return c.status !== "D" ? { ok: true, why: "發布產物" }
    : /^source\/verification-log-/.test(f) ? { ok: true, why: "換掉上一版的驗證紀錄" } : { ok: false, why: "不能刪發布產物" };
  if (DAILY.test(f)) {
    if (c.status === "D") return { ok: false, why: "每日殘局網頁不能刪（搜尋引擎已經收錄的網址會壞掉）" };
    const bad = typeof ctx.dailyBad === "function" ? ctx.dailyBad() : ["ctx 少了 dailyBad，沒辦法重產比對"];
    return bad.length ? { ok: false, why: "每日殘局網頁跟重產的不一樣（" + bad.slice(0, 3).join("、") + "）：跑 node source/xiangqi-lab/tools/daily-pages.js --to <版號那一天> --out ." } : { ok: true, why: "整組每日殘局網頁跟 daily-pages.js 重產的一樣" };
  }
  if (f === "core.js") {
    if (c.status === "D") return { ok: false, why: "core.js 不能刪（網站要載入它）" };
    const bad = typeof ctx.coreBad === "function" ? ctx.coreBad() : ["ctx 少了 coreBad，沒辦法重產比對"];
    return bad.length ? { ok: false, why: "core.js " + bad[0] } : { ok: true, why: "跟 core-gen.cjs 從裁判正本產生的一樣" };
  }
  if (c.status === "D") return /^data\//.test(f) ? { ok: true, why: "刪除 data 檔：會影響 P0-IMG（安裝包素材），要確認" } : { ok: false, why: "發布 PR 不能刪 data/ 以外的檔" };
  if (!f.includes("/") && ctx.srcHas(f)) return ctx.srcSame(f) ? { ok: true, why: "跟 source/xiangqi-lab/src 同一份" } : { ok: false, why: "跟 source/xiangqi-lab/src/" + f + " 不一樣（根目錄 js 只能由原始碼複製過來）" };
  if (/^data\//.test(f) && ctx.artHas(f.slice(5))) return ctx.artSame(f.slice(5)) ? { ok: true, why: "跟素材原始資料同一份" } : { ok: false, why: "跟 source/xiangqi-db/art/" + f.slice(5) + " 不一樣" };
  if (/^(data|engine)\//.test(f)) {
    const m = ctx.manifest[f];
    if (m) { const h = ctx.info(f); return h.size === m[0] && h.sha12 === m[1] ? { ok: true, why: "跟 CDN 同一份" } : { ok: false, why: `跟 CDN 不是同一份（大小 ${h.size}／CDN ${m[0]}，SHA-1 前 12 碼 ${h.sha12}／CDN ${m[1]}）：先上 CDN 再發布` } }
    if (f === "data/preload.json") { const bad = ctx.preloadBad(); return bad.length ? { ok: false, why: "preload.json 有 " + bad.length + " 筆跟素材對不上（例：" + bad.slice(0, 3).join("、") + "）：跑 node source/xiangqi-lab/tools/preload-sync.js 補正" } : { ok: true, why: "preload.json 每一筆的大小、雜湊都對得上倉庫的檔或 CDN 清單" } }
    if (/^data\/docs\/evidence\/[^/]+\.png$/.test(f)) return ctx.evidenceRefs(f.slice("data/docs/evidence/".length)) ? { ok: true, why: "evidence.md 有引用的證據截圖" } : { ok: false, why: "evidence.md 沒有引用這張截圖" };
    if (f === "data/big-books.json") return { ok: true, why: "只放 GitHub 的大型題庫清單" };
    if (f === "data/banlist.json") return { ok: true, why: "停權名單（公開倉庫沒有正本）：要逐行看" };
    return { ok: false, why: "CDN 清單沒有這個檔，也沒有素材原始資料：對不到來源" };
  }
  return { ok: false, why: "發布 PR 只能放發布產物與對得到來源的網站檔；source/ 的程式、.github/、releases/ 等要走功能 PR" };
}
function judge(changes, ctx) { return changes.map((c) => ({ ...c, ...judgeOne(c, ctx) })) }

/* G（W116）：src 每個檔，根目錄有同名檔、這個 PR 沒改到、又不是發布產物（sw.js 會蓋版號）→ 要跟 src 逐字相同，不然就是忘了複製。
   PR 改到的由 judgeOne 的 B 判；根目錄沒有的（src 專用）不管。ctx.srcList、ctx.rootHas 一定要有：少了就丟錯（回 2），不當成沒事 */
function staleRoot(changes, ctx) {
  if (typeof ctx.srcList !== "function" || typeof ctx.rootHas !== "function") throw new Error("ctx 少了 srcList／rootHas，沒辦法檢查根目錄有沒有跟上 src");
  const touched = new Set(changes.map((c) => c.path));
  return ctx.srcList().filter((f) => !f.includes("/") && !touched.has(f) && !PRODUCTS.some((r) => r.test(f)) && ctx.rootHas(f) && !ctx.srcSame(f)).sort();
}

/* J（W507）：PR 沒改到根目錄 core.js 也要比（改到的、刪掉的由 judgeOne 判，不重複算）。ctx.coreBad 一定要有：少了就丟錯（回 2），不當成沒事 */
function coreStale(changes, ctx) {
  if (changes.some((c) => c.path === "core.js")) return [];
  if (typeof ctx.coreBad !== "function") throw new Error("ctx 少了 coreBad，沒辦法檢查根目錄 core.js 有沒有從裁判正本重產");
  return ctx.coreBad();
}

/* H（W354）：PR 沒改到 data/preload.json（改到的由 judgeOne 的 E 判，刪掉的由 F 標要確認）也要核對它，回傳對不上的網址。
   ctx.preloadBad 一定要有：少了就丟錯（回 2），不當成沒事 */
function preloadStale(changes, ctx) {
  if (changes.some((c) => c.path === "data/preload.json")) return [];
  if (typeof ctx.preloadBad !== "function") throw new Error("ctx 少了 preloadBad，沒辦法核對沒改到的 data/preload.json");
  return ctx.preloadBad();
}

/* preload.json 每一筆 [網址, 大小, 雜湊前 8 碼, …]：倉庫有那個檔就比大小與 SHA-1 前 8 碼；只在 CDN 就比大小與 CDN 的 SHA-1 前 12 碼開頭 8 碼。回傳對不上的網址 */
function preloadMismatch(pre, info, manifest) {
  const bad = [];
  for (const it of [...((pre && pre.items) || []), ...((pre && pre.big) || [])]) {
    const [u, size, h8] = it, f = String(u).replace(/^\.?\//, ""), loc = info(f), m = manifest[f];
    if (loc) { if (loc.size !== size || (h8 && loc.sha12.slice(0, 8) !== h8)) bad.push(f); continue }
    if (m) { if (m[0] !== size || (h8 && String(m[1]).slice(0, 8) !== h8)) bad.push(f); continue }
    bad.push(f);
  }
  return bad;
}

/* git diff --name-status 的輸出 → [{status, path}]（改名當成刪除＋新增：--no-renames） */
function parseNameStatus(z) {
  const a = z.split("\0").filter((x) => x !== ""), out = [];
  for (let i = 0; i + 1 < a.length; i += 2) out.push({ status: a[i][0], path: a[i + 1] });
  return out;
}

/* 主流程（可注入 git、manifest 取得方式、ctx，自我測試用）：回傳結束代碼 */
async function runReleaseGuard({ base = "origin/main", git, getManifest, makeCtx, log = console.log }) {
  let changes;
  try { changes = parseNameStatus(git("diff", "--name-status", "-z", "--no-renames", `${base}...HEAD`)) }
  catch (e) { log("✘ 讀不到跟 " + base + " 的差異：" + e.message); return 2 }
  /* W354：H 每個發布 PR 都要核對 preload.json，所以一律抓 CDN 清單（以前只有改到 data／engine 才抓） */
  const manifest = await getManifest();
  if (!manifest) { log("△ 抓不到 CDN 的 cdn-manifest.json：沒辦法核對 data／engine 與 data/preload.json（缺驗）"); return 3 }
  const ctx = makeCtx(manifest), R = judge(changes, ctx), bad = R.filter((x) => !x.ok);
  let stale, pstale, cstale;
  try { stale = staleRoot(changes, ctx); pstale = preloadStale(changes, ctx); cstale = coreStale(changes, ctx) } catch (e) { log("✘ " + e.message); return 2 }
  log(`發布 PR 改到 ${R.length} 個檔（比較基準 ${base}）：`);
  for (const x of R) log(`  ${x.ok ? "✔" : "✘"} ${x.status} ${x.path}｜${x.why}`);
  for (const f of stale) log(`  ✘ 沒改 ${f}｜根目錄這份跟 source/xiangqi-lab/src/${f} 不一樣，發布 PR 沒有從 src 複製過來（W116）`);
  if (pstale.length) log(`  ✘ 沒改 data/preload.json｜有 ${pstale.length} 筆跟倉庫的檔或 CDN 清單對不上（例：${pstale.slice(0, 3).join("、")}）：跑 node source/xiangqi-lab/tools/preload-sync.js 補正，再把 data/preload.json 放進發布 PR（W354）`);
  if (cstale.length) log(`  ✘ 沒改 core.js｜${cstale[0]}（W507）`);
  log(bad.length ? `✘ ${bad.length} 個檔對不到來源：發布 PR 只能放發布產物與對得到來源的網站檔` : "✔ 每個改到的檔都對得到來源");
  log(stale.length ? `✘ ${stale.length} 個根目錄檔沒跟上 src：發布時要把 source/xiangqi-lab/src 的同名檔複製到根目錄` : "✔ 根目錄跟 src 同名的檔都跟上了");
  log(pstale.length ? `✘ data/preload.json 有 ${pstale.length} 筆跟素材對不上` : "✔ data/preload.json 每一筆都對得上倉庫的檔或 CDN 清單");
  const coreOk = !cstale.length && !R.some((x) => x.path === "core.js" && !x.ok);   /* 改到 core.js 的由 judgeOne 判，總結也要跟著它（審查第一輪問題 2） */
  log(coreOk ? "✔ 根目錄 core.js 跟從裁判正本產生的一樣" : "✘ 根目錄 core.js 沒有從裁判正本重產");
  return bad.length || stale.length || pstale.length || cstale.length ? 1 : 0;
}

/* I：整組每日殘局網頁跟重產的比。版號 YYYYMMDD-HHMM 的日期就是最後一天；版號讀不懂、工具或資料壞掉都算不符，不當通過 */
function dailyMismatch(root, tool, read) {
  try {
    const m = /^(\d{4})(\d{2})(\d{2})-\d{4}$/.exec(String(JSON.parse(read("release.json")).version)); if (!m) return ["release.json 的版號讀不出日期"];
    return tool.check(tool.build(JSON.parse(read("data/canju/canju-set.json")), JSON.parse(read("data/daily-roster.json")), `${m[1]}-${m[2]}-${m[3]}`), root);
  } catch (e) { return ["重產失敗：" + e.message] }
}

/* 指令列參數：第一個不是 --manifest 也不是它後面那個值的參數當比較基準。
   P3（W507 審查時發現）：原本寫 i !== mi + 1，沒給 --manifest 時 mi＝-1、mi+1＝0，第一個參數（比較基準）永遠被跳過，
   node guard-release-pr.cjs HEAD~1 實際比的是 origin/main */
function parseArgs(args) {
  const mi = args.indexOf("--manifest");
  const man = mi >= 0 ? args[mi + 1] || null : null;
  const base = args.find((x, i) => !x.startsWith("--") && !(mi >= 0 && i === mi + 1)) || "origin/main";
  return { base, man };
}

module.exports = { parseArgs, dailyMismatch, PRODUCTS, judgeOne, judge, staleRoot, coreStale, preloadStale, parseNameStatus, preloadMismatch, runReleaseGuard };
if (require.main !== module) return;

const { base, man: MAN } = parseArgs(process.argv.slice(2));
const git = (...a) => execFileSync("git", ["-c", "core.quotePath=false", ...a], { encoding: "utf8", maxBuffer: 64e6 });
const getManifest = async () => {
  if (MAN) return JSON.parse(fs.readFileSync(MAN, "utf8")).files;
  for (let t = 0; t < 4; t++) {
    if (t) await new Promise((r) => setTimeout(r, 1000 * t));
    try { const r = await fetch(CDN + "cdn-manifest.json?t=" + Date.now()); if (r.ok) return (await r.json()).files } catch (e) { }
  }
  return null;
};
const exists = (f) => fs.existsSync(f), read = (f) => fs.readFileSync(f);
const info = (f) => { if (!exists(f) || !fs.statSync(f).isFile()) return null; const b = read(f); return { size: b.length, sha12: crypto.createHash("sha1").update(b).digest("hex").slice(0, 12) } };
let dailyMemo = null, coreMemo = null;
const makeCtx = (manifest) => ({
  manifest,
  srcHas: (f) => exists("source/xiangqi-lab/src/" + f),
  srcSame: (f) => exists(f) && read(f).equals(read("source/xiangqi-lab/src/" + f)),
  srcList: () => fs.readdirSync("source/xiangqi-lab/src", { withFileTypes: true }).filter((d) => d.isFile()).map((d) => d.name),
  rootHas: (f) => exists(f) && fs.statSync(f).isFile(),
  artHas: (r) => exists("source/xiangqi-db/art/" + r),
  artSame: (r) => exists("data/" + r) && read("data/" + r).equals(read("source/xiangqi-db/art/" + r)),
  info,
  preloadBad: () => { try { return preloadMismatch(JSON.parse(read("data/preload.json").toString("utf8")), info, manifest) } catch (e) { return ["preload.json 讀不到或不是 JSON"] } },
  dailyBad: () => { if (!dailyMemo) { try { dailyMemo = dailyMismatch(".", require(require("path").resolve("source/xiangqi-lab/tools/daily-pages.js")), (f) => read(f).toString("utf8")) } catch (e) { dailyMemo = ["daily-pages.js 載入失敗：" + e.message] } } return dailyMemo },
  coreBad: () => { if (!coreMemo) { try { const g = require("./core-gen.cjs"); coreMemo = g.mismatch(exists("core.js") ? read("core.js").toString("utf8") : null, g.childGenerate(".")) } catch (e) { coreMemo = ["重產失敗：" + e.message] } } return coreMemo },
  evidenceRefs: (name) => exists("data/docs/evidence.md") && read("data/docs/evidence.md").toString("utf8").includes(name),
});
runReleaseGuard({ base, git, getManifest, makeCtx }).then((c) => process.exit(c)).catch((e) => { console.error("✘ " + (e.stack || e)); process.exit(2) });
