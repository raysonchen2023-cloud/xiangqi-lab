/* 象棋千秋：同時跑測試檔的工作池（W189 第二步，11/28 Windows Claude 2）
   Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later

   為什麼：testkinds.js 把約 380 支測試檔一支一支跑（execFileSync），CI 的完整驗證大半時間只用到一個核心。
   這支只負責「同時跑、結果照原本順序排回」，怎麼跑一支檔、怎麼解析 TAP、怎麼分類都由呼叫的人（testkinds.js）傳進來，
   計數規則照 testkinds.js 的 tally() 抄一份（todo 另計、略過不算通過），兩邊要一致（test-tk-pool-1128.js 拿同一份項目比對）。
   拆 PR 的順序（AGENTS.md「guard-base 紅燈不越過」：改守門程式又有測試要靠新版才會過，要拆成依序合併的 PR）：
     ① 這支模組＋它自己的測試（testkinds.js 還沒接上，行為不變）
     ② testkinds.js 直接執行時改用 runPool
     ③ 把這支加進 .github/scripts/base-guard.cjs 的 GUARD 清單
   用法：const { runPool, testJobs, runFileAsync } = require("./tk-pool.js");
     await runPool({ list, jobs, run: async (file, env) => [{name, ok, skip, todo, why}], kindOf, KINDS, env })
     ・list：測試檔名，結果照這個順序。
     ・jobs：同時跑幾支（正整數）；testJobs(env) 照環境變數 XQ_TEST_JOBS 或 CPU 核心數算。
     ・env：要給每支檔的環境變數底稿（預設 process.env）。有 XQ_CUP_KEY_DIR 的話，每支檔在它底下各開一個子資料夾當
       XQ_CUP_KEY_DIR（有 XQ_CUP_LEGACY_DIR 就一起指過去），跑完刪掉——千秋盃金鑰測試同時跑會互相蓋掉同一個檔。
   回傳 { files:[{file, items:[{...項目, kind}], n, ms}], total }，格式跟 testkinds.js 的 tally("run") 一樣。 */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");

/* 同時跑幾支：XQ_TEST_JOBS（正整數）；沒給就照 CPU 核心數，至少 1 */
function testJobs(env = process.env) {
  const v = env.XQ_TEST_JOBS;
  if (v != null && v !== "") { const n = Number(v); if (!Number.isInteger(n) || n < 1) throw new Error("XQ_TEST_JOBS 要是正整數：" + v); return n }
  return Math.max(1, typeof os.availableParallelism === "function" ? os.availableParallelism() : os.cpus().length);
}

async function runPool({ list, jobs, run, kindOf, KINDS, env = process.env }) {
  if (!Array.isArray(list) || typeof run !== "function" || typeof kindOf !== "function" || !Array.isArray(KINDS)) throw new Error("runPool 參數不齊");
  if (!Number.isInteger(jobs) || jobs < 1) throw new Error("jobs 要是正整數：" + jobs);
  const z = () => Object.assign(Object.fromEntries(KINDS.map((k) => [k, { all: 0, pass: 0, skip: 0 }])), { todo: { all: 0, xpass: 0 } });
  const out = new Array(list.length), keyBase = env.XQ_CUP_KEY_DIR, legBase = env.XQ_CUP_LEGACY_DIR;
  let next = 0;
  const one = async (i) => {
    const file = list[i], e = { ...env };
    let own = null;
    if (keyBase) { own = fs.mkdtempSync(path.join(keyBase, "f" + i + "-")); e.XQ_CUP_KEY_DIR = own; if (legBase) e.XQ_CUP_LEGACY_DIR = own }
    const t0 = Date.now();
    try { const items = (await run(file, e)).map((x) => ({ ...x, kind: kindOf(file, x.name) })); out[i] = { file, items, ms: Date.now() - t0 } }
    finally { if (own) fs.rmSync(own, { recursive: true, force: true }) }
  };
  const worker = async () => { while (next < list.length) await one(next++) };
  await Promise.all(Array.from({ length: Math.min(jobs, list.length) }, worker));
  /* 計數：跟 testkinds.js tally() 同一套規則（todo 另計；略過不算通過） */
  const total = z(), files = [];
  for (const r of out) {
    const n = z();
    for (const it of r.items) for (const o of [n, total]) { if (it.todo) { o.todo.all++; if (it.ok) o.todo.xpass++; continue } o[it.kind].all++; if (it.skip) o[it.kind].skip++; else if (it.ok) o[it.kind].pass++ }
    files.push({ file: r.file, items: r.items, n, ms: r.ms });
  }
  return { files, total };
}
/* 解析 node --test --test-reporter=tap 的輸出，回傳 [{name, ok, todo, skip, why}]（只取最上層的測試）。
   這一段從 testkinds.js 的 runFile 原樣抄過來（11/28），規則要跟它一模一樣：test-tk-pool-1128.js 拿同一支真的測試檔，
   比對 runFileAsync 跟 testkinds.js runFile 的結果，兩邊不一樣就紅。 */
function tapParse(out, file) {
  const res = [];
  for (const line of out.split(/\r?\n/)) {
    const m = /^(not ok|ok) \d+ - (.*)$/.exec(line);
    if (!m) continue;
    const name = m[2].replace(/\s+# (SKIP|TODO)\b.*$/i, "").replace(/\\#/g, "#").replace(/\\\\/g, "\\");
    const sk = /\s# SKIP\b\s*(.*)$/i.exec(m[2]);   /* 11/14：SKIP＝略過（TAP 裡是 ok，但沒有跑），另外統計、不算通過 */
    res.push({ name, ok: m[1] === "ok", todo: /\s# TODO\b/i.test(m[2]), skip: !!sk, why: sk ? sk[1].replace(/\\#/g, "#").replace(/\\\\/g, "\\") : undefined });   /* 第 17 輪 F3：todo＝還沒修的漏洞（預期失敗），另外統計 */
  }
  /* W69 流程盤點第 18 項（11/23）：檔裡一項 test() 都沒跑時，node --test 會把「這支檔本身」報成一項通過（名稱＝檔名），
     等於沒測試卻算 1 項通過；還原成 0 項，下面判失敗。載入就壞的檔是「not ok - 檔名」，照常算失敗 */
  if (res.length === 1 && res[0].ok && !res[0].skip && !res[0].todo && res[0].name === file) return [];
  return res;
}
/* W69 後續（12/05）：沒過的項目在 TAP 裡的明細，給 testkinds.js 在「有測試沒過」時印出來（CI 原本只印檔名，看不出是哪一項、斷言說什麼）。
   回傳 [{name, lines}]：每一項最上層的 not ok（名稱還原規則跟 tapParse 一樣；TODO 是預期失敗，不算），
   lines＝那一項 YAML 區塊的 error（沒有就 message），多行的 |- 區塊逐行取、引號包起來的還原；
   那一項是因為子測試沒過才失敗的（error 只寫「N subtest failed」），把它底下沒過的子測試名稱和它們的 error 接在後面。
   空行不算；最多 maxLines 行、每行最多 maxChars 字。只拿來顯示，不影響計數和紅綠 */
function tapFailDetail(out, maxLines = 5, maxChars = 300) {
  const L = String(out).split(/\r?\n/), res = [], ind = (s) => s.length - s.trimStart().length;
  /* W69 第 2 步之三（#554 審查不擋：還原反斜線跳脫）：Node 的 TAP 把訊息裡的反斜線、Tab、控制字元寫成 \\、\t、\x1B 這種跳脫（單引號、反引號都會），這裡解回原字元（之後控制字元一律換成 �，不會原樣印出） */
  const unesc = (s) => s.replace(/\\(x[0-9A-Fa-f]{2}|u[0-9A-Fa-f]{4}|[\\'"`#tnrbfv0])/g, (m, e) => e[0] === "x" || e[0] === "u" ? String.fromCharCode(parseInt(e.slice(1), 16)) : ({ t: "\t", n: "\n", r: "\r", b: "\b", f: "\f", v: "\v", 0: "\0" })[e] || e);
  const unq = (v) => { v = v.trim(); if (/^'.*'$/.test(v)) return unesc(v.slice(1, -1).replace(/''/g, "'")); if (/^".*"$/.test(v)) { try { return JSON.parse(v) } catch (e) { return unesc(v.slice(1, -1)) } } if (/^`(?:[^`\\]|\\[^])*`$/.test(v) && /\\/.test(v)) return unesc(v.slice(1, -1)); if (/^`[^`]*`$/.test(v)) return v.slice(1, -1); return v };   /* W69 第 2 步（#545 審查不擋②）：Node 的 TAP 遇到同時含單、雙引號的訊息會用反引號包起來，也要還原 */
  /* 從第 i 行（not ok 那一行）往下找它的 YAML 區塊，取 error（沒有就 message） */
  const errOf = (i, base) => {
    if (!L[i + 1] || L[i + 1].trim() !== "---" || ind(L[i + 1]) <= base) return [];
    const k = ind(L[i + 1]), got = {};
    for (let j = i + 2; j < L.length && !(ind(L[j]) === k && L[j].trim() === "..."); j++) {
      const m = /^([A-Za-z_]+):\s?(.*)$/.exec(L[j].slice(k));
      if (ind(L[j]) !== k || !m || got[m[1]]) continue;
      if (/^[|>][-+]?$/.test(m[2])) { const b = []; for (j++; j < L.length && (L[j].trim() === "" || ind(L[j]) > k); j++) b.push(L[j].slice(k + 2)); j--; got[m[1]] = b }
      else got[m[1]] = [unq(m[2])];
    }
    return got.error || got.message || [];
  };
  let nested = [];   /* 這一項之前（縮排）沒過的子測試：子測試的結果印在上一層那一行的前面 */
  for (let i = 0; i < L.length; i++) {
    const m = /^(\s*)not ok \d+ - (.*)$/.exec(L[i]);
    if (!m) { if (/^(ok|not ok) \d+ - /.test(L[i])) nested = []; continue }
    if (/\s# TODO\b/i.test(m[2])) continue;
    const name = m[2].replace(/\s+# (SKIP|TODO)\b.*$/i, "").replace(/\\#/g, "#").replace(/\\\\/g, "\\");
    if (m[1].length) { nested.push({ name, err: errOf(i, m[1].length) }); continue }
    let lines = errOf(i, 0);
    /* W69 第 2 步（#545 審查不擋③）：因為子測試沒過才失敗的，「N subtest failed」那行不印，每個子測試的名稱不算進行數上限，實際差異才不會被前兩行佔掉；
       子測試很多時名稱最多多算 10 行（#554 審查不擋：總行數要有上限） */
    let cap = maxLines;
    if (nested.length && lines.length <= 1 && /subtests? failed/i.test(lines.join(""))) { lines = [].concat(...nested.map((x) => ["子測試沒過：" + x.name, ...x.err])); cap += nested.length }
    cap = Math.min(cap, maxLines + 10);
    /* W69 第 2 步（#545 審查不擋①）：斷言訊息裡的控制字元（ESC 等，含 C1 的 0x80～0x9f，#554 審查不擋）換成 �，免得把 CI 紀錄、終端機的顏色和游標弄亂；Tab 保留 */
    lines = lines.map((s) => s.replace(/[\x80-\x9f]/g, "\ufffd")).map((s) => s.replace(/[\x00-\x08\x0b-\x1f\x7f]/g, "\ufffd").trimEnd()).filter((s) => s.trim() !== "").slice(0, cap).map((s) => { const c = Array.from(s); return c.length > maxChars ? c.slice(0, maxChars).join("") + "…" : s });
    res.push({ name, lines });
    nested = [];
  }
  return res;
}
/* 非同步跑一支測試檔：參數、cwd、maxBuffer 跟 testkinds.js 的 runFile 一樣；跑失敗時只取 stdout（跟 runFile 的 catch 一樣）。env 給每支檔自己的環境變數。
   W189 第③步（12/02，#392 複審建議）：runFile 用 execFileSync 沒指定 stdio，子程序的 stderr 會直接印到父程序的 stderr（測試失敗的堆疊、警告都靠它看）；
   execFile 只會收進緩衝區，不轉出就整段不見。這裡每支檔跑完把它的 stderr 整段寫到 errOut（預設 process.stderr），一支檔一段、不會跟別支交錯。
   W69 後續（12/05）：onOut（可省略）拿到這支檔的 TAP 原文（stdout），testkinds.js 用它取沒過項目的明細；回傳值不變 */
/* #632 審查不擋（12/09，iMac Claude 1 接 iMac Claude 2 的 P3）：標頭和內容組成一段；沒有 stderr 回空字串（不印標頭），內容結尾沒換行就補一個，下一支檔的標頭才不會接在同一行 */
function stderrBlock(file, stderr) { const s = stderr == null ? "" : String(stderr); return s ? "── " + file + " stderr ──\n" + s + (s.endsWith("\n") ? "" : "\n") : "" }
function runFileAsync(file, env = process.env, cwd = __dirname, errOut = process.stderr, onOut = null) {
  const cp = require("child_process");
  return new Promise((res) => cp.execFile(process.execPath, ["--test", "--test-reporter=tap", file], { cwd, encoding: "utf8", maxBuffer: 64e6, env },
    /* W189（#417 審查不擋①，12/09）：同時跑時 stderr 照「哪支先跑完」的順序轉出，看不出是哪支檔寫的；每段前面加一行「── 檔名 stderr ──」 */
    (err, stdout, stderr) => { const blk = stderrBlock(file, stderr); if (blk && errOut) errOut.write(blk); if (onOut) onOut(String(stdout || "")); res(tapParse(String(stdout || ""), file)) }));
}
module.exports = { runPool, testJobs, tapParse, tapFailDetail, runFileAsync, stderrBlock };
