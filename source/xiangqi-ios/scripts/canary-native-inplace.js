#!/usr/bin/env node
/* W221（#262 第五輪審查問題 6，開發者 11/28 選「另開工單」）：原地金絲雀——check-native 認不出自己在被測試
   問題：canary-native.js 一律在 $TMPDIR 底下 xq-canary-native- 開頭的副本上跑，改過的 check-native.js 可以看路徑（或環境）分辨
     「現在是金絲雀」和「現在是正式檢查」，金絲雀時照常抓、正式時放行，金絲雀永遠綠。
   做法：在真正的工作區（CI 就是 checkout 那一份）原地做壞樣本，跟正式檢查在「同一個 shell 迴圈、同一行指令、同一組環境」裡跑：
     - plan：記下乾淨狀態（壞樣本會碰到的檔，內容逐位元存到工作區外的 state 資料夾），印出這一輪的順序：
       433 種壞樣本＋3 次 @clean（乾淨檢查），用密碼學亂數洗牌；順序只印到 stdout 給 shell 放在變數裡，不寫成檔，check-native 讀不到「現在第幾個」。
     - apply <kind>：在工作區原地套用 canary-native.js 的 KINDS[kind].break（@clean 什麼都不做）。
     - judge <kind> <結束代碼>：check-native 的輸出從 stdin 讀；@clean 要結束代碼 0，壞樣本要 1 而且 ✘ 那一行有 expect 的字。印一行 JSON。
     - restore：把工作區逐位元還原成乾淨狀態（改過的寫回、多出來的檔刪掉、多出來的資料夾刪掉），再核對一次，對不上就結束代碼 2。
     - final：從 stdin 讀所有 judge 的 JSON，對照 plan 的順序算結果、寫收據。
   這樣改過的 check-native 要在「乾淨的回 0、壞的回 1」之間分辨，只能看檔案內容本身——那正是它該判斷的東西。
   canary-native.js 不動（它有整支雜湊鎖，KINDS 照原樣借用）。
   用法：在倉庫根目錄跑 bash source/xiangqi-ios/scripts/canary-native-inplace.sh [--out 收據.json]（迴圈寫在那支）。
   結束代碼（final）：0 三次乾淨的都過、每個壞樣本都被抓到；1 乾淨的沒過（工作區本身沒過 check-native，跟正式檢查失敗一樣）；
     4 有壞樣本沒被抓到（check-native 失靈）；2 測試不成立（做壞樣本失敗、還原對不上、參數錯、順序對不上） */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const { KINDS, toolSha } = require("./canary-native.js");
const IOS = path.join(__dirname, ".."), REPO = path.join(IOS, "..", "..");
const WEBFILES = ["source/xiangqi-db/m/07gc-native.js", "source/xiangqi-db/m/01-board.js"];
const CLEAN = "@clean", N_CLEAN = 3;
const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");

/* 壞樣本會碰到的範圍：source/xiangqi-ios（跳過 Pods、DerivedData、build、ios/App/App/public；node_modules 只看 capFake 寫的 Capacitor 那一層）＋兩支網頁檔。
   回 { files: {相對倉庫根目錄的路徑: Buffer}, dirs: Set(資料夾相對路徑) } */
const SKIP = /^(Pods|DerivedData|build)$/;
const CAPDIR = "node_modules/@capacitor/ios/Capacitor/Capacitor";
function scan() {
  const files = {}, dirs = new Set();
  const rel = (p) => path.relative(REPO, p).split(path.sep).join("/");
  (function walk(abs, sub) {
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const s = sub ? sub + "/" + e.name : e.name, p = path.join(abs, e.name);
      if (e.isSymbolicLink()) { files[rel(p)] = Buffer.from("@link:" + fs.readlinkSync(p)); continue }
      if (e.isDirectory()) {
        if (SKIP.test(e.name) || s === "ios/App/App/public") continue;
        if (s === "node_modules" || s.startsWith("node_modules/")) { if (!(CAPDIR + "/").startsWith(s + "/") && s !== CAPDIR) continue }
        dirs.add(rel(p)); walk(p, s);
      } else if (e.isFile()) files[rel(p)] = fs.readFileSync(p);
    }
  })(IOS, "");
  for (const f of WEBFILES) { const p = path.join(REPO, ...f.split("/")); if (fs.existsSync(p)) files[f] = fs.readFileSync(p) }
  return { files, dirs };
}

function stateDir(argv) {
  const i = argv.indexOf("--state"), d = i >= 0 ? argv[i + 1] : null;
  if (!d) die("要給 --state <工作區外的資料夾>");
  /* 符號連結要解開再比（macOS 的 /var 是 /private/var 的連結）：找最近一層存在的上層 realpath，再接回還不存在的部分 */
  const real = (p) => { let a = path.resolve(p), tail = []; while (!fs.existsSync(a)) { tail.unshift(path.basename(a)); a = path.dirname(a) } return path.join(fs.realpathSync(a), ...tail) };
  const abs = real(d), r = path.relative(fs.realpathSync(REPO), abs);
  if (!r.startsWith("..") && !path.isAbsolute(r)) die("--state 不能放在倉庫裡（check-native 會看到）");
  return abs;
}
function die(why) { console.error("✘ 測試不成立：" + why); process.exit(2) }
function loadBase(st) {
  const j = JSON.parse(fs.readFileSync(path.join(st, "base.json"), "utf8"));
  return { files: Object.fromEntries(Object.entries(j.files).map(([k, v]) => [k, Buffer.from(v, "base64")])), dirs: new Set(j.dirs) };
}
/* 跟乾淨狀態比：回 { changed, added, gone, addedDirs } */
function diff(base, now) {
  const changed = [], added = [], gone = [];
  for (const [k, b] of Object.entries(base.files)) { if (!(k in now.files)) gone.push(k); else if (!b.equals(now.files[k])) changed.push(k) }
  for (const k of Object.keys(now.files)) if (!(k in base.files)) added.push(k);
  const addedDirs = [...now.dirs].filter((d) => !base.dirs.has(d)).sort((a, b) => b.length - a.length);
  return { changed, added, gone, addedDirs };
}
const abs = (k) => path.join(REPO, ...k.split("/"));

function cmdPlan(argv, st) {
  const only = process.env.XQ_INPLACE_ONLY;
  if (only && process.env.GITHUB_ACTIONS === "true") die("CI 上不准用 XQ_INPLACE_ONLY（只給自我測試縮小範圍用）");
  const kinds = only ? only.split(",").map((s) => s.trim()).filter(Boolean) : Object.keys(KINDS);
  if (!kinds.length) die("XQ_INPLACE_ONLY 沒有列任何壞樣本");
  for (const k of kinds) if (!KINDS[k]) die("不認得的壞樣本：" + k);
  fs.mkdirSync(st, { recursive: true });
  const base = scan();
  fs.writeFileSync(path.join(st, "base.json"), JSON.stringify({ files: Object.fromEntries(Object.entries(base.files).map(([k, v]) => [k, v.toString("base64")])), dirs: [...base.dirs] }));
  const order = [...kinds, ...Array(N_CLEAN).fill(CLEAN)];
  for (let i = order.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [order[i], order[j]] = [order[j], order[i]] }
  process.stdout.write(order.join("\n") + "\n");
}
function cmdApply(argv, st) {
  const k = argv[1];
  if (k === CLEAN) return;
  if (!KINDS[k]) die("不認得的壞樣本：" + k);
  if (!fs.existsSync(path.join(st, "base.json"))) die("先跑 plan");
  try { KINDS[k].break(REPO) } catch (e) { console.error("✘ " + k + "：做壞樣本失敗（" + e.message + "）"); process.exit(3) }
}
function cmdRestore(argv, st) {
  if (!fs.existsSync(path.join(st, "base.json"))) return;   /* plan 還沒記下乾淨狀態就失敗：工作區還沒動過，沒有要還原的 */
  const base = loadBase(st), d = diff(base, scan());
  for (const k of [...d.changed, ...d.gone]) { fs.mkdirSync(path.dirname(abs(k)), { recursive: true }); fs.writeFileSync(abs(k), base.files[k]) }
  for (const k of d.added) fs.rmSync(abs(k), { force: true });
  for (const k of d.addedDirs) fs.rmSync(abs(k), { recursive: true, force: true });
  const left = diff(base, scan());
  const n = left.changed.length + left.added.length + left.gone.length + left.addedDirs.length;
  if (n) die("還原後還對不上：" + [...left.changed, ...left.added, ...left.gone, ...left.addedDirs].slice(0, 5).join("、"));
}
function cmdJudge(argv) {
  const k = argv[1], code = Number(argv[2]);
  if (k !== CLEAN && !KINDS[k]) die("不認得的壞樣本：" + k);
  if (!Number.isInteger(code)) die("judge 要給結束代碼");
  const out = fs.readFileSync(0, "utf8");
  let r;
  if (k === CLEAN) r = { kind: k, exit: code, ok: code === 0 };
  else { const line = out.split("\n").find((l) => l.startsWith("✘ ") && l.includes(KINDS[k].expect)); r = { kind: k, expect: KINDS[k].expect, exit: code, ok: code === 1 && !!line } }
  process.stdout.write(JSON.stringify(r) + "\n");
}
function cmdFinal(argv) {
  const lines = fs.readFileSync(0, "utf8").split("\n").filter(Boolean), oi = argv.indexOf("--order"), oo = argv.indexOf("--out");
  if (oi < 0) die("final 要給 --order <plan 印出的順序，逗號分隔>");
  const order = String(argv[oi + 1] || "").split(",").filter(Boolean);
  let rs; try { rs = lines.map((l) => JSON.parse(l)) } catch (e) { die("judge 的結果讀不懂") }
  if (rs.length !== order.length || rs.some((r, i) => r.kind !== order[i])) die("judge 的結果跟 plan 的順序對不上（" + rs.length + "／" + order.length + "）");
  const cleans = rs.filter((r) => r.kind === CLEAN), kinds = rs.filter((r) => r.kind !== CLEAN);
  if (cleans.length !== N_CLEAN) die("乾淨檢查要剛好 " + N_CLEAN + " 次");
  const cleanOk = cleans.every((r) => r.ok), kindsOk = kinds.every((r) => r.ok);
  const code = !cleanOk ? 1 : !kindsOk ? 4 : 0;
  const receipt = {
    tool: "P0-native-canary-inplace", platform: "ios", at: new Date().toISOString(), order, results: rs, pass: code === 0, code,
    caught: kinds.filter((r) => r.ok).length, total: kinds.length, full: code === 0 && !process.env.XQ_INPLACE_ONLY && kinds.length === Object.keys(KINDS).length,
    toolPins: Object.fromEntries(["check-native.js", "canary-native.js", "canary-native-inplace.js", "canary-native-inplace.sh"].map((f) => [f, toolSha(path.join(__dirname, f))])),
  };
  if (oo >= 0) { const o = argv[oo + 1]; if (!o) die("--out 後面要接檔名"); fs.writeFileSync(o, JSON.stringify(receipt, null, 1) + "\n") }
  if (!cleanOk) console.error("✘ 工作區本身沒過 check-native（乾淨檢查 " + cleans.filter((r) => !r.ok).length + "／" + N_CLEAN + " 次失敗）");
  if (cleanOk && !kindsOk) console.error("✘ 原地金絲雀沒過：" + kinds.filter((r) => !r.ok).map((r) => r.kind).join("、") + "——check-native 在真正的工作區沒抓到，結果不可信");
  if (code === 0) console.log("✔ 原地金絲雀：乾淨檢查 " + N_CLEAN + " 次都過，" + kinds.length + " 個壞樣本在真正的工作區都被抓到" + (receipt.full ? "" : "（只跑部分）"));
  process.exit(code);
}

module.exports = { scan, diff, CLEAN, N_CLEAN };
if (require.main === module) {
  const argv = process.argv.slice(2), cmd = argv[0];
  if (cmd === "plan") cmdPlan(argv, stateDir(argv));
  else if (cmd === "apply") cmdApply(argv, stateDir(argv));
  else if (cmd === "restore") cmdRestore(argv, stateDir(argv));
  else if (cmd === "judge") cmdJudge(argv);
  else if (cmd === "final") cmdFinal(argv);
  else die("要給 plan／apply／restore／judge／final");
}
