// guard-release-files.cjs 與 scan-changed.cjs 的自我測試（W36 第二輪審查）：在暫存 git 倉庫放各種改動，確認擋得住、不誤擋。
// 用法：node --test .github/scripts/test-guard-scan.cjs
"use strict";
const test = require("node:test"), assert = require("node:assert/strict");
const { execFileSync, spawnSync } = require("child_process");
const fs = require("fs"), os = require("os"), path = require("path");
const GUARD = path.join(__dirname, "guard-release-files.cjs"), SCAN = path.join(__dirname, "scan-changed.cjs");
const OSS = path.join(__dirname, "..", "..", "source", "xiangqi-lab", "tools", "oss-scan.js");
const made = [];
test.after(() => { for (const d of made) fs.rmSync(d, { recursive: true, force: true }); });

function repo(change, extra = []) {   /* extra：基準提交另外要有的檔（W344（a）刪除測試用） */
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-guard-")); made.push(d);
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.autocrlf=false", ...a], { cwd: d });
  const put = (f, s) => { fs.mkdirSync(path.dirname(path.join(d, f)), { recursive: true }); fs.writeFileSync(path.join(d, f), s); };
  git("init", "-q");
  for (const f of ["index.html", "sw.js", "release.json", "source/a.js", "data/x.json", ...extra]) put(f, "base\n");
  git("add", "-A"); git("commit", "-q", "-m", "base");
  change({ put, rm: f => fs.rmSync(path.join(d, f)), mv: (a, b) => { fs.mkdirSync(path.dirname(path.join(d, b)), { recursive: true }); git("mv", a, b); } });
  git("add", "-A"); git("commit", "-q", "-m", "change");
  return d;
}
const guard = d => spawnSync(process.execPath, [GUARD, "HEAD~1"], { cwd: d, encoding: "utf8" });
const scan = d => spawnSync(process.execPath, [SCAN, "HEAD~1", path.join(d, ".scan-tmp")], { cwd: d, encoding: "utf8", env: { ...process.env, OSS_SCAN: OSS } });

test("守門：只改 source/、.github/、releases/（含中文檔名）→ 通過", () => {
  const r = guard(repo(({ put }) => { put("source/a.js", "改了\n"); put(".github/x.yml", "a: 1\n"); put("releases/說明.md", "紀錄\n"); }));
  assert.equal(r.status, 0, r.stdout + r.stderr);
  assert.match(r.stdout, /✔ 沒有動到會直接上線的網站檔/);
});
test("守門：改 index.html、sw.js、release.json、data/ → 擋下並逐一列出", () => {
  const r = guard(repo(({ put }) => { put("source/a.js", "改了\n"); put("index.html", "偷改\n"); put("sw.js", "偷改\n"); put("release.json", "{}\n"); put("data/x.json", "{}\n"); }));
  assert.equal(r.status, 1, r.stdout + r.stderr);
  for (const f of ["index.html", "sw.js", "release.json", "data/x.json"]) assert.match(r.stdout, new RegExp("\\n  " + f.replace(".", "\\.")));
  assert.doesNotMatch(r.stdout, /\n  source\/a\.js/);
});
test("守門：刪除網站檔、把原始碼改名成網站檔、根目錄新增中文檔 → 都擋下", () => {
  for (const [name, ch, hit] of [
    ["刪除", ({ rm }) => rm("sw.js"), "sw.js"],
    ["改名搬到網站資料夾", ({ mv }) => mv("source/a.js", "engine/a.js"), "engine/a.js"],
    ["中文檔", ({ put }) => put("說明.md", "x\n"), "說明.md"],
  ]) { const r = guard(repo(ch)); assert.equal(r.status, 1, name + "：" + r.stdout); assert.match(r.stdout, new RegExp("\\n  " + hit.replace(".", "\\."))); }
});
test("守門：根目錄的 AGENTS.md（給 Codex 的審查規則，W70）→ 通過；只准這一個固定檔名，換大小寫、副檔名、放到網站資料夾都擋", () => {
  const ok = guard(repo(({ put }) => { put("AGENTS.md", "# 規則\n"); put("source/a.js", "改了\n"); }));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /✔ 沒有動到會直接上線的網站檔/);
  for (const name of ["agents.md", "AGENTS.md.bak", "AGENTS.mdx", "data/AGENTS.md", "engine/AGENTS.md", "x-AGENTS.md"]) {
    const r = guard(repo(({ put }) => put(name, "x\n")));
    assert.equal(r.status, 1, name + "：" + r.stdout);
    assert.match(r.stdout, new RegExp("\\n  " + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\n|$)"), name);
  }
});
test("守門：根目錄的 LICENSE-ASSETS.md（素材授權與作者標示，W274）→ 通過；只准這一個固定檔名，換大小寫、副檔名、放到網站資料夾都擋", () => {
  const ok = guard(repo(({ put }) => { put("LICENSE-ASSETS.md", "# 素材授權\n"); put("source/a.js", "改了\n"); }));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /✔ 沒有動到會直接上線的網站檔/);
  for (const name of ["license-assets.md", "LICENSE-ASSETS.md.bak", "LICENSE-ASSETS.mdx", "LICENSE-ASSETS.html", "data/LICENSE-ASSETS.md", "engine/LICENSE-ASSETS.md", "x-LICENSE-ASSETS.md", "LICENSE", "LICENSE.md"]) {
    const r = guard(repo(({ put }) => put(name, "x\n")));
    assert.equal(r.status, 1, name + "：" + r.stdout);
    assert.match(r.stdout, new RegExp("\\n  " + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\n|$)"), name);
  }
});
test("守門：根目錄的 CONTRIBUTING.md（貢獻流程說明，W39）→ 通過；只准這一個固定檔名，換大小寫、副檔名、放到網站資料夾都擋", () => {
  const ok = guard(repo(({ put }) => { put("CONTRIBUTING.md", "# 貢獻\n"); put("source/a.js", "改了\n"); }));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /✔ 沒有動到會直接上線的網站檔/);
  for (const name of ["contributing.md", "CONTRIBUTING.md.bak", "CONTRIBUTING.mdx", "CONTRIBUTING.html", "data/CONTRIBUTING.md", "engine/CONTRIBUTING.md", "x-CONTRIBUTING.md", "CONTRIBUTING", "docs/CONTRIBUTING.md"]) {
    const r = guard(repo(({ put }) => put(name, "x\n")));
    assert.equal(r.status, 1, name + "：" + r.stdout);
    assert.match(r.stdout, new RegExp("\\n  " + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\n|$)"), name);
  }
});
test("守門：根目錄的 README.md（GitHub 首頁說明，12/10 下載量 PDCA v4）→ 通過；只准這一個固定檔名，換大小寫、副檔名、放到網站資料夾都擋", () => {
  const ok = guard(repo(({ put }) => { put("README.md", "# 說明\n"); put("source/a.js", "改了\n"); }));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /✔ 沒有動到會直接上線的網站檔/);
  for (const name of ["readme.md", "README.md.bak", "README.mdx", "README.html", "README", "data/README.md", "engine/README.md", "x-README.md"]) {
    const r = guard(repo(({ put }) => put(name, "x\n")));
    assert.equal(r.status, 1, name + "：" + r.stdout);
    assert.match(r.stdout, new RegExp("\\n  " + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\n|$)"), name);
  }
  const mix = guard(repo(({ put }) => { put("README.md", "# 說明\n"); put("index.html", "偷改\n"); }));
  assert.equal(mix.status, 1, "夾帶網站檔照擋：" + mix.stdout); assert.match(mix.stdout, /\n  index\.html(\n|$)/); assert.doesNotMatch(mix.stdout, /\n  README\.md/);
});
test("守門：根目錄的 NOTICE.md（第三方授權聲明，12/11 文字盤查）→ 通過；只准這一個固定檔名，換大小寫、副檔名、放到網站資料夾都擋", () => {
  const ok = guard(repo(({ put }) => { put("NOTICE.md", "# 聲明\n"); put("source/a.js", "改了\n"); }));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /✔ 沒有動到會直接上線的網站檔/);
  for (const name of ["notice.md", "NOTICE.md.bak", "NOTICE.mdx", "NOTICE.html", "NOTICE", "data/NOTICE.md", "engine/NOTICE.md", "licenses/NOTICE.md", "x-NOTICE.md"]) {
    const r = guard(repo(({ put }) => put(name, "x\n")));
    assert.equal(r.status, 1, name + "：" + r.stdout);
    assert.match(r.stdout, new RegExp("\\n  " + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\n|$)"), name);
  }
  const mix = guard(repo(({ put }) => { put("NOTICE.md", "# 聲明\n"); put("index.html", "偷改\n"); }));
  assert.equal(mix.status, 1, "夾帶網站檔照擋：" + mix.stdout); assert.match(mix.stdout, /\n  index\.html(\n|$)/); assert.doesNotMatch(mix.stdout, /\n  NOTICE\.md/);
});
test("守門：licenses/README.md（第三方授權全文的索引，12/21）→ 通過；只准這一個固定路徑，換大小寫、副檔名、資料夾、licenses/ 底下其他檔都擋", () => {
  const ok = guard(repo(({ put }) => { put("licenses/README.md", "| 元件 | 授權 |\n"); put("source/a.js", "改了\n"); }));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.match(ok.stdout, /✔ 沒有動到會直接上線的網站檔/);
  for (const name of ["licenses/readme.md", "Licenses/README.md", "licenses/README.md.bak", "licenses/README.html", "licenses/README", "licenses/x/README.md", "data/licenses/README.md", "xlicenses/README.md", "licenses/three.js-MIT.txt", "licenses/a.md"]) {
    const r = guard(repo(({ put }) => put(name, "x\n")));
    assert.equal(r.status, 1, name + "：" + r.stdout);
    assert.match(r.stdout, new RegExp("\\n  " + name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "(\\n|$)"), name);
  }
  const mix = guard(repo(({ put }) => { put("licenses/README.md", "x\n"); put("index.html", "偷改\n"); }));
  assert.equal(mix.status, 1, "夾帶網站檔照擋：" + mix.stdout); assert.match(mix.stdout, /\n  index\.html(\n|$)/); assert.doesNotMatch(mix.stdout, /\n  licenses\/README\.md/);
});
test("守門（W344（a））：六個說明檔可以改、不能刪或改名搬走；刪的時候逐一列出，刪別的 source/ 檔照舊通過", () => {
  const KEEP = ["AGENTS.md", "LICENSE-ASSETS.md", "CONTRIBUTING.md", "README.md", "NOTICE.md", "licenses/README.md"];
  const edit = guard(repo(({ put }) => { for (const f of KEEP) put(f, "改了\n"); }, KEEP));
  assert.equal(edit.status, 0, "改內容要過：" + edit.stdout + edit.stderr);
  for (const f of KEEP) {
    const r = guard(repo(({ rm }) => rm(f), KEEP));
    assert.equal(r.status, 1, "刪 " + f + " 要擋：" + r.stdout);
    assert.match(r.stdout, /只能改、不能刪或改名搬走/);
    assert.match(r.stdout, new RegExp("\\n  " + f.replace(/[.]/g, "\\.") + "(\\n|$)"));
    const mv = guard(repo(({ mv }) => mv(f, "source/" + f), KEEP));
    assert.equal(mv.status, 1, "改名搬走 " + f + " 要擋：" + mv.stdout);
  }
  const all = guard(repo(({ rm }) => { for (const f of KEEP) rm(f); }, KEEP));
  assert.equal(all.status, 1);
  for (const f of KEEP) assert.match(all.stdout, new RegExp("\\n  " + f.replace(/[.]/g, "\\.") + "(\\n|$)"), f);
  const src = guard(repo(({ rm }) => rm("source/a.js"), KEEP));
  assert.equal(src.status, 0, "刪 source/ 的檔照舊通過：" + src.stdout);
});
test("私密掃描補強：PR 改到的 source/ 以外的檔有私鑰 → 擋下；乾淨 → 通過；沒改檔 → 略過", () => {
  const key = "-----BEGIN " + "RSA PRIVATE KEY-----\nMIIEpAIBAAKCAQEA" + "x".repeat(60) + "\n-----END " + "RSA PRIVATE KEY-----\n";
  const bad = scan(repo(({ put }) => put("releases/筆記.txt", key)));
  assert.equal(bad.status, 1, bad.stdout + bad.stderr);
  const ok = scan(repo(({ put }) => put("releases/筆記.txt", "沒有機密\n")));
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  const none = scan(repo(({ rm }) => rm("data/x.json")));
  assert.equal(none.status, 0, none.stdout + none.stderr);
  assert.match(none.stdout, /沒有新增或修改的檔，略過/);
});

/* ===== W69 流程盤點中 16（2026-11-23；PR #68 審查後重寫）：中風險也擋、放行清單收緊、行內放行標記要登記、圖片用檔頭判斷 ===== */
const IM = require("./image-meta.cjs"), SC = require("./scan-changed.cjs");
/* 合法的 BMP、ICO 檔頭（第九輪審查③：判斷收嚴後，樣本要長得像真的檔） */
const BMPH = (n = 0) => { const h = Buffer.alloc(54); h.write("BM", 0, "latin1"); h.writeUInt32LE(54 + n, 2); h.writeUInt32LE(54, 10); h.writeUInt32LE(40, 14); return h };
const ICOH = (n, cur) => { const h = Buffer.alloc(22); h[2] = cur ? 2 : 1; h.writeUInt16LE(1, 4); h[6] = 16; h[7] = 16; h.writeUInt16LE(1, 10); h.writeUInt16LE(32, 12); h.writeUInt32LE(n, 14); h.writeUInt32LE(22, 18); return h };
const PEM = "-----BEGIN " + "RSA PRIVATE KEY-----\nMIIEpAIBAAKCAQEA" + "x".repeat(60) + "\n-----END " + "RSA PRIVATE KEY-----\n";
const MAIL = "player.one" + "@" + "gmail.com";   /* 假信箱：用拼的，這支檔自己不會被掃到 */
const scanA = (d, items, inline = []) => { const f = path.join(d, ".allow-test.json"); fs.writeFileSync(f, JSON.stringify({ items, inline }));
  return spawnSync(process.execPath, [SCAN, "HEAD~1", path.join(d, ".scan-tmp")], { cwd: d, encoding: "utf8", env: { ...process.env, OSS_SCAN: OSS, OSS_ALLOW: f } }) };
const RISKS = (() => { const O = require(OSS), r = {}; for (const x of O.RULES.concat(O.NAME_RULES)) r[x.id] = x.risk; return r })();
/* 測試用的 TIFF（EXIF 本體）：make＝相機廠牌、gps＝GPS 區、owner＝拍攝者、xp＝XPAuthor */
function tiffBuf({ make, gps, owner, xp } = {}) {
  const E = [];
  if (make) E.push([0x010f, 2, 6, 0]);
  if (owner) E.push([0x013b, 2, 4, 0]);
  if (xp) E.push([0x9c9d, 1, 4, 0]);
  if (gps) E.push([0x8825, 4, 1, -1]);
  const n = E.length, g = 8 + 2 + n * 12 + 4, b = Buffer.alloc(g + (gps ? 2 + 12 + 4 : 0));
  b.write("II", 0, "latin1"); b.writeUInt16LE(42, 2); b.writeUInt32LE(8, 4); b.writeUInt16LE(n, 8);
  E.forEach(([t, ty, c, v], i) => { const o = 10 + i * 12; b.writeUInt16LE(t, o); b.writeUInt16LE(ty, o + 2); b.writeUInt32LE(c, o + 4); b.writeUInt32LE(v < 0 ? g : v, o + 8) });
  if (gps) { b.writeUInt16LE(1, g); b.writeUInt16LE(2, g + 2); b.writeUInt16LE(5, g + 4); b.writeUInt32LE(3, g + 6) }
  return b;
}
const seg = (m, d) => { const h = Buffer.from([0xff, m, 0, 0]); h.writeUInt16BE(d.length + 2, 2); return Buffer.concat([h, d]) };
const jpegOf = (...s) => Buffer.concat([Buffer.from([0xff, 0xd8]), ...s, Buffer.from([0xff, 0xda, 0, 2, 0xff, 0xd9])]);   /* 要走到 SOS 才算讀得懂（第二輪審查③） */
const H = (x) => require("crypto").createHash("sha256").update(String(x), "utf8").digest("hex");
const jpeg = (t) => jpegOf(seg(0xe1, Buffer.concat([Buffer.from("Exif\0\0", "latin1"), t])));
const chunk = (type, d) => { const h = Buffer.alloc(8); h.writeUInt32BE(d.length, 0); h.write(type, 4, "latin1"); return Buffer.concat([h, d, Buffer.alloc(4)]) };
const png = (...c) => Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), ...c, chunk("IEND", Buffer.alloc(0))]);
const webp = (cc, d) => { const h = Buffer.alloc(8); h.write(cc, 0, "latin1"); h.writeUInt32LE(d.length, 4); const body = Buffer.concat([Buffer.from("WEBP", "latin1"), h, d, Buffer.alloc(d.length & 1)]);
  const r = Buffer.alloc(8); r.write("RIFF", 0, "latin1"); r.writeUInt32LE(body.length, 4); return Buffer.concat([r, body]) };
const ftyp = (brand) => { const b = Buffer.alloc(24); b.writeUInt32BE(24, 0); b.write("ftyp" + brand + "\0\0\0\0mif1" + brand, 4, "latin1"); return b };
const XMP_GPS = "<x:xmpmeta><rdf:Description exif:GPSLatitude=\"25,2.5N\"/></x:xmpmeta>";
const zlib = require("zlib");

test("圖片中繼資料（image-meta）：各格式、各種寫法的 GPS、相機、拍攝者、註解都認得出；HEIC／AVIF 回 null（讀不懂）", () => {
  const K = (b) => { const r = IM.imageMeta(b); return r && r.kinds };
  /* JPEG */
  assert.deepEqual(K(jpeg(tiffBuf({ gps: true }))), ["gps"]);
  assert.deepEqual(K(jpeg(tiffBuf({ make: true, owner: true }))), ["camera", "owner"]);
  assert.deepEqual(K(jpeg(tiffBuf({ xp: true }))), ["owner"], "EXIF 的 XPAuthor");
  assert.deepEqual(K(jpeg(tiffBuf({}))), [], "有 EXIF 但沒有個資欄位＝乾淨");
  assert.deepEqual(K(jpegOf(seg(0xe1, Buffer.from("http://ns.adobe.com/xap/1.0/\0" + XMP_GPS)))), ["gps"], "JPEG 的 XMP（審查⑨：原本改壞照樣過）");
  assert.deepEqual(K(jpegOf(seg(0xe1, Buffer.from("http://ns.adobe.com/xmp/extension/\0" + "x".repeat(40) + XMP_GPS)))), ["gps"], "延伸 XMP");
  assert.deepEqual(K(jpegOf(seg(0xed, Buffer.concat([Buffer.from("Photoshop 3.0\x008BIM", "latin1"), Buffer.from([0x04, 0x04, 0, 0, 0, 0, 0, 8, 0x1c, 0x02, 0x50, 0, 2, 0x41, 0x42])])))), ["owner"], "IPTC By-line");
  assert.deepEqual(K(jpegOf(seg(0xfe, Buffer.from("拍攝者 某某")))), ["comment"], "JPEG COM 註解");
  /* PNG */
  assert.deepEqual(K(png(chunk("eXIf", tiffBuf({ make: true, gps: true })))), ["camera", "gps"]);
  assert.deepEqual(K(png(chunk("tEXt", Buffer.from("Author\0某某", "utf8")))), ["owner"]);
  assert.deepEqual(K(png(chunk("zTXt", Buffer.concat([Buffer.from("Copyright\0\0", "latin1"), zlib.deflateSync(Buffer.from("某某"))])))), ["owner"], "壓縮的 zTXt");
  assert.deepEqual(K(png(chunk("iTXt", Buffer.from("XML:com.adobe.xmp\0\0\0\0\0" + XMP_GPS, "utf8")))), ["gps"]);
  { const h2 = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiffBuf({ gps: true })]).toString("hex");
    assert.deepEqual(K(png(chunk("zTXt", Buffer.concat([Buffer.from("Raw profile type exif\0\0", "latin1"), zlib.deflateSync(Buffer.from("\nexif\n" + (h2.length / 2) + "\n" + h2 + "\n"))])))), ["gps"], "壓縮的 zTXt 要解開才看得到的 GPS"); }
  assert.deepEqual(K(png(chunk("iTXt", Buffer.concat([Buffer.from("XML:com.adobe.xmp\0\x01\0\0\0", "latin1"), zlib.deflateSync(Buffer.from(XMP_GPS))])))), ["gps"], "壓縮的 iTXt XMP");
  const hex = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiffBuf({ gps: true })]).toString("hex");
  assert.deepEqual(K(png(chunk("tEXt", Buffer.from("Raw profile type exif\0\nexif\n" + (hex.length / 2) + "\n" + hex + "\n", "latin1")))), ["gps"], "Raw profile type exif");
  assert.deepEqual(K(png(chunk("iTXt", Buffer.from("XML:com.adobe.xmp\0\0\0\0\0<x dc:creator=\"某某\"/>", "utf8")))), ["owner"], "XMP 的 dc:creator");
  assert.deepEqual(K(png(chunk("IDAT", Buffer.from("x")))), []);
  /* WebP、TIFF、GIF、BMP */
  assert.deepEqual(K(webp("EXIF", tiffBuf({ gps: true }))), ["gps"]);
  assert.deepEqual(K(webp("XMP ", Buffer.from("<x tiff:Model=\"iPhone\"/>"))), ["camera"]);
  assert.deepEqual(K(webp("VP8L", Buffer.from("xx"))), []);
  assert.deepEqual(K(tiffBuf({ gps: true })), ["gps"], "TIFF 本體");
  assert.deepEqual(K(Buffer.concat([Buffer.from("GIF89a", "latin1"), Buffer.alloc(7), Buffer.from([0x21, 0xff, 0x0b]), Buffer.from("XMP DataXMP"), Buffer.from([Buffer.byteLength(XMP_GPS)]), Buffer.from(XMP_GPS), Buffer.from([0, 0x3b])])), ["gps"], "GIF 的 XMP");
  assert.deepEqual(K(Buffer.concat([BMPH(8), Buffer.alloc(8)])), []);
  /* 讀不懂、不是圖片 */
  assert.equal(IM.imageMeta(ftyp("heic")), null, "HEIC 讀不懂"); assert.equal(IM.sniff(ftyp("heic")), "heif");
  assert.equal(IM.imageMeta(ftyp("avif")), null, "AVIF 讀不懂"); assert.equal(IM.sniff(ftyp("avif")), "avif");
  assert.equal(IM.imageMeta(Buffer.from("不是圖片")), null); assert.equal(IM.sniff(Buffer.from("不是圖片")), null);
  assert.equal(IM.imageMeta(Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0, 4, 0x45, 0x78])), null, "壞掉、截斷的 JPEG 不丟錯，回 null（讀不懂、會被擋；第二輪審查③）");
});

test("私密掃描補強（中 16）：改到的檔有中風險 → 擋；放行要寫完整路徑、個資用 sha256 指定是哪一筆", () => {
  const d = repo(({ put }) => { put("releases/筆記.txt", "聯絡 " + MAIL + "\n"); put("releases/metadata/docs/privacy.md", "聯絡 " + MAIL + "\n") });
  const bad = scan(d);
  assert.equal(bad.status, 1, bad.stdout + bad.stderr); assert.match(bad.stdout, /中風險沒被放行/);
  const A = (f, s = H(MAIL)) => ({ rule: "email", file: f, sha256: s, reason: "測試用的假信箱" });
  const ok = scanA(d, [A("releases/筆記.txt"), A("releases/metadata/docs/privacy.md")]);
  assert.equal(ok.status, 0, ok.stdout + ok.stderr);
  assert.equal(scanA(d, [A("releases/筆記.txt"), A("metadata/docs/privacy.md")]).status, 1, "只寫路徑結尾不算（第二輪審查⑤）");
  assert.equal(scanA(d, [A("releases/筆記.txt"), A("privacy.md")]).status, 1, "只寫檔名不算");
  assert.equal(scanA(d, [A("releases/筆記.txt"), A("releases/metadata/docs/privacy.md", H("別的" + MAIL))]).status, 1, "sha256 對不上那一筆不算");
});

test("私密掃描補強（中 16）：放行清單格式不對 → 結束代碼 2（整條規則全放行、沒理由、不認得的規則、高風險、match 太短、file 開頭是 /）", () => {
  const d = repo(({ put }) => put("releases/筆記.txt", "乾淨\n"));
  for (const [why, a] of [["整條規則全放行", { rule: "email", reason: "全部放行看看" }], ["沒理由", { rule: "email", file: "releases/筆記.txt", reason: "" }],
    ["不認得的規則", { rule: "nope", match: "xxxxxxxx", reason: "不認得的規則" }], ["高風險", { rule: "openai-key", match: "sk-proj-", reason: "想放行高風險" }],
    ["match 太短", { rule: "ntfy-topic", match: "ntfy.", reason: "五個字也收嗎" }], ["file 開頭是 /", { rule: "ntfy-topic", file: "/releases/筆記.txt", reason: "絕對路徑" }],
    ["理由只有 3 個字", { rule: "ntfy-topic", file: "releases/筆記.txt", reason: "測試用" }], ["個資沒用 sha256", { rule: "email", file: "releases/筆記.txt", reason: "限定檔案就好嗎" }],
    ["file 用萬用字元", { rule: "ntfy-topic", file: "releases/*.txt", reason: "萬用字元看看" }]]) {
    const r = scanA(d, [a]); assert.equal(r.status, 2, why + "：" + r.stdout); assert.match(r.stdout, /放行清單 .* 格式不對/, why);
  }
  assert.equal(scanA(d, [], [{ file: "a.js", sha256: "abc", reason: "雜湊不對" }]).status, 2, "inline 的 sha256 要 64 碼");
  assert.equal(scanA(d, [], [{ file: "a.js", sha256: "a".repeat(64), reason: "" }]).status, 2, "inline 要寫理由（第二輪審查⑥）");
  assert.equal(scanA(d, [{ rule: "ntfy-topic", match: "ntfy.s", reason: "六個字可以" }]).status, 0, "match 剛好 6 個字可以（下限是 6，不是更多）");
});

test("私密掃描補強（中 16）：行內放行標記沒登記 → 擋；登記了（檔名＋那一行的雜湊）→ 過；CRLF、標成 binary、開頭是「++ 」、U+2028 都繞不過", () => {
  const line = 'const k = "x"; /* ' + SC.TOK + ' 測試用的假資料 */';
  const cases = [
    ["一般", ({ put }) => put("source/b.js", line + "\n")],
    ["CRLF", ({ put }) => put("source/b.js", "a\r\n" + line + "\r\nz\r\n")],
    ["標成 binary", ({ put }) => { put(".gitattributes", "*.js binary\n"); put("source/b.js", line + "\n") }],
    ["開頭是 ++ ", ({ put }) => put("source/b.js", "++ " + line + "\n")],
    ["U+2028", ({ put }) => put("source/b.js", "a " + line + "\n")],
  ];
  for (const [why, ch] of cases) {
    const d = repo(ch), r = scan(d);
    assert.equal(r.status, 1, why + "：沒登記要擋：" + r.stdout); assert.match(r.stdout, /✘ source\/b\.js:\d+[^]*?沒登記/, why);
    const sha = SC.markerLines(fs.readFileSync(path.join(d, "source/b.js"), "utf8"))[0].sha256;
    const ok = scanA(d, [], [{ file: "source/b.js", sha256: sha, reason: "測試用的假資料" }]);
    assert.equal(ok.status, 0, why + "：登記了要過：" + ok.stdout); assert.match(ok.stdout, /△ source\/b\.js:\d+[^]*?已登記/, why);
    assert.equal(scanA(d, [], [{ file: "source/c.js", sha256: sha, reason: "登記到別的檔" }]).status, 1, why + "：登記到別的檔不算");
  }
  assert.deepEqual(SC.markerLines("a\r\n" + line + "\r\n").map((m) => [m.line, m.sha256]), [[2, SC.lineSha(line)]], "行尾 \\r 不影響雜湊");
  assert.deepEqual(SC.markerLines("a\u2028" + line + "\n").map((m) => [m.line, m.sha256]), [[1, SC.lineSha("a\u2028" + line)]], "照 oss-scan 只認 \\n 切行：U+2028 前後算同一行（那一整行都不掃）");
  assert.deepEqual(SC.unregistered([{ file: "a.js", marks: [{ line: 1, sha256: "x" }] }], [{ file: "a.js", sha256: "x" }]), []);
});

test("私密掃描補強（中 16）：圖片用檔頭判斷——GPS、相機型號擋；HEIC（不管叫 .heic 還是改成 .jpg）、讀不懂的擋；webp、沒有副檔名的圖也看；乾淨的過", () => {
  const S = (f, b) => scan(repo(({ put }) => put(f, b)));
  let r = S("source/art/照片.jpg", jpeg(tiffBuf({ gps: true, make: true }))); assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /照片\.jpg：有.*拍攝地點/);
  r = S("source/art/圖.webp", webp("EXIF", tiffBuf({ gps: true }))); assert.equal(r.status, 1, "webp 要看（審查⑨：原本拿掉 webp 照樣過）：" + r.stdout);
  r = S("source/art/改名.jpg", ftyp("heic")); assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /改名\.jpg：HEIF 格式讀不懂/);
  r = S("source/art/手機.heic", ftyp("heic")); assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /看了 1 張/);
  r = S("source/art/壞掉.png", Buffer.from("不是圖片")); assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /內容卻不是看得懂的圖/);
  r = S("source/art/壞掉.webp", Buffer.from("不是圖片")); assert.equal(r.status, 1, "副檔名是 webp、內容壞掉也擋：" + r.stdout);
  r = S("source/art/沒副檔名", jpeg(tiffBuf({ gps: true }))); assert.equal(r.status, 1, "檔頭是 JPEG 就要看：" + r.stdout);
  r = S("source/art/圖.png", png(chunk("IDAT", Buffer.from("x")))); assert.equal(r.status, 0, r.stdout); assert.match(r.stdout, /看了 1 張/);
});

test("私密掃描補強（中 16，既有漏洞）：原生程式碼的金鑰、開頭有 NUL 的檔、型別改變（符號連結換成一般檔）都要掃到", () => {
  for (const f of ["source/xiangqi-android/app/Main.kt", "source/xiangqi-ios/App/AppDelegate.swift", "source/x/Build.gradle", "source/x/key.properties", "source/x/Info.plist", "source/x/project.pbxproj", "source/x/a.jsx"]) {
    const r = scan(repo(({ put }) => put(f, PEM))); assert.equal(r.status, 1, f + " 的私鑰要擋：" + r.stdout);
  }
  const n = scan(repo(({ put }) => put("source/nul.js", "\0" + PEM))); assert.equal(n.status, 1, "開頭有 NUL 的 .js 照樣掃：" + n.stdout);
  /* 型別改變：基準版是符號連結，這次換成一般檔、內容有私鑰 */
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-guard-")); made.push(d);
  const git = (...a) => execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "-c", "core.autocrlf=false", ...a], { cwd: d });
  git("init", "-q"); fs.writeFileSync(path.join(d, "x.txt"), "x\n"); fs.symlinkSync("x.txt", path.join(d, "link.txt")); git("add", "-A"); git("commit", "-q", "-m", "base");
  fs.rmSync(path.join(d, "link.txt")); fs.writeFileSync(path.join(d, "link.txt"), PEM); git("add", "-A"); git("commit", "-q", "-m", "type change");
  assert.match(execFileSync("git", ["diff", "--name-status", "HEAD~1", "HEAD"], { cwd: d }).toString(), /^T\tlink\.txt/m, "前提：git 判成型別改變");
  const t = scan(d); assert.equal(t.status, 1, "型別改變的檔也要掃（--diff-filter 要含 T）：" + t.stdout);
});

test("oss-scan 信箱規則：AppIcon@2x.png 這類圖檔名不是信箱（審查⑨：原本拿掉排除照樣過）；真的信箱照抓", () => {
  const O = require(OSS), d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-mail-")); made.push(d);
  fs.writeFileSync(path.join(d, "Contents.json"), '{"filename":"AppIcon-20@2x.png"}\n{"x":"' + MAIL + '"}\n');
  const f = O.scan(d).findings.filter((x) => x.rule === "email");
  assert.deepEqual(f.map((x) => x.line), [2], "只抓第 2 行的真信箱");
});

test("oss-scan：檔頭不是圖片的檔（就算叫 .png、開頭塞 NUL）當文字掃；真的 PNG 也照樣掃到金鑰（第二輪審查①⑦、第三輪審查①）", () => {
  const O = require(OSS), d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-fakepng-")); made.push(d);
  const KEY = "AIza" + "S".repeat(35);
  fs.writeFileSync(path.join(d, "fake.png"), Buffer.concat([Buffer.from([0, 1, 2]), Buffer.from(KEY)]));
  fs.writeFileSync(path.join(d, "real.png"), Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), Buffer.from(KEY)]));
  assert.deepEqual(O.scan(d).findings.map((f) => f.rule + " " + f.file).sort(), ["google-api-key fake.png", "google-api-key real.png"]);
});

test("〔資料〕倉庫的 .github/oss-allow.json：items、inline 都齊全、只放行中低風險、不把信箱電話本身寫進去", () => {
  const L = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "oss-allow.json"), "utf8"));
  assert.deepEqual(SC.checkAllow(L, RISKS), []);
  for (const a of L.items) { assert.doesNotMatch(String(a.match || ""), /@[a-z0-9-]+\.|09\d{8}/i, "match 不寫個資：" + a.match); assert.notEqual(RISKS[a.rule], "high") }
  assert.ok(L.inline.length >= 1 && L.inline.every((a) => /^[0-9a-f]{64}$/.test(a.sha256)));
  assert.equal(SC.judge({ findings: [{ risk: "medium", allowed: null }], images: [], unreg: [] }).ok, false, "沒放行的中風險要擋");
  assert.equal(SC.judge({ findings: [], images: [{ file: "a.heic", meta: null }], unreg: [] }).ok, false, "讀不懂的圖要擋（審查③）");
  assert.equal(SC.judge({ findings: [], images: [], unreg: [{ file: "a.js" }] }).ok, false, "沒登記的行內標記要擋（審查②）");
  assert.equal(SC.judge({ findings: [{ risk: "medium", allowed: "理由" }, { risk: "low", allowed: null }], images: [{ meta: { kinds: [] } }], unreg: [] }).ok, true);
});

test("私密掃描補強（中 16）：掃描工具沒跑完或沒寫出結果 → 不能當沒問題（結束代碼 1）", () => {
  const d = repo(({ put }) => put("releases/筆記.txt", "乾淨\n")), fake = path.join(d, ".fake-scan.js");
  fs.writeFileSync(fake, "module.exports={RULES:[],NAME_RULES:[]};if(require.main===module)process.exit(0)\n");
  const r = spawnSync(process.execPath, [SCAN, "HEAD~1", path.join(d, ".scan-tmp")], { cwd: d, encoding: "utf8", env: { ...process.env, OSS_SCAN: fake } });
  assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /沒有跑完或沒有寫出結果/);
});

test("私密掃描補強（中 16 第二輪①⑦）：不看副檔名——.bak .sql .go .rb .pub、沒副檔名、點開頭的檔、開頭塞 NUL、UTF-16 的私鑰都擋", () => {
  for (const f of ["releases/x.bak", "releases/x.sql", "source/x.go", "source/x.rb", "source/id.pub", "source/x.patch", "source/notes", "source/CHANGES", "source/.secrets"]) {
    const r = scan(repo(({ put }) => put(f, PEM))); assert.equal(r.status, 1, f + "：" + r.stdout);
  }
  for (const f of ["source/notes", "source/.secrets", "source/x.java"]) { const r = scan(repo(({ put }) => put(f, Buffer.concat([Buffer.from([0, 0, 0]), Buffer.from(PEM)])))); assert.equal(r.status, 1, f + " 開頭塞 NUL：" + r.stdout) }
  const u16 = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(PEM, "utf16le")]);
  assert.equal(scan(repo(({ put }) => put("source/x.txt", u16))).status, 1, "UTF-16 的私鑰");
  assert.equal(scan(repo(({ put }) => put("source/x.txt", Buffer.from(PEM, "utf16le")))).status, 1, "UTF-16 沒有 BOM 的私鑰");
});

test("私密掃描補強（中 16 第二輪②）：改到 .gitattributes 加 working-tree-encoding 或 filter= → 擋；一般設定照過", () => {
  for (const a of ["*.txt working-tree-encoding=UTF-16LE\n", "*.js filter=lfs diff=lfs\n", "sub/** filter = x\n"]) {
    const r = scan(repo(({ put }) => put(".gitattributes", a))); assert.equal(r.status, 1, a + "：" + r.stdout); assert.match(r.stdout, /working-tree-encoding／filter/);
  }
  assert.equal(scan(repo(({ put }) => put(".gitattributes", "*.png binary\n# filter=lfs 只是註解\n"))).status, 0, "binary、註解不擋");
  assert.deepEqual(SC.badAttrs("a\n*.x filter=y\n").map((x) => x.line), [2]);
});

test("私密掃描補強（中 16 第二輪③④）：JPEG 標記前多塞 FF 照樣讀得到 GPS；走不到 SOS 的擋；PNG Comment、GIF 註解裡的信箱交給規則抓", () => {
  const fill = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff]), seg(0xe1, Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tiffBuf({ gps: true })])), Buffer.from([0xff, 0xda, 0, 2, 0xff, 0xd9])]);
  assert.deepEqual(IM.imageMeta(fill).kinds, ["gps"], "APP1 前面多一個填充 FF");
  assert.equal(IM.imageMeta(Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe0, Buffer.from("JFIF\0"))])), null, "沒有 SOS＝讀不懂");
  assert.equal(scan(repo(({ put }) => put("source/a.jpg", Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe0, Buffer.from("JFIF\0"))])))).status, 1, "讀不懂的 JPEG 擋");
  let r = scan(repo(({ put }) => put("source/a.png", png(chunk("tEXt", Buffer.from("Comment\0聯絡 " + MAIL, "utf8")))))); assert.equal(r.status, 1, "PNG Comment 的信箱：" + r.stdout); assert.match(r.stdout, /a\.png\.meta\.txt/);
  const gif = Buffer.concat([Buffer.from("GIF89a", "latin1"), Buffer.alloc(7), Buffer.from([0x21, 0xfe, MAIL.length + 3]), Buffer.from("by " + MAIL, "latin1"), Buffer.from([0, 0x3b])]);
  assert.ok(IM.imageMeta(gif).texts.some((x) => x.includes(MAIL)), "GIF 註解解得出來");
  r = scan(repo(({ put }) => put("source/a.gif", gif))); assert.equal(r.status, 1, "GIF 註解的信箱：" + r.stdout);
  assert.deepEqual(IM.imageMeta(jpegOf(seg(0xed, Buffer.concat([Buffer.from("Photoshop 3.0\x008BIM", "latin1"), Buffer.from([0x04, 0x04, 0, 0, 0, 0, 0, 5, 0x1c, 0x02, 0x74, 0, 1, 0x41])])))).kinds, ["owner"], "IPTC Copyright（2:116）");
  assert.deepEqual(IM.imageMeta(Buffer.concat([tiffBuf({ owner: true })])).kinds, ["owner"], "TIFF 的 Artist");
});

test("行內放行標記的判斷跟 oss-scan 一樣：冒號後面有空白也算（第二輪審查⑥）", () => {
  assert.equal(SC.markerLines("x // oss-scan" + ":  allow 理由\n").length, 1);
  const O = require(OSS), d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-mk-")); made.push(d);
  fs.writeFileSync(path.join(d, "a.js"), "k = 1 // oss-scan" + ": allow 測試\n" + PEM);
  assert.ok(O.scan(d).findings.some((f) => f.rule === "pem-private"), "標記只放過它自己那一行");
});

test("私密掃描補強（中 16 第二輪②）：掃的是 git 裡存的內容——工作區被換成乾淨的（像 filter、working-tree-encoding 那樣）也照擋", () => {
  const d = repo(({ put }) => put("source/k.txt", PEM));
  fs.writeFileSync(path.join(d, "source/k.txt"), "乾淨\n");   /* 工作區跟倉庫不同 */
  const r = scan(d); assert.equal(r.status, 1, "倉庫裡存的是私鑰：" + r.stdout);
});

/* ---- PR #68 第三輪審查（iMac Claude 2）：比 main 版退步的兩項與其他五項 ---- */
const SIG = { png: Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), gif: Buffer.from("GIF89a"), bmp: BMPH(64),
  jpg: Buffer.from([0xff, 0xd8, 0xff, 0xda]), webp: Buffer.concat([Buffer.from("RIFF"), Buffer.alloc(4), Buffer.from("WEBP")]), tif: Buffer.from("II*\0") };
const KEY3 = "AIza" + "Q".repeat(35), MAIL3 = "someone.real" + "@" + "mail-host.com.tw";
test("第三輪①：檔頭像圖片（BM、PNG、GIF89a、FF D8 FF DA、WEBP、TIFF）後面接金鑰，不管叫什麼名字都擋；第四輪：真圖片裡的短信箱、PEM 私鑰也全文抓，誤報用整張圖的 sha256 放行", () => {
  for (const [k, head] of Object.entries(SIG)) for (const name of ["a.js", "a." + k, "noext"]) {
    const r = scan(repo(({ put }) => put("source/" + name, Buffer.concat([head, Buffer.from(" " + KEY3 + " ")]))));
    assert.equal(r.status, 1, k + " " + name + "\n" + r.stdout); assert.match(r.stdout, /Google／Gemini API 金鑰/, k + " " + name);
  }
  const O = require(OSS), d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-img3-")); made.push(d);
  const SHORT = "v" + "@" + "z.Xl", PEM = "-----BEGIN " + "PRIVATE KEY-----\nMIIE" + "x".repeat(60) + "\n-----END PRIVATE KEY-----";
  /* 第十三輪①起：個資要夾在像壓縮資料的位元組中間，整檔雜湊才放行（前後像一般文字就不放），這裡用固定的亂碼模擬截圖的壓縮資料 */
  const NOISE = (n, s) => Buffer.from(Array.from({ length: n }, (_, i) => (i * 167 + s * 61 + 0x80 + (i % 7) * 13) & 0xff | 0x80));
  const png = Buffer.concat([SIG.png, NOISE(64, 1), Buffer.from("\0" + MAIL3 + "\0"), NOISE(64, 2), Buffer.from(" " + SHORT + "\0"), NOISE(64, 3), Buffer.from(" 09" + "12 345 678\0"), NOISE(64, 4), Buffer.from(PEM + "\0"), NOISE(64, 5)]);
  fs.writeFileSync(path.join(d, "a.png"), png); fs.writeFileSync(path.join(d, "b.js"), Buffer.concat([SIG.png, Buffer.from("\0 " + SHORT + "\0")]));
  const got = O.scan(d).findings.map((f) => f.file + " " + f.rule + " " + f.shown).sort();
  for (const w of ["a.png email s***@mail-host.com.tw", "a.png email v***@z.Xl", "a.png pem-private", "b.js email v***@z.Xl"]) assert.ok(got.some((g) => g.startsWith(w)), w + " 沒抓到：" + got.join("｜"));
  assert.ok(got.some((g) => g.startsWith("a.png phone-tw")), "圖裡被空白隔開的電話也抓");
  const sha = (x) => require("crypto").createHash("sha256").update(x).digest("hex"), h = sha(png);
  const mails = (R, f) => R.findings.filter((x) => x.file === f && x.rule === "email");
  /* 開發者決定⑤（第十四輪審查①）：圖片裡的個資一律不收整張圖雜湊，要 file＋那一筆的 sha256 逐筆登記 */
  assert.ok(mails(O.scan(d, { allow: [{ rule: "email", file: "a.png", fileSha256: h, reason: "整張圖雜湊" }] }), "a.png").every((f) => !f.allowed), "決定⑤：整張圖雜湊不放個資");
  const per = [MAIL3, SHORT].map((m) => ({ rule: "email", file: "a.png", sha256: sha(m), reason: "截圖誤報逐筆登記" }));
  const R = O.scan(d, { allow: per });
  assert.ok(mails(R, "a.png").length >= 2 && mails(R, "a.png").every((f) => f.allowed), "逐筆 sha256 對上就放行：" + JSON.stringify(mails(R, "a.png").map((f) => f.shown)));
  assert.ok(mails(R, "b.js").every((f) => !f.allowed), "寫的是 a.png，b.js 同一串字不放");
  assert.ok(R.findings.some((f) => f.file === "a.png" && f.rule === "pem-private" && !f.allowed), "只放行寫到的規則");
  assert.ok(mails(O.scan(d, { allow: per.map((a) => ({ ...a, file: undefined })) }), "a.png").every((f) => !f.allowed), "圖片的個資放行一定要寫 file");
  assert.ok(mails(O.scan(d, { allow: per.map((a) => ({ ...a, fileSha256: h })) }), "a.png").every((f) => !f.allowed), "逐筆再加 fileSha256 也不收（個資不准用整檔雜湊）");
});
test("第四輪：放行清單的 fileSha256 要 64 碼、要寫 file；個資規則（圖片也一樣）不收 fileSha256、一定要 sha256（決定⑤）；inline 沒寫 file 或寫萬用字元都不收", () => {
  const H = "a".repeat(64);
  for (const rule of ["email", "phone-tw", "tw-id"]) {
    assert.ok(SC.checkAllow({ items: [{ rule, file: "src/a.png", fileSha256: H, reason: "截圖誤報" }], inline: [] }, RISKS).some((x) => /不准用整檔雜湊/.test(x)), rule + "：圖片的個資用 fileSha256 一定退（決定⑤）");
    assert.ok(SC.checkAllow({ items: [{ rule, file: "src/a.png", sha256: H, fileSha256: H, reason: "截圖誤報" }], inline: [] }, RISKS).some((x) => /不准用整檔雜湊/.test(x)), rule + "：逐筆加整檔雜湊也退");
    assert.deepEqual(SC.checkAllow({ items: [{ rule, file: "src/a.png", sha256: H, reason: "截圖誤報逐筆" }], inline: [] }, RISKS), [], rule + "：圖片的個資逐筆 sha256 可以");
  }
  assert.ok(SC.checkAllow({ items: [{ rule: "local-path", file: "src/a.png", sha256: H, reason: "非個資" }], inline: [] }, RISKS).some((x) => /只能用 fileSha256/.test(x)), "非個資規則在圖片裡照舊只能用 fileSha256");
  assert.equal(SC.checkAllow({ items: [{ rule: "local-path", file: "src/a.js", fileSha256: H, reason: "檔頭是圖的 .js" }], inline: [] }, RISKS).length, 0, "第十輪③：非個資的中風險，fileSha256 不限圖片副檔名（執行時只對檔頭是圖的檔算數，見第十一輪①的反例）");
  assert.ok(SC.checkAllow({ items: [{ rule: "email", file: "src/a.js", fileSha256: H, reason: "檔頭是圖的 .js" }], inline: [] }, RISKS).some((x) => /不准用整檔雜湊/.test(x)), "個資規則的 fileSha256 一律退");
  assert.equal(SC.checkAllow({ items: [{ rule: "email", fileSha256: H, reason: "沒寫 file" }], inline: [] }, RISKS).length >= 1, true);
  assert.equal(SC.checkAllow({ items: [{ rule: "local-path", file: "src/a.png", fileSha256: "abc", reason: "雜湊太短" }], inline: [] }, RISKS).length, 1);
  assert.equal(SC.checkAllow({ items: [], inline: [{ sha256: H, reason: "沒寫 file" }] }, RISKS).length, 1, "inline 一定要寫 file（第四輪 M27）");
  assert.equal(SC.checkAllow({ items: [], inline: [{ file: "*.js", sha256: H, reason: "萬用字元" }] }, RISKS).length, 1);
});
test("第四輪①：檔頭是 BOM（FF FE／FE FF）、內容其實是 UTF-8、沒有 NUL 的檔，私鑰和金鑰照樣擋（main 版會擋）", () => {
  for (const [bom, f, body] of [[[0xff, 0xfe], "x.txt", "-----BEGIN " + "PRIVATE KEY-----\nabc\n"], [[0xfe, 0xff], "x.js", " k=" + KEY3 + "\n"], [[0xef, 0xbb, 0xbf], "y.js", " k=" + KEY3 + "\n"]]) {
    const r = scan(repo(({ put }) => put("source/" + f, Buffer.concat([Buffer.from(bom), Buffer.from(body)]))));
    assert.equal(r.status, 1, f + "\n" + r.stdout);
  }
});
test("第四輪②：圖裡解出來的文字（壓縮的 zTXt／iTXt、分段的 GIF 註解）帶行內標記 → 擋，不准登記放行", () => {
  const zlib = require("zlib"), crc = (b) => { let c, t = -1; for (const x of b) { c = (t ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t = (t >>> 8) ^ c } return (t ^ -1) >>> 0 };
  const chunk = (type, data) => { const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8;
  const MK = "oss-scan" + ":allow", line = "p=/Us" + "ers/zed.fake " + MK;   /* 中風險、認標記的規則（第五輪起高風險、第十二輪起個資都不受標記影響，用本機路徑才測得到這一條） */
  const png = (c) => Buffer.concat([SIG.png, chunk("IHDR", ihdr), c, chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]);
  const z = png(chunk("zTXt", Buffer.concat([Buffer.from("Comment\0\0"), zlib.deflateSync(Buffer.from(line))])));
  const it = png(chunk("iTXt", Buffer.concat([Buffer.from("Comment\0\x01\0\0\0"), zlib.deflateSync(Buffer.from(line))])));
  for (const [n, b] of [["z.png", z], ["i.png", it]]) {
    const r = scan(repo(({ put }) => put("source/" + n, b)));
    assert.equal(r.status, 1, n + "\n" + r.stdout); assert.match(r.stdout, /不准用行內標記/, n);
  }
});
test("第三輪②：oss-scan:<控制字元>allow 這種標記也要登記（找標記用 oss-scan 換過控制字元的文字）；登記之後才過", () => {
  for (const c of ["\x01", "\x0b", "\x0c", "\x1f", "\0", " \t "]) {
    const line = "u=https://ntfy" + ".sh/my-private-topic // oss-scan:" + c + "allow";   /* 中風險：標記只略過中、低風險（第五輪②） */
    const d = repo(({ put }) => put("source/m.js", "x\n" + line + "\n"));
    const r = scanA(d, []); assert.equal(r.status, 1, JSON.stringify(c) + "\n" + r.stdout); assert.match(r.stdout, /沒登記/);
    const O = require(OSS), all = SC.markerLines(O.textsOf(Buffer.from("x\n" + line + "\n")), O.MARK);
    assert.ok(all.length >= 1, "換過控制字元的那一種文字裡找得到標記");
    const reg = all.map((m) => ({ file: "source/m.js", sha256: m.sha256, reason: "測試用假頻道" }));
    /* textsOf 也放一份不換控制字元的原文（第五輪①）：標記裡夾的是空白類（\t、\v、\f）時那一份也算標記，登記全部就過；
       夾的是其他控制字元（\x01、\x1f、NUL）時原文那一份不算標記、那一行照掃，登記了也照擋（比較嚴） */
    assert.equal(scanA(d, [], reg).status, /^\s+$/.test(c) ? 0 : 1, "登記之後：" + JSON.stringify(c));
  }
});
test("第三輪③：UTF-16BE 奇數長度、沒有 BOM 以中文為主的 UTF-16LE／BE、UTF-32LE／BE 裡的金鑰與信箱都抓到", () => {
  const zh = "這是一段很長的中文說明，用來讓判斷式以為不是 UTF-16。".repeat(20);
  const enc = {
    "be-odd": (t) => Buffer.concat([Buffer.from(t, "utf16le").swap16(), Buffer.from([0x41])]),
    "le-zh": (t) => Buffer.from(zh + t + zh, "utf16le"),
    "be-zh": (t) => Buffer.from(zh + t + zh, "utf16le").swap16(),
    "le-odd-start": (t) => Buffer.concat([Buffer.from([0x41]), Buffer.from(zh + t, "utf16le")]),
    "u32le": (t) => { const b = Buffer.alloc(t.length * 4); [...t].forEach((ch, i) => b.writeUInt32LE(ch.codePointAt(0), i * 4)); return b },
    "u32be": (t) => { const b = Buffer.alloc(t.length * 4); [...t].forEach((ch, i) => b.writeUInt32BE(ch.codePointAt(0), i * 4)); return b },
  };
  const O = require(OSS);
  for (const [k, f] of Object.entries(enc)) {
    const d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-enc3-")); made.push(d);
    fs.writeFileSync(path.join(d, "k.txt"), f(" " + KEY3 + " ")); fs.writeFileSync(path.join(d, "m.txt"), f(" " + MAIL3 + " "));
    const rules = O.scan(d).findings.map((x) => x.file + " " + x.rule).sort();
    assert.deepEqual([...new Set(rules)], ["k.txt google-api-key", "m.txt email"], k);
  }
});
test("第三輪④：scan-changed 連 node_modules、.git 開頭以外的資料夾都掃（oss-scan --all）；平常全掃 source/ 才跳過 node_modules", () => {
  const r = scan(repo(({ put }) => put("source/node_modules/x/i.js", "k=" + KEY3 + "\n")));
  assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /node_modules\/x\/i\.js/);
  const O = require(OSS), d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-nm3-")); made.push(d);
  fs.mkdirSync(path.join(d, "node_modules")); fs.writeFileSync(path.join(d, "node_modules", "i.js"), KEY3);
  assert.equal(O.scan(d).findings.length, 0); assert.equal(O.scan(d, { all: true }).findings.length, 1);
});
test("第三輪⑤：圖裡解出來的文字不會蓋掉倉庫裡同名的 .meta.txt（蓋掉的話那個檔就沒掃到）", () => {
  /* 第十輪起圖裡的文字放在另一個資料夾掃，跟倉庫裡同名的檔不會撞在一起（下面是整合測試） */
  const zlib = require("zlib"), crc = (b) => { let c, t = -1; for (const x of b) { c = (t ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t = (t >>> 8) ^ c } return (t ^ -1) >>> 0 };
  const chunk = (type, data) => { const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8;
  const png = Buffer.concat([SIG.png, chunk("IHDR", ihdr), chunk("tEXt", Buffer.from("Comment\0hello")), chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]);
  const r = scan(repo(({ put }) => { put("source/p.png", png); put("source/p.png.meta.txt", "k=" + KEY3 + "\n") }));
  assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /Google／Gemini API 金鑰/, "倉庫裡同名的檔沒被圖裡解出來的文字蓋掉");
});
test("第三輪⑥：符號連結指向的路徑字串也掃（例如指到本機使用者資料夾）", () => {
  const d = repo(({ put }) => put("source/a.js", "改了\n"));
  fs.symlinkSync("/Us" + "ers/realperson/secret-dir/" + KEY3, path.join(d, "source", "lnk"));
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "add", "-A"], { cwd: d });
  execFileSync("git", ["-c", "user.name=t", "-c", "user.email=t@example.com", "commit", "-q", "-m", "lnk"], { cwd: d });
  const r = spawnSync(process.execPath, [SCAN, "HEAD~2", path.join(d, ".scan-tmp")], { cwd: d, encoding: "utf8", env: { ...process.env, OSS_SCAN: OSS } });
  assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /lnk/); assert.match(r.stdout, /Google／Gemini API 金鑰/);
});
test("第三輪⑦：放行清單的 match 要跟掃到的字一模一樣；只寫開頭的一段，後面換了別的密碼就不放行", () => {
  const O = require(OSS), d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m3-")); made.push(d);
  const PA = "pa" + "ss:", US = "us" + "er:";
  fs.writeFileSync(path.join(d, "net.js"), "c={" + US + '"xqapp",' + PA + '"xqapp-other-secret"}\n');
  const pa = (allow) => O.scan(d, { allow }).findings.find((f) => f.rule === "password-assign").allowed;
  assert.equal(pa([{ rule: "password-assign", match: PA + '"xqapp', reason: "只寫開頭" }]), null);
  assert.equal(pa([{ rule: "password-assign", match: PA + '"xqapp-other-secret"', reason: "完整的" }]), "完整的");
});

test("第四輪⑤：image-meta 的各個欄位都有反例——JPEG APP13 IPTC 聯絡（1C 02 76）、WebP XMP、PNG Raw profile app1、Owner／Artist 欄位", () => {
  const zlib = require("zlib"), crc = (b) => { let c, t = -1; for (const x of b) { c = (t ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t = (t >>> 8) ^ c } return (t ^ -1) >>> 0 };
  const chunk = (type, data) => { const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8;
  const png = (...c) => Buffer.concat([SIG.png, chunk("IHDR", ihdr), ...c, chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]);
  const seg = (m, d) => { const h = Buffer.from([0xff, m, 0, 0]); h.writeUInt16BE(d.length + 2, 2); return Buffer.concat([h, d]) };
  /* JPEG APP13：只有 1C 02 76（聯絡人）這一個 IPTC 欄位，內容是信箱 */
  const app13 = Buffer.concat([Buffer.from("Photoshop 3.0\x008BIM\x04\x04\0\0\0\0\0\x20", "latin1"), Buffer.from([0x1c, 0x02, 0x76, 0, MAIL3.length]), Buffer.from(MAIL3)]);
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xed, app13), seg(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0, 0xff, 0xd9])]);
  const J = IM.imageMeta(jpg); assert.ok(J, "JPEG 讀得懂"); assert.deepEqual(J.kinds, ["owner"], "IPTC 1C 02 76 算擁有者（M19）"); assert.ok(J.texts.join("").includes(MAIL3), "APP13 的文字交給規則掃（M1）");
  /* WebP XMP：信箱寫在 XMP 裡 */
  const x = Buffer.from("<x:xmpmeta><dc:description>" + MAIL3 + "</dc:description></x:xmpmeta>"), xl = Buffer.alloc(4); xl.writeUInt32LE(x.length);
  const body = Buffer.concat([Buffer.from("WEBP"), Buffer.from("XMP "), xl, x, Buffer.alloc(x.length & 1)]), rl = Buffer.alloc(4); rl.writeUInt32LE(body.length);
  const W = IM.imageMeta(Buffer.concat([Buffer.from("RIFF"), rl, body])); assert.ok(W && W.texts.join("").includes(MAIL3), "WebP XMP 的文字交給規則掃（M2）");
  /* PNG Raw profile type app1：十六進位的 EXIF，裡面有相機廠牌（0x010f） */
  const tif = Buffer.alloc(26); tif.write("II*\0", 0, "latin1"); tif.writeUInt32LE(8, 4); tif.writeUInt16LE(1, 8);
  tif.writeUInt16LE(0x010f, 10); tif.writeUInt16LE(2, 12); tif.writeUInt32LE(4, 14); tif.write("Cam\0", 18, "latin1"); tif.writeUInt32LE(0, 22);
  const hex = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tif]).toString("hex");
  const R = IM.imageMeta(png(chunk("tEXt", Buffer.from("Raw profile type app1\0\napp1\n      " + (hex.length / 2) + "\n" + hex + "\n", "latin1"))));
  assert.deepEqual(R.kinds, ["camera"], "Raw profile type app1 要解開當 EXIF 看（M25）");
  for (const k of ["Owner", "Artist", "Author", "Copyright"]) assert.deepEqual(IM.imageMeta(png(chunk("tEXt", Buffer.from(k + "\0某人", "utf8")))).kinds, ["owner"], k + " 算擁有者（M26）");
});

/* ---- PR #68 第五輪審查（iMac Claude 2） ---- */
test("第五輪①：網址帳密裡夾控制字元（\\x1f、ANSI 碼 \\x1b[0m）照擋（main 版會擋，換成空白會把規則切斷）", () => {
  const AT = "@";
  for (const u of ["bob:hun\x1fter22" + AT + "db.example.org/x", "post" + "gres://app:pa\x1b[0mss99" + AT + "10.1.2.3:5432/db"]) {
    const r = scan(repo(({ put }) => put("source/c.js", "const u = \"" + (u.includes("://") ? "" : "https://") + u + "\";\n")));
    assert.equal(r.status, 1, JSON.stringify(u) + "\n" + r.stdout); assert.match(r.stdout, /網址裡帶帳密/);
  }
});
test("第五輪②：行內標記登記之後，同一行的高風險、本機已知機密照擋；中風險才略過", () => {
  const O = require(OSS), d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m5-")); made.push(d);
  const AK = "AKIA" + "Q".repeat(16), MK = "oss-scan" + ":allow";
  fs.writeFileSync(path.join(d, "a.js"), "k=" + AK + " // " + MK + "\nn=https://ntfy" + ".sh/abc-private // " + MK + "\ns=Known-Secret-Value-1234 // " + MK + "\n");
  const R = O.scan(d, { known: [{ label: "測試", value: "Known-Secret-Value-1234" }] }), rules = R.findings.map((f) => f.rule).sort();
  assert.deepEqual(rules, ["aws-key", "known-secret"], "高風險、已知機密照報；ntfy（中風險）略過");
  const line = "k=" + AK + " // " + MK, dd = repo(({ put }) => put("source/a.js", line + "\n"));
  assert.equal(scanA(dd, [], [{ file: "source/a.js", sha256: SC.lineSha(line), reason: "登記也沒用" }]).status, 1, "登記了照擋");
});
test("第五輪③：PNG 的 iCCP（壓縮的 ICC）解開掃；IEND 之後的 zTXt、eXIf GPS 照看；區塊長度超出檔案＝讀不懂", () => {
  const zlib = require("zlib"), crc = (b) => { let c, t = -1; for (const x of b) { c = (t ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t = (t >>> 8) ^ c } return (t ^ -1) >>> 0 };
  const chunk = (type, data) => { const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8;
  const head = Buffer.concat([SIG.png, chunk("IHDR", ihdr)]), tail = Buffer.concat([chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]);
  const icc = IM.imageMeta(Buffer.concat([head, chunk("iCCP", Buffer.concat([Buffer.from("icc\0\0"), zlib.deflateSync(Buffer.from("desc " + MAIL3))])), tail]));
  assert.ok(icc.texts.join(" ").includes(MAIL3), "iCCP 解開後的文字交給規則");
  const after = IM.imageMeta(Buffer.concat([head, tail, chunk("zTXt", Buffer.concat([Buffer.from("Comment\0\0"), zlib.deflateSync(Buffer.from(MAIL3))]))]));
  assert.ok(after.texts.join(" ").includes(MAIL3), "IEND 之後的 zTXt 也解");
  const tif = Buffer.alloc(26); tif.write("II*\0", 0, "latin1"); tif.writeUInt32LE(8, 4); tif.writeUInt16LE(1, 8); tif.writeUInt16LE(0x8825, 10); tif.writeUInt16LE(4, 12); tif.writeUInt32LE(1, 14); tif.writeUInt32LE(26, 18); tif.writeUInt32LE(0, 22);
  const gps = Buffer.concat([tif, Buffer.from([1, 0, 2, 0, 2, 0, 2, 0, 0, 0, 0x4e, 0, 0, 0, 0, 0, 0, 0])]);
  assert.deepEqual(IM.imageMeta(Buffer.concat([head, chunk("eXIf", gps), tail])).kinds, ["gps"], "樣本本身要認得出 GPS");
  assert.deepEqual(IM.imageMeta(Buffer.concat([head, tail, chunk("eXIf", gps)])).kinds, ["gps"], "IEND 之後的 eXIf GPS 照看");
  const big = Buffer.concat([head, tail]); const cut = Buffer.concat([head, Buffer.from([0, 0, 0x10, 0]), Buffer.from("tEXt"), Buffer.from("x\0y")]);
  assert.ok(IM.imageMeta(big)); assert.equal(IM.imageMeta(cut), null, "區塊長度超出檔案＝讀不懂");
});
test("第五輪④：GIF 21 01（純文字）、21 FF（應用程式）擴充的子區塊接回來，切開放的金鑰抓得到", () => {
  const sub = (s, n) => { const out = []; for (let i = 0; i < s.length; i += n) { const p = Buffer.from(s.slice(i, i + n), "latin1"); out.push(Buffer.from([p.length]), p) } out.push(Buffer.from([0])); return Buffer.concat(out) };
  for (const lab of [0x01, 0xff, 0xfe]) {
    const g = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(7), Buffer.from([0x21, lab]), sub(" k=" + KEY3 + " ", 5), Buffer.from([0x3b])]);
    const m = IM.imageMeta(g); assert.ok(m && m.texts.join("").includes(KEY3), "21 " + lab.toString(16) + " 的子區塊接回來");
    const r = scan(repo(({ put }) => put("source/g.gif", g)));
    assert.equal(r.status, 1, lab.toString(16) + "\n" + r.stdout); assert.match(r.stdout, /Google／Gemini API 金鑰/);
  }
});
test("第五輪建議：放行清單的個資規則一定要寫 file、理由欄不准寫個資、rule 用 Object.hasOwn 判斷；CI 紀錄印原文時遮罩", () => {
  const H = "a".repeat(64);
  assert.equal(SC.checkAllow({ items: [{ rule: "email", sha256: H, reason: "沒寫 file" }], inline: [] }, RISKS).length, 1);
  assert.equal(SC.checkAllow({ items: [{ rule: "local-path", file: "a/b.js", match: "/ho" + "me/xyz", reason: "聯絡 " + MAIL3 }], inline: [] }, RISKS).length, 1);
  assert.equal(SC.checkAllow({ items: [], inline: [{ file: "a.js", sha256: H, reason: "電話 09" + "12345678" }] }, RISKS).length, 1);
  assert.ok(SC.checkAllow({ items: [{ rule: "__proto__", file: "a.js", match: "abcdef", reason: "原型鏈" }], inline: [] }, RISKS).some((x) => /不是 oss-scan 的規則/.test(x)));
  const O = require(OSS), t = SC.maskText("k=" + KEY3 + " m=" + MAIL3, O.RULES);
  assert.ok(!t.includes(KEY3) && !t.includes(MAIL3), t);
});

/* ---- PR #68 第六輪審查（iMac Claude 2） ---- */
test("第六輪①：CI 紀錄（scan-changed 的輸出）不印出金鑰與信箱原文——標記行、沒登記的全文、圖片標記、.gitattributes 都先遮罩再切長度", () => {
  const MK = "oss-scan" + ":allow", AK = "AKIA" + "Q".repeat(16), pad = "x".repeat(142);   /* 金鑰從第 143 字開始：切成 160 字時剩 17 字，先切再遮罩就會漏 */
  const r = scan(repo(({ put }) => {
    put("source/k.js", "k = \"" + AK + "\"; // " + MK + "\n" + "m = \"" + MAIL3 + "\"; // " + MK + "\n" + pad + " " + AK + " // " + MK + "\n");
    put("source/.gitattributes", "*.js filter=x " + MAIL3 + "\n");
  }));
  assert.equal(r.status, 1, r.stdout);
  for (const secret of [AK, MAIL3, AK.slice(0, 12)]) assert.ok(!r.stdout.includes(secret), "輸出裡不能有：" + secret.slice(0, 6) + "…\n" + r.stdout);
});
test("第六輪②：行內標記放行不跨行——比對到的字跨到下一行時，每一行都要有標記才略過", () => {
  const O = require(OSS), MK = "oss-scan" + ":allow", d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m6-")); made.push(d);
  const PW = "pass" + "word", BR = "Bear" + "er";
  /* 標記放在第一行開頭的註解裡，比對從第一行開始、\s 吃掉換行後把第二行的值也吃進來 */
  fs.writeFileSync(path.join(d, "a.js"), "/* " + MK + " */ c = { " + PW + ":\n  \"S3cretValue-Real-1\" }\n" + "/* " + MK + " */ h = \"" + BR + "\n" + "abcdefghijklmnopqrstuvwxyz012345\"\n");
  const R = O.scan(d).findings.map((f) => f.rule).sort();
  assert.ok(R.includes("password-assign") && R.includes("bearer"), "機密放在下一行要抓到：" + R.join(","));
  fs.writeFileSync(path.join(d, "b.js"), "/* " + MK + " */ c = { " + PW + ":\n  \"S3cretValue-Real-1\" } // " + MK + "\n");
  assert.ok(!O.scan(d).findings.some((f) => f.file === "b.js" && f.rule === "password-assign"), "每一行都有標記才略過");
});
test("第六輪③：檔頭是圖片的檔不准用 inline 放行（PNG 私有區塊 prVt、GIF 原始位元組裡放標記＋信箱）", () => {
  const zlib = require("zlib"), crc = (b) => { let c, t = -1; for (const x of b) { c = (t ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t = (t >>> 8) ^ c } return (t ^ -1) >>> 0 };
  const chunk = (type, data) => { const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8;
  const MK = "oss-scan" + ":allow", line = "\nm=" + MAIL3 + " " + MK + "\n";
  const png = Buffer.concat([SIG.png, chunk("IHDR", ihdr), chunk("prVt", Buffer.from(line)), chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]);
  const gif = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(7), Buffer.from(line), Buffer.from([0x3b])]);
  const O = require(OSS);
  for (const [n, b] of [["p.png", png], ["g.gif", gif]]) {
    const d = repo(({ put }) => put("source/" + n, b));
    const reg = SC.markerLines(O.textsOf(b), O.MARK).map((m) => ({ file: "source/" + n, sha256: m.sha256, reason: "想登記放行" }));
    const r = scanA(d, [], reg); assert.equal(r.status, 1, n + "\n" + r.stdout); assert.match(r.stdout, /不准用行內標記/, n);
    const dd = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m6i-")); made.push(dd); fs.writeFileSync(path.join(dd, n), b);
    assert.ok(O.scan(dd).findings.some((f) => f.rule === "email"), "oss-scan 對圖片不認標記：" + n);
  }
});
test("第六輪④：PNG eXIf 開頭帶 Exif\\0\\0 時 GPS 也認得出來", () => {
  const zlib = require("zlib"), crc = (b) => { let c, t = -1; for (const x of b) { c = (t ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t = (t >>> 8) ^ c } return (t ^ -1) >>> 0 };
  const chunk = (type, data) => { const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8;
  const tif = Buffer.alloc(26); tif.write("II*\0", 0, "latin1"); tif.writeUInt32LE(8, 4); tif.writeUInt16LE(1, 8); tif.writeUInt16LE(0x8825, 10); tif.writeUInt16LE(4, 12); tif.writeUInt32LE(1, 14); tif.writeUInt32LE(26, 18); tif.writeUInt32LE(0, 22);
  const gps = Buffer.concat([tif, Buffer.from([1, 0, 2, 0, 2, 0, 2, 0, 0, 0, 0x4e, 0, 0, 0, 0, 0, 0, 0])]);
  const png = Buffer.concat([SIG.png, chunk("IHDR", ihdr), chunk("eXIf", Buffer.concat([Buffer.from("Exif\0\0", "latin1"), gps])), chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]);
  assert.deepEqual(IM.imageMeta(png).kinds, ["gps"]);
});
test("第六輪⑤：子資料夾的 .gitattributes 加 working-tree-encoding 或 filter= 也擋", () => {
  for (const line of ["*.js working-tree-encoding=UTF-16\n", "*.txt filter=lfs\n"]) {
    const r = scan(repo(({ put }) => put("source/sub/dir/.gitattributes", line)));
    assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /source\/sub\/dir\/\.gitattributes:1/);
  }
});

/* ---- PR #68 第七輪審查（iMac Claude 2） ---- */
test("第七輪⑤：標記行、圖片文字一律不印內容——各種解碼都遮不到的寫法（信箱中間夾 NUL）也不會出現在輸出裡", () => {
  const MK = "oss-scan" + ":allow", AT = "@";
  /* 第十二輪②起個資規則不認標記，這裡改用本機路徑（中風險、認標記）測「標記行不印內容」 */
  const r = scan(repo(({ put }) => put("source/n.js", Buffer.from("x\ncontact /Us" + "ers/zed.fake\0mail.tw // " + MK + "\n", "latin1"))));
  for (const leak of ["zed.fake", "fake\0mail", "fake mail.tw", "fakemail.tw"]) assert.ok(!r.stdout.includes(leak), "輸出裡不能有：" + JSON.stringify(leak) + "\n" + r.stdout);
  assert.match(r.stdout, /n\.js:2 {2}（內容不印：/);
});
test("第七輪⑥：倉庫裡每個檔用空的基準整倉掃，沒有未放行的高、中風險（下一個改到這些檔的 PR 不會被誤擋）", () => {
  const O = require(OSS), root = path.join(__dirname, "..", ".."), L = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "oss-allow.json"), "utf8"));
  const R = O.scan(root, { allow: L.items }), live = R.findings.filter((f) => !f.allowed && f.risk !== "low");
  assert.deepEqual(live.map((f) => f.file + ":" + f.line + " " + f.rule), []);
});
test("第七輪①：ICO／CUR、PSD、JPEG XL、JPEG 2000 也算圖片——讀不懂就擋、不准用行內標記放行", () => {
  const MK = "oss-scan" + ":allow", body = Buffer.from("\nm=" + MAIL3 + " " + MK + "\n");
  const heads = { ico: ICOH(16 + 40), cur: ICOH(16 + 40, true), psd: Buffer.from("8BPS\0\x01", "latin1"), jxl: Buffer.from([0xff, 0x0a]), jxlbox: Buffer.concat([Buffer.from([0, 0, 0, 0x0c]), Buffer.from("JXL \r\n\x87\n", "latin1")]), jp2: Buffer.concat([Buffer.from([0, 0, 0, 0x0c]), Buffer.from("jP  \r\n\x87\n", "latin1")]) };
  const O = require(OSS);
  for (const [k, h] of Object.entries(heads)) {
    const b = Buffer.concat([h, Buffer.alloc(16), body]);
    assert.ok(IM.sniff(b), k + " 要認得是圖片"); assert.equal(IM.imageMeta(b), null, k + " 讀不懂");
    assert.ok(O.IMG_HEAD(b), k + "：oss-scan 也當圖片（不認標記）");
    const r = scan(repo(({ put }) => put("source/x." + k, b)));
    assert.equal(r.status, 1, k + "\n" + r.stdout); assert.match(r.stdout, /讀不懂/, k);
  }
});
test("第七輪②：JPEG 第一個 SOS 之後、EOI 之後的 Exif GPS 也認得出來（整個檔找 Exif／XMP）", () => {
  const seg = (m, d) => { const h = Buffer.from([0xff, m, 0, 0]); h.writeUInt16BE(d.length + 2, 2); return Buffer.concat([h, d]) };
  const tif = Buffer.alloc(26); tif.write("II*\0", 0, "latin1"); tif.writeUInt32LE(8, 4); tif.writeUInt16LE(1, 8); tif.writeUInt16LE(0x8825, 10); tif.writeUInt16LE(4, 12); tif.writeUInt32LE(1, 14); tif.writeUInt32LE(26, 18); tif.writeUInt32LE(0, 22);
  const gps = Buffer.concat([Buffer.from("Exif\0\0", "latin1"), tif, Buffer.from([1, 0, 2, 0, 2, 0, 2, 0, 0, 0, 0x4e, 0, 0, 0, 0, 0, 0, 0])]);
  const base = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0, 0])]);
  assert.deepEqual(IM.imageMeta(Buffer.concat([base, seg(0xe1, gps), seg(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0xff, 0xd9])])).kinds, ["gps"], "兩次掃描之間");
  assert.deepEqual(IM.imageMeta(Buffer.concat([base, Buffer.from([0xff, 0xd9]), seg(0xe1, gps)])).kinds, ["gps"], "EOI 之後");
  const x = Buffer.from("<x:xmpmeta><exif:GPSLatitude>25,1N</exif:GPSLatitude></x:xmpmeta>");
  assert.deepEqual(IM.imageMeta(Buffer.concat([base, Buffer.from([0xff, 0xd9]), x])).kinds, ["gps"], "EOI 之後的 XMP");
});
test("第七輪③：WebP 區塊長度超出檔案＝讀不懂", () => {
  const x = Buffer.from("VP8L"), l = Buffer.alloc(4); l.writeUInt32LE(0x10000);
  const body = Buffer.concat([Buffer.from("WEBP"), x, l, Buffer.alloc(8)]), rl = Buffer.alloc(4); rl.writeUInt32LE(body.length);
  assert.equal(IM.imageMeta(Buffer.concat([Buffer.from("RIFF"), rl, body])), null);
});
test("第七輪④：PNG zTXt 壓縮資料不完整時，解得出來的部分照樣交給規則（Z_SYNC_FLUSH）", () => {
  const zlib = require("zlib"), crc = (b) => { let c, t = -1; for (const x of b) { c = (t ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t = (t >>> 8) ^ c } return (t ^ -1) >>> 0 };
  const chunk = (type, data) => { const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8;
  const z = zlib.deflateSync(Buffer.from("note " + MAIL3 + " " + "y".repeat(400))), cut = z.subarray(0, z.length - 6);
  const png = Buffer.concat([SIG.png, chunk("IHDR", ihdr), chunk("zTXt", Buffer.concat([Buffer.from("Comment\0\0"), cut])), chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]);
  assert.ok(IM.imageMeta(png).texts.join(" ").includes(MAIL3));
});

/* ---- PR #68 第八輪審查（iMac Claude 2） ---- */
const PNGK = (() => { const zlib = require("zlib"), crc = (b) => { let c, t = -1; for (const x of b) { c = (t ^ x) & 255; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t = (t >>> 8) ^ c } return (t ^ -1) >>> 0 };
  const chunk = (type, data) => { const len = Buffer.alloc(4), td = Buffer.concat([Buffer.from(type), data]), c = Buffer.alloc(4); len.writeUInt32BE(data.length); c.writeUInt32BE(crc(td)); return Buffer.concat([len, td, c]) };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(1, 0); ihdr.writeUInt32BE(1, 4); ihdr[8] = 8;
  return { zlib, chunk, png: (...c) => Buffer.concat([SIG.png, chunk("IHDR", ihdr), ...c, chunk("IDAT", zlib.deflateSync(Buffer.from([0, 0]))), chunk("IEND", Buffer.alloc(0))]) } })();
test("第八輪①：壓縮資料壞掉（Adler 錯、FCHECK 錯）的 zTXt／iTXt／iCCP 不當成乾淨的圖——讀不懂＝擋", () => {
  const { zlib, chunk, png } = PNGK, z = zlib.deflateSync(Buffer.from("note " + MAIL3));
  const badAdler = Buffer.from(z); badAdler[badAdler.length - 1] ^= 0xff;
  const badHead = Buffer.from(z); badHead[1] ^= 0x01;
  for (const [n, d] of [["Adler", badAdler], ["FCHECK", badHead]]) {
    for (const c of [chunk("zTXt", Buffer.concat([Buffer.from("Comment\0\0"), d])), chunk("iTXt", Buffer.concat([Buffer.from("Comment\0\x01\0\0\0"), d])), chunk("iCCP", Buffer.concat([Buffer.from("icc\0\0"), d]))])
      assert.equal(IM.imageMeta(png(c)), null, n + " " + c.toString("latin1", 4, 8));
  }
  const r = scan(repo(({ put }) => put("source/z.png", png(chunk("zTXt", Buffer.concat([Buffer.from("Comment\0\0"), badAdler]))))));
  assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /讀不懂/);
});
test("第八輪②：iCCP 的 mluc（UTF-16BE）描述裡的信箱照樣抓到（另留一份原文給「拿掉 NUL」的解碼）", () => {
  const { zlib, chunk, png } = PNGK, desc = Buffer.from(" " + MAIL3 + " ", "utf16le").swap16();
  const icc = Buffer.concat([Buffer.alloc(128), Buffer.from("mluc"), Buffer.alloc(16), desc]);
  const p = png(chunk("iCCP", Buffer.concat([Buffer.from("icc\0\0"), zlib.deflateSync(icc)])));
  const r = scan(repo(({ put }) => put("source/c.png", p)));
  assert.equal(r.status, 1, r.stdout); assert.match(r.stdout, /電子郵件地址/);
});
test("第八輪③：沒有 Exif 開頭、直接接上的 TIFF（BMP 後接 TIFF、JPEG／GIF 後接 PNG eXIf）的 GPS 也認得出來", () => {
  const tif = Buffer.alloc(26); tif.write("II*\0", 0, "latin1"); tif.writeUInt32LE(8, 4); tif.writeUInt16LE(1, 8); tif.writeUInt16LE(0x8825, 10); tif.writeUInt16LE(4, 12); tif.writeUInt32LE(1, 14); tif.writeUInt32LE(26, 18); tif.writeUInt32LE(0, 22);
  const gps = Buffer.concat([tif, Buffer.from([1, 0, 2, 0, 2, 0, 2, 0, 0, 0, 0x4e, 0, 0, 0, 0, 0, 0, 0])]);
  const bmp = Buffer.concat([BMPH(6 + gps.length), Buffer.alloc(6)]);   /* 第十二輪①：BMP 檔頭的檔案大小要算到 TIFF 結尾 */
  const seg = (m, d) => { const h = Buffer.from([0xff, m, 0, 0]); h.writeUInt16BE(d.length + 2, 2); return Buffer.concat([h, d]) };
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0, 0, 0xff, 0xd9])]);
  const { chunk } = PNGK, gif = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(7), Buffer.from([0x3b])]);
  for (const [n, b] of [["BMP＋TIFF", Buffer.concat([bmp, gps])], ["JPEG＋PNG eXIf", Buffer.concat([jpg, chunk("eXIf", gps)])], ["GIF＋PNG eXIf", Buffer.concat([gif, chunk("eXIf", gps)])]])
    assert.deepEqual((IM.imageMeta(b) || {}).kinds, ["gps"], n);
});

/* ---- PR #68 第九輪審查（iMac Claude 2） ---- */
test("第九輪③：正常的檔不誤擋——CgBI（raw deflate）、IEND 後面殘留舊尾巴的 PNG 讀得懂；開頭剛好是 BM 的文字檔、00 00 01 00 開頭的資料檔不算圖片", () => {
  const { zlib, chunk, png } = PNGK;
  const cgbi = png(chunk("CgBI", Buffer.from([0x50, 0, 0x20, 2])), chunk("iCCP", Buffer.concat([Buffer.from("icc\0\0"), zlib.deflateRawSync(Buffer.from("desc ok"))])));
  assert.ok(IM.imageMeta(cgbi), "CgBI 的 raw deflate 讀得懂");
  const trail = Buffer.concat([png(), Buffer.from([0, 0, 0x40, 0]), Buffer.from("tEXtold-tail")]);
  assert.ok(IM.imageMeta(trail), "IEND 之後殘留的舊尾巴不算讀不懂");
  const notes = Buffer.from("BMW 車主說明：這是一般文字檔，開頭剛好是 BM。\n".repeat(3));
  const table = Buffer.concat([Buffer.from([0, 0, 1, 0, 0x34, 0x12]), Buffer.from("資料表 ".repeat(10))]);
  const O = require(OSS);
  for (const [n, b] of [["BMnotes.md", notes], ["table.bin", table]]) { assert.equal(IM.sniff(b), null, n); assert.ok(!O.IMG_HEAD(b), n + "：oss-scan 也不當圖片") }
  const r = scan(repo(({ put }) => { put("source/BMnotes.md", notes); put("source/table.bin", table) }));
  assert.equal(r.status, 0, r.stdout);
});
test("第九輪③：讀不懂的圖有放行的路——rule image-unreadable＋file＋整張圖的 fileSha256；圖一改就不放行", () => {
  const b = Buffer.concat([ICOH(64), Buffer.alloc(64)]), h = require("crypto").createHash("sha256").update(b).digest("hex");
  assert.equal(IM.imageMeta(b), null, "ICO 讀不懂");
  const d = repo(({ put }) => put("source/a.ico", b));
  assert.equal(scanA(d, [{ rule: SC.UNREAD, file: "source/a.ico", fileSha256: h, reason: "舊工具留下的圖示" }]).status, 0, "登記後放行");
  assert.equal(scanA(d, [{ rule: SC.UNREAD, file: "source/a.ico", fileSha256: "b".repeat(64), reason: "雜湊不對" }]).status, 1, "雜湊不對照擋");
  assert.equal(scanA(d, [{ rule: SC.UNREAD, file: "source/a.ico", reason: "沒寫雜湊" }]).status, 2, "沒寫 fileSha256＝清單格式錯");
});
test("第九輪①：圖片只認 fileSha256——對圖片只寫 {rule, file} 的放行不收；.meta 的放行要對到原圖的雜湊，原圖改了就不放行", () => {
  assert.equal(SC.checkAllow({ items: [{ rule: "local-path", file: "src/a.png", match: "/ho" + "me/xyz", reason: "圖片不寫雜湊" }], inline: [] }, RISKS).length, 1);
  const O = require(OSS), d = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m9-")); made.push(d);
  fs.writeFileSync(path.join(d, "a.png"), Buffer.concat([SIG.png, Buffer.from("\0 n=https://ntfy" + ".sh/abc-private \0")]));
  assert.equal(O.scan(d, { allow: [{ rule: "ntfy-topic", file: "a.png", reason: "沒寫雜湊" }] }).findings.find((f) => f.rule === "ntfy-topic").allowed, null, "oss-scan：圖片沒寫 fileSha256 的放行不算數");
  const { zlib, chunk, png } = PNGK, AT = "@";
  /* 第十三輪①起個資不能靠整檔雜湊放行圖裡的文字，這裡用非個資的中風險（ntfy 頻道）測 .meta 的對應 */
  const NT = "https://ntfy" + ".sh/abc-private";
  const p1 = png(chunk("tEXt", Buffer.from("Comment\0note " + NT)));
  const h1 = require("crypto").createHash("sha256").update(p1).digest("hex");
  const allow = [{ rule: "ntfy-topic", file: "source/p.png", fileSha256: h1, reason: "截圖誤報" }];
  assert.equal(scanA(repo(({ put }) => put("source/p.png", p1)), allow).status, 0, "圖和 .meta 都對到原圖雜湊就放行");
  const p2 = png(chunk("tEXt", Buffer.from("Comment\0changed " + NT + "2")));
  assert.equal(scanA(repo(({ put }) => put("source/p.png", p2)), allow).status, 1, "原圖改了，.meta 的放行也失效");
  const p3 = png(chunk("tEXt", Buffer.from("Comment\0changed " + MAIL3)));
  assert.equal(scanA(repo(({ put }) => put("source/p.png", p3)), [{ rule: "email", file: "source/p.png.meta.txt", sha256: require("crypto").createHash("sha256").update(MAIL3).digest("hex"), reason: "直接寫 meta 檔名" }]).status, 1, "清單直接寫 .meta 檔名不算數");
});
test("第九輪②：行內標記的登記要檔名和那一行的雜湊都對（只比檔名的改壞會紅）", () => {
  const MK = "oss-scan" + ":allow", line = "u=https://ntfy" + ".sh/abc-private // " + MK, d = repo(({ put }) => put("source/m.js", "x\n" + line + "\n"));
  assert.equal(scanA(d, [], [{ file: "source/m.js", sha256: SC.lineSha(line), reason: "對的登記" }]).status, 0);
  assert.equal(scanA(d, [], [{ file: "source/m.js", sha256: "c".repeat(64), reason: "雜湊不對" }]).status, 1, "檔名對、雜湊不對照擋");
  assert.equal(scanA(d, [], [{ file: "source/other.js", sha256: SC.lineSha(line), reason: "檔名不對" }]).status, 1, "雜湊對、檔名不對照擋");
});

/* ---- PR #68 第十輪審查（iMac Claude 2） ---- */
const BEARER = "Bear" + "er " + "Q".repeat(32);
const ztxtPng = (text) => { const { zlib, chunk, png } = PNGK; return png(chunk("zTXt", Buffer.concat([Buffer.from("Comment\0\0"), zlib.deflateSync(Buffer.from(text))]))) };
test("第十輪①：沒寫 file、只寫 rule＋match 的放行項目碰不到圖裡的文字（zTXt 壓縮的 Bearer、信箱照擋）", () => {
  const p = ztxtPng("auth " + BEARER), d = repo(({ put }) => put("source/z.png", p));
  assert.equal(scanA(d, [{ rule: "bearer", match: BEARER, reason: "只寫規則和字" }]).status, 1, "rule＋match 不能放行圖裡的文字");
  const h = require("crypto").createHash("sha256").update(p).digest("hex");
  assert.equal(scanA(d, [{ rule: "bearer", file: "source/z.png", fileSha256: h, reason: "整張圖雜湊對得上" }]).status, 0, "對到原圖雜湊才放行");
  assert.equal(scanA(d, [{ rule: "bearer", file: "source/z.png", fileSha256: "d".repeat(64), reason: "雜湊不對" }]).status, 1, "雜湊不對照擋（M3）");
  const mh = require("crypto").createHash("sha256").update(MAIL3).digest("hex"), q = ztxtPng("note " + MAIL3), dq = repo(({ put }) => put("source/q.png", q));
  assert.equal(scanA(dq, [{ rule: "email", file: "source/q.png.meta.txt", sha256: mh, reason: "直接寫 meta 檔名" }]).status, 1, "直接寫 .meta 檔名不算數（M15）");
});
test("第十輪②④：image-meta 的 sniff 和 oss-scan 的 IMG_HEAD 是同一段程式、對每個樣本結果相同；HEIC 也算圖片（不認行內標記）；長得像檔頭的文字檔不算圖片", () => {
  const O = require(OSS), src = (f, fn = "imgFormat") => { const t = fs.readFileSync(f, "utf8"), i = t.indexOf("function " + fn + "("); assert.ok(i >= 0, f + " 找不到 " + fn); return t.slice(i, t.indexOf("\n}\n", i)) };
  for (const fn of ["imgFormat", "isBmp", "isIco"]) assert.equal(src(path.join(__dirname, "image-meta.cjs"), fn), src(OSS, fn), "兩邊的 " + fn + " 要逐字相同（isBmp、isIco：第十四輪審查②）");
  const ftyp = (brand, n = 24) => { const b = Buffer.alloc(n); b.writeUInt32BE(n, 0); b.write("ftyp" + brand + "\0\0\0\0mif1" + brand, 4, "latin1"); return b };
  const texts = { jxl: "The JXL format is described here.\n", ftyp: "### ftyp box: heic and avif notes\n", riff: "RIFF1234WEBP notes about webp.\n", psd: "8BPS is the photoshop magic.\n", png: "\x89PNG is the png magic\n" };
  for (const [k, t] of Object.entries(texts)) { const b = Buffer.from(t, "latin1"); assert.equal(IM.sniff(b), null, k); assert.equal(O.IMG_HEAD(b), false, k) }
  const r = scan(repo(({ put }) => { for (const [k, t] of Object.entries(texts)) put("source/" + k + ".md", Buffer.from(t, "latin1")) }));
  assert.equal(r.status, 0, "長得像檔頭的文字檔不擋（main 版也是過的）\n" + r.stdout);
  const heic = Buffer.concat([ftyp("heic"), Buffer.from("\nm=" + MAIL3 + " " + "oss-scan" + ":allow\n")]);
  assert.equal(IM.sniff(heic), "heif"); assert.ok(O.IMG_HEAD(heic), "HEIC 兩邊都當圖片");
  const dd = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m10-")); made.push(dd); fs.writeFileSync(path.join(dd, "a.heic"), heic);
  assert.ok(O.scan(dd).findings.some((f) => f.rule === "email"), "HEIC 不認行內標記");
  for (const b of [ftyp("heic"), ftyp("avif"), Buffer.concat([ICOH(40), Buffer.alloc(40)]), Buffer.concat([BMPH(4), Buffer.alloc(4)]), SIG.png, Buffer.concat([SIG.gif, Buffer.alloc(8)]), heic])
    assert.equal(!!IM.sniff(b), O.IMG_HEAD(b), "兩邊結果相同：" + IM.sniff(b));
});
test("第十輪⑤：ICO 的目錄要真的落在檔內（張數、大小、位移），只有 00 00 01 00 開頭不算（M20）", () => {
  const ok = Buffer.concat([ICOH(40), Buffer.alloc(40)]); assert.equal(IM.sniff(ok), "ico");
  const bad = [Buffer.concat([ICOH(400), Buffer.alloc(40)]), (() => { const h = ICOH(40); h.writeUInt32LE(2, 18); return Buffer.concat([h, Buffer.alloc(40)]) })(), (() => { const h = ICOH(40); h.writeUInt16LE(0, 4); return Buffer.concat([h, Buffer.alloc(40)]) })()];
  for (const b of bad) { assert.equal(IM.sniff(b), null); assert.equal(require(OSS).IMG_HEAD(b), false) }
});
test("第十輪③：檔頭是圖、副檔名不是圖的檔，中風險可以用整個檔的 fileSha256 放行", () => {
  const b = Buffer.concat([PNGK.png(), Buffer.from("\0 m=/Us" + "ers/zed.fake \0")]), h = require("crypto").createHash("sha256").update(b).digest("hex");   /* 合法的 PNG，檔尾多接一段（第十二輪①起個資不能用整檔雜湊放 .bin，改用本機路徑） */
  const d = repo(({ put }) => put("source/thumb.bin", b));
  assert.equal(scanA(d, []).status, 1);
  assert.equal(scanA(d, [{ rule: "local-path", file: "source/thumb.bin", fileSha256: h, reason: "縮圖快取檔" }]).status, 0);
  const b2 = Buffer.concat([PNGK.png(), Buffer.from("\0 m=" + MAIL3 + " \0")]), h2 = require("crypto").createHash("sha256").update(b2).digest("hex");
  const d2 = repo(({ put }) => put("source/thumb.bin", b2));
  assert.notEqual(scanA(d2, [{ rule: "email", file: "source/thumb.bin", fileSha256: h2, reason: "縮圖快取檔" }]).status, 0, "第十二輪①：個資不能用整檔雜湊放行副檔名不是圖的檔");
});

/* ---- PR #68 第十一輪審查（iMac Claude 2） ---- */
test("第十一輪①：純文字檔寫了 fileSha256 也不放行（只對檔頭是圖的檔算數）", () => {
  const t = Buffer.from("聯絡 " + MAIL3 + "\n"), h = require("crypto").createHash("sha256").update(t).digest("hex");
  const d = repo(({ put }) => put("source/notes.txt", t));
  assert.notEqual(scanA(d, [{ rule: "email", file: "source/notes.txt", fileSha256: h, reason: "整檔雜湊" }]).status, 0, "純文字檔：fileSha256 不算數（第十二輪起清單格式就退）");
  const t2 = Buffer.from("路徑 /Us" + "ers/zed.fake\n"), h2 = require("crypto").createHash("sha256").update(t2).digest("hex"), d2 = repo(({ put }) => put("source/notes.txt", t2));
  assert.equal(scanA(d2, [{ rule: "local-path", file: "source/notes.txt", fileSha256: h2, reason: "整檔雜湊" }]).status, 1, "純文字檔：非個資規則（本機路徑）的 fileSha256 也不算數");
  const d3 = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m11b-")); made.push(d3); fs.writeFileSync(path.join(d3, "n.txt"), t2);
  assert.equal(require(OSS).scan(d3, { allow: [{ rule: "local-path", file: "n.txt", fileSha256: h2, reason: "整檔雜湊" }] }).findings.find((f) => f.rule === "local-path").allowed, null, "oss-scan 自己也不放");
  const O = require(OSS), dd = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m11-")); made.push(dd); fs.writeFileSync(path.join(dd, "n.txt"), t);
  assert.equal(O.scan(dd, { allow: [{ rule: "email", file: "n.txt", fileSha256: h, reason: "整檔雜湊" }] }).findings.find((f) => f.rule === "email").allowed, null);
});
test("第十一輪②：WebP 在 RIFF 結尾之後多一段尾巴，照樣讀得懂（main 版會過）；RIFF 範圍內的區塊超出 RIFF 長度才算讀不懂", () => {
  const chunkW = (cc, d) => { const l = Buffer.alloc(4); l.writeUInt32LE(d.length); return Buffer.concat([Buffer.from(cc), l, d, Buffer.alloc(d.length & 1)]) };
  const body = Buffer.concat([Buffer.from("WEBP"), chunkW("VP8L", Buffer.alloc(10))]), rl = Buffer.alloc(4); rl.writeUInt32LE(body.length);
  const webp = Buffer.concat([Buffer.from("RIFF"), rl, body]);
  assert.ok(IM.imageMeta(webp), "正常的 WebP");
  assert.ok(IM.imageMeta(Buffer.concat([webp, Buffer.from("trailing junk bytes after RIFF")])), "RIFF 結尾之後多一段尾巴不算讀不懂");
  const bad = Buffer.from(webp); bad.writeUInt32LE(4096, 16);
  assert.equal(IM.imageMeta(Buffer.concat([bad, Buffer.alloc(8192)])), null, "RIFF 裡的區塊長度超出 RIFF＝讀不懂");
  const r = scan(repo(({ put }) => put("source/w.webp", Buffer.concat([webp, Buffer.from("tail")]))));
  assert.equal(r.status, 0, r.stdout);
});

/* ---- PR #68 第十二輪審查（iMac Claude 2） ---- */
test("第十二輪①：檔頭偽裝成圖的文字檔，個資不能用整檔雜湊放行（.md 寫 GIF89a／TIFF／BMP 檔頭；.gif 結構讀不到結尾）", () => {
  const sha = (b) => require("crypto").createHash("sha256").update(b).digest("hex"), body = "\n聯絡 " + MAIL3 + "\n";
  for (const [n, head] of [["gif", Buffer.from("GIF89a 這個格式的說明")], ["tiff", Buffer.from("II*\0\x08\0\0\0", "latin1")], ["bmp", BMPH(64)]]) {
    const b = Buffer.concat([head, Buffer.from(body)]), d = repo(({ put }) => put("docs/fmt.md", b));
    const r = scanA(d, [{ rule: "email", file: "docs/fmt.md", fileSha256: sha(b), reason: "整檔雜湊" }]);
    assert.notEqual(r.status, 0, n + "：.md 不能用整檔雜湊放行個資\n" + r.stdout);
    const O = require(OSS), dd = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m12-")); made.push(dd); fs.writeFileSync(path.join(dd, "fmt.md"), b);
    assert.equal(O.scan(dd, { allow: [{ rule: "email", file: "fmt.md", fileSha256: sha(b), reason: "整檔雜湊" }] }).findings.find((f) => f.rule === "email").allowed, null, n + "：oss-scan 自己也不放（副檔名不是圖）");
  }
  /* 第十四輪②（M28、M27、M24）：GIF 不走到 0x3B、BMP 檔頭大小作假＝讀不懂；個資逐筆登記了，讀不懂的圖照擋 */
  const per = (f) => ({ rule: "email", file: f, sha256: sha(MAIL3), reason: "逐筆登記" });
  const g = Buffer.concat([Buffer.from("GIF89a 這個格式的說明"), Buffer.from(body)]), d = repo(({ put }) => put("source/fake.gif", g));
  assert.equal(IM.imageMeta(g), null, "GIF89a 後面接文字＝讀不懂（走不到 0x3B）");
  const gok = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(7), Buffer.from([0x3b])]);
  assert.ok(IM.imageMeta(gok), "走得到 0x3B 的 GIF 讀得懂");
  assert.equal(IM.imageMeta(Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(7), Buffer.from([0x21, 0xfe, 5, 0x61])])), null, "註解區塊沒收尾＝讀不懂");
  const r = scanA(d, [per("source/fake.gif")]);
  assert.equal(r.status, 1, ".gif 讀不懂：照擋\n" + r.stdout);
  const m = Buffer.concat([BMPH(64), Buffer.alloc(64), Buffer.from(body)]), dm = repo(({ put }) => put("source/fake.bmp", m));
  assert.equal(IM.imageMeta(m), null, "BMP 檔頭記的大小比實際小＝讀不懂");
  const small = Buffer.concat([BMPH(64), Buffer.alloc(32)]);
  assert.equal(IM.imageMeta(small), null, "BMP 檔頭記的大小比實際大＝讀不懂");
  const far = Buffer.concat([BMPH(64), Buffer.alloc(64)]); far.writeUInt32LE(4096, 10);
  assert.equal(IM.imageMeta(far), null, "BMP 像素位置超出檔案＝讀不懂");
  const rm = scanA(dm, [per("source/fake.bmp")]);
  assert.equal(rm.status, 1, ".bmp 大小對不上：照擋\n" + rm.stdout);
  const ok = Buffer.concat([BMPH(64), Buffer.alloc(64)]);
  assert.ok(IM.imageMeta(ok), "大小對得上的 BMP 照樣讀得懂");
});
test("第十二輪②：行內標記不略過個資；只用 \\r 換行的檔、超過 300 字的標記行，標記都不算", () => {
  const O = require(OSS), MK = "oss-scan" + ":allow", dir = (name, t) => { const dd = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m12b-")); made.push(dd); fs.writeFileSync(path.join(dd, name), t); return dd };
  const live = (dd, rule) => O.scan(dd).findings.filter((f) => f.rule === rule && !f.allowed).length;
  assert.equal(live(dir("a.js", "m=" + MAIL3 + " // " + MK + "\n"), "email"), 1, "信箱：標記不算");
  assert.equal(live(dir("a.js", "t=09" + "12345678 // " + MK + "\n"), "phone-tw"), 1, "電話：標記不算");
  const LP = "/Us" + "ers/zed.fake";
  assert.equal(live(dir("a.js", "p=" + LP + " // " + MK + "\n"), "local-path"), 0, "本機路徑（非個資的中風險）：正常的標記行照樣略過");
  assert.equal(live(dir("a.js", "// " + MK + "\rp=" + LP + "\rq=" + LP + "2\r"), "local-path"), 2, "只用 \\r 換行：整檔一行，標記不算");
  assert.equal(live(dir("a.js", "p=" + LP + " ".repeat(300) + " // " + MK + "\n"), "local-path"), 1, "超過 300 字的標記行不算");
  assert.equal(live(dir("a.js", "p=" + LP + " // " + MK + "\r\n"), "local-path"), 0, "CRLF 行尾的 \\r 不算夾在中間");
  /* scan-changed：信箱的標記行登記了也照擋 */
  const line = "m=" + MAIL3 + " // " + MK, d = repo(({ put }) => put("source/m.js", line + "\n"));
  assert.equal(scanA(d, [], [{ file: "source/m.js", sha256: SC.lineSha(line), reason: "登記了這一行" }]).status, 1);
});
test("第十二輪③：沒有 BOM、以中文為主的 UTF-16（LE／BE，從第 0、第 1 個位元組對齊），機密夾在中文字中間，只有照 UTF-16 解才看得到", () => {
  const O = require(OSS), KEY = "AI" + "za" + "Qw".repeat(17) + "Q";   /* 39 字的 Google 金鑰格式 */
  const text = "中".repeat(200) + "慡" + KEY + "慡" + "中".repeat(200);   /* 慡＝U+6161：拿掉 NUL 後變成 aa，把金鑰前後的字界吃掉 */
  const le = Buffer.from(text, "utf16le"), be = Buffer.from(le); be.swap16();
  for (const [n, b] of [["LE+0", le], ["LE+1", Buffer.concat([Buffer.from([0x20]), le])], ["BE+0", be], ["BE+1", Buffer.concat([Buffer.from([0x20]), be])]]) {
    const dd = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m12c-")); made.push(dd); fs.writeFileSync(path.join(dd, "u.txt"), b);
    assert.ok(O.scan(dd).findings.some((f) => f.rule === "google-api-key"), n + "：要抓到");
    const other = [O.asText(b), b.toString("utf8"), Buffer.from(b.filter((x) => x !== 0)).toString("utf8")];
    assert.ok(!other.some((t) => /\bAIza[0-9A-Za-z_-]{35}\b/.test(t)), n + "：其他解法都抓不到（這個樣本只靠 UTF-16 那幾種）");
  }
});

/* ---- PR #68 第十三輪審查（iMac Claude 2） ---- */
test("第十三輪②：只寫 rule 的放行（非個資規則）也不收——不准整條規則全部放行", () => {
  for (const rule of ["local-path", "ntfy-topic", "password-assign"]) assert.ok(SC.checkAllow({ items: [{ rule, reason: "整條規則放行" }], inline: [] }, RISKS).some((x) => /不准整條規則全部放行/.test(x)), rule);
  assert.equal(SC.checkAllow({ items: [{ rule: "local-path", file: "src/a.js", reason: "寫了 file 就可以" }], inline: [] }, RISKS).length, 0);
});

/* ---- PR #68 第十四輪審查（iMac Claude 2）：開發者決定⑤＝圖片裡的個資一律不收整張圖雜湊，逐筆 file＋sha256 ---- */
const TWID = "A" + "1" + "23456789";   /* 身分證字號格式的假資料（拼起來，測試檔本身不會被掃到） */
const exifTiff = (text, tag = 0x010e) => { const s = Buffer.from(text + "\0", "latin1"), h = Buffer.alloc(26); h.write("MM\0*", 0, "latin1"); h.writeUInt32BE(8, 4); h.writeUInt16BE(1, 8);
  h.writeUInt16BE(tag, 10); h.writeUInt16BE(2, 12); h.writeUInt32BE(s.length, 14); h.writeUInt32BE(26, 18); h.writeUInt32BE(0, 22); return Buffer.concat([h, s]) };   /* IFD0 只有 ImageDescription（0x010e） */
const hidePii = (pii) => {
  const { chunk, png } = PNGK, NZ = (n, s) => Buffer.from(Array.from({ length: n }, (_, i) => ((i * 167 + s * 61 + (i % 7) * 13) & 0xff) | 0x80));
  const jpeg = (...segs) => Buffer.concat([Buffer.from([0xff, 0xd8]), ...segs, seg(0xda, Buffer.from([1, 1, 0, 0, 0x3f, 0])), Buffer.from([0x12, 0x34, 0xff, 0xd9])]);
  const bmpPix = Buffer.concat([NZ(40, 1), Buffer.from(" " + pii + " "), NZ(40, 2)]), bmp = Buffer.concat([BMPH(bmpPix.length), bmpPix]);
  const gc = Buffer.from(" " + pii + " "), gif = Buffer.concat([Buffer.from("GIF89a"), Buffer.alloc(7), Buffer.from([0x21, 0xfe, gc.length]), gc, Buffer.from([0, 0x3b])]);
  return {
    "png eXIf 說明欄": png(chunk("eXIf", exifTiff("Contact " + pii + " "))),
    "png 自訂區塊 prVt（夾雜訊）": png(chunk("prVt", Buffer.concat([NZ(64, 3), Buffer.from("\0" + pii + "\0"), NZ(64, 4)]))),
    "png 自訂區塊 UTF-16": png(chunk("prVt", Buffer.from("聯絡 " + pii + " 謝謝", "utf16le"))),
    "png IEND 之後": Buffer.concat([png(), Buffer.from("\0" + pii + "\0")]),
    "jpeg APP1 Exif 說明欄": jpeg(seg(0xe1, Buffer.concat([Buffer.from("Exif\0\0", "latin1"), exifTiff("Contact " + pii + " ")]))),
    "jpeg APP4": jpeg(seg(0xe4, Buffer.from(" " + pii + " "))),
    "webp 自訂區塊": webp("XQZZ", Buffer.from(" " + pii + " ")),
    "bmp 像素區": bmp,
    "gif 註解": gif,
  };
};
test("第十四輪①（決定⑤）：個資藏在圖片各處（EXIF 說明欄、自訂區塊、IEND 之後、APP4、WebP、BMP 像素、GIF 註解），整張圖雜湊一律不放，逐筆 sha256 才放", () => {
  const O = require(OSS), sha = (x) => require("crypto").createHash("sha256").update(x).digest("hex");
  for (const [rule, pii] of [["email", MAIL3], ["phone-tw", "09" + "12345678"], ["tw-id", TWID]]) {
    for (const [n, b] of Object.entries(hidePii(pii))) {
      const dd = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m14-")); made.push(dd); fs.writeFileSync(path.join(dd, "a.img"), b);
      const hits = (allow) => O.scan(dd, { allow }).findings.filter((f) => f.rule === rule);
      assert.ok(hits([]).length >= 1, rule + "／" + n + "：要抓到");
      assert.ok(hits([{ rule, file: "a.img", fileSha256: sha(b), reason: "整張圖雜湊" }]).every((f) => !f.allowed), rule + "／" + n + "：整張圖雜湊不放");
      { const H = hits([{ rule, file: "a.img", sha256: sha(pii), reason: "逐筆登記" }]); assert.ok(H.every((f) => f.allowed), rule + "／" + n + "：逐筆 sha256 放行 " + JSON.stringify(H.map((f) => [f.shown, f.line, f.allowed]))) }
      assert.ok(hits([{ rule, file: "b.img", sha256: sha(pii), reason: "別的檔" }]).every((f) => !f.allowed), rule + "／" + n + "：file 不同不放");
      assert.ok(hits([{ rule, file: "a.img", reason: "只寫檔名" }]).every((f) => !f.allowed), rule + "／" + n + "：沒寫 sha256 不放");
    }
  }
  /* scan-changed：審查重跑的樣本（PNG eXIf 說明欄寫信箱、只登記一筆整張圖雜湊），清單格式就退 */
  const b = hidePii(MAIL3)["png eXIf 說明欄"], d = repo(({ put }) => put("source/e.png", b));
  assert.equal(scanA(d, []).status, 1, "沒登記：擋");
  assert.equal(scanA(d, [{ rule: "email", file: "source/e.png", fileSha256: sha(b), reason: "整張圖雜湊" }]).status, 2, "整張圖雜湊：清單格式就退");
  const z = ztxtPng("mail " + MAIL3 + " "), dz = repo(({ put }) => put("source/z.png", z));
  assert.equal(scanA(dz, [{ rule: "email", file: "source/z.png", fileSha256: sha(z), reason: "整張圖雜湊" }]).status, 2, "zTXt 壓縮的信箱（圖裡解出來的文字）：整張圖雜湊也退");
  /* 非個資規則照舊用整張圖雜湊（第四輪的路不受影響） */
  const LP = "/Us" + "ers/zed.fake", p = PNGK.png(PNGK.chunk("prVt", Buffer.from(" " + LP + " "))), dp = repo(({ put }) => put("source/p.png", p));
  assert.equal(scanA(dp, []).status, 1, "本機路徑沒登記：擋");
  assert.equal(scanA(dp, [{ rule: "local-path", file: "source/p.png", fileSha256: sha(p), reason: "截圖誤報" }]).status, 0, "非個資：整張圖雜湊照舊放行");
});
test("第十四輪①（決定⑤）：圖裡解出來的文字，個資只認原圖 file＋那一筆 sha256；scan-changed 和 oss-scan 的 PERSONAL 要一樣、都有 tw-id", () => {
  const O = require(OSS);
  assert.deepEqual(O.PERSONAL, SC.PERSONAL, "兩支程式的個資規則要一樣（第十四輪②：M50、M51）");
  for (const r of ["email", "phone-tw", "tw-id"]) assert.ok(SC.PERSONAL.includes(r), r);
  /* tw-id 的行為反例：行內標記不略過、清單不寫 sha256 不收 */
  const MK = "oss-scan" + ":allow", dd = fs.mkdtempSync(path.join(os.tmpdir(), "xq-m14b-")); made.push(dd);
  fs.writeFileSync(path.join(dd, "a.js"), "id=" + TWID + " // " + MK + "\n");
  assert.equal(O.scan(dd).findings.filter((f) => f.rule === "tw-id" && !f.allowed).length, 1, "身分證字號：標記不算");
  assert.ok(SC.checkAllow({ items: [{ rule: "tw-id", file: "src/a.js", reason: "只寫檔名" }], inline: [] }, RISKS).some((x) => /要用 sha256/.test(x)), "身分證字號：不寫 sha256 不收");
  const d = repo(({ put }) => put("source/id.js", "id=" + TWID + "\n"));
  assert.equal(scanA(d, []).status, 1, "改到的檔有身分證字號：擋");
});
test("第十四輪（突變補反例）：圖裡解出來的文字，個資逐筆登記才過；WebP XMP 的文字要交出來；PNG eXIf 開頭帶 Exif\\0\\0 也認", () => {
  const sha = (x) => require("crypto").createHash("sha256").update(x).digest("hex");
  const z = ztxtPng("mail " + MAIL3 + " "), d = repo(({ put }) => put("source/z.png", z));
  assert.equal(scanA(d, []).status, 1, "zTXt 壓縮的信箱：沒登記擋");
  assert.equal(scanA(d, [{ rule: "email", file: "source/z.png", sha256: sha(MAIL3), reason: "逐筆登記" }]).status, 0, "zTXt 壓縮的信箱：寫原圖 file＋那一筆 sha256 就過（圖裡解出來的文字也認）");
  assert.equal(scanA(d, [{ rule: "email", file: "source/other.png", sha256: sha(MAIL3), reason: "寫的是別的檔" }]).status, 1, "寫別的檔不過");
  const X = '<rdf:Description xmlns:tiff="http://ns.adobe.com/tiff/1.0/" tiff:Artist="Zed Fake"/>';
  const w = IM.imageMeta(webp("XMP ", Buffer.from(X)));
  assert.ok(w && w.texts.some((t) => t.includes("Zed Fake")), "WebP 的 XMP 文字要交給規則掃");
  assert.ok(w.kinds.includes("owner"));
  const e = IM.imageMeta(PNGK.png(PNGK.chunk("eXIf", Buffer.concat([Buffer.from("Exif\0\0", "latin1"), exifTiff("Zed Fake", 0x013b)]))));
  assert.ok(e && e.kinds.includes("owner"), "eXIf 開頭帶 Exif\\0\\0：照樣讀到拍攝者");
});
test("W69c ①（#68 第十五輪審查）個資被擋時印出逐筆登記的填法：照印出的指令算 sha256、照範本填 file 真的會過；不印個資本身和它的雜湊；改壞成不印要紅", () => {
  const byHint = (s) => execFileSync(process.execPath, ["-e", SC.SHA_CODE, s], { encoding: "utf8" });   /* 照提示裡的那條指令算 */
  const tplOf = (out) => out.split("\n").map((l) => l.trim()).filter((l) => l.startsWith('{"rule":"email"'));
  /* 一般檔 */
  const d = repo(({ put }) => put("source/m.js", "// 聯絡 " + MAIL + "\n"));
  const r = scanA(d, []);
  assert.equal(r.status, 1, "沒登記：擋");
  assert.ok(r.stdout.includes(SC.SHA_HOWTO), "印出算 sha256 的指令");
  const t1 = tplOf(r.stdout); assert.equal(t1.length, 1, "一筆一行範本：" + t1.join(" / "));
  const o1 = JSON.parse(t1[0]); assert.equal(o1.file, "source/m.js");
  assert.ok(!r.stdout.includes(MAIL) && !r.stdout.includes(H(MAIL)), "CI 紀錄公開：不印信箱本身，也不印它的雜湊");
  assert.equal(byHint(MAIL), H(MAIL), "提示裡的指令算出的就是放行比對用的雜湊");
  assert.equal(scanA(d, [{ ...o1, sha256: byHint(MAIL), reason: "照提示填的" }]).status, 0, "照範本填、用印出的指令算：過");
  /* 圖裡的文字（zTXt）：範本寫原圖路徑 */
  const d2 = repo(({ put }) => put("source/z.png", ztxtPng("mail " + MAIL3 + " ")));
  const t2 = tplOf(scanA(d2, []).stdout); assert.equal(t2.length, 1);
  const o2 = JSON.parse(t2[0]); assert.equal(o2.file, "source/z.png", "圖裡的文字：寫原圖路徑，不是 .meta.txt");
  assert.equal(scanA(d2, [{ ...o2, sha256: byHint(MAIL3), reason: "照提示填的" }]).status, 0, "圖裡的文字照範本填：過");
  /* 放行清單格式錯（個資沒寫 sha256）也附算法；非個資的中風險不印個資填法 */
  assert.ok(SC.checkAllow({ items: [{ rule: "email", file: "source/m.js", reason: "沒寫雜湊的" }], inline: [] }, RISKS).some((x) => x.includes(SC.SHA_HOWTO)), "格式錯的訊息也附算法");
  assert.deepEqual(SC.piiHint([{ rule: "private-ip", file: "a.js", line: 1 }]), []);
  /* 改壞驗證：不印填法，上面「印出指令、一筆一行範本」的判斷要抓得到（改壞版在暫存資料夾跑，旁邊放同一份 image-meta.cjs） */
  const src = fs.readFileSync(SCAN, "utf8"), mut = src.replace("for (const l of piiHint(J.medium)) console.log(l);", "");
  assert.notEqual(mut, src, "改壞要真的改到");
  const md = fs.mkdtempSync(path.join(os.tmpdir(), "xq-w69c-mut-")); made.push(md);
  fs.writeFileSync(path.join(md, "scan-changed.cjs"), mut); fs.copyFileSync(path.join(__dirname, "image-meta.cjs"), path.join(md, "image-meta.cjs"));
  const af = path.join(d, ".allow-test.json"); fs.writeFileSync(af, JSON.stringify({ items: [], inline: [] }));
  const rm = spawnSync(process.execPath, [path.join(md, "scan-changed.cjs"), "HEAD~1", path.join(d, ".scan-tmp")], { cwd: d, encoding: "utf8", env: { ...process.env, OSS_SCAN: OSS, OSS_ALLOW: af } });
  assert.equal(rm.status, 1, "改壞版照樣擋（只是不印填法）");
  assert.ok(!rm.stdout.includes(SC.SHA_HOWTO) && tplOf(rm.stdout).length === 0, "改壞版不印填法：上面的判斷會紅");
});
