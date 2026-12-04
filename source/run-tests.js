#!/usr/bin/env node
// 象棋千秋：重跑自動測試
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
//
// 用法（在倉庫根目錄，需要 Node.js 20 以上；不用裝任何套件、不連網、不開瀏覽器）：
//   node source/run-tests.js                     全部跑一遍，印出每個檔三類（行為／混合／原始碼比對）各幾項、通過幾項
//   node source/run-tests.js test-ruleset.js ... 只跑指定的檔（node --test 的原始輸出）
//
// 測試原本寫在開發者電腦的資料夾配置上（xiangqi-db/、xiangqi-lab/src、xiangqi-lab/tools、xiangqi-lab/site＝這個倉庫的根目錄）。
// 這支會在系統暫存資料夾組出同樣的配置：source/ 底下的檔案複製過去，xiangqi-lab/site 與 xiangqi-db/art/docs
// 用目錄連結指回這個倉庫（只讀用；測試不會寫進倉庫），跑完把暫存資料夾刪掉。
// 千秋盃金鑰測試用的金鑰一律放暫存資料夾（XQ_CUP_KEY_DIR），不會碰你使用者資料夾裡的任何檔。
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const SRC = __dirname, REPO = path.resolve(SRC, "..");
const WS = fs.mkdtempSync(path.join(os.tmpdir(), "xqoss-")), KEYS = fs.mkdtempSync(path.join(os.tmpdir(), "xqoss-key-"));
const links = [];
const link = (target, at) => { fs.mkdirSync(path.dirname(at), { recursive: true }); fs.symlinkSync(target, at, process.platform === "win32" ? "junction" : "dir"); links.push(at) };
/* W69 後續（#251 審查建議 2）：複製 source/ 底下的資料夾時照 .gitignore 過濾，只帶 git 追蹤中、或還沒 git add 但沒被忽略的檔
   （git ls-files --cached --others --exclude-standard）。開發者電腦上被忽略的建置產物、node_modules、Pods、xcuserdata、本機私密檔
   不會進暫存副本，本機跟 CI（乾淨 checkout，本來就沒有這些檔）跑的是同一批檔。
   安全退路：不在 git 倉庫裡（例如下載的公開副本沒有 .git）、沒裝 git、git 失敗、或這個倉庫只是別的倉庫底下的子資料夾（頂層不是 REPO），
   一律照原本整個資料夾全複製，結果跟改之前一樣。 */
const gitKeep = (() => {
  try {
    const g = (...a) => cp.execFileSync("git", ["-C", REPO, ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
    const top = g("rev-parse", "--show-toplevel").trim();
    if (!top || fs.realpathSync(top) !== fs.realpathSync(REPO)) return null;
    const files = g("ls-files", "-z", "--cached", "--others", "--exclude-standard", "--", "source").split("\0").filter(Boolean);
    const keep = new Set();
    for (const f of files) { const p = f.split("/"); for (let i = 1; i <= p.length; i++) keep.add(p.slice(0, i).join("/")) }   // 檔案本身和它上面每一層資料夾
    return keep;
  } catch (e) { return null }
})();
const copyDir = (from, to) => fs.cpSync(from, to, { recursive: true, ...(gitKeep ? { filter: s => gitKeep.has(path.relative(REPO, s).split(path.sep).join("/")) } : {}) });
let code = 0;
try {
  copyDir(path.join(SRC, "xiangqi-db"), path.join(WS, "xiangqi-db"));
  copyDir(path.join(SRC, "xiangqi-lab"), path.join(WS, "xiangqi-lab"));
  fs.copyFileSync(path.join(SRC, "xiangqi-referee.js"), path.join(WS, "xiangqi-referee.js"));
  if (fs.existsSync(path.join(SRC, "xiangqi-android"))) copyDir(path.join(SRC, "xiangqi-android"), path.join(WS, "xiangqi-android"));   /* Android 建置鏈（11/13 第 17 輪起公開） */
  if (fs.existsSync(path.join(SRC, "xiangqi-ios"))) copyDir(path.join(SRC, "xiangqi-ios"), path.join(WS, "xiangqi-ios"));   /* W69 高 7 第 3 步（#62 拆出）：iOS 原生專案在公開倉庫裡，測試照開發者電腦的配置找 xiangqi-ios/，不再當成「公開副本沒有」略過；appstore/ 不在公開倉庫，那幾項仍照缺檔略過（#251 審查建議 1） */
  link(REPO, path.join(WS, "xiangqi-lab", "site"));
  if (fs.existsSync(path.join(REPO, "data", "docs"))) link(path.join(REPO, "data", "docs"), path.join(WS, "xiangqi-db", "art", "docs"));
  const env = { ...process.env, XQ_CUP_KEY_DIR: KEYS, XQ_CUP_LEGACY_DIR: KEYS, XQ_PUBLIC_COPY: "1" };   /* XQ_PUBLIC_COPY：告訴測試這是公開副本（缺只放 CDN、只在開發者電腦的檔就略過）。W69 盤點高 7 第 1 步：先只加這個變數，之後的測試改看它、不再用「有沒有 xiangqi-ios」猜 */
  const T = path.join(WS, "xiangqi-lab", "tools"), files = process.argv.slice(2);
  const r = files.length
    ? cp.spawnSync(process.execPath, ["--test", ...files], { cwd: T, env, stdio: "inherit" })
    : cp.spawnSync(process.execPath, [path.join(T, "testkinds.js")], { cwd: T, env, stdio: "inherit" });
  code = r.status == null ? 1 : r.status;
} finally {
  for (const l of links) { try { fs.unlinkSync(l) } catch (e) { try { fs.rmdirSync(l) } catch (e2) { } } }   // 先拆連結，才不會刪到倉庫本身
  if (!links.some(l => fs.existsSync(l))) fs.rmSync(WS, { recursive: true, force: true });
  fs.rmSync(KEYS, { recursive: true, force: true });
}
process.exit(code);
