// W507（12/19）：根目錄 core.js 是 build-site.js 從 source/xiangqi-referee.js 抄出來的產物，不是手寫檔。
//   以前發布流程沒重產它：根目錄那份從 11/12（261c3fdc）起沒換過，12/12 #741 記譜（G7）、12/18 PA026 長將預警改在裁判正本，合了卻沒上線。
//   這支照 build-site.js「1. core.js」那一段原樣在記憶體產生 core.js（不清空網站、不複製素材），給發布步驟重產、給 guard-release-pr.cjs 比對。
//   build-site.js 那一段的開頭、結尾標記找不到或不只一個就丟錯，不猜。
//   安全：build-site.js 不在 base-guard 的 GUARD 清單（一般 PR 就能改），那一段裡如果有 process.exit(0) 之類，在守門自己的程序裡跑會讓整支守門以 0 結束、什麼都不判
//   （W507 審查第一輪找到）。所以守門一律用 childGenerate 在子程序產生：子程序要結束代碼 0、輸出要有開頭標記和結尾記號，不然算產生失敗。
//   J 仍然信任 build-site.js 那一段抄出來的內容：功能 PR 改到那一段，要看產生的 core.js 有沒有跟著變。
//   自我測試（test-release-guard.cjs）也一律用 childGenerate：在 node --test 的程序裡跑那一段，process.exit(0) 會讓整支測試檔提早以 0 結束（複審問題 1）。
// 用法：node .github/scripts/core-gen.cjs --out core.js     重產根目錄 core.js（發布時跑）
//       node .github/scripts/core-gen.cjs --check core.js   比對（在子程序產生）：一樣回 0，不一樣回 1，產生失敗回 2
//       node .github/scripts/core-gen.cjs --print [--repo <倉庫>]   產生的內容印到標準輸出，最後加一行 TAIL（childGenerate 用）
"use strict";
const fs = require("fs"), path = require("path");
const START = "// ---------- 1. core.js", END = "// ChatGPT：裁判回歸測試只更新 core";

/* repo＝倉庫根目錄；回傳產生的 core.js 全文 */
function generate(repo = ".") {
  const bs = fs.readFileSync(path.join(repo, "source", "xiangqi-lab", "tools", "build-site.js"), "utf8");
  const count = (s) => bs.split(s).length - 1;
  if (count(START) !== 1 || count(END) !== 1) throw new Error("build-site.js 找不到唯一的 core.js 段落標記（開頭 " + count(START) + " 個、結尾 " + count(END) + " 個）");
  const i = bs.indexOf(START), j = bs.indexOf(END);
  if (j <= i) throw new Error("build-site.js 的 core.js 段落結尾在開頭前面");
  const o = {};
  new Function("fs", "path", "ROOT", "o", bs.slice(i, j) + "\n;o.core=core;")(fs, path, path.resolve(repo, "source"), o);
  if (typeof o.core !== "string" || !o.core.includes("var XQCore=")) throw new Error("產生的 core.js 不像 core.js（沒有 var XQCore=）");
  return o.core;
}

/* 在子程序產生：子程序提早結束（不管結束代碼是幾）、印不出結尾記號，都丟錯，不當成一樣 */
const TAIL = "\n//#core-gen-end#\n";
function childGenerate(repo = ".") {
  const r = require("child_process").spawnSync(process.execPath, [__filename, "--print", "--repo", path.resolve(repo)], { encoding: "utf8", maxBuffer: 64e6, timeout: 120000 });   /* 卡住就算失敗（審查複審建議 3） */
  if (r.error) throw new Error("子程序跑不起來：" + r.error.message);
  const out = r.stdout || "";
  if (r.status !== 0 || !out.endsWith(TAIL)) throw new Error("子程序沒有正常產生（結束代碼 " + r.status + "、輸出 " + out.length + " 字" + (r.stderr ? "：" + r.stderr.trim().slice(0, 200) : "") + "）");
  const core = out.slice(0, -TAIL.length);
  if (!core.includes("var XQCore=")) throw new Error("子程序產生的不像 core.js");
  return core;
}

/* 比對：回傳 [] 表示一樣；不一樣回傳一條說明（第幾行起不同） */
function mismatch(have, want) {
  if (have === null || have === undefined) return ["根目錄沒有 core.js"];
  if (have === want) return [];
  const a = have.split("\n"), b = want.split("\n");
  let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++;
  return [`跟從裁判正本產生的不一樣（第 ${k + 1} 行起；根目錄 ${a.length} 行、產生 ${b.length} 行）：跑 node .github/scripts/core-gen.cjs --out core.js`];
}

module.exports = { generate, childGenerate, mismatch, START, END, TAIL };
if (require.main !== module) return;

const args = process.argv.slice(2), oi = args.indexOf("--out"), ci = args.indexOf("--check"), ri = args.indexOf("--repo");
if (args.includes("--print")) {
  try { process.stdout.write(generate(ri >= 0 ? args[ri + 1] : ".") + TAIL) } catch (e) { console.error("✘ 產生 core.js 失敗：" + e.message); process.exitCode = 2 }
  return;
}
try {
  const core = ci >= 0 ? childGenerate(".") : generate(".");
  if (oi >= 0 && args[oi + 1]) { fs.writeFileSync(args[oi + 1], core); console.log("✔ 已從 source/xiangqi-referee.js 重產 " + args[oi + 1]); process.exit(0) }
  if (ci >= 0 && args[ci + 1]) {
    const f = args[ci + 1], bad = mismatch(fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null, core);
    console.log(bad.length ? "✘ " + f + " " + bad[0] : "✔ " + f + " 跟從裁判正本產生的一樣"); process.exit(bad.length ? 1 : 0);
  }
  console.error("用法：node .github/scripts/core-gen.cjs --out core.js｜--check core.js"); process.exit(2);
} catch (e) { console.error("✘ 產生 core.js 失敗：" + e.message); process.exit(2) }
