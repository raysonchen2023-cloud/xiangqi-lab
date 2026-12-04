/* W111（12/04）：cdn-release.js 把 CDN 上傳四步串成一個指令。用假的 CDN（記憶體）、假的 cdn-deploy --stage、假的 wrangler 實跑：
   ① plan：只帶符合 --only 的改動；其他改動換回 CDN 版、新檔先不帶；CDN 有、stage 沒有的檔不准刪（除非 --allow-delete）；切塊大檔不換回；沒東西要帶、帶太多都停
   ② 整套跑通：CDN 只多這次帶的檔，其他照舊；收據記下每一步與核對結果；切塊大檔照 parts.json 接回核對
   ③ --dry-run 不上傳；④ 上傳後 CDN 清單一直沒換（等太久）→ 結束代碼 1；⑤ CDN 上的檔內容壞掉 → 下載核對抓到、結束代碼 1；
   ⑥ wrangler 失敗 → 結束代碼 1；⑦ 新的切塊大檔先不帶時，parts.json 和每一塊都從 stage 拿掉
   用法 node --test xiangqi-lab/tools/test-w111-cdn-release-1204.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const CR = require(path.join(__dirname, "cdn-release.js"));
const { plan, run, parseArgs, Stop, CDN } = CR;
const sha1 = (b) => crypto.createHash("sha1").update(b).digest("hex");
const ent = (b) => [b.length, sha1(b).slice(0, 12)];

/* 假世界：site（本機素材）、cdn（線上，路徑→內容）。大於 20 MB 的檔照 cdn-deploy 的切法切塊（parts.json＋每塊 20 MB） */
const BIG = Buffer.alloc(21e6, 7);
function world(site, cdnSite, opt = {}) {
  const T = fs.mkdtempSync(path.join(os.tmpdir(), "w111-")), LAB = path.join(T, "lab"), ST = path.join(LAB, "cf", "stage");
  fs.mkdirSync(path.join(LAB, "tools"), { recursive: true }); fs.writeFileSync(path.join(LAB, "tools", "cdn-deploy.js"), "// 假的");
  const stageOf = (files) => { const out = new Map(), man = {};
    for (const [rel, b] of Object.entries(files)) { man[rel] = ent(b);
      if (b.length > CR.SPLIT_OVER) { const h = sha1(b), base = path.posix.basename(rel), dir = path.posix.dirname(rel), parts = [];
        for (let i = 0, o = 0; o < b.length; i++, o += 20e6) { const f = base + "." + h.slice(0, 8) + ".part" + i, c = b.subarray(o, o + 20e6); parts.push({ f, size: c.length }); out.set(dir + "/" + f, c) }
        out.set(rel + ".parts.json", Buffer.from(JSON.stringify({ v: 1, name: rel, size: b.length, sha1: h, parts }))) }
      else out.set(rel, b) }
    out.set("cdn-manifest.json", Buffer.from(JSON.stringify({ n: Object.keys(man).length, files: man }))); return out };
  let cdn = stageOf(cdnSite);
  const calls = [];
  const D = {
    now: (() => { let t = 1e12; return () => (t += 1000) })(), sleep: async () => {}, random: () => 0.5, log: () => {},
    fetch: async (u) => { const rel = u.slice(CDN.length).split("?")[0].split("/").map(decodeURIComponent).join("/"), b = cdn.get(rel);
      return b ? { ok: true, status: 200, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.length), json: async () => JSON.parse(b.toString()) } : { ok: false, status: 404 } },
    spawn: (c, a) => { calls.push([c, ...a].join(" "));
      if (a.includes("--stage")) { fs.rmSync(ST, { recursive: true, force: true }); for (const [rel, b] of stageOf(site)) { const p = path.join(ST, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, b) } return { status: 0 } }
      if (a.includes("wrangler")) { if (opt.wranglerFail) return { status: 1 }; if (opt.noUpdate) return { status: 0 };
        const m = new Map(); (function walk(d, r) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name), rr = r ? r + "/" + e.name : e.name; if (e.isDirectory()) walk(p, rr); else m.set(rr, fs.readFileSync(p)) } })(ST, "");
        if (opt.corrupt) m.set(opt.corrupt, Buffer.from("壞掉"));
        cdn = m; return { status: 0 } }
      return { status: 9 } },
  };
  return { T, LAB, ST, D, calls, cdn: () => cdn, done: () => fs.rmSync(T, { recursive: true, force: true }) };
}
const A = Buffer.from("甲"), A2 = Buffer.from("甲改"), B = Buffer.from("乙"), B2 = Buffer.from("乙改"), C = Buffer.from("丙新");

test("① plan：只帶符合的改動、其他換回或先不帶；不准刪、切塊大檔不換回、沒東西或太多都停", () => {
  const st = { "data/a.png": ent(A2), "data/b.png": ent(B2), "data/c.png": ent(C), "data/same.png": ent(A) }, cd = { "data/a.png": ent(A), "data/b.png": ent(B), "data/same.png": ent(A) };
  assert.deepEqual(plan(st, cd, { only: /^data\/a\./ }), { took: ["data/a.png"], rev: ["data/b.png"], del: ["data/c.png"], gone: [] });
  assert.throws(() => plan(st, Object.assign({ "data/old.png": ent(B) }, cd), { only: /^data\/a\./ }), (e) => e instanceof Stop && e.code === 2 && /data\/old\.png/.test(e.message), "CDN 有、stage 沒有：不准刪");
  assert.deepEqual(plan(st, Object.assign({ "data/old.png": ent(B) }, cd), { only: /^data\/a\./, allowDelete: /^data\/old\./ }).gone, ["data/old.png"], "--allow-delete 放行");
  assert.throws(() => plan({ "data/big.bin": [21e6, "aaaaaaaaaaaa"] }, { "data/big.bin": [21e6, "bbbbbbbbbbbb"] }, { only: /^data\/a\./ }), /切塊的大檔/);
  assert.throws(() => plan(st, cd, { only: /^data\/zzz/ }), /沒東西要上/);
  assert.throws(() => plan(st, cd, { only: /^data\//, max: 2 }), /超過上限 2/);
  assert.throws(() => parseArgs([]), /--only/);
});

test("② 整套跑通：CDN 只多這次帶的檔（含切塊大檔），其他照舊；收據記下每一步", async () => {
  const W = world({ "data/a.png": A2, "data/b.png": B2, "data/c.png": C, "data/big.bin": BIG, "data/same.png": A }, { "data/a.png": A, "data/b.png": B, "data/same.png": A });
  try {
    const r = await run({ only: /^data\/(a\.png|big\.bin)$/, lab: W.LAB }, W.D);
    assert.equal(r.code, 0);
    const M = JSON.parse(W.cdn().get("cdn-manifest.json").toString()).files;
    assert.deepEqual(M, { "data/a.png": ent(A2), "data/b.png": ent(B), "data/same.png": ent(A), "data/big.bin": ent(BIG) }, "CDN 清單＝舊的＋這次帶的");
    assert.ok(W.cdn().get("data/b.png").equals(B), "沒帶的改動換回 CDN 版");
    assert.ok(!W.cdn().has("data/c.png"), "新檔先不帶");
    assert.deepEqual(r.rec.checked.filter((c) => c.took).map((c) => [c.rel, c.ok]).sort(), [["data/a.png", true], ["data/big.bin", true]]);
    assert.ok(r.rec.checked.some((c) => !c.took), "另外抽查沒帶的檔");
    assert.ok(fs.existsSync(r.rec.receipt), "寫了收據");
    assert.deepEqual(JSON.parse(fs.readFileSync(r.rec.receipt, "utf8")).steps.map((s) => s.ok), [true, true, true, true, true]);
    assert.ok(W.calls.some((c) => /npx(\.cmd)? wrangler pages deploy stage --project-name xiangqi-cdn --branch main/.test(c)));
  } finally { W.done() }
});

test("③ --dry-run：列計畫、不上傳、CDN 不變", async () => {
  const W = world({ "data/a.png": A2 }, { "data/a.png": A });
  try {
    const r = await run({ only: /^data\/a\./, lab: W.LAB, dryRun: true }, W.D);
    assert.equal(r.code, 0); assert.deepEqual(r.rec.plan.took, ["data/a.png"]);
    assert.ok(!W.calls.some((c) => /wrangler/.test(c)), "沒呼叫 wrangler");
    assert.ok(W.cdn().get("data/a.png").equals(A));
  } finally { W.done() }
});

test("④ 上傳後 CDN 清單一直沒換：等到逾時就停、結束代碼 1、收據記差異", async () => {
  const W = world({ "data/a.png": A2 }, { "data/a.png": A }, { noUpdate: true });
  try {
    const r = await run({ only: /^data\/a\./, lab: W.LAB, wait: 30 }, W.D);
    assert.equal(r.code, 1); assert.deepEqual(r.rec.manifestDiff, ["data/a.png"]);
    assert.equal(r.rec.steps.at(-1).step, "等 CDN 生效");
  } finally { W.done() }
});

test("⑤ CDN 上的檔內容壞掉（清單對、內容錯）：下載核對抓到、結束代碼 1", async () => {
  const W = world({ "data/a.png": A2, "data/b.png": B }, { "data/a.png": A, "data/b.png": B }, { corrupt: "data/a.png" });
  try {
    const r = await run({ only: /^data\/a\./, lab: W.LAB }, W.D);
    assert.equal(r.code, 1);
    assert.equal(r.rec.checked.find((c) => c.rel === "data/a.png").ok, false);
    assert.match(r.rec.steps.at(-1).note, /data\/a\.png/);
  } finally { W.done() }
});

test("⑥ wrangler 失敗：結束代碼 1、不往下核對", async () => {
  const W = world({ "data/a.png": A2 }, { "data/a.png": A }, { wranglerFail: true });
  try {
    const r = await run({ only: /^data\/a\./, lab: W.LAB }, W.D);
    assert.equal(r.code, 1); assert.equal(r.rec.steps.at(-1).step, "wrangler 上傳"); assert.equal(r.rec.checked, undefined);
  } finally { W.done() }
});

test("⑦ 新的切塊大檔先不帶：parts.json 和每一塊都從 stage 拿掉，CDN 上也沒有", async () => {
  const W = world({ "data/a.png": A2, "data/big.bin": BIG }, { "data/a.png": A });
  try {
    const r = await run({ only: /^data\/a\./, lab: W.LAB }, W.D);
    assert.equal(r.code, 0); assert.deepEqual(r.rec.plan.del, ["data/big.bin"]);
    assert.deepEqual([...W.cdn().keys()].filter((k) => /big/.test(k)), [], "大檔的 parts.json、每一塊都沒上");
  } finally { W.done() }
});

test("⑧ 找不到 cdn-deploy.js（在公開倉庫裡直接跑）：參數錯、結束代碼 2", async () => {
  const W = world({ "data/a.png": A2 }, { "data/a.png": A });
  try {
    fs.rmSync(path.join(W.LAB, "tools", "cdn-deploy.js"));
    await assert.rejects(run({ only: /^data\/a\./, lab: W.LAB }, W.D), (e) => e instanceof Stop && e.code === 2 && /本機 xiangqi-lab\/tools/.test(e.message));
  } finally { W.done() }
});
