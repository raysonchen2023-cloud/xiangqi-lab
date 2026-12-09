// 12/09 W367③ 第 2 步：verify-all.js 的紀錄接到管線、對面讀得慢時，要整份送完才結束。
// 起因：12/08 guard-base run 48125823096 的紀錄剛好停在 65536 位元組，「✖ 有測試沒過」的明細全不見；
//   原因是 verify-all 印完紀錄馬上 process.exit，管線裡還沒送出去的被丟掉。#624 改成設 process.exitCode。
// 這裡驗：①對面（另一支讀者程序）先不讀 1.5 秒（管線緩衝區塞滿），紀錄還是整份收到、最後一行「總結：」在、結束代碼照舊
//         ②〔原始碼〕寫出紀錄之後不再呼叫 process.exit ③改壞驗證：換回 process.exit(r.code)，②要抓到
//         （行為上的改壞驗證只在 macOS 重現得了截斷，Linux CI 重現不了，所以用原始碼檢查，見第 ③ 項上面的說明）
// 紀錄用 --note 塞約 10 萬位元組（遠超過 64KB；Linux 單一參數上限約 128KB，塞 30 萬會 spawn E2BIG）；倉庫用暫存資料夾做的最小假倉庫（source/＋release.json），只跑 check-build 一步（找不到工具、判失敗，
//   不到 1 秒）。run-tests 會把測試搬到暫存副本跑，那裡沒有真的倉庫，所以不用真倉庫；這裡只驗輸出有沒有送完、結束代碼。
// 用法：node source/run-tests.js test-w367c-verify-all-pipe-1209.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const VA = path.join(__dirname, "verify-all.js");
const NOTE = "註".repeat(33000), NB = Buffer.byteLength(NOTE);   /* UTF-8 每字 3 位元組，約 10 萬位元組；要小於 Linux 單一參數上限 131072 */

/* 讀得慢的對面：另一支 node 先等 holdMs 毫秒才開始讀 stdin，讀完回報收到的內容。
   用另一個程序當讀者，管線兩端都是作業系統層的，跟 CI 紀錄、base-guard 第 1 組一樣；在測試程序裡暫停串流不行（Node 會先替你收一段，結果不穩） */
const READER = "setTimeout(()=>{const b=[];process.stdin.on('data',d=>b.push(d));process.stdin.on('end',()=>process.stdout.write(Buffer.concat(b)))},+process.argv[1])";
/* 中間那一層照 CI 的樣子：base-guard（Node）先印過東西、再用 stdio inherit 開 verify-all。
   在 macOS 上，舊版（process.exit）在這個情境會被截斷；Linux 上重現不了（見第 ③ 項上面的說明），第 ① 項在各平台都確認新版收得完整 */
const MID = "console.log('起');require('child_process').spawn(process.execPath,process.argv.slice(1),{stdio:['ignore','inherit','ignore']}).on('exit',(c)=>{process.exitCode=c})";
function fakeRepo(dir) { const r = path.join(dir, "repo"); fs.mkdirSync(path.join(r, "source"), { recursive: true }); fs.writeFileSync(path.join(r, "release.json"), "{}\n"); return r }
function run(script, holdMs, repo) {
  return new Promise((ok) => {
    const w = cp.spawn(process.execPath, ["-e", MID, script, "--repo", repo, "--only", "check-build", "--note", NOTE], { cwd: repo, stdio: ["ignore", "pipe", "ignore"] });
    const exited = new Promise((r) => w.on("exit", (code) => r(code)));
    const rd = cp.spawn(process.execPath, ["-e", READER, String(holdMs)], { stdio: [w.stdout, "pipe", "ignore"] });
    const bufs = []; rd.stdout.on("data", (d) => bufs.push(d));
    rd.on("close", async () => ok({ code: await exited, out: Buffer.concat(bufs).toString("utf8") }));
  });
}

test("①紀錄接到讀得慢的管線，整份送完才結束（含最後的總結行），結束代碼跟紀錄的結論一致", { timeout: 120000 }, async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "xq-w367c-"));
  let r;
  try { r = await run(VA, 1500, fakeRepo(dir)) } finally { fs.rmSync(dir, { recursive: true, force: true }) }
  assert.ok(Buffer.byteLength(r.out) > NB, "紀錄只收到 " + Buffer.byteLength(r.out) + " 位元組");
  assert.ok(r.out.includes(NOTE), "說明那段要完整");
  assert.match(r.out, /總結：\d+ 步/);
  const failed = /✘ 有核對沒通過/.test(r.out);
  assert.equal(r.code, failed ? 1 : 0, "結束代碼要跟紀錄的結論一致");
});

/* 寫出紀錄之後還有沒有 process.exit（整份紀錄寫出去那一行之後、到檔尾） */
function exitAfterWrite(src) {
  const i = src.indexOf("process.stdout.write(r.text)");
  if (i < 0) throw Error("verify-all.js 找不到 process.stdout.write(r.text)");
  return /process\.exit\s*\(/.test(src.slice(i).replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, ""));
}

test("②〔原始碼〕整份紀錄寫出去之後，不再呼叫 process.exit（改設 process.exitCode）", () => {
  assert.equal(exitAfterWrite(fs.readFileSync(VA, "utf8")), false);
});

/* 12/09 Linux CI 實測：慢讀者、中間多一層 Node 都重現不了截斷（Node 在 Linux 對管線是同步寫，換回 process.exit 照樣收到 100962 位元組），
   CI 紀錄會截斷是 GitHub runner 那條管線的性質，測試裡造不出來。所以改壞驗證用原始碼檢查，各平台都抓得到 */
test("③改壞驗證：換回 process.exit(r.code)，②的原始碼檢查要抓到", () => {
  const src = fs.readFileSync(VA, "utf8");
  assert.equal(src.split("process.exitCode = r.code;").length - 1, 1, "改壞驗證換不到 process.exitCode = r.code;");
  assert.equal(exitAfterWrite(src.replace("process.exitCode = r.code;", "process.exit(r.code);")), true, "換回 process.exit 沒被抓到");
});
