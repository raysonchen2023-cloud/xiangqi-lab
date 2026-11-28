// W221 原地金絲雀（canary-native-inplace.sh／.js）的自我測試。用法：node --test source/xiangqi-ios/scripts/test-canary-native-inplace.cjs
// 每項都在暫存資料夾複製一份最小的倉庫（source/xiangqi-ios，不含 node_modules、build、public；加上 check-native 讀的兩支網頁檔），在副本上跑，不碰這份工作區。
// 鎖住：
//   ① 乾淨的副本：3 次乾淨檢查都過、壞樣本都抓到，跑完副本逐位元還原（含壞樣本新增的檔和資料夾）；
//   ② W221 本身：check-native 改成「路徑有 xq-canary-native- 才照常判斷埠號、不然放行」——舊的 canary-native 被騙過（判抓到），原地金絲雀要回 4；
//   ③ 工作區本身沒過 check-native＝結束代碼 1（跟正式檢查失敗一樣），而且還原成原本（壞的）樣子；
//   ④ CI 上不准用 XQ_INPLACE_ONLY；⑤ state 資料夾不准放在倉庫裡；⑥ 順序裡剛好 3 次乾淨檢查、每次洗牌；⑦ judge 的結果跟順序對不上＝2。
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process"), crypto = require("crypto");
const IOS = path.join(__dirname, ".."), REPO = path.join(IOS, "..", "..");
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
  (function walk(d, s) { for (const e of fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => (a.name < b.name ? -1 : 1))) { const p = path.join(d, e.name), k = s + "/" + e.name; if (e.isDirectory()) { out.push("D " + k); walk(p, k) } else out.push("F " + k + " " + crypto.createHash("sha256").update(fs.readFileSync(p)).digest("hex")) } })(R, "");
  return out.join("\n");
}
const env = (extra) => { const e = { ...process.env, ...extra }; delete e.GITHUB_ACTIONS; for (const [k, v] of Object.entries(extra)) if (v == null) delete e[k]; else e[k] = v; return e };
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
  const r = runSh(R, { XQ_INPLACE_ONLY: KINDS4 }, ["--out", out]);
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const j = JSON.parse(fs.readFileSync(out, "utf8"));
  assert.equal(j.caught, 4); assert.equal(j.total, 4); assert.equal(j.order.filter((k) => k === "@clean").length, 3);
  assert.equal(j.full, false, "只跑部分不能算 full");
  assert.deepEqual(j.results.map((x) => x.kind), j.order, "結果照順序");
  assert.equal(treeSig(R), before, "副本要逐位元還原");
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
    const r = cp.spawnSync(process.execPath, [H(R), "plan", "--state", st], { encoding: "utf8", env: env({ XQ_INPLACE_ONLY: kinds }) });
    assert.equal(r.status, 0, r.stderr);
    const o = r.stdout.trim().split("\n");
    assert.equal(o.filter((k) => k === "@clean").length, 3); assert.deepEqual(o.filter((k) => k !== "@clean").sort(), kinds.split(",").sort());
    seen.add(o.join(","));
  }
  assert.ok(seen.size >= 2, "順序沒有洗牌");
});

test("⑦ final：judge 的結果跟順序對不上（少一筆、換順序）＝2；對得上才算", () => {
  const R = repoCopy(), ok = '{"kind":"@clean","exit":0,"ok":true}\n{"kind":"port","exit":1,"ok":true}\n{"kind":"@clean","exit":0,"ok":true}\n{"kind":"@clean","exit":0,"ok":true}\n';
  const fin = (order, input) => cp.spawnSync(process.execPath, [H(R), "final", "--order", order], { encoding: "utf8", input, env: env({ XQ_INPLACE_ONLY: "port" }) });
  assert.equal(fin("@clean,port,@clean,@clean", ok).status, 0);
  assert.equal(fin("@clean,port,@clean", ok).status, 2, "少一筆");
  assert.equal(fin("port,@clean,@clean,@clean", ok).status, 2, "換順序");
  assert.equal(fin("@clean,port,@clean,@clean", ok.replace('"port","exit":1,"ok":true', '"port","exit":0,"ok":false')).status, 4, "壞樣本沒抓到＝4");
  assert.equal(fin("@clean,port,@clean,@clean", ok.replace('"@clean","exit":0,"ok":true', '"@clean","exit":1,"ok":false')).status, 1, "乾淨的沒過＝1");
});
