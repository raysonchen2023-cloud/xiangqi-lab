// 12/08 P2（iMac Claude 1）：設定 → 鎖匣「☁ 帳號」四顆按鈕沒有樣式、擠成一行字；同天開發者手機跳「沒有同步成功」看不出原因。
//   a 按鈕：立即同步／還原上一份／登出／刪除帳號都套設定頁的 btn（整列寬），刪除帳號用紅字框；訪客的「還原上一份」也一樣。
//   b 失敗原因：上傳回非 200（409、413 以外）記下 HTTP 代碼；連不上記 0；設定頁顯示「上次同步失敗：時間（代碼 N／連不上伺服器）」，比上次成功晚才顯示。
//   c 「立即同步」提示分清楚：401 變回沒登入＝「登入已過期，請重新登入」；正在同步＝「正在同步，等一下再看」；其他失敗帶代碼。
//   d 英文版翻得出新字串。
// 最後一項是改壞驗證：把修正換回原寫法，同一套情境要判失敗。
// 用法：node source/run-tests.js test-acct-set-btn-1208.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const URL = "https://acct.test";
const SRC = rd("07m6-acct.js").replace(/const XQ_ACCT_URL="[^"]*";/, () => 'const XQ_ACCT_URL="' + URL + '";');
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 假手機：opt.api＝(method,path)=>[status,json]，丟 "throw" 就模擬連不上 */
function phone(opt, S) {
  opt = opt || {};
  const ls = new Map([["m_xp", "5"]]), toasts = [];
  const store = { get(k, d) { const v = ls.get("m_" + k); return v == null ? d : JSON.parse(v) }, set(k, v) { ls.set("m_" + k, JSON.stringify(v)) } };
  if (opt.login !== false) store.set("acct", { provider: "apple", uid: "u1", session: "S", expiresAt: Date.now() + 864e5, lastSync: opt.lastSync || 0, version: 1, hash: "" });
  const fetch = async (u, o) => { const r = (opt.api || (() => [500, {}]))(o.method, u.replace(URL, "")); if (r === "throw") throw new Error("net"); return { status: r[0], json: async () => r[1] } };
  const styles = [];
  const ctx = vm.createContext({
    console, TextEncoder, TextDecoder, crypto: crypto.webcrypto, fetch, store,
    XQSave: { dump: () => ({ m_xp: "5" }) }, XF_DROP: [],
    navigator: { onLine: true }, location: { origin: "https://x.test", pathname: "/" },
    window: {}, document: { getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], head: { append: s => styles.push(s) }, createElement: () => ({ style: {} }), addEventListener() {} },
    setTimeout: () => 0, setInterval: () => 0, addEventListener() {},
    xfGamesAll: async () => ({}), slotAll: async () => ({}), xfB64: u => Buffer.from(u).toString("base64"), xfZip: async u => u,
    legendState: () => ({ n: 1 }), xpInfo: () => ({ L: 1 }), journey: () => null,
    modal() {}, toast: t => toasts.push(t), esc: s => String(s), vibrate() {}, indexedDB: undefined,
  });
  vm.runInContext(S || SRC, ctx);
  return { ctx, store, toasts, styles };
}
const run = (P, e) => vm.runInContext(e, P.ctx);
const btn = (h, id) => { const m = h.match(new RegExp('<button[^>]*id="' + id + '"[^>]*>')); assert.ok(m, "找不到按鈕 " + id); return (m[0].match(/class="([^"]*)"/) || [, ""])[1].split(/\s+/) };

test("a：登入後四顆按鈕都套 btn＋acc-ab（整列寬），刪除帳號多 del（紅框）；CSS 有 #acSet .acc-ab 規則", () => {
  const P = phone({}), h = run(P, "acctSetBody()");
  for (const id of ["accSy", "accRs", "accOut", "accDel"]) { const c = btn(h, id); assert.ok(c.includes("btn") && c.includes("acc-ab"), id + " 的 class：" + c.join(" ")) }
  assert.ok(btn(h, "accDel").includes("del"));
  assert.ok(!btn(h, "accSy").includes("ghost"), "立即同步是主要按鈕，不要 ghost");
  run(P, "acctCss()");
  const css = P.styles.map(s => s.textContent).join("");
  assert.match(css, /#acSet \.acc-ab\{display:block;width:100%/);
  assert.match(css, /#acSet \.acc-ab\.del\{color:var\(--red\)/);
});

test("a：訪客的「還原上一份」也套 btn ghost acc-ab", () => {
  const P = phone({ login: false }), h = run(P, "acctSetBody()");
  const c = btn(h, "accRs"); assert.ok(c.includes("btn") && c.includes("ghost") && c.includes("acc-ab"));
});

test("b＋c：上傳回 500＝記下代碼 500，設定頁顯示、提示帶代碼", async () => {
  const P = phone({ api: () => [500, {}] });
  assert.equal(await run(P, "acctSync('force')"), "fail");
  assert.equal(P.store.get("acct").lastErr.code, 500);
  assert.match(run(P, "acctSetBody()"), /上次同步失敗：.+（代碼 500）/);
  assert.equal(run(P, "acctSyncMsg('fail',false)"), "沒有同步成功（代碼 500），等一下再試");
});

test("b：連不上（fetch 丟錯）＝代碼 0，顯示「連不上伺服器」", async () => {
  const P = phone({ api: () => "throw" });
  assert.equal(await run(P, "acctSync('force')"), "fail");
  assert.equal(P.store.get("acct").lastErr.code, 0);
  assert.match(run(P, "acctSetBody()"), /上次同步失敗：.+（連不上伺服器）/);
  assert.equal(run(P, "acctSyncMsg('fail',false)"), "沒有同步成功，等一下再試");
});

test("b：上次成功比失敗晚＝不顯示失敗那行", async () => {
  const P = phone({ api: () => [500, {}] });
  await run(P, "acctSync('force')");
  const a = P.store.get("acct"); a.lastSync = a.lastErr.at + 1000; P.store.set("acct", a);
  assert.doesNotMatch(run(P, "acctSetBody()"), /上次同步失敗/);
});

test("c：401＝變回沒登入，提示「登入已過期，請重新登入」；正在同步＝「正在同步，等一下再看」；成功照舊", async () => {
  const P = phone({ api: () => [401, {}] });
  assert.equal(await run(P, "acctSync('force')"), "fail");
  assert.equal(P.store.get("acct", null), null);
  assert.equal(run(P, "acctSyncMsg('fail',false)"), "登入已過期，請重新登入");
  const Q = phone({});
  assert.equal(run(Q, "acctSyncMsg('skip',true)"), "正在同步，等一下再看");
  assert.equal(run(Q, "acctSyncMsg('ok',false)"), "☁ 同步好了");
  assert.equal(run(Q, "acctSyncMsg('big',false)"), "存檔太大（超過 2 MB），沒辦法上傳");
});

test("d：英文字典翻得出新字串", () => {
  const I = rd("07i18n.js");
  for (const k of ["登入已過期，請重新登入", "正在同步，等一下再看"]) assert.ok(I.includes('"' + k + '":"'), "字典缺 " + k);
  const rx = l => { const m = I.split("\n").find(x => x.includes(l)); assert.ok(m, "找不到規則 " + l); return vm.runInNewContext("(" + m.trim().replace(/,\s*(\/\*.*\*\/)?\s*$/, "").replace(/^\[/, "[") + ")") };
  const r1 = rx("/^上次同步失敗："), r2 = rx("/^沒有同步成功（代碼");
  const t1 = "上次同步失敗：2026/12/8 20:41:00（代碼 503）", t2 = "上次同步失敗：2026/12/8 20:41:00（連不上伺服器）";
  assert.equal(r1[1](t1.match(r1[0])), "Last sync failed: 2026/12/8 20:41:00 (code 503)");
  assert.equal(r1[1](t2.match(r1[0])), "Last sync failed: 2026/12/8 20:41:00 (couldn't reach the server)");
  assert.equal(r2[1]("沒有同步成功（代碼 500），等一下再試".match(r2[0])), "Sync didn't work (code 500); try again later");
});

test("改壞驗證：按鈕換回沒 class、不記失敗代碼，上面的情境要判失敗", async () => {
  const B1 = swap(SRC, '<button type="button" class="btn ghost acc-ab del" id="accDel">', '<button type="button" class="warn" id="accDel">');
  const h = run(phone({}, B1), "acctSetBody()");
  assert.ok(!btn(h, "accDel").includes("acc-ab"), "改壞版應該沒有 acc-ab");
  const B2 = swap(SRC, 'if(r.st!==413)acctSet({lastErr:{at:Date.now(),code:r.st|0}});', '');
  const P = phone({ api: () => [500, {}] }, B2);
  await run(P, "acctSync('force')");
  assert.equal(P.store.get("acct").lastErr, undefined, "改壞版不該有 lastErr");
  assert.equal(run(P, "acctSyncMsg('fail',false)"), "沒有同步成功，等一下再試", "改壞版看不到代碼");
});
