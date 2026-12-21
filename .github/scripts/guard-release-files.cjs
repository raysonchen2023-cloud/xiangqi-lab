// 功能 PR 的發布產物守門（W36 第二輪審查 1，iMac Claude 2）：
//   GitHub Pages 從 main 根目錄直接發布，功能 PR 若改到網站檔（index.html、sw.js、release.json、data/、engine/、根目錄的 js…），
//   合併就等於上線，繞過發布 PR。功能模式又會先用原始碼組出 index.html，蓋掉 PR 自己改的 index.html，檢查看不出來。
//   所以功能 PR 只准改 source/、.github/、releases/；其他路徑（含刪除、改名）一律擋下，要改請走 release/ 分支的發布 PR。
//   例外只有根目錄的 AGENTS.md 這一個固定檔名（W70，開發者 2026-11-23 選「照根本解法改」）：它是給審查者（ChatGPT Codex）的規則，
//   不是網站程式；Codex 只讀改動檔案往上找到的 AGENTS.md，放根目錄發布 PR 才讀得到。大小寫、子資料夾、其他副檔名都不算。
//   第二個例外是根目錄的 LICENSE-ASSETS.md（W274，開發者 2026-12-02 選單選「守門放行這一個檔」）：素材授權與作者標示的說明，
//   不是網站程式；發布 PR 守門（guard-release-pr.cjs）只收發布產物、不收它，以前兩個守門都不收，CC BY 素材的作者標示補不進去。
//   一樣只准根目錄這一個固定檔名，大小寫、子資料夾、其他副檔名都不算。
//   第三個例外是根目錄的 CONTRIBUTING.md（W39，2026-12-04）：給貢獻者看的流程說明，不是網站程式；跟 LICENSE-ASSETS.md 一樣，
//   發布 PR 守門只收發布產物、不收它，兩個守門都不收就改不了（12/04 發布 PR #468 帶它被擋）。一樣只准根目錄這一個固定檔名。
//   第四個例外是根目錄的 README.md（下載量 PDCA v4，開發者 2026-12-10 選單選「只放行這一個檔」）：GitHub 首頁的說明，不是網站程式；
//   發布 PR 守門一樣不收它，兩個守門都不收就改不了（12/10 #667 帶它被擋）。只准根目錄這一個固定檔名。
//   第五個例外是根目錄的 NOTICE.md（12/11 文字盤查，開發者 2026-12-11 選單選「守門放行 NOTICE.md」）：第三方元件與素材的授權聲明，不是網站程式；
//   發布 PR 守門一樣不收它，兩個守門都不收就改不了（12/11 要改第 6、49 行過時的 data/voice）。只准根目錄這一個固定檔名。
//   第六個例外是 licenses/README.md（12/21，開發者 hspass 期間照推薦放行，前例同上五個）：第三方授權全文資料夾的索引表，不是網站程式；
//   發布 PR 守門一樣不收它，兩個守門都不收就改不了（12/21 #865 功能 PR 帶它被這支擋，#869 發布 PR 帶它又被 guard-release-pr 擋；要補 meshoptimizer 那一行）。
//   只准 licenses/ 底下這一個固定檔名，大小寫、副檔名、放到別的資料夾、licenses/ 底下其他檔（授權全文）都不算。
//   上面六個說明檔，功能 PR 可以改、不能刪（W344（a），2026-12-04 #469 審查不擋的建議）：刪掉 LICENSE-ASSETS.md 就沒有素材授權與作者標示、
//   刪掉 AGENTS.md 審查者就沒有規則、刪掉 CONTRIBUTING.md 貢獻者就看不到流程、刪掉 README.md 首頁就沒有授權說明、刪掉 NOTICE.md 就沒有第三方授權聲明、
//   刪掉 licenses/README.md 授權全文就沒有索引，原本 ALLOW 只看路徑、刪除也會過。改名搬走（--no-renames 算成刪除）一樣擋。
// 用法：node .github/scripts/guard-release-files.cjs [比較基準，預設 origin/main]
"use strict";
const { execFileSync } = require("child_process");
const base = process.argv[2] || "origin/main";
const ALLOW = /^(?:(?:source|\.github|releases)\/|AGENTS\.md$|LICENSE-ASSETS\.md$|CONTRIBUTING\.md$|README\.md$|NOTICE\.md$|licenses\/README\.md$)/;
const KEEP = ["AGENTS.md", "LICENSE-ASSETS.md", "CONTRIBUTING.md", "README.md", "NOTICE.md", "licenses/README.md"];
const diff = (...more) => execFileSync("git", ["-c", "core.quotePath=false", "diff", "--name-only", "-z", "--no-renames", ...more, `${base}...HEAD`])
  .toString().split("\0").filter(Boolean);
const files = diff();
const bad = files.filter(f => !ALLOW.test(f));
const gone = diff("--diff-filter=D").filter(f => KEEP.includes(f));
console.log(`本 PR 改到 ${files.length} 個檔（比較基準 ${base}；改名算成刪除＋新增，兩個路徑都檢查）`);
if (bad.length) console.log("✘ 功能 PR 只能改 source/、.github/、releases/（加上根目錄的 AGENTS.md、LICENSE-ASSETS.md、CONTRIBUTING.md、README.md、NOTICE.md 和 licenses/README.md）。下列是會直接上線的網站檔，請改走 release/ 分支的發布 PR：\n  " + bad.join("\n  "));
if (gone.length) console.log("✘ 根目錄的 AGENTS.md、LICENSE-ASSETS.md、CONTRIBUTING.md、README.md、NOTICE.md 和 licenses/README.md 只能改、不能刪或改名搬走。下列被刪掉了：\n  " + gone.join("\n  "));
if (bad.length || gone.length) process.exit(1);
console.log("✔ 沒有動到會直接上線的網站檔");
