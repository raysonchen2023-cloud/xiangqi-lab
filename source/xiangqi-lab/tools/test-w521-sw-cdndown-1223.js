// 12/23 W521 第二部分：sw.js 只要一次 CDN 失敗（5xx、斷線、逾時）就設 cdnDown，所有檔 2 分鐘不問 CDN；大圖只放 CDN，這 2 分鐘場景底圖、CSS 背景圖整批空白。
// 改成：失敗只記在那一個檔（cdnBad），整個 CDN 不通要探測過才算（cdnAlive）；GitHub 也沒有的圖，確認 CDN 活著再問一次。
// 做法：vm 實跑 src/sw.js 全文（假 fetch、假快取、虛擬時鐘，真的觸發 fetch／install 事件），不連網、不開瀏覽器；最後改壞驗證。
// 用法：node source/run-tests.js test-w521-sw-cdndown-1223.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SW = fs.readFileSync(process.env.XQ_SW_SRC || path.join(__dirname, "..", "src", "sw.js"), "utf8");   /* XQ_SW_SRC：拿舊版 sw.js 跑同一組，確認舊版會紅 */
const CDN = "https://xiangqi-cdn.pages.dev/", SITE = "https://raysonchen2023-cloud.github.io/xiangqi-lab/", PING = "data/books.json";
const A = "data/canjumap/a.webp", B = "data/canjumap/b.webp", ICON = "data/icons/qin/x.webp";
const only = rel => /^data\/(canjumap|tour-|gmgames)/.test(rel) ? 404 : 200;   /* 場景底圖等大檔 GitHub 上沒有，其他檔有 */

/* cdn(rel, 這個檔第幾次, 現在毫秒)、gh(rel)：回狀態碼；0＝馬上斷線，"hang"＝不回應，"cut"＝傳到一半斷，"stall"＝傳一點就卡住，物件＝回這個 JSON。時鐘是虛擬的，沒事做就跳到下一個計時器 */
function env(src, cdn, gh = only) {
  const H = {}, hits = [], stores = new Map(), nth = {}, timers = new Map(); let now = 1e12, id = 0; const t0 = now;
  const key = r => typeof r === "string" ? new URL(r, SITE).href : r.url;
  const store = () => { const m = new Map(); return { m, match: async r => { const x = m.get(key(r)); return x && x.clone() }, put: async (r, x) => { const b = await x.arrayBuffer(); m.set(key(r), new Response(b, { status: x.status, headers: x.headers })) } } };
  const caches = { open: async n => { if (!stores.has(n)) stores.set(n, store()); return stores.get(n) }, keys: async () => [...stores.keys()], delete: async n => stores.delete(n) };
  const fetch = async (r, o = {}) => {
    const u = new URL(key(r)), c = u.href.startsWith(CDN), rel = c ? u.href.slice(CDN.length) : u.pathname.replace("/xiangqi-lab/", ""), m = o.method || "GET", sig = o.signal || (typeof r === "string" ? null : r.signal);
    const k = (c ? "CDN " : "GH ") + (m === "HEAD" ? "HEAD " : "") + rel, n = nth[k] = (nth[k] || 0) + 1, st = c ? cdn(rel, n, now - t0, m) : gh(rel);
    if (!/preload|big-books/.test(rel)) hits.push(k);
    if (st === 0) throw new TypeError("Failed to fetch");
    if (st === "hang") return new Promise((_, no) => sig.addEventListener("abort", () => no(new DOMException("aborted", "AbortError")), { once: true }));
    if (st === "cut") return new Response(new ReadableStream({ start(x) { x.enqueue(new Uint8Array(3)) }, pull(x) { x.error(new TypeError("cut")) } }), { status: 200 });
    if (st === "stall") return new Response(new ReadableStream({ start(x) { x.enqueue(new Uint8Array(3)); sig.addEventListener("abort", () => { try { x.error(new DOMException("aborted", "AbortError")) } catch (e) {} }) } }), { status: 200 });
    if (typeof st === "object") return new Response(JSON.stringify(st), { status: 200 });
    return new Response(m === "HEAD" ? null : st === 200 ? (c ? "cdn" : "gh") : "x", { status: st, headers: { "content-type": "image/webp" } });
  };
  const self = { location: new URL(SITE + "sw.js"), addEventListener: (k, f) => { H[k] = f }, clients: { matchAll: async () => [], claim: async () => {} }, skipWaiting: async () => {} };
  const D = class extends Date { static now() { return now } };
  vm.runInNewContext(src, { self, caches, fetch, URL, Request: class extends Request { constructor(u, o) { super(typeof u === "string" ? new URL(u, SITE) : u, o) } }, Response, Headers, AbortController, ReadableStream, DOMException, crypto: globalThis.crypto, Date: D, console,
    setTimeout: (f, ms) => { timers.set(++id, [now + ms, f]); return id }, clearTimeout: i => { timers.delete(i) } });
  const idle = async () => { for (let i = 0; i < 30; i++) await new Promise(f => setImmediate(f)) };
  const settle = async p => { let ok = false; p = Promise.resolve(p).finally(() => { ok = true }); p.catch(() => {});
    for (let i = 0; i < 500; i++) { await idle(); if (ok) return p; const nx = [...timers].sort((a, b) => a[1][0] - b[1][0])[0]; assert.ok(nx, "卡住：沒有計時器也沒有結果"); timers.delete(nx[0]); now = Math.max(now, nx[1][0]); nx[1][1]() } assert.fail("跑不完") };
  const raw = (rel, o) => { let p = null; H.fetch({ request: new Request(SITE + rel, o), respondWith: x => { p = x } }); return p };
  const read = async p => { const r = await p; if (!r) return "沒接手"; return r.status === 200 ? await r.text() : r.status };
  const get = async (rel, o) => settle(read(raw(rel, o)));
  /* 等背景的探測跑完，再把時鐘往前撥 */
  const pass = async ms => { const to = now + ms; for (;;) { await idle(); const nx = [...timers].filter(x => x[1][0] <= to).sort((a, b) => a[1][0] - b[1][0])[0]; if (!nx) break; timers.delete(nx[0]); now = Math.max(now, nx[1][0]); nx[1][1]() } now = to };
  const install = () => { let p; H.install({ waitUntil: x => { p = x } }); return settle(p) };
  return { get, raw, read, settle, pass, install, hits, stores, t: () => now - t0, cdnHits: () => hits.filter(x => x.startsWith("CDN ") && !x.startsWith("CDN HEAD ")), pings: () => hits.filter(x => x.startsWith("CDN HEAD ")).length };
}
/* 等的時間（虛擬毫秒）：批＝8 張只放 CDN 的圖同時要；接著＝再一張接一張 8 張；GitHub＝之後 5 個 GitHub 有的檔；空窗＝探測進行中才來的請求 */
const P8 = (n, k = 8) => [...Array(k).keys()].map(i => `data/canjumap/${n}${i}.webp`);
async function waits(src) {
  const o = {}, E = env(src, (rel, n, ms, m) => m === "HEAD" ? 200 : "hang"); let t;
  await E.settle(Promise.all(P8("h").map(r => E.read(E.raw(r))))); o.批 = E.t(); t = E.t();
  for (const r of P8("i")) await E.get(r); o.接著 = E.t() - t; t = E.t(); for (let i = 0; i < 5; i++) await E.get(`data/icons/qin/${i}.webp`); o.GitHub = E.t() - t;
  const S = env(src, (rel, n, ms, m) => m === "HEAD" ? 200 : "hang"); for (const r of P8("s", 10)) await S.get(r); o.從頭一張接一張10張 = S.t();
  const G = async rel => { const F = env(src, () => "hang"), p = F.raw(A); p.catch(() => {}); await F.pass(10500); const a = F.t(); await F.get(rel); return F.t() - a };   /* 第一張 10 秒逾時、探測跑了 0.5 秒 */
  o.空窗_GitHub有 = await G(ICON); o.空窗_只放CDN = await G(B); return o;
}
const saved = (E, rel) => [...E.stores.values()].some(s => s.m.has(SITE + rel));

/* ① 一個檔失敗一次：自己補得回來，別的檔照舊走 CDN */
const one = bad => async src => {
  const E = env(src, (rel, n) => rel === A && n === 1 ? bad : 200);
  const a = E.settle(E.read(E.raw(A))); assert.equal(await a, "cdn", "失敗的那張，GitHub 也沒有，要從 CDN 補回來");
  assert.ok(saved(E, A), "補回來的圖要存進快取");
  E.hits.length = 0; assert.equal(await E.get(B), "cdn", "2 分鐘內的別張圖要照樣拿得到");
  assert.deepEqual(E.hits, ["CDN " + B], "別張圖直接問 CDN，不受牽連");
};
for (const [nm, st] of [["503", 503], ["斷線", 0], ["10 秒沒回應", "hang"], ["傳到一半斷掉", "cut"]])
  test(`一張圖 CDN ${nm}一次：那張補得回來、存進快取；別張圖不受影響`, () => one(st)(SW));

test("逾時的那張還在等的時候，別張圖不用跟著等", async () => {
  const E = env(SW, rel => rel === A ? "hang" : 200), a = E.raw(A); a.catch(() => {});
  assert.equal(await E.get(B), "cdn"); assert.equal(E.t(), 0);
});

/* ② 同一個檔一直壞：GitHub 有的，2 分鐘內直接用 GitHub、不再等 CDN；過了 2 分鐘再問 */
const sticky = async src => {
  const E = env(src, rel => rel === ICON ? "hang" : 200, () => 200);
  assert.equal(await E.get(ICON + "?v=1"), "gh"); await E.pass(20000); E.hits.length = 0; const t = E.t();
  assert.equal(await E.get(ICON + "?v=2"), "gh"); assert.equal(E.t(), t, "同一個檔 2 分鐘內不能再等逾時"); assert.deepEqual(E.cdnHits(), []);
  await E.pass(120001); E.hits.length = 0; await E.get(ICON + "?v=3"); assert.deepEqual(E.cdnHits(), ["CDN " + ICON]);
};
test("同一個檔一直逾時、GitHub 有：2 分鐘內直接用 GitHub，過後才再問 CDN", () => sticky(SW));

test("CDN 明確 404：照舊只問一次、改抓 GitHub；不探測、不影響別的檔", async () => {
  const E = env(SW, rel => rel.startsWith(A) ? 404 : 200, () => 404);
  assert.equal(await E.get(A), 404); assert.deepEqual(E.hits, ["CDN " + A, "CDN " + A + ".parts.json", "GH " + A]);
  E.hits.length = 0; assert.equal(await E.get(B), "cdn"); assert.deepEqual(E.hits, ["CDN " + B]);
});

/* ③ CDN 整個掛掉：快速退回 */
const dead = async src => {
  for (const st of ["hang", 0, 503]) {
    const E = env(src, () => st), rels = [...Array(20).keys()].map(i => `data/canjumap/p${i}.webp`);
    assert.deepEqual(await E.settle(Promise.all(rels.map(r => E.read(E.raw(r))))), rels.map(() => 404), "兩邊都沒有就回 404");
    assert.ok(E.t() <= 14000, `${st}：同一批 20 張最多等一次逾時加一次探測，實際 ${E.t()} 毫秒`);
    E.hits.length = 0; let t = E.t();
    for (const r of rels) assert.equal(await E.get(r + "?again"), 404);
    assert.ok(E.t() - t <= 4000, `${st}：之後一張接一張 20 張，不能每張都等，實際 ${E.t() - t} 毫秒`); assert.deepEqual(E.cdnHits(), [], "不通的時候不去要圖，只探測"); assert.ok(E.pings() <= 2);
    t = E.t(); for (let i = 0; i < 20; i++) assert.equal(await E.get(`data/icons/qin/${i}.webp`), "gh"); assert.equal(E.t(), t, "GitHub 有的檔完全不等"); assert.deepEqual(E.cdnHits(), []);
  }
};
test("CDN 整個掛掉（不回應、斷線、503）：一批圖最多等一次逾時加一次探測，之後不再每張等；GitHub 有的檔立刻拿到", () => dead(SW));

const back = async src => {
  const E = env(src, (rel, n, ms) => ms < 20000 ? 0 : 200);
  assert.equal(await E.get(A), 404); await E.pass(21000);
  assert.equal(await E.get(B), "cdn", "CDN 恢復後，不用等滿 2 分鐘"); E.hits.length = 0;
  assert.equal(await E.get("data/canjumap/c.webp"), "cdn"); assert.deepEqual(E.hits, ["CDN data/canjumap/c.webp"], "恢復後照舊直接問 CDN");
};
test("CDN 掛了 20 秒後恢復：下一張圖探測到就恢復，不用等滿 2 分鐘", () => back(SW));

test("瞬間斷線不到 1 秒、整頁 12 張圖一起失敗：全部補得回來，探測只有一輪", async () => {
  const E = env(SW, (rel, n, ms) => ms < 500 ? 0 : 200), rels = [...Array(12).keys()].map(i => `data/canjumap/q${i}.webp`);
  assert.deepEqual(await E.settle(Promise.all(rels.map(r => E.read(E.raw(r))))), rels.map(() => "cdn")); assert.equal(E.pings(), 2);
});

/* ④ 離線 */
test("離線：存過的圖和清單照用快取；沒存過的跟以前一樣拿不到（不會回空白圖、不會卡住）", async () => {
  let off = false; const E = env(SW, () => off ? 0 : 200, rel => off ? 0 : only(rel));
  assert.equal(await E.get(A), "cdn"); assert.equal(await E.get("data/xs/faces.json"), "cdn"); assert.equal(await E.get("data/quiz-calib.json"), "cdn");
  off = true; const t = E.t();
  assert.equal(await E.get(A), "cdn"); assert.equal(await E.get("data/xs/faces.json"), "cdn"); assert.equal(await E.get("data/quiz-calib.json"), "cdn");
  await assert.rejects(E.get(B), /Failed to fetch/); assert.equal(await E.get("data/new.json"), 503); assert.ok(E.t() - t < 1000, "離線不等逾時");
  off = false; await E.pass(3000); assert.equal(await E.get(B), "cdn", "回到線上馬上拿得到，不用等 2 分鐘");
});

/* ⑤ 其他走 CDN 的路 */
const side = async src => {
  const E = env(src, (rel, n, ms) => ms < 5000 ? 0 : 200, only); await E.get(A); await E.pass(6000); E.hits.length = 0;
  assert.equal(await E.get("data/canjumap/z.webp?pre=1"), "cdn", "預先下載（?pre=1）");
  const F = env(src, (rel, n, ms) => ms < 5000 ? 0 : /parts\.json$/.test(rel) ? 404 : 200, only); await F.get(A); await F.pass(6000);
  assert.equal(await F.get("data/tour-2024.json"), "cdn", "比賽對局");
  const G = env(src, (rel, n, ms) => ms < 5000 ? 0 : /parts\.json$/.test(rel) ? 404 : 200, only); await G.get(A); await G.pass(6000);
  assert.equal(await G.get("data/gmgames.json"), "cdn", "特級大師對局");
};
test("CDN 剛斷過：預先下載、比賽對局、特級大師對局也不會被擋 2 分鐘", () => side(SW));
const parts = async src => {   /* 切塊的大檔傳到一半發現塊壞了：下一次先走 GitHub（照舊），別的檔不受影響 */
  const P = { parts: [{ f: "n1", size: 3 }, { f: "n2", size: 99 }], size: 102 }, E = env(src, rel => /parts\.json$/.test(rel) ? P : 200, () => 200), N = "engine/pikafish.nnue";
  await assert.rejects(E.get(N)); await E.pass(1000); E.hits.length = 0;
  assert.equal(await E.get(N).catch(() => "又斷了"), "gh", "接著要改抓 GitHub，不能一直拿同一份壞的"); assert.deepEqual(E.hits, ["GH " + N]); assert.equal(await E.get(B), "cdn");
};
test("切塊的大檔傳到一半壞掉：再要一次改走 GitHub，別的檔照舊走 CDN", () => parts(SW));
const abort = async src => {
  const E = env(src, rel => rel === ICON ? "hang" : 200, () => 200), ac = new AbortController(), p = E.raw(ICON, { signal: ac.signal }); p.catch(() => {});
  await E.pass(100); ac.abort(); await E.pass(100); assert.equal(E.pings(), 0, "畫面自己取消的不算 CDN 失敗"); E.hits.length = 0; await E.get("data/icons/qin/y.webp"); assert.deepEqual(E.hits, ["CDN data/icons/qin/y.webp"]);
};
test("畫面自己取消的請求不算 CDN 失敗", () => abort(SW));
test("照舊：分段請求、停權名單不碰 CDN；安裝時 CDN 全掛也裝得完，快取名稱不變", async () => {
  const E = env(SW, () => 0, () => 200); assert.equal(await E.get(A, { headers: { range: "bytes=0-9" } }), "gh"); assert.equal(await E.get("data/banlist.json"), "沒接手"); assert.deepEqual(E.cdnHits(), []); assert.equal(E.pings(), 0);
  const F = env(SW, () => "hang", () => 200); await F.install(); assert.deepEqual([...F.stores.keys()], ["xqlab-app-" + SW.match(/const VERSION="([^"]+)"/)[1]]); assert.ok(saved(F, "core.js") && saved(F, "data/kaiju.json")); assert.ok(F.t() <= 10000, "安裝：" + F.t());
});

const stuck = async src => {
  const w = await waits(src); assert.ok(w.批 <= 15000, "小檔有回應、其他檔全卡住：同一批最多等一次逾時加一次 5 秒的補問或探測，實際 " + w.批);
  assert.ok(w.接著 <= 4000, "判定不通之後不能每張都等，實際 " + w.接著); assert.equal(w.GitHub, 0, "GitHub 有的檔不等");
  assert.ok(w.從頭一張接一張10張 <= 50000, "一張接一張：最多三張各等 15 秒，再加一次探測，實際 " + w.從頭一張接一張10張);
  const E = env(src, (rel, n, ms, m) => m === "HEAD" || ms > 20000 ? 200 : "hang"); await E.settle(Promise.all(P8("h").map(r => E.read(E.raw(r))))); await E.pass(20000);
  assert.equal(await E.get(A), "cdn", "恢復後 GET 得到內容就解除"); E.hits.length = 0; assert.equal(await E.get(B), "cdn"); assert.deepEqual(E.hits, ["CDN " + B]);
};
test("探測的小檔有回應、其他檔全部卡住：三個不同的檔逾時就當 CDN 不通，恢復後真的拿得到檔才解除", async t => { t.diagnostic("等待毫秒 " + JSON.stringify(await waits(SW))); await stuck(SW) });
const gap = async src => { const w = await waits(src); assert.equal(w.空窗_GitHub有, 0, "探測中來的請求，GitHub 有就馬上拿到"); assert.ok(w.空窗_只放CDN <= 3500, "GitHub 也沒有的只等探測結束，實際 " + w.空窗_只放CDN) };
test("探測還沒結果的空窗：新請求先走 GitHub，不等滿逾時", () => gap(SW));
const few = async src => {   /* 三個檔逾時但中間有別的檔收完：不算 CDN 不通 */
  const E = env(src, rel => /bad/.test(rel) ? "hang" : 200, () => 200);
  for (const i of [0, 1, 2, 3]) { await E.get(`data/icons/qin/bad${i}.webp`); assert.equal(await E.get(`data/icons/qin/ok${i}.webp`), "cdn", "別的檔拿得到就不能整個停掉") }
};
test("幾個檔逾時、別的檔照樣收得完：不當成 CDN 不通", () => few(SW));
const cancel = async src => {
  const P = { parts: [{ f: "n1", size: 3 }, { f: "n2", size: 9 }], size: 12 }, N = "engine/pikafish.nnue", E = env(src, rel => /parts\.json$/.test(rel) ? P : /n1$/.test(rel) ? "stall" : 200, () => 200);
  const rd = (await E.settle(E.raw(N))).body.getReader(); assert.equal((await rd.read()).value.byteLength, 3); await rd.cancel(); await E.pass(40000);
  assert.equal(E.pings(), 0, "讀到一半自己不要了，不算 CDN 失敗"); E.hits.length = 0; await E.settle(E.raw(N)); assert.ok(E.hits[0].startsWith("CDN "), "這個檔也不能被記 2 分鐘：" + E.hits[0]);
};
test("切塊的大檔讀到一半取消：不算 CDN 失敗，這個檔也不被記", () => cancel(SW));

test("改壞驗證：各改壞一處，上面的檢查要抓得到", async t => {
  const cases = [
    ["一個檔失敗就當整個 CDN 不通（舊做法）", "q.bad=true;cdnBad.set(", "q.bad=true;cdnDown=Date.now()+120000;cdnPingAt=cdnDown;cdnBad.set(", one(503)],
    ["GitHub 也沒有時不再問 CDN", "if(!q.bad||!g||g.ok||", "if(true||!g||g.ok||", one(0)],
    ["傳到一半斷掉不算失敗", "catch(e){if(!(sig&&sig.aborted))cdnFail(q,e);return null}}\n/* 先試", "catch(e){return null}}\n/* 先試", one("cut")],
    ["不記是哪個檔壞的", "&&Date.now()>(cdnBad.get(rel)||0)", "", sticky],
    ["切塊中途壞掉不記", "if(!off&&!(sig&&sig.aborted))cdnFail(q,err,", "if(0)cdnFail(q,err,", parts],
    ["探測失敗也當成活著", "return!!ok})()", "return true})()", dead],
    ["探測失敗後不停一下", "cdnPingAt=Date.now()+(ok===null?10000:1000)", "cdnPingAt=0", dead],
    ["探測到恢復卻不解除", "if(ok)cdnDown=0;else{", "if(!ok){", back],
    ["預先下載在 CDN 不通時不接手", 'has("pre")){if(cdnAble(rel,req))', 'has("pre")){if(useCdn(rel,req))', side],
    ["畫面取消也算失敗", "catch(e){clearTimeout(t);if(!(sig&&sig.aborted))cdnFail(q,e,rel)", "catch(e){clearTimeout(t);cdnFail(q,e,rel)", abort],
    ["小檔有回應就算活著（不看有幾個檔逾時）", "const f=ok&&slow();", "const f=null;", stuck],
    ["探測中新請求照樣問 CDN", "&&!cdnPing&&", "&&", gap],
    ["有檔收完也不清逾時紀錄", "const buf=await readAll(r);cdnSlow.clear();", "const buf=await readAll(r);", few],
    ["讀到一半取消也算失敗", "cancel(){off=true;", "cancel(){", cancel],
  ];
  for (const [nm, a, b, chk] of cases) {
    assert.equal(SW.split(a).length, 2, nm + "：要剛好改到一處"); const bad = SW.replace(a, () => b); assert.notEqual(bad, SW);
    let msg = ""; try { await chk(bad) } catch (e) { assert.equal(e.code, "ERR_ASSERTION", nm + "：" + (e && e.stack)); msg = e.message.split("\n")[0] }
    assert.ok(msg, nm + "：改壞了卻沒抓到"); t.diagnostic(`改壞「${nm}」：「${a.replace(/\n/g, "⏎")}」→「${b.replace(/\n/g, "⏎")}」，抓到：${msg}`);
  }
});
