// W261 #569 審查不擋第 1 點（12/05，iMac Claude 2）：網頁版（m/07m6-acct.js）、Android（XQAuthPlugin.java）寫死的 Apple／Google 用戶端 ID，
// 要在帳號 Worker（tools/xq-account/wrangler.toml）的 APPLE_AUDS／GOOGLE_AUDS 裡，Apple 網頁登入的 Services ID 也要等於 APPLE_SERVICES_ID；
// 不然登入時 Worker 驗 id_token 的 aud 不符，一律回 401，CI 卻照樣綠。最後一項是改壞驗證：把網頁版的 Google 用戶端 ID 改錯一個字，要被抓到。
// 用法：node source/run-tests.js test-w261-client-ids-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const S = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(S, p), "utf8").replace(/\r\n/g, "\n");
const WEB = "xiangqi-db/m/07m6-acct.js", AND = "xiangqi-android/android/app/src/main/java/com/raysonchen/xiangqiqianqiu/XQAuthPlugin.java", TOML = "xiangqi-lab/tools/xq-account/wrangler.toml";
const tomlList = (t, k) => { const m = new RegExp("^" + k + ' = "([^"]*)"', "m").exec(t); assert.ok(m, TOML + " 要有 " + k); return m[1].split(",").map((s) => s.trim()).filter(Boolean) };
const tomlOne = (t, k) => tomlList(t, k)[0] || "";
/* 回傳對不上的地方（空陣列＝全部對得上） */
function problems(web, and, toml) {
  const out = [], gA = tomlList(toml, "GOOGLE_AUDS"), aA = tomlList(toml, "APPLE_AUDS"), aSid = tomlOne(toml, "APPLE_SERVICES_ID");
  const w = /const ACCT_APPLE_SID="([^"]*)",ACCT_GOOGLE_CID="([^"]*)";/.exec(web); assert.ok(w, WEB + " 要有 ACCT_APPLE_SID、ACCT_GOOGLE_CID");
  const ag = /static final String GOOGLE_CLIENT_ID = "([^"]*)";/.exec(and), aa = /static final String APPLE_SERVICES_ID = "([^"]*)";/.exec(and);
  assert.ok(ag && aa, AND + " 要有 GOOGLE_CLIENT_ID、APPLE_SERVICES_ID");
  if (w[2] && !gA.includes(w[2])) out.push("網頁版 Google 用戶端不在 GOOGLE_AUDS：" + w[2]);
  if (ag[1] && !gA.includes(ag[1])) out.push("Android Google 用戶端不在 GOOGLE_AUDS：" + ag[1]);
  for (const [who, sid] of [["網頁版", w[1]], ["Android", aa[1]]]) if (sid) {
    if (!aA.includes(sid)) out.push(who + " Apple Services ID 不在 APPLE_AUDS：" + sid);
    if (sid !== aSid) out.push(who + " Apple Services ID 跟 APPLE_SERVICES_ID 不同：" + sid + " ≠ " + aSid);
  }
  return out;
}
const WEB0 = rd(WEB), AND0 = rd(AND), TOML0 = rd(TOML);

test("網頁版、Android 的 Apple／Google 用戶端 ID 都在 Worker 的 aud 清單裡，Apple Services ID 一致", () => {
  assert.deepEqual(problems(WEB0, AND0, TOML0), []);
});
test("現在三處都填了（#569 開放登入後）：網頁、Android 的 Google 用戶端 ID 不是空的", () => {
  assert.match(WEB0, /ACCT_GOOGLE_CID="[^"]+"/);
  assert.match(AND0, /GOOGLE_CLIENT_ID = "[^"]+"/);
});
test("改壞驗證：網頁版 Google 用戶端 ID 改錯一個字、Android 的 Apple Services ID 改掉，都要被抓到", () => {
  const cid = /ACCT_GOOGLE_CID="([^"]+)"/.exec(WEB0)[1], bad = cid.replace(/^(\d+)-./, (m, n) => n + "-" + (m.endsWith("z") ? "y" : "z"));
  assert.notEqual(bad, cid, "要真的改到");
  const W2 = WEB0.replace(cid, bad); assert.notEqual(W2, WEB0);
  const p1 = problems(W2, AND0, TOML0); console.log("改壞：網頁版 Google 用戶端 " + cid + " → " + bad + "；抓到：" + p1.join("；"));
  assert.ok(p1.some((s) => s.startsWith("網頁版 Google")), "改錯要被抓到");
  const A2 = AND0.replace(/APPLE_SERVICES_ID = "[^"]*"/, 'APPLE_SERVICES_ID = "com.example.wrong"'); assert.notEqual(A2, AND0);
  const p2 = problems(WEB0, A2, TOML0); console.log("改壞：Android Apple Services ID → com.example.wrong；抓到：" + p2.join("；"));
  assert.ok(p2.some((s) => s.startsWith("Android Apple")));
});
