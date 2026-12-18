// W507（12/19）：根目錄 core.js 是 build-site.js 從 source/xiangqi-referee.js 抄出來的產物，不是手寫檔。
//   以前發布流程沒重產它：根目錄那份從 11/12（261c3fdc）起沒換過，12/12 #741 記譜（G7）、12/18 PA026 長將預警改在裁判正本，合了卻沒上線。
//   這支照 build-site.js「1. core.js」那一段原樣在記憶體產生 core.js（不清空網站、不複製素材），給發布步驟重產、給 guard-release-pr.cjs 比對。
//   build-site.js 那一段的開頭、結尾標記找不到或不只一個就丟錯，不猜。
// 用法：node .github/scripts/core-gen.cjs --out core.js     重產根目錄 core.js（發布時跑）
//       node .github/scripts/core-gen.cjs --check core.js   比對：一樣回 0，不一樣回 1，產生失敗回 2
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

/* 比對：回傳 [] 表示一樣；不一樣回傳一條說明（第幾行起不同） */
function mismatch(have, want) {
  if (have === null || have === undefined) return ["根目錄沒有 core.js"];
  if (have === want) return [];
  const a = have.split("\n"), b = want.split("\n");
  let k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++;
  return [`跟從裁判正本產生的不一樣（第 ${k + 1} 行起；根目錄 ${a.length} 行、產生 ${b.length} 行）：跑 node .github/scripts/core-gen.cjs --out core.js`];
}

module.exports = { generate, mismatch, START, END };
if (require.main !== module) return;

const args = process.argv.slice(2), oi = args.indexOf("--out"), ci = args.indexOf("--check");
try {
  const core = generate(".");
  if (oi >= 0 && args[oi + 1]) { fs.writeFileSync(args[oi + 1], core); console.log("✔ 已從 source/xiangqi-referee.js 重產 " + args[oi + 1]); process.exit(0) }
  if (ci >= 0 && args[ci + 1]) {
    const f = args[ci + 1], bad = mismatch(fs.existsSync(f) ? fs.readFileSync(f, "utf8") : null, core);
    console.log(bad.length ? "✘ " + f + " " + bad[0] : "✔ " + f + " 跟從裁判正本產生的一樣"); process.exit(bad.length ? 1 : 0);
  }
  console.error("用法：node .github/scripts/core-gen.cjs --out core.js｜--check core.js"); process.exit(2);
} catch (e) { console.error("✘ 產生 core.js 失敗：" + e.message); process.exit(2) }
