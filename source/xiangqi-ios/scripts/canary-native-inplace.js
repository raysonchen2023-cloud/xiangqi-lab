#!/usr/bin/env node
/* W221（#262 第五輪審查問題 6，開發者 11/28 選「另開工單」）：原地金絲雀——check-native 認不出自己在被測試
   問題：canary-native.js 一律在 $TMPDIR 底下 xq-canary-native- 開頭的副本上跑，改過的 check-native.js 可以看路徑（或環境）分辨
     「現在是金絲雀」和「現在是正式檢查」，金絲雀時照常抓、正式時放行，金絲雀永遠綠。
   做法：在真正的工作區（CI 就是 checkout 那一份）原地做壞樣本，跟乾淨檢查在「同一個 shell 迴圈、同一行指令、同一組環境」裡跑：
     - plan：記下乾淨狀態（壞樣本會碰到的檔：內容、權限、修改時間），用 shell 產生的亂數金鑰（XQ_INPLACE_KEY，只傳給這支、
       不傳給 check-native）加密後存到工作區外的 state 資料夾；印出這一輪的順序：
       433 種壞樣本＋3 次 @clean（乾淨檢查），用密碼學亂數洗牌；順序只印到 stdout 給 shell 放在變數裡，不寫成檔。
     - apply <kind>：在工作區原地套用 canary-native.js 的 KINDS[kind].break（@clean 什麼都不做），
       然後把範圍內每一個檔照亂數順序重寫一次（內容不變），所以每一次（乾淨的、壞的）所有檔的修改時間、ctime 都是剛剛，
       看時間認不出哪個檔被改過。
     - judge <kind> <結束代碼>：check-native 的輸出從 stdin 讀；@clean 要結束代碼 0，壞樣本要 1 而且 ✘ 那一行有 expect 的字。印一行 JSON。
     - restore：把工作區逐位元還原成乾淨狀態（改過的寫回、多出來的檔和資料夾刪掉、權限和修改時間改回原本），再核對一次，對不上就結束代碼 2。
     - final：從 stdin 讀所有 judge 的 JSON，對照 plan 的順序算結果、寫收據。
   沙箱（#314 審查 B、複審 1～3、第三輪）：每一次 check-native 都在沙箱裡跑（macOS sandbox-exec；Linux docker），細節見 .sh 檔頭：
     不能寫任何檔、不能連網、不能開子程序或執行別的程式、看不到別的行程；讀檔只開 scan 範圍（和 node 本身、系統函式庫），範圍外的使用者資料、
     暫存區、任何路徑裡的 .git、state 資料夾都讀不到——所以看不到 git 狀態（含 worktree 真正的 gitdir）、旁邊另一份 clone、乾淨狀態。
     .git 不會被移動。
     被 SIGKILL 時 trap 不會跑，工作區會留著壞樣本：請在乾淨的 checkout 上跑。
   **正式結果就是迴圈裡那 3 次 @clean**：@clean 的輸出照原樣印出，任何一次沒過＝結束代碼 1，跟正式檢查失敗一樣。
     所以 check-native 認得出「現在在原地金絲雀裡」（例如看父行程的指令、在不在沙箱裡）這件事本身用不上：
     乾淨的和壞的都在同一個迴圈裡，它要放行真的壞內容，就得在 @clean 放行，而壞樣本跟 @clean 之間剩下的差別只有檔案內容本身。
     **金絲雀擋不了的（#314 第四輪 A，照實寫）**：check-native 可以寫死「某一份特定的壞內容」（例如整棵樹的雜湊）遇到就放行——
     那份內容出現在 @clean，壞樣本都不是它，金絲雀照樣全綠。這跟寫死雜湊白名單同一類，靠 toolPins（check-native 要是 main 版）和計分規則審查擋。
     CI 第 3 步要用這支取代單獨跑的 node check-native.js，不然單獨那一步仍然可以被「不在迴圈裡就放行」騙過。
   還認得出來的訊號（寫明限制）：同一輪裡 3 次 @clean 的內容完全一樣，壞樣本各不相同——要用這個分辨，得跨次記住內容。
     我們擋掉了知道的記法（寫檔、子程序常駐、網路、cfprefsd、POSIX 和 System V 共享記憶體、號誌、別的行程的 nice、
     node:ffi 呼叫 setpriority 寫 PRIO_DARWIN_ROLE——node 一律開權限模式），已知還擋不了的：讀檔會更新 atime（掛載沒設 noatime 時，
     讀不讀某個檔可以留下痕跡，但讀出 atime 要能讀那個檔的 metadata，工作區內的檔每輪都被 apply 重寫過）；而且 macOS 的沙箱設定檔除了讀檔是白名單，其他是
     「預設允許、列出禁止」，沒列到的跨行程管道（例如其他 mach 服務）還可能拿來記狀態，所以不說「沒有地方記」。
     Linux 的容器沒有共用的地方可寫、用完即丟，送審證據以 CI（docker）那次為準。
   **定位（#314 第六輪跟審查者講定）**：macOS（sandbox-exec）只當本機參考，列出已知限制，不當送審證據；送審閘門是 CI 的 docker 這一次，
     加上收據防偽——judge 每一行用這一輪的金鑰簽（含第幾次），final 逐行核對；dirty 用暫存 index＋write-tree 跟 HEAD^{tree} 比
     （update-ref、skip-worktree、assume-unchanged 都騙不過）；submittable 要 docker、要在 GitHub Actions 上、要 main 版工具、要乾淨。
     在本機本來就能用自己的金鑰做出整份假收據，所以送審只認 CI job 自己產生、自己核對的那一份。
     第八輪：用收據的那一方要自己核對事件種類（push 到 main／tag，不是 pull_request——PR 上跑的是 PR 自己那份工具）、ref、ci.sha 跟 repo.head 一樣，
     不能只看 submittable；收據裡的 dirty 是在 node 裡自己比 blob sha1（不經過 git 的 filter、replace、設定），git 子程序一律清掉 GIT_ 環境變數。
     第七輪：CI 要在「還沒跑過倉庫裡任何程式」的新 job 裡跑這支（checkout 要 fetch-depth: 0，toolsAreMain 才比得到 origin/main）——
     同一個 job 先跑過 check-native（沙箱外）的話，它可以在被 git 忽略的檔裡留下狀態；所以讀取範圍內被忽略的檔一律算 dirty，www/ 整個不給讀。
   canary-native.js 不動（它有整支雜湊鎖，KINDS 照原樣借用）。
   用法：在乾淨的 checkout 的倉庫根目錄跑 bash source/xiangqi-ios/scripts/canary-native-inplace.sh [--out 收據.json]（迴圈寫在那支）。
   結束代碼（final）：0 三次乾淨的都過、每個壞樣本都被抓到；1 乾淨的沒過（工作區本身沒過 check-native，跟正式檢查失敗一樣）；
     4 有壞樣本沒被抓到（check-native 失靈）；2 測試不成立（做壞樣本失敗、還原對不上、參數錯、順序對不上、金鑰不對） */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const { KINDS, toolSha } = require("./canary-native.js");
const IOS = path.join(__dirname, ".."), REPO = path.join(IOS, "..", "..");
const WEBFILES = ["source/xiangqi-db/m/07gc-native.js", "source/xiangqi-db/m/01-board.js"];
const CLEAN = "@clean", N_CLEAN = 3, BASE = "b";
const TOOLS = ["check-native.js", "canary-native.js", "canary-native-kinds.json", "canary-native-inplace.js", "canary-native-inplace.sh"];

/* 壞樣本會碰到的範圍：source/xiangqi-ios（跳過 Pods、DerivedData、build、ios/App/App/public；node_modules 只看 capFake 寫的 Capacitor 那一層）＋兩支網頁檔。
   回 { files: {相對倉庫根目錄的路徑: Buffer}, dirs: Set, meta: {路徑: [權限, 修改時間 ms]}, links: Set(符號連結) } */
const SKIP = /^(Pods|DerivedData|build)$/;
const CAPDIR = "node_modules/@capacitor/ios/Capacitor/Capacitor";
function scan() {
  const files = {}, dirs = new Set(), meta = {}, links = new Set(), dmeta = {};
  const rel = (p) => path.relative(REPO, p).split(path.sep).join("/");
  const add = (k, p) => { const s = fs.statSync(p); files[k] = fs.readFileSync(p); meta[k] = [s.mode & 0o7777, s.mtimeMs, s.atimeMs] };
  const dt = (k, p) => { const s = fs.statSync(p); dmeta[k] = [s.atimeMs, s.mtimeMs] };   /* 第六輪：資料夾的 atime 也要改回原本（讀資料夾會更新 atime，可以拿來跨次記狀態） */
  dt(rel(IOS), IOS);
  (function walk(abs, sub) {
    for (const e of fs.readdirSync(abs, { withFileTypes: true })) {
      const s = sub ? sub + "/" + e.name : e.name, p = path.join(abs, e.name);
      /* 第九輪（擋合併）：範圍裡只要有符號連結就判 2——壞樣本的 break 在主機上會跟著連結寫到 .git 或倉庫外，連結本身沒變所以 dirty 0、restore 也不還原。
         以前記成 @link: 再重建的做法拿掉；不掃的資料夾（node_modules、Pods 等）入口本身是連結也算（這行在略過資料夾之前） */
      if (e.isSymbolicLink()) die("scan 範圍裡有符號連結：" + rel(p));
      if (e.isDirectory()) {
        if (SKIP.test(e.name) || s === "ios/App/App/public" || s === "www") continue;   /* 第七輪：www/ 被 git 忽略、check-native 用不到，沙箱也不給讀 */
        if (s === "node_modules" || s.startsWith("node_modules/")) { if (!(CAPDIR + "/").startsWith(s + "/") && s !== CAPDIR) continue }
        dirs.add(rel(p)); dt(rel(p), p); walk(p, s);
      } else if (e.isFile()) add(rel(p), p);
    }
  })(IOS, "");
  /* 第八輪 A：網頁檔用 lstat 看——是符號連結的話，touchAll 會透過連結寫到範圍外（例如 .git/index），docker 的 -v 也會跟著主機上的連結走 */
  for (const f of WEBFILES) { const p = path.join(REPO, ...f.split("/")); let st = null; try { st = fs.lstatSync(p) } catch (e) {} if (!st) continue; if (st.isSymbolicLink()) die("網頁檔 " + f + " 是符號連結"); if (st.isFile()) add(f, p) }
  return { files, dirs, meta, links, dmeta };
}

function stateDir(argv) {
  const i = argv.indexOf("--state"), d = i >= 0 ? argv[i + 1] : null;
  if (!d) die("要給 --state <工作區外的資料夾>");
  /* 符號連結要解開再比（macOS 的 /var 是 /private/var 的連結）：找最近一層存在的上層 realpath，再接回還不存在的部分 */
  const real = (p) => { let a = path.resolve(p), tail = []; while (!fs.existsSync(a)) { tail.unshift(path.basename(a)); a = path.dirname(a) } return path.join(fs.realpathSync(a), ...tail) };
  const abs = real(d), r = path.relative(fs.realpathSync(REPO), abs);
  if (!r.startsWith("..") && !path.isAbsolute(r)) die("--state 不能放在倉庫裡（check-native 會看到）");
  return abs;
}
function die(why) { console.error("✘ 測試不成立：" + why); process.exit(2) }
/* #314 審查問題 B 第二個管道：乾淨狀態加密存放（AES-256-GCM），check-native 找得到檔也讀不出內容、拿不來跟工作樹比 */
function key() { const k = process.env.XQ_INPLACE_KEY || ""; if (!/^[0-9a-f]{64}$/.test(k)) die("要給 XQ_INPLACE_KEY（shell 產生的 32 位元組亂數，十六進位）"); return Buffer.from(k, "hex") }
function seal(obj) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv("aes-256-gcm", key(), iv), e = Buffer.concat([c.update(JSON.stringify(obj), "utf8"), c.final()]); return Buffer.concat([iv, c.getAuthTag(), e]) }
function unseal(b) { try { const d = crypto.createDecipheriv("aes-256-gcm", key(), b.subarray(0, 12)); d.setAuthTag(b.subarray(12, 28)); return JSON.parse(Buffer.concat([d.update(b.subarray(28)), d.final()]).toString("utf8")) } catch (e) { die("乾淨狀態解不開（金鑰不對或檔案被改過）") } }
function saveBase(st, s) { fs.writeFileSync(path.join(st, BASE), seal({ files: Object.fromEntries(Object.entries(s.files).map(([k, v]) => [k, v.toString("base64")])), dirs: [...s.dirs], meta: s.meta, links: [...s.links], dmeta: s.dmeta })) }
function loadBase(st) {
  const j = unseal(fs.readFileSync(path.join(st, BASE)));
  return { files: Object.fromEntries(Object.entries(j.files).map(([k, v]) => [k, Buffer.from(v, "base64")])), dirs: new Set(j.dirs), meta: j.meta, links: new Set(j.links), dmeta: j.dmeta || {} };
}
/* 跟乾淨狀態比：回 { changed, added, gone, addedDirs, mode }（mode：權限不一樣的） */
function diff(base, now) {
  const changed = [], added = [], gone = [], mode = [];
  for (const [k, b] of Object.entries(base.files)) { if (!(k in now.files)) gone.push(k); else if (!b.equals(now.files[k])) changed.push(k); else if (base.meta && now.meta && base.meta[k] && now.meta[k] && base.meta[k][0] !== now.meta[k][0]) mode.push(k) }
  for (const k of Object.keys(now.files)) if (!(k in base.files)) added.push(k);
  const addedDirs = [...now.dirs].filter((d) => !base.dirs.has(d)).sort((a, b) => b.length - a.length);
  return { changed, added, gone, addedDirs, mode };
}
const abs = (k) => path.join(REPO, ...k.split("/"));
const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = crypto.randomInt(i + 1); [a[i], a[j]] = [a[j], a[i]] } return a };
/* 範圍內每個一般檔照亂數順序重寫一次（內容、權限不變），修改時間和 ctime 全部變成剛剛 */
function touchAll() { const s = scan(); for (const k of shuffle(Object.keys(s.files).filter((k) => !s.links.has(k)))) fs.writeFileSync(abs(k), s.files[k]) }

function cmdPlan(argv, st) {
  const only = process.env.XQ_INPLACE_ONLY;
  if (only && process.env.GITHUB_ACTIONS === "true") die("CI 上不准用 XQ_INPLACE_ONLY（只給自我測試縮小範圍用）");
  const kinds = only ? only.split(",").map((s) => s.trim()).filter(Boolean) : Object.keys(KINDS);
  if (!kinds.length) die("XQ_INPLACE_ONLY 沒有列任何壞樣本");
  for (const k of kinds) if (!KINDS[k]) die("不認得的壞樣本：" + k);
  key();
  fs.mkdirSync(st, { recursive: true });
  saveBase(st, scan());
  const order = shuffle([...kinds, ...Array(N_CLEAN).fill(CLEAN)]);
  process.stdout.write(order.join("\n") + "\n");
}
function cmdApply(argv, st) {
  const k = argv[1];
  if (k !== CLEAN && !KINDS[k]) die("不認得的壞樣本：" + k);
  if (!fs.existsSync(path.join(st, BASE))) die("先跑 plan");
  key();
  if (k !== CLEAN) try { KINDS[k].break(REPO) } catch (e) { console.error("✘ " + k + "：做壞樣本失敗（" + e.message + "）"); process.exit(3) }
  touchAll();
}
function cmdRestore(argv, st) {
  if (!fs.existsSync(path.join(st, BASE))) return;   /* plan 還沒記下乾淨狀態就失敗：工作區還沒動過，沒有要還原的 */
  const base = loadBase(st), d = diff(base, scan());
  for (const k of [...d.changed, ...d.gone]) {
    if (base.links.has(k)) { fs.rmSync(abs(k), { force: true }); fs.mkdirSync(path.dirname(abs(k)), { recursive: true }); fs.symlinkSync(base.files[k].toString().slice(6), abs(k)); continue }
    fs.mkdirSync(path.dirname(abs(k)), { recursive: true }); fs.writeFileSync(abs(k), base.files[k]);
  }
  for (const k of d.added) fs.rmSync(abs(k), { force: true });
  for (const k of d.addedDirs) fs.rmSync(abs(k), { recursive: true, force: true });
  /* #314 審查問題 C：權限（執行權限）和修改時間都改回原本 */
  for (const [k, m] of Object.entries(base.meta)) { if (base.links.has(k) || !fs.existsSync(abs(k))) continue; fs.chmodSync(abs(k), m[0]); fs.utimesSync(abs(k), (m[2] != null ? m[2] : m[1]) / 1000, m[1] / 1000) }
  /* 第六輪：資料夾的 atime、mtime 也改回原本（深的先做，免得改子資料夾時又動到上層） */
  for (const [k, m] of Object.entries(base.dmeta).sort((a, b) => b[0].length - a[0].length)) { if (fs.existsSync(abs(k))) fs.utimesSync(abs(k), m[0] / 1000, m[1] / 1000) }
  const left = diff(base, scan());
  const bad = [...left.changed, ...left.added, ...left.gone, ...left.addedDirs, ...left.mode];
  if (bad.length) die("還原後還對不上：" + bad.slice(0, 5).join("、"));
}
function cmdJudge(argv) {
  const k = argv[1], code = Number(argv[2]), idx = Number(argv[3]);
  if (k !== CLEAN && !KINDS[k]) die("不認得的壞樣本：" + k);
  if (!Number.isInteger(idx) || idx < 0) die("judge 要給第幾次（從 0 起算）");
  if (!Number.isInteger(code)) die("judge 要給結束代碼");
  const out = fs.readFileSync(0, "utf8"), hung = code === 142 || code === 137 || code === 124;   /* 逾時：perl alarm 是 SIGALRM（142）；docker 裡 timeout -s KILL 是 137 */
  let r;
  if (k === CLEAN) r = { kind: k, exit: code, ok: code === 0 };
  else { const line = out.split("\n").find((l) => l.startsWith("✘ ") && l.includes(KINDS[k].expect)); r = { kind: k, expect: KINDS[k].expect, exit: code, ok: code === 1 && !!line } }
  if (hung) r.why = "check-native 逾時";
  r.mac = macOf(idx, r);   /* 第六輪：收據防偽——每一行用這一輪的金鑰簽（含第幾次），final 逐行核對；沒有金鑰做不出對得上的行 */
  process.stdout.write(JSON.stringify(r) + "\n");
}
const REF_OK = /^refs\/(?:heads\/main|tags\/web-\d{8}-\d{4}|tags\/ios-[1-9]\d{0,9})$/;
const macOf = (i, r) => crypto.createHmac("sha256", key()).update([i, r.kind, r.exit, r.ok, r.why || ""].join("|")).digest("hex");
/* origin/main 上的檔雜湊（CRLF 換 LF）；拿不到回 null */
function fromMain(rel) {
  const r = cp.spawnSync("git", ["-C", REPO, "show", "origin/main:" + rel], { encoding: "utf8", maxBuffer: 64e6, timeout: 20000, env: gitEnv() });
  return r.status === 0 ? crypto.createHash("sha256").update(Buffer.from(r.stdout.replace(/\r\n/g, "\n"), "utf8")).digest("hex") : null;
}
/* 第八輪（接 CI 前要做）：git 子程序的環境一律清乾淨——前面的步驟可以寫 $GITHUB_ENV 設 GIT_CONFIG_COUNT／KEY／VALUE、GIT_REPLACE_REF_BASE 等，
   讓 git 換掉物件或套 filter；清掉所有 GIT_ 開頭的變數（自己要用的另外加），關掉 replace，不讀系統和使用者的設定 */
function gitEnv(extra) {
  const e = {}; for (const [k, v] of Object.entries(process.env)) if (!/^GIT_/.test(k)) e[k] = v;
  return Object.assign(e, { GIT_NO_REPLACE_OBJECTS: "1", GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null" }, extra || {});
}
const blobSha = (buf) => crypto.createHash("sha1").update("blob " + buf.length + "\0").update(buf).digest("hex");
function gitInfo() {
  /* 第七輪：stat 快取可以被設定騙，一律強制嚴格比對（只影響下面給人看的 work 欄位） */
  const GC = ["-c", "core.checkStat=default", "-c", "core.trustctime=true", "-c", "core.fsmonitor=false", "-c", "core.untrackedCache=false", "-c", "core.ignoreStat=false", "-c", "core.excludesFile=/dev/null"];
  const g = (a, extra) => { const r = cp.spawnSync("git", ["-C", REPO, ...GC, ...a], { encoding: "utf8", timeout: 120000, maxBuffer: 256e6, env: gitEnv(extra) }); return r.status === 0 ? r.stdout : null };
  const t = (x) => (x == null ? null : x.trim() || null);
  const head = t(g(["rev-parse", "HEAD"])), tree = t(g(["rev-parse", "HEAD^{tree}"]));
  /* 給人看的：read-tree HEAD 建的暫存 index git add -A 之後 write-tree（第七輪的做法；會受 .gitattributes 的 filter／ident 影響，所以不拿來判 dirty） */
  let work = null;
  try {
    const tmp = path.join(require("os").tmpdir(), "xqidx-" + crypto.randomBytes(6).toString("hex"));
    if (g(["read-tree", "HEAD"], { GIT_INDEX_FILE: tmp }) != null && g(["add", "-A", "--", "."], { GIT_INDEX_FILE: tmp }) != null) work = t(g(["write-tree"], { GIT_INDEX_FILE: tmp }));
    fs.rmSync(tmp, { force: true });
  } catch (e) {}
  /* 第八輪：dirty 在 node 裡自己算——ls-tree -r HEAD 拿每個追蹤檔的 mode 和 blob sha1，工作樹的檔直接讀出來算 sha1("blob 長度\0內容")，
     不經過 git 的 filter、ident、eol 轉換；符號連結比 readlink 的內容（mode 120000），一般檔比可執行位（100755／100644），不見了也算 */
  const changed = [];
  const lt = g(["ls-tree", "-r", "-z", "--full-tree", "HEAD"]);
  if (lt == null) changed.push("（讀不到 HEAD 的檔案清單）");
  else for (const ent of lt.split("\0").filter(Boolean)) {
    const tab = ent.indexOf("\t"), [mode, type, sha] = ent.slice(0, tab).split(" "), rel = ent.slice(tab + 1), p = path.join(REPO, ...rel.split("/"));
    if (type !== "blob") { changed.push(rel + "（" + type + "）"); continue }
    let st; try { st = fs.lstatSync(p) } catch (e) { changed.push(rel + "（不見了）"); continue }
    let buf;
    if (mode === "120000") { if (!st.isSymbolicLink()) { changed.push(rel + "（應該是連結）"); continue } buf = Buffer.from(fs.readlinkSync(p)) }
    else { if (!st.isFile()) { changed.push(rel + "（應該是一般檔）"); continue } if ((mode === "100755") !== ((st.mode & 0o111) !== 0)) { changed.push(rel + "（可執行位）"); continue } buf = fs.readFileSync(p) }
    if (blobSha(buf) !== sha) changed.push(rel);
  }
  /* 未追蹤又沒被 .gitignore 忽略的檔也算；只看倉庫裡的 .gitignore（--exclude-per-directory），不看 .git/info/exclude 和 core.excludesFile——前面的步驟可以改那兩個把新檔藏起來 */
  const untracked = (g(["ls-files", "-o", "-z", "--exclude-per-directory=.gitignore"]) || "").split("\0").filter(Boolean);
  /* 第七輪：讀取範圍內被 git 忽略的檔也算 dirty（Capacitor 那層、沙箱不給讀的資料夾除外）——先在沙箱外跑過的程式可以在這種檔裡留下狀態，git status 看不到 */
  const ign = (g(["ls-files", "-o", "-i", "-z", "--exclude-per-directory=.gitignore", "--", "source/xiangqi-ios", ...WEBFILES]) || "").split("\0").filter(Boolean)
    .filter((p) => { const r = p.replace(/^source\/xiangqi-ios\//, ""); return p.startsWith("source/xiangqi-ios/") ? !(r.startsWith("node_modules/") || r.startsWith("www/") || r.startsWith("ios/App/App/public/") || /(^|\/)(Pods|DerivedData|build)\//.test(r)) : true });
  const dirty = head == null || lt == null ? null : changed.length || untracked.length || ign.length ? 1 : 0;
  return { head, tree, work, changed: changed.slice(0, 20), untracked: untracked.slice(0, 20), ignoredInScope: ign.slice(0, 20), dirty };
}
function cmdFinal(argv) {
  const lines = fs.readFileSync(0, "utf8").split("\n").filter(Boolean), oi = argv.indexOf("--order"), oo = argv.indexOf("--out");
  if (oi < 0) die("final 要給 --order <plan 印出的順序，逗號分隔>");
  const order = String(argv[oi + 1] || "").split(",").filter(Boolean);
  let rs; try { rs = lines.map((l) => JSON.parse(l)) } catch (e) { die("judge 的結果讀不懂") }
  if (rs.length !== order.length || rs.some((r, i) => r.kind !== order[i])) die("judge 的結果跟 plan 的順序對不上（" + rs.length + "／" + order.length + "）");
  key(); const badMac = rs.findIndex((r, i) => typeof r.mac !== "string" || r.mac !== macOf(i, r));
  if (badMac >= 0) die("judge 第 " + (badMac + 1) + " 行的簽章對不上（不是這一輪 judge 產生的）");
  const cleans = rs.filter((r) => r.kind === CLEAN), kinds = rs.filter((r) => r.kind !== CLEAN);
  if (cleans.length !== N_CLEAN) die("乾淨檢查要剛好 " + N_CLEAN + " 次");
  const cleanOk = cleans.every((r) => r.ok), kindsOk = kinds.every((r) => r.ok);
  const code = !cleanOk ? 1 : !kindsOk ? 4 : 0;
  /* #314 審查問題 C：toolPins 要有地方核對——跟 origin/main 比，toolsAreMain 才是「用 main 版工具跑的」；送審用要 full 而且 toolsAreMain */
  const rel = (f) => "source/xiangqi-ios/scripts/" + f;
  const toolPins = Object.fromEntries(TOOLS.map((f) => [f, fs.existsSync(path.join(__dirname, f)) ? toolSha(path.join(__dirname, f)) : null]));
  const mainToolPins = Object.fromEntries(TOOLS.map((f) => [f, fromMain(rel(f))]));
  const toolsAreMain = TOOLS.every((f) => toolPins[f] != null && toolPins[f] === mainToolPins[f]);
  const full = code === 0 && !process.env.XQ_INPLACE_ONLY && kinds.length === Object.keys(KINDS).length;
  const GI = gitInfo();
  const receipt = {
    tool: "P0-native-canary-inplace", platform: "ios", at: new Date().toISOString(), order, results: rs, pass: code === 0, code,
    caught: kinds.filter((r) => r.ok).length, total: kinds.length, full, toolPins, mainToolPins, toolsAreMain, sandbox: process.env.XQ_INPLACE_SANDBOX || null,
    /* 第五輪（不擋）：收據綁住跑的是哪一版——HEAD、HEAD 的 tree、有沒有未提交的改動（拿不到就是 null） */
    repo: GI,
    /* 第七輪（不擋）：CI 跑的話記下是哪一次 run、哪個提交 */
    ci: process.env.GITHUB_ACTIONS === "true" ? { runId: process.env.GITHUB_RUN_ID || null, runAttempt: process.env.GITHUB_RUN_ATTEMPT || null, sha: process.env.GITHUB_SHA || null, workflow: process.env.GITHUB_WORKFLOW || null,
      event: process.env.GITHUB_EVENT_NAME || null, ref: process.env.GITHUB_REF || null, workflowRef: process.env.GITHUB_WORKFLOW_REF || null } : null,   /* W221 第二步：事件種類、ref、是哪一份 workflow */
    /* 第四輪：送審用要 docker（Linux 容器沒有共用的地方可寫、用完即丟）；macOS 的 sandbox-exec 是「預設允許、列出禁止」，只當本機參考 */
    /* 第六輪：在本機本來就能自己做出假收據（自己的金鑰、自己的環境變數），所以送審只認 CI job 自己跑出來的這一份 */
    /* 第八輪：HEAD 要等於這次 run 的 GITHUB_SHA（直接把壞內容提交成新的 HEAD、或 replace 換掉 HEAD，都對不上） */
    submittable: full && toolsAreMain && process.env.XQ_INPLACE_SANDBOX === "docker" && process.env.GITHUB_ACTIONS === "true" && GI.dirty === 0 && !!GI.head && GI.head === process.env.GITHUB_SHA
      /* W221 第二步：只認 push 到 main 或 web-／ios- 標籤（PR 上跑的是 PR 自己那份工具）。這些欄位是 job 自己寫的，收據方照樣要拿 GitHub API 的 run 資料核對一次 */
      && process.env.GITHUB_EVENT_NAME === "push" && REF_OK.test(process.env.GITHUB_REF || ""),
  };
  if (oo >= 0) { const o = argv[oo + 1]; if (!o) die("--out 後面要接檔名"); fs.writeFileSync(o, JSON.stringify(receipt, null, 1) + "\n") }
  if (!cleanOk) console.error("✘ 工作區本身沒過 check-native（乾淨檢查 " + cleans.filter((r) => !r.ok).length + "／" + N_CLEAN + " 次失敗" + (cleans.some((r) => r.why) ? "，有逾時" : "") + "）");
  if (cleanOk && !kindsOk) console.error("✘ 原地金絲雀沒過：" + kinds.filter((r) => !r.ok).map((r) => r.kind).join("、") + "——check-native 在真正的工作區沒抓到，結果不可信");
  if (code === 0) console.log("✔ 原地金絲雀：乾淨檢查 " + N_CLEAN + " 次都過，" + kinds.length + " 個壞樣本在真正的工作區都被抓到" + (full ? "" : "（只跑部分）"));
  if (code === 0 && !toolsAreMain) console.log("ⓘ 工具跟 origin/main 不一樣（或讀不到 main），收據 submittable=false，不能當送審證據");
  if (code === 0 && receipt.sandbox !== "docker") console.log("ⓘ 沙箱是 " + receipt.sandbox + "，不是 docker：收據 submittable=false，只當本機參考");
  process.exit(code);
}

module.exports = { scan, diff, CLEAN, N_CLEAN };
if (require.main === module) {
  const argv = process.argv.slice(2), cmd = argv[0];
  if (cmd === "plan") cmdPlan(argv, stateDir(argv));
  else if (cmd === "apply") cmdApply(argv, stateDir(argv));
  else if (cmd === "restore") cmdRestore(argv, stateDir(argv));
  else if (cmd === "judge") cmdJudge(argv);
  else if (cmd === "final") cmdFinal(argv);
  else die("要給 plan／apply／restore／judge／final");
}
