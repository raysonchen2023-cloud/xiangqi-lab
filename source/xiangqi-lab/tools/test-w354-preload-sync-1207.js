// W354（12/07）：data/preload.json 跟素材對齊的工具 preload-sync.js。
// 起因：W299 #497、W351 #499 換了 CDN 上的插圖、#468 改了倉庫的 canju-set.json，preload 都沒跟著改，#587 發布第一輪才一次抓到 16 筆。
// 這支在暫存資料夾做假倉庫與假 CDN 清單（不連網、不動真的 data/），驗：
//   ① 對不上的照「倉庫的檔優先、其次 CDN 清單」補正大小與指紋，第四格（層級）不動，原本沒有指紋的不補指紋
//   ② 補正後重算 v（手機靠它知道清單換了）、bytes、first0，算法跟 preload-list.js 一樣
//   ③ --check 只檢查不寫；兩邊都找不到的不刪不猜、結束代碼 1；都對得上回 0 而且不改檔
//   ④ 補正後用同一套規則（倉庫的檔優先、其次 CDN 清單）逐筆再查，要全部對得上；跟發布守門 preloadMismatch 的交叉比對在 .github/scripts/test-release-guard.cjs
//      （這支會被 run-tests.js 搬到暫存資料夾跑，開發者電腦的 site 也沒有 .github，所以不直接引用守門程式）
//   改壞驗證：把補正改成只看 CDN（忽略倉庫的檔），倉庫那筆就會補成 CDN 清單的舊值，④ 抓得到
// 用法：node --test xiangqi-lab/tools/test-w354-preload-sync-1207.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto");
const { planSync, main } = require("./preload-sync.js");
/* 同一套規則的獨立寫法（不呼叫 preload-sync 自己的函式）：倉庫有檔比倉庫、否則比 CDN 清單、兩邊都沒有算對不上 */
const mismatch = (pre, inf, man) => [...(pre.items || []), ...(pre.big || [])].filter(([u, size, h8]) => { const l = inf(u), m = man[u]; const w = l ? [l.size, l.sha12.slice(0, 8)] : m ? [m[0], String(m[1]).slice(0, 8)] : null; return !w || w[0] !== size || (h8 && w[1] !== h8) }).map((x) => x[0]);

const sha = (b) => crypto.createHash("sha1").update(b).digest("hex");
const vOf = (items) => { const h = crypto.createHash("sha1"); for (const [u, s, x] of items) h.update(u + ":" + s + ":" + x + ";"); return h.digest("hex").slice(0, 10) };

/* 假倉庫：canju-set.json 在倉庫（內容換了、大小一樣）；兩張插圖只在 CDN（清單是新圖）；icons/a.webp 對得上；gone.webp 兩邊都沒有（只有 missing 那組才放） */
function mkRepo({ withGone = false, noHash = false } = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "w354-"));
  fs.mkdirSync(path.join(root, "data", "canju"), { recursive: true });
  const canju = Buffer.from("新的殘局題庫內容 v2");
  fs.writeFileSync(path.join(root, "data", "canju", "canju-set.json"), canju);
  const man = {
    "data/shipmap/novel/ch02_1.webp": [900, "849941a31111"],
    "data/shipmap/novel/ch05_3.webp": [109046, "849941a32222"],
    "data/icons/a.webp": [5, "abcdef013333"],
    "data/canju/canju-set.json": [canju.length, "deadbeef4444"],   /* CDN 清單也有，但倉庫有檔就以倉庫為準 */
  };
  const items = [
    ["data/canju/canju-set.json", canju.length, "3f9c8f1e", 1],
    ["data/shipmap/novel/ch02_1.webp", 1000, noHash ? "" : "72f50643", 1],
    ["data/icons/a.webp", 5, "abcdef01", 0],
    ["data/shipmap/novel/ch05_3.webp", 127706, "72f50643", 0],
  ];
  if (withGone) items.push(["data/gone.webp", 1, "00000000", 1]);
  const pre = { v: vOf(items), n: items.length, bytes: items.reduce((t, x) => t + x[1], 0), first0: 0, items, big: [], pages: { home: ["^data/icons/"] } };
  fs.writeFileSync(path.join(root, "data", "preload.json"), JSON.stringify(pre));
  const mf = path.join(root, "cdn-manifest.json");
  fs.writeFileSync(mf, JSON.stringify({ files: man }));
  return { root, mf, man, canju, pre };
}
/* 假倉庫查檔：有檔回大小與指紋，沒檔回 null（「倉庫沒有」是要測的情況，不是略過） */
const info = (root) => (f) => { let b = null; try { b = fs.readFileSync(path.join(root, f)) } catch (e) { } return b && { size: b.length, sha12: sha(b).slice(0, 12) } };
const readPre = (root) => JSON.parse(fs.readFileSync(path.join(root, "data", "preload.json"), "utf8"));
const quiet = () => {};

test("① 倉庫的檔優先、其次 CDN 清單；第四格不動；對得上的不動", async () => {
  const R = mkRepo();
  assert.equal(await main(["--root", R.root, "--manifest", R.mf], quiet), 0);
  const P = readPre(R.root), m = new Map(P.items.map((x) => [x[0], x]));
  assert.deepEqual(m.get("data/canju/canju-set.json"), ["data/canju/canju-set.json", R.canju.length, sha(R.canju).slice(0, 8), 1], "倉庫有檔：用倉庫的指紋，不用 CDN 清單那個");
  assert.deepEqual(m.get("data/shipmap/novel/ch02_1.webp"), ["data/shipmap/novel/ch02_1.webp", 900, "849941a3", 1], "只在 CDN：用 CDN 清單");
  assert.deepEqual(m.get("data/shipmap/novel/ch05_3.webp"), ["data/shipmap/novel/ch05_3.webp", 109046, "849941a3", 0], "層級 0 照舊是 0");
  assert.deepEqual(m.get("data/icons/a.webp"), ["data/icons/a.webp", 5, "abcdef01", 0]);
  assert.deepEqual(P.pages, R.pre.pages, "pages 等其他欄位不動");
  assert.equal(P.n, 4);
});

test("① 原本沒有指紋（空字串）的只補大小，跟守門「沒指紋就只比大小」一致", () => {
  const R = mkRepo({ noHash: true });
  const S = planSync(R.pre, info(R.root), R.man), it = S.pre.items.find((x) => x[0] === "data/shipmap/novel/ch02_1.webp");
  assert.deepEqual(it.slice(1, 3), [900, ""]);
});

test("② 補正後重算 v、bytes、first0（跟 preload-list.js 同一套算法）；沒改就不動", async () => {
  const R = mkRepo();
  await main(["--root", R.root, "--manifest", R.mf], quiet);
  const P = readPre(R.root);
  assert.notEqual(P.v, R.pre.v, "清單內容換了，v 一定要變，不然手機以為沒換");
  assert.equal(P.v, vOf(P.items));
  assert.equal(P.bytes, P.items.reduce((t, x) => t + x[1], 0));
  assert.equal(P.first0, P.items.filter((x) => x[3] === 0).reduce((t, x) => t + x[1], 0));
  const before = fs.readFileSync(path.join(R.root, "data", "preload.json"), "utf8");
  assert.equal(await main(["--root", R.root, "--manifest", R.mf], quiet), 0, "第二次跑：都對得上");
  assert.equal(fs.readFileSync(path.join(R.root, "data", "preload.json"), "utf8"), before, "都對得上就不改檔");
});

test("③ --check 只檢查不寫、有落差回 1；兩邊都找不到的不刪不猜、回 1；讀不到清單回 2", async () => {
  const R = mkRepo(), before = fs.readFileSync(path.join(R.root, "data", "preload.json"), "utf8"), log = [];
  assert.equal(await main(["--root", R.root, "--manifest", R.mf, "--check"], (s) => log.push(s)), 1);
  assert.equal(fs.readFileSync(path.join(R.root, "data", "preload.json"), "utf8"), before, "--check 不能寫檔");
  assert.ok(log.some((s) => s.includes("preload-sync.js")), "要告訴人怎麼補正");
  const G = mkRepo({ withGone: true });
  assert.equal(await main(["--root", G.root, "--manifest", G.mf], quiet), 1, "有兩邊都找不到的要回 1");
  assert.ok(readPre(G.root).items.some((x) => x[0] === "data/gone.webp"), "不刪");
  assert.equal(await main(["--root", R.root, "--manifest", path.join(R.root, "沒有這個檔.json")], quiet), 2);
});

test("④ 補正後用同一套規則逐筆再查，全部對得上（只剩兩邊都找不到的）", async () => {
  const R = mkRepo({ withGone: true });
  assert.deepEqual(mismatch(R.pre, info(R.root), R.man).sort(), ["data/canju/canju-set.json", "data/gone.webp", "data/shipmap/novel/ch02_1.webp", "data/shipmap/novel/ch05_3.webp"], "補正前守門要抓得到這三筆落差加 gone");
  await main(["--root", R.root, "--manifest", R.mf], quiet);
  assert.deepEqual(mismatch(readPre(R.root), info(R.root), R.man), ["data/gone.webp"]);
});

test("改壞驗證：補正只看 CDN、忽略倉庫的檔，④ 要抓得到", () => {
  const R = mkRepo();
  const cdnOnly = planSync(R.pre, () => null, R.man).pre;   /* 改壞版：當成倉庫什麼都沒有 */
  assert.ok(mismatch(cdnOnly, info(R.root), R.man).includes("data/canju/canju-set.json"), "倉庫那筆被補成 CDN 清單的舊值，守門要擋");
});
