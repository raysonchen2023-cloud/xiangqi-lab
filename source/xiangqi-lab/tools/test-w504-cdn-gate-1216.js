/* W504（12/16 PDCA）：CDN 部署閘門。12/16 07:43 用被系統清空的鏡像部署，Pages 整份快照少檔＝刪檔，CDN 約 4900 檔 404。
   cdn-release.js 上傳前用 checkStage 逐檔核對 stage 跟它自己的清單：
   ① 完整 stage 通過；缺檔、指紋不符、清單外多出的檔、檔數少於下限，四種壞 stage 各自被擋（驗收 C 項）；切塊大檔看 parts.json 和每一塊
   ② run() 整套：stage 被弄壞時停在上傳前（結束代碼 2、wrangler 沒被呼叫、收據記下原因）；完整時照常上傳
   ③ parseArgs：--min-files 預設 4000，可以改
   ④ 改壞驗證：拿掉缺檔、指紋、清單外、下限、上傳前呼叫，各自要被抓到
   用法 node source/run-tests.js test-w504-cdn-gate-1216.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto"), Module = require("module");
const SRC_PATH = path.join(__dirname, "cdn-release.js"), SRC = fs.readFileSync(SRC_PATH, "utf8");
const load = (src) => { const m = new Module(SRC_PATH); m.filename = SRC_PATH; m.paths = Module._nodeModulePaths(__dirname); m._compile(src.replace(/^#!.*\n/, "\n"), SRC_PATH); return m.exports };
const sha1 = (b) => crypto.createHash("sha1").update(b).digest("hex"), ent = (b) => [b.length, sha1(b).slice(0, 12)];

/* 造一個 stage：files（路徑→內容）全部寫進去；大於 20 MB 的切塊（parts.json＋每塊），清單照 cdn-deploy 的格式 */
function mkStage(CR, files, tweak) {
  const ST = fs.mkdtempSync(path.join(os.tmpdir(), "w504-")), man = { files: {} };
  for (const [rel, b] of Object.entries(files)) { man.files[rel] = ent(b);
    if (b.length > CR.SPLIT_OVER) { const h = sha1(b), base = path.posix.basename(rel), dir = path.posix.dirname(rel), parts = [];
      for (let i = 0, o = 0; o < b.length; i++, o += 20e6) { const f = base + "." + h.slice(0, 8) + ".part" + i, c = b.subarray(o, o + 20e6); parts.push({ f, size: c.length }); put(ST, dir + "/" + f, c) }
      put(ST, rel + ".parts.json", Buffer.from(JSON.stringify({ v: 1, name: rel, size: b.length, sha1: h, parts }))) }
    else put(ST, rel, b) }
  man.n = Object.keys(man.files).length; put(ST, "cdn-manifest.json", Buffer.from(JSON.stringify(man)));
  if (tweak) tweak(ST, man);
  return { ST, man };
}
function put(ST, rel, b) { const p = path.join(ST, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b) }
const FILES = (n) => { const o = {}; for (let i = 0; i < n; i++) o["data/f" + i + ".webp"] = Buffer.from("內容" + i); return o };
const BIG = Buffer.alloc(21e6, 3);

function gateProblems(CR) {
  const bad = [];
  const ok = mkStage(CR, Object.assign(FILES(30), { "data/big.bin": BIG }));
  try { const G = CR.checkStage(ok.ST, ok.man, 20); if (G.problems.length) bad.push("完整 stage 不該擋：" + G.problems.join("；")) } finally { fs.rmSync(ok.ST, { recursive: true, force: true }) }
  const cases = [
    ["缺檔", (ST) => fs.rmSync(path.join(ST, "data/f3.webp")), /缺 1 個檔/],
    ["指紋不符", (ST) => fs.writeFileSync(path.join(ST, "data/f4.webp"), "被換掉"), /指紋或大小不符 1/],
    ["清單外多出的檔", (ST) => put(ST, "data/zz-extra.webp", Buffer.from("x")), /清單外多出 1/],
    ["切塊大檔少一塊", (ST) => { const d = path.join(ST, "data"); fs.rmSync(path.join(d, fs.readdirSync(d).find((f) => /part1$/.test(f)))) }, /缺 1 個檔/],
  ];
  for (const [nm, tw, re] of cases) {
    const S = mkStage(CR, Object.assign(FILES(30), { "data/big.bin": BIG }), tw);
    try { const G = CR.checkStage(S.ST, S.man, 20); if (!G.problems.some((p) => re.test(p))) bad.push(nm + " 沒擋到：" + JSON.stringify(G.problems)) } finally { fs.rmSync(S.ST, { recursive: true, force: true }) }
  }
  const few = mkStage(CR, FILES(5));
  try { const G = CR.checkStage(few.ST, few.man, 20); if (!G.problems.some((p) => /少於下限 20/.test(p))) bad.push("檔數少於下限沒擋到") } finally { fs.rmSync(few.ST, { recursive: true, force: true }) }
  /* 12/16 事故的形狀：清單完整、資料夾幾乎是空的 */
  const empty = mkStage(CR, FILES(30), (ST) => { for (let i = 0; i < 29; i++) fs.rmSync(path.join(ST, "data/f" + i + ".webp")) });
  try { const G = CR.checkStage(empty.ST, empty.man, 20); if (G.miss.length !== 29) bad.push("清單完整、檔案被清空：要列出 29 個缺檔，實得 " + G.miss.length) } finally { fs.rmSync(empty.ST, { recursive: true, force: true }) }
  return bad;
}

/* run() 整套：假的 cdn-deploy --stage 造 stage（可弄壞）、假的 CDN、記下有沒有呼叫 wrangler */
async function runWorld(CR, breakIt) {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "w504r-")), LAB = path.join(T, "lab"), ST = path.join(LAB, "cf", "stage");
  fs.mkdirSync(path.join(LAB, "tools"), { recursive: true }); fs.writeFileSync(path.join(LAB, "tools", "cdn-deploy.js"), "// 假的");
  const old = FILES(25), site = Object.assign({}, old, { "data/f0.webp": Buffer.from("新版") });
  let cdn = new Map(Object.entries(old)); cdn.set("cdn-manifest.json", Buffer.from(JSON.stringify({ files: Object.fromEntries(Object.entries(old).map(([k, b]) => [k, ent(b)])) })));
  const calls = [];
  const D = { now: (() => { let t = 1e12; return () => (t += 1000) })(), sleep: async () => {}, random: () => 0.5, log: () => {},
    fetch: async (u) => { const rel = u.slice(CR.CDN.length).split("?")[0], b = cdn.get(rel); return b ? { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b.toString()) } : { ok: false, status: 404 } },
    spawn: (c, a) => { calls.push(a.join(" "));
      if (a.includes("--stage")) { fs.rmSync(ST, { recursive: true, force: true }); const S = mkStage(CR, site, breakIt); fs.mkdirSync(path.dirname(ST), { recursive: true }); fs.renameSync(S.ST, ST); return { status: 0 } }
      if (a.includes("wrangler")) { const m = new Map(); for (const [k] of Object.entries(site)) if (fs.existsSync(path.join(ST, k))) m.set(k, fs.readFileSync(path.join(ST, k))); m.set("cdn-manifest.json", fs.readFileSync(path.join(ST, "cdn-manifest.json"))); cdn = m; return { status: 0 } }
      return { status: 9 } } };
  let code, err = null;
  try { code = (await CR.run({ only: /^data\/f0\./, lab: LAB, minFiles: 20 }, D)).code } catch (e) { err = e; code = e.code }
  const receipts = fs.existsSync(path.join(LAB, "cf", "receipts")) ? fs.readdirSync(path.join(LAB, "cf", "receipts")).map((f) => JSON.parse(fs.readFileSync(path.join(LAB, "cf", "receipts", f), "utf8"))) : [];
  fs.rmSync(T, { recursive: true, force: true });
  return { code, err, wrangler: calls.some((c) => /wrangler/.test(c)), receipts };
}
async function runProblems(CR) {
  const bad = [];
  const good = await runWorld(CR, null);
  if (good.code !== 0 || !good.wrangler) bad.push("完整 stage 要照常上傳（code " + good.code + (good.err ? "：" + good.err.message : "") + "）");
  const broken = await runWorld(CR, (ST) => { for (let i = 1; i < 25; i++) fs.rmSync(path.join(ST, "data/f" + i + ".webp")) });
  if (broken.wrangler) bad.push("stage 少檔還是呼叫了 wrangler");
  if (broken.code !== 2) bad.push("stage 少檔要結束代碼 2，實得 " + broken.code);
  if (!broken.receipts.some((r) => r.steps.some((s) => s.step === "部署前檢查 stage" && !s.ok && /缺 24 個檔/.test(s.note)))) bad.push("收據要記下部署前檢查沒過的原因");
  return bad;
}

test("① 部署前檢查：完整 stage 通過；缺檔、指紋不符、清單外多出、切塊少一塊、檔數太少、清單完整但檔案被清空，都擋下", () => {
  assert.deepEqual(gateProblems(load(SRC)), []);
});
test("② run() 整套：stage 被弄壞就停在上傳前（結束代碼 2、不呼叫 wrangler、收據記原因）；完整時照常上傳", async () => {
  assert.deepEqual(await runProblems(load(SRC)), []);
});
test("③ --min-files 預設 4000、可以改；給的不是數字就停", () => {
  const CR = load(SRC);
  assert.equal(CR.parseArgs(["--only", "^data/"]).minFiles, 4000);
  assert.equal(CR.parseArgs(["--only", "^data/", "--min-files", "12"]).minFiles, 12);
  assert.throws(() => CR.parseArgs(["--only", "^data/", "--min-files", "abc"]), /要是數字/);
});
test("④ 改壞驗證：缺檔、指紋、清單外、下限、上傳前呼叫各拿掉一處，都要被抓到", async () => {
  const swap = (a, b, nm) => { assert.equal(SRC.split(a).length, 2, nm + "：改前的寫法要剛好出現一次"); return SRC.replace(a, b) };
  const M = [
    ["缺檔", 'if (miss.length) problems.push(', "if (false) problems.push("],
    ["指紋", 'if (bad.length) problems.push(', "if (false) problems.push("],
    ["清單外", 'if (extra.length) problems.push(', "if (false) problems.push("],
    ["下限", "if (n < (minFiles || 0)) problems.push(", "if (false) problems.push("],
  ];
  for (const [nm, a, b] of M) { const bad = gateProblems(load(swap(a, b, nm))); console.log("改壞「" + nm + "」：抓到 " + bad.length + " 條"); assert.ok(bad.length > 0, nm + "：改壞卻沒抓到") }
  const noCall = swap("const G = checkStage(ST, man, opt.minFiles);", "const G = { n: 0, miss: [], bad: [], extra: [], problems: [] };", "上傳前呼叫");
  const r = await runProblems(load(noCall)); console.log("改壞「上傳前呼叫」：抓到 " + r.length + " 條"); assert.ok(r.length > 0, "上傳前不檢查卻沒抓到");
  assert.deepEqual(gateProblems(load(SRC)), [], "對照組：原版照樣全過");
});
