// W288③（開發者 12/03 選單「切小段送＋編號」）：一般意見回饋（沒有 rid）送失敗不能再說「已送出」。
//   xiangqi-db/m/05-settings.js 的意見回饋送出那一段（FEEDBACK_FORM～走棋音效選單）原樣切出來，配假的 sendBeacon／fetch／store：
//   假 sendBeacon 照瀏覽器：同一頁「累計」超過 64KB（65536）就拒收；另外也測完全沒有 sendBeacon 的瀏覽器。
//   ① 小筆：sendBeacon 收下＝送出，文字開頭帶「［F-編號］」；sendBeacon 被拒時 fetch 有回才算送出，fetch 丟錯＝沒送出、進佇列
//   ② 大筆（超過 FB_BEACON_MAX）：文字切成小段，每段都在上限內、逐段用 fetch 送（不用 sendBeacon，累計額度會擋第 2 段起），
//      標「［F-編號・第 i／n 段］」，每段只送一次、段號齊全，接回來跟原文一模一樣；截圖自己一段；! ' ( ) ~ 照實際編碼量大小
//   ③ 任一段 fetch 丟錯＝整筆沒送出、進佇列；之後補送整筆、編號不變（開發者用編號去重）
//   ④ 帶 rid 的檢舉、刪除請求不走這條：W226（#432）起走收件網址，不加 F- 編號、不用 sendBeacon
//   ⑤ 不改呼叫端傳進來的物件；測試環境（W333）「測試：」在每一段最前面
//   改壞驗證（在原始碼字串上換掉一句、不動檔案）：逐段 fetch 換回逐段 sendBeacon → ② 多段紅；量法換回 encodeURIComponent → 「!」那項紅
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const SET0 = rd(path.join(DB, "m/05-settings.js"));
function cut(src, a, b, name) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + name); return src.slice(i, j) }
const J = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
const LIMIT = 65536;

/* 一支假手機。beacon："cum"＝照瀏覽器累計額度（同一頁累計超過 64KB 拒）、false＝一律拒、"none"＝沒有 sendBeacon；
   fetch："ok"、"fail"、數字 n＝第 n 次（從 1 起）丟錯、其他照收；host：location.hostname（*.pages.dev＝W333 測試環境） */
function phone(opt, SET) {
  opt = opt || {};
  const ls = new Map(), beacons = [], fetches = [], bells = [];
  const store = { get(k, d) { const v = ls.get("m_" + k); if (v == null) return d; try { return JSON.parse(v) } catch (e) { return d } }, set(k, v) { ls.set("m_" + k, JSON.stringify(v)) } };
  const net = { onLine: opt.onLine !== false, beacon: opt.beacon !== undefined ? opt.beacon : "cum", fetch: opt.fetch || "ok", used: 0, nf: 0 };
  const navigator = { get onLine() { return net.onLine } };
  if (net.beacon !== "none") navigator.sendBeacon = (u, body) => { const s = String(body); const ok = net.beacon === "cum" ? net.used + s.length <= LIMIT : false; if (ok) net.used += s.length; beacons.push({ s, ok }); return ok };
  const ctx = {
    store, navigator, URLSearchParams, encodeURIComponent, decodeURIComponent, Math, Date, Set, Map, Object, Array, String, Error, Promise, JSON, console,
    meInfo: () => ({ id: "dev12345abcd", name: "長安小棋童" }), XQ_BUILD: "20261203-1200",
    XQNet: { bell: x => bells.push(x), forget: () => true, game: () => null }, location: { hash: "#/", hostname: opt.host || "raysonchen2023-cloud.github.io" },
    fetch: async (u, o) => { net.nf++; const bad = net.fetch === "fail" || net.fetch === net.nf; fetches.push({ s: String(o && o.body), ok: !bad, keepalive: !!(o && o.keepalive) }); if (bad) throw new TypeError("Failed to fetch"); return { type: "opaque", ok: false, status: 0 } },
    beacons, fetches, net, ls,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(cut(SET || SET0, "const FEEDBACK_FORM=", "// 走棋音效選單", "05-settings.js 的意見回饋送出") + "\n;this.T={sendRecord,flushFeedback,postForm,fbChunks,fbBody,F:FEEDBACK_FORM,MAX:FB_BEACON_MAX};", ctx);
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

/* 多段送出的檢查（改壞驗證也用這支）：beacon 照累計額度，切 3 段以上、每段都只經 fetch 送一次、段號 1～n 齊全、接回來跟原文一樣 */
async function chkMulti(SET, beacon) {
  const X = phone({ beacon }, SET), text = HAN(20000), r = { type: "🐞 錯誤回報", text };
  assert.ok(new URLSearchParams({ t: text }).toString().length > LIMIT, "測試輸入真的超過上限");
  assert.equal(await X.T.sendRecord(r), true, "大筆要送得出去");
  const sent = X.fetches.filter(f => f.ok), n = sent.length; assert.ok(n >= 3, "切成 3 段以上：" + n);
  assert.equal(X.beacons.length, 0, "切段時不用 sendBeacon"); assert.equal(X.fetches.length, n, "每段只送一次");
  for (const f of sent) { assert.ok(f.s.length <= X.T.MAX, "每段都在 FB_BEACON_MAX 內：" + f.s.length); assert.equal(f.keepalive, false, "不用 keepalive（同一個累計額度）") }
  const heads = sent.map(f => /^［(F-[^・]+)・第 (\d+)／(\d+) 段］/.exec(textOf(X, f.s)));
  assert.ok(heads.every(Boolean), "每段都有標頭"); assert.equal(new Set(heads.map(h => h[1])).size, 1, "同一個編號");
  assert.deepEqual(heads.map(h => +h[2]).sort((x, y) => x - y), Array.from({ length: n }, (_, i) => i + 1), "段號 1～n 齊全、不重複"); assert.ok(heads.every(h => +h[3] === n));
  assert.equal(sent.map(f => textOf(X, f.s).replace(/^［[^］]*］/, "")).join(""), text, "接回來跟原文一樣");
  for (const f of sent) assert.equal(new URLSearchParams(f.s).get(X.T.F.entries.type), "🐞 錯誤回報", "每段都帶類型等資料");
  assert.deepEqual(queueOf(X), []);
}
const BANG = "!".repeat(44000), MIX = Array.from({ length: 44000 }, (_, i) => "!'()~"[i % 5]).join("");
/* ! ' ( ) ~ 的檢查（改壞驗證也用這支）：fbChunks 不回 null，每段實際編碼長度都在上限內，接回來跟原文一樣 */
async function chkBang(SET) {
  for (const text of [BANG, MIX]) {
    const X = phone({}, SET), L = X.T.fbChunks({ type: "💡 建議", text, fid: "F-TEST01-ABCD" }, X.T.F, "");
    assert.ok(L, "fbChunks 不能回 null（" + text.slice(0, 5) + "…）");
    for (const b of L) assert.ok(b.toString().length <= X.T.MAX, "每段實際編碼長度在上限內：" + b.toString().length);
    assert.equal(await X.T.sendRecord({ type: "💡 建議", text }), true, "整筆送得出去，不會卡在佇列");
    for (const f of X.fetches) assert.ok(f.s.length <= X.T.MAX, "送出的每段在上限內：" + f.s.length);
    assert.equal(X.fetches.map(f => textOf(X, f.s).replace(/^［[^］]*］/, "")).join(""), text, "接回來跟原文一樣");
  }
}

test("② 大筆：切成 3 段以上、逐段 fetch 各送一次，段號 1～n 齊全，接回來跟原文一樣（sendBeacon 照累計額度）", async () => { await chkMulti(SET0, "cum") });

test("② 大筆：瀏覽器完全沒有 sendBeacon 也送得出去（不丟「太長」）；小筆直接走 fetch", async () => {
  await chkMulti(SET0, "none");
  const X = phone({ beacon: "none" }); assert.equal(await X.T.sendRecord({ type: "💡 建議", text: "x" }), true); assert.equal(X.fetches.length, 1);
});

test("① 小筆：sendBeacon 累計額度用完被拒時，退回 fetch 照樣送出", async () => {
  const X = phone();
  assert.equal(await X.T.sendRecord({ type: "💡 建議", text: HAN(6000) }), true);
  assert.equal(await X.T.sendRecord({ type: "💡 建議", text: HAN(6000) }), true, "第二筆 beacon 超過累計額度被拒，走 fetch");
  assert.deepEqual(X.beacons.map(b => b.ok), [true, false]); assert.equal(X.fetches.length, 1);
});

test("② ! ' ( ) ~ 照實際編碼量：44000 個「!」（和混 ' ( ) ~）不會回 null，每段實際長度都在上限內", async () => { await chkBang(SET0) });

test("② 大筆附截圖：截圖自己一段（最後一段），文字段不帶圖", async () => {
  const X = phone(), img = "data:image/jpeg;base64," + "A".repeat(29000);
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text: HAN(12000), img }), true);
  const last = X.fetches.slice(-1)[0].s, n = X.fetches.length;
  assert.equal(imgOf(X, last), img); assert.match(textOf(X, last), new RegExp("^［F-[^・]+・第 " + n + "／" + n + " 段：截圖］$"));
  for (const f of X.fetches.slice(0, -1)) assert.equal(imgOf(X, f.s), null, "文字段不帶圖");
});

test("③ 大筆有一段 fetch 丟錯＝整筆丟錯、進佇列；補送整筆、編號不變", async () => {
  const X = phone({ fetch: 2 }), r = { type: "🐞 錯誤回報", text: HAN(20000) };
  await assert.rejects(X.T.postForm(r), /Failed to fetch/, "postForm 整筆丟錯");
  X.fetches.length = 0; X.net.nf = 0;
  assert.equal(await X.T.sendRecord(r), false);
  const q = queueOf(X); assert.equal(q.length, 1); const fid = q[0].fid; assert.match(fid, /^F-/);
  assert.ok(X.fetches.filter(f => f.ok).every(f => textOf(X, f.s).startsWith("［" + fid + "・")), "第一次送出的段就是這個編號");
  X.net.fetch = "ok"; X.fetches.length = 0; await X.T.flushFeedback();
  assert.deepEqual(queueOf(X), [], "補送成功清掉佇列");
  assert.ok(X.fetches.length >= 3 && X.fetches.every(f => textOf(X, f.s).startsWith("［" + fid + "・")), "補送沿用同一個編號");
});

test("③ 佇列裡沒有編號的舊紀錄：補送失敗留回佇列時帶上編號，下次補送編號不變", async () => {
  const X = phone({ fetch: "fail", beacon: false }); X.store.set("fbQueue", [{ type: "💡 建議", text: "舊的" }]);
  await X.T.flushFeedback(); const q = queueOf(X); assert.equal(q.length, 1); const fid = q[0].fid; assert.match(fid, /^F-/);
  X.net.fetch = "ok"; X.fetches.length = 0; await X.T.flushFeedback();
  assert.deepEqual(queueOf(X), []); assert.ok(textOf(X, X.fetches[0].s).startsWith("［" + fid + "］"));
});

test("⑤ 不改呼叫端傳進來的物件（sendRecord、postForm、大筆、小筆、測試環境都一樣）", async () => {
  for (const [opt, text] of [[{}, "小筆"], [{}, HAN(20000)], [{ host: "w288.xiangqi-pr-preview.pages.dev" }, HAN(20000)], [{ fetch: "fail", beacon: false }, "送不出去"]]) {
    const X = phone(opt), r = { type: "💡 建議", text }, before = JSON.stringify(r);
    await X.T.sendRecord(r); assert.equal(JSON.stringify(r), before, "sendRecord 不能改到呼叫端的物件");
    const r2 = { type: "💡 建議", text }; try { await X.T.postForm(r2) } catch (e) { } assert.equal(JSON.stringify(r2), before, "postForm 不能改到呼叫端的物件");
  }
});

test("⑤ 測試環境（W333）：切段時「測試：」在每一段的最前面（在「［F-」前面）", async () => {
  const X = phone({ host: "w288.xiangqi-pr-preview.pages.dev" }), text = HAN(20000);
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text }), true);
  assert.ok(X.fetches.length >= 3);
  for (const f of X.fetches) assert.match(textOf(X, f.s), /^測試：［F-[^・]+・第 \d+／\d+ 段］/, "每段開頭是「測試：［F-」");
  assert.equal(X.fetches.map(f => textOf(X, f.s).replace(/^測試：［[^］]*］/, "")).join(""), text, "接回來跟原文一樣");
});

/* 改壞驗證：在原始碼字串上換掉一句（不動檔案），印出改了什麼、確認只換到 1 處；壞版本那項要紅，對照組（原版）要綠 */
function mutate(a, b, what) {
  const k = SET0.split(a).length - 1; console.log("改壞：" + what + "｜取代次數 " + k + "｜" + a.slice(0, 60) + " → " + b.slice(0, 60));
  assert.equal(k, 1, "改壞驗證的前提：只找到 1 處"); return SET0.replace(a, b);
}
test("改壞驗證：逐段 fetch 換回逐段 sendBeacon，多段那項要紅；對照組綠", async () => {
  const bad = mutate('for(const b of L)await fetch(F.action,{method:"POST",mode:"no-cors",body:b});return}', 'for(const b of L)if(!navigator.sendBeacon(F.action,b))throw new Error("意見回饋沒送出（sendBeacon 被拒）");return}', "逐段 fetch → 逐段 sendBeacon");
  await assert.rejects(chkMulti(bad, "cum"), "壞版本：第 2 段起被累計額度擋下"); console.log("  壞版本 chkMulti(累計額度)：紅（如預期）");
  await assert.rejects(chkMulti(bad, "none"), "壞版本：沒有 sendBeacon 送不出去"); console.log("  壞版本 chkMulti(沒有 sendBeacon)：紅（如預期）");
  await chkMulti(SET0, "cum"); console.log("  對照組 chkMulti：綠");
});
test("改壞驗證：大小量法換回 encodeURIComponent，「!」那項要紅；對照組綠", async () => {
  const bad = mutate('w=new URLSearchParams([["x",ch]]).toString().length-2', "w=encodeURIComponent(ch).length", "URLSearchParams 量法 → encodeURIComponent");
  await assert.rejects(chkBang(bad), "壞版本：! 少算、fbChunks 回 null"); console.log("  壞版本 chkBang：紅（如預期）");
  await chkBang(SET0); console.log("  對照組 chkBang：綠");
});

test("④ 帶 rid 的檢舉不走這條：W226 收件網址照舊（不加 F- 編號、不用 sendBeacon），收不到回條就丟錯", async () => {
  const X = phone({ beacon: "cum", fetch: "ok" });
  await assert.rejects(X.T.postForm({ type: "🚩 檢舉", text: "x", rid: "R-1111-AAAA" }), "假 fetch 回 opaque（沒有回條）＝沒送出");
  assert.equal(X.beacons.length, 0, "帶 rid 的不走 sendBeacon");
  assert.equal(X.fetches.length, 1); const b = new URLSearchParams(X.fetches[0].s);
  assert.equal(b.get(X.T.F.entries.text), "x", "不加 F- 編號"); assert.equal(b.get("rid"), "R-1111-AAAA");
  assert.ok(SET0.includes("catch(e){if(!navigator.onLine||rec.rid)throw e}"), "原本那一行原樣還在（test-w158a 的改壞驗證靠它）");
});

