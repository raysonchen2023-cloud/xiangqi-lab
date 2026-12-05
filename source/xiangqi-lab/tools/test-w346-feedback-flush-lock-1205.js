// W346（P3 雜項）#509 審查前 3 點：意見回饋補送（xiangqi-db/m/05-settings.js）會「重複送」的三個情形。
//   ① 兩個 flushFeedback 同時跑（開 App 8 秒那次＋恢復連線那次）：大筆第 1 段送兩次 → flushFeedback 互斥，第二個呼叫拿同一個 promise，跑完再補跑一輪
//   ② 沒有編號的舊紀錄：兩輪補送重疊、或送到一半關掉 App，會拿到兩個不同的 F- 編號 → 開始送之前先給好編號、寫回佇列
//   ③ FBS.flush 是全域的：補送途中玩家手動送大筆，被拒時的等待也縮成約 0.9 秒 → 手動送的段落記在 FBS.man，fbBeacon 照手動的等法（約 8 秒）
// 意見回饋送出那一段（FEEDBACK_FORM～走棋音效選單）原樣切出來，配假的 sendBeacon／fetch／store／setTimeout（假 setTimeout 不真的等，只推假時鐘）。
// 改壞驗證：在原始碼字串上拿掉這次加的句子（不動檔案），確認原文剛好一處、字串真的變了；壞版本要紅、對照組要綠。
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SET0 = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db/m/05-settings.js"), "utf8").replace(/\r\n/g, "\n");
function cut(src, a, b) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a); return src.slice(i, j) }
const LIMIT = 65536;

/* 假手機。beacon："flight"＝照「還在送的」累計 64KB 額度、false＝一律拒；dur：每筆 beacon 幾毫秒（假時間）送完 */
function phone(opt, SET) {
  opt = opt || {};
  const ls = new Map(), beacons = [], clock = { now: 0, waited: 0 };
  const store = { get(k, d) { const v = ls.get(k); if (v == null) return d; try { return JSON.parse(v) } catch (e) { return d } }, set(k, v) { ls.set(k, JSON.stringify(v)) } };
  const net = { beacon: opt.beacon !== undefined ? opt.beacon : "flight", dur: opt.dur !== undefined ? opt.dur : 500, flight: [] };
  const navigator = {
    onLine: true,
    sendBeacon: (u, body) => {
      const s = String(body); net.flight = net.flight.filter(f => f.end > clock.now);
      const used = net.flight.reduce((a, f) => a + f.n, 0), ok = net.beacon === "flight" ? used + s.length <= LIMIT : false;
      if (ok) net.flight.push({ n: s.length, end: clock.now + net.dur }); beacons.push({ s, ok, at: clock.now }); return ok
    },
  };
  const ctx = {
    store, navigator, URLSearchParams, Math, Date, Set, Map, WeakSet, Object, Array, String, Error, Promise, JSON, console,
    meInfo: () => ({ id: "dev12345abcd", name: "長安小棋童" }), XQ_BUILD: "20261205-1200", toast: () => { },
    setTimeout: (fn, ms) => { clock.now += ms; clock.waited += ms; Promise.resolve().then(fn); return 1 }, clearTimeout: () => { },
    XQNet: { bell: () => { }, forget: () => true, game: () => null }, location: { hash: "#/", hostname: "raysonchen2023-cloud.github.io" },
    fetch: async () => { throw new TypeError("Failed to fetch") },
    beacons, clock, net,
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(cut(SET || SET0, "const FEEDBACK_FORM=", "// 走棋音效選單") + "\n;this.T={sendRecord,flushFeedback,FBS,F:FEEDBACK_FORM};", ctx);
  return ctx;
}
const textOf = (X, s) => new URLSearchParams(s).get(X.T.F.entries.text) || "";
const HEAD = /^［(F-[^・］]+)・第 (\d+)／(\d+) 段/;
const segs = X => X.beacons.filter(b => b.ok).map(b => HEAD.exec(textOf(X, b.s))).filter(Boolean).map(h => ({ fid: h[1], i: +h[2], n: +h[3] }));
const HAN = n => Array.from({ length: n }, (_, i) => "棋子不見了第" + i + "次、").join("").slice(0, n);
const queueOf = X => JSON.parse(JSON.stringify(X.store.get("fbQueue", [])));

/* ① 兩個 flushFeedback 同時跑：每一段只送到一次（改壞驗證也用這支） */
async function chkTwoFlush(SET) {
  const X = phone({}, SET);
  X.store.set("fbQueue", [{ type: "🐞 錯誤回報", text: HAN(20000), fid: "F-LOCK01-ABCD" }]);
  const a = X.T.flushFeedback(), b = X.T.flushFeedback();
  await Promise.all([a, b]);
  const S = segs(X); assert.ok(S.length >= 3, "前提：切成 3 段以上：" + S.length);
  assert.deepEqual(S.map(h => h.i), Array.from({ length: S[0].n }, (_, i) => i + 1), "每一段只送到一次（第 1 段不重送）");
  assert.deepEqual(queueOf(X), [], "送完佇列清空");
  assert.equal(X.T.FBS.run, null, "跑完放開互斥");
  assert.equal(X.T.FBS.flush, 0);
}
test("① 兩個 flushFeedback 同時跑：大筆每一段只送到一次，跑完放開互斥", async () => { await chkTwoFlush(SET0) });

test("① 跑的期間又有人叫：第二個呼叫等同一輪，這一輪跑完再補跑一輪（中間新排進來的也送到）", async () => {
  const X = phone();
  X.store.set("fbQueue", [{ type: "💡 建議", text: "先排的", fid: "F-FIRST1-ABCD" }]);
  const a = X.T.flushFeedback();
  const q = X.store.get("fbQueue", []); q.push({ type: "💡 建議", text: "後排的", fid: "F-LATER1-ABCD" }); X.store.set("fbQueue", q);
  const b = X.T.flushFeedback();
  assert.ok(X.T.FBS.again, "第二個呼叫只記下「要補跑」，不另開一輪"); await Promise.all([a, b]);
  const T = X.beacons.filter(x => x.ok).map(x => textOf(X, x.s));
  assert.deepEqual(T, ["［F-FIRST1-ABCD］先排的", "［F-LATER1-ABCD］後排的"], "各送一次，後排的由補跑那一輪送");
  assert.deepEqual(queueOf(X), []);
});

/* ② 沒有編號的舊紀錄：開始送之前就給好編號、寫回佇列（改壞驗證也用這支） */
async function chkWriteBack(SET) {
  const X = phone({ dur: Infinity }, SET);
  X.store.set("fbQueue", [{ type: "💡 建議", text: HAN(20000) }, { type: "💡 建議", text: "小筆舊紀錄" }]);
  const p = X.T.flushFeedback();
  const q0 = queueOf(X);   /* 第一次 await 之前（例如送到一半 App 被關掉） */
  assert.ok(q0.length === 2 && q0.every(r => /^F-/.test(r.fid || "")), "送之前佇列裡已經有編號：" + JSON.stringify(q0.map(r => r.fid)));
  await p;
  const big = queueOf(X).find(r => r.text && r.text.length > 1000);
  assert.ok(big, "大筆送不完留在佇列"); assert.equal(big.fid, q0[0].fid, "留回佇列的編號就是一開始寫回的那個");
  assert.ok(segs(X).every(h => h.fid === q0[0].fid), "送出去的段落用同一個編號");
}
test("② 沒有編號的舊紀錄：開始送之前就寫回編號，送到一半中斷也沿用同一個 F- 編號", async () => { await chkWriteBack(SET0) });

test("② 兩輪補送重疊（沒有編號的舊紀錄）：送出去的段落都是同一個 F- 編號", async () => {
  const X = phone({ dur: Infinity });
  X.store.set("fbQueue", [{ type: "💡 建議", text: HAN(20000) }]);
  await Promise.all([X.T.flushFeedback(), X.T.flushFeedback()]);
  const S = segs(X), q = queueOf(X); assert.ok(S.length >= 1);
  assert.equal(new Set(S.map(h => h.fid)).size, 1, "只有一個編號"); assert.equal(q.length, 1); assert.equal(q[0].fid, S[0].fid);
});

/* ③ 補送在跑（FBS.flush>0）時玩家手動送大筆：被拒時照手動的等法（約 8 秒），不縮成 0.9 秒（改壞驗證也用這支） */
async function chkManualWait(SET) {
  const X = phone({ beacon: false }, SET);
  X.T.FBS.flush = 1;   /* 另一輪補送正在跑 */
  assert.equal(await X.T.sendRecord({ type: "🐞 錯誤回報", text: HAN(20000) }), false, "一直被拒：送不出去");
  assert.ok(X.clock.waited >= 8100, "手動送照 FB_WAIT 等滿約 8 秒，不被補送縮短：" + X.clock.waited);
}
test("③ 補送途中玩家手動送大筆：等待照手動的（約 8 秒），不被全域 FBS.flush 縮成 0.9 秒", async () => { await chkManualWait(SET0) });

test("③ 對照：補送自己送的大筆照舊只等約 0.9 秒", async () => {
  const X = phone({ beacon: false });
  X.store.set("fbQueue", [{ type: "🐞 錯誤回報", text: HAN(20000), fid: "F-FLUSH1-ABCD" }]);
  await X.T.flushFeedback();
  assert.ok(X.clock.waited > 0 && X.clock.waited <= 1000, "補送只等約 0.9 秒：" + X.clock.waited);
});

/* 改壞驗證 */
function mutate(a, b, what) {
  const k = SET0.split(a).length - 1; console.log("改壞：" + what + "｜原文出現 " + k + " 處｜" + a.slice(0, 80) + " → " + (b.slice(0, 60) || "（拿掉）"));
  assert.equal(k, 1, "改壞的前提：原文剛好一處"); const bad = SET0.replace(a, b); assert.notEqual(bad, SET0, "改完字串真的變了"); return bad;
}
async function redGreen(bad, chk, name) {
  await assert.rejects(chk(bad), "壞版本要紅：" + name); console.log("  壞版本 " + name + "：紅（如預期）");
  await chk(SET0); console.log("  對照組 " + name + "：綠");
}
test("改壞驗證：拿掉 flushFeedback 互斥，① 那項要紅", async () => {
  await redGreen(mutate('if(G&&!G.inner){if(G.run){G.again=1;return G.run}', 'if(G&&!G.inner&&0){if(G.run){G.again=1;return G.run}', "互斥不生效"), chkTwoFlush, "chkTwoFlush");
});
test("改壞驗證：拿掉先寫回編號，② 那項要紅", async () => {
  await redGreen(mutate('if(typeof fbFid==="function"){let ch=0;for(let j=0;j<q.length;j++){const x=fbFid(q[j]);if(x!==q[j]){q[j]=x;ch=1}}if(ch)store.set("fbQueue",q)}', "", "拿掉先寫回編號"), chkWriteBack, "chkWriteBack");
});
test("改壞驗證：fbBeacon 改回看全域 FBS.flush，③ 那項要紅", async () => {
  await redGreen(mutate("const FBS=fbBeaconWait(b);", "", "fbBeacon 不看這一段是誰送的"), chkManualWait, "chkManualWait");
});
test("改壞驗證：手動送的段落不記進 FBS.man，③ 那項要紅", async () => {
  await redGreen(mutate("for(const x of L)FBS.man.add(x);", ";", "不標記手動送的段落"), chkManualWait, "chkManualWait");
});
