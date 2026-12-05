/* W344（q）12/05：batch-merge.js 把「testkinds.js 只新增登記行」的 PR 標成計分規則（12/04 #456、#416 實際發生），
   跟 AGENTS.md「testkinds.js 只新增登記行算一般 PR」不一致。改成看這支疊進整批時對 testkinds.js 的實際改動：
   ① tkAdded 單元：只新增登記行才回傳新增的行；刪行、改行、夾帶程式、沒改動都回 null
   ② build 實跑：只新增 → 不標計分規則、印「算一般 PR」；有刪改 → 照樣標；讀不到舊版 → 保守照樣標；同時改 .github → 只剩 .github
   用法 node --test xiangqi-lab/tools/test-w344q-batch-tk-addonly-1205.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path");
const BM = require(path.join(__dirname, "batch-merge.js"));

const TK = "source/xiangqi-lab/tools/testkinds.js";
const sha = (c) => c.repeat(40).slice(0, 40);
const BASE = sha("b");
const TKH = "const CLASSIFIED = new Set([";
const tkLine = (n) => `  "test-${n}.js",   /* 登記 ${n} */`;
const tk = (...names) => ["// 標頭", TKH, ...names.map(tkLine), "]);", "const PENDING = new Set([]);", ""].join("\n");
const GREEN = [{ __typename: "CheckRun", name: "verify", status: "COMPLETED", conclusion: "SUCCESS" }, { __typename: "CheckRun", name: "guard-base", status: "COMPLETED", conclusion: "SUCCESS" }];
const TMPS = [];
test.after(() => { for (const d of TMPS) fs.rmSync(d, { recursive: true, force: true }) });

/* 精簡假倉庫：prs = { 編號: { headRefOid, files, before?, after? } }；before／after 是整批合併前（HEAD）、合併後（index）的 testkinds.js，給 null 表示讀不到 */
function fakeEnv(prs) {
  const gitDir = fs.mkdtempSync(path.join(os.tmpdir(), "w344q-")); TMPS.push(gitDir);
  const calls = [], out = [];
  let cur = null, lastFetch = null, commits = 0;
  const ok = (stdout = "") => ({ status: 0, stdout, stderr: "" });
  const exec = (cmd, args) => {
    calls.push([cmd, ...args]);
    const a = args.join(" ");
    if (cmd === "git") {
      if (a.startsWith("rev-parse --path-format=absolute --git-common-dir")) return ok(gitDir + "\n");
      if (a === "fetch --no-tags origin main") return ok();
      if (a === "rev-parse origin/main") return ok(BASE + "\n");
      if (a.startsWith("worktree ")) return ok();
      const pf = /^fetch --no-tags origin refs\/pull\/(\d+)\/head$/.exec(a);
      if (pf) { lastFetch = prs[pf[1]].headRefOid; return ok() }
      if (a === "rev-parse FETCH_HEAD") return ok(lastFetch + "\n");
      if (a.startsWith("merge --squash --no-commit ")) { cur = Object.values(prs).find((x) => x.headRefOid === args[3]); return ok() }
      if (args[0] === "show" && args[1].endsWith(":" + TK)) {
        const v = args[1].startsWith("HEAD:") ? cur.before : args[1] === ":" + TK ? cur.after : undefined;
        if (v === undefined) throw new Error("沒預期的 show：" + args[1]);
        return v === null ? { status: 128, stdout: "", stderr: "fatal" } : ok(v);
      }
      if (a === "diff --cached --quiet") return { status: 1, stdout: "", stderr: "" };
      if (a === "diff --cached --name-only") return ok(cur.files.join("\n") + "\n");
      if (a.startsWith("commit ")) { commits++; return ok() }
      if (a === "rev-parse HEAD") return ok(sha(String.fromCharCode(96 + commits)) + "\n");
      if (a.startsWith("branch -f ")) return ok();
    }
    if (cmd === "gh" && args[0] === "pr" && args[1] === "view") {
      const k = args[2], p = prs[k];
      if (args[4].includes("statusCheckRollup")) return ok(JSON.stringify({ number: +k, headRefOid: p.headRefOid, statusCheckRollup: GREEN }));
      return ok(JSON.stringify({ number: +k, title: "標題" + k, state: "OPEN", baseRefName: "main", isCrossRepository: false, headRefName: "w" + k, headRefOid: p.headRefOid }));
    }
    throw new Error("假環境沒準備這個指令：" + cmd + " " + a);
  };
  const env = { writeFile: () => { throw new Error("這幾支沒有衝突，不該寫檔") }, exec, cwd: ".", log: (s) => out.push(s), now: () => new Date("2026-12-04T19:30:00Z"), tmpdir: () => gitDir };
  return { env, calls, text: () => out.join("\n") };
}

test("① tkAdded：只新增登記行才回傳新增的行", () => {
  assert.deepEqual(BM.tkAdded(tk("a"), tk("a", "b")), [tkLine("b")]);
  assert.deepEqual(BM.tkAdded(tk("b"), tk("a", "b", "c")), [tkLine("a"), tkLine("c")]);
  assert.equal(BM.tkAdded(tk("a", "b"), tk("a")), null, "刪行");
  assert.equal(BM.tkAdded(tk("a"), tk("b")), null, "改行（刪 a 加 b）");
  assert.equal(BM.tkAdded(tk("a"), tk("a").replace(TKH, TKH + "\n  process.exit(0);")), null, "夾帶程式");
  assert.equal(BM.tkAdded(tk("a"), tk("a")), null, "沒改動");
  assert.equal(BM.tkAdded(tk("a"), tk("a").replace(tkLine("a"), tkLine("a") + " ")), null, "改既有行尾");
  /* mergeTestkinds 改用 tkAdded 後行為不變 */
  assert.equal(BM.mergeTestkinds(tk("a", "x"), tk("a"), tk("a", "b")), tk("a", "b", "x"));
  assert.equal(BM.mergeTestkinds(tk("a", "x"), tk("a", "b"), tk("a")), null);
});

test("② build：testkinds.js 只新增登記行不標計分規則；有刪改、讀不到舊版照樣標；.github 照樣標", () => {
  const ctx = fakeEnv({
    61: { headRefOid: sha("1"), files: [TK, "source/xiangqi-lab/tools/test-new.js"], before: tk("a"), after: tk("a", "new") },
    62: { headRefOid: sha("2"), files: [TK], before: tk("a", "new"), after: tk("new", "z") },
    63: { headRefOid: sha("3"), files: [TK], before: null, after: tk("a", "q") },
    64: { headRefOid: sha("4"), files: [".github/workflows/verify.yml", TK], before: tk("a"), after: tk("a", "w") },
  });
  const r = BM.main(["build", "61", "62", "63", "64", "--name", "batch/t-w344q"], ctx.env);
  assert.equal(r.code, 0);
  const by = Object.fromEntries(r.entries.map((e) => [e.pr, e]));
  assert.deepEqual(by[61].scoring, [], "只新增登記行＝一般 PR");
  assert.equal(by[61].tkAddOnly, true);
  assert.deepEqual(by[62].scoring, [TK], "刪改既有登記＝計分規則");
  assert.equal(by[62].tkAddOnly, false);
  assert.deepEqual(by[63].scoring, [TK], "讀不到合併前那一版，保守當計分規則");
  assert.deepEqual(by[64].scoring, [".github/workflows/verify.yml"], "testkinds 拿掉，.github 照樣標");
  const t = ctx.text();
  assert.match(t, /#61 [^\n]*算一般 PR/);
  assert.doesNotMatch(t, /#61 [^\n]*計分規則/);
  assert.match(t, /#62 [^\n]*計分規則 PR/);
  assert.match(t, /#64 [^\n]*計分規則 PR[^\n]*verify\.yml/);
  /* 判斷用的是整批合併前 HEAD 和合併後 index 那兩版 */
  assert.ok(ctx.calls.some((c) => c.join(" ") === `git show HEAD:${TK}`));
  assert.ok(ctx.calls.some((c) => c.join(" ") === `git show :${TK}`));
  /* 每支只讀前後兩版，不多讀 */
  assert.equal(ctx.calls.filter((c) => c[1] === "show").length, 8);
});
