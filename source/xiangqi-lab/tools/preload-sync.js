#!/usr/bin/env node
// 象棋千秋：data/preload.json 跟素材對齊（W354，2026-12-07）
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
//
// 為什麼：功能 PR 換了 CDN 上的圖（例如 W299 #497、W351 #499 換插圖），或發布 PR 改了倉庫的 data 檔（#468 的 canju-set.json），
//   data/preload.json 記的大小與內容指紋沒跟著改。手機靠這個指紋判斷要不要重新下載，對不上就會一直用舊圖、或每次都重抓。
//   發布 PR 的產物守門（.github/scripts/guard-release-pr.cjs 的 E、H）會擋，但只會說「對不上」；這支照同一套規則把它補正。
// 規則（跟守門的 preloadMismatch 一樣）：preload 每一筆 [網址, 大小, 指紋前 8 碼, …]
//   倉庫有那個檔 → 大小、SHA-1 前 8 碼以倉庫的檔為準；
//   倉庫沒有、CDN 的 cdn-manifest.json 有登記 → 以 CDN 清單的大小與 SHA-1 前 12 碼的前 8 碼為準；
//   兩邊都沒有 → 不刪、不猜，列出來，結束代碼 1（要人看：檔案是不是被刪了、還是忘了上 CDN）。
//   第四格以後（層級等）不動；原本沒有指紋（空字串）的只補大小。不新增項目（新檔要照 preload-list.js 的分層規則，由組版產生）。
// 用法：
//   node source/xiangqi-lab/tools/preload-sync.js                 補正並寫回 data/preload.json（在公開倉庫根目錄跑）
//   node source/xiangqi-lab/tools/preload-sync.js --check         只檢查不寫，有要改的就結束代碼 1
//   其他：--root <倉庫根目錄>（預設目前目錄）  --manifest <cdn-manifest.json>（不連網，用本機那份）
// 結束代碼：0＝都對得上（或已補正）；1＝--check 時有要改的、或有兩邊都找不到的；2＝用法或讀檔錯誤；3＝抓不到 CDN 清單（缺驗）
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const CDN = "https://xiangqi-cdn.pages.dev/";

/* 算一份 preload 要怎麼改：info(f) 回 {size, sha12} 或 null（倉庫沒有）；manifest[f]＝[大小, SHA-1 前 12 碼]。
   回傳 {fixed: [{f, from:[大小,指紋], to:[大小,指紋]}], missing: [f], pre: 改好的新物件（不動原本那份）} */
function planSync(pre, info, manifest) {
  const out = JSON.parse(JSON.stringify(pre || {})), fixed = [], missing = [];
  for (const key of ["items", "big"]) {
    for (const it of out[key] || []) {
      const f = String(it[0]).replace(/^\.?\//, ""), loc = info(f), m = (manifest || {})[f];
      const want = loc ? [loc.size, loc.sha12.slice(0, 8)] : m ? [m[0], String(m[1]).slice(0, 8)] : null;
      if (!want) { missing.push(f); continue }
      const h = it[2] ? want[1] : it[2];   /* 原本沒有指紋的不補指紋，跟守門「沒有指紋就只比大小」一致 */
      if (it[1] !== want[0] || it[2] !== h) { fixed.push({ f, from: [it[1], it[2]], to: [want[0], h] }); it[1] = want[0]; it[2] = h }
    }
  }
  /* 改了就照 preload-list.js 的算法重算：v（清單版本，手機靠它知道清單換了；只看網址、大小、指紋）、bytes（總大小）、first0（首批大小）；n 是項數，不變 */
  if (fixed.length && Array.isArray(out.items)) {
    const ph = crypto.createHash("sha1");
    for (const [u, s, x] of out.items) ph.update(u + ":" + s + ":" + x + ";");
    out.v = ph.digest("hex").slice(0, 10);
    out.bytes = out.items.reduce((t, x) => t + x[1], 0);
    out.first0 = out.items.filter((x) => x[3] === 0).reduce((t, x) => t + x[1], 0);
  }
  return { fixed, missing, pre: out };
}

async function fetchManifest() {
  for (let t = 0; t < 4; t++) {
    if (t) await new Promise((r) => setTimeout(r, 1000 * t));
    try { const r = await fetch(CDN + "cdn-manifest.json?t=" + Date.now()); if (r.ok) return (await r.json()).files } catch (e) { }
  }
  return null;
}

async function main(argv, log = console.log) {
  const opt = (k) => { const i = argv.indexOf(k); return i >= 0 ? argv[i + 1] : null };
  const root = path.resolve(opt("--root") || "."), check = argv.includes("--check"), mf = opt("--manifest");
  const P = path.join(root, "data", "preload.json");
  let raw, pre;
  try { raw = fs.readFileSync(P, "utf8"); pre = JSON.parse(raw) } catch (e) { log("✘ 讀不到 " + P + "：" + e.message); return 2 }
  let manifest;
  try { manifest = mf ? JSON.parse(fs.readFileSync(mf, "utf8")).files : await fetchManifest() } catch (e) { log("✘ 讀不到 CDN 清單 " + mf + "：" + e.message); return 2 }
  if (!manifest) { log("△ 抓不到 CDN 的 cdn-manifest.json：沒辦法核對（缺驗）"); return 3 }
  const info = (f) => {
    const p = path.join(root, f);
    if (!fs.existsSync(p) || !fs.statSync(p).isFile()) return null;
    const b = fs.readFileSync(p);
    return { size: b.length, sha12: crypto.createHash("sha1").update(b).digest("hex").slice(0, 12) };
  };
  const R = planSync(pre, info, manifest);
  for (const x of R.fixed) log(`  ${check ? "✘" : "✔ 補正"} ${x.f}｜preload 記 ${x.from[0]}／${x.from[1] || "（無指紋）"}，實際 ${x.to[0]}／${x.to[1] || "（無指紋）"}`);
  for (const f of R.missing) log(`  ✘ ${f}｜倉庫沒有這個檔，CDN 清單也沒登記：不刪不猜，請確認是刪了還是忘了上 CDN`);
  if (R.fixed.length && !check) {
    fs.writeFileSync(P, JSON.stringify(R.pre) + (raw.endsWith("\n") ? "\n" : ""));
    log(`✔ 已補正 ${R.fixed.length} 筆，寫回 data/preload.json（發布 PR 要一起帶這個檔）`);
  }
  if (!R.fixed.length) log("✔ preload.json 每一筆的大小與指紋都對得上倉庫的檔或 CDN 清單");
  else if (check) log(`✘ preload.json 有 ${R.fixed.length} 筆跟素材對不上：跑 node source/xiangqi-lab/tools/preload-sync.js 補正`);
  if (R.missing.length) log(`✘ ${R.missing.length} 筆兩邊都找不到`);
  return (check && R.fixed.length) || R.missing.length ? 1 : 0;
}

module.exports = { planSync, main };
if (require.main === module) main(process.argv.slice(2)).then((c) => process.exit(c)).catch((e) => { console.error("✘ " + (e.stack || e)); process.exit(2) });
