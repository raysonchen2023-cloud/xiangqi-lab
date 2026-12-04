#!/usr/bin/env node
/* W111（CDN 素材部署自動化）：把手動四步（cdn-deploy --stage → cdn-partial → wrangler → 下載核對）串成一個指令，任何一步不對就停。
   為什麼不是 GitHub Actions 合併時上傳：CDN 的來源是本機 xiangqi-lab/site 的完整素材，大檔、新圖不進公開倉庫，
   Actions 手上沒有這些檔；Cloudflare Pages 每次部署又是整份快照，缺檔就等於把 CDN 上的檔刪掉（11/18 管線事故）。
   發布 PR 的 CI 已經在核對 CDN（.github/scripts/guard-release-pr.cjs 的 D 項：data／engine 要在 cdn-manifest 登記、大小與 SHA-1 對得上），
   這支補的是「上傳那一步」：只帶這次要上的路徑、上傳後逐檔核對、對不上就停，而且不用把 Cloudflare 金鑰放進 GitHub。

   用法（在本機 xiangqi-lab/tools 底下跑，cdn-deploy.js 在同一個資料夾；部署在 xiangqi-lab/cf，不在公開倉庫裡）：
     node xiangqi-lab/tools/cdn-release.js --only "^data/story1/"            組 stage → 只帶符合的路徑 → 上傳 → 等生效 → 逐檔核對 → 寫收據
     node xiangqi-lab/tools/cdn-release.js --only "^data/art/x\.webp$" --dry-run   只列出會帶哪些、換回哪些、先不帶哪些，不上傳
       （--dry-run 一樣會先跑 cdn-deploy.js --stage 重組本機 cf/stage，計畫才會照最新的 site/ 算；只是不改 stage、不上傳。
        改成組到暫存資料夾要把整批素材重抄一次，代價太高，所以不改；stage 裡有別人準備到一半的東西時，先別跑。W344（g））
   其他參數：
     --allow-delete "<正則>"   CDN 有、stage 沒有的檔，符合才准刪（預設一個都不准）
     --max <數字>              這次最多帶幾個檔（預設 300；超過就停，要整批上傳請改用 cdn-deploy.js 並先問）
     --wait <秒>               等 CDN 生效最多幾秒（預設 180）
     --sample <數字>           另外抽查幾個沒帶的檔（預設 5）
     --lab <資料夾>            xiangqi-lab 的位置（預設這支的上一層）
   結束代碼：0 全部核對一致；1 某一步失敗（已上傳的話，收據會寫哪一步、哪些檔不一致）；2 參數錯或還沒上傳就擋下 */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const CDN = "https://xiangqi-cdn.pages.dev/", PROJECT = "xiangqi-cdn", SPLIT_OVER = 20e6;
const sha1 = (b) => crypto.createHash("sha1").update(b).digest("hex");
const enc = (rel) => rel.split("/").map(encodeURIComponent).join("/");
const same = (a, b) => !!a && !!b && a[0] === b[0] && a[1] === b[1];
class Stop extends Error { constructor(msg, code) { super(msg); this.code = code } }

/* 1. 比對 stage 清單和 CDN 清單（純函式，不動檔案）：
   took＝符合 --only、跟 CDN 不同的（帶上）；rev＝不符合、CDN 有舊版的（換回 CDN 版）；del＝不符合、CDN 沒有的新檔（先不帶）；
   gone＝CDN 有、stage 沒有的（會被刪掉）。 */
function plan(stageFiles, cdnFiles, opt) {
  const only = opt.only, allowDel = opt.allowDelete || /^$/, max = opt.max == null ? 300 : opt.max;
  const took = [], rev = [], del = [], gone = [];
  for (const [rel, v] of Object.entries(stageFiles)) {
    const o = cdnFiles[rel];
    if (same(o, v)) continue;
    if (only.test(rel)) { took.push(rel); continue }
    if (!o) { del.push(rel); continue }
    if (v[0] > SPLIT_OVER || o[0] > SPLIT_OVER) throw new Stop("切塊的大檔 " + rel + " 跟 CDN 不同，又不在這次要帶的路徑裡：這支不換回切塊大檔。先把它加進 --only，或確認本機 site/ 那份是不是該上", 2);
    rev.push(rel);
  }
  for (const k of Object.keys(cdnFiles)) if (!stageFiles[k]) { if (!allowDel.test(k)) throw new Stop("CDN 有、stage 沒有（上傳會把它刪掉）：" + k + "。真的要刪就加 --allow-delete", 2); gone.push(k) }
  if (!took.length) throw new Stop("沒有符合 --only 又跟 CDN 不同的檔：沒東西要上。先確認路徑正則、或本機 site/ 有沒有新檔", 2);
  if (took.length > max) throw new Stop("這次要帶 " + took.length + " 個檔，超過上限 " + max + "：整批上傳請改用 cdn-deploy.js，並先問開發者", 2);
  return { took: took.sort(), rev: rev.sort(), del: del.sort(), gone: gone.sort() };
}

/* 2. 照計畫改 stage：rev 換回 CDN 版（下載後核對它自己的清單），del 從 stage 拿掉（切塊大檔連 parts.json、每一塊一起拿掉），清單一起改 */
async function applyPlan(ST, man, cdnFiles, P, D) {
  for (const rel of P.rev) {
    const o = cdnFiles[rel], r = await D.fetch(CDN + enc(rel) + "?t=" + D.now());
    if (!r.ok) throw new Stop("換回 CDN 版時下載失敗（" + r.status + "）：" + rel, 2);
    const b = Buffer.from(await r.arrayBuffer());
    if (b.length !== o[0] || sha1(b).slice(0, 12) !== o[1]) throw new Stop("CDN 上的 " + rel + " 跟它自己的清單對不上，不敢拿它換回", 2);
    fs.writeFileSync(path.join(ST, rel), b); man.files[rel] = o;
  }
  for (const rel of P.del) {
    const v = man.files[rel];
    if (v[0] > SPLIT_OVER) {
      const pj = path.join(ST, rel + ".parts.json"), J = JSON.parse(fs.readFileSync(pj, "utf8"));
      for (const p of J.parts) fs.rmSync(path.join(ST, path.posix.dirname(rel), p.f), { force: true });
      fs.rmSync(pj, { force: true });
    } else fs.rmSync(path.join(ST, rel), { force: true });
    delete man.files[rel];
  }
  for (const k of P.gone) delete man.files[k];
  man.n = Object.keys(man.files).length;
  fs.writeFileSync(path.join(ST, "cdn-manifest.json"), JSON.stringify(man));
}

/* 3. 下載一個檔（切塊的照 parts.json 接回），回傳內容 */
async function getCdn(rel, size, D) {
  if (size <= SPLIT_OVER) { const r = await D.fetch(CDN + enc(rel) + "?t=" + D.now()); if (!r.ok) throw new Error(r.status + " " + rel); return Buffer.from(await r.arrayBuffer()) }
  const r = await D.fetch(CDN + enc(rel) + ".parts.json?t=" + D.now()); if (!r.ok) throw new Error(r.status + " " + rel + ".parts.json");
  const J = await r.json(), bs = [];
  for (const p of J.parts) { const q = await D.fetch(CDN + enc(path.posix.dirname(rel) + "/" + p.f) + "?t=" + D.now()); if (!q.ok) throw new Error(q.status + " " + p.f); const b = Buffer.from(await q.arrayBuffer()); if (b.length !== p.size) throw new Error("塊大小不符 " + p.f); bs.push(b) }
  return Buffer.concat(bs);
}

const readManifest = async (D) => { const r = await D.fetch(CDN + "cdn-manifest.json?t=" + D.now()); if (!r.ok) throw new Error("抓不到 CDN 的 cdn-manifest.json（" + r.status + "）"); return (await r.json()).files };

async function run(opt, D) {
  const LAB = opt.lab, ST = path.join(LAB, "cf", "stage"), rec = { tool: "cdn-release.js", only: String(opt.only), start: new Date(D.now()).toISOString(), steps: [] };
  const step = (s, ok, x) => { rec.steps.push(Object.assign({ step: s, ok }, x || {})); D.log((ok ? "✔ " : "✘ ") + s + (x && x.note ? "：" + x.note : "")) };
  const receipt = () => { const d = path.join(LAB, "cf", "receipts"); fs.mkdirSync(d, { recursive: true }); rec.end = new Date(D.now()).toISOString();
    const f = path.join(d, "cdn-release-" + rec.start.replace(/[:.]/g, "-") + ".json"); fs.writeFileSync(f, JSON.stringify(rec, null, 1)); D.log("收據：" + f); return f };
  /* ① 組 stage */
  const deployTool = path.join(LAB, "tools", "cdn-deploy.js");
  if (!fs.existsSync(deployTool)) throw new Stop("找不到 " + deployTool + "：這支要在本機 xiangqi-lab/tools 底下跑（cdn-deploy.js 在那裡）", 2);
  const s = D.spawn(process.execPath, [deployTool, "--stage"], { cwd: LAB });
  if (s.status !== 0) throw new Stop("cdn-deploy.js --stage 失敗（" + s.status + "）", 2);
  step("組 stage", true);
  /* ② 只帶指定路徑 */
  const man = JSON.parse(fs.readFileSync(path.join(ST, "cdn-manifest.json"), "utf8")), before = await readManifest(D);
  const P = plan(man.files, before, opt);
  rec.plan = { took: P.took, rev: P.rev, del: P.del, gone: P.gone };
  D.log("帶上 CDN（" + P.took.length + "）：\n  " + P.took.join("\n  "));
  D.log("換回 CDN 現有版本（" + P.rev.length + "）：" + (P.rev.join("、") || "沒有"));
  D.log("先不帶的新檔（" + P.del.length + "）：" + (P.del.join("、") || "沒有"));
  if (P.gone.length) D.log("會從 CDN 刪掉（--allow-delete 放行）：" + P.gone.join("、"));
  if (opt.dryRun) { step("只列計畫（--dry-run），沒上傳；本機 cf/stage 已照最新 site/ 重組過", true); return { code: 0, rec } }
  await applyPlan(ST, man, before, P, D);
  const want = man.files;
  step("stage 只留這次要帶的改動", true, { note: "帶 " + P.took.length + "、換回 " + P.rev.length + "、先不帶 " + P.del.length });
  /* ③ 上傳 */
  const u = D.spawn(process.platform === "win32" ? "npx.cmd" : "npx", ["wrangler", "pages", "deploy", "stage", "--project-name", PROJECT, "--branch", "main", "--commit-dirty=true"], { cwd: path.join(LAB, "cf"), shell: process.platform === "win32" });
  if (u.status !== 0) { step("wrangler 上傳", false, { note: "結束代碼 " + u.status }); receipt(); return { code: 1, rec } }
  step("wrangler 上傳", true);
  /* ④ 等 CDN 清單換成這次的（每一筆都一樣才算生效） */
  const t0 = D.now(); let after = null, diff = [];
  for (;;) {
    try { after = await readManifest(D) } catch (e) { after = null }
    diff = after ? Object.keys(Object.assign({}, want, after)).filter((k) => !same(want[k], after[k])) : ["（抓不到清單）"];
    if (!diff.length) break;
    if (D.now() - t0 >= (opt.wait == null ? 180 : opt.wait) * 1000) { step("等 CDN 生效", false, { note: "清單還有 " + diff.length + " 筆跟這次的不同：" + diff.slice(0, 10).join("、") }); rec.manifestDiff = diff; receipt(); return { code: 1, rec } }
    await D.sleep(5000);
  }
  step("CDN 清單已換成這次的", true);
  /* ⑤ 帶上的檔逐一下載核對；另外抽查沒帶的 */
  const others = Object.keys(want).filter((k) => !P.took.includes(k)), pick = [];
  for (let i = 0; i < Math.min(opt.sample == null ? 5 : opt.sample, others.length); i++) pick.push(others[Math.floor(D.random() * others.length)]);
  const bad = [];
  rec.checked = [];
  for (const rel of [...P.took, ...new Set(pick)]) {
    let ok = false, got = null;
    try { const b = await getCdn(rel, want[rel][0], D); got = [b.length, sha1(b).slice(0, 12)]; ok = same(got, want[rel]) } catch (e) { got = String(e.message) }
    rec.checked.push({ rel, want: want[rel], got, ok, took: P.took.includes(rel) });
    if (!ok) bad.push(rel);
  }
  if (bad.length) { step("下載核對", false, { note: bad.length + " 個檔跟清單不同：" + bad.slice(0, 10).join("、") }); receipt(); return { code: 1, rec } }
  step("下載核對", true, { note: "帶上的 " + P.took.length + " 個＋抽查 " + new Set(pick).size + " 個，大小與 sha1 都一致" });
  rec.receipt = receipt();
  return { code: 0, rec };
}

function parseArgs(argv) {
  const get = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : undefined };
  const only = get("--only");
  if (!only) throw new Stop("要給 --only \"<路徑正則>\"：只帶這次要上的檔（例如 \"^data/story1/\"）", 2);
  const num = (k) => { const v = get(k); if (v == null) return undefined; if (!/^\d+$/.test(v)) throw new Stop(k + " 要是數字", 2); return +v };
  return { only: new RegExp(only), allowDelete: get("--allow-delete") ? new RegExp(get("--allow-delete")) : undefined, max: num("--max"), wait: num("--wait"), sample: num("--sample"),
    dryRun: argv.includes("--dry-run"), lab: path.resolve(get("--lab") || path.join(__dirname, "..")) };
}

const DEPS = { fetch: (...a) => fetch(...a), spawn: (c, a, o) => cp.spawnSync(c, a, Object.assign({ stdio: "inherit" }, o)), now: () => Date.now(), sleep: (ms) => new Promise((r) => setTimeout(r, ms)), random: Math.random, log: (s) => console.log(s) };
module.exports = { plan, applyPlan, run, parseArgs, Stop, SPLIT_OVER, CDN };
if (require.main === module) {
  (async () => { const r = await run(parseArgs(process.argv.slice(2)), DEPS); process.exitCode = r.code })()
    .catch((e) => { console.error("✘ " + e.message); process.exitCode = e instanceof Stop ? e.code : 1 });
}
