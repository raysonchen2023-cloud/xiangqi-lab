#!/usr/bin/env node
// 象棋千秋：整批一起測再合（W331，2026-12-03 開發者核定）
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later
//
// 為什麼：CI 一次約 25 分鐘，main 有 strict（分支要跟上 main）＋線性歷史，每合一支，後面每支都要跟上 main 重跑。
//   排在合併隊伍裡、CI 已綠、審查和預驗都過的幾支 PR，疊成一條 batch/ 分支跑一次 CI，綠了一次合進去。
//   哪一支讓 CI 變紅，就用二分法找出它、退出整批，其餘的重跑一次。
//
// CI 怎麼跑到這條分支（查 .github/workflows/ 的結果，不改 .github/）：
//   ・verify.yml 只在 pull_request（目標 main）和 workflow_dispatch 觸發；推 batch/ 分支本身不會跑。
//   ・workflow_dispatch 會被 ci-mode.cjs 當成發布模式（全套＋版號一致＋證據重產），功能 PR 疊起來一定紅，不能用。
//   ・guard-base.yml 只在 pull_request_target（目標 main）觸發，基準是 origin/main。
//   所以做法是：batch/ 分支開一支「草稿 PR」到 main。分支名不是 release/ 開頭 → 功能模式，跟一般 PR 跑完全相同的 verify、guard-base。
//
// 怎麼疊：每支 PR 用 git merge --squash 壓成一筆提交、依序疊在 origin/main 上（main 要求線性歷史，不能有合併提交）。
//   衝突的那支跳過、列出衝突檔；整批綠了，用 gh pr merge <整批 PR> --rebase 合進 main：main 上一支 PR 一筆，跟逐支 squash 合的結果相同。
//   為什麼不逐支合原本的 PR：main 的分支保護是 strict，合完第一支後，第二支就「沒跟上 main」，又得重跑 CI，整批就白做了。
//
// 用法（在倉庫任一個工作樹裡執行；不動目前工作樹，疊分支在暫存工作樹做）：
//   node source/xiangqi-lab/tools/batch-merge.js build <PR 編號…> [--name batch/YYYYMMDD-HHMM] [--push]
//   node source/xiangqi-lab/tools/batch-merge.js status <batch/分支名> [--push]
// 預設只做本機、只印指令；加 --push 才推送分支並開草稿 PR。任何情況都不自動合併、不關 PR（印出指令，照授權由人執行）。
// 結束代碼：0＝正常（含「還在跑」「綠了」）；1＝有紅燈或整批不能用；2＝用法或環境錯誤
"use strict";
const { spawnSync } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");

const REQUIRED = ["verify", "guard-base"];

function realExec(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { cwd: opts.cwd, input: opts.input, encoding: "utf8", maxBuffer: 64 << 20 });
  return { status: r.status === null ? 1 : r.status, stdout: r.stdout || "", stderr: (r.stderr || "") + (r.error ? String(r.error) : "") };
}

/* 臺灣時間的 YYYYMMDD-HHMM（不靠系統時區：Git Bash 常把 TZ 變成 UTC） */
function taipeiStamp(d) {
  const t = new Date(d.getTime() + 8 * 3600e3), p = (n) => String(n).padStart(2, "0");
  return `${t.getUTCFullYear()}${p(t.getUTCMonth() + 1)}${p(t.getUTCDate())}-${p(t.getUTCHours())}${p(t.getUTCMinutes())}`;
}

function parseArgs(argv) {
  const o = { cmd: argv[0], prs: [], push: false, name: null, rest: [] };
  for (let i = 1; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--push") o.push = true;
    else if (a === "--name") o.name = argv[++i];
    else o.rest.push(a);
  }
  if (o.cmd === "build") o.prs = o.rest.map((x) => String(x).replace(/^#/, ""));
  if (o.cmd === "status") o.name = o.name || o.rest[0];
  return o;
}

const validName = (n) => /^batch\/[A-Za-z0-9._-]+$/.test(String(n || "")) && !String(n).includes("..");

function must(r, what) {
  if (r.status !== 0) throw new Error(`${what} 失敗：${(r.stderr || r.stdout).trim().slice(0, 400)}`);
  return r.stdout.trim();
}

/* 狀態檔放在 git 共用資料夾（.git/batch-merge/），不進工作區、不會被提交 */
function stateFile(exec, cwd, name) {
  const dir = must(exec("git", ["rev-parse", "--path-format=absolute", "--git-common-dir"], { cwd }), "找 git 資料夾");
  return path.join(dir, "batch-merge", name.replace(/\//g, "__") + ".json");
}
function saveState(file, st) { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, JSON.stringify(st, null, 2) + "\n") }
function loadState(file) { return JSON.parse(fs.readFileSync(file, "utf8")) }

/* PR 能不能進整批：只收本倉庫分支、目標 main、還開著、不是 release/（release/ 在 CI 是發布模式，跟功能 PR 混在一起會判錯） */
function prProblems(info) {
  const bad = [];
  if (info.state && info.state !== "OPEN") bad.push(`狀態是 ${info.state}`);
  if (info.baseRefName !== "main") bad.push(`目標不是 main（${info.baseRefName}）`);
  if (info.isCrossRepository) bad.push("是 fork 開的 PR");
  if (/^release\//.test(info.headRefName || "")) bad.push("是發布 PR（release/），不進整批");
  if (/^batch\//.test(info.headRefName || "")) bad.push("本身就是整批分支");
  if (!/^[0-9a-f]{40}$/.test(info.headRefOid || "")) bad.push("拿不到頭提交");
  return bad;
}

function prView(exec, cwd, n, fields) {
  const r = exec("gh", ["pr", "view", String(n), "--json", fields], { cwd });
  if (r.status !== 0) return null;
  try { return JSON.parse(r.stdout) } catch { return null }
}

function draftPrCmds(name, title, bodyFile) {
  return [
    ["git", ["push", "origin", `${name}:refs/heads/${name}`]],
    ["gh", ["pr", "create", "--draft", "--base", "main", "--head", name, "--title", title, "--body-file", bodyFile]],
  ];
}
/* testkinds.js 的衝突：幾支 PR 各自在 CLASSIFIED 新增一行登記，排在一起就衝突（12/03 本機實跑 4 支有 2 支）。
   PR 版跟共同祖先比「只新增登記行、沒刪沒改」時（跟 base-guard.cjs 的 classifiedOnly 同一個行格式），把新增的行照檔名順序插進整批目前那一份；
   其他任何改法都不自動合，照樣當衝突跳過。合完的結果在 CI 上照樣由 guard-base、check-test-classified 檢查。 */
const TK_PATH = "source/xiangqi-lab/tools/testkinds.js";
const TK_ENTRY = /^  "(test-[a-z0-9-]+\.js)",\s+\/\*(?:(?!\*\/)[^\n])*\*\/$/;
/* theirs 跟 base 比「只新增登記行、沒刪沒改」時回傳新增的那幾行，否則 null */
function tkAdded(base, theirs) {
  const B = base.split("\n"), T = theirs.split("\n"), added = [];
  let i = 0;
  for (const line of T) {
    if (i < B.length && line === B[i]) { i++; continue }
    if (!TK_ENTRY.test(line)) return null;
    added.push(line);
  }
  if (i !== B.length || !added.length) return null;
  return added;
}
function mergeTestkinds(ours, base, theirs) {
  const added = tkAdded(base, theirs);
  if (!added) return null;
  const O = ours.split("\n");
  const a = O.findIndex((l) => l.startsWith("const CLASSIFIED = new Set(["));
  let end = a < 0 ? -1 : O.findIndex((l, k) => k > a && l === "]);");
  if (a < 0 || end < 0) return null;
  for (const line of added) {
    if (O.includes(line)) continue;
    const name = TK_ENTRY.exec(line)[1];
    let at = O.findIndex((l, k) => k > a && k < end && TK_ENTRY.test(l) && TK_ENTRY.exec(l)[1] > name);
    if (at < 0) at = end;
    O.splice(at, 0, line);
    end++;
  }
  return O.join("\n");
}

/* 計分規則檔（AGENTS.md「PR 審查標準」）：疊進整批照收，但標出來，合併前要確認那支已由另一位審過 */
const SCORING = [/^\.github\//, /(^|\/)base-guard\.cjs$/,
  /^source\/(run-tests|check-build)\.js$/, /^source\/xiangqi-lab\/tools\/(testkinds|verify-all|make-evidence|oss-scan|release-sync-check|release-verify|pikafish-verify)\.js$/,
  /^source\/xiangqi-ios\/scripts\/(check-native\.js|p03d\/|test-canary-|canary-|check-www\.js)/, /^source\/xiangqi-android\/scripts\/(p0-gate|check-3d|check-upgrade|check-aab-assets)/, /^AGENTS\.md$/];
const isScoringPath = (f) => SCORING.some((re) => re.test(f));

const show = (c) => [c[0], ...c[1].map((a) => (/^[\w./:=@#-]+$/.test(a) ? a : JSON.stringify(a)))].join(" ");

/* ── build：從 origin/main 疊出整批分支 ── */
function build(o, env) {
  const { exec, cwd, log, now } = env;
  if (!o.prs.length || o.prs.some((p) => !/^\d+$/.test(p))) throw Object.assign(new Error("要給 PR 編號，例如 build 431 432 433"), { code: 2 });
  const name = o.name || `batch/${taipeiStamp(now())}`;
  if (!validName(name)) throw Object.assign(new Error(`分支名要是 batch/ 開頭、只含英數 . _ -：${name}`), { code: 2 });

  must(exec("git", ["fetch", "--no-tags", "origin", "main"], { cwd }), "抓 origin/main");
  const base = must(exec("git", ["rev-parse", "origin/main"], { cwd }), "讀 origin/main");
  const tmp = path.join(env.tmpdir(), "xq-batch-" + process.pid + "-" + Date.now().toString(36));
  must(exec("git", ["worktree", "add", "--detach", tmp, base], { cwd }), "開暫存工作樹");

  const entries = [], skipped = [];
  try {
    for (const n of o.prs) {
      const info = prView(exec, cwd, n, "number,title,headRefName,headRefOid,baseRefName,isCrossRepository,state");
      if (!info) { skipped.push({ pr: +n, reason: "gh 讀不到這支 PR" }); continue }
      const bad = prProblems(info);
      if (bad.length) { skipped.push({ pr: +n, reason: bad.join("、") }); continue }
      /* 每支 PR 自己的必要檢查（verify、guard-base）要在它目前的頭上全綠才收 */
      const ci = ciResult(exec, cwd, n, info.headRefOid);
      if (ci.result !== "green") { skipped.push({ pr: +n, reason: `自己的必要檢查不是全綠（${ci.detail || ci.result}）` }); continue }
      const f = exec("git", ["fetch", "--no-tags", "origin", `refs/pull/${n}/head`], { cwd: tmp });
      const got = f.status === 0 ? exec("git", ["rev-parse", "FETCH_HEAD"], { cwd: tmp }).stdout.trim() : "";
      if (got !== info.headRefOid) { skipped.push({ pr: +n, reason: `抓到的頭 ${got.slice(0, 12) || "（沒抓到）"} 跟 PR 頭 ${info.headRefOid.slice(0, 12)} 不同，PR 可能剛推過` }); continue }
      const m = exec("git", ["merge", "--squash", "--no-commit", got], { cwd: tmp });
      let autoTk = false;
      if (m.status !== 0) {
        const files = exec("git", ["diff", "--name-only", "--diff-filter=U"], { cwd: tmp }).stdout.split("\n").map((s) => s.trim()).filter(Boolean);
        if (files.length === 1 && files[0] === TK_PATH) {
          const mb = exec("git", ["merge-base", "HEAD", got], { cwd: tmp }).stdout.trim();
          const ver = (rev) => { const r = exec("git", ["show", `${rev}:${TK_PATH}`], { cwd: tmp }); return r.status === 0 ? r.stdout : null };
          const three = mb ? [ver("HEAD"), ver(mb), ver(got)] : [null];
          const merged = three.every((x) => x !== null) ? mergeTestkinds(three[0], three[1], three[2]) : null;
          if (merged !== null) {
            env.writeFile(path.join(tmp, TK_PATH), merged);
            must(exec("git", ["add", "--", TK_PATH], { cwd: tmp }), "加入 testkinds.js");
            autoTk = true;
          }
        }
        if (!autoTk) {
          must(exec("git", ["reset", "--hard", "-q", "HEAD"], { cwd: tmp }), "清掉衝突");
          skipped.push({ pr: +n, reason: "衝突", files });
          continue;
        }
      }
      if (exec("git", ["diff", "--cached", "--quiet"], { cwd: tmp }).status === 0) { skipped.push({ pr: +n, reason: "沒有改動（已在 main 或前面幾支裡）" }); continue }
      const changed = exec("git", ["diff", "--cached", "--name-only"], { cwd: tmp }).stdout.split("\n").map((x) => x.trim()).filter(Boolean);
      let scoring = changed.filter(isScoringPath), tkOnly = false;
      /* AGENTS.md：testkinds.js 只為新測試新增登記行、不改不刪既有登記，算一般 PR。比的是整批合併前（HEAD）和合併後（index），讀不到任一版就照樣當計分規則 */
      if (scoring.includes(TK_PATH)) {
        const ver = (rev) => { const x = exec("git", ["show", `${rev}:${TK_PATH}`], { cwd: tmp }); return x.status === 0 ? x.stdout : null };
        const before = ver("HEAD"), after = ver("");
        tkOnly = before !== null && after !== null && tkAdded(before, after) !== null;
        if (tkOnly) scoring = scoring.filter((f) => f !== TK_PATH);
      }
      const msg = `${info.title} (#${n})\n\n整批合併 ${name}：PR #${n} 頭 ${got.slice(0, 12)} 壓成一筆。\n`;
      must(exec("git", ["commit", "-q", "--no-verify", "-F", "-"], { cwd: tmp, input: msg }), `提交 #${n}`);
      entries.push({ pr: +n, title: info.title, headRefName: info.headRefName, headSha: got, autoTestkinds: autoTk, tkAddOnly: tkOnly, scoring, commit: must(exec("git", ["rev-parse", "HEAD"], { cwd: tmp }), "讀提交") });
    }
    if (entries.length) must(exec("git", ["branch", "-f", name, "HEAD"], { cwd: tmp }), "建整批分支");
  } finally {
    exec("git", ["worktree", "remove", "--force", tmp], { cwd });
  }

  log(`整批分支：${name}（基準 origin/main ${base.slice(0, 12)}）`);
  entries.forEach((e, i) => log(`  ${i + 1}. #${e.pr} ${e.title}　→ ${e.commit.slice(0, 12)}${e.autoTestkinds ? "（testkinds.js 只新增登記行，自動合）" : ""}${e.tkAddOnly && !e.autoTestkinds ? "（testkinds.js 只新增登記行，算一般 PR）" : ""}${e.scoring.length ? "（計分規則 PR，合併前確認已由另一位審過：" + e.scoring.join("、") + "）" : ""}`));
  for (const s of skipped) log(`  跳過 #${s.pr}：${s.reason}${s.files && s.files.length ? "：" + s.files.join("、") : ""}`);
  if (!entries.length) { log("沒有任何一支疊得上去，不建分支。"); return { code: 1, entries, skipped } }

  const st = { name, base, created: now().toISOString(), entries, skipped, prNumber: null, probes: {}, culprit: null };
  const file = stateFile(exec, cwd, name);
  const bodyFile = file.replace(/\.json$/, ".body.md");
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(bodyFile, [`整批一起測（W331）：基準 main ${base.slice(0, 12)}，依序疊 ${entries.length} 支，每支壓成一筆。`, "",
    ...entries.map((e, i) => `${i + 1}. #${e.pr}（頭 ${e.headSha.slice(0, 12)}）`), "",
    "這支是草稿，只為了跑 CI（verify、guard-base）。綠了用 rebase 合併整批；原本的 PR 再逐支關閉並留言。", ""].join("\n"));
  const title = `整批測試 ${name}：${entries.map((e) => "#" + e.pr).join(" ")}`;
  const cmds = draftPrCmds(name, title, bodyFile);
  if (o.push) {
    for (const c of cmds) {
      const r = must(exec(c[0], c[1], { cwd }), show(c));
      const mm = /\/pull\/(\d+)/.exec(r);
      if (mm) st.prNumber = +mm[1];
    }
    log(`已推送並開草稿 PR${st.prNumber ? " #" + st.prNumber : ""}。`);
  } else {
    log("沒有推送（預設只做本機）。要推送並開草稿 PR，照下面執行，或重跑時加 --push：");
    cmds.forEach((c) => log("  " + show(c)));
  }
  saveState(file, st);
  log(`要等的 CI：草稿 PR 上的 ${REQUIRED.join("、")}（約 25 分鐘）。等：gh pr checks ${name} --required --watch`);
  log(`跑完再查：node source/xiangqi-lab/tools/batch-merge.js status ${name}`);
  return { code: 0, entries, skipped, state: st };
}

/* 讀一條分支上草稿 PR 的必要檢查：green／red／pending／none（沒有 PR）；頭提交不是預期的也算 pending（還沒推到） */
function ciResult(exec, cwd, branch, expectSha) {
  const v = prView(exec, cwd, branch, "number,headRefOid,statusCheckRollup");
  if (!v) return { result: "none" };
  if (expectSha && v.headRefOid !== expectSha) return { result: "stale", number: v.number, head: v.headRefOid };
  const by = {};
  for (const c of v.statusCheckRollup || []) {
    const nm = c.name || c.context;
    if (!REQUIRED.includes(nm)) continue;
    let r;
    if (c.__typename === "StatusContext" || c.state) r = c.state === "SUCCESS" ? "green" : c.state === "PENDING" || c.state === "EXPECTED" ? "pending" : "red";
    else if (c.status !== "COMPLETED") r = "pending";
    else r = c.conclusion === "SUCCESS" ? "green" : "red";
    /* 同名有好幾次（重跑）：有紅就紅、有在跑就算在跑 */
    by[nm] = by[nm] === "red" || r === "red" ? "red" : by[nm] === "pending" || r === "pending" ? "pending" : r;
  }
  const rs = REQUIRED.map((k) => by[k] || "pending");
  const result = rs.includes("red") ? "red" : rs.includes("pending") ? "pending" : "green";
  return { result, number: v.number, detail: REQUIRED.map((k, i) => `${k}=${rs[i]}`).join(" ") };
}

/* 二分：前 k 支（k=0 是 main，視為綠）；回傳下一個要測的 k，或已確定的那一支 */
function bisectStep(n, probes) {
  let lo = 0, hi = n;
  for (const [k, r] of Object.entries(probes)) {
    const kk = +k;
    if (r === "green" && kk > lo) lo = kk;
    if (r === "red" && kk < hi) hi = kk;
  }
  if (hi - lo <= 1) return { culpritIndex: hi };
  return { probe: Math.floor((lo + hi) / 2) };
}

/* ── status：讀整批（和二分探測）的 CI 結果，印下一步 ── */
function status(o, env) {
  const { exec, cwd, log } = env;
  if (!validName(o.name)) throw Object.assign(new Error("要給整批分支名，例如 status batch/20261203-1500"), { code: 2 });
  const file = stateFile(exec, cwd, o.name);
  if (!fs.existsSync(file)) throw Object.assign(new Error(`找不到整批紀錄 ${file}（要先 build）`), { code: 2 });
  const st = loadState(file), n = st.entries.length, tip = st.entries[n - 1].commit;
  const remaining = (skipIdx) => st.entries.filter((_, i) => i !== skipIdx).map((e) => e.pr);

  const top = ciResult(exec, cwd, st.name, tip);
  log(`整批 ${st.name}：${n} 支，CI ${top.result}${top.detail ? "（" + top.detail + "）" : ""}`);
  if (top.result === "none" || top.result === "stale") {
    log(top.result === "none" ? "還沒有草稿 PR。照 build 印的指令推送並開草稿 PR，或：" : `草稿 PR #${top.number} 的頭 ${String(top.head).slice(0, 12)} 不是整批的頭 ${tip.slice(0, 12)}，先推送整批分支：`);
    log("  " + show(draftPrCmds(st.name, `整批測試 ${st.name}`, file.replace(/\.json$/, ".body.md"))[0]));
    return { code: 0, result: top.result };
  }
  if (top.result === "pending") { log(`還在跑，等：gh pr checks ${top.number} --required --watch`); return { code: 0, result: "pending" } }

  if (top.result === "green") {
    /* 合併前再核一次：main 沒動、每支 PR 頭沒動（strict：main 動了整批就要重疊重跑） */
    must(exec("git", ["fetch", "--no-tags", "origin", "main"], { cwd }), "抓 origin/main");
    const mainNow = must(exec("git", ["rev-parse", "origin/main"], { cwd }), "讀 origin/main");
    const moved = st.entries.filter((e) => { const v = prView(exec, cwd, e.pr, "headRefOid,state"); return !v || v.state !== "OPEN" || v.headRefOid !== e.headSha });
    if (mainNow !== st.base || moved.length) {
      if (mainNow !== st.base) log(`main 已經從 ${st.base.slice(0, 12)} 動到 ${mainNow.slice(0, 12)}，整批過期（strict 要求跟上 main）。`);
      for (const e of moved) log(`#${e.pr} 的頭變了或已不是開著的，整批過期。`);
      log("重疊重跑：  node source/xiangqi-lab/tools/batch-merge.js build " + st.entries.map((e) => e.pr).join(" "));
      return { code: 1, result: "stale-main" };
    }
    log("CI 全綠。照 #116 排隊、開發者授權後，依序執行（腳本不自動合併、不自動關 PR）：");
    log(`  gh pr ready ${top.number}`);
    log(`  gh pr merge ${top.number} --rebase --match-head-commit ${tip}   # main 上依序多 ${n} 筆：${st.entries.map((e) => "#" + e.pr).join(" → ")}`);
    for (const e of st.entries) log(`  gh pr close ${e.pr} --comment ${JSON.stringify(`已由整批 ${st.name}（#${top.number}）合進 main，見 main 上「(#${e.pr})」那一筆。`)}`);
    for (const k of Object.keys(st.probes)) log(`  git push origin --delete ${st.name}-p${k}   # 二分探測分支（草稿 PR 一併關）`);
    log(`  git push origin --delete ${st.name}`);
    return { code: 0, result: "green" };
  }

  /* 紅：二分找出讓它變紅的那一支（前 k 支綠、前 k+1 支紅 → 第 k+1 支） */
  if (n === 1) st.culprit = st.entries[0].pr;
  for (let guard = 0; guard < 64 && !st.culprit; guard++) {
    const s = bisectStep(n, { ...st.probes, [n]: "red" });
    if (s.culpritIndex) { st.culprit = st.entries[s.culpritIndex - 1].pr; break }
    const k = s.probe, br = `${st.name}-p${k}`, sha = st.entries[k - 1].commit;
    const r = ciResult(exec, cwd, br, sha);
    if (r.result === "green" || r.result === "red") { st.probes[k] = r.result; log(`  探測前 ${k} 支（${br}）：${r.result}`); continue }
    saveState(file, st);
    if (r.result === "pending") { log(`二分探測：前 ${k} 支（${br}，草稿 PR #${r.number}）還在跑。等：gh pr checks ${r.number} --required --watch`); return { code: 1, result: "probing", probe: k } }
    const cmds = [["git", ["branch", "-f", br, sha]], ...draftPrCmds(br, `整批二分探測 ${br}：前 ${k} 支`, file.replace(/\.json$/, ".body.md"))];
    if (o.push) { for (const c of cmds) must(exec(c[0], c[1], { cwd }), show(c)); log(`二分探測：已推送前 ${k} 支（${br}）並開草稿 PR，跑完再 status。`) }
    else { log(`二分探測：要測前 ${k} 支（到 #${st.entries[k - 1].pr} 為止）。照下面執行，或重跑 status 加 --push：`); cmds.forEach((c) => log("  " + show(c))) }
    return { code: 1, result: "probing", probe: k };
  }
  saveState(file, st);
  const idx = st.entries.findIndex((e) => e.pr === st.culprit);
  log(`找到了：#${st.culprit}（第 ${idx + 1} 支）疊上去後 CI 變紅。把它退出整批，交回作者照 PDCA 查。`);
  const rest = remaining(idx);
  if (rest.length) log(`其餘 ${rest.length} 支重跑一次：  node source/xiangqi-lab/tools/batch-merge.js build ${rest.join(" ")}`);
  log(`草稿 PR 與探測分支用完照授權關閉、刪除：gh pr close ${top.number}`);
  return { code: 1, result: "red", culprit: st.culprit, rerun: rest };
}

function main(argv, env) {
  const o = parseArgs(argv);
  if (o.cmd === "build") return build(o, env);
  if (o.cmd === "status") return status(o, env);
  throw Object.assign(new Error("用法：batch-merge.js build <PR…> [--name batch/x] [--push]｜status <batch/x> [--push]"), { code: 2 });
}

module.exports = { main, build, status, mergeTestkinds, tkAdded, isScoringPath, parseArgs, prProblems, ciResult, bisectStep, taipeiStamp, validName, REQUIRED };

if (require.main === module) {
  const env = { exec: realExec, cwd: process.cwd(), log: (s) => console.log(s), now: () => new Date(), tmpdir: () => os.tmpdir(), writeFile: (p, t) => fs.writeFileSync(p, t) };
  try { process.exitCode = main(process.argv.slice(2), env).code }
  catch (e) { console.error("✘ " + e.message); process.exitCode = e.code || 2 }
}
