// W237（12/04）：tk-add.js 照檔名字母順序把新測試登記進 testkinds.js 的 CLASSIFIED，兩支 PR 各自新增就不會撞在同一格。
//   驗：插入位置照字母順序、只新增一行、重複與不合格的輸入擋下；真的 testkinds.js 插完守門 check-test-classified 讀得到；
//   兩支 PR 各登記一支不同檔名，git merge-file 三方合併不衝突（舊做法都加在最後一行後面就衝突）；最後一項是改壞驗證。
// 用法：node source/run-tests.js test-w237-tk-add-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const { insertLine } = require("./tk-add.js");
const TK = path.join(__dirname, "testkinds.js");
const MINI = ["// 前面", "const CLASSIFIED = new Set([", '  "test-a.js",', '  "test-c.js",   /* c */', '  "test-e.js",', '  "test-w9-late.js",   /* 都加在這後面 */', "]);", "const PENDING = new Set([]);", ""].join("\n");

test("區塊裡有早就沒照順序的行：照樣接在字母順序上的前一支後面，不會被亂序行帶到前面", () => {
  const mess = MINI.replace('  "test-c.js",   /* c */\n', '  "test-c.js",   /* c */\n  "test-y.js",   /* 亂序：照相關性插在這 */\n');
  const r = insertLine(mess, "test-x.js", "x");
  assert.equal(r.prev, "test-w9-late.js", "test-x 的前一支是 test-w9-late，不是插在 test-y 前面");
  assert.equal(r.next, null);
});

test("照字母順序插入：接在比它小的檔名裡最大那支後面；沒有比它小的就插在開頭；只多一行", () => {
  const r = insertLine(MINI, "test-b.js", "說明 b");
  const L = r.src.split("\n");
  assert.equal(L[r.at], '  "test-b.js",   /* 說明 b */');
  assert.equal(L[r.at - 1], '  "test-a.js",'); assert.equal(r.prev, "test-a.js"); assert.equal(r.next, "test-c.js");
  assert.equal(L.length, MINI.split("\n").length + 1);
  const z = insertLine(MINI, "test-zz.js", "最後");
  assert.equal(z.src.split("\n")[z.at + 1], "]);"); assert.equal(z.next, null);
  const f = insertLine(MINI, "test-0.js", "最前");
  assert.equal(f.src.split("\n")[f.at - 1], "const CLASSIFIED = new Set(["); assert.equal(f.prev, null);
});

test("擋下：重複登記、檔名不合格、說明空白／有換行／有「*/」、CRLF", () => {
  assert.throws(() => insertLine(MINI, "test-c.js", "x"), /已經登記過/);
  for (const bad of ["a.js", "test-a.ts", "test-../x.js", "test-a b.js", ""]) assert.throws(() => insertLine(MINI, bad, "x"), /檔名/, bad);
  assert.throws(() => insertLine(MINI, "test-b.js", " "), /空白/);
  assert.throws(() => insertLine(MINI, "test-b.js", "a\nb"), /換行/);
  assert.throws(() => insertLine(MINI, "test-b.js", "a */ b"), /\*\//);
  assert.throws(() => insertLine(MINI.replace(/\n/g, "\r\n"), "test-b.js", "x"), /CRLF/);
});

/* 用 vm 跑 CLASSIFIED 那一段，拿到真正的 Set（跟 tk-add 的逐行字串處理是兩套做法） */
const vm = require("vm");
function classified(src) { const a = src.indexOf("const CLASSIFIED = new Set(["), z = src.indexOf("\n]);", a); assert.ok(a >= 0 && z > a, "切不到 CLASSIFIED"); return [...vm.runInNewContext(src.slice(a, z + 4) + "\nCLASSIFIED")] }

test("真的 testkinds.js：插完語法照樣對、CLASSIFIED 多了新的那一支、其他登記一支都沒變", () => {
  const src = fs.readFileSync(TK, "utf8");
  const r = insertLine(src, "test-w237-zz-fake-1204.js", "假的，只測登記");
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "w237-"));
  try { const f = path.join(dir, "testkinds.js"); fs.writeFileSync(f, r.src); cp.execFileSync(process.execPath, ["--check", f]) } finally { fs.rmSync(dir, { recursive: true, force: true }) }
  const before = classified(src), after = classified(r.src);
  assert.ok(before.length > 300, "真的 testkinds.js 登記數不對：" + before.length);
  assert.ok(after.includes("test-w237-zz-fake-1204.js"));
  assert.deepEqual(after.filter((x) => x !== "test-w237-zz-fake-1204.js"), before, "其他登記和順序都不能變");
  assert.equal(r.src.split("\n").length, src.split("\n").length + 1, "只多一行");
});

/* 三方合併：base＝MINI，A、B 兩支 PR 各登記一支；回傳衝突數（git merge-file 的結束代碼） */
function merge3(a, b) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "w237m-"));
  try {
    const p = (n, s) => { const f = path.join(dir, n); fs.writeFileSync(f, s); return f };
    const fa = p("a", a), fb = p("base", MINI), fc = p("b", b);
    try { cp.execFileSync("git", ["merge-file", "-p", fa, fb, fc], { stdio: ["ignore", "pipe", "ignore"] }); return 0 } catch (e) { return e.status }
  } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}
const atEnd = (file) => MINI.replace('  "test-w9-late.js",   /* 都加在這後面 */\n', '  "test-w9-late.js",   /* 都加在這後面 */\n  "' + file + '",   /* x */\n');

test("兩支 PR 各登記不同檔名：照字母順序插不衝突；舊做法都加在最後一行後面就衝突", () => {
  assert.equal(merge3(insertLine(MINI, "test-b.js", "x").src, insertLine(MINI, "test-d.js", "x").src), 0, "tk-add：不衝突");
  assert.ok(merge3(atEnd("test-b.js"), atEnd("test-d.js")) > 0, "對照組：都加在最後就衝突");
});

test("改壞驗證：插入位置改成一律最後，字母順序那項就抓得到", () => {
  const src = fs.readFileSync(path.join(__dirname, "tk-add.js"), "utf8");
  const bad = src.replace("if (n && n < file && (best === null || n > best)) { best = n; at = i + 1 }", "at = z");
  assert.notEqual(bad, src, "改壞驗證的前提：找得到挑位置那一句");
  const m = { exports: {} };
  new Function("module", "exports", "require", "__dirname", bad.replace(/^#!.*\n/, ""))(m, m.exports, require, __dirname);
  const r = m.exports.insertLine(MINI, "test-b.js", "x");
  assert.notEqual(r.src.split("\n")[r.at - 1], '  "test-a.js",', "改壞後就不在 test-a 後面");
  assert.ok(merge3(r.src, m.exports.insertLine(MINI, "test-d.js", "x").src) > 0, "改壞後兩支又會衝突");
});
