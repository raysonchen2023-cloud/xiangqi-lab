/* W318（12/04）：離線整包 26120302 驗包時 AAB-DIFF 抓到紅項——data/docs/verification-log.txt 被打進 xq_art 素材包。
   原因：make-www.js 的 EXCLUDE_FILES 只擋基本模組；這個檔在 CDN manifest 裡、不在公開倉庫，make-offline-packs.js 照 /^data\// 分進 xq_art。
   檢查：驗證紀錄、證據頁、AGENTS／CLAUDE 說明、releases/ 都不進任何素材包，記在「留在線上」；一般圖照樣進 xq_art。
   用法 node --test xiangqi-lab/tools/test-w318-offline-never-1204.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const AND = path.join(__dirname, "..", "..", "xiangqi-android", "scripts");
const { makePacks, PACKS } = require(path.join(AND, "make-offline-packs.js"));
const sha1 = (b) => crypto.createHash("sha1").update(b).digest("hex");
const put = (root, rel, b) => { const p = path.join(root, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b); return b };
const walk = (d, base = d, out = []) => { for (const e of (fs.existsSync(d) ? fs.readdirSync(d, { withFileTypes: true }) : [])) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f, base, out); else out.push(path.relative(base, f).split(path.sep).join("/")) } return out };
const NEVER = ["data/docs/verification-log.txt", "data/docs/evidence/shot.png", "data/docs/Evidence.md", "data/x/AGENTS.md", "data/releases/r.json"];

test("驗證紀錄、證據頁、AGENTS 說明、releases/ 不進任何素材包，記在留在線上；一般圖照樣進 xq_art", () => {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "w318never-")), repo = path.join(T, "repo"), stage = path.join(T, "stage"), android = path.join(T, "android");
  try {
    fs.mkdirSync(repo, { recursive: true });
    const M = {};
    for (const rel of [...NEVER, "data/art/x.webp"]) { const b = put(stage, rel, Buffer.from("內容 " + rel)); M[rel] = [b.length, sha1(b).slice(0, 12)] }
    put(stage, "cdn-manifest.json", Buffer.from(JSON.stringify({ files: M })));
    const rep = makePacks({ repo, stage, android, log() {} });
    const packed = PACKS.flatMap((p) => walk(path.join(android, p.name, "src", "main", "assets", "public")));
    for (const f of NEVER) {
      assert.ok(!packed.includes(f), f + " 不能進素材包");
      assert.ok(rep.online.list.includes(f), f + " 要記在留在線上");
    }
    assert.ok(packed.includes("data/art/x.webp"), "一般圖照樣進素材包");
    assert.equal(rep.packs.xq_art.files, 1);
    assert.deepEqual(rep.missing, []);
  } finally { fs.rmSync(T, { recursive: true, force: true }) }
});
