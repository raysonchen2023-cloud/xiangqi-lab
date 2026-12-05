// W69 後續第 2 步之二（12/05）：tk-pool.js tapFailDetail 的單元測試（#545 審查第 4 點要補）。
// 涵蓋：同名項目、子測試、多行 |- 區塊、行數與字數截斷、TODO 不列出、控制字元換掉、反引號還原；最後用真的 node --test 跑一支故意失敗的檔對答案。
// 用法：node source/run-tests.js test-w69-fail-detail-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), cp = require("child_process");
const { tapFailDetail } = require("./tk-pool.js");
const J = (a) => a.join("\n");
test("一般 not ok：取 error（引號還原），沒有 error 用 message", () => {
  const out = J(["not ok 1 - a", "  ---", "  error: 'it''s bad'", "  ...", "not ok 2 - b", "  ---", "  message: \"x \\\"y\\\"\"", "  ...", "ok 3 - c"]);
  assert.deepEqual(tapFailDetail(out), [{ name: "a", lines: ["it's bad"] }, { name: "b", lines: ["x \"y\""] }]);
});
test("多行 |- 區塊逐行取、空行不算；超過行數只留前 maxLines 行、每行超過 maxChars 加 …", () => {
  const out = J(["not ok 1 - m", "  ---", "  error: |-", "    L1", "    ", "    L2", "    L3", "    " + "長".repeat(10), "  ...", "ok 2 - z"]);
  assert.deepEqual(tapFailDetail(out, 3, 5), [{ name: "m", lines: ["L1", "L2", "L3"] }]);
  assert.deepEqual(tapFailDetail(out, 9, 5)[0].lines[3], "長長長長長…");
});
test("同名兩項照順序各配一段；TODO（預期失敗）不列出", () => {
  const out = J(["not ok 1 - same", "  ---", "  error: 'first'", "  ...", "not ok 2 - same", "  ---", "  error: 'second'", "  ...", "not ok 3 - t # TODO 已知漏洞", "  ---", "  error: 'x'", "  ..."]);
  assert.deepEqual(tapFailDetail(out), [{ name: "same", lines: ["first"] }, { name: "same", lines: ["second"] }]);
});
test("因子測試沒過而失敗：不印「N subtest failed」，子測試名稱不算行數，差異完整露出", () => {
  const out = J(["    not ok 1 - sub", "      ---", "      error: |-", "        D1", "        D2", "        D3", "        D4", "        D5", "      ...", "not ok 1 - parent", "  ---", "  error: '1 subtest failed'", "  ..."]);
  assert.deepEqual(tapFailDetail(out), [{ name: "parent", lines: ["子測試沒過：sub", "D1", "D2", "D3", "D4", "D5"] }]);
});
test("控制字元換成 �（Tab 保留）；反引號包住的字串還原", () => {
  const out = J(["not ok 1 - c", "  ---", "  error: \"a\\u001b[31mb\\tc\"", "  ...", "not ok 2 - q", "  ---", "  error: `it's \"q\"`", "  ..."]);
  assert.deepEqual(tapFailDetail(out), [{ name: "c", lines: ["a�[31mb\tc"] }, { name: "q", lines: ["it's \"q\""] }]);
});
test("真的 node --test 跑一支故意失敗的檔：名稱、斷言訊息、子測試差異都取得到", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "w69fd-")), f = path.join(dir, "fail.js");
  fs.writeFileSync(f, `const t=require("node:test"),a=require("node:assert/strict");
t("平的",()=>{a.equal(1,2)});
t("外層",async(s)=>{await s.test("裡層",()=>{a.deepEqual({x:1},{x:2})})});
t("引號",()=>{throw new Error("it's \\"q\\"")});
t("過",()=>{});`);
  let out = "";
  const env = { ...process.env }; delete env.NODE_TEST_CONTEXT; delete env.XQ_ASSERT_DIR;   /* XQ_ASSERT_DIR：CI 斷言計數器的變數，不拿掉的話夾具 fail.js 裡故意不做斷言的項目也會被記成「0 次斷言」（#561 CI 紅） */   /* 被 node --test 跑的時候會帶這個變數，子程序就不印 TAP，要拿掉 */
  try { out = cp.execFileSync(process.execPath, ["--test", "--test-reporter=tap", f], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], env }) } catch (e) { out = String(e.stdout || "") }
  fs.rmSync(dir, { recursive: true, force: true });
  const d = tapFailDetail(out), by = (n) => d.find((x) => x.name === n);
  assert.deepEqual(d.map((x) => x.name), ["平的", "外層", "引號"]);
  assert.ok(by("平的").lines.some((s) => /strictly equal/.test(s)), JSON.stringify(by("平的")));
  assert.equal(by("外層").lines[0], "子測試沒過：裡層");
  assert.ok(by("外層").lines.some((s) => /x: [12]/.test(s)), "子測試的差異要露出：" + JSON.stringify(by("外層")));
  assert.ok(!by("外層").lines.some((s) => /subtests? failed/i.test(s)));
  assert.deepEqual(by("引號").lines, ["it's \"q\""]);
});
/* #554 審查（iMac Claude 2，12/05）：第 2 步之一的三點各做一次改壞驗證——把 tk-pool.js 的那一段改壞、另存一份載入，上面同樣的輸入要對不上答案；
   每一種都先確認原文剛好出現一次、改完字串真的變了，並印出改了什麼；對照組（原檔）要全對 */
test("改壞驗證：控制字元替換、反引號還原、子測試不印「N subtest failed」各自拿掉，都要被抓到", () => {
  const SRC = fs.readFileSync(path.join(__dirname, "tk-pool.js"), "utf8");
  const CASES = [
    ["控制字元", J(["not ok 1 - c", "  ---", "  error: \"a\\u001b[31mb\\tc\"", "  ..."]), [{ name: "c", lines: ["a�[31mb\tc"] }]],
    ["反引號", J(["not ok 1 - q", "  ---", "  error: `it's \"q\"`", "  ..."]), [{ name: "q", lines: ["it's \"q\""] }]],
    ["子測試", J(["    not ok 1 - sub", "      ---", "      error: |-", "        D1", "        D2", "        D3", "        D4", "        D5", "      ...", "not ok 1 - parent", "  ---", "  error: '1 subtest failed'", "  ..."]), [{ name: "parent", lines: ["子測試沒過：sub", "D1", "D2", "D3", "D4", "D5"] }]],
  ];
  const load = (src) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "w69m-")), f = path.join(dir, "tk-pool.js"); fs.writeFileSync(f, src);
    try { delete require.cache[f]; return require(f).tapFailDetail } finally { fs.rmSync(dir, { recursive: true, force: true }) } };
  const wrong = (fn) => CASES.filter(([, inp, want]) => { try { return JSON.stringify(fn(inp)) !== JSON.stringify(want) } catch (e) { return true } }).map((c) => c[0]);
  assert.deepEqual(wrong(load(SRC)), [], "對照組：原檔三種都要對");
  const MUTS = [
    ["控制字元", String.raw`s.replace(/[\x00-\x08\x0b-\x1f\x7f]/g, "` + String.fromCharCode(92) + "ufffd" + `").trimEnd()`, "s.trimEnd()"],   /* 反斜線用 fromCharCode 拼：Bash、編輯工具會把字面的反斜線 u 跳脫換成真的字元 */
    ["反引號", " if (/^`[^`]*`$/.test(v)) return v.slice(1, -1);", ""],
    ["子測試", "lines = [].concat(...nested.map(", "lines = lines.concat(...nested.map("],
    ["子測試", "; cap += nested.length }", " }"],
  ];
  for (const [k, a, b] of MUTS) {
    assert.equal(SRC.split(a).length - 1, 1, "改壞前原文要剛好一處：" + a);
    const m = SRC.replace(a, b); assert.notEqual(m, SRC, "改壞沒套上：" + a);
    const w = wrong(load(m)); console.log("改壞（" + k + "）：" + a + " → " + (b || "（刪掉）") + "；對不上的：" + w.join("、"));
    assert.ok(w.includes(k), "拿掉「" + k + "」那段，" + k + "的例子要對不上；實際對不上的：" + w.join("、"));
  }
});
