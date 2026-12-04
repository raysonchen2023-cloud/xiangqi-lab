// W338（12/04）：檢舉 R-、刪除請求 D- 的回條編號帶年份（R-20261204-XXXX），跨年同月日開頭才不會撞號；以前送出的 R-／D-月日-四碼 照認
//   （手機裡「我的檢舉」、待送佇列、fixes.json 的 reports 都可能還有舊編號）。
// 用法：node --test source/xiangqi-lab/tools/test-w338-rid-year-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const LBS = fs.readFileSync(path.join(M, "07x4-lobbysafe.js"), "utf8"), SET = fs.readFileSync(path.join(M, "05-settings.js"), "utf8");
const SNIP = fs.readFileSync(path.join(__dirname, "fixes-export.snippet.js"), "utf8");
/* 從原始碼切出要測的那一行（一行一個定義），在乾淨的環境裡跑 */
const line = (src, head) => { const i = src.indexOf(head); assert.ok(i >= 0, "找不到 " + head); const j = src.indexOf("\n", i); return src.slice(i, j < 0 ? undefined : j) };
const block = (src, head, n) => { const i = src.indexOf(head); assert.ok(i >= 0, "找不到 " + head); let j = i; for (let k = 0; k < n; k++) j = src.indexOf("\n", j) + 1; return src.slice(i, j) };
const ctx = vm.createContext({ crypto: require("crypto").webcrypto, Math, String, Set });
vm.runInContext([
  line(LBS, "const LBS_RID_ABC="), block(LBS, "function lbsRidNew(", 3),
  line(SET, "const SRV_DEL_ABC="), block(SET, "function srvDelRid(", 3),
  line(SET, "function fbqImp("),
  "this.T={LBS_RID_RE,lbsRidNew,SRV_DEL_RE,srvDelRid,fbqImp};",
].join("\n"), ctx);
const T = ctx.T;
const SNIP_RE = (() => { const m = SNIP.match(/const m=\(a\[2\]\|\|""\)\.match\((\/.+?\/)\),s=/); assert.ok(m, "找不到匯出片段的編號比對"); return vm.runInNewContext(m[1]) })();

test("新產的編號帶四位年份：R-／D-年月日-四碼", () => {
  assert.equal(T.lbsRidNew(new Date(2026, 11, 4), () => 0), "R-20261204-2222");
  assert.equal(T.srvDelRid(new Date(2026, 11, 4), () => 0), "D-20261204-2222");
  for (let i = 0; i < 200; i++) { const r = T.lbsRidNew(new Date(2027, 0, 1)), d = T.srvDelRid(new Date(2027, 0, 1)); assert.match(r, T.LBS_RID_RE); assert.match(d, T.SRV_DEL_RE); assert.ok(r.startsWith("R-20270101-") && d.startsWith("D-20270101-")) }
});

test("跨年同月日、同四碼也不會一樣（W338 要修的撞號）", () => {
  const a = T.lbsRidNew(new Date(2026, 11, 4), () => 5), b = T.lbsRidNew(new Date(2027, 11, 4), () => 5);
  assert.notEqual(a, b); assert.equal(a.slice(-4), b.slice(-4));
  assert.notEqual(T.srvDelRid(new Date(2026, 11, 4), () => 5), T.srvDelRid(new Date(2027, 11, 4), () => 5));
});

test("舊格式 R-／D-月日-四碼照認：清單、補送佇列、fixes.json 都接得到", () => {
  for (const s of ["R-1111-7K3Q", "R-20261111-7K3Q"]) { assert.match(s, T.LBS_RID_RE); assert.equal(T.fbqImp({ rid: s }), true, s); assert.equal(("[" + s + "] 🚩 檢舉線上玩家").match(SNIP_RE)[1], s) }
  for (const s of ["D-1111-7K3Q", "D-20261111-7K3Q"]) { assert.match(s, T.SRV_DEL_RE); assert.equal(T.fbqImp({ rid: s }), true, s) }
});

test("格式不對的照樣不認：位數不對、四碼有 0 O 1 I L、前後多字、R／D 混用", () => {
  for (const s of ["R-111-7K3Q", "R-202611-7K3Q", "R-2026111-7K3Q", "R-202611111-7K3Q", "R-20261111-7K3O", "R-20261111-7K31", "[R-20261111-7K3Q]", "R-20261111-7K3Q ", "D-20261111-7K3Q", "r-20261111-7K3Q"]) assert.doesNotMatch(s, T.LBS_RID_RE, s);
  for (const s of ["D-111-7K3Q", "D-202611-7K3Q", "D-20261111-7K3L", "R-20261111-7K3Q"]) assert.doesNotMatch(s, T.SRV_DEL_RE, s);
  for (const s of ["X-20261111-7K3Q", "R-202611-7K3Q", "R20261111-7K3Q", ""]) assert.equal(T.fbqImp({ rid: s }), false, s);
  assert.equal(("[R-202611-7K3Q] 🚩").match(SNIP_RE), null);
});
