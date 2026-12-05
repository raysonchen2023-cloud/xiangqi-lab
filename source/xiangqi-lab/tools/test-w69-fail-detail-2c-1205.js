// W69 後續第 2 步之三的測試（12/05，#575 審查建議：四件新行為都要有測試保護）：tk-pool.js tapFailDetail
//   ① C1 控制字元（0x80～0x9f）也換成 �；② 單引號、雙引號（JSON.parse 失敗時）、含反斜線的反引號字串，把 \t、\x1B、\\ 這類跳脫還原；
//   ③ 子測試很多時，名稱行數最多多算 10 行（總行數上限 maxLines＋10）。
// 最後一項是改壞驗證：把每一段新程式各自拿掉、另存一份載入，對應的例子要對不上；每一種先確認原文剛好一處、改完真的變了，並印出改了什麼。
// 用法：node source/run-tests.js test-w69-fail-detail-2c-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path");
const { tapFailDetail } = require("./tk-pool.js");
const J = (a) => a.join("\n"), BT = "`", BS = "\\", R = "�";
const one = (err) => J(["not ok 1 - x", "  ---", "  error: " + err, "  ..."]);
const subs = (n) => { const L = []; for (let k = 0; k < n; k++) L.push("    not ok " + (k + 1) + " - s" + k, "      ---", "      error: 'e" + k + "'", "      ..."); return J([...L, "not ok 1 - p", "  ---", "  error: '" + n + " subtests failed'", "  ..."]) };
/* [名稱, 輸入, 預期的第一項 lines]；「上限」那項只比行數 */
const CASES = [
  ["C1", one("'a" + String.fromCharCode(0x9b) + "b'"), ["a" + R + "b"]],
  ["單引號跳脫", one("'a" + BS + "tb" + BS + BS + "c'"), ["a\tb" + BS + "c"]],
  ["雙引號失敗", one("\"a" + BS + "x9Bb\""), ["a" + R + "b"]],
  ["反引號跳脫", one(BT + "it's \"q\" " + BS + "tz" + BT), ["it's \"q\" \tz"]],
  ["反引號原樣", one(BT + "it's \"q\"" + BT), ["it's \"q\""]],
  ["上限", subs(30), 15],
];
const check = (fn) => CASES.filter(([, inp, want]) => { try { const d = fn(inp)[0].lines; return typeof want === "number" ? d.length !== want : JSON.stringify(d) !== JSON.stringify(want) } catch (e) { return true } }).map((c) => c[0]);

test("① C1 控制字元（例如 0x9B，終端機當 CSI）換成 �", () => {
  assert.deepEqual(tapFailDetail(CASES[0][1])[0].lines, CASES[0][2]);
});
test("② 跳脫還原：單引號、雙引號 JSON.parse 失敗、含反斜線的反引號；沒有反斜線的反引號照原樣", () => {
  for (const c of CASES.slice(1, 5)) assert.deepEqual(tapFailDetail(c[1])[0].lines, c[2], c[0]);
});
test("③ 30 個子測試沒過：最多 maxLines＋10 行（預設 5＋10＝15）；maxLines 改 3 就是 13", () => {
  assert.equal(tapFailDetail(subs(30))[0].lines.length, 15);
  assert.equal(tapFailDetail(subs(30), 3)[0].lines.length, 13);
  assert.equal(tapFailDetail(subs(2))[0].lines.length, 4, "子測試少的時候照舊全部列出（2 個名稱＋2 行差異）");
});
test("改壞驗證：每一段新程式各自拿掉，對應的例子要對不上；對照組（原檔）全對", () => {
  const SRC = fs.readFileSync(path.join(__dirname, "tk-pool.js"), "utf8");
  const load = (src) => { const dir = fs.mkdtempSync(path.join(os.tmpdir(), "w69c-")), f = path.join(dir, "tk-pool.js"); fs.writeFileSync(f, src);
    try { delete require.cache[f]; return require(f).tapFailDetail } finally { fs.rmSync(dir, { recursive: true, force: true }) } };
  assert.deepEqual(check(load(SRC)), [], "對照組：原檔每一種都要對");
  const MUTS = [
    ["C1", String.raw`.map((s) => s.replace(/[\x80-\x9f]/g, "` + String.fromCharCode(92) + "ufffd\"))", ""],   /* 反斜線用 fromCharCode 拼：編輯工具會把字面的反斜線 u 跳脫換成真的字元 */
    ["單引號跳脫", `return unesc(v.slice(1, -1).replace(/''/g, "'"))`, `return (v.slice(1, -1).replace(/''/g, "'"))`],
    ["雙引號失敗", "catch (e) { return unesc(v.slice(1, -1)) }", "catch (e) { return v.slice(1, -1) }"],
    ["反引號跳脫", String.raw`.test(v) && /\\/.test(v)) return unesc(v.slice(1, -1));`, ".test(v) && false) return 0;"],
    ["上限", "\n    cap = Math.min(cap, maxLines + 10);", ""],
  ];
  for (const [k, a, b] of MUTS) {
    assert.equal(SRC.split(a).length - 1, 1, "改壞前原文要剛好一處：" + a);
    const m = SRC.replace(a, () => b); assert.notEqual(m, SRC, "改壞沒套上：" + a);
    const w = check(load(m)); console.log("改壞（" + k + "）：" + a.trim() + " → " + (b || "（刪掉）") + "；對不上的：" + w.join("、"));
    assert.ok(w.includes(k), "拿掉「" + k + "」那段，" + k + "的例子要對不上；實際對不上的：" + w.join("、"));
  }
});
