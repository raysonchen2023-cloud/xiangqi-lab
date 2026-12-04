// 12/03 W69 後續（#251 審查建議 2）：source/run-tests.js 複製 source/ 底下的資料夾時照 .gitignore 過濾。
// 做法：把真的 run-tests.js 複製到暫存資料夾裡組一個迷你倉庫，用它跑一支探針測試，探針回報暫存副本裡有哪些檔。
//   ① 在 git 倉庫裡：被 .gitignore 忽略的檔（node_modules、建置產物、xcuserdata、本機私密檔）不會被複製；追蹤中的、還沒 git add 但沒被忽略的會
//   ② 不在 git 倉庫裡（公開副本沒有 .git）：照原本整個資料夾全複製（安全退路）
//   ③ 改壞驗證：把 filter 拿掉，①要變紅（被忽略的檔又被複製進去）
"use strict";
const test = require("node:test"), assert = require("node:assert");
const fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");

const RT = [path.resolve(__dirname, "..", "site", "source", "run-tests.js"), path.resolve(__dirname, "..", "..", "run-tests.js")].find(f => fs.existsSync(f));
const REAL = fs.readFileSync(RT, "utf8");

/* 探針：在暫存副本的 xiangqi-lab/tools 跑，記下每個檔在不在 */
const PROBE = `"use strict";
const fs = require("fs"), path = require("path");
const W = path.resolve(__dirname, "..", "..");
const ask = JSON.parse(process.env.W69_ASK), got = {};
for (const f of ask) got[f] = fs.existsSync(path.join(W, f));
fs.writeFileSync(process.env.W69_OUT, JSON.stringify(got));
require("node:test")("探針", () => {});
`;

const TRACKED = ["xiangqi-db/keep.json", "xiangqi-lab/src/a.js", "xiangqi-ios/App/main.swift", "xiangqi-android/app/build.gradle"];
const IGNORED = ["xiangqi-lab/node_modules/pkg/index.js", "xiangqi-ios/App/xcuserdata/me.xcuserdatad/x.plist", "xiangqi-ios/www/index.html",
  "xiangqi-android/app/build/out.apk", "xiangqi-db/secret.local.json"];
const UNTRACKED = ["xiangqi-lab/src/new-not-added.js"];
const ALL = [...TRACKED, ...IGNORED, ...UNTRACKED];

/* 乾淨的 git 環境：不讓外層的 GIT_DIR 等變數影響；GIT_CEILING_DIRECTORIES 讓「不在倉庫裡」那組不會往上找到別的倉庫 */
function cleanEnv(ceil) {
  const e = { ...process.env };
  for (const k of Object.keys(e)) if (/^GIT_/.test(k) || k === "XQ_ASSERT_DIR") delete e[k];   // XQ_ASSERT_DIR：CI 斷言計數器的變數，不拿掉的話迷你倉庫裡的探針會被算成「0 次斷言」
  delete e.NODE_TEST_CONTEXT;   // 外層 node --test 留的變數，不拿掉的話裡面那層 node --test 不會照常跑探針
  e.GIT_CEILING_DIRECTORIES = ceil;
  return e;
}

function makeRepo(src, { git }) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "w69gi-"));
  const repo = path.join(root, "repo"), S = path.join(repo, "source");
  const put = (rel, txt) => { const f = path.join(S, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, txt) };
  fs.mkdirSync(S, { recursive: true });
  fs.writeFileSync(path.join(S, "run-tests.js"), src);
  put("xiangqi-referee.js", "// 假的\n");
  put("xiangqi-lab/tools/test-probe.js", PROBE);
  for (const f of ALL) put(f, "x\n");
  fs.writeFileSync(path.join(repo, ".gitignore"), "node_modules/\nxcuserdata/\nsource/xiangqi-ios/www/\nbuild/\n*.local.json\n");
  const env = cleanEnv(root);
  if (git) {
    const g = (...a) => cp.execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", ...a], { cwd: repo, env, stdio: "pipe" });
    g("init", "-q");
    g("add", "-A");
    for (const f of UNTRACKED) g("rm", "-q", "--cached", path.join("source", f));
    g("commit", "-q", "-m", "init");
  }
  return { root, repo, env };
}

function runProbe(src, opt) {
  const { root, repo, env } = makeRepo(src, opt);
  try {
    const out = path.join(root, "probe.json");
    const r = cp.spawnSync(process.execPath, [path.join(repo, "source", "run-tests.js"), "test-probe.js"],
      { cwd: repo, env: { ...env, W69_ASK: JSON.stringify(ALL), W69_OUT: out }, encoding: "utf8" });
    assert.equal(r.status, 0, "run-tests 結束代碼要是 0：" + r.stdout + r.stderr);
    return JSON.parse(fs.readFileSync(out, "utf8"));
  } finally { fs.rmSync(root, { recursive: true, force: true }) }
}

const hasGit = cp.spawnSync("git", ["--version"]).status === 0;

test("① git 倉庫裡：被 .gitignore 忽略的檔不複製，追蹤中的和沒被忽略的新檔照常複製", { skip: hasGit ? false : "沒有 git" }, () => {
  const got = runProbe(REAL, { git: true });
  for (const f of TRACKED) assert.equal(got[f], true, "追蹤中的要複製：" + f);
  for (const f of UNTRACKED) assert.equal(got[f], true, "還沒 git add、沒被忽略的要複製：" + f);
  for (const f of IGNORED) assert.equal(got[f], false, "被忽略的不能複製：" + f);
});

test("② 不在 git 倉庫裡（公開副本）：照原本全複製", () => {
  const got = runProbe(REAL, { git: false });
  for (const f of ALL) assert.equal(got[f], true, "退路要全複製：" + f);
});

test("③ 改壞驗證：拿掉 filter 後①要抓得到被忽略的檔被複製", { skip: hasGit ? false : "沒有 git" }, () => {
  const MARK = "...(gitKeep ? { filter:";
  assert.ok(REAL.includes(MARK), "找不到要改壞的那一段");
  const broken = REAL.replace(MARK, "...(false ? { filter:");
  assert.notEqual(broken, REAL, "改壞要真的套上");
  const got = runProbe(broken, { git: true });
  assert.ok(IGNORED.every(f => got[f] === true), "改壞版應該把被忽略的檔也複製進去（對照組）");
});
