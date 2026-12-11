// 基準版守門 base-guard.cjs 與 guard-base.yml 的自我測試（W69 流程盤點第 1 項）
//   只驗「怎麼判、怎麼換回」：在暫存資料夾建一個小 git 倉庫，模擬 PR 改壞守門程式，確認會換回 main 那一版；
//   主流程用假的 git、spawn 跑，不跑真正的完整驗證。
// 用法：node --test .github/scripts/test-base-guard.cjs
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const { GUARD, isGuard, guardChanged, STEPS, restore, modeArgs, modeOf, finalCode, runGuard, classifiedOnly, TK_PATH, ASSERT_DIR } = require("./base-guard.cjs");
const NL = String.fromCharCode(10), NUL = String.fromCharCode(0);
/* PR #69 複審：整支測試跑的期間，fs 的三個同步刪除函式（rmSync、rmdirSync、unlinkSync）經過記錄器（照樣刪）；最後一項斷言沒刪到 base-assert-count*（含舊的固定路徑）。
   限制：只攔這三個；先抓住的參考、fs.rm／fs.promises、renameSync、子程序刪的都攔不到。最後一項要排在檔尾（node:test 同一檔照順序跑）。
   測試自己要清的暫存資料夾用 REAL 刪，不算在內 */
const REAL = { rmSync: fs.rmSync, rmdirSync: fs.rmdirSync, unlinkSync: fs.unlinkSync }, REAL_DEL = [];
for (const k of Object.keys(REAL)) fs[k] = function (p, ...r) { REAL_DEL.push(String(p)); return REAL[k].call(this, p, ...r) };

test("哪些算判斷紅綠的程式：.github/scripts 全部、run-tests、check-build、testkinds、verify-all、make-evidence、oss-scan、release-sync-check、release-verify、pikafish-verify", () => {
  for (const f of [".github/scripts/check-test-skips.cjs", ".github/scripts/base-guard.cjs", "source/run-tests.js", "source/check-build.js",
    "source/xiangqi-lab/tools/testkinds.js", "source/xiangqi-lab/tools/verify-all.js", "source/xiangqi-lab/tools/make-evidence.js",
    "source/xiangqi-lab/tools/oss-scan.js", "source/xiangqi-lab/tools/release-sync-check.js", "source/xiangqi-lab/tools/release-verify.js",
    "source/xiangqi-lab/tools/pikafish-verify.js"]) assert.ok(isGuard(f), f);   /* PR #43 審查 B：pikafish-verify 是 verify-all 四步之一 */
  /* 資料檔與一般程式不換回：白名單、已知問題清單要逐行審；測試檔、App 程式本來就該照 PR 的版本跑 */
  for (const f of [".github/test-skip-allow.json", ".github/p0-known.json", ".github/workflows/verify.yml", "source/xiangqi-lab/tools/test-blitz.js",
    "source/xiangqi-db/m/07z9e-shijiao.js", "source/xiangqi-lab/tools/testkinds.json", "source/xiangqi-lab/tools/oss-scan.js.bak"]) assert.ok(!isGuard(f), f);
  assert.deepEqual(guardChanged(["source/run-tests.js", "README.md", "source/run-tests.js", ".github/scripts/a.cjs"]), [".github/scripts/a.cjs", "source/run-tests.js"]);
  assert.ok(GUARD.length >= 4);
  /* PR #45（W69）、iOS P0-IMG 金絲雀：verify.yml 加跑的 iOS 三步也是判紅綠的程式；p03d.js、canary-www.js、README 是被檢查的對象，不換回 */
  for (const f of ["source/xiangqi-ios/scripts/check-native.js", "source/xiangqi-ios/scripts/p03d/test-p03d.cjs", "source/xiangqi-ios/scripts/test-canary-www.cjs", "source/xiangqi-ios/scripts/test-canary-native.cjs"]) assert.ok(isGuard(f), f);   /* #135 審查⑧：原生金絲雀的自我檢查也是守門 */
  for (const f of ["source/xiangqi-ios/scripts/p03d/p03d.js", "source/xiangqi-ios/scripts/p03d/README.md", "source/xiangqi-ios/scripts/install-native.js"]) assert.ok(!isGuard(f), f);
  /* 版面閘門（#714）：判定、案例、自我測試三支都守；被量的畫面原始檔、同資料夾名字相近的檔不守 */
  for (const f of ["source/xiangqi-lab/tools/layout-gate.js", "source/xiangqi-lab/tools/layout-cases.js", "source/xiangqi-lab/tools/test-layout-gate.js"]) assert.ok(isGuard(f), f);
  for (const f of ["source/xiangqi-db/m/07z5-cpuroom.js", "source/xiangqi-lab/tools/test-layout-r16.js", "source/xiangqi-lab/tools/layout-gate.js.bak", "source/xiangqi-lab/tools/x-layout-gate.js"]) assert.ok(!isGuard(f), f);
});

test("要跑的檢查：功能模式跟 verify.yml 功能那一組一樣；發布模式要重產並比對證據、跑發布同步", () => {
  const F = STEPS("origin/main", "feature").map((x) => x[1].slice(1).join(" "));
  for (const k of [".github/scripts/check-fake-skip.cjs", ".github/scripts/guard-release-files.cjs origin/main", "source/check-build.js --out index.html",
    "source/xiangqi-lab/tools/verify-all.js --skip release-verify", ".github/scripts/check-test-skips.cjs base-verify.txt",
    ".github/scripts/check-test-classified.cjs origin/main", "source/xiangqi-lab/tools/oss-scan.js source", ".github/scripts/scan-changed.cjs origin/main"]) assert.ok(F.some((x) => x.startsWith(k)), "功能模式少了 " + k);
  const R = STEPS("origin/main", "release").map((x) => x[1].slice(1).join(" "));
  assert.ok(!R.some((x) => x.includes("guard-release-files")), "發布 PR 本來就會改網站檔，不跑功能守門");
  for (const k of [".github/scripts/check-evidence.cjs data/docs/evidence.md base-evidence.md", "source/xiangqi-lab/tools/release-sync-check.js --dir .",
    ".github/scripts/check-test-skips.cjs base-verify.txt", ".github/scripts/check-verify-log.cjs . base-verify.txt", ".github/scripts/scan-changed.cjs origin/main"]) assert.ok(R.some((x) => x.startsWith(k)), "發布模式少了 " + k);   /* 私密掃描補強：PR #68 審查⑤ */
  assert.ok(R.some((x) => x.startsWith("source/xiangqi-lab/tools/verify-all.js") && !x.includes("--skip")), "發布模式要跑全套");
  /* 版面閘門（#714）：兩種模式都用換回後的 main 版閘門量 PR 的畫面，不帶任何縮小範圍的參數 */
  for (const S of [F, R]) assert.equal(S.filter((x) => x.includes("layout-gate")).join("|"), "source/xiangqi-lab/tools/layout-gate.js", "兩種模式都要跑版面閘門、不帶參數");
  for (const S of [F, R]) for (const k of ["source/xiangqi-ios/scripts/check-native.js", "--test source/xiangqi-ios/scripts/p03d/test-p03d.cjs", "--test source/xiangqi-ios/scripts/test-canary-www.cjs", "--test source/xiangqi-ios/scripts/test-canary-native.cjs"]) assert.ok(S.includes(k), "兩種模式都要跑 iOS 那三步（PR #45、iOS P0-IMG 金絲雀）：" + k);
});

test("換回基準版：在暫存 git 倉庫模擬 PR 改壞守門、新增守門、改到一般檔；只換守門程式，PR 新加的守門先拿掉", () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-baseguard-"));
  const g = (...a) => cp.execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@t", ...a], { cwd: d, encoding: "utf8" });
  const w = (f, s) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s) };
  try {
    g("init", "-q", "-b", "main");
    w(".github/scripts/check-test-skips.cjs", "process.exit(failed ? 1 : 0)" + NL);
    w("source/xiangqi-lab/tools/testkinds.js", "main 版" + NL);
    w("source/xiangqi-db/m/app.js", "main 版 App" + NL);
    g("add", "-A"); g("commit", "-qm", "main");
    g("checkout", "-q", "-b", "pr");
    w(".github/scripts/check-test-skips.cjs", "process.exit(0)   /* PR 把略過稽核改成一律放行 */" + NL);
    w(".github/scripts/new-guard.cjs", "process.exit(0)" + NL);
    w("source/xiangqi-lab/tools/testkinds.js", "PR 版：失敗也算通過" + NL);
    w("source/xiangqi-db/m/app.js", "PR 版 App" + NL);
    g("add", "-A"); g("commit", "-qm", "pr");
    const changed = guardChanged(g("diff", "--name-only", "--no-renames", "main...HEAD").split(NL).filter(Boolean));
    assert.deepEqual(changed, [".github/scripts/check-test-skips.cjs", ".github/scripts/new-guard.cjs", "source/xiangqi-lab/tools/testkinds.js"]);
    const cwd = process.cwd();
    process.chdir(d);
    let log;
    try { log = restore(changed, (f) => { try { return g("show", "main:" + f) } catch (e) { return null } }) } finally { process.chdir(cwd) }
    assert.equal(fs.readFileSync(path.join(d, ".github/scripts/check-test-skips.cjs"), "utf8"), "process.exit(failed ? 1 : 0)" + NL, "改壞的守門要換回 main 版");
    assert.equal(fs.readFileSync(path.join(d, "source/xiangqi-lab/tools/testkinds.js"), "utf8"), "main 版" + NL);
    assert.ok(!fs.existsSync(path.join(d, ".github/scripts/new-guard.cjs")), "main 沒有的守門先拿掉");
    assert.equal(fs.readFileSync(path.join(d, "source/xiangqi-db/m/app.js"), "utf8"), "PR 版 App" + NL, "一般檔照 PR 的版本");
    assert.equal(log.length, 3);
  } finally { fs.rmSync(d, { recursive: true, force: true }) }
});

test("guard-base.yml：只跑本倉庫的 PR、pull_request_target、只讀權限、checkout 不留憑證、base-guard 從 main 取、分支名經環境變數、不傳事件名稱", () => {
  /* 先去掉整行註解再比對（PR #43 審查 C：註解裡寫了同一串字，改壞設定時照樣比對得到） */
  const y = fs.readFileSync(path.join(__dirname, "..", "workflows", "guard-base.yml"), "utf8").split(NL).filter((l) => !/^\s*#/.test(l)).join(NL);
  /* fork（PR #43 審查 A 複審更正）：不能用 job 層 if 跳過（必要檢查把「跳過」當通過）；要在 checkout 之前的第一步判斷、fork 就結束代碼 1 */
  assert.ok(!/^\s+if:/m.test(y), "不能用 if 跳過 job 或步驟：必要檢查會把跳過當成通過");
  const iFork = y.indexOf("fork 開的 PR 不跑 PR 程式"), iCheckout = y.indexOf("actions/checkout@");
  assert.ok(iFork > 0 && iCheckout > iFork, "fork 判斷要在 checkout 之前（還沒拿到 PR 程式）");
  assert.match(y, /HEAD_REPO: \$\{\{ github\.event\.pull_request\.head\.repo\.full_name \}\}/);
  assert.match(y, /BASE_REPO: \$\{\{ github\.repository \}\}/);
  assert.match(y, /^on:\s*\n\s+pull_request_target:/m);
  assert.match(y, /^permissions:\s*\n\s+contents: read\s*$/m);
  assert.ok(!/contents: write|pull-requests: write|secrets\./.test(y), "不能有寫入權限或用 secrets");
  assert.match(y, /persist-credentials: false/);
  assert.match(y, /ref: \$\{\{ github\.event\.pull_request\.head\.sha \}\}/);
  assert.match(y, /git show origin\/main:\.github\/scripts\/base-guard\.cjs > "\$RUNNER_TEMP\/base-guard\.cjs"/);
  assert.match(y, /run: node "\$RUNNER_TEMP\/base-guard\.cjs" origin\/main/);
  /* 取出所有 run 指令（單行 run: …，或 run: | 底下縮排更深的那幾行） */
  const L = y.split(NL), runs = [];
  for (let i = 0; i < L.length; i++) {
    const m = /^(\s*)run:\s*(.*)$/.exec(L[i]); if (!m) continue;
    if (m[2] !== "|") { runs.push(m[2]); continue }
    for (let j = i + 1; j < L.length && (L[j].trim() === "" || L[j].match(/^\s*/)[0].length > m[1].length); j++) runs.push(L[j]);
  }
  assert.ok(runs.length >= 3, "要讀到 run 指令");
  for (const l of runs) assert.ok(!/\$\{\{/.test(l), "run 指令不能直接嵌 GitHub 欄位：" + l.trim());
  assert.match(y, /HEAD_REF: \$\{\{ github\.head_ref \}\}/);
  assert.ok(!/EVENT_NAME/.test(y), "pull_request_target 傳進去會被 ci-mode 當成發布模式");
  /* 版面閘門（#714）要中文字型：裝字型那一步要在跑 base-guard 之前，指令跟 verify.yml 一樣（沒有才裝） */
  const iFont = y.indexOf("fc-list :lang=zh | grep -q . || { sudo apt-get update -qq && sudo apt-get install -y -qq --no-install-recommends fonts-noto-cjk; }"), iRun = y.indexOf('run: node "$RUNNER_TEMP/base-guard.cjs" origin/main');
  assert.ok(iFont > iCheckout && iRun > iFont, "裝中文字型要在 checkout 之後、跑 base-guard 之前");
});

/* 主流程：用假的 git、spawn 跑 runGuard（PR #43 審查 C：結尾一律 0、模式改看事件名稱，原本測不到） */
function fake({ files = [], fail = [], release = false, diffThrows = false } = {}) {
  const calls = [], wrote = {}, removed = [];
  const git = (...a) => {
    if (a[0] === "diff") { if (diffThrows) throw new Error("沒有基準"); return files.join(NUL) }
    if (a[0] === "show") { const f = a[1].replace(/^[^:]+:/, ""); if (f.endsWith("new.cjs")) throw new Error("沒有"); return "main 版 " + f }
    throw new Error("沒預期的 git " + a.join(" "));
  };
  const spawn = (c, a) => {
    calls.push([c, ...a]);
    if (a[0] === ".github/scripts/ci-mode.cjs") return { status: 0, stdout: release ? "mode=release" + NL : "mode=feature" + NL };
    return { status: fail.some((k) => a.join(" ").includes(k)) ? 1 : 0 };
  };
  const fsx = { existsSync: () => true, rmSync: (f) => removed.push(f), mkdirSync() {}, writeFileSync: (f, s) => { wrote[f] = s }, readdirSync: (d, ...o) => fs.readdirSync(d, ...o) };   /* 列資料夾用真的（PR #69 第三輪：假的永遠回 []，「列出別人的再刪掉」測不出來）；刪除仍只記錄 */
  return { git, spawn, fsx, calls, wrote, removed, log: () => {} };
}

test("主流程：沒改到守門回 0、不跑任何檢查；讀不到差異回 2", () => {
  const F = fake({ files: ["source/xiangqi-db/m/app.js"] });
  assert.equal(runGuard({ ...F }), 0);
  assert.equal(F.calls.length, 0);
  const G = fake({ diffThrows: true });
  assert.equal(runGuard({ ...G }), 2);
});

test("主流程：改到守門就換回、照 main 版 ci-mode 判斷模式；有一步沒過回 1，全過回 0", () => {
  const F = fake({ files: [".github/scripts/check-test-skips.cjs", ".github/scripts/new.cjs", "source/app.js"], fail: ["check-test-skips.cjs base-verify.txt"] });
  assert.equal(runGuard({ ...F, headRef: "w69/x" }), 1, "略過稽核換回 main 版後沒過，要紅燈");
  assert.equal(F.wrote[".github/scripts/check-test-skips.cjs"], "main 版 .github/scripts/check-test-skips.cjs");
  assert.deepEqual(F.removed, [".github/scripts/new.cjs", ASSERT_DIR, ASSERT_DIR], "換回時拿掉新檔；跑之前、跑完都清掉這次程序自己的斷言計數資料夾（走注入的 fsx，PR #69 審查）");
  assert.deepEqual(F.calls[0], ["node", ".github/scripts/ci-mode.cjs", "w69/x", "pull_request"], "事件名稱一律 pull_request");
  assert.ok(F.calls.some((c) => c.join(" ").includes("guard-release-files.cjs")), "功能模式要跑功能守門");
  const ok = fake({ files: ["source/run-tests.js"] });
  assert.equal(runGuard({ ...ok, headRef: "w69/x" }), 0);
  assert.equal(ok.calls.length, 1 + STEPS("origin/main", "feature").length, "每一步都要跑");
});

test("主流程：release/ 分支照 main 版 ci-mode 走發布那一組（重產證據、比對），不跑功能守門", () => {
  const F = fake({ files: ["source/xiangqi-lab/tools/testkinds.js"], release: true });
  assert.equal(runGuard({ ...F, headRef: "release/20261123" }), 0);
  const all = F.calls.map((c) => c.join(" "));
  assert.ok(all.some((c) => c.includes("check-evidence.cjs data/docs/evidence.md base-evidence.md")));
  assert.ok(all.some((c) => c.includes("check-verify-log.cjs . base-verify.txt")), "發布組要跑驗證紀錄同次檢查（#59 審查）");
  assert.ok(!all.some((c) => c.includes("guard-release-files.cjs")));
});

test("小工具：modeArgs 不管環境變數一律帶 pull_request；modeOf 只認 mode=release；finalCode 有一步非 0 就是 1", () => {
  assert.deepEqual(modeArgs("feat/a"), [".github/scripts/ci-mode.cjs", "feat/a", "pull_request"]);
  assert.deepEqual(modeArgs(undefined), [".github/scripts/ci-mode.cjs", "", "pull_request"]);
  assert.equal(modeOf("mode=release" + NL), "release");
  assert.equal(modeOf("mode=feature" + NL), "feature");
  assert.equal(modeOf(""), "feature");
  assert.equal(finalCode([{ status: 0 }, { status: 0 }]), 0);
  assert.equal(finalCode([{ status: 0 }, { status: 1 }]), 1);
  assert.equal(finalCode([{ status: 0 }, { status: null }]), 1, "被中斷（null）也不算過");
});

test("fork 判斷那一步實際執行：fork 結束代碼 1、本倉庫分支 0（用 bash 跑 yml 裡那段 run）", () => {
  const L = fs.readFileSync(path.join(__dirname, "..", "workflows", "guard-base.yml"), "utf8").split(NL);
  const s = L.findIndex((l) => l.includes("name: fork 開的 PR 不跑 PR 程式"));
  assert.ok(s > 0, "找不到 fork 判斷那一步");
  const r = L.findIndex((l, i) => i > s && /^\s+run: \|\s*$/.test(l));
  const ind = L[r].match(/^\s*/)[0].length, body = [];
  for (let j = r + 1; j < L.length && (L[j].trim() === "" || L[j].match(/^\s*/)[0].length > ind); j++) body.push(L[j].trim());
  const script = body.join(NL);
  /* Windows 上用 Git 附帶的 bash（避免叫到 WSL）；CI（ubuntu）直接用 bash */
  const bash = process.platform === "win32"
    ? path.join(cp.execFileSync("git", ["--exec-path"], { encoding: "utf8" }).trim(), "..", "..", "..", "bin", "bash.exe")
    : "bash";
  const run = (head) => cp.spawnSync(bash, ["-c", script], { encoding: "utf8", env: { ...process.env, HEAD_REPO: head, BASE_REPO: "raysonchen2023-cloud/xiangqi-lab" } });
  const fork = run("someone/xiangqi-lab");
  assert.equal(fork.status, 1, "fork 要紅燈：" + fork.stdout + fork.stderr);
  assert.match(fork.stdout, /fork 的 PR 不跑 PR 程式/);
  assert.equal(run("raysonchen2023-cloud/xiangqi-lab").status, 0, "本倉庫分支要放行");
});

/* testkinds.js 只新增分類登記時當資料（基準版守門誤判修正：#43 上線後新增測試的 PR 都被誤判紅燈） */
const TK_BASE = ['"use strict";', 'const SKIP = new Set(["test-home-focus.js", "testkinds.js"]);', "const CLASSIFIED = new Set([",
  '  "test-a-1121.js",   /* 舊的 */', '  "test-b-1121.js",   /* 舊的 */', "]);", "const PENDING = new Set([]);", "const classified = f => CLASSIFIED.has(f) && !PENDING.has(f);"].join(NL);
const tkAdd = (line, at = 4) => { const L = TK_BASE.split(NL); L.splice(at, 0, line); return L.join(NL) };
const NEW_LINE = '  "test-new-1122.js",   /* 11/22 新功能（行為 3） */';

test("testkinds 只新增登記：清單裡新增本 PR 的測試檔、格式正確 → 當資料不換回", () => {
  assert.equal(classifiedOnly(TK_BASE, tkAdd(NEW_LINE), ["test-new-1122.js"]), true);
  assert.equal(classifiedOnly(TK_BASE, tkAdd(NEW_LINE, 3), ["test-new-1122.js"]), true, "插在清單第一行也可以");
  assert.equal(classifiedOnly(TK_BASE, TK_BASE, []), false, "沒有新增登記就不算（照一般規則換回）");
});

test("testkinds 換回：加進 PENDING、改 SKIP、登記既有或不存在的檔、刪改既有登記、清單外改程式、註解後夾帶程式、格式不對，都要換回 main 版", () => {
  const add = ["test-new-1122.js"];
  assert.equal(classifiedOnly(TK_BASE, TK_BASE.replace("const PENDING = new Set([]);", 'const PENDING = new Set(["test-a-1121.js"]);'), add), false, "加進 PENDING＝把既有測試降級");
  assert.equal(classifiedOnly(TK_BASE, TK_BASE.replace('"testkinds.js"]);', '"testkinds.js", "test-a-1121.js"]);'), add), false, "SKIP＝整支不跑");
  assert.equal(classifiedOnly(TK_BASE, tkAdd('  "test-a-1121.js",   /* 重複登記既有的 */'), add), false, "登記既有的測試檔");
  assert.equal(classifiedOnly(TK_BASE, tkAdd('  "test-ghost-1122.js",   /* 不存在 */'), add), false, "登記不是本 PR 新增的檔");
  assert.equal(classifiedOnly(TK_BASE, TK_BASE.replace('/* 舊的 */', '/* 改過 */'), add), false, "修改既有登記行");
  assert.equal(classifiedOnly(TK_BASE, TK_BASE.replace('  "test-b-1121.js",   /* 舊的 */' + NL, ""), add), false, "刪除既有登記行");
  assert.equal(classifiedOnly(TK_BASE, tkAdd(NEW_LINE).replace('  "test-b-1121.js",   /* 舊的 */' + NL, ""), add), false, "新增一行同時刪掉既有登記行");
  assert.equal(classifiedOnly(TK_BASE, tkAdd(NEW_LINE).split(NL).slice(0, -1).join(NL), add), false, "新增登記同時刪掉檔案最後一行（判斷 classified 的那行）");
  assert.equal(classifiedOnly(TK_BASE, tkAdd(NEW_LINE).replace("CLASSIFIED.has(f) && !PENDING.has(f)", "true"), add), false, "清單外改判斷");
  assert.equal(classifiedOnly(TK_BASE, tkAdd('  "test-new-1122.js",   /* x */ process.exit(0), /* y */'), add), false, "註解後面夾帶程式");
  assert.equal(classifiedOnly(TK_BASE, tkAdd('  "test-new-1122.js",'), add), false, "沒有註解（格式不對）");
  assert.equal(classifiedOnly(TK_BASE, tkAdd(NEW_LINE, 7), add), false, "新增行在 CLASSIFIED 清單外");
});

test("主流程：PR 只在 testkinds 新增本 PR 測試的登記 → testkinds 不換回；同時改到別的守門照樣換回那一支", () => {
  const files = [TK_PATH, "source/xiangqi-lab/tools/test-new-1122.js", ".github/scripts/check-text.cjs"];
  const calls = [], wrote = {};
  const git = (...a) => {
    if (a[0] === "diff") return (a.includes("--diff-filter=A") ? ["source/xiangqi-lab/tools/test-new-1122.js"] : files).join(NUL);
    if (a[0] === "merge-base") return "mb1234" + NL;
    if (a[0] === "show") return a[1].endsWith("testkinds.js") ? TK_BASE : "main 版";
    throw new Error("沒預期的 git");
  };
  const spawn = (c, a) => { calls.push(a.join(" ")); return a[0] === ".github/scripts/ci-mode.cjs" ? { status: 0, stdout: "mode=feature" + NL } : { status: 0 } };
  const fsx = { existsSync: () => true, rmSync() {}, mkdirSync() {}, writeFileSync: (f, s) => { wrote[f] = s }, readFileSync: (f) => f === TK_PATH ? tkAdd(NEW_LINE) : "" };
  assert.equal(runGuard({ git, spawn, fsx, log: () => {}, headRef: "w48/x" }), 0);
  assert.ok(!(TK_PATH in wrote), "testkinds 不換回");
  assert.equal(wrote[".github/scripts/check-text.cjs"], "main 版", "別的守門照樣換回");
  /* 只改 testkinds 而且只是新增登記 → 沒有守門要換、不另跑 */
  const only = [TK_PATH, "source/xiangqi-lab/tools/test-new-1122.js"], calls2 = [];
  const git2 = (...a) => a[0] === "diff" ? (a.includes("--diff-filter=A") ? ["source/xiangqi-lab/tools/test-new-1122.js"] : only).join(NUL) : TK_BASE;
  assert.equal(runGuard({ git: git2, spawn: (c, a) => { calls2.push(a); return { status: 0 } }, fsx, log: () => {} }), 0);
  assert.equal(calls2.length, 0, "沒有要換回的守門，不另跑基準版");
});

test("主流程：別的 PR 先合併、main 多了別人的登記行，本 PR 還沒 update-branch、只加自己那一行 → 跟分岔點比，不換回（PR #51 審查）", () => {
  const TK_MAIN = tkAdd('  "test-other-1122.js",   /* 別的 PR 已合併 */');
  const files = [TK_PATH, "source/xiangqi-lab/tools/test-new-1122.js"], calls = [], asked = [];
  const git = (...a) => {
    if (a[0] === "diff") return (a.includes("--diff-filter=A") ? ["source/xiangqi-lab/tools/test-new-1122.js"] : files).join(NUL);
    if (a[0] === "merge-base") return "fork111" + NL;
    if (a[0] === "show") { asked.push(a[1]); return a[1].startsWith("fork111:") ? TK_BASE : TK_MAIN }
    throw new Error("沒預期的 git");
  };
  const fsx = { existsSync: () => true, rmSync() {}, mkdirSync() {}, writeFileSync() {}, readFileSync: () => tkAdd(NEW_LINE) };
  assert.equal(runGuard({ git, spawn: (c, a) => { calls.push(a); return { status: 0 } }, fsx, log: () => {} }), 0);
  assert.ok(asked.includes("fork111:" + TK_PATH), "要讀分岔點那一版");
  assert.equal(calls.length, 0, "不換回、不另跑");
  /* 對照：如果跟 main 最新版比，就會誤判（這正是要避免的） */
  assert.equal(classifiedOnly(TK_MAIN, tkAdd(NEW_LINE), ["test-new-1122.js"]), false);
});

test("斷言計數資料夾每個程序自己一份：同一台電腦上兩個人同時跑，不會互相清掉（本機撞過：285／2737）", () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "xq-adir-"));
  try {
    const dirOf = () => cp.execFileSync(process.execPath, ["-e", "process.stdout.write(require(" + JSON.stringify(path.join(__dirname, "base-guard.cjs")) + ").ASSERT_DIR)"], { env: { ...process.env, RUNNER_TEMP: T } }).toString();
    const a = dirOf(), b = dirOf();
    assert.notEqual(a, b, "兩個程序的資料夾要不一樣");
    for (const d of [a, b]) assert.equal(path.dirname(d), path.resolve(T), "放在 RUNNER_TEMP（或系統暫存）底下");
  } finally { fs.rmSync(T, { recursive: true, force: true }) }
});

test("自我測試跑 runGuard 不碰真的暫存資料夾：別的程序正在用的計數還在，刪除只走注入的 fsx（PR #69 審查）", () => {
  /* 別的程序的資料夾建在跟本程序 ASSERT_DIR 同一層（真的會撞到的位置） */
  const parent = path.dirname(ASSERT_DIR), other = path.join(parent, "base-assert-count-99999-other" + process.pid);
  const list = () => { try { return fs.readdirSync(parent).filter((n) => n.startsWith("base-assert-count")).sort() } catch (e) { return [] } };
  try {
    fs.mkdirSync(other, { recursive: true }); fs.writeFileSync(path.join(other, "test-x.js.json"), "[]");
    const before = list(), F = fake({ files: ["source/run-tests.js"] });
    runGuard({ ...F, headRef: "w69/x" });
    assert.ok(fs.existsSync(path.join(other, "test-x.js.json")), "別的程序的斷言計數不能被清掉");
    assert.deepEqual(list(), before, "真的 fs 上沒有任何 base-assert-count* 被刪");
    assert.deepEqual(F.removed, [ASSERT_DIR, ASSERT_DIR], "只透過注入的 fsx 清自己這一份（跑之前、跑完各一次）");
  } finally { REAL.rmSync(other, { recursive: true, force: true }) }
});

/* W273（12/04）：基準版守門三組同時跑。STEPS 一字不動，只分組；下面驗分組、同時跑、紅燈和例外都不會變成通過 */
const { PART_NAMES, partsOf, runParts, spawnAsync } = require("./base-guard.cjs");
const NAMES = (L) => L.map((s) => s[0]);
test("W273 分組：兩種模式三組互不重疊、合起來等於 STEPS、組內照原本先後；②③ 只有指定的 iOS 步驟，其他全在 ①", () => {
  for (const mode of ["feature", "release"]) {
    const S = STEPS("origin/main", mode), P = partsOf(S);
    assert.equal(P.length, 3);
    const all = P.flat();
    assert.equal(all.length, S.length, mode + "：步數相同");
    assert.equal(new Set(NAMES(all)).size, S.length, mode + "：沒有一步被分到兩組");
    assert.deepEqual(new Set(NAMES(all)), new Set(NAMES(S)), mode + "：合起來就是 STEPS");
    for (const p of P) { const idx = NAMES(p).map((n) => NAMES(S).indexOf(n)); assert.deepEqual(idx, [...idx].sort((a, b) => a - b), mode + "：組內照原本先後") }
    assert.deepEqual(NAMES(P[1]), PART_NAMES[1], mode + "：第 2 組是 P0-3D、P0-IMG 金絲雀");
    assert.deepEqual(NAMES(P[2]), PART_NAMES[2], mode + "：第 3 組是原生檢查與它的金絲雀");
    for (const n of ["完整驗證", "斷言次數檢查", "略過稽核", "新測試要分類", "私密掃描補強"]) assert.ok(NAMES(P[0]).some((x) => x.startsWith(n)), mode + "：" + n + " 在第 1 組");
  }
  const extra = [["新加的步驟", ["node", "x.cjs"]], ...STEPS("origin/main", "feature")];
  assert.equal(partsOf(extra)[0][0][0], "新加的步驟", "不在名單的新步驟一律歸第 1 組，不會漏跑");
});
test("W273 同時跑：第 2、3 組在第 1 組還沒跑完時就開始；第 1 組照舊即時輸出、第 2、3 組收起來最後印；各組斷言計數資料夾不同", async () => {
  const S = STEPS("origin/main", "feature"), started = [], opts = {}, logs = [];
  let release1; const gate1 = new Promise((r) => { release1 = r });
  const spawnAsync = (c, a, o) => {
    const name = S.find((s) => s[1].slice(1).join(" ") === a.join(" "))[0];
    started.push(name); opts[name] = o;
    if (name === "完整驗證") return gate1.then(() => ({ status: 0 }));
    return Promise.resolve({ status: 0, out: "輸出：" + name + NL });
  };
  const run = runParts(S, { spawnAsync, log: (s) => logs.push(s) });
  await new Promise((r) => setImmediate(r));
  for (const n of [...PART_NAMES[1], ...PART_NAMES[2]]) assert.ok(started.includes(n), n + " 要在完整驗證跑完前就開始");
  assert.ok(!started.includes("斷言次數檢查"), "第 1 組要等完整驗證跑完才往下");
  release1();
  const res = await run;
  assert.deepEqual(NAMES(res.map((r) => [r.name])), NAMES(S), "結果照 STEPS 順序");
  assert.ok(res.every((r) => r.status === 0));
  assert.equal(opts["完整驗證"].inherit, true, "第 1 組輸出直接接 CI 紀錄");
  assert.equal(opts["iOS 原生檢查"].inherit, false, "第 3 組收起來");
  const dirs = new Set(Object.values(opts).map((o) => o.env.XQ_ASSERT_DIR));
  assert.deepEqual(dirs, new Set([ASSERT_DIR, ASSERT_DIR + "-p2", ASSERT_DIR + "-p3"]), "三組各用自己的斷言計數資料夾");
  assert.equal(opts["完整驗證"].env.XQ_ASSERT_DIR, ASSERT_DIR, "第 1 組照舊用原本那一份（斷言次數檢查讀它）");
  assert.ok(logs.join("").includes("輸出：iOS 原生檢查") && logs.join("").includes("輸出：iOS P0-3D 腳本自我檢查"), "第 2、3 組的輸出最後有印出來");
});
test("W273 真的子程序（spawnAsync）：結束代碼照實傳回；被訊號砍掉、指令不存在都算沒過，不會變成 0；收起來的輸出有留下", async () => {
  const N = process.execPath;
  const ok = await spawnAsync(N, ["-e", "console.log('ok-out')"]);
  assert.equal(ok.status, 0, "正常結束回 0");
  assert.ok(ok.out.includes("ok-out"), "收起來的輸出有留下");
  const three = await spawnAsync(N, ["-e", "console.error('err-out'); process.exit(3)"]);
  assert.equal(three.status, 3, "非 0 照實傳回");
  assert.ok(three.out.includes("err-out"), "stderr 也收進來");
  const killed = await spawnAsync(N, ["-e", "process.kill(process.pid, 'SIGKILL'); setTimeout(() => {}, 5000)"]);
  assert.notEqual(killed.status, 0, "被訊號砍掉不能算通過");
  if (process.platform !== "win32") { assert.equal(killed.status, 1, "被訊號砍掉回 1"); assert.ok(killed.out.includes("被訊號 SIGKILL 中止"), "寫明被哪個訊號中止") }
  const missing = await spawnAsync("xq-no-such-command-w273", []);
  assert.equal(missing.status, 1, "指令不存在回 1");
  assert.ok(missing.out.includes("執行失敗"), "寫明執行失敗");
  const inh = await spawnAsync(N, ["-e", "process.exit(0)"], { inherit: true, env: { ...process.env, XQ_W273: "1" } });
  assert.equal(inh.status, 0, "inherit 模式照樣回結束代碼");
});
test("W273 紅燈不會變綠：任一組任一步非 0、丟例外、沒有結束代碼，都算那一步沒過；runGuard 回 1", async () => {
  const S = STEPS("origin/main", "feature");
  for (const [bad, how] of [["iOS 原生檢查", (ok) => ok({ status: 2 })], ["iOS P0-IMG 金絲雀自我檢查", () => { throw new Error("起不來") }], ["略過稽核", (ok) => ok({})], ["完整驗證", (ok) => ok({ status: null })]]) {
    const spawnAsync = (c, a) => { const name = S.find((s) => s[1].slice(1).join(" ") === a.join(" "))[0]; return name === bad ? new Promise((ok) => how(ok)) : Promise.resolve({ status: 0 }) };
    const res = await runParts(S, { spawnAsync, log: () => {} });
    assert.notEqual(res.find((r) => r.name === bad).status, 0, bad + "：要算沒過");
    assert.equal(finalCode(res), 1, bad + "：結束代碼 1");
    const F = fake({ files: [".github/scripts/check-test-skips.cjs"] });
    const code = await runGuard({ ...F, headRef: "w273/x", runSteps: (steps) => runParts(steps, { spawnAsync, log: () => {} }) });
    assert.equal(code, 1, bad + "：runGuard 回 1");
    assert.deepEqual(F.removed, [ASSERT_DIR, ASSERT_DIR + "-p2", ASSERT_DIR + "-p3", ASSERT_DIR, ASSERT_DIR + "-p2", ASSERT_DIR + "-p3"], "三份計數資料夾跑前跑後都只經注入的 fsx 清");
  }
  const F = fake({ files: [".github/scripts/check-test-skips.cjs"] });
  assert.equal(await runGuard({ ...F, headRef: "w273/x", runSteps: () => Promise.reject(new Error("整個掛掉")) }), 1, "執行器本身掛掉也是 1");
  const G = fake({ files: [".github/scripts/check-test-skips.cjs"] });
  assert.equal(await runGuard({ ...G, headRef: "w273/x", runSteps: (steps) => steps.map(([name]) => ({ name, status: 0 })) }), 0, "全過才回 0");
});

test("整支測試跑的期間，真的 fs 一次都沒刪到 base-assert-count*（PR #69 複審：前面的測試先刪掉、後面比清單會看不出來）", () => {
  assert.deepEqual(REAL_DEL.filter((p) => /^base-assert-count/.test(path.basename(p))), []);
});

/* W189 第③步第二支：tk-pool.js（testkinds.js 用來同時跑測試檔的工作池）也算判斷紅綠的程式；只比對檔名完整、不誤收相似名字 */
test("W189：tk-pool.js 算守門程式；相似檔名、測試檔不算", () => {
  assert.ok(isGuard("source/xiangqi-lab/tools/tk-pool.js"), "tk-pool.js 要守");
  for (const f of ["source/xiangqi-lab/tools/test-tk-pool-1128.js", "source/xiangqi-lab/tools/tk-pool.js.bak", "source/xiangqi-lab/tools/tk-pool2.js", "source/xiangqi-lab/tk-pool.js",
    "source/xiangqi-lab/tools/tkXpool.js", "x/source/xiangqi-lab/tools/tk-pool.js"]) assert.ok(!isGuard(f), f);
  assert.deepEqual(guardChanged(["source/xiangqi-lab/tools/tk-pool.js", "README.md"]), ["source/xiangqi-lab/tools/tk-pool.js"]);
});

/* W221 第三步：原地金絲雀（verify.yml 的 native-inplace 工作只跑它，它的結束碼就是原生檢查的紅綠）和它的自我測試算守門程式；舊版原文、相似檔名不算 */
test("W221：canary-native-inplace.js／.sh 和 test-canary-native-inplace.cjs 算守門程式；inplace-old 的舊版原文、相似檔名不算", () => {
  for (const f of ["source/xiangqi-ios/scripts/canary-native-inplace.js", "source/xiangqi-ios/scripts/canary-native-inplace.sh",
    "source/xiangqi-ios/scripts/test-canary-native-inplace.cjs"]) assert.ok(isGuard(f), f + " 要守");
  for (const f of ["source/xiangqi-ios/scripts/inplace-old/1a2b84c1-canary-native-inplace.js.txt", "source/xiangqi-ios/scripts/canary-native-inplace.js.bak",
    "source/xiangqi-ios/scripts/canary-native-inplace2.js", "source/xiangqi-ios/canary-native-inplace.js", "x/source/xiangqi-ios/scripts/canary-native-inplace.sh",
    "source/xiangqi-ios/scripts/test-canary-native-inplace.cjs.bak"]) assert.ok(!isGuard(f), f);
  assert.deepEqual(guardChanged(["source/xiangqi-ios/scripts/canary-native-inplace.sh", "source/xiangqi-ios/scripts/inplace-old/e9c5aefd-canary-native-inplace.js.txt", "README.md"]),
    ["source/xiangqi-ios/scripts/canary-native-inplace.sh"]);
});
