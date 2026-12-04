// W288③（開發者 12/03 選單「切小段送＋編號」）：一般意見回饋（沒有 rid）送失敗不能再說「已送出」。
//   xiangqi-db/m/05-settings.js 的意見回饋送出那一段（FEEDBACK_FORM～走棋音效選單）原樣切出來，配假的 sendBeacon／fetch／store／setTimeout：
//   假 sendBeacon 照瀏覽器：「還在送的」beacon 累計超過 64KB（65536）就拒收，每筆送出後過 dur 毫秒（假時間）才送完、釋放額度；
//     dur 是 Infinity＝額度一直不釋放。假 setTimeout 不真的等，只把假時鐘往前推（X.clock.waited 記總共等了多久）。
//   假 fetch 的 "coep"＝App 開了跨網域隔離時的實際情形：資料送到了，但 no-cors fetch 丟 TypeError。
//   ① 小筆：sendBeacon 收下＝送出，文字開頭帶「［F-編號］」；sendBeacon 被拒時退回 fetch，跟 main 一樣有網路時 fetch 丟錯不算失敗（隔離下送到了也丟 TypeError），
//      沒網路才丟錯進佇列；所以隔離＋在途額度用完時，佇列裡的截圖小筆不會擋住後面的 R-、D-
//   ② 大筆（超過 FB_BEACON_MAX）：文字切成小段，每段都在上限內，逐段 sendBeacon，被拒時等額度釋放再試；切段不用 fetch（隔離下會丟錯）；
//      標「［F-編號・第 i／n 段］」，每段只送到一次、段號齊全，接回來跟原文一模一樣；截圖自己一段；! ' ( ) ~ 照實際編碼量；每段最多 44000 字
//   ③ 額度一直不釋放：約 8 秒後整筆丟錯、排回佇列（編號不變、記下送到第幾段），下一輪從那一段接著送；
//      flushFeedback 裡只等約 0.9 秒，這種錯不算斷線，後面的 R-、D- 照送
//   ③ 等待期間就已經存在手機佇列（玩家離開頁面也不丟），畫面說「存在手機裡」；flushFeedback 不會同時再送一次
//   ④ 帶 rid 的檢舉、刪除請求不走這條：W226（#432）起走收件網址，不加 F- 編號、不用 sendBeacon
//   ⑤ 不改呼叫端傳進來的物件；測試環境（W333）「測試：」在每一段最前面；沒有 sendBeacon 的瀏覽器大筆逐段 fetch、有網路時吞掉錯誤
//   改壞驗證（在原始碼字串上換掉一句、不動檔案，取代次數都要是 1，對照組要綠）：見檔尾
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const DB = path.join(__dirname, "..", "..", "xiangqi-db");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const SET0 = rd(path.join(DB, "m/05-settings.js"));
function cut(src, a, b, name) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + name); return src.slice(i, j) }
const J = x => x === undefined ? x : JSON.parse(JSON.stringify(x));
const LIMIT = 65536;

/* 一支假手機。
   beacon："flight"＝照「還在送的累計」額度（預設）、false＝一律拒、"none"＝沒有 sendBeacon；dur：每筆 beacon 幾毫秒（假時間）送完，Infinity＝不釋放
   fetch："ok"、"fail"（斷線，丟 TypeError、沒送到）、"coep"（送到了但丟 TypeError）；rcpt：收件網址回條 "ok" 或沒有（回 opaque）
   host：location.hostname（*.pages.dev＝W333 測試環境）；onSleep：假 setTimeout 每次被叫時先呼叫（測等待期間的狀態） */
function phone(opt, SET) {
  opt = opt || {};
  const ls = new Map(), beacons = [], fetches = [], bells = [], toasts = [], clock = { now: 0, waited: 0, sleeps: 0 };
  const store = { get(k, d) { const v = ls.get("m_" + k); if (v == null) return d; try { return JSON.parse(v) } catch (e) { return d } }, set(k, v) { ls.set("m_" + k, JSON.stringify(v)) } };
  const net = { onLine: opt.onLine !== false, beacon: opt.beacon !== undefined ? opt.beacon : "flight", dur: opt.dur !== undefined ? opt.dur : 500, fetch: opt.fetch || "ok", rcpt: opt.rcpt || "", flight: [] };
  const navigator = { get onLine() { return net.onLine } };
  if (net.beacon !== "none") navigator.sendBeacon = (u, body) => {
    const s = String(body); net.flight = net.flight.filter(f => f.end > clock.now);
    const used = net.flight.reduce((a, f) => a + f.n, 0), ok = net.beacon === "flight" ? used + s.length <= LIMIT : false;
    if (ok) net.flight.push({ n: s.length, end: clock.now + net.dur }); beacons.push({ s, ok, at: clock.now }); return ok
  };
  const ctx = {
    store, navigator, URLSearchParams, encodeURIComponent, decodeURIComponent, Math, Date, Set, Map, Object, Array, String, Error, Promise, JSON, console,
    meInfo: () => ({ id: "dev12345abcd", name: "長安小棋童" }), XQ_BUILD: "20261203-1200", toast: t => toasts.push(t),
    setTimeout: (fn, ms) => { clock.sleeps++; if (opt.onSleep) opt.onSleep(ctx); clock.now += ms; clock.waited += ms; Promise.resolve().then(fn); return clock.sleeps }, clearTimeout: () => { },
    XQNet: { bell: x => bells.push(x), forget: () => true, game: () => null }, location: { hash: "#/", hostname: opt.host || "raysonchen2023-cloud.github.io" },
    fetch: async (u, o) => {
      const s = String(o && o.body);
      if (/script\.google\.com/.test(u)) { fetches.push({ u, s, ok: true, rcpt: true }); if (net.rcpt === "ok") { const rid = new URLSearchParams(s).get("rid"); return { ok: true, status: 200, json: async () => ({ ok: true, no: rid }) } } return { type: "opaque", ok: false, status: 0, json: async () => null } }
      const arrived = net.fetch !== "fail"; fetches.push({ u, s, ok: arrived, keepalive: !!(o && o.keepalive) });
      if (net.fetch !== "ok") throw new TypeError("Failed to fetch"); return { type: "opaque", ok: false, status: 0 }
    },
    beacons, fetches, net, ls, toasts, clock,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(cut(SET || SET0, "const FEEDBACK_FORM=", "// 走棋音效選單", "05-settings.js 的意見回饋送出") + "\n;this.T={sendRecord,flushFeedback,postForm,fbChunks,fbBody,fbqNetErr,fbqSave,FBS,F:FEEDBACK_FORM,MAX:FB_BEACON_MAX};", ctx);
  return ctx;
}
const textOf = (X, s) => new URLSearchParams(s).get(X.T.F.entries.text) || "";
const imgOf = (X, s) => new URLSearchParams(s).get(X.T.F.entries.img);
const queueOf = X => J(X.store.get("fbQueue", [])) || [];
const sentB = X => X.beacons.filter(b => b.ok);   /* 實際送出去的 beacon */
const HEAD = /^(?:測試：)?［(F-[^・］]+)・第 (\d+)／(\d+) 段(?:：截圖)?］/;
const segOf = (X, s) => { const h = HEAD.exec(textOf(X, s)); return h ? { fid: h[1], i: +h[2], n: +h[3] } : null };
const HAN = n => Array.from({ length: n }, (_, i) => "棋子不見了第" + i + "次、").join("").slice(0, n);   /* 中文每字編碼後 9 位元組 */
const BIG = () => ({ type: "🐞 錯誤回報", text: HAN(20000) });

test("① 小筆：sendBeacon 收下＝送出，文字開頭帶「［F-編號］」，原文接在後面；只送一次", async () => {
  const X = phone();
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text: "按鈕壞了" }), true);
  assert.equal(X.beacons.length, 1); assert.equal(X.fetches.length, 0);
  assert.match(textOf(X, X.beacons[0].s), /^［F-[0-9A-Z]{1,6}-[0-9A-Z]{4}］按鈕壞了$/);
  assert.deepEqual(queueOf(X), []);
});

test("① 小筆：sendBeacon 被拒時退回 fetch；有網路時 fetch 丟錯不算失敗（跟 main 一樣），沒網路才丟錯進佇列", async () => {
  const A = phone({ beacon: false, fetch: "ok" });
  assert.equal(await A.T.sendRecord({ type: "💡 建議", text: "x" }), true, "fetch 有回");
  const C = phone({ beacon: false, fetch: "coep" });
  assert.equal(await C.T.sendRecord({ type: "💡 建議", text: "x" }), true, "隔離下送到了但丟 TypeError：有網路不算失敗"); assert.equal(C.fetches.length, 1);
  const B = phone({ beacon: false, fetch: "fail" }); B.net.onLine = false;
  assert.equal(await B.T.sendRecord({ type: "💡 建議", text: "x" }), false, "沒網路、fetch 丟錯不能說已送出");
  assert.equal(queueOf(B).length, 1, "進佇列等補送"); assert.match(queueOf(B)[0].fid, /^F-/, "佇列裡留著編號");
  assert.equal(B.clock.waited, 0, "小筆不等待重試");
});

/* 隔離＋在途額度用完（改壞驗證也用這支）：佇列裡 3 筆截圖小筆（第 3 筆超過在途額度、退回 fetch 丟 TypeError），後面的 R-、D- 要照送 */
const SHOT = i => ({ type: "🐞 錯誤回報", text: "截圖" + i, img: "data:image/jpeg;base64," + "A".repeat(30000), fid: "F-SHOT0" + i + "-ABCD" });
async function chkSmallRD(SET) {
  const X = phone({ fetch: "coep", rcpt: "ok" }, SET);
  X.store.set("fbQueue", [SHOT(1), SHOT(2), SHOT(3), { type: "🚩 檢舉", text: "x", rid: "R-1234-ABCD" }, { type: "🗑 刪除", text: "y", rid: "D-1234-ABCD" }]);
  await X.T.flushFeedback();
  assert.ok(X.beacons.some(b => !b.ok), "前提：真的有一筆超過在途額度被拒、退回 fetch");
  assert.deepEqual(X.fetches.filter(f => f.rcpt).map(f => new URLSearchParams(f.s).get("rid")), ["R-1234-ABCD", "D-1234-ABCD"], "後面的 R-、D- 照送");
  assert.deepEqual(queueOf(X), [], "佇列清空");
}
test("① 隔離＋在途額度用完：佇列裡多筆截圖小筆後面的 R-、D- 照常送出", async () => { await chkSmallRD(SET0) });

/* 多段送出的檢查（改壞驗證也用這支）：額度過一陣子才釋放、fetch 照隔離環境丟錯；切 3 段以上、每段都只經 sendBeacon 送到一次、段號 1～n 齊全、接回來跟原文一樣 */
async function chkMulti(SET, o) {
  const X = phone(Object.assign({ fetch: "coep" }, o), SET), r = BIG(), text = r.text;
  assert.ok(new URLSearchParams({ t: text }).toString().length > LIMIT, "測試輸入真的超過上限");
  assert.equal(await X.T.sendRecord(r), true, "大筆要送得出去");
  const sent = sentB(X), n = sent.length; assert.ok(n >= 3, "切成 3 段以上：" + n);
  assert.equal(X.fetches.length, 0, "切段不用 fetch");
  for (const b of sent) assert.ok(b.s.length <= X.T.MAX, "每段都在 FB_BEACON_MAX 內：" + b.s.length);
  const segs = sent.map(b => segOf(X, b.s));
  assert.ok(segs.every(Boolean), "每段都有標頭"); assert.equal(new Set(segs.map(h => h.fid)).size, 1, "同一個編號");
  assert.deepEqual(segs.map(h => h.i), Array.from({ length: n }, (_, i) => i + 1), "段號 1～n 齊全、各送到一次"); assert.ok(segs.every(h => h.n === n));
  assert.equal(sent.map(b => textOf(X, b.s).replace(/^［[^］]*］/, "")).join(""), text, "接回來跟原文一樣");
  for (const b of sent) assert.equal(new URLSearchParams(b.s).get(X.T.F.entries.type), "🐞 錯誤回報", "每段都帶類型等資料");
  assert.deepEqual(queueOf(X), [], "送完從佇列拿掉");
  return X;
}

test("② 大筆：額度過一陣子才釋放時，被拒的段等一下再試，3 段以上全部各送到一次、段號齊全", async () => {
  const X = await chkMulti(SET0, {});
  assert.ok(X.beacons.some(b => !b.ok), "中間真的有被拒過（測到等待重試）"); assert.ok(X.clock.waited > 0 && X.clock.waited < 8200);
});

test("② 跨網域隔離（no-cors fetch 送到了但丟 TypeError）：切段不走 fetch，不會卡在第 1 段", async () => {
  const X = await chkMulti(SET0, { fetch: "coep", dur: 50 });
  assert.equal(X.fetches.length, 0);
});

/* ! ' ( ) ~ 的檢查（改壞驗證也用這支）：fbChunks 不回 null，每段實際編碼長度都在上限內，接回來跟原文一樣 */
const BANG = "!".repeat(44000), MIX = Array.from({ length: 44000 }, (_, i) => "!'()~"[i % 5]).join("");
async function chkBang(SET) {
  for (const text of [BANG, MIX]) {
    const X = phone({}, SET), L = X.T.fbChunks({ type: "💡 建議", text, fid: "F-TEST01-ABCD" }, X.T.F, "");
    assert.ok(L, "fbChunks 不能回 null（" + text.slice(0, 5) + "…）");
    for (const b of L) assert.ok(b.toString().length <= X.T.MAX, "每段實際編碼長度在上限內：" + b.toString().length);
    assert.equal(await X.T.sendRecord({ type: "💡 建議", text }), true, "整筆送得出去，不會卡在佇列");
    for (const b of sentB(X)) assert.ok(b.s.length <= X.T.MAX, "送出的每段在上限內：" + b.s.length);
    assert.equal(sentB(X).map(b => textOf(X, b.s).replace(/^［[^］]*］/, "")).join(""), text, "接回來跟原文一樣");
  }
}
test("② ! ' ( ) ~ 照實際編碼量：44000 個「!」（和混 ' ( ) ~）不會回 null，每段實際長度都在上限內", async () => { await chkBang(SET0) });

/* 44000 字邊界（改壞驗證也用這支）：45000 個 ASCII 加截圖，第 1 段剛好卡在 44000 字，沒被 fbBody 的 45000 截掉 */
async function chk44k(SET) {
  const X = phone({}, SET), text = "a".repeat(45000), img = "data:image/jpeg;base64," + "A".repeat(29000);
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text, img }), true);
  const parts = sentB(X).filter(b => !imgOf(X, b.s)).map(b => textOf(X, b.s).replace(/^［[^］]*］/, ""));
  assert.equal(parts[0].length, 44000, "第 1 段剛好 44000 字");
  assert.equal(parts.join(""), text, "接回來跟原文一樣（沒被截斷）");
}
test("② 每段最多 44000 字：ASCII 長文加截圖，一段剛好卡在 44000 字邊界", async () => { await chk44k(SET0) });

test("② 大筆附截圖：截圖自己一段（最後一段），文字段不帶圖", async () => {
  const X = phone(), img = "data:image/jpeg;base64," + "A".repeat(29000);
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text: HAN(12000), img }), true);
  const S = sentB(X), last = S.slice(-1)[0].s, n = S.length;
  assert.equal(imgOf(X, last), img); assert.match(textOf(X, last), new RegExp("^［F-[^・]+・第 " + n + "／" + n + " 段：截圖］$"));
  for (const b of S.slice(0, -1)) assert.equal(imgOf(X, b.s), null, "文字段不帶圖");
});

/* 額度一直不釋放（改壞驗證也用這支）：約 8 秒後放棄、整筆丟錯排回佇列、編號不變、記下送到第幾段 */
async function chkStuck(SET) {
  const X = phone({ dur: Infinity }, SET);
  assert.equal(await X.T.sendRecord(BIG()), false, "送不完不能說已送出");
  assert.ok(X.clock.waited >= 7000 && X.clock.waited <= 8500, "約 8 秒後放棄：" + X.clock.waited);
  const q = queueOf(X); assert.equal(q.length, 1, "整筆排回佇列"); assert.match(q[0].fid, /^F-/);
  assert.equal(q[0].fsent, 1, "記下已送到第 1 段"); assert.ok(q[0].ftot >= 3);
  assert.equal(segOf(X, sentB(X)[0].s).fid, q[0].fid, "佇列裡的編號就是送出去那個");
  return X;
}
test("③ 額度一直不釋放：約 8 秒後放棄，整筆丟錯排回佇列、編號不變、記下送到第幾段", async () => {
  const X = phone({ dur: Infinity });
  await assert.rejects(X.T.postForm(BIG()), /sendBeacon 被拒/, "postForm 整筆丟錯");
  await chkStuck(SET0);
});

test("③ 補送從上次沒送到的那一段接著送、編號不變（已送到的不重送）", async () => {
  const X = await chkStuck(SET0), q = queueOf(X), fid = q[0].fid, tot = q[0].ftot;
  X.net.flight = []; X.net.dur = 500; X.beacons.length = 0;
  for (let k = 0; k < 10 && queueOf(X).length; k++) await X.T.flushFeedback();
  assert.deepEqual(queueOf(X), [], "補送完清掉佇列");
  const segs = sentB(X).map(b => segOf(X, b.s));
  assert.ok(segs.every(h => h.fid === fid), "沿用同一個編號");
  assert.deepEqual(segs.map(h => h.i), Array.from({ length: tot - 1 }, (_, i) => i + 2), "只送第 2～n 段，第 1 段不重送");
});

/* flushFeedback 碰到一直不釋放：只等約 0.9 秒、不算斷線，後面的 R-、D- 照送（改壞驗證也用這支） */
async function chkFlushStuck(SET) {
  const X = phone({ dur: Infinity, rcpt: "ok" }, SET);
  X.store.set("fbQueue", [{ type: "🐞 錯誤回報", text: HAN(20000), fid: "F-AAAAAA-BBBB" }, { type: "🚩 檢舉", text: "x", rid: "R-1234-ABCD" }, { type: "🗑 刪除", text: "y", rid: "D-1234-ABCD" }]);
  await X.T.flushFeedback();
  assert.ok(X.clock.waited <= 1000, "補送時只等約 0.9 秒：" + X.clock.waited);
  assert.deepEqual(X.fetches.filter(f => f.rcpt).map(f => new URLSearchParams(f.s).get("rid")), ["R-1234-ABCD", "D-1234-ABCD"], "後面的 R-、D- 照送");
  const q = queueOf(X); assert.equal(q.length, 1, "只留那筆大的"); assert.equal(q[0].fid, "F-AAAAAA-BBBB"); assert.equal(q[0].fsent, 1);
}
test("③ flushFeedback：大筆額度一直不釋放時，「sendBeacon 被拒」不算斷線、只等約 0.9 秒，後面的 R-、D- 照送", async () => {
  const X = phone(); assert.equal(X.T.fbqNetErr(new Error("意見回饋沒送出（sendBeacon 被拒）")), false, "fbqNetErr 不把它當斷線");
  await chkFlushStuck(SET0);
});

/* 跟上 main（#495 W335）：補送中途斷線時，那一筆排到佇列最後，送到第幾段照樣記著（改壞驗證也用這支）。
   第 1 段送出後額度不釋放，第一次等待時把網路切斷：被拒的錯誤在斷線下算連線錯誤，這一輪停下 */
async function chkNetLast(SET) {
  const X = phone({ dur: Infinity, onSleep: c => { c.net.onLine = false } }, SET);
  X.store.set("fbQueue", [{ type: "🐞 錯誤回報", text: HAN(20000), fid: "F-AAAAAA-BBBB" }, { type: "💡 建議", text: "小", fid: "F-CCCCCC-DDDD" }]);
  await X.T.flushFeedback();
  const q = queueOf(X);
  assert.deepEqual(q.map(r => r.fid), ["F-CCCCCC-DDDD", "F-AAAAAA-BBBB"], "斷線的那筆排到最後，後面沒送的照原順序在前");
  assert.equal(q[1].fsent, 1, "排到最後也記著送到第 1 段"); assert.ok(q[1].ftot >= 3);
}
test("③ 跟上 main（W335）：補送中途斷線，大筆排到佇列最後、段數照記", async () => { await chkNetLast(SET0) });

/* 等待期間（改壞驗證也用這支）：第一次等待時，那筆已經在手機佇列，畫面說「存在手機裡」、沒說「已送出」；送完才從佇列拿掉 */
async function chkWaitQueued(SET) {
  let seen = null; const X = phone({ onSleep: c => { if (!seen) seen = { q: queueOf(c), t: c.toasts.slice() } } }, SET);
  assert.equal(await X.T.sendRecord(BIG()), true);
  assert.ok(seen, "真的有等待");
  assert.equal(seen.q.length, 1, "等待期間已經存進佇列（玩家離開頁面也不會丟）"); assert.match(seen.q[0].fid, /^F-/);
  assert.ok(seen.t.some(t => /存在手機裡/.test(t)) && !seen.t.some(t => /已送出/.test(t)), "畫面說存在手機裡：" + seen.t.join("｜"));
  assert.deepEqual(queueOf(X), [], "送完拿掉");
}
test("③ 等待期間：已經存在手機佇列、畫面說「存在手機裡」；送出失敗時 UI 說「已存在手機裡」", async () => {
  await chkWaitQueued(SET0);
  assert.ok(SET0.includes('toast(ok?"✅ 已送出，謝謝你的回饋！":"已存在手機裡，有網路時會自動送出")'), "意見回饋表單：sendRecord 回 false 時說存在手機裡");
  const X = phone({ dur: Infinity }); assert.equal(await X.T.sendRecord(BIG()), false, "送不完回 false（UI 就說存在手機裡）");
  assert.ok(!X.toasts.some(t => /已送出/.test(t)));
});

test("③ 大筆在等待時又跑 flushFeedback：不會同時再送一次，每段只送到一次", async () => {
  let fl = null; const X = phone({ onSleep: c => { if (!fl) fl = c.T.flushFeedback() } });
  assert.equal(await X.T.sendRecord(BIG()), true); await fl;
  const segs = sentB(X).map(b => segOf(X, b.s)); assert.deepEqual(segs.map(h => h.i), Array.from({ length: segs.length }, (_, i) => i + 1), "每段一次");
  assert.deepEqual(queueOf(X), []);
});

test("③ 佇列裡沒有編號的舊紀錄：補送失敗留回佇列時帶上編號，下次補送編號不變", async () => {
  const X = phone({ dur: Infinity }); X.store.set("fbQueue", [{ type: "💡 建議", text: HAN(20000) }]);
  await X.T.flushFeedback(); const q = queueOf(X); assert.equal(q.length, 1); const fid = q[0].fid; assert.match(fid, /^F-/);
  X.net.flight = []; X.net.dur = 500; X.beacons.length = 0;
  for (let k = 0; k < 10 && queueOf(X).length; k++) await X.T.flushFeedback();
  assert.deepEqual(queueOf(X), []); assert.ok(sentB(X).length && sentB(X).every(b => segOf(X, b.s).fid === fid), "補送沿用同一個編號");
});

/* fbqSave：同一個 F- 編號只留最後一份（sendRecord 送到一半更新過段數、比 flushFeedback 晚寫進佇列的那份）（改壞驗證也用這支） */
async function chkSaveLast(SET) {
  const X = phone({}, SET), old = { type: "💡 建議", text: "長文", fid: "F-SAVE01-ABCD" }, upd = { ...old, fsent: 2, ftot: 5 }, other = { type: "💡 建議", text: "別筆", fid: "F-SAVE02-ABCD" };
  X.store.set("fbQueue", [old, upd]);   /* flushFeedback 開始時佇列只有 old；送的期間 sendRecord 寫進更新過的 upd */
  X.T.fbqSave([old, other], [old]);
  const q = queueOf(X); assert.deepEqual(q.filter(r => r.fid === old.fid), [upd], "同一個編號只留一份，而且是最後那份（帶 fsent）");
  assert.ok(q.some(r => r.fid === other.fid), "別筆照留");
}
test("③ fbqSave：同一個 F- 編號只留最後一份", async () => { await chkSaveLast(SET0) });

/* fbqSave：這次開 App 已送完的大筆（FBS.done）不寫回佇列（改壞驗證也用這支） */
async function chkSaveDone(SET) {
  const X = phone({}, SET), done = { type: "💡 建議", text: "送完了", fid: "F-DONE01-ABCD" }, other = { type: "💡 建議", text: "還沒送", fid: "F-DONE02-ABCD" };
  X.T.FBS.done.add(done.fid); X.store.set("fbQueue", [done, other]);
  X.T.fbqSave([done, other], [done, other]);
  assert.deepEqual(queueOf(X).map(r => r.fid), [other.fid], "送完的不寫回去（不然會整筆重送）");
}
test("③ fbqSave：已送完的大筆（FBS.done）不寫回佇列", async () => { await chkSaveDone(SET0) });

test("⑤ 沒有 sendBeacon 的瀏覽器：大筆逐段 fetch；有網路時 fetch 丟錯照小筆舊路吞掉（可能漏段），沒網路才丟錯排回佇列", async () => {
  const A = phone({ beacon: "none" }); assert.equal(await A.T.sendRecord(BIG()), true); assert.ok(A.fetches.length >= 3, "逐段 fetch");
  assert.deepEqual(A.fetches.map(f => segOf(A, f.s).i), Array.from({ length: A.fetches.length }, (_, i) => i + 1));
  const B = phone({ beacon: "none", fetch: "coep" }); assert.equal(await B.T.sendRecord(BIG()), true, "隔離下丟錯但有網路：吞掉"); assert.ok(B.fetches.length >= 3, "每段都送了");
  const C = phone({ beacon: "none", fetch: "fail" }); C.net.onLine = false; assert.equal(await C.T.sendRecord(BIG()), false, "沒網路才丟錯");
  assert.equal(queueOf(C).length, 1);
  const D = phone({ beacon: "none" }); assert.equal(await D.T.sendRecord({ type: "💡 建議", text: "x" }), true); assert.equal(D.fetches.length, 1, "小筆直接 fetch");
});

test("⑤ 不改呼叫端傳進來的物件（sendRecord、postForm、大筆、小筆、測試環境都一樣）", async () => {
  for (const [opt, text] of [[{}, "小筆"], [{}, HAN(20000)], [{ host: "w288.xiangqi-pr-preview.pages.dev" }, HAN(20000)], [{ fetch: "fail", beacon: false }, "送不出去"], [{ dur: Infinity }, HAN(20000)]]) {
    const X = phone(opt), r = { type: "💡 建議", text }, before = JSON.stringify(r);
    await X.T.sendRecord(r); assert.equal(JSON.stringify(r), before, "sendRecord 不能改到呼叫端的物件");
    const r2 = { type: "💡 建議", text }; try { await X.T.postForm(r2) } catch (e) { } assert.equal(JSON.stringify(r2), before, "postForm 不能改到呼叫端的物件");
  }
});

test("⑤ 測試環境（W333）：切段時「測試：」在每一段的最前面（在「［F-」前面）", async () => {
  const X = phone({ host: "w288.xiangqi-pr-preview.pages.dev" }), text = HAN(20000);
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text }), true);
  const S = sentB(X); assert.ok(S.length >= 3);
  for (const b of S) assert.match(textOf(X, b.s), /^測試：［F-[^・]+・第 \d+／\d+ 段］/, "每段開頭是「測試：［F-」");
  assert.equal(S.map(b => textOf(X, b.s).replace(/^測試：［[^］]*］/, "")).join(""), text, "接回來跟原文一樣");
});

test("④ 帶 rid 的檢舉不走這條：W226 收件網址照舊（不加 F- 編號、不用 sendBeacon），收不到回條就丟錯", async () => {
  const X = phone({ fetch: "ok" });
  await assert.rejects(X.T.postForm({ type: "🚩 檢舉", text: "x", rid: "R-1111-AAAA" }), "假 fetch 回 opaque（沒有回條）＝沒送出");
  assert.equal(X.beacons.length, 0, "帶 rid 的不走 sendBeacon");
  assert.equal(X.fetches.length, 1); const b = new URLSearchParams(X.fetches[0].s);
  assert.equal(b.get(X.T.F.entries.text), "x", "不加 F- 編號"); assert.equal(b.get("rid"), "R-1111-AAAA");
  assert.ok(SET0.includes("catch(e){if(!navigator.onLine||rec.rid)throw e}"), "原本那一行原樣還在（test-w158a 的改壞驗證靠它）");
});

/* 改壞驗證：在原始碼字串上換掉一句（不動檔案），印出改了什麼、確認只換到 1 處；壞版本那項要紅，對照組（原版）要綠 */
function mutate(a, b, what) {
  const k = SET0.split(a).length - 1; console.log("改壞：" + what + "｜取代次數 " + k + "｜" + a.slice(0, 70) + " → " + b.slice(0, 70));
  assert.equal(k, 1, "改壞驗證的前提：只找到 1 處"); return SET0.replace(a, b);
}
async function redGreen(bad, chk, name) {
  await assert.rejects(chk(bad), "壞版本要紅：" + name); console.log("  壞版本 " + name + "：紅（如預期）");
  await chk(SET0); console.log("  對照組 " + name + "：綠");
}
test("改壞驗證：拿掉等待重試，多段那項要紅", async () => {
  const bad = mutate("for(const ms of(FBS.flush?FB_WAIT_FLUSH:FB_WAIT)){await fbSleep(ms);if(navigator.sendBeacon(u,b))return true}", "", "拿掉 fbBeacon 的等待重試");
  await redGreen(bad, S => chkMulti(S, {}), "chkMulti（額度過一陣子才釋放）");
});
test("改壞驗證：切段改回逐段 fetch，隔離那項要紅", async () => {
  const bad = mutate('if(navigator.sendBeacon){for(;k<L.length;k++)if(!await fbBeacon(F.action,L[k]))throw no(new Error("意見回饋沒送出（sendBeacon 被拒）"));return}',
    'for(;k<L.length;k++)await fetch(F.action,{method:"POST",mode:"no-cors",body:L[k]});return;', "切段逐段 sendBeacon → 逐段 fetch");
  await redGreen(bad, S => chkMulti(S, { fetch: "coep", dur: 50 }), "chkMulti（跨網域隔離）");
});
test("改壞驗證：等待拉長（不在約 8 秒放棄），一直不釋放那項要紅", async () => {
  await redGreen(mutate("FB_WAIT=[300,600,1200,2400,3600]", "FB_WAIT=[300,600,1200,2400,3600,60000]", "FB_WAIT 多等 60 秒"), chkStuck, "chkStuck");
});
test("改壞驗證：flushFeedback 不縮短等待，R-、D- 那項要紅", async () => {
  await redGreen(mutate("FBS.flush?FB_WAIT_FLUSH:FB_WAIT", "FB_WAIT", "flushFeedback 裡也等滿 8 秒"), chkFlushStuck, "chkFlushStuck");
});
test("改壞驗證：sendRecord 不先存進佇列，等待期間那項要紅", async () => {
  await redGreen(mutate("B.busy.add(rec.fid);fbqPut(rec);", "B.busy.add(rec.fid);", "拿掉先存進佇列"), chkWaitQueued, "chkWaitQueued");
});
test("改壞驗證：補送不接著上次的段數，續送那項要紅", async () => {
  const bad = mutate("let k=rec.ftot===L.length&&rec.fsent>0&&rec.fsent<L.length?rec.fsent:0;", "let k=0;", "補送一律從第 1 段");
  await redGreen(bad, async S => { const X = await chkStuck(S); X.net.flight = []; X.net.dur = 500; X.beacons.length = 0; await X.T.flushFeedback(); assert.equal(segOf(X, sentB(X)[0].s).i, 2, "從第 2 段接著送") }, "續送");
});
test("改壞驗證：大小量法換回 encodeURIComponent，「!」那項要紅", async () => {
  await redGreen(mutate('w=new URLSearchParams([["x",ch]]).toString().length-2', "w=encodeURIComponent(ch).length", "URLSearchParams 量法 → encodeURIComponent"), chkBang, "chkBang");
});
test("改壞驗證：拿掉每段 44000 字上限，邊界那項要紅", async () => {
  await redGreen(mutate("cur.length>=44000", "cur.length>=90000", "44000 → 90000"), chk44k, "chk44k");
});
test("改壞驗證：小筆 fetch 拿掉 catch，隔離＋在途額度那項（R-、D- 照送）要紅", async () => {
  const bad = mutate('try{await fetch(F.action,{method:"POST",mode:"no-cors",body:one})}catch(e){if(!navigator.onLine)throw e}return}', 'await fetch(F.action,{method:"POST",mode:"no-cors",body:one});return}', "小筆 fetch 不吞錯");
  await redGreen(bad, chkSmallRD, "chkSmallRD");
});
test("改壞驗證：fbqSave 同編號改成留第一份，那項要紅", async () => {
  const bad = mutate("L=L.reverse().filter(r=>{const f=r&&r.fid;if(!f)return true;if(seen.has(f))return false;seen.add(f);return true}).reverse();",
    "L=L.filter(r=>{const f=r&&r.fid;if(!f)return true;if(seen.has(f))return false;seen.add(f);return true});", "同編號留第一份");
  await redGreen(bad, chkSaveLast, "chkSaveLast");
});
test("改壞驗證：fbqSave 拿掉 FBS.done 過濾，那項要紅", async () => {
  await redGreen(mutate('if(typeof FBS==="object")L=L.filter(r=>!(r&&r.fid&&FBS.done.has(r.fid)));', "", "拿掉 FBS.done 過濾"), chkSaveDone, "chkSaveDone");
});
test("改壞驗證：斷線時不記段數（stop 前沒套 fbProg），跟上 main 那項要紅", async () => {
  await redGreen(mutate('catch(e){if(typeof fbProg==="function")r=fbProg(r,e);if(fbqNetErr(e))', "catch(e){if(fbqNetErr(e))", "斷線停下前不記段數"), chkNetLast, "chkNetLast");
});
