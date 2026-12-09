// 12/09 W367③ 補測（#626 審查提的 P3）：.github/scripts/base-guard.cjs 結尾不用 process.exit，輸出接到讀得慢的管線也要整份送完。
// 起因：12/08 guard-base 紀錄停在 65536 位元組（verify-all.js 印完馬上 process.exit，#624 修）；base-guard 結尾同類，#626 改成設 process.exitCode，
//   但當時沒有測試蓋到 base-guard 的結尾。
// 這裡驗：①〔實跑〕base-guard 當主程式跑、對面（另一支讀者程序）先不讀 1.5 秒，輸出整份收到、結束代碼照舊
//         （base 給一個約 10 萬位元組、不存在的名字：runGuard 讀不到差異，印「✘ 讀不到跟 <base> 的差異」並回 2，輸出遠超過 64KB；
//          只跑 git diff 一步、不換回任何檔，在暫存資料夾的空 git 倉庫裡跑，碰不到真倉庫）
//         ②〔原始碼〕檔尾呼叫 runGuard 那一段之後不再呼叫 process.exit，要設 process.exitCode
//         ③改壞驗證：結尾換回 process.exit，②要抓到
//         （行為上的改壞驗證只在 macOS 重現得了截斷，Linux CI 重現不了，所以用原始碼檢查；跟 test-w367c-verify-all-pipe-1209.js 同樣做法）
// 用法：node source/run-tests.js test-w367c-base-guard-pipe-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
/* run-tests.js 的暫存配置裡 xiangqi-lab/site 連到倉庫根目錄，.github 在那裡（CI 一定跑得到） */
const BG = path.join(__dirname, "..", "site", ".github", "scripts", "base-guard.cjs");
const BASE = "w367c-" + "b".repeat(100000) + "-尾端";   /* 約 10 萬位元組：要小於 Linux 單一參數上限 131072，又遠超過管線緩衝 64KB */
const NB = Buffer.byteLength(BASE);

/* 讀得慢的對面：另一支 node 先等 holdMs 毫秒才開始讀 stdin（管線兩端都是作業系統層的，跟 CI 紀錄一樣） */
const READER = "setTimeout(()=>{const b=[];process.stdin.on('data',d=>b.push(d));process.stdin.on('end',()=>process.stdout.write(Buffer.concat(b)))},+process.argv[1])";
function run(holdMs, repo) {
  return new Promise((ok) => {
    const env = { ...process.env, GIT_CEILING_DIRECTORIES: path.dirname(repo) }; delete env.GIT_DIR; delete env.GIT_WORK_TREE;
    const w = cp.spawn(process.execPath, [BG, BASE], { cwd: repo, env, stdio: ["ignore", "pipe", "ignore"] });
    const exited = new Promise((r) => w.on("exit", (code) => r(code)));
    const rd = cp.spawn(process.execPath, ["-e", READER, String(holdMs)], { stdio: [w.stdout, "pipe", "ignore"] });
    const bufs = []; rd.stdout.on("data", (d) => bufs.push(d));
    rd.on("close", async () => ok({ code: await exited, out: Buffer.concat(bufs).toString("utf8") }));
  });
}

test("①〔實跑〕base-guard 輸出接到讀得慢的管線，整份送完才結束，結束代碼照舊是 2", { timeout: 120000 }, async () => {
  assert.ok(fs.existsSync(BG), "找不到 " + BG + "（要用 source/run-tests.js 跑）");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xq-w367c-bg-"));
  let r;
  try {
    const repo = path.join(dir, "repo"); fs.mkdirSync(repo);
    cp.execFileSync("git", ["init", "-q", repo]);
    r = await run(1500, repo);
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
  assert.ok(Buffer.byteLength(r.out) > NB, "輸出只收到 " + Buffer.byteLength(r.out) + " 位元組");
  assert.ok(r.out.includes("✘ 讀不到跟 " + BASE + " 的差異："), "「讀不到差異」那一行要完整");
  assert.equal(r.code, 2, "讀不到差異時結束代碼要是 2");
});

/* 檔尾呼叫 runGuard 那一段（從 Promise.resolve(runGuard( 到檔尾）裡有沒有 process.exit（註解先拿掉） */
function exitAtEnd(src) {
  const i = src.lastIndexOf("Promise.resolve(runGuard(");
  if (i < 0) throw Error("base-guard.cjs 找不到 Promise.resolve(runGuard(");
  const tail = src.slice(i).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  return { exit: /process\.exit\s*\(/.test(tail), exitCode: (tail.match(/process\.exitCode\s*=/g) || []).length };
}

test("②〔原始碼〕檔尾呼叫 runGuard 之後不再呼叫 process.exit，成功、出錯兩條路都設 process.exitCode", () => {
  assert.deepEqual(exitAtEnd(fs.readFileSync(BG, "utf8")), { exit: false, exitCode: 2 });
});

/* Linux CI 重現不了截斷（Node 在 Linux 對管線是同步寫，見 test-w367c-verify-all-pipe-1209.js 第 ③ 項的說明），改壞驗證用原始碼檢查 */
test("③改壞驗證：結尾換回 process.exit，②的原始碼檢查要抓到", () => {
  const src = fs.readFileSync(BG, "utf8");
  const A = "process.exitCode = code }", B = "process.exitCode = 1 }";
  assert.equal(src.split(A).length - 1, 1, "改壞驗證換不到 " + A);
  assert.equal(src.split(B).length - 1, 1, "改壞驗證換不到 " + B);
  assert.equal(exitAtEnd(src.replace(A, "process.exit(code) }")).exit, true, "成功那條換回 process.exit 沒被抓到");
  assert.equal(exitAtEnd(src.replace(B, "process.exit(1) }")).exit, true, "出錯那條換回 process.exit 沒被抓到");
});
