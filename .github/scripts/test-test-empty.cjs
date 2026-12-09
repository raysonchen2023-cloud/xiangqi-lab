// 0 項檢查 check-test-empty.cjs 的自我測試（W69 流程盤點第 18 項）
//   用假的逐項結果、假的資料夾跑判斷與主流程；另外把 testkinds.js 複製到暫存資料夾，配一支 0 項的測試檔實跑，確認它也判失敗。
// 用法：node --test .github/scripts/test-test-empty.cjs
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const { fileCounts, compare, run, EXEMPT } = require("./check-test-empty.cjs");
const { STEPS } = require("./base-guard.cjs");
const ROOT = path.resolve(__dirname, "..", "..");

const T = (files) => ({ files: files.map(([file, n]) => ({ file, items: Array.from({ length: n }, (_, i) => ({ name: "項" + i, ok: true })) })), total: {} });
function go({ tally, tallyRaw, disk = [], diskErr = false }) {
  const out = [], errs = [];
  const code = run({
    tallyFile: "t.json", dir: "d",
    read: (f) => { if (f !== "t.json") throw new Error("沒有 " + f); return tallyRaw !== undefined ? tallyRaw : JSON.stringify(tally) },
    list: () => { if (diskErr) throw new Error("沒有資料夾"); return disk },
    log: (s) => out.push(s), err: (s) => errs.push(s),
  });
  return { code, out: out.join("\n"), err: errs.join("\n") };
}

test("讀逐項結果：每支檔的項數；缺 files、某支缺 file 或 items → null", () => {
  assert.deepEqual(fileCounts(T([["test-a.js", 2], ["test-b.js", 0]])), [{ file: "test-a.js", n: 2 }, { file: "test-b.js", n: 0 }]);
  assert.equal(fileCounts(null), null);
  assert.equal(fileCounts({}), null);
  assert.equal(fileCounts({ files: [{ file: "test-a.js" }] }), null, "缺 items");
  assert.equal(fileCounts({ files: [{ items: [] }] }), null, "缺 file");
  /* node --test 跑一項都沒有的檔，會把檔案本身報成一項通過（名稱＝檔名）：要算 0 項 */
  assert.deepEqual(fileCounts({ files: [{ file: "test-z.js", items: [{ name: "test-z.js", ok: true }] }] }), [{ file: "test-z.js", n: 0 }]);
  assert.deepEqual(fileCounts({ files: [{ file: "test-z.js", items: [{ name: "test-z.js", ok: false }] }] }), [{ file: "test-z.js", n: 1 }], "載入就壞＝1 項失敗，照常紅燈");
  assert.deepEqual(fileCounts({ files: [{ file: "test-z.js", items: [{ name: "test-z.js", ok: true }, { name: "別的", ok: true }] }] }), [{ file: "test-z.js", n: 2 }]);
});

test("比對：0 項的檔算 empty；資料夾有、結果沒有的算 missing；EXEMPT 與不是 test-*.js 的不算", () => {
  assert.deepEqual(compare([{ file: "test-a.js", n: 1 }, { file: "test-b.js", n: 0 }], ["test-a.js", "test-b.js", "test-c.js", "testkinds.js", "x.js", "test-home-focus.js"]),
    { empty: ["test-b.js"], missing: ["test-c.js"] });
  assert.deepEqual(compare([{ file: "test-a.js", n: 3 }], ["test-a.js"]), { empty: [], missing: [] });
  assert.deepEqual([...EXEMPT], ["test-home-focus.js"], "准不跑的只有會開無頭 Chrome 的那支；要多加得改這支、逐行審");
});

test("主流程：都有跑到、都至少 1 項 → 0；有 0 項的檔 → 1；有檔沒跑到（例如被加進 SKIP）→ 1", () => {
  assert.equal(go({ tally: T([["test-a.js", 1]]), disk: ["test-a.js", "test-home-focus.js"] }).code, 0);
  const a = go({ tally: T([["test-a.js", 1], ["test-b.js", 0]]), disk: ["test-a.js", "test-b.js"] });
  assert.equal(a.code, 1); assert.match(a.err, /1 支測試檔一項都沒跑出來/); assert.match(a.err, /test-b\.js/);
  const b = go({ tally: T([["test-a.js", 1]]), disk: ["test-a.js", "test-b.js"] });
  assert.equal(b.code, 1); assert.match(b.err, /1 支測試檔沒跑到/); assert.match(b.err, /test-b\.js/);
});

test("主流程：讀不到逐項結果、不是 JSON、格式不對、資料夾讀不到 → 2（缺驗，不當通過）", () => {
  assert.equal(go({ tallyRaw: "不是 JSON" }).code, 2);
  assert.equal(go({ tally: { total: {} } }).code, 2);
  assert.equal(go({ tally: T([["test-a.js", 1]]), diskErr: true }).code, 2);
});

test("接線：verify.yml 跑這一步、讀同一份 tally-ci.json，自我測試也有這支；base-guard 兩組 STEPS 都有這一步", () => {
  const y = fs.readFileSync(path.join(ROOT, ".github", "workflows", "verify.yml"), "utf8");
  assert.match(y, /run: node \.github\/scripts\/check-test-empty\.cjs tally-ci\.json\n/);
  assert.match(y, /node --test [^\n]*\.github\/scripts\/test-test-empty\.cjs/);
  for (const mode of ["feature", "release"]) {
    const s = STEPS("origin/main", mode).find(([, cmd]) => cmd[1] === ".github/scripts/check-test-empty.cjs");
    assert.ok(s, mode + " 模式要有 0 項檢查");
    assert.deepEqual(s[1], ["node", ".github/scripts/check-test-empty.cjs", "base-tally.json"]);
  }
});

test("testkinds.js 實跑：一支 0 項的測試檔要判失敗（結束代碼 1、列出檔名）；有 1 項通過的檔照常 0", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "xq-empty-"));
  try {
    fs.copyFileSync(path.join(ROOT, "source", "xiangqi-lab", "tools", "testkinds.js"), path.join(tmp, "testkinds.js"));
    /* W189②（#392 第一輪審查）：testkinds.js 直接執行時要改用同資料夾的 tk-pool.js 同時跑，暫存資料夾也要有這支；
       tk-pool.js 只用 Node 內建模組（#265 起就在 main），不用再帶別的檔 */
    fs.copyFileSync(path.join(ROOT, "source", "xiangqi-lab", "tools", "tk-pool.js"), path.join(tmp, "tk-pool.js"));
    const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
    const runTk = () => cp.spawnSync(process.execPath, [path.join(tmp, "testkinds.js")], { cwd: tmp, env, encoding: "utf8" });
    fs.writeFileSync(path.join(tmp, "test-ok.js"), 'require("node:test")("有跑", () => {});\n');
    const ok = runTk();
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    fs.writeFileSync(path.join(tmp, "test-zero.js"), 'if (false) require("node:test")("被條件包住", () => {});\n');
    const bad = runTk();
    assert.equal(bad.status, 1, bad.stdout + bad.stderr);
    assert.match(bad.stdout, /一項都沒跑出來：test-zero\.js/);
    assert.doesNotMatch(bad.stdout, /test-zero\.js\t[^\n]*1\/1/, "不能把檔案本身算成 1 項通過");
    /* PR #60 Codex 審查：唯一一項的名稱剛好等於檔名，TAP 跟「沒跑」分不出來 → 寧可紅燈，訊息要教人改名 */
    fs.rmSync(path.join(tmp, "test-zero.js"));
    fs.writeFileSync(path.join(tmp, "test-same.js"), 'require("node:test")("test-same.js", () => {});\n');
    const same = runTk();
    assert.equal(same.status, 1, same.stdout + same.stderr);
    assert.match(same.stdout, /一項都沒跑出來：test-same\.js（[^\n]*名稱剛好跟檔名一樣[^\n]*改名）/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});

/* W189 第③步（12/02，#392 複審）：同時跑之後，下面三種改壞原本這支擋不到——結果全改成通過、輸出順序打亂、跑不完時 catch 回 0；
   另外 stderr 要照舊轉出。都用暫存資料夾裡的 testkinds.js＋tk-pool.js 實跑真的測試檔 */
test("tk-pool runFileAsync：node --test 自己寫到 stderr 的（例如找不到檔）要轉出，一支一支跑時本來就看得到", async () => {
  /* 測試檔裡寫到 stderr 的，node --test 會轉成 TAP 註解放進 stdout；會掉的是 node --test 執行器自己的 stderr，這裡用不存在的檔觸發 */
  const { runFileAsync } = require(path.join(ROOT, "source", "xiangqi-lab", "tools", "tk-pool.js"));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "xq-pool-err-")), got = [];
  try {
    const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
    const items = await runFileAsync("test-nope.js", env, tmp, { write: (s) => got.push(s) });
    assert.deepEqual(items, [], "找不到檔＝0 項（後面由 0 項檢查判紅）");
    /* W189（#417 審查不擋②，12/09）：Node 版本不同，找不到檔的訊息可能寫相對或絕對路徑，只認檔名結尾 */
    assert.match(got.join(""), /Could not find '[^'\n]*test-nope\.js'/, "執行器的 stderr 要整段轉出");
    /* W189（#417 審查不擋①）：每段 stderr 前面標是哪支檔寫的，標頭在那段內容前面 */
    assert.match(got.join(""), /^── test-nope\.js stderr ──\n[^]*Could not find/, "stderr 那段前面要標檔名");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});

/* #632 審查不擋①②（12/09，iMac Claude 1）：沒有 stderr 不印標頭；內容結尾沒換行要補，下一段標頭才會換行 */
test("tk-pool stderrBlock：沒有 stderr 回空字串、結尾補換行、已有換行不重複補", () => {
  const { stderrBlock } = require(path.join(ROOT, "source", "xiangqi-lab", "tools", "tk-pool.js"));
  assert.equal(stderrBlock("test-a.js", ""), "", "空字串不印標頭");
  assert.equal(stderrBlock("test-a.js", undefined), "", "undefined 不印標頭");
  assert.equal(stderrBlock("test-a.js", "boom"), "── test-a.js stderr ──\nboom\n", "結尾沒換行要補一個");
  assert.equal(stderrBlock("test-a.js", "boom\n"), "── test-a.js stderr ──\nboom\n", "已有換行不重複補");
  const two = stderrBlock("test-a.js", "x") + stderrBlock("test-b.js", "y");
  assert.match(two, /\n── test-b\.js stderr ──\n/, "下一支檔的標頭要自己一行");
});

test("tk-pool runFileAsync：檔案正常跑完、沒有 stderr，errOut 一個字都不收", async () => {
  const { runFileAsync } = require(path.join(ROOT, "source", "xiangqi-lab", "tools", "tk-pool.js"));
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "xq-pool-quiet-")), got = [];
  try {
    fs.writeFileSync(path.join(tmp, "test-quiet.js"), 'require("node:test")("安靜的", () => {});\n');
    const env = { ...process.env }; delete env.NODE_TEST_CONTEXT;
    const items = await runFileAsync("test-quiet.js", env, tmp, { write: (s) => got.push(s) });
    assert.equal(items.length, 1, "要跑出 1 項");
    assert.deepEqual(got, [], "沒有 stderr 時不能印出空的標頭");
    /* 找不到檔的訊息本來就以換行結尾，行為上分不出有沒有走 stderrBlock；這裡直接看 runFileAsync 是不是只寫 stderrBlock 組好的那段 */
    const src = runFileAsync.toString();
    assert.match(src, /stderrBlock\(file, stderr\)/, "runFileAsync 要用 stderrBlock 組標頭");
    assert.doesNotMatch(src, /errOut\.write\((?!blk\))/, "errOut 只能寫 stderrBlock 組好的那段");
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});

test("testkinds.js 實跑（同時跑）：有一項失敗要紅、輸出照檔名順序、跑不完要紅", () => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "xq-pool-"));
  try {
    for (const f of ["testkinds.js", "tk-pool.js"]) fs.copyFileSync(path.join(ROOT, "source", "xiangqi-lab", "tools", f), path.join(tmp, f));
    const base = { ...process.env }; delete base.NODE_TEST_CONTEXT;
    const runTk = (extra = {}) => cp.spawnSync(process.execPath, [path.join(tmp, "testkinds.js")], { cwd: tmp, env: { ...base, XQ_TEST_JOBS: "3", ...extra }, encoding: "utf8" });
    /* 順序：test-a 一直等到 b、c 都寫下記號檔才結束，同時跑 3 支時 a 一定最後完成；表格還是要 a、b、c。
       W189（#417 審查不擋③，12/09）：原本靠 a 慢 400 毫秒，主機很忙時 b、c 也可能更晚完成，照完成順序排的壞版本會漏抓；改成等記號檔，不看時間
       （等太久＝b、c 沒有跟 a 同時跑，30 秒後丟錯讓這項紅，不會卡住）
       #632 審查不擋③（12/09）：所以 runTk 的 XQ_TEST_JOBS 一定要 ≥ 3；改成 1、2 時 a 會等滿 30 秒才紅，行為對但很慢 */
    fs.writeFileSync(path.join(tmp, "test-a.js"), 'const fs=require("fs"),p=require("path");require("node:test")("慢的", async () => { const t0=Date.now(); while (!["b","c"].every((x)=>fs.existsSync(p.join(__dirname,"done-"+x)))) { if (Date.now()-t0>30000) throw new Error("b、c 沒有同時跑"); await new Promise((r)=>setTimeout(r,20)) } });\n');
    fs.writeFileSync(path.join(tmp, "test-b.js"), 'require("node:test")("快的 b", () => { require("fs").writeFileSync(require("path").join(__dirname,"done-b"),"") });\n');
    fs.writeFileSync(path.join(tmp, "test-c.js"), 'require("node:test")("快的 c", () => { require("fs").writeFileSync(require("path").join(__dirname,"done-c"),"") });\n');
    const ok = runTk();
    assert.equal(ok.status, 0, ok.stdout + ok.stderr);
    const rows = ok.stdout.split("\n").filter((l) => /^test-[abc]\.js\t/.test(l)).map((l) => l.split("\t")[0]);
    assert.deepEqual(rows, ["test-a.js", "test-b.js", "test-c.js"], "同時跑完成順序不同，輸出也要照檔名順序");
    /* 結果全改成通過：真的有一項失敗，要結束代碼 1、列出檔名 */
    fs.writeFileSync(path.join(tmp, "test-d.js"), 'require("node:test")("會失敗", () => { throw new Error("故意") });\n');
    const bad = runTk();
    assert.equal(bad.status, 1, bad.stdout + bad.stderr);
    assert.match(bad.stdout, /✖ 有測試沒過：test-d\.js/);
    assert.match(bad.stdout, /^test-d\.js\t[^\n]*\b0\/1\b/m, "失敗那項不能算成通過");
    fs.rmSync(path.join(tmp, "test-d.js"));
    /* 跑不完（XQ_TEST_JOBS 不合法，工作池丟錯）：catch 要回 1，不能當成通過 */
    const broken = runTk({ XQ_TEST_JOBS: "abc" });
    assert.equal(broken.status, 1, broken.stdout + broken.stderr);
    assert.match(broken.stdout, /✖ testkinds\.js 跑不完：[^\n]*XQ_TEST_JOBS 要是正整數/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }
});
