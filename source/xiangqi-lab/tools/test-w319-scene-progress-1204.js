// W319（12/04）第一次進場景下載素材的進度條＋背景音樂下載提示。
//   ① 09b-preload.js 的 preGate（第一次進場景的水墨等待畫面）：原本只有「研墨鋪紙…」、超過 512KB 才寫 MB；改成一律有百分比＋進度條，每下載完一個檔往前走。
//   ② 這頁要的檔都已在手機裡（iOS 全包、Android 正式整包、快取過的）：preGate 不蓋等待畫面、不下載。
//   ③ 01-board.js 的 bgmBlob（背景音樂下載）：下載超過 BGM_SLOW 還沒好提示一句、失敗提示一句（toast，不擋操作，同一種每次開 App 只跳一次）；
//      很快就好的（已在本機）不跳；背景音樂關著不跳。
//   都用 vm 跑 App 原始碼切出來的真程式（假的 DOM、fetch、快取、計時器）；每項另把真程式改壞一處，確認測試抓得到（改壞驗證）。
// 用法：cd source && node run-tests.js test-w319-scene-progress-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const PRE0 = rd("09b-preload.js"), BOARD0 = rd("01-board.js"), I18N = rd("07i18n.js");
function cut(src, a, b, name) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + name); return src.slice(i, j) }
const swap = (S, a, b) => { assert.equal(S.split(a).length - 1, 1, "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };
const flush = async (n = 8) => { for (let i = 0; i < n; i++) await new Promise((r) => setImmediate(r)) };

/* ---------- 場景等待畫面：假的 DOM（只做 preGate 用到的） ---------- */
class El {
  constructor(tag) { this.tag = tag; this.style = {}; this.dataset = {}; this.kids = []; this.parent = null; this.cls = new Set(); this.textContent = ""; this.id = ""; this.attr = {} }
  get classList() { const c = this.cls; return { add: (...a) => a.forEach((x) => c.add(x)), remove: (...a) => a.forEach((x) => c.delete(x)), contains: (x) => c.has(x), toggle: (x, f) => ((f === undefined ? !c.has(x) : f) ? c.add(x) : c.delete(x)) } }
  set innerHTML(v) {   /* 照 preGate 的等待畫面結構建出 .pg-bar（裡面一個 i）、.pg-n */
    this._html = v; this.kids = [];
    for (const m of String(v).matchAll(/<div class="(pg-[\w-]+)"[^>]*>/g)) { const e = new El("div"); e.cls.add(m[1]); e.parent = this; this.kids.push(e); if (m[1] === "pg-bar" && /pg-bar[^>]*><i>/.test(v)) { const i = new El("i"); i.parent = e; e.kids.push(i) } }
  }
  get innerHTML() { return this._html || "" }
  get firstChild() { return this.kids[0] || null }
  get isConnected() { let e = this; while (e) { if (e.isRoot) return true; e = e.parent } return false }
  querySelector(s) { const c = s.replace(/^\./, ""); const f = (e) => { for (const k of e.kids) { if (k.cls.has(c) || k.tag === s) return k; const r = f(k); if (r) return r } return null }; return f(this) }
  setAttribute(k, v) { this.attr[k] = v } append(...a) { for (const e of a) { e.parent = this; this.kids.push(e) } }
  remove() { if (this.parent) this.parent.kids = this.parent.kids.filter((x) => x !== this); this.parent = null } addEventListener() { }
}
/* 一支手機：items＝待下載（PRE.pend）的檔，cached＝已在手機裡（不在 pend）；fetch 由測試一個一個放行 */
function gatePhone(S, items) {
  const body = new El("body"), head = new El("head"); body.isRoot = head.isRoot = true;
  const byId = (e, id) => { for (const k of e.kids) { if (k.id === id) return k; const r = byId(k, id); if (r) return r } return null };
  const waits = [], puts = [], routes = [];
  const fetch = () => new Promise((ok) => waits.push(() => ok({ ok: true, status: 200 })));
  const ctx = vm.createContext({
    console, URL, Math, JSON, Object, Array, String, Number, Set, Map, Promise, Error, RegExp, AbortController, Date,
    setTimeout: () => 0, clearTimeout: () => { }, setInterval: () => 0, clearInterval: () => { },
    addEventListener: () => { }, window: {}, navigator: { onLine: true, connection: null }, location: { hash: "#/adventure", href: "http://t/app/" },
    document: { hidden: false, body, head, createElement: (t) => new El(t), getElementById: (id) => byId(body, id) || byId(head, id), querySelector: () => null },
    store: { get: (k, d) => d, set: () => { } }, bgpHid: () => false, bgpOn: () => () => { }, keepAwake: () => { }, fetch,
    route: () => routes.push(ctx.location.hash),
  });
  vm.runInContext(cut(S, "const PRE={", "async function preloadAll(){", "PRE～preGateNow") + "\n;this.PRE=PRE;this.preGate=preGate;this.preGateUi=preGateUi;", ctx);
  ctx.PRE.M = { v: 1, items: [], pages: { adventure: ["^data/adv/"] }, zones: {} };
  ctx.PRE.c = { put: async (u) => { puts.push(u) }, match: async () => undefined };
  for (const x of items) ctx.PRE.pend.set(x.u, Object.assign({ t: 1 }, x));
  const gate = () => byId(body, "pgate");
  const view = () => { const g = gate(); if (!g) return null; const bar = g.querySelector(".pg-bar"); return { txt: g.querySelector(".pg-n").textContent, w: bar && bar.firstChild ? bar.firstChild.style.width : undefined, now: bar && bar.attr["aria-valuenow"] } };
  return { ctx, gate, view, waits, puts, routes, open: () => ctx.preGate(["adventure"]) };
}
const MB = 1048576, ADV = [0, 1, 2, 3].map((i) => ({ u: "data/adv/p" + i + ".webp", sz: MB }));

async function walk(S) {   /* 回每個檔下載完之後的畫面 */
  const P = gatePhone(S, ADV), seen = [];
  assert.equal(P.open(), true, "還缺檔：preGate 要擋住這頁、蓋等待畫面");
  seen.push(P.view());
  for (let i = 0; i < 4; i++) { await flush(); assert.ok(P.waits.length, "第 " + (i + 1) + " 個檔要開始下載"); P.waits.shift()(); await flush(); seen.push(P.view()) }
  return { P, seen };
}

test("進度條會走：4 個檔 4 MB，開始 0%，每下載完一個檔往前走 25%，文字有百分比和 MB；全部好了再進那一頁", async () => {
  const { P, seen } = await walk(PRE0);
  assert.equal(seen[0].w, "0%"); assert.match(seen[0].txt, /^0%/); assert.match(seen[0].txt, /0\.0 ／ 4\.0 MB/);
  assert.deepEqual(seen.slice(1, 4).map((v) => v.w), ["25%", "50%", "75%"], "進度條每個檔往前走");
  assert.deepEqual(seen.slice(1, 4).map((v) => v.now), ["25", "50", "75"], "讀螢幕的 aria-valuenow 跟著走");
  assert.match(seen[2].txt, /^50%　2\.0 ／ 4\.0 MB$/);
  assert.equal(P.puts.length, 4, "4 個檔都存進手機快取");
  assert.deepEqual(P.routes, ["#/adventure"], "下載完再畫一次這一頁");
});

test("preGateUi：小於 512KB 只寫百分比、不寫 MB；超出範圍夾住；分母 0 不會 NaN", () => {
  const P = gatePhone(PRE0, []);
  const ui = (g, t) => JSON.parse(JSON.stringify(P.ctx.preGateUi(g, t)));
  assert.deepEqual(ui(100 * 1024, 400 * 1024), { pct: 25, txt: "25%" });
  assert.deepEqual(ui(5 * MB, 2 * MB), { pct: 100, txt: "100%　2.0 ／ 2.0 MB" });
  assert.deepEqual(ui(-3, 2 * MB), { pct: 0, txt: "0%　0.0 ／ 2.0 MB" });
  assert.deepEqual(ui(0, 0), { pct: 0, txt: "0%" });
});

test("改壞驗證（進度條）：拿掉每個檔下載完的更新，進度條就停在 0%，測試抓得到", async () => {
  const bad = swap(PRE0, "if(PRE.gate===G)show()", "if(0)show()");
  const { seen } = await walk(bad);
  assert.deepEqual(seen.slice(1, 4).map((v) => v.w), ["0%", "0%", "0%"], "改壞後進度條不走＝上面那項會紅");
});

test("已在本機的不跳：這頁要的檔都在手機裡（不在待下載），preGate 回 false、不蓋等待畫面、不下載", async () => {
  const P = gatePhone(PRE0, [{ u: "data/other/x.webp", sz: MB }]);   /* 還缺的是別頁的檔，不是這頁要的 */
  assert.equal(P.open(), false); assert.equal(P.gate(), null, "不該有等待畫面"); await flush(); assert.equal(P.waits.length, 0, "不該下載");
  const E = gatePhone(PRE0, []);   /* 全包：什麼都不缺 */
  assert.equal(E.open(), false); assert.equal(E.gate(), null);
  /* 改壞驗證：拿掉「沒有要下載的就放行」，就會多蓋一層等待畫面 */
  const bad = swap(PRE0, "if(!need.length){preGateOff();return false}", "");
  const B = gatePhone(bad, []);
  assert.equal(B.open(), true, "改壞後會多跳等待畫面"); assert.ok(B.gate(), "改壞後抓得到多跳");
});

/* ---------- 背景音樂下載提示 ---------- */
const BLOB = (S) => cut(S, "const BGM_SLOW=", "function bgmPick(", "BGM_SLOW～bgmBlob");
function bgmPhone(S, o) {
  const timers = [], toasts = [];
  let res;
  const fetch = () => new Promise((ok, no) => { res = { ok: () => ok({ ok: true, status: 200, blob: async () => ({}) }), fail: () => no(new TypeError("Failed to fetch")), e404: () => ok({ ok: false, status: 404 }) } });
  const ctx = vm.createContext({
    console, Promise, Error, Object, BGM: { u: null }, BGM_BASE: "", store: { get: (k, d) => (k === "bgm" ? o.bgm !== false : d) },
    document: { hidden: !!o.hidden }, toast: (m) => toasts.push(m), fetch, URL: { createObjectURL: () => "blob:x" },
    setTimeout: (f, ms) => { const t = { f, ms, on: true }; timers.push(t); return t }, clearTimeout: (t) => { if (t) t.on = false },
  });
  vm.runInContext(BLOB(S) + "\n;this.bgmBlob=bgmBlob;this.BGM_SLOW=BGM_SLOW;", ctx);
  const elapse = (ms) => { for (const t of timers.slice()) if (t.on && t.ms <= ms) { t.on = false; t.f() } };
  return { ctx, toasts, res: () => res, elapse, get: (rel) => ctx.bgmBlob(rel || "data/bgm/classic/zheng_1.mp3") };
}

test("音樂失敗會提示：下載失敗（斷線、404）跳一句「網路順了會自動再試」，同一次開 App 只跳一次；之後重試成功照常拿到網址", async () => {
  const P = bgmPhone(BOARD0, {});
  const p1 = P.get(); P.res().fail(); assert.equal(await p1, null);
  assert.equal(P.toasts.length, 1); assert.match(P.toasts[0], /沒下載到/); assert.match(P.toasts[0], /自動再試/);
  const p2 = P.get(); P.res().e404(); assert.equal(await p2, null);
  assert.equal(P.toasts.length, 1, "第二次失敗不再跳");
  const p3 = P.get(); P.res().ok(); assert.equal(await p3, "blob:x");
  /* 改壞驗證：失敗時不叫提示 */
  const B = bgmPhone(swap(BOARD0, 'bgmWarn("fail");return null', "return null"), {});
  const pb = B.get(); B.res().fail(); await pb;
  assert.equal(B.toasts.length, 0, "改壞後不提示＝測試抓得到");
});

test("音樂下載很慢會提示：超過 BGM_SLOW 還沒好跳「下載中」一次；不擋操作（只是 toast）", async () => {
  const P = bgmPhone(BOARD0, {});
  const p = P.get(); assert.ok(P.ctx.BGM_SLOW >= 3000 && P.ctx.BGM_SLOW <= 15000, "慢的門檻在 3～15 秒");
  P.elapse(P.ctx.BGM_SLOW); assert.equal(P.toasts.length, 1); assert.match(P.toasts[0], /下載中/);
  P.res().ok(); assert.equal(await p, "blob:x"); assert.equal(P.toasts.length, 1);
});

test("已在本機的不跳：很快就下載好（快取、iOS 全包）不提示；背景音樂關著、App 在背景也不提示", async () => {
  const P = bgmPhone(BOARD0, {});
  const p = P.get(); P.res().ok(); await p; P.elapse(60000);
  assert.equal(P.toasts.length, 0, "下載好了計時器要清掉，不能再跳「下載中」");
  for (const o of [{ bgm: false }, { hidden: true }]) {
    const Q = bgmPhone(BOARD0, o); const q = Q.get(); Q.elapse(60000); Q.res().fail(); await q;
    assert.equal(Q.toasts.length, 0, JSON.stringify(o) + "：不提示");
  }
  /* 改壞驗證：下載好了不清計時器 → 已在本機的也會跳 */
  const B = bgmPhone(swap(BOARD0, "then(b=>{clearTimeout(slow);", "then(b=>{"), {});
  const pb = B.get(); B.res().ok(); await pb; B.elapse(60000);
  assert.equal(B.toasts.length, 1, "改壞後已在本機的也跳＝測試抓得到");
});

test("英文字典翻得出新的三句", () => {
  for (const k of ["背景音樂這次沒下載到，網路順了會自動再試，不影響下棋", "背景音樂下載中，網路較慢，好了就會播放", "研墨鋪紙…"]) {
    assert.ok(I18N.includes('"' + k + '":"'), "字典沒有：" + k);
    assert.ok(BOARD0.includes(k) || PRE0.includes(k), "程式裡要真的用到：" + k);
  }
});
