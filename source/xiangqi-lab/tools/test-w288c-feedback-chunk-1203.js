// W288③（開發者 12/03 選單「切小段送＋編號」）：一般意見回饋（沒有 rid）送失敗不能再說「已送出」。
//   xiangqi-db/m/05-settings.js 的意見回饋送出那一段（FEEDBACK_FORM～走棋音效選單）原樣切出來，配假的 sendBeacon（照瀏覽器：超過 64KB 拒收）／fetch／store：
//   ① 小筆：sendBeacon 收下＝送出，文字開頭帶「［F-編號］」；sendBeacon 被拒時 fetch 有回才算送出，fetch 丟錯＝沒送出、進佇列（原本有網路就當成送出）
//   ② 大筆（超過 FB_BEACON_MAX）：文字切成小段，每段都在上限內、都用 sendBeacon，標「［F-編號・第 i／n 段］」，接回來跟原文一模一樣；截圖自己一段
//   ③ 任一段被拒＝整筆沒送出、進佇列；之後補送整筆、編號不變（開發者用編號去重）
//   ④ 帶 rid 的檢舉、刪除請求不走這條：W226（#432）起走收件網址，不加 F- 編號、不用 sendBeacon（原本那一行照樣留著，給收件網址沒設時用）
//   改壞驗證（postForm 換回 main 版，①②③ 會紅）在 PR 描述照實跑，不寫進這支測試（run-tests 在暫存副本裡跑，讀不到 git）。
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const SET0 = rd(path.join(DB, "m/05-settings.js"));
function cut(src, a, b, name) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + name); return src.slice(i, j) }
const J = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
const LIMIT = 65536;

/* 一支假手機。beacon：true＝照大小收（超過 64KB 拒）、false＝一律拒、數字 n＝第 n 次（從 1 起）起拒收；fetch："ok" 或 "fail" */
function phone(opt, SET) {
  opt = opt || {};
  const ls = new Map(), beacons = [], fetches = [], bells = [];
  const store = { get(k, d) { const v = ls.get("m_" + k); if (v == null) return d; try { return JSON.parse(v) } catch (e) { return d } }, set(k, v) { ls.set("m_" + k, JSON.stringify(v)) } };
  const net = { onLine: opt.onLine !== false, beacon: opt.beacon !== undefined ? opt.beacon : true, fetch: opt.fetch || "ok", n: 0 };
  const navigator = {
    get onLine() { return net.onLine },
    sendBeacon: (u, body) => { const s = String(body); net.n++; const ok = net.beacon === true ? s.length <= LIMIT : net.beacon === false ? false : net.n < net.beacon; beacons.push({ s, ok }); return ok }
  };
  const ctx = {
    store, navigator, URLSearchParams, encodeURIComponent, decodeURIComponent, Math, Date, Set, Map, Object, Array, String, Error, Promise, JSON, console,
    meInfo: () => ({ id: "dev12345abcd", name: "長安小棋童" }), XQ_BUILD: "20261203-1200",
    XQNet: { bell: x => bells.push(x), forget: () => true, game: () => null }, location: { hash: "#/" },
    fetch: async (u, o) => { fetches.push(String(o && o.body)); if (net.fetch === "fail") throw new TypeError("Failed to fetch"); return { type: "opaque", ok: false, status: 0 } },
    beacons, fetches, net, ls,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(cut(SET || SET0, "const FEEDBACK_FORM=", "// 走棋音效選單", "05-settings.js 的意見回饋送出") + "\n;this.T={sendRecord,flushFeedback,postForm,F:FEEDBACK_FORM};", ctx);
  return ctx;
}
const textOf = (X, s) => new URLSearchParams(s).get(X.T.F.entries.text) || "";
const imgOf = (X, s) => new URLSearchParams(s).get(X.T.F.entries.img);
const queueOf = X => J(X.store.get("fbQueue", [])) || [];
const HAN = n => Array.from({ length: n }, (_, i) => "棋子不見了第" + i + "次、").join("").slice(0, n);   /* 中文每字編碼後 9 位元組 */

test("① 小筆：sendBeacon 收下＝送出，文字開頭帶「［F-編號］」，原文接在後面；只送一次", async () => {
  const X = phone();
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text: "按鈕壞了" }), true);
  assert.equal(X.beacons.length, 1); assert.equal(X.fetches.length, 0);
  assert.match(textOf(X, X.beacons[0].s), /^［F-[0-9A-Z]{1,6}-[0-9A-Z]{4}］按鈕壞了$/);
  assert.deepEqual(queueOf(X), []);
});

test("① 小筆：sendBeacon 被拒時 fetch 有回才算送出；fetch 丟錯＝沒送出、進佇列（原本有網路就說已送出）", async () => {
  const A = phone({ beacon: false, fetch: "ok" });
  assert.equal(await A.T.sendRecord({ type: "💡 建議", text: "x" }), true, "fetch 有回");
  const B = phone({ beacon: false, fetch: "fail" });
  assert.equal(await B.T.sendRecord({ type: "💡 建議", text: "x" }), false, "fetch 丟錯不能說已送出");
  assert.equal(queueOf(B).length, 1, "進佇列等補送"); assert.match(queueOf(B)[0].fid, /^F-/, "佇列裡留著編號");
});

test("② 大筆：文字切成小段，每段都在 64KB 內、都走 sendBeacon；同一個編號、第 i／n 段，接回來跟原文一模一樣", async () => {
  const X = phone(), text = HAN(20000), r = { type: "🐞 錯誤回報", text };
  assert.ok(new URLSearchParams({ t: text }).toString().length > LIMIT, "測試輸入真的超過上限");
  assert.equal(await X.T.sendRecord(r), true);
  const n = X.beacons.length; assert.ok(n >= 3, "切成好幾段：" + n); assert.equal(X.fetches.length, 0, "不走 fetch");
  for (const b of X.beacons) { assert.ok(b.s.length <= 60000, "每段都在 FB_BEACON_MAX 內：" + b.s.length); assert.equal(b.ok, true) }
  const heads = X.beacons.map(b => /^［(F-[^・]+)・第 (\d+)／(\d+) 段］/.exec(textOf(X, b.s)));
  assert.ok(heads.every(Boolean), "每段都有標頭"); assert.equal(new Set(heads.map(h => h[1])).size, 1, "同一個編號");
  assert.deepEqual(heads.map(h => +h[2]), Array.from({ length: n }, (_, i) => i + 1)); assert.ok(heads.every(h => +h[3] === n));
  assert.equal(X.beacons.map(b => textOf(X, b.s).replace(/^［[^］]*］/, "")).join(""), text, "接回來跟原文一樣");
  for (const b of X.beacons) assert.equal(new URLSearchParams(b.s).get(X.T.F.entries.type), "🐞 錯誤回報", "每段都帶類型等資料");
});

test("② 大筆附截圖：截圖自己一段（最後一段），文字段不帶圖", async () => {
  const X = phone(), img = "data:image/jpeg;base64," + "A".repeat(29000);
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text: HAN(12000), img }), true);
  const last = X.beacons.slice(-1)[0].s, n = X.beacons.length;
  assert.equal(imgOf(X, last), img); assert.match(textOf(X, last), new RegExp("^［F-[^・]+・第 " + n + "／" + n + " 段：截圖］$"));
  for (const b of X.beacons.slice(0, -1)) assert.equal(imgOf(X, b.s), null, "文字段不帶圖");
});

test("③ 大筆有一段被拒＝整筆沒送出、進佇列；補送整筆、編號不變", async () => {
  const X = phone({ beacon: 2 }), r = { type: "🐞 錯誤回報", text: HAN(20000) };
  assert.equal(await X.T.sendRecord(r), false);
  const q = queueOf(X); assert.equal(q.length, 1); const fid = q[0].fid; assert.match(fid, /^F-/);
  X.net.beacon = true; X.beacons.length = 0; await X.T.flushFeedback();
  assert.deepEqual(queueOf(X), [], "補送成功清掉佇列");
  assert.ok(X.beacons.length >= 3 && X.beacons.every(b => textOf(X, b.s).startsWith("［" + fid + "・")), "補送沿用同一個編號");
});

test("④ 帶 rid 的檢舉不走這條：W226 收件網址照舊（不加 F- 編號、不用 sendBeacon），收不到回條就丟錯", async () => {
  const X = phone({ beacon: true, fetch: "ok" });
  await assert.rejects(X.T.postForm({ type: "🚩 檢舉", text: "x", rid: "R-1111-AAAA" }), "假 fetch 回 opaque（沒有回條）＝沒送出");
  assert.equal(X.beacons.length, 0, "帶 rid 的不走 sendBeacon");
  assert.equal(X.fetches.length, 1); const b = new URLSearchParams(X.fetches[0]);
  assert.equal(b.get(X.T.F.entries.text), "x", "不加 F- 編號"); assert.equal(b.get("rid"), "R-1111-AAAA");
  assert.ok(SET0.includes("catch(e){if(!navigator.onLine||rec.rid)throw e}"), "原本那一行原樣還在（test-w158a 的改壞驗證靠它）");
});

