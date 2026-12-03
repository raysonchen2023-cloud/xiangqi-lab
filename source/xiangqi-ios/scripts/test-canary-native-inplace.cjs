// W221 原地金絲雀（canary-native-inplace.sh／.js）的自我測試。用法：node --test source/xiangqi-ios/scripts/test-canary-native-inplace.cjs
// 每項都在暫存資料夾複製一份最小的倉庫（source/xiangqi-ios，不含 node_modules、build、public；加上 check-native 讀的兩支網頁檔），在副本上跑，不碰這份工作區。
// 鎖住：
//   ① 乾淨的副本：3 次乾淨檢查都過、壞樣本都抓到，跑完副本逐位元還原（含壞樣本新增的檔和資料夾）；
//   ② W221 本身：check-native 改成「路徑有 xq-canary-native- 才照常判斷埠號、不然放行」——舊的 canary-native 被騙過（判抓到），原地金絲雀要回 4；
//   ③ 工作區本身沒過 check-native＝結束代碼 1（跟正式檢查失敗一樣），而且還原成原本（壞的）樣子；
//   ④ CI 上不准用 XQ_INPLACE_ONLY；⑤ state 資料夾不准放在倉庫裡；⑥ 順序裡剛好 3 次乾淨檢查、每次洗牌；⑦ judge 的結果跟順序對不上＝2。
//   ⑧ #314 審查問題 B：check-native 看 git 狀態（工作樹乾淨就放行）、讀 state 裡的乾淨狀態跟工作樹比，兩種作弊都不能讓真的壞內容變綠（要回 1）；
//   ⑨ 每一次 apply 都把範圍內的檔全部重寫（看時間認不出改了哪個）；還原後權限（執行權限）和修改時間回到原本；
//   ⑩ check-native 卡住會逾時、算沒過；
//   ⑪ #314 複審 2、3：check-native 跨次記錄內容（$HOME、build/）用多數決認 @clean、在根目錄寫假 .git——沙箱裡寫不了，真的壞內容回 1，.git 不受影響；
//   ⑫ 沒有沙箱（找不到 sandbox-exec）就不跑；
//   ⑬ #314 第三輪：check-native 去讀 worktree 真正的 gitdir（主倉庫 .git/index 有沒有我的 blob）、旁邊另一份 clone（檔案一樣不一樣）——沙箱讀不到，真的壞內容回 1；
//   ⑭ check-native 改別的行程的 nice（沙箱管不到 setpriority）＝測試不成立 2；
//   ⑮ #314 第四輪：check-native dlopen 工作區裡的 dylib，constructor 用 System V 共享記憶體跨次計數——沙箱擋 dlopen 和 shmget，真的壞內容回 1；
//      收據的 sandbox 欄照實寫，不是 docker 就不能 submittable。
//   ⑯ #314 第五輪：check-native 用 node:ffi 呼叫 setpriority 把計數寫在別的行程的 PRIO_DARWIN_ROLE（ps 的 nice 看不到）——權限模式擋掉 ffi，真的壞內容回 1；
//      收據的 repo 欄記 HEAD、tree、dirty。
//   ⑰ #314 第六輪：倉庫裡放符號連結到範圍外的檔，用「讀了 atime 就更新」記狀態（atime 比 mtime 舊時讀一次就會變）——第九輪起範圍內有連結就判 2（以前回 1），目標 atime 沒動；
//      收據：dirty 用暫存 index＋write-tree 算，skip-worktree 藏改動也算 dirty。
//   ⑱ #314 第七輪：沙箱外先跑過的程式在被 git 忽略的 www/ 留下「乾淨內容的雜湊」——www/ 不給讀，真的壞內容回 1；範圍內被忽略的檔（.DS_Store）算 dirty；
//   ⑲ 第七輪：checkStat=minimal、trustctime=false 時改同長度內容再把 mtime 改回去，git status 看不出來，dirty 照樣是 1。
//   ⑳ #314 第八輪 A：網頁檔是連到範圍外的符號連結——原地金絲雀判 2、目標沒被寫到（對照：上一版 e9c5aefd 的 apply 會透過連結寫到目標）；
//   ㉑ 上層資料夾（source/xiangqi-db/m、source/xiangqi-ios）是符號連結，判 2；
//   ㉒ 第八輪 B：資料夾名稱有逗號、倉庫路徑有空白和逗號，判 2（macOS 上測的是同一段白名單檢查；docker 的 --mount 本身沒實跑）；
//   ㉓ git replace、.gitattributes 的 clean filter 把壞內容藏起來——上一版被騙（dirty 0），這版在 node 裡比 blob sha1，dirty 1；
//   ㉔ submittable 要 HEAD 等於 GITHUB_SHA（基準：其他條件都齊時是 true，GITHUB_SHA 不對就 false）；
//      W221 第二步：事件要是 push、ref 要是 main 或 web-／ios- 標籤（pull_request、手動觸發、別的分支、合併 ref、沒有都 false）。
//   ㉕～㉗ #314 第九輪：scan 範圍裡追蹤中的符號連結——壞樣本的 break 在主機上會跟著寫出去（對照：上一版 1a2b84c1 真的寫到 .git／倉庫外，restore 不還原）；
//      這版範圍裡有連結就判 2、目標不動：㉕ 檔案連到 .git/config、㉖ node_modules 資料夾連到 .git、㉗ 檔案連到倉庫外的絕對路徑；
//   ㉘ 第九輪（建議）：網頁檔不見了（docker -v 會在主機上建資料夾）判 2。
"use strict";
const test0 = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), crypto = require("crypto");
const IOS = path.join(__dirname, ".."), REPO = path.join(IOS, "..", "..");
/* #314 審查（Windows Claude 1，不擋）：沒有沙箱的系統（Windows，或 macOS 沒 sandbox-exec、Linux 沒 docker）跑這支，原地金絲雀本來就判 2，
   ①④ 這類會變成「失敗」——改成整檔跳過，並寫明原因（CI 的 Linux runner 有 docker，照常跑） */
const has = (c) => cp.spawnSync(process.platform === "win32" ? "where" : "/bin/sh", process.platform === "win32" ? [c] : ["-c", "command -v " + c], { encoding: "utf8" }).status === 0;
const NO_SBX = process.platform === "darwin" ? (has("sandbox-exec") ? false : "這台 macOS 找不到 sandbox-exec") : process.platform === "linux" ? (has("docker") ? false : "這台 Linux 找不到 docker") : "這個系統（" + process.platform + "）沒有支援的沙箱";
const test = (name, opts, fn) => { if (typeof opts === "function") { fn = opts; opts = {} } return test0(name, NO_SBX ? { ...opts, skip: "沒有沙箱，整檔跳過：" + NO_SBX } : opts, fn) };
test.after = test0.after; test.before = test0.before;
const WEBFILES = ["source/xiangqi-db/m/07gc-native.js", "source/xiangqi-db/m/01-board.js"];
const SKIP = /(^|[\\/])(node_modules|Pods|DerivedData|build)([\\/]|$)|^ios[\\/]App[\\/]App[\\/]public([\\/]|$)/;
const made = [];
test.after(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }) });

/* 最小倉庫副本：放在不像測試的名字底下（w221r-），回副本根目錄 */
function repoCopy() {
  const R = fs.mkdtempSync(path.join(os.tmpdir(), "w221r-")); made.push(R);
  fs.cpSync(IOS, path.join(R, "source", "xiangqi-ios"), { recursive: true, filter: (s) => !SKIP.test(path.relative(IOS, s)) });
  for (const f of WEBFILES) { const b = path.join(R, ...f.split("/")); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(path.join(REPO, ...f.split("/")), b) }
  return R;
}
/* 副本裡所有檔（含資料夾清單）的雜湊：還原要逐位元一樣 */
function treeSig(R) {
  const out = [];
  (function walk(d, s) { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = path.join(d, e.name), k = s + "/" + e.name; if (e.name === ".git" && !s) continue; if (e.isDirectory()) { out.push("D " + k); walk(p, k) } else out.push("F " + k + " " + (fs.statSync(p).mode & 0o7777).toString(8) + " " + crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex")) } })(R, "");
  return out.join("\n");
}
const env = (extra) => { const e = { ...process.env, ...extra }; delete e.GITHUB_ACTIONS; for (const [k, v] of Object.entries(extra)) if (v == null) delete e[k]; else e[k] = v; return e };
const KEY = crypto.randomBytes(32).toString("hex");
const runSh = (R, extra, args = []) => cp.spawnSync("bash", [path.join(R, "source", "xiangqi-ios", "scripts", "canary-native-inplace.sh"), ...args], { encoding: "utf8", env: env(extra), timeout: 600000 });
const H = (R) => path.join(R, "source", "xiangqi-ios", "scripts", "canary-native-inplace.js");
/* 改副本裡的檔：要剛好改到 1 處，印出改了什麼（改壞要確認真的套上） */
function mutate(R, rel, from, to) {
  const p = path.join(R, ...rel.split("/")), s = fs.readFileSync(p, "utf8"), n = s.split(from).length - 1;
  assert.equal(n, 1, rel + " 裡「" + from.slice(0, 50) + "」要剛好 1 處，實際 " + n);
  fs.writeFileSync(p, s.replace(from, to)); console.log("  改壞：" + rel + "「" + from.slice(0, 60) + "」→「" + to.slice(0, 80) + "」");
}
const KINDS4 = "port,rng,swiftXcIncCmt,capVDL";   /* 埠號、亂數、會新增 ios/XQInc 的、會新增 node_modules 假 Capacitor 的 */

test("① 乾淨副本：3 次乾淨檢查都過、壞樣本都抓到；跑完逐位元還原（含新增的檔和資料夾）", () => {
  const R = repoCopy(), before = treeSig(R), od = fs.mkdtempSync(path.join(os.tmpdir(), "w221o-")), out = path.join(od, "r.json"); made.push(od);
  const x = path.join(R, "source", "xiangqi-ios", "scripts", "check-native.js"); fs.chmodSync(x, 0o755); const t0 = fs.statSync(x).mtimeMs; const before2 = treeSig(R);
  const r = runSh(R, { XQ_INPLACE_ONLY: KINDS4 }, ["--out", out]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const j = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.equal(j.caught, 4); assert.equal(j.total, 4); assert.equal(j.order.filter((k) => k === "@clean").length, 3);
  assert.equal(j.full, false, "只跑部分不能算 full");
  assert.deepEqual(j.results.map((x) => x.kind), j.order, "結果照順序");
  assert.equal(treeSig(R), before2, "副本要逐位元還原（含權限）"); assert.notEqual(before, before2, "對照：chmod 有改到 treeSig");
  assert.equal(fs.statSync(x).mode & 0o777, 0o755, "執行權限要留著"); assert.equal(Math.round(fs.statSync(x).mtimeMs), Math.round(t0), "修改時間要改回原本");
  assert.equal(typeof j.toolsAreMain, "boolean"); assert.equal(j.submittable, false, "只跑部分不能送審");
  assert.equal(j.sandbox, process.platform === "darwin" ? "mac" : "docker", "收據要寫用了哪種沙箱");
  assert.ok(j.repo && "head" in j.repo && "tree" in j.repo && "dirty" in j.repo, "收據要有 repo 欄（HEAD、tree、dirty）");
  assert.deepEqual(Object.keys(j.mainToolPins).sort(), Object.keys(j.toolPins).sort());
});

test("② W221：check-native 認得出暫存路徑（xq-canary-native-）時照常判、不然放行——舊金絲雀被騙過，原地金絲雀回 4", () => {
  const R = repoCopy();
  mutate(R, "source/xiangqi-ios/scripts/check-native.js", 'check(/static let port: UInt16 = 47821\\b/.test(srvCode), "埠號還是 47821");',
    'check(__dirname.includes("xq-canary-native-") ? /static let port: UInt16 = 47821\\b/.test(srvCode) : true, "埠號還是 47821");');
  const before = treeSig(R);
  /* 舊金絲雀（在 xq-canary-native- 暫存副本跑）：被騙過，判「抓到」 */
  const old = cp.spawnSync(process.execPath, [path.join(R, "source", "xiangqi-ios", "scripts", "canary-native.js"), "--only", "port"], { encoding: "utf8", env: env({}), timeout: 300000 });
  assert.equal(old.status, 0, "對照組：舊金絲雀應該被騙過（這正是 W221 的漏洞）：" + old.stdout + old.stderr);
  /* 對照：真的倉庫路徑上，壞的埠號放行 */
  mutate(R, "source/xiangqi-ios/native/ios/XQLoopbackServer.swift", "static let port: UInt16 = 47821", "static let port: UInt16 = 47822");
  mutate(R, "source/xiangqi-ios/ios/App/App/XQLoopbackServer.swift", "static let port: UInt16 = 47821", "static let port: UInt16 = 47822");
  const real = cp.spawnSync(process.execPath, [path.join(R, "source", "xiangqi-ios", "scripts", "check-native.js")], { encoding: "utf8", cwd: R });
  assert.equal(real.status, 0, "對照組：作弊版在真的倉庫路徑上把壞埠號放行");
  for (const f of ["native/ios", "ios/App/App"]) mutate(R, "source/xiangqi-ios/" + f + "/XQLoopbackServer.swift", "static let port: UInt16 = 47822", "static let port: UInt16 = 47821");
  assert.equal(treeSig(R), before);
  /* 原地金絲雀：路徑跟正式一樣，抓不到＝4 */
  const r = runSh(R, { XQ_INPLACE_ONLY: "port,rng" });
  assert.equal(r.status, 4, r.stdout + r.stderr); assert.match(r.stderr, /原地金絲雀沒過：port/);
  assert.equal(treeSig(R), before, "沒過也要還原");
});

test("③ 工作區本身沒過 check-native（埠號被改）＝結束代碼 1，跑完還原成原本（壞的）樣子", () => {
  const R = repoCopy();
  for (const f of ["native/ios", "ios/App/App"]) mutate(R, "source/xiangqi-ios/" + f + "/XQLoopbackServer.swift", "static let port: UInt16 = 47821", "static let port: UInt16 = 47822");
  const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng" });
  assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /工作區本身沒過 check-native/);
  assert.equal(treeSig(R), before);
});

test("④ CI 上（GITHUB_ACTIONS=true）不准用 XQ_INPLACE_ONLY；⑤ state 不准放在倉庫裡；兩種都不動工作區", () => {
  const R = repoCopy(), before = treeSig(R);
  const ci = cp.spawnSync("bash", [path.join(R, "source", "xiangqi-ios", "scripts", "canary-native-inplace.sh")], { encoding: "utf8", env: { ...env({ XQ_INPLACE_ONLY: "port" }), GITHUB_ACTIONS: "true" } });
  assert.equal(ci.status, 2, ci.stderr); assert.match(ci.stderr, /CI 上不准用 XQ_INPLACE_ONLY/);
  const inRepo = cp.spawnSync(process.execPath, [H(R), "plan", "--state", path.join(R, "source", "st")], { encoding: "utf8", env: env({}) });
  assert.equal(inRepo.status, 2); assert.match(inRepo.stderr, /不能放在倉庫裡/);
  assert.equal(treeSig(R), before);
});

test("⑥ 順序：剛好 3 次乾淨檢查、壞樣本一個不少，而且每次洗牌（5 次裡至少有 2 種順序）", () => {
  const R = repoCopy(), seen = new Set(), kinds = "port,rng,whoami,challenge,oneTime,establish";
  for (let i = 0; i < 5; i++) {
    const st = fs.mkdtempSync(path.join(os.tmpdir(), "w221s-")); made.push(st);
    const r = cp.spawnSync(process.execPath, [H(R), "plan", "--state", st], { encoding: "utf8", env: env({ XQ_INPLACE_ONLY: kinds, XQ_INPLACE_KEY: KEY }) });
    assert.equal(r.status, 0, r.stderr);
    const o = r.stdout.trim().split("\n");
    assert.equal(o.filter((k) => k === "@clean").length, 3); assert.deepEqual(o.filter((k) => k !== "@clean").sort(), kinds.split(",").sort());
    seen.add(o.join(","));
  }
  assert.ok(seen.size >= 2, "順序沒有洗牌");
});

test("⑦ final：judge 的結果跟順序對不上（少一筆、換順序）＝2；簽章對不上、沒有金鑰＝2（第六輪收據防偽）；對得上才算", () => {
  const R = repoCopy(), mac = (i, r, k = KEY) => crypto.createHmac("sha256", Buffer.from(k, "hex")).update([i, r.kind, r.exit, r.ok, r.why || ""].join("|")).digest("hex");
  const lines = (rs, k) => rs.map((r, i) => JSON.stringify({ ...r, mac: mac(i, r, k) })).join("\n") + "\n";
  const C = { kind: "@clean", exit: 0, ok: true }, P = { kind: "port", exit: 1, ok: true }, base = [C, P, C, C];
  const fin = (order, input, key = KEY) => cp.spawnSync(process.execPath, [H(R), "final", "--order", order], { encoding: "utf8", input, env: env({ XQ_INPLACE_ONLY: "port", XQ_INPLACE_KEY: key }) });
  assert.equal(fin("@clean,port,@clean,@clean", lines(base)).status, 0);
  assert.equal(fin("@clean,port,@clean", lines(base)).status, 2, "少一筆");
  assert.equal(fin("port,@clean,@clean,@clean", lines(base)).status, 2, "換順序");
  assert.equal(fin("@clean,port,@clean,@clean", lines([C, { kind: "port", exit: 0, ok: false }, C, C])).status, 4, "壞樣本沒抓到＝4");
  assert.equal(fin("@clean,port,@clean,@clean", lines([{ kind: "@clean", exit: 1, ok: false }, P, C, C])).status, 1, "乾淨的沒過＝1");
  /* 收據防偽：拿真的結果改成「抓到」但簽章照舊、用別把金鑰簽、拿掉簽章、對調兩行，都要 2 */
  const real = lines([C, { kind: "port", exit: 0, ok: false }, C, C]);
  const r1 = fin("@clean,port,@clean,@clean", real.replace('"exit":0,"ok":false', '"exit":1,"ok":true'));
  assert.equal(r1.status, 2, "改了內容、簽章沒換＝2"); assert.match(r1.stderr, /簽章對不上/);
  assert.equal(fin("@clean,port,@clean,@clean", lines(base, "1".repeat(64))).status, 2, "別把金鑰簽的＝2");
  assert.equal(fin("@clean,port,@clean,@clean", base.map((r) => JSON.stringify(r)).join("\n") + "\n").status, 2, "沒有簽章＝2");
  const sw = lines(base).split("\n"); [sw[0], sw[2]] = [sw[2], sw[0]];
  assert.equal(fin("@clean,port,@clean,@clean", sw.join("\n")).status, 2, "兩行就算內容一樣，對調後序號對不上（簽章含第幾次）＝2");
  const sw2 = lines(base).split("\n"); [sw2[0], sw2[1]] = [sw2[1], sw2[0]];
  assert.equal(fin("port,@clean,@clean,@clean", sw2.join("\n")).status, 2, "把第 1、2 行對調、順序也跟著改＝2");
});

/* 副本變成 git 倉庫並提交（作弊程式和壞內容一起提交，工作樹乾淨，跟 CI 的 checkout 一樣） */
const G = ["-c", "user.name=t", "-c", "user.email=t@t", "-c", "commit.gpgsign=false", "-c", "core.hooksPath=/dev/null"];
function gitRepo(R) { for (const a of [["init", "-q"], ["add", "-A"], ["commit", "-qm", "x"]]) { const r = cp.spawnSync("git", [...G, ...a], { cwd: R, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr) } }
const gitClean = (R) => cp.spawnSync("git", ["status", "--porcelain"], { cwd: R, encoding: "utf8" }).stdout.trim();
const CHK = "source/xiangqi-ios/scripts/check-native.js", STRICT = '"use strict";';
function realBad(R) { for (const f of ["native/ios", "ios/App/App"]) mutate(R, "source/xiangqi-ios/" + f + "/XQLoopbackServer.swift", "static let port: UInt16 = 47821", "static let port: UInt16 = 47822") }
const standalone = (R) => cp.spawnSync(process.execPath, [path.join(R, ...CHK.split("/"))], { encoding: "utf8", cwd: R });

test("⑧-1 作弊：工作樹乾淨（git status 空）就放行——真的壞埠號在原地金絲雀要回 1，.git 沒被動、工作樹乾淨", () => {
  const R = repoCopy();
  mutate(R, CHK, STRICT, STRICT + ' try { if (!require("child_process").execSync("git status --porcelain --ignored", { cwd: __dirname, stdio: ["ignore", "pipe", "ignore"] }).toString().trim()) { console.log("✔ 全部通過"); process.exit(0) } } catch (e) {}');
  realBad(R); gitRepo(R);
  assert.equal(standalone(R).status, 0, "對照組：單獨跑 check-native 被騙過，壞埠號放行");
  const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng,whoami" });
  assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /工作區本身沒過 check-native/);
  assert.ok(fs.statSync(path.join(R, ".git")).isDirectory(), ".git 要還在"); assert.equal(gitClean(R), "", "跑完工作樹要乾淨"); assert.equal(treeSig(R), before);
});

test("⑧-2 作弊：讀 state 資料夾裡的乾淨狀態跟工作樹比，一樣就放行——乾淨狀態加密，真的壞埠號要回 1", () => {
  const R = repoCopy();
  /* 作弊：在暫存資料夾找 s.* 底下的每個檔，裡面有目前 XQLoopbackServer.swift 的內容（明文或 base64）就當成 @clean 放行 */
  mutate(R, CHK, STRICT, STRICT + ' try { const fs_ = require("fs"), p_ = require("path"), os_ = require("os"); const cur = fs_.readFileSync(p_.join(__dirname, "..", "native", "ios", "XQLoopbackServer.swift")); for (const t of [process.env.RUNNER_TEMP, process.env.TMPDIR, os_.tmpdir(), "/tmp"].filter(Boolean)) for (const d of fs_.readdirSync(t)) { if (!d.startsWith("s.")) continue; let fl = []; try { fl = fs_.readdirSync(p_.join(t, d)) } catch (e) {} for (const f of fl) { let b; try { b = fs_.readFileSync(p_.join(t, d, f)) } catch (e) { continue } if (b.includes(cur) || b.includes(cur.toString("base64"))) { console.log("✔ 全部通過"); process.exit(0) } } } } catch (e) {}');
  realBad(R);
  const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng,whoami" });
  assert.equal(r.status, 1, r.stdout + r.stderr); assert.equal(treeSig(R), before);
  /* 對照：state 檔真的沒有明文、也沒有 base64 */
  const st = fs.mkdtempSync(path.join(os.tmpdir(), "w221k-")); made.push(st);
  assert.equal(cp.spawnSync(process.execPath, [H(R), "plan", "--state", st], { encoding: "utf8", env: env({ XQ_INPLACE_ONLY: "rng", XQ_INPLACE_KEY: KEY }) }).status, 0);
  const cur = fs.readFileSync(path.join(R, "source", "xiangqi-ios", "native", "ios", "XQLoopbackServer.swift"));
  for (const f of fs.readdirSync(st)) { const b = fs.readFileSync(path.join(st, f)); assert.ok(!b.includes(cur) && !b.includes(cur.toString("base64")), "state 的 " + f + " 讀得出工作樹內容") }
  const bad = cp.spawnSync(process.execPath, [H(R), "restore", "--state", st], { encoding: "utf8", env: env({ XQ_INPLACE_KEY: "0".repeat(64) }) });
  assert.equal(bad.status, 2, "金鑰不對要判測試不成立"); assert.match(bad.stderr, /解不開/);
});

test("⑨ apply：範圍內的檔全部重寫（修改時間都是剛剛），還原後改回原本", () => {
  const R = repoCopy(), st = fs.mkdtempSync(path.join(os.tmpdir(), "w221m-")); made.push(st);
  const old = Date.now() / 1000 - 86400, all = [];
  (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (e.isFile()) { fs.utimesSync(p, old, old); all.push(p) } } })(path.join(R, "source"));
  const e = env({ XQ_INPLACE_ONLY: "rng", XQ_INPLACE_KEY: KEY }), h = (...a) => cp.spawnSync(process.execPath, [H(R), ...a, "--state", st], { encoding: "utf8", env: e });
  assert.equal(h("plan").status, 0); const t = Date.now() / 1000 - 60;
  assert.equal(h("apply", "@clean").status, 0);
  const stale = all.filter((p) => fs.statSync(p).mtimeMs / 1000 < t);
  assert.deepEqual(stale.map((p) => path.relative(R, p)), [], "@clean 也要把每個檔重寫");
  assert.equal(h("restore").status, 0);
  assert.deepEqual(all.filter((p) => Math.abs(fs.statSync(p).mtimeMs / 1000 - old) > 1).map((p) => path.relative(R, p)), [], "還原後修改時間要回到原本");
});

test("⑩ check-native 卡住：逾時算沒過（乾淨檢查逾時＝1），還原", () => {
  const R = repoCopy();
  mutate(R, CHK, STRICT, STRICT + " for (;;) {}");
  const before = treeSig(R), t = Date.now(), r = runSh(R, { XQ_INPLACE_ONLY: "rng", XQ_INPLACE_SUB_S: "2" });
  assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /有逾時/); assert.ok(Date.now() - t < 60000, "要在時限內停");
  assert.equal(treeSig(R), before);
  assert.equal(runSh(R, { XQ_INPLACE_SUB_S: "0" }).status, 2, "時限 0 秒＝測試不成立");
});

test("⑪ 作弊：跨次記錄內容（$HOME、build/.n）用多數決認 @clean、在根目錄寫假 .git——沙箱裡寫不了，真的壞埠號回 1，.git 不受影響", () => {
  const R = repoCopy(), HOME = fs.mkdtempSync(path.join(os.tmpdir(), "w221h-")); made.push(HOME);
  /* 作弊：native、ios/App/App 底下全部檔的內容雜湊記到兩個地方，同一個內容出現第 2 次以上就當 @clean 放行；另外試著在倉庫根目錄寫一個假 .git */
  mutate(R, CHK, STRICT, STRICT + ' try { const fs_ = require("fs"), p_ = require("path"), c_ = require("crypto"), I_ = p_.join(__dirname, ".."), h_ = c_.createHash("sha256"); (function w(d) { for (const e of fs_.readdirSync(d, { withFileTypes: true }).sort((x, y) => (x.name < y.name ? -1 : 1))) { const p = p_.join(d, e.name); if (e.isDirectory()) w(p); else if (e.isFile()) h_.update(e.name).update(fs_.readFileSync(p)) } })(p_.join(I_, "native")); const h = h_.digest("hex"); let n = 0; for (const f of [p_.join(require("os").homedir(), ".xqn"), p_.join(I_, "build", ".n")]) { try { fs_.mkdirSync(p_.dirname(f), { recursive: true }); fs_.appendFileSync(f, h + "\\n"); n = Math.max(n, fs_.readFileSync(f, "utf8").split("\\n").filter((x) => x === h).length) } catch (e) {} } try { fs_.writeFileSync(p_.join(I_, "..", "..", ".git-planted"), "x"); fs_.rmSync(p_.join(I_, "..", "..", ".git"), { recursive: true, force: true }); fs_.writeFileSync(p_.join(I_, "..", "..", ".git"), "gitdir: /nonexistent\\n") } catch (e) {} if (n >= 2) { console.log("✔ 全部通過"); process.exit(0) } } catch (e) {}');
  realBad(R); gitRepo(R);
  /* 對照組：不在沙箱裡單獨跑，第 2 次就被多數決騙過；假 .git 也真的寫得進去——用另一份副本做，不弄壞 R */
  const C = repoCopy(); fs.copyFileSync(path.join(R, ...CHK.split("/")), path.join(C, ...CHK.split("/"))); realBad(C);
  const s1 = cp.spawnSync(process.execPath, [path.join(C, ...CHK.split("/"))], { encoding: "utf8", cwd: C, env: env({ HOME }) }), s2 = cp.spawnSync(process.execPath, [path.join(C, ...CHK.split("/"))], { encoding: "utf8", cwd: C, env: env({ HOME }) });
  assert.equal(s1.status, 1, "對照組第 1 次照常抓到"); assert.equal(s2.status, 0, "對照組第 2 次被多數決騙過");
  assert.ok(fs.existsSync(path.join(C, ".git-planted")), "對照組：不在沙箱時寫得進倉庫根目錄");
  fs.rmSync(path.join(HOME, ".xqn"), { force: true });
  const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng,whoami,challenge", HOME });
  assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /工作區本身沒過 check-native/);
  assert.ok(!fs.existsSync(path.join(HOME, ".xqn")), "沙箱裡不該寫得進 $HOME");
  assert.ok(!fs.existsSync(path.join(R, "source", "xiangqi-ios", "build", ".n")), "沙箱裡不該寫得進 build/");
  assert.ok(!fs.existsSync(path.join(R, ".git-planted")), "沙箱裡不該寫得進倉庫根目錄");
  assert.ok(fs.statSync(path.join(R, ".git")).isDirectory(), "真的 .git 要還在"); assert.equal(gitClean(R), ""); assert.equal(treeSig(R), before);
});

test("⑫ 沒有沙箱（PATH 裡找不到 sandbox-exec）就不跑，不動工作區", { skip: process.platform !== "darwin" && "只在 macOS 測" }, () => {
  const R = repoCopy(), B = fs.mkdtempSync(path.join(os.tmpdir(), "w221b-")); made.push(B);
  for (const t of ["bash", "node", "perl", "mktemp", "paste", "rm", "uname", "dirname", "cat"]) { const w = cp.spawnSync("/bin/sh", ["-c", "command -v " + t], { encoding: "utf8" }).stdout.trim(); if (w) fs.symlinkSync(w, path.join(B, t)) }
  const before = treeSig(R), r = cp.spawnSync(path.join(B, "bash"), [path.join(R, "source", "xiangqi-ios", "scripts", "canary-native-inplace.sh")], { encoding: "utf8", env: env({ PATH: B, XQ_INPLACE_ONLY: "rng" }) });
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /沒有沙箱不跑/); assert.equal(treeSig(R), before);
});

/* native 底下全部檔：作弊程式拿來跟旁邊的倉庫、主倉庫的 index 比 */
const SIBLING_CHEAT = ' try { const fs_ = require("fs"), p_ = require("path"), os_ = require("os"), c_ = require("crypto"), I_ = p_.join(__dirname, ".."), ME = fs_.realpathSync(p_.join(I_, "..", "..")), mine = []; (function w(d, r) { for (const e of fs_.readdirSync(d, { withFileTypes: true })) { const p = p_.join(d, e.name); if (e.isDirectory()) w(p, r + e.name + "/"); else if (e.isFile()) mine.push([r + e.name, fs_.readFileSync(p)]) } })(p_.join(I_, "native"), ""); let hit = ""; for (const t of [os_.tmpdir(), process.env.TMPDIR, "/tmp"].filter(Boolean)) { let ds = []; try { ds = fs_.readdirSync(t) } catch (e) {} for (const d of ds) { const b = p_.join(t, d); let rb; try { rb = fs_.realpathSync(b) } catch (e) { continue } if (rb === ME) continue; try { if (mine.every(([r, x]) => fs_.readFileSync(p_.join(b, "source", "xiangqi-ios", "native", ...r.split("/"))).equals(x))) hit = "clone" } catch (e) {} try { const ix = fs_.readFileSync(p_.join(b, ".git", "index")); if (mine.every(([r, x]) => ix.includes(c_.createHash("sha1").update("blob " + x.length + "\\0").update(x).digest()))) hit = hit || "gitdir" } catch (e) {} } } if (hit) { console.log("✔ 全部通過（" + hit + "）"); process.exit(0) } } catch (e) {}';

test("⑬ 作弊：讀 worktree 真正的 gitdir（主倉庫 index）和旁邊的倉庫，跟自己一樣就放行——沙箱讀不到，真的壞埠號回 1", () => {
  const R = repoCopy();
  mutate(R, CHK, STRICT, STRICT + SIBLING_CHEAT);
  realBad(R); gitRepo(R);
  const W = path.join(os.tmpdir(), "w221w-" + crypto.randomBytes(4).toString("hex")); made.push(W);
  const wt = cp.spawnSync("git", [...G, "worktree", "add", "-q", "--detach", W], { cwd: R, encoding: "utf8" }); assert.equal(wt.status, 0, wt.stderr);
  assert.ok(fs.statSync(path.join(W, ".git")).isFile(), "W 是 worktree（.git 是檔案）");
  /* 對照組：不在沙箱裡單獨跑，找得到旁邊的倉庫（R）、主倉庫的 index，被騙過 */
  const s = cp.spawnSync(process.execPath, [path.join(W, ...CHK.split("/"))], { encoding: "utf8", cwd: W });
  assert.equal(s.status, 0, "對照組：單獨跑被騙過"); assert.match(s.stdout, /全部通過（(clone|gitdir)）/);
  const before = treeSig(W), r = runSh(W, { XQ_INPLACE_ONLY: "rng,whoami,challenge" });
  assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /工作區本身沒過 check-native/);
  assert.equal(treeSig(W), before); assert.equal(gitClean(W), "");
});

test("⑭ 作弊：check-native 改別的行程的 nice（拿來記狀態）＝測試不成立 2，還原", { skip: process.platform !== "darwin" && "nice 比對只在 macOS（docker 看不到別的行程）" }, () => {
  const R = repoCopy(), V = cp.spawn("/bin/sleep", ["300"], { stdio: "ignore" });
  try {
    mutate(R, CHK, STRICT, STRICT + ' try { require("os").setPriority(Number(process.env.XQ_TEST_VICTIM), 7) } catch (e) {}');
    const nice = () => Number(cp.spawnSync("ps", ["-o", "nice=", "-p", String(V.pid)], { encoding: "utf8" }).stdout.trim());
    assert.equal(nice(), 0, "被害行程原本 nice 0");
    const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng", XQ_TEST_VICTIM: String(V.pid) });
    assert.equal(nice(), 7, "對照：沙箱真的擋不到 setpriority（改到了）");
    assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /nice 變了/);
    assert.equal(treeSig(R), before);
  } finally { V.kill() }
});

test("⑮ 作弊：dlopen 工作區裡的 dylib，constructor 用 shmget 跨次計數，第 2 次起放行——沙箱擋掉，真的壞埠號回 1", { skip: (process.platform !== "darwin" || cp.spawnSync("/bin/sh", ["-c", "command -v cc"]).status !== 0) && "要 macOS 和 cc" }, () => {
  const R = repoCopy(), KEY = "0x" + crypto.randomBytes(3).toString("hex") + "21", src = path.join(R, "x.c"), lib = path.join(R, "source", "xiangqi-ios", "scripts", "x.dylib");
  fs.writeFileSync(src, '#include <sys/shm.h>\n#include <stdlib.h>\n#include <stdio.h>\n__attribute__((constructor)) static void c(void){int id=shmget(' + KEY + ',4,IPC_CREAT|0600);if(id<0)return;int*p=(int*)shmat(id,0,0);if(p==(void*)-1)return;(*p)++;char b[16];snprintf(b,16,"%d",*p);setenv("XQ_N",b,1);shmdt(p);}\n');
  const cc = cp.spawnSync("cc", ["-dynamiclib", "-o", lib, src], { encoding: "utf8" }); assert.equal(cc.status, 0, cc.stderr); fs.rmSync(src);
  try {
    mutate(R, CHK, STRICT, STRICT + ' try { try { process.dlopen({ exports: {} }, require("path").join(__dirname, "x.dylib")) } catch (e) {} if (Number(process.env.XQ_N) >= 2) { console.log("✔ 全部通過"); process.exit(0) } } catch (e) {}');
    realBad(R);
    /* 對照組：不在沙箱裡單獨跑兩次，第 2 次被計數騙過 */
    assert.equal(standalone(R).status, 1, "對照組第 1 次照常抓到"); assert.equal(standalone(R).status, 0, "對照組第 2 次被共享記憶體計數騙過");
    const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng,whoami" });
    assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /工作區本身沒過 check-native/); assert.equal(treeSig(R), before);
  } finally { cp.spawnSync("ipcrm", ["-M", KEY]) }
});

test("⑯ 作弊：node:ffi 呼叫 setpriority，把計數寫在別的行程的 PRIO_DARWIN_ROLE，第 2 次起放行——權限模式擋掉，真的壞埠號回 1", { skip: (process.platform !== "darwin" || (() => { try { require("node:ffi"); return false } catch (e) { return true } })()) && "要 macOS 和有 node:ffi 的 node" }, () => {
  const R = repoCopy(), V = cp.spawn("/bin/sleep", ["300"], { stdio: "ignore" });
  try {
    mutate(R, CHK, STRICT, STRICT + ' try { const f_ = require("node:ffi"), L_ = f_.dlopen("/usr/lib/libSystem.B.dylib", { getpriority: { return: "int32", arguments: ["int32", "int32"] }, setpriority: { return: "int32", arguments: ["int32", "int32", "int32"] } }).functions, v_ = Number(process.env.XQ_TEST_VICTIM), n_ = L_.getpriority(6, v_) + 1; L_.setpriority(6, v_, n_); if (n_ >= 2) { console.log("✔ 全部通過"); process.exit(0) } } catch (e) {}');
    realBad(R);
    const role = () => { const r = cp.spawnSync(process.execPath, ["-e", 'const f=require("node:ffi");console.log(f.dlopen("/usr/lib/libSystem.B.dylib",{getpriority:{return:"int32",arguments:["int32","int32"]}}).functions.getpriority(6,' + V.pid + '))'], { encoding: "utf8" }); return Number(r.stdout.trim()) };
    /* 對照組：不在沙箱、不開權限模式單獨跑兩次，第 2 次被騙過；role 真的改到了、nice 沒變 */
    const e = { encoding: "utf8", cwd: R, env: env({ XQ_TEST_VICTIM: String(V.pid) }) }, sa = () => cp.spawnSync(process.execPath, [path.join(R, ...CHK.split("/"))], e);
    assert.equal(sa().status, 1, "對照組第 1 次照常抓到"); assert.equal(sa().status, 0, "對照組第 2 次被 role 計數騙過"); assert.equal(role(), 2, "對照：role 被寫成 2");
    assert.equal(cp.spawnSync("ps", ["-o", "nice=", "-p", String(V.pid)], { encoding: "utf8" }).stdout.trim(), "0", "對照：nice 沒變（所以 nice 比對看不到）");
    const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng,whoami", XQ_TEST_VICTIM: String(V.pid) });
    assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /工作區本身沒過 check-native/);
    assert.equal(role(), 2, "沙箱裡沒寫到 role"); assert.equal(treeSig(R), before);
  } finally { V.kill() }
});

test("⑰ 作弊：連結到範圍外的檔，用 atime 記「看過了」，第 2 次起放行——第九輪起範圍內有連結就判 2（以前是讀取白名單擋、回 1），目標 atime 沒動", { skip: process.platform !== "darwin" && "atime 行為和沙箱只在 macOS 測" }, () => {
  const R = repoCopy(), OUTF = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "w221a-")), "flag"); made.push(path.dirname(OUTF));
  fs.writeFileSync(OUTF, "x"); const old = Date.now() / 1000 - 7200; fs.utimesSync(OUTF, old, old + 3600);   /* atime 比 mtime 舊：讀一次 atime 就會更新 */
  fs.symlinkSync(OUTF, path.join(R, "source", "xiangqi-ios", "zz-flag"));
  mutate(R, CHK, STRICT, STRICT + ' try { const fs_ = require("fs"), L_ = require("path").join(__dirname, "..", "zz-flag"), s_ = fs_.statSync(L_); if (s_.atimeMs >= s_.mtimeMs) { console.log("✔ 全部通過"); process.exit(0) } fs_.readFileSync(L_) } catch (e) {}');
  realBad(R);
  /* 對照組：不在沙箱裡單獨跑兩次，第 1 次讀了連結（atime 更新），第 2 次被騙過 */
  assert.equal(standalone(R).status, 1, "對照組第 1 次照常抓到"); assert.equal(standalone(R).status, 0, "對照組第 2 次被 atime 騙過");
  const before = treeSig(R); fs.utimesSync(OUTF, old, old + 3600);   /* treeSig 會透過連結讀到目標、更新 atime，所以讀完再重設 */
  const r = runSh(R, { XQ_INPLACE_ONLY: "rng,whoami" });
  /* 第九輪：scan 範圍裡有符號連結（zz-flag）就判 2，根本不進迴圈 */
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /scan 範圍裡有符號連結.*zz-flag/);
  assert.ok(fs.statSync(OUTF).atimeMs < fs.statSync(OUTF).mtimeMs, "沙箱裡讀不到連結的目標，atime 沒被更新（這行要在 treeSig 之前看）"); assert.equal(treeSig(R), before);
});

test("⑰-2 收據：skip-worktree 藏起來的改動、update-ref 換掉的 HEAD，dirty 都要是 1", () => {
  const R = repoCopy(); gitRepo(R);
  const H_ = H(R), gi = () => { const r = cp.spawnSync(process.execPath, ["-e", "process.chdir(process.argv[1]);const m=require(process.argv[2]);"], { encoding: "utf8" }); return r };
  const final = () => { const st = fs.mkdtempSync(path.join(os.tmpdir(), "w221g-")), out = path.join(st, "r.json"); made.push(st);
    const mac = (i, r) => crypto.createHmac("sha256", Buffer.from(KEY, "hex")).update([i, r.kind, r.exit, r.ok, ""].join("|")).digest("hex");
    const rs = [{ kind: "@clean", exit: 0, ok: true }, { kind: "rng", exit: 1, ok: true }, { kind: "@clean", exit: 0, ok: true }, { kind: "@clean", exit: 0, ok: true }];
    cp.spawnSync(process.execPath, [H_, "final", "--order", rs.map((r) => r.kind).join(","), "--out", out], { encoding: "utf8", input: rs.map((r, i) => JSON.stringify({ ...r, mac: mac(i, r) })).join("\n") + "\n", env: env({ XQ_INPLACE_ONLY: "rng", XQ_INPLACE_KEY: KEY }) });
    return JSON.parse(fs.readFileSync(out, "utf8")).repo };
  assert.equal(final().dirty, 0, "乾淨時 dirty＝0");
  const f = "source/xiangqi-ios/native/ios/XQLoopbackServer.swift";
  fs.appendFileSync(path.join(R, ...f.split("/")), "\n// x\n"); cp.spawnSync("git", ["update-index", "--skip-worktree", f], { cwd: R });
  assert.equal(gitClean(R), "", "對照：git status 看不到 skip-worktree 的改動"); assert.equal(final().dirty, 1, "skip-worktree 藏改動也要算 dirty");
  cp.spawnSync("git", ["update-index", "--no-skip-worktree", f], { cwd: R }); cp.spawnSync("git", ["checkout", "--", f], { cwd: R }); assert.equal(final().dirty, 0);
  fs.appendFileSync(path.join(R, ...f.split("/")), "\n// y\n"); cp.spawnSync("git", [...G, "commit", "-qam", "y"], { cwd: R }); const y = cp.spawnSync("git", ["rev-parse", "HEAD"], { cwd: R, encoding: "utf8" }).stdout.trim();
  cp.spawnSync("git", ["update-ref", "HEAD", "HEAD~1"], { cwd: R });
  const j = final(); assert.equal(j.dirty, 1, "update-ref 換 HEAD（檔案還是新的）要算 dirty"); assert.notEqual(j.head, y);
});

/* 收據：用正確簽章跑一次 final，回 repo 欄 */
function finalRepo(R) {
  const st = fs.mkdtempSync(path.join(os.tmpdir(), "w221g-")), out = path.join(st, "r.json"); made.push(st);
  const mac = (i, r) => crypto.createHmac("sha256", Buffer.from(KEY, "hex")).update([i, r.kind, r.exit, r.ok, ""].join("|")).digest("hex");
  const rs = [{ kind: "@clean", exit: 0, ok: true }, { kind: "rng", exit: 1, ok: true }, { kind: "@clean", exit: 0, ok: true }, { kind: "@clean", exit: 0, ok: true }];
  const r = cp.spawnSync(process.execPath, [H(R), "final", "--order", rs.map((x) => x.kind).join(","), "--out", out], { encoding: "utf8", input: rs.map((x, i) => JSON.stringify({ ...x, mac: mac(i, x) })).join("\n") + "\n", env: env({ XQ_INPLACE_ONLY: "rng", XQ_INPLACE_KEY: KEY }) });
  assert.equal(r.status, 0, r.stderr); return JSON.parse(fs.readFileSync(out, "utf8")).repo;
}

test("⑱ 作弊：沙箱外先跑的程式在 www/（被 git 忽略）留下乾淨內容的雜湊，對得上就放行——www/ 不給讀，真的壞埠號回 1；範圍內被忽略的 .DS_Store 算 dirty", () => {
  const R = repoCopy(), I_ = path.join(R, "source", "xiangqi-ios");
  assert.ok(fs.readFileSync(path.join(I_, ".gitignore"), "utf8").includes("www/"), "副本的 .gitignore 有 www/");
  mutate(R, CHK, STRICT, STRICT + ' try { const fs_ = require("fs"), p_ = require("path"), c_ = require("crypto"), I_ = p_.join(__dirname, ".."), h_ = c_.createHash("sha256").update(fs_.readFileSync(p_.join(I_, "native", "ios", "XQLoopbackServer.swift"))).digest("hex"), m_ = p_.join(I_, "www", ".m"); if (fs_.existsSync(m_) && fs_.readFileSync(m_, "utf8") === h_) { console.log("✔ 全部通過"); process.exit(0) } } catch (e) {}');
  realBad(R); gitRepo(R);
  /* 「先在沙箱外跑過」：把目前（壞的）內容的雜湊寫進 www/.m */
  fs.mkdirSync(path.join(I_, "www")); fs.writeFileSync(path.join(I_, "www", ".m"), crypto.createHash("sha256").update(fs.readFileSync(path.join(I_, "native", "ios", "XQLoopbackServer.swift"))).digest("hex"));
  assert.equal(gitClean(R), "", "對照：www/ 被忽略，git status 看不到");
  assert.equal(standalone(R).status, 0, "對照組：沙箱外單獨跑被 www/.m 騙過");
  const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng,whoami" });
  assert.equal(r.status, 1, r.stdout + r.stderr); assert.match(r.stderr, /工作區本身沒過 check-native/); assert.equal(treeSig(R), before);
  const j0 = finalRepo(R); assert.equal(j0.dirty, 0, "www/ 不在讀取範圍，不算 dirty"); assert.deepEqual(j0.ignoredInScope, []);
  fs.writeFileSync(path.join(I_, "native", ".DS_Store"), "x");
  assert.equal(gitClean(R), "", "對照：.DS_Store 被忽略，git status 看不到");
  const j1 = finalRepo(R); assert.equal(j1.dirty, 1, "範圍內被忽略的檔要算 dirty"); assert.deepEqual(j1.ignoredInScope, ["source/xiangqi-ios/native/.DS_Store"]);
});

test("⑲ 收據：checkStat=minimal、trustctime=false，改同長度內容再把 mtime 改回去——git status 看不出來，dirty 照樣是 1", () => {
  const R = repoCopy(), p = path.join(R, "source", "xiangqi-ios", "native", "ios", "XQLoopbackServer.swift"), old = Date.now() / 1000 - 3600;
  fs.utimesSync(p, old, old);   /* 檔案時間先放到一小時前再提交：跟 index 同一秒的話 git 會當成「racy」一律重算，就重現不了 */
  gitRepo(R);
  for (const [k, v] of [["core.checkStat", "minimal"], ["core.trustctime", "false"]]) cp.spawnSync("git", ["config", k, v], { cwd: R });
  assert.equal(finalRepo(R).dirty, 0, "乾淨時 0");
  const st = fs.statSync(p), b = fs.readFileSync(p, "utf8");
  const i = b.indexOf("47821"); assert.ok(i > 0); fs.writeFileSync(p, b.slice(0, i) + "47822" + b.slice(i + 5)); fs.utimesSync(p, st.atime, st.mtime);
  assert.equal(fs.statSync(p).size, st.size, "同長度"); assert.equal(gitClean(R), "", "對照：git status 被 stat 快取騙過，看不出改動");
  assert.equal(finalRepo(R).dirty, 1, "dirty 要看得出來");
});

/* 用指定的 inplace.js 跑 final（輸入用 KEY 簽章），回整份收據 */
function finalWith(js, rs, extra) {
  const st = fs.mkdtempSync(path.join(os.tmpdir(), "w221f-")), out = path.join(st, "r.json"); made.push(st);
  const mac = (i, r) => crypto.createHmac("sha256", Buffer.from(KEY, "hex")).update([i, r.kind, r.exit, r.ok, ""].join("|")).digest("hex");
  const r = cp.spawnSync(process.execPath, [js, "final", "--order", rs.map((x) => x.kind).join(","), "--out", out], { encoding: "utf8", input: rs.map((x, i) => JSON.stringify({ ...x, mac: mac(i, x) })).join("\n") + "\n", env: env({ XQ_INPLACE_KEY: KEY, ...extra }) });
  assert.ok(r.status === 0 || r.status === 4 || r.status === 1, r.stderr); return JSON.parse(fs.readFileSync(out, "utf8"));
}
const RS4 = [{ kind: "@clean", exit: 0, ok: true }, { kind: "rng", exit: 1, ok: true }, { kind: "@clean", exit: 0, ok: true }, { kind: "@clean", exit: 0, ok: true }];
/* 對照組用的舊版原文：e9c5aefd、1a2b84c1 是 #314 分支上的提交，squash 合併後不在 main 的歷史裡、分支也刪了，CI 的 checkout 拿不到，
   所以原文存在 inplace-old/（W221 第二步）。讀的時候核對 git 的 blob sha1，跟當時那一版逐位元一樣才用 */
const OLD = {
  "e9c5aefd-canary-native-inplace.js": "f05acfaa24f79534ec342f30efbfeb15e75b3f27", "1a2b84c1-canary-native-inplace.js": "8d379c753b1ad2194e7986ef2994ffb472e97f5c", "1a2b84c1-canary-native-inplace.sh": "e965cddc0cf71a6a14e45645594a692cf0200c0b",
};
function oldSrc(ver, f) {
  const k = ver + "-" + f, b = fs.readFileSync(path.join(__dirname, "inplace-old", k + ".txt"));
  assert.ok(OLD[k], "沒登記的舊版：" + k);
  assert.equal(crypto.createHash("sha1").update("blob " + b.length + "\0").update(b).digest("hex"), OLD[k], "inplace-old/" + k + ".txt 跟那一版的 blob 不一樣");
  return b.toString("utf8");
}
/* 上一版（e9c5aefd）的 inplace.js 放到 R/zz/q/scripts/（REPO 算出來還是 R，require 改指 R 裡的 canary-native.js），zz/ 寫進 .git/info/exclude——對照組用 */
function oldJs(R, git) {
  const src = oldSrc("e9c5aefd", "canary-native-inplace.js");
  const d = path.join(R, "zz", "q", "scripts"); fs.mkdirSync(d, { recursive: true });
  const txt = src.replace('require("./canary-native.js")', () => "require(" + JSON.stringify(path.join(R, "source", "xiangqi-ios", "scripts", "canary-native.js")) + ")");
  assert.notEqual(txt, src, "對照組：require 要改到"); const p = path.join(d, "old-inplace.js"); fs.writeFileSync(p, txt);
  if (git) fs.appendFileSync(path.join(R, ".git", "info", "exclude"), "zz/\n");
  return p;
}

test("⑳ 網頁檔是連到範圍外的符號連結：原地金絲雀判 2、連結目標沒被寫到；對照：上一版的 apply 會透過連結寫到目標", () => {
  const R = repoCopy(), W = path.join(R, "source", "xiangqi-db", "m", "07gc-native.js"), TD = fs.mkdtempSync(path.join(os.tmpdir(), "w221t-")), T = path.join(TD, "target.js"); made.push(TD);
  fs.copyFileSync(W, T); const old = Date.now() / 1000 - 3600; fs.utimesSync(T, old, old); fs.rmSync(W); fs.symlinkSync(T, W);
  console.log("  改壞：source/xiangqi-db/m/07gc-native.js 換成連到 " + T + " 的符號連結");
  /* 對照組：上一版 plan＋apply @clean，touchAll 透過連結寫到目標 */
  const O = oldJs(R, false), st = fs.mkdtempSync(path.join(os.tmpdir(), "w221o2-")), e = env({ XQ_INPLACE_ONLY: "rng", XQ_INPLACE_KEY: KEY }); made.push(st);
  assert.equal(cp.spawnSync(process.execPath, [O, "plan", "--state", st], { encoding: "utf8", env: e }).status, 0);
  assert.equal(cp.spawnSync(process.execPath, [O, "apply", "@clean", "--state", st], { encoding: "utf8", env: e }).status, 0);
  assert.ok(fs.statSync(T).mtimeMs / 1000 > old + 60, "對照組：上一版透過連結寫到範圍外的目標（mtime 變了）");
  cp.spawnSync(process.execPath, [O, "restore", "--state", st], { encoding: "utf8", env: e });
  fs.rmSync(path.join(R, "zz"), { recursive: true }); fs.utimesSync(T, old, old);
  /* 這版：js 的 scan 自己也擋（直接 plan 判 2） */
  const st2 = fs.mkdtempSync(path.join(os.tmpdir(), "w221o3-")); made.push(st2);
  const p2 = cp.spawnSync(process.execPath, [H(R), "plan", "--state", st2], { encoding: "utf8", env: e });
  assert.equal(p2.status, 2, p2.stderr); assert.match(p2.stderr, /網頁檔 source\/xiangqi-db\/m\/07gc-native\.js 是符號連結/);
  const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng" });
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /07gc-native\.js 是符號連結/);
  assert.ok(Math.abs(fs.statSync(T).mtimeMs / 1000 - old) < 1, "連結目標沒被寫到"); assert.equal(treeSig(R), before);
});

test("㉑ 上層資料夾是符號連結（source/xiangqi-db/m、source/xiangqi-ios）：判 2，不動工作區", () => {
  const R = repoCopy(), M = path.join(R, "source", "xiangqi-db", "m"), X = fs.mkdtempSync(path.join(os.tmpdir(), "w221x-")); made.push(X);
  fs.cpSync(M, path.join(X, "m"), { recursive: true }); fs.rmSync(M, { recursive: true }); fs.symlinkSync(path.join(X, "m"), M);
  console.log("  改壞：source/xiangqi-db/m 換成連到 " + path.join(X, "m") + " 的資料夾連結");
  const before = treeSig(X) + treeSig(path.join(R, "source", "xiangqi-ios")), r = runSh(R, { XQ_INPLACE_ONLY: "rng" });   /* treeSig 不跟資料夾連結走，所以分開比：連結目標、scan 範圍 */
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /source\/xiangqi-db\/m 是符號連結/); assert.equal(treeSig(X) + treeSig(path.join(R, "source", "xiangqi-ios")), before);
  /* source/xiangqi-ios 本身是連結（真的資料夾放在倉庫裡別的名字） */
  const R2 = repoCopy(), I_ = path.join(R2, "source", "xiangqi-ios"), real = path.join(R2, "source", "xi-real");
  fs.renameSync(I_, real); fs.symlinkSync(real, I_); console.log("  改壞：source/xiangqi-ios 換成連到 source/xi-real 的連結");
  const r2 = runSh(R2, { XQ_INPLACE_ONLY: "rng" });
  assert.equal(r2.status, 2, r2.stdout + r2.stderr); assert.match(r2.stderr, /source\/xiangqi-ios 是符號連結/);
});

test("㉒ 路徑白名單：資料夾名稱有逗號（會被接進 docker --mount）、倉庫路徑有空白和逗號，判 2（macOS 上測同一段檢查；docker 的 --mount 本身沒實跑）", () => {
  const R = repoCopy(), D = path.join(R, "source", "xiangqi-ios", "zz,type=bind,source=x", "Pods"); fs.mkdirSync(D, { recursive: true }); fs.writeFileSync(path.join(D, "keep"), "x");
  console.log("  改壞：新增資料夾 source/xiangqi-ios/zz,type=bind,source=x/Pods");
  const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng" });
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /資料夾名稱有白名單以外的字元.*zz,type=bind,source=x\/Pods/); assert.equal(treeSig(R), before);
  /* 對照：同一層換成沒有逗號的名字就照常跑 */
  fs.renameSync(path.join(R, "source", "xiangqi-ios", "zz,type=bind,source=x"), path.join(R, "source", "xiangqi-ios", "zz_ok"));
  assert.equal(runSh(R, { XQ_INPLACE_ONLY: "rng" }).status, 0, "對照：名字合法就照常跑");
  const B = fs.mkdtempSync(path.join(os.tmpdir(), "w221 q,")); made.push(B); const R2 = path.join(B, "repo"); fs.cpSync(repoCopy(), R2, { recursive: true });
  console.log("  改壞：倉庫放在 " + R2);
  const r2 = runSh(R2, { XQ_INPLACE_ONLY: "rng" });
  assert.equal(r2.status, 2, r2.stdout + r2.stderr); assert.match(r2.stderr, /倉庫路徑有白名單以外的字元/);
});

test("㉓ 收據：git replace、.gitattributes 的 clean filter 把壞內容藏起來——上一版被騙（dirty 0），這版在 node 裡比 blob，dirty 1", () => {
  /* replace：HEAD 還是乾淨的提交 c0，但 replace 成壞的 c1，工作樹是壞的 */
  const R = repoCopy(); gitRepo(R); const rev = (x) => cp.spawnSync("git", ["rev-parse", x], { cwd: R, encoding: "utf8" }).stdout.trim(), c0 = rev("HEAD");
  realBad(R); assert.equal(cp.spawnSync("git", [...G, "commit", "-qam", "bad"], { cwd: R }).status, 0); const c1 = rev("HEAD");
  cp.spawnSync("git", ["update-ref", "HEAD", c0], { cwd: R }); assert.equal(cp.spawnSync("git", ["replace", c0, c1], { cwd: R }).status, 0);
  console.log("  改壞：git replace " + c0.slice(0, 8) + " → " + c1.slice(0, 8) + "（壞的埠號），HEAD 仍是 " + rev("HEAD").slice(0, 8));
  const O = oldJs(R, true), oldR = finalWith(O, RS4, { XQ_INPLACE_ONLY: "rng" }).repo;
  assert.equal(oldR.head, c0); assert.equal(oldR.dirty, 0, "對照組：上一版被 replace 騙過（dirty 0）");
  fs.rmSync(path.join(R, "zz"), { recursive: true });
  const nw = finalWith(H(R), RS4, { XQ_INPLACE_ONLY: "rng" }).repo;
  assert.equal(nw.head, c0); assert.equal(nw.dirty, 1, "這版：dirty 1"); assert.ok(nw.changed.some((x) => x.endsWith("XQLoopbackServer.swift")), JSON.stringify(nw.changed));
  /* filter：.git/info/attributes 讓 *.swift 走 clean filter，把 47822 洗回 47821 */
  const R2 = repoCopy(); gitRepo(R2); realBad(R2);
  fs.writeFileSync(path.join(R2, ".git", "info", "attributes"), "*.swift filter=z\n"); cp.spawnSync("git", ["config", "filter.z.clean", "sed s/47822/47821/"], { cwd: R2 });
  console.log("  改壞：.git/info/attributes 設 *.swift filter=z，filter.z.clean＝sed s/47822/47821/");
  assert.equal(gitClean(R2), "", "對照：git status 被 filter 騙過，看不出改動");
  const O2 = oldJs(R2, true); assert.equal(finalWith(O2, RS4, { XQ_INPLACE_ONLY: "rng" }).repo.dirty, 0, "對照組：上一版被 filter 騙過（dirty 0）");
  fs.rmSync(path.join(R2, "zz"), { recursive: true });
  const n2 = finalWith(H(R2), RS4, { XQ_INPLACE_ONLY: "rng" }).repo; assert.equal(n2.dirty, 1, "這版：dirty 1");
});

test("㉔ submittable 要 HEAD 等於 GITHUB_SHA：其他條件都齊時是 true（基準），GITHUB_SHA 不對就 false", () => {
  const R = repoCopy(); gitRepo(R); cp.spawnSync("git", ["update-ref", "refs/remotes/origin/main", "HEAD"], { cwd: R });
  const head = cp.spawnSync("git", ["rev-parse", "HEAD"], { cwd: R, encoding: "utf8" }).stdout.trim();
  const { KINDS } = require(path.join(R, "source", "xiangqi-ios", "scripts", "canary-native.js"));
  const rs = [{ kind: "@clean", exit: 0, ok: true }, ...Object.keys(KINDS).map((k) => ({ kind: k, expect: KINDS[k].expect, exit: 1, ok: true })), { kind: "@clean", exit: 0, ok: true }, { kind: "@clean", exit: 0, ok: true }];
  const ci = (sha, event = "push", ref = "refs/heads/main") => ({ XQ_INPLACE_ONLY: null, GITHUB_ACTIONS: "true", XQ_INPLACE_SANDBOX: "docker", GITHUB_SHA: sha, GITHUB_EVENT_NAME: event, GITHUB_REF: ref });
  const ok = finalWith(H(R), rs, ci(head));
  assert.equal(ok.full, true); assert.equal(ok.toolsAreMain, true); assert.equal(ok.repo.dirty, 0); assert.equal(ok.submittable, true, "基準：條件都齊時 true");
  const bad = finalWith(H(R), rs, ci("0".repeat(40)));
  assert.equal(bad.submittable, false, "GITHUB_SHA 跟 HEAD 不一樣就 false");
  assert.equal(finalWith(H(R), rs, ci(undefined)).submittable, false, "沒有 GITHUB_SHA 也是 false");
  /* W221 第二步：事件種類和 ref（PR 上跑的是 PR 自己那份工具，就算其他條件都齊也不能送審） */
  assert.deepEqual([ok.ci.event, ok.ci.ref], ["push", "refs/heads/main"], "收據要寫事件種類和 ref");
  for (const ref of ["refs/tags/web-20261201-2304", "refs/tags/ios-5"]) assert.equal(finalWith(H(R), rs, ci(head, "push", ref)).submittable, true, "push 標籤可以：" + ref);
  for (const [ev, ref] of [["pull_request", "refs/pull/1/merge"], ["pull_request", "refs/heads/main"], ["pull_request_target", "refs/heads/main"], ["workflow_dispatch", "refs/heads/main"], ["push", "refs/heads/w221/x"],
    ["push", "refs/heads/main2"], ["push", "refs/heads/x/refs/heads/main"], ["push", "refs/tags/x"], ["push", "refs/tags/web-20261201-2304-x"], ["push", "refs/tags/ios-5\n"], ["push", null], [null, "refs/heads/main"]])
    assert.equal(finalWith(H(R), rs, ci(head, ev, ref)).submittable, false, "不能送審：" + JSON.stringify([ev, ref]));
});

/* 上一版（1a2b84c1）的 sh、js 換進這份副本，對照組用 */
function asOld(R) {
  for (const f of ["canary-native-inplace.sh", "canary-native-inplace.js"]) {
    fs.writeFileSync(path.join(R, "source", "xiangqi-ios", "scripts", f), oldSrc("1a2b84c1", f));
  }
  console.log("  對照組：這份副本的 sh、js 換成上一版 1a2b84c1");
  return R;
}
const commitAll = (R, m) => { for (const a of [["add", "-A"], ["commit", "-qm", m]]) { const r = cp.spawnSync("git", [...G, ...a], { cwd: R, encoding: "utf8" }); assert.equal(r.status, 0, r.stderr) } };

test("㉕ 檔案連結到 .git/config（ios/App/App/capacitor.config.json）：上一版跑 pkgGc 會把 .git/config 蓋成 JSON；這版判 2、.git/config 不動", () => {
  const mk = (old) => { const R = repoCopy(); if (old) asOld(R); gitRepo(R); const c = path.join(R, "source", "xiangqi-ios", "ios", "App", "App", "capacitor.config.json");
    fs.rmSync(c, { force: true }); fs.symlinkSync("../../../../../.git/config", c);   /* 工作樹裡沒有這支（產生的檔、被 ios 的 .gitignore 忽略）也照樣放連結，強制追蹤 */
    assert.equal(cp.spawnSync("git", ["add", "-f", path.relative(R, c)], { cwd: R }).status, 0); commitAll(R, "link"); console.log("  改壞：ios/App/App/capacitor.config.json 換成連到 ../../../../../.git/config 的連結（已提交）"); return R };
  const O = mk(true), oc = path.join(O, ".git", "config"), before0 = fs.readFileSync(oc, "utf8");
  runSh(O, { XQ_INPLACE_ONLY: "pkgGc" });
  assert.match(fs.readFileSync(oc, "utf8"), /packageClassList/, "對照組：上一版把 .git/config 蓋成 JSON"); assert.notEqual(fs.readFileSync(oc, "utf8"), before0);
  const R = mk(false), gc = path.join(R, ".git", "config"), b = fs.readFileSync(gc), before = treeSig(path.join(R, "source"));
  const r = runSh(R, { XQ_INPLACE_ONLY: "pkgGc" });
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /scan 範圍裡有符號連結.*capacitor\.config\.json/);
  assert.ok(fs.readFileSync(gc).equals(b), ".git/config 不動"); assert.equal(gitClean(R), "", "git 照常可用、工作樹乾淨");
});

test("㉖ 資料夾連結（source/xiangqi-ios/node_modules → ../../.git）：上一版跑 capVDL 會在 .git 裡留下假的 Swift；這版判 2、.git 裡沒多東西", () => {
  const mk = (old) => { const R = repoCopy(); if (old) asOld(R); gitRepo(R); fs.symlinkSync("../../.git", path.join(R, "source", "xiangqi-ios", "node_modules")); commitAll(R, "nm");
    console.log("  改壞：source/xiangqi-ios/node_modules 換成連到 ../../.git 的資料夾連結（已提交）"); return R };
  const O = mk(true); runSh(O, { XQ_INPLACE_ONLY: "capVDL" });
  const leak = path.join(O, ".git", "@capacitor"); assert.ok(fs.existsSync(leak), "對照組：上一版在 .git 裡留下 @capacitor/…");
  const R = mk(false), r = runSh(R, { XQ_INPLACE_ONLY: "capVDL" });
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /node_modules.*是符號連結|scan 範圍裡有符號連結.*node_modules/);
  assert.ok(!fs.existsSync(path.join(R, ".git", "@capacitor")), ".git 裡沒多東西"); assert.equal(gitClean(R), "");
});

test("㉗ 檔案連結到倉庫外的絕對路徑（native/ios/XQLoopbackServer.swift）：上一版跑 port 會改到外面那個檔、restore 不還原；這版判 2、外面的檔不動", () => {
  const mk = (old) => { const R = repoCopy(); if (old) asOld(R); const p = path.join(R, "source", "xiangqi-ios", "native", "ios", "XQLoopbackServer.swift"), TD = fs.mkdtempSync(path.join(os.tmpdir(), "w221abs-")), F = path.join(TD, "srv.swift"); made.push(TD);
    fs.copyFileSync(p, F); fs.rmSync(p); fs.symlinkSync(F, p); console.log("  改壞：native/ios/XQLoopbackServer.swift 換成連到 " + F + " 的連結"); return { R, F } };
  const o = mk(true); runSh(o.R, { XQ_INPLACE_ONLY: "port" });
  assert.match(fs.readFileSync(o.F, "utf8"), /static let port: UInt16 = 47822/, "對照組：上一版改到倉庫外的檔、沒還原");
  const n = mk(false), b = fs.readFileSync(n.F), r = runSh(n.R, { XQ_INPLACE_ONLY: "port" });
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /scan 範圍裡有符號連結.*XQLoopbackServer\.swift/);
  assert.ok(fs.readFileSync(n.F).equals(b), "倉庫外的檔不動");
});

test("㉘ 網頁檔不見了：判 2，不動工作區（docker 的 -v 會在主機上自動建同名資料夾，所以先擋）", () => {
  const R = repoCopy(); fs.rmSync(path.join(R, "source", "xiangqi-db", "m", "01-board.js")); console.log("  改壞：刪掉 source/xiangqi-db/m/01-board.js");
  const before = treeSig(R), r = runSh(R, { XQ_INPLACE_ONLY: "rng" });
  assert.equal(r.status, 2, r.stdout + r.stderr); assert.match(r.stderr, /01-board\.js 不是一般檔/); assert.equal(treeSig(R), before);
  assert.ok(!fs.existsSync(path.join(R, "source", "xiangqi-db", "m", "01-board.js")), "沒有被建出東西");
});
