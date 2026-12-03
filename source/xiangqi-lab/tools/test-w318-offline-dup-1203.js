/* W318（12/03 Windows Claude 1 預演抓到）：離線整包 bundleRelease 失敗「Both modules 'base' and 'xq_art' contain asset entry 'assets/public/data/canying/classic.webp'」。
   原因：make-www.js --home-art 把開發者電腦的首頁素材（data/icons、data/homemap、data/canying，共 1103 個）放進基本模組的 www/，
   這些不在公開倉庫，make-offline-packs.js 只看公開倉庫，就又分進素材包，同一個檔兩邊都有，bundletool 拒絕打包。
   檢查：
   ① 給 www：www/ 已有的檔留在基本模組、不進任何素材包；基本模組與四個素材包沒有任何重複的路徑。
   ② www/ 那份跟 manifest 不同：照樣留基本模組，記進 base.hashMismatch（不默默換掉）。
   ③ 不給 www（舊呼叫）：行為跟原本一樣，首頁素材會進 xq_art——證明①的情境真的會觸發重複。
   ④ build-variant.js 呼叫 makePacks 時有把 www 傳進去（原始碼）；CLI 認得 --www（實跑）。
   用法 node --test xiangqi-lab/tools/test-w318-offline-dup-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto"), cp = require("child_process");
const AND = path.join(__dirname, "..", "..", "xiangqi-android", "scripts");
const { makePacks, PACKS } = require(path.join(AND, "make-offline-packs.js"));
const sha1 = (b) => crypto.createHash("sha1").update(b).digest("hex");
const put = (root, rel, b) => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return b };
const walk = (d, base = d, out = []) => { if (!fs.existsSync(d)) return out; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f, base, out); else out.push(path.relative(base, f).split(path.sep).join("/")) } return out };

/* 一份情境：公開倉庫有 preload.json；www/ 有倉庫的檔＋兩個首頁素材（不在倉庫）；素材資料夾有全部檔＋一般圖 */
function setup() {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "w318dup-")), repo = path.join(T, "repo"), stage = path.join(T, "stage"), android = path.join(T, "android"), www = path.join(T, "www");
  const pre = put(repo, "data/preload.json", Buffer.from('{"items":[]}'));
  put(www, "data/preload.json", pre);
  const icon = Buffer.from("首頁圖示"), canying = Buffer.from("殘影圖"), art = Buffer.from("一般圖");
  put(www, "data/icons/a.webp", icon); put(www, "data/canying/classic.webp", canying);
  put(stage, "data/icons/a.webp", icon); put(stage, "data/canying/classic.webp", canying); put(stage, "data/art/x.webp", art);
  const M = {};
  for (const [k, b] of [["data/preload.json", pre], ["data/icons/a.webp", icon], ["data/canying/classic.webp", canying], ["data/art/x.webp", art]]) M[k] = [b.length, sha1(b).slice(0, 12)];
  put(stage, "cdn-manifest.json", Buffer.from(JSON.stringify({ files: M })));
  const packFiles = () => PACKS.flatMap((p) => walk(path.join(android, p.name, "src", "main", "assets", "public")).filter((f) => f !== "xq-offline.json"));
  return { T, repo, stage, android, www, packFiles, M };
}

test("① 給 www：www/ 已有的首頁素材留在基本模組，基本模組與素材包沒有重複路徑", () => {
  const S = setup();
  try {
    const rep = makePacks({ repo: S.repo, stage: S.stage, android: S.android, www: S.www, log() {} });
    assert.equal(rep.base.files, 3, "preload.json＋兩個首頁素材都算基本模組");
    assert.deepEqual(rep.base.hashMismatch, []);
    assert.deepEqual(S.packFiles(), ["data/art/x.webp"], "素材包只剩不在 www/ 的一般圖");
    const base = new Set(walk(S.www)), dup = S.packFiles().filter((f) => base.has(f));
    assert.deepEqual(dup, [], "基本模組與素材包重複：" + dup.join("、"));
    assert.equal(rep.missing.length, 0);
  } finally { fs.rmSync(S.T, { recursive: true, force: true }) }
});

test("② www/ 那份跟 manifest 不同：照樣留基本模組，記進 base.hashMismatch", () => {
  const S = setup();
  try {
    put(S.www, "data/icons/a.webp", Buffer.from("開發者電腦上比較新的圖示"));
    const rep = makePacks({ repo: S.repo, stage: S.stage, android: S.android, www: S.www, log() {} });
    assert.deepEqual(rep.base.hashMismatch, ["data/icons/a.webp"]);
    assert.ok(!S.packFiles().includes("data/icons/a.webp"), "不會因為內容不同又塞進素材包");
  } finally { fs.rmSync(S.T, { recursive: true, force: true }) }
});

test("③ 不給 www（舊呼叫）：首頁素材進 xq_art，跟 www/ 重複（證明①的情境真的會觸發）", () => {
  const S = setup();
  try {
    const rep = makePacks({ repo: S.repo, stage: S.stage, android: S.android, log() {} });
    assert.equal(rep.base.files, 1);
    const base = new Set(walk(S.www)), dup = S.packFiles().filter((f) => base.has(f)).sort();
    assert.deepEqual(dup, ["data/canying/classic.webp", "data/icons/a.webp"]);
  } finally { fs.rmSync(S.T, { recursive: true, force: true }) }
});

test("④ build-variant.js 把 www 傳給 makePacks；CLI 的 --www 有作用", () => {
  const BV = fs.readFileSync(path.join(AND, "build-variant.js"), "utf8").replace(/\/\*[\s\S]*?\*\//g, "").replace(/\/\/[^\n]*/g, "");
  assert.match(BV, /makePacks\(\{[^}]*\bwww:\s*WWW\b[^}]*\}\)/, "build-variant.js 呼叫 makePacks 要帶 www: WWW");
  assert.match(BV, /\bWWW\s*=\s*path\.join\(AND,\s*"www"\)/, "WWW 是基本模組的 www/");
  const S = setup();
  try {
    const r = cp.spawnSync(process.execPath, [path.join(AND, "make-offline-packs.js"), "--repo", S.repo, "--stage", S.stage, "--android", S.android, "--www", S.www], { encoding: "utf8" });
    assert.equal(r.status, 0, r.stdout + r.stderr);
    assert.deepEqual(S.packFiles(), ["data/art/x.webp"], "CLI 帶 --www：首頁素材不進素材包");
  } finally { fs.rmSync(S.T, { recursive: true, force: true }) }
});
