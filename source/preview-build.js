#!/usr/bin/env node
// 象棋千秋：Cloudflare PR 預覽的建置步驟（W43，2026-11-21）
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
//
// 每個 PR 由 Cloudflare Pages 專案 xiangqi-pr-preview 自動部署一份預覽。原本建置指令寫在 Cloudflare 設定頁，不在倉庫、改了也不經審查；
// 搬到這裡後，設定頁只呼叫 `node source/preview-build.js`，要改步驟就走 PR。
//   0. 把 source/xiangqi-lab/src/ 裡跟根目錄同名的檔複製到根目錄（W238，11/29）：根目錄的 park3d.js、net.js 這些到發布 PR 才會從 src 同步，
//      功能 PR 的預覽原本載的是舊版，PR 改的 src 看不到（#288 量到的「沒擋」其實是舊程式）。sw.js 不在這一步複製：src 那份的版號是 __VERSION__ 佔位字，改由 0b 處理
//   0b. （W304，12/2）把 src 的 sw.js 蓋上 release.json 的版號後放到根目錄，改 sw.js 的功能 PR 在預覽站才看得到
//   1. 用原始碼組出 index.html（source/check-build.js --out index.html），功能 PR 只改 source/，要組過才看得到改動
//   2. 把 __BUILD__ 換成 release.json 的版號：要跟 sw.js 的 VERSION 一致，不然網頁會以為有新版、跳更新提示
//   3. 刪掉超過 25 MB 的檔（Pages 單檔上限；目前只有 engine/pikafish.nnue 48.4 MB，網頁改從 CDN 切塊拿）
//   4. 寫 404.html：Pages 沒有它時，找不到的檔會回首頁（HTTP 200），CDN 失敗時的備援會拿到一頁 HTML
// 用法（在倉庫根目錄）：node source/preview-build.js            Cloudflare 建置時跑這個
//                       node source/preview-build.js --root <資料夾> --skip-build [--limit <位元組>]   只做 2～4，不做 0、1（自我測試用；--limit 換大檔門檻）
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process");
const LIMIT = 25 * 1024 * 1024;

/* 把組出來的 index.html 裡的 __BUILD__ 換成版號；找不到或版號格式不對就停，不要部署一份版號錯的預覽 */
function stampBuild(html, version) {
  if (!/^\d{8}-\d{4}[0-9a-z-]*$/.test(String(version || ""))) throw new Error("release.json 的版號不對：" + version);
  if (!html.includes('window.XQ_BUILD="__BUILD__"')) throw new Error("index.html 裡找不到 window.XQ_BUILD=\"__BUILD__\"");
  return html.replace('window.XQ_BUILD="__BUILD__"', `window.XQ_BUILD="${version}"`);
}

/* 找出超過上限的檔（不進 .git、node_modules） */
function bigFiles(root, limit = LIMIT) {
  const out = [];
  (function walk(d) {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      if (e.name === ".git" || e.name === "node_modules") continue;
      const f = path.join(d, e.name);
      if (e.isDirectory()) walk(f); else if (fs.statSync(f).size > limit) out.push(path.relative(root, f).split(path.sep).join("/"));
    }
  })(root);
  return out.sort();
}

/* W238：src 裡跟根目錄同名、內容不同的檔，複製到根目錄（預覽才看得到功能 PR 改的 src）；回傳複製了哪些。sw.js 不碰（版號佔位字） */
const SYNC_SKIP = new Set(["sw.js"]);
function syncSrc(root) {
  const src = path.join(root, "source", "xiangqi-lab", "src"), out = [];
  if (!fs.existsSync(src)) throw new Error("找不到 source/xiangqi-lab/src");
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (!e.isFile() || SYNC_SKIP.has(e.name)) continue;
    const a = path.join(src, e.name), b = path.join(root, e.name);
    if (!fs.existsSync(b) || !fs.statSync(b).isFile()) continue;   /* 只同步根目錄本來就有的檔，不在預覽多放東西 */
    const x = fs.readFileSync(a);
    if (!x.equals(fs.readFileSync(b))) { fs.writeFileSync(b, x); out.push(e.name) }
  }
  return out.sort();
}

/* W304（12/2）：src 的 sw.js 蓋上版號後放到根目錄（版號佔位字換成 release.json 的版號，跟 build-site.js 發布時的做法一樣）。
   功能 PR 只能改 source/，根目錄 sw.js 要到發布 PR 才同步；不這樣做，預覽站跑的永遠是 main 上一版的 sw.js，改 sw.js 的 PR（例如 W304 預覽站不再先問 CDN）在預覽站看不到。
   佔位字要剛好一個，不然就停（不部署一份版號錯的 sw.js）。回傳有沒有改到根目錄的 sw.js */
function syncSw(root, version) {
  const src = path.join(root, "source", "xiangqi-lab", "src", "sw.js"), dst = path.join(root, "sw.js");
  const s = fs.readFileSync(src, "utf8"), PH = 'const VERSION="__VERSION__";';
  if (s.split(PH).length !== 2) throw new Error("source/xiangqi-lab/src/sw.js 找不到（或不只一個）" + PH);
  if (!/^\d{8}-\d{4}[0-9a-z-]*$/.test(String(version || ""))) throw new Error("release.json 的版號不對：" + version);
  const out = s.replace(PH, `const VERSION="${version}";`);
  if (fs.existsSync(dst) && fs.readFileSync(dst, "utf8") === out) return false;
  fs.writeFileSync(dst, out);
  return true;
}

function main() {
  const i = process.argv.indexOf("--root"), root = path.resolve(i > 0 ? process.argv[i + 1] : path.join(__dirname, ".."));
  let synced = null, swSynced = false;
  const version = JSON.parse(fs.readFileSync(path.join(root, "release.json"), "utf8")).version;
  if (!process.argv.includes("--skip-build")) {
    synced = syncSrc(root);   /* 第 0 步：跟第 1 步一樣只在完整建置時做；--skip-build（自我測試用）照舊只做 2～4 */
    swSynced = syncSw(root, version);   /* 第 0b 步（W304）：src 的 sw.js 蓋版號後放到根目錄 */
    cp.execFileSync(process.execPath, [path.join(root, "source", "check-build.js"), "--out", "index.html"], { cwd: root, stdio: "inherit" });
  }
  const ix = path.join(root, "index.html");
  fs.writeFileSync(ix, stampBuild(fs.readFileSync(ix, "utf8"), version));
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8"), m = sw.match(/VERSION="([^"]+)"/);
  if (!m || m[1] !== version) throw new Error(`sw.js 的 VERSION（${m && m[1]}）跟 release.json（${version}）不一致`);
  const li = process.argv.indexOf("--limit"), limit = li > 0 ? Number(process.argv[li + 1]) : LIMIT;
  if (!(limit > 0)) throw new Error("--limit 要是正數");
  const big = bigFiles(root, limit);
  for (const f of big) fs.rmSync(path.join(root, f));
  fs.writeFileSync(path.join(root, "404.html"), "Not found\n");
  console.log(`預覽建置好了：版號 ${version}；${swSynced ? "sw.js 換成 src 那份（蓋上版號）；" : ""}${synced ? "從 src 同步到根目錄 " + (synced.length ? synced.join("、") : "（都一樣）") + "；" : ""}刪掉超過 25 MB 的檔 ${big.length ? big.join("、") : "（沒有）"}；寫了 404.html`);
}
module.exports = { stampBuild, bigFiles, syncSrc, syncSw, SYNC_SKIP, LIMIT };
if (require.main === module) { try { main() } catch (e) { console.error("✘ " + e.message); process.exit(1) } }
