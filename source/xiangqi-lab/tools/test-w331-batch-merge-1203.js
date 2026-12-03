/* W331（12/03）：整批一起測再合的工具 batch-merge.js。用假的 gh／git 回應實跑 build、status：
   ① 衝突的那支跳過、列出衝突檔、清掉衝突，其餘照順序疊；fork、release/、目標不是 main 的不收
   ② 預設不推送、不開 PR；加 --push 才推送並開草稿 PR；任何情況都不執行 gh pr merge／gh pr close
   ③ CI 紅：二分探測找出讓它變紅的那一支，印出退出它之後重跑的指令；綠：印 rebase 合併整批＋逐支關閉的指令
   ④ main 動過、PR 頭變了、PR 關了，就判整批過期
   ⑤ 12/03 #457 審查補：抓到的頭不同、已關閉、batch/ 分支、自己 CI 不綠的不收；計分規則檔標出來；合併指令帶 --match-head-commit；重跑先紅後綠照樣算紅；testkinds 刪行不自動合
   用法 node --test xiangqi-lab/tools/test-w331-batch-merge-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path");
const BM = require(path.join(__dirname, "batch-merge.js"));

const sha = (c) => c.repeat(40).slice(0, 40);
const BASE = sha("b");
const TMPS = [], newTmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "w331-")); TMPS.push(d); return d };
test.after(() => { for (const d of TMPS) fs.rmSync(d, { recursive: true, force: true }) });

/* 假倉庫：prs = { 編號: { headRefName, headRefOid, conflict?: [檔], empty?, baseRefName?, isCrossRepository? } }
   checks = { 分支名或 PR 編號: { head, rollup } } */
function fakeEnv({ prs, checks = {}, mainNow = BASE, gitDir = newTmp() }) {
  const calls = [], out = [];
  let commits = 0, pendingMerge = null, lastFetch = null, prCreated = 900;
  const ok = (stdout = "") => ({ status: 0, stdout, stderr: "" });
  const exec = (cmd, args) => {
    calls.push([cmd, ...args]);
    const a = args.join(" ");
    if (cmd === "git") {
      if (a.startsWith("rev-parse --path-format=absolute --git-common-dir")) return ok(gitDir + "\n");
      if (a === "fetch --no-tags origin main") return ok();
      if (a === "rev-parse origin/main") return ok(mainNow + "\n");
      if (a.startsWith("worktree ")) return ok();
      const pf = /^fetch --no-tags origin refs\/pull\/(\d+)\/head$/.exec(a);
      if (pf) { lastFetch = prs[pf[1]].fetched || prs[pf[1]].headRefOid; return ok() }
      if (a === "rev-parse FETCH_HEAD") return ok(lastFetch + "\n");
      if (a.startsWith("merge --squash --no-commit ")) {
        const p = Object.values(prs).find((x) => x.headRefOid === args[3]);
        pendingMerge = p;
        return p.conflict ? { status: 1, stdout: "CONFLICT", stderr: "" } : ok();
      }
      if (a === "diff --name-only --diff-filter=U") return ok((pendingMerge.conflict || []).join("\n") + "\n");
      if (a === "reset --hard -q HEAD") return ok();
      if (a.startsWith("merge-base HEAD ")) return ok(BASE + "\n");
      if (args[0] === "show" && pendingMerge.tk) { const rev = args[1].split(":")[0]; return ok(rev === "HEAD" ? pendingMerge.tk.ours : rev === BASE ? pendingMerge.tk.base : pendingMerge.tk.theirs) }
      if (a.startsWith("add -- ")) return ok();
      if (a === "diff --cached --name-only") return ok((pendingMerge.files || []).join("\n") + "\n");
      if (a === "diff --cached --quiet") return { status: pendingMerge && pendingMerge.empty ? 0 : 1, stdout: "", stderr: "" };
      if (a.startsWith("commit ")) { commits++; return ok() }
      if (a === "rev-parse HEAD") return ok(sha(String.fromCharCode(96 + commits)) + "\n");
      if (a.startsWith("branch -f ") || a.startsWith("push ")) return ok();
    }
    if (cmd === "gh") {
      if (args[0] === "pr" && args[1] === "view") {
        const k = args[2], f = args[4];
        if (f.includes("statusCheckRollup")) {
          const c = checks[k];
          /* PR 編號沒另外給檢查結果：預設那支自己的 CI 在它的頭上全綠（ci 可指定別的） */
          if (!c && prs[k]) return ok(JSON.stringify({ number: +k, headRefOid: prs[k].headRefOid, statusCheckRollup: prs[k].ci || GREEN }));
          if (!c) return { status: 1, stdout: "", stderr: "no pull requests found" };
          return ok(JSON.stringify({ number: c.number || 500, headRefOid: c.head, statusCheckRollup: c.rollup }));
        }
        const p = prs[k];
        return ok(JSON.stringify({ number: +k, title: "標題" + k, state: "OPEN", baseRefName: "main", isCrossRepository: false, ...p }));
      }
      if (args[0] === "pr" && args[1] === "create") return ok(`https://github.com/o/r/pull/${++prCreated}\n`);
    }
    throw new Error("假環境沒準備這個指令：" + cmd + " " + a);
  };
  const written = [];
  const env = { writeFile: (p, t) => written.push([p, t]), exec, cwd: ".", log: (s) => out.push(s), now: () => new Date("2026-12-03T07:05:00Z"), tmpdir: () => gitDir };
  return { env, calls, out, gitDir, written, text: () => out.join("\n") };
}
const run = (args, ctx) => BM.main(args, ctx.env);
const ran = (ctx, pred) => ctx.calls.some(pred);
const run3 = (state, conc) => [{ __typename: "CheckRun", name: "verify", status: state, conclusion: conc }, { __typename: "CheckRun", name: "guard-base", status: "COMPLETED", conclusion: "SUCCESS" }];
const GREEN = run3("COMPLETED", "SUCCESS"), RED = run3("COMPLETED", "FAILURE"), RUNNING = run3("IN_PROGRESS", null);

test("① 衝突跳過：#2 衝突就列出衝突檔、清掉衝突，#1、#3 照順序疊；分支名用臺灣時間", () => {
  const ctx = fakeEnv({ prs: { 1: { headRefName: "w1/a", headRefOid: sha("1") }, 2: { headRefName: "w2/b", headRefOid: sha("2"), conflict: ["source/xiangqi-db/m/02-shell.js"] }, 3: { headRefName: "w3/c", headRefOid: sha("3") } } });
  const r = run(["build", "1", "#2", "3"], ctx);
  assert.equal(r.code, 0);
  assert.deepEqual(r.entries.map((e) => e.pr), [1, 3]);
  assert.equal(r.skipped.length, 1);
  assert.equal(r.skipped[0].pr, 2);
  assert.equal(r.skipped[0].reason, "衝突");
  assert.deepEqual(r.skipped[0].files, ["source/xiangqi-db/m/02-shell.js"]);
  assert.ok(ran(ctx, (c) => c.join(" ") === "git reset --hard -q HEAD"), "衝突後要清掉");
  assert.equal(r.state.name, "batch/20261203-1505");
  assert.match(ctx.text(), /跳過 #2：衝突：source\/xiangqi-db\/m\/02-shell\.js/);
  /* 用 squash 壓成一筆（main 要求線性歷史），不留合併提交 */
  assert.ok(ctx.calls.filter((c) => c[1] === "merge").every((c) => c[2] === "--squash"));
  assert.ok(ran(ctx, (c) => c[1] === "worktree" && c[2] === "remove"), "暫存工作樹要收掉");
});

const TKH = "const CLASSIFIED = new Set([";
const tkLine = (n) => `  "test-${n}.js",   /* 登記 ${n} */`;
const tk = (...names) => ["// 標頭", TKH, ...names.map(tkLine), "]);", "const PENDING = new Set([]);", ""].join("\n");

test("① testkinds.js 只新增登記行的衝突自動合（照檔名順序插入）；有刪改或夾帶程式的照樣跳過", () => {
  /* 純函式：整批已有 w2，PR 從 w1、w5 的祖先新增 w3 → 插在 w2 和 w5 之間 */
  assert.equal(BM.mergeTestkinds(tk("w1", "w2", "w5"), tk("w1", "w5"), tk("w1", "w3", "w5")), tk("w1", "w2", "w3", "w5"));
  assert.equal(BM.mergeTestkinds(tk("w1"), tk("w1"), tk("w1", "w9")), tk("w1", "w9"), "排最後就插在 ]); 前");
  assert.equal(BM.mergeTestkinds(tk("w1", "w2"), tk("w1", "w5"), tk("w1", "w3")), null, "PR 刪了既有登記不能自動合");
  assert.equal(BM.mergeTestkinds(tk("w1", "w2"), tk("w1"), tk("w1").replace("]);", "]);\nrequire('x');")), null, "夾帶程式不能自動合");
  assert.equal(BM.mergeTestkinds(tk("w1", "w2"), tk("w1"), tk("w1").replace(TKH, TKH + "\n  \"test-w3.js\",   /* a */ evil()")), null, "登記行後面夾帶程式不能自動合");
  /* build 實跑：#31 衝突只在 testkinds.js 且只新增 → 疊上去；#32 衝突在別的檔 → 跳過 */
  const ctx = fakeEnv({ prs: {
    31: { headRefName: "w31", headRefOid: sha("1"), conflict: ["source/xiangqi-lab/tools/testkinds.js"], tk: { ours: tk("w1", "w2"), base: tk("w1"), theirs: tk("w1", "w3") } },
    32: { headRefName: "w32", headRefOid: sha("2"), conflict: ["source/xiangqi-lab/tools/testkinds.js", "source/a.js"] } } });
  const r = run(["build", "31", "32", "--name", "batch/tk"], ctx);
  assert.deepEqual(r.entries.map((e) => e.pr), [31]);
  assert.equal(r.entries[0].autoTestkinds, true);
  assert.equal(ctx.written.length, 1);
  assert.ok(ctx.written[0][0].replace(/\\/g, "/").endsWith("source/xiangqi-lab/tools/testkinds.js"));
  assert.equal(ctx.written[0][1], tk("w1", "w2", "w3"));
  assert.equal(r.skipped[0].pr, 32);
  assert.match(ctx.text(), /自動合/);
});

test("① 不收的 PR：fork、release/、目標不是 main、沒改動的都跳過並寫原因", () => {
  const ctx = fakeEnv({ prs: { 4: { headRefName: "release/x", headRefOid: sha("4") }, 5: { headRefName: "w5", headRefOid: sha("5"), isCrossRepository: true }, 6: { headRefName: "w6", headRefOid: sha("6"), baseRefName: "dev" }, 7: { headRefName: "w7", headRefOid: sha("7"), empty: true }, 8: { headRefName: "w8", headRefOid: sha("8") } } });
  const r = run(["build", "4", "5", "6", "7", "8", "--name", "batch/t1"], ctx);
  assert.deepEqual(r.entries.map((e) => e.pr), [8]);
  const why = Object.fromEntries(r.skipped.map((s) => [s.pr, s.reason]));
  assert.match(why[4], /release\//);
  assert.match(why[5], /fork/);
  assert.match(why[6], /不是 main/);
  assert.match(why[7], /沒有改動/);
  assert.equal(BM.validName("batch/../x"), false);
  assert.throws(() => run(["build", "1", "--name", "main"], ctx), /batch\//);
});

test("② 預設不推送、不開 PR；只印指令", () => {
  const ctx = fakeEnv({ prs: { 1: { headRefName: "w1", headRefOid: sha("1") } } });
  run(["build", "1", "--name", "batch/t2"], ctx);
  assert.equal(ran(ctx, (c) => c[0] === "git" && c[1] === "push"), false, "預設不能推送");
  assert.equal(ran(ctx, (c) => c[0] === "gh" && c[1] === "pr" && ["create", "merge", "close", "ready"].includes(c[2])), false, "預設不能開、合、關 PR");
  assert.match(ctx.text(), /沒有推送/);
  assert.match(ctx.text(), /git push origin batch\/t2:refs\/heads\/batch\/t2/);
  assert.match(ctx.text(), /gh pr create --draft --base main --head batch\/t2/);
});

test("② 加 --push 才推送並開草稿 PR；照樣不合併", () => {
  const ctx = fakeEnv({ prs: { 1: { headRefName: "w1", headRefOid: sha("1") } } });
  const r = run(["build", "1", "--name", "batch/t3", "--push"], ctx);
  assert.ok(ran(ctx, (c) => c.join(" ") === "git push origin batch/t3:refs/heads/batch/t3"));
  assert.ok(ran(ctx, (c) => c[0] === "gh" && c[2] === "create" && c.includes("--draft")));
  assert.equal(r.state.prNumber, 901);
  assert.equal(ran(ctx, (c) => c[0] === "gh" && (c[2] === "merge" || c[2] === "close")), false);
});

test("③ 紅燈二分：4 支裡第 3 支讓 CI 變紅 → 探測前 2 支綠、前 3 支紅 → 退出 #3，其餘重跑", () => {
  const prs = { 11: { headRefName: "a", headRefOid: sha("1") }, 12: { headRefName: "b", headRefOid: sha("2") }, 13: { headRefName: "c", headRefOid: sha("3") }, 14: { headRefName: "d", headRefOid: sha("4") } };
  const ctx = fakeEnv({ prs });
  const C = run(["build", "11", "12", "13", "14", "--name", "batch/t4"], ctx).entries.map((e) => e.commit);
  const st = (checks) => fakeEnv({ prs, checks: { "batch/t4": { head: C[3], rollup: RED }, ...checks }, gitDir: ctx.gitDir });
  /* 第一次 status：要測前 2 支，預設只印指令、不推送 */
  const f1 = st({});
  let s = run(["status", "batch/t4"], f1);
  assert.equal(s.result, "probing");
  assert.equal(s.probe, 2);
  assert.match(f1.text(), new RegExp("git branch -f batch/t4-p2 " + C[1]));
  assert.equal(f1.calls.some((c) => c[1] === "push" || c[1] === "branch"), false, "預設不建、不推探測分支");
  /* 前 2 支綠 → 要測前 3 支；加 --push 才推探測分支 */
  const f2 = st({ "batch/t4-p2": { head: C[1], rollup: GREEN } });
  s = run(["status", "batch/t4", "--push"], f2);
  assert.equal(s.probe, 3);
  assert.ok(f2.calls.some((c) => c.join(" ") === "git push origin batch/t4-p3:refs/heads/batch/t4-p3"));
  /* 前 3 支還在跑 → 回報在跑 */
  const f3 = st({ "batch/t4-p3": { head: C[2], rollup: RUNNING, number: 77 } });
  s = run(["status", "batch/t4"], f3);
  assert.equal(s.result, "probing");
  assert.match(f3.text(), /gh pr checks 77 --required --watch/);
  /* 前 3 支紅 → 第 3 支（#13）讓它變紅（前 2 支的綠已記在紀錄裡，不再問） */
  const f4 = st({ "batch/t4-p3": { head: C[2], rollup: RED } });
  s = run(["status", "batch/t4"], f4);
  assert.equal(s.result, "red");
  assert.equal(s.culprit, 13);
  assert.deepEqual(s.rerun, [11, 12, 14]);
  assert.match(f4.text(), /batch-merge.js build 11 12 14/);
  /* 全程沒有合併、沒有關 PR */
  for (const f of [f1, f2, f3, f4]) assert.equal(f.calls.some((c) => c[0] === "gh" && (c[2] === "merge" || c[2] === "close")), false);
});

test("③ bisectStep：邊界（只剩相鄰一綠一紅就定案；第 1 支就紅）", () => {
  assert.deepEqual(BM.bisectStep(4, { 4: "red" }), { probe: 2 });
  assert.deepEqual(BM.bisectStep(4, { 4: "red", 2: "red" }), { probe: 1 });
  assert.deepEqual(BM.bisectStep(4, { 4: "red", 2: "red", 1: "red" }), { culpritIndex: 1 });
  assert.deepEqual(BM.bisectStep(4, { 4: "red", 2: "green", 3: "green" }), { culpritIndex: 4 });
  assert.deepEqual(BM.bisectStep(1, { 1: "red" }), { culpritIndex: 1 });
});

test("③ 綠燈：只印 rebase 合併整批＋逐支關閉的指令，不執行；main 動過就判過期", () => {
  const prs = { 21: { headRefName: "a", headRefOid: sha("1") }, 22: { headRefName: "b", headRefOid: sha("2") } };
  const ctx = fakeEnv({ prs });
  const b = run(["build", "21", "22", "--name", "batch/t5"], ctx);
  const tip = b.entries[1].commit;
  const st = (checks, mainNow) => fakeEnv({ prs, checks: { "batch/t5": checks }, mainNow, gitDir: ctx.gitDir });
  const g = st({ head: tip, rollup: GREEN, number: 600 });
  let s = run(["status", "batch/t5"], g);
  assert.equal(s.result, "green");
  assert.match(g.text(), new RegExp("gh pr merge 600 --rebase --match-head-commit " + tip));
  assert.match(g.text(), /gh pr close 21 --comment/);
  assert.match(g.text(), /gh pr close 22 --comment/);
  assert.equal(g.calls.some((c) => c[0] === "gh" && ["merge", "close", "ready"].includes(c[2])), false, "只印不做");
  /* 必要檢查少一個（guard-base 還沒出現）不能算綠 */
  s = run(["status", "batch/t5"], st({ head: tip, rollup: [GREEN[0]] }));
  assert.equal(s.result, "pending");
  /* main 已經往前 → 整批過期 */
  const moved = st({ head: tip, rollup: GREEN }, sha("9"));
  s = run(["status", "batch/t5"], moved);
  assert.equal(s.result, "stale-main");
  assert.match(moved.text(), /整批過期/);
});

test("③ ciResult：舊式 StatusContext、重跑時有紅就紅", () => {
  const f = fakeEnv({ prs: {}, checks: { x: { head: "h", rollup: [{ __typename: "StatusContext", context: "verify", state: "SUCCESS" }, { __typename: "CheckRun", name: "guard-base", status: "COMPLETED", conclusion: "SUCCESS" }, { __typename: "CheckRun", name: "guard-base", status: "COMPLETED", conclusion: "FAILURE" }] } } });
  assert.equal(BM.ciResult(f.env.exec, ".", "x", "h").result, "red");
  assert.equal(BM.ciResult(f.env.exec, ".", "x", "other").result, "stale");
  assert.equal(BM.ciResult(f.env.exec, ".", "nope", "h").result, "none");
});

test("⑤ build 不收：抓到的頭跟 PR 頭不同、已關閉、batch/ 分支、自己的必要檢查不綠；計分規則檔照收但標出來", () => {
  const ctx = fakeEnv({ prs: {
    41: { headRefName: "w41", headRefOid: sha("1"), fetched: sha("f") },
    42: { headRefName: "w42", headRefOid: sha("2"), state: "CLOSED" },
    43: { headRefName: "batch/old", headRefOid: sha("3") },
    44: { headRefName: "w44", headRefOid: sha("4"), ci: RED },
    47: { headRefName: "w47", headRefOid: sha("7"), ci: RUNNING },
    45: { headRefName: "w45", headRefOid: sha("5"), files: [".github/workflows/verify.yml", "source/a.js"] },
    46: { headRefName: "w46", headRefOid: sha("6"), files: ["source/b.js"] } } });
  const r = run(["build", "41", "42", "43", "44", "47", "45", "46", "--name", "batch/t6"], ctx);
  assert.deepEqual(r.entries.map((e) => e.pr), [45, 46]);
  const why = Object.fromEntries(r.skipped.map((x) => [x.pr, x.reason]));
  assert.match(why[41], /不同/);
  assert.match(why[42], /CLOSED/);
  assert.match(why[43], /整批分支/);
  assert.match(why[44], /不是全綠/);
  assert.match(why[47], /不是全綠/);
  assert.deepEqual(r.entries[0].scoring, [".github/workflows/verify.yml"]);
  assert.deepEqual(r.entries[1].scoring, []);
  assert.match(ctx.text(), /#45 .*計分規則 PR/);
  assert.doesNotMatch(ctx.text(), /#46 .*計分規則/);
  /* 沒合併任何東西、41 的頭不同就沒進 merge */
  assert.equal(ran(ctx, (c) => c[1] === "merge" && c.includes(sha("f"))), false);
  assert.equal(BM.isScoringPath("source/xiangqi-lab/tools/base-guard.cjs"), true);
  assert.equal(BM.isScoringPath("source/xiangqi-android/scripts/p0-gate.js"), true);
  assert.equal(BM.isScoringPath("AGENTS.md"), true);
  assert.equal(BM.isScoringPath("source/xiangqi-db/m/02-shell.js"), false);
});

test("⑤ 綠燈時某支 PR 頭變了或已關閉 → 整批過期，不印合併指令", () => {
  const prs = { 51: { headRefName: "a", headRefOid: sha("1") }, 52: { headRefName: "b", headRefOid: sha("2") } };
  const ctx = fakeEnv({ prs });
  const tip = run(["build", "51", "52", "--name", "batch/t7"], ctx).entries[1].commit;
  const st = (p) => fakeEnv({ prs: p, checks: { "batch/t7": { head: tip, rollup: GREEN, number: 601 } }, gitDir: ctx.gitDir });
  const pushed = st({ ...prs, 52: { headRefName: "b", headRefOid: sha("9") } });
  let s = run(["status", "batch/t7"], pushed);
  assert.equal(s.result, "stale-main");
  assert.match(pushed.text(), /#52 的頭變了/);
  assert.doesNotMatch(pushed.text(), /gh pr merge/);
  const closed = st({ ...prs, 51: { headRefName: "a", headRefOid: sha("1"), state: "CLOSED" } });
  s = run(["status", "batch/t7"], closed);
  assert.equal(s.result, "stale-main");
  assert.match(closed.text(), /#51 的頭變了或已不是開著的/);
  assert.doesNotMatch(closed.text(), /gh pr merge/);
});

test("⑤ ciResult：重跑先紅後綠照樣算紅（兩種順序都要紅）", () => {
  const v = (c) => ({ __typename: "CheckRun", name: "verify", status: "COMPLETED", conclusion: c });
  const g = { __typename: "CheckRun", name: "guard-base", status: "COMPLETED", conclusion: "SUCCESS" };
  const f = fakeEnv({ prs: {}, checks: { rg: { head: "h", rollup: [v("FAILURE"), v("SUCCESS"), g] }, gr: { head: "h", rollup: [v("SUCCESS"), v("FAILURE"), g] } } });
  assert.equal(BM.ciResult(f.env.exec, ".", "rg", "h").result, "red");
  assert.equal(BM.ciResult(f.env.exec, ".", "gr", "h").result, "red");
});

test("⑤ testkinds.js：PR 刪掉祖先版的結尾行（就算也新增了登記）不能自動合", () => {
  const theirs = ["// 標頭", TKH, tkLine("w1"), tkLine("w3"), "]);"].join("\n");
  assert.equal(BM.mergeTestkinds(tk("w1", "w2"), tk("w1"), theirs), null);
});

test("⑤ 整批裡沒包含的 PR（衝突被跳過的）綠燈後不能出現在關閉指令裡", () => {
  const prs = { 61: { headRefName: "a", headRefOid: sha("1") }, 62: { headRefName: "b", headRefOid: sha("2"), conflict: ["source/a.js"] }, 63: { headRefName: "c", headRefOid: sha("3") } };
  const ctx = fakeEnv({ prs });
  const b = run(["build", "61", "62", "63", "--name", "batch/t8"], ctx);
  assert.deepEqual(b.entries.map((e) => e.pr), [61, 63]);
  const tip = b.entries[1].commit;
  const g = fakeEnv({ prs, checks: { "batch/t8": { head: tip, rollup: GREEN, number: 602 } }, gitDir: ctx.gitDir });
  assert.equal(run(["status", "batch/t8"], g).result, "green");
  assert.match(g.text(), /gh pr close 61 /);
  assert.match(g.text(), /gh pr close 63 /);
  assert.doesNotMatch(g.text(), /gh pr close 62\b/, "被跳過的 #62 不能關");
  assert.equal((g.text().match(/gh pr close /g) || []).length, 2, "只關整批裡的兩支");
});

test("⑤ 計分規則清單涵蓋守門清單的檔", () => {
  for (const f of ["source/run-tests.js", "source/check-build.js", "source/xiangqi-lab/tools/testkinds.js", "source/xiangqi-lab/tools/verify-all.js", "source/xiangqi-lab/tools/oss-scan.js", "source/xiangqi-ios/scripts/check-native.js", "source/xiangqi-ios/scripts/p03d/test-p03d.cjs", "source/xiangqi-ios/scripts/test-canary-www.cjs"])
    assert.equal(BM.isScoringPath(f), true, f);
  assert.equal(BM.isScoringPath("source/xiangqi-lab/tools/test-w331-batch-merge-1203.js"), false);
});
