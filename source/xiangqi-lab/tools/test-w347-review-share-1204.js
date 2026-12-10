// W347（App 內評分邀請）＋W348（設定頁分享給朋友）網頁層：m/07rv-review.js（開發者 12/04 選單「兩個都加（推薦）」）。
//   評分：只在原生（XQNative.has("XQReview")）叫 XQReview.requestReview()；跟電腦贏棋、當天每日同題自己解出來之後等 2.5 秒才叫，這段時間又走棋就不叫；
//     至少 2 次好結果才第一次問（12/10 開發者選單從 3 次改 2 次）、兩次隔 60 天、滾動一年最多 3 次；網頁版不叫。
//   分享：iOS 給 App Store、Android 給 Google Play、網頁給公開網址；先 XQNative.share，再 navigator.share，再複製連結；取消就停。
// 不開瀏覽器：vm 跑整支 07rv-review.js，計時器、事件、存檔、XQNative 都用假的。改壞驗證拿同一套檢查跑改壞的程式。
// 用法：node --test xiangqi-lab/tools/test-w347-review-share-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07rv-review.js"), HTML = rd("xiangqi-db/m.html"), SHELL = rd("xiangqi-db/m/02-shell.js"), SET = rd("xiangqi-db/m/05-settings.js");
const D = 864e5;

/* o.plat：ios／android／web；o.review：有沒有 XQReview 外掛；o.nshare：原生 share 的行為（"ok"／"abort"／"err"／沒給＝沒有）；o.nav：navigator.share 的行為 */
function load(o = {}, src = SRC) {
  const mem = Object.assign({}, o.mem || {}), calls = { review: 0, nshare: [], nav: [], clip: [], toast: [], prompt: [] }, ev = {}, timers = [];
  const clk = { now: o.now || Date.UTC(2026, 11, 4, 4) };
  const mkP = (how, list, d) => { list.push(d); if (how === "abort") { const e = new Error("cancel"); e.name = "AbortError"; return Promise.reject(e) } return how === "err" ? Promise.reject(new Error("壞了")) : Promise.resolve() };
  const XQNative = { has: (n) => n === "XQReview" && !!o.review, plug: (n) => n === "XQReview" && o.review ? { requestReview: () => { calls.review++; return Promise.resolve({ ok: true }) } } : null };
  if (o.nshare) XQNative.share = (d) => mkP(o.nshare, calls.nshare, d);
  const dq = { d: Object.assign({}, o.dq || {}) };
  const ctx = {
    console, Math, JSON, Promise, Array, Object, Number, String, Error,
    Date: { now: () => clk.now },
    setTimeout: (f, ms) => { timers.push({ f, at: clk.now + ms, id: timers.length + 1 }); return timers.length },
    clearTimeout: (id) => { const t = timers.find((x) => x.id === id); if (t) t.dead = 1 },
    addEventListener: (k, f) => { (ev[k] = ev[k] || []).push(f) },
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (t) => calls.toast.push(t), prompt: (a, b) => calls.prompt.push(b),
    location: { origin: "https://xq.example", pathname: "/m.html", href: "https://xq.example/m.html" },
    APP_HOME: "https://xq.example/m.html", OFF: false,
    navigator: Object.assign({ clipboard: { writeText: (t) => { calls.clip.push(t); return Promise.resolve() } } }, o.nav ? { share: (d) => mkP(o.nav, calls.nav, d) } : {}),
    dqAll: () => dq, dqRecord: (k, r) => { if (dq.d[k]) return dq.d[k]; dq.d[k] = r; return r },
  };
  ctx.window = ctx; ctx.XQNative = XQNative;
  if (o.plat && o.plat !== "web") ctx.Capacitor = { getPlatform: () => o.plat };
  vm.createContext(ctx); vm.runInContext(src, ctx);
  const fire = (k, detail) => (ev[k] || []).forEach((f) => f({ detail }));
  const tick = async (ms) => { clk.now += ms; for (const t of timers) if (!t.dead && !t.done && t.at <= clk.now) { t.done = 1; t.f() } await new Promise((r) => setImmediate(r)) };
  return { ctx, mem, calls, clk, fire, tick };
}
const win = async (E) => { E.fire("xq-result", "win"); await E.tick(2600) };

/* ---------- 檢查 ---------- */
async function chkWhen(src = SRC) {
  /* 第 2 次贏才第一次叫；輸、和不算 */
  let E = load({ plat: "ios", review: 1 }, src);
  E.fire("xq-result", "lose"); await E.tick(3000); E.fire("xq-result", "draw"); await E.tick(3000);
  await win(E); assert.equal(E.calls.review, 0, "第一次好結果不問"); assert.equal(E.mem.rvAsk.n, 1, "輸、和不算，只記一次");
  await win(E); assert.equal(E.calls.review, 1, "第 2 次好結果就問");
  /* 等 2.5 秒；中間又走棋（對局中）就不叫，也不算一次 */
  E = load({ plat: "ios", review: 1, mem: { rvAsk: { n: 5, at: [] } } }, src);
  E.fire("xq-result", "win"); await E.tick(1000); assert.equal(E.calls.review, 0, "結果視窗先出來，2.5 秒後才叫");
  E.fire("xq-play"); await E.tick(3000); assert.equal(E.calls.review, 0, "又開始下了：對局中不跳");
  assert.equal(E.mem.rvAsk.n, 5, "被打斷的不算一次");
  /* 網頁版（沒有 XQReview）不叫、不記 */
  E = load({ plat: "web", review: 0, mem: { rvAsk: { n: 9, at: [] } } }, src); await win(E); assert.equal(E.calls.review, 0); assert.equal(E.mem.rvAsk.n, 9);
}
async function chkRate(src = SRC) {
  /* 問過一次：60 天內不再問；60 天後可以；一年內最多 3 次 */
  const E = load({ plat: "android", review: 1, mem: { rvAsk: { n: 3, at: [] } } }, src);
  await win(E); assert.equal(E.calls.review, 1);
  await E.tick(30 * D); await win(E); assert.equal(E.calls.review, 1, "30 天內不再問");
  await E.tick(31 * D); await win(E); assert.equal(E.calls.review, 2, "隔 60 天以上可以再問");
  await E.tick(61 * D); await win(E); assert.equal(E.calls.review, 3);
  await E.tick(61 * D); await win(E); assert.equal(E.calls.review, 3, "滾動一年最多 3 次");
  await E.tick(200 * D); await win(E); assert.equal(E.calls.review, 4, "最早那次滿一年後又能問");
  assert.ok(E.mem.rvAsk.at.length <= 3, "只留一年內的紀錄");
}
async function chkDaily(src = SRC) {
  const E = load({ plat: "ios", review: 1, mem: { rvAsk: { n: 1, at: [] } } }, src);
  E.ctx.dqRecord("2026-12-04", { w: 0, l: 0 }); await E.tick(3000); assert.equal(E.calls.review, 0, "看答案（w:0）不算");
  E.ctx.dqRecord("2026-12-03", { w: 1, l: 1 }); await E.tick(3000); assert.equal(E.calls.review, 0, "補玩（l:1）不算");
  E.ctx.dqRecord("2026-12-02", { w: 1, l: 0 }); await E.tick(3000); assert.equal(E.calls.review, 1, "當天自己解出來算（第 2 次好結果）");
  E.mem.rvAsk.n = 50; E.mem.rvAsk.at = [];
  E.ctx.dqRecord("2026-12-02", { w: 1, l: 0 }); await E.tick(3000); assert.equal(E.calls.review, 1, "同一天已經記過（只記第一次），不再算");
}
async function chkShare(src = SRC) {
  let E = load({ plat: "ios", nshare: "ok" }, src); assert.equal(await E.ctx.xqShareApp(), "native");
  assert.equal(E.calls.nshare[0].url, "https://apps.apple.com/tw/app/id6838687194", "iOS 給 App Store");
  assert.ok(!/play\.google|android/i.test(JSON.stringify(E.calls.nshare)), "iOS 不能出現 Google Play（App Store 2.3.10）");
  E = load({ plat: "android", nshare: "ok" }, src); await E.ctx.xqShareApp(); assert.equal(E.calls.nshare[0].url, "https://play.google.com/store/apps/details?id=com.raysonchen.xiangqiqianqiu", "Android 給 Google Play");
  E = load({ plat: "web", nav: "ok" }, src); assert.equal(await E.ctx.xqShareApp(), "share"); assert.match(E.calls.nav[0].url, /^https:\/\/xq\.example\/m\.html\?openExternalBrowser=1$/, "網頁給公開網址");
  E = load({ plat: "web" }, src); assert.equal(await E.ctx.xqShareApp(), "copy", "都沒有就複製連結"); assert.equal(E.calls.clip.length, 1); assert.match(E.calls.toast[0], /複製/);
  E = load({ plat: "ios", nshare: "abort", nav: "ok" }, src); assert.equal(await E.ctx.xqShareApp(), "abort", "原生分享表取消就停"); assert.equal(E.calls.nav.length, 0); assert.equal(E.calls.clip.length, 0);
  E = load({ plat: "android", nshare: "err", nav: "ok" }, src); assert.equal(await E.ctx.xqShareApp(), "share", "原生壞了退回 navigator.share");
  E = load({ plat: "web", nav: "abort" }, src); assert.equal(await E.ctx.xqShareApp(), "abort"); assert.equal(E.calls.clip.length, 0);
}
function chkWire(src = SRC, shell = SHELL, set = SET, html = HTML) {
  assert.ok(html.indexOf("//#include m/07dq-daily.js\n") >= 0 && html.indexOf("//#include m/07dq-daily.js\n") < html.indexOf("//#include m/07rv-review.js\n"), "m.html：排在 07dq-daily 後面（要包 dqRecord）");
  assert.match(html, /\/\/#include m\/07i18n\.js\n\/\/#include m\/07rv-review\.js\n/, "m.html：接在 07i18n 後面（07i18n 要緊跟 07dq-daily，test-i18n）");
  assert.match(shell, /const url=typeof rvShareUrl==="function"\?rvShareUrl\(\):app;/, "shareSheet 的連結照平台");
  assert.match(shell, /new QRCode\(b\.querySelector\("#qrc"\),\{text:url,/, "QR code 也用照平台的連結");
  assert.match(shell, /if\(typeof xqShareApp==="function"\)\{await xqShareApp\(\);return\}/, "shareSheet 的按鈕走 xqShareApp");
  assert.match(set, /<button class="item" id="sh">.*<b>分享給朋友<\/b>/, "設定頁本來就有「分享給朋友」（#sh，設定房間小鎖匣 btn:#sh 點得到）");
  assert.ok(!/location\.(href|origin)/.test(src), "分享連結不用 location（test-imac-j1757 P1-2）");
  assert.match(set, /\(v\.querySelector\("#sh"\)\|\|\{\}\)\.onclick=shareSheet;/, "設定頁按了開 shareSheet");
  assert.ok(!/\r/.test(src) && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(src), "沒有 CRLF、控制字元");
  const CS = new Set([...rd("xiangqi-db/fonts/charset.txt")]), miss = [...new Set([...src].filter((c) => /[㐀-鿿]/.test(c) && !CS.has(c)))];
  assert.deepEqual(miss, [], "字集缺字");
}

test("時機：贏棋第 2 次才問、等 2.5 秒、中途又走棋就不叫也不算；輸和不算；網頁版不叫", () => chkWhen());
test("限頻：60 天內不再問、滾動一年最多 3 次", () => chkRate());
test("每日同題：當天自己解出來才算；看答案、補玩、重複記都不算", () => chkDaily());
test("分享：iOS App Store／Android Google Play／網頁公開網址；原生→navigator.share→複製；取消就停", () => chkShare());
test("〔原始碼〕接線：m.html 載入順序、shareSheet 照平台、設定頁既有的分享鈕；沒有 CRLF／控制字元、字都在字集", () => chkWire());

test("改壞驗證：每一種改壞，對應的檢查都要抓到", async () => {
  const M = [
    ["第一次就問", "if(S.n<RV.MIN)return false;", "", chkWhen],
    ["改回 3 次才問", "MIN:2,GAP", "MIN:3,GAP", chkWhen],
    ["改成 1 次就問", "MIN:2,GAP", "MIN:1,GAP", chkWhen],
    ["不等結果視窗", ",RV.WAIT)})}", ",0)})}", chkWhen],
    ["對局中也叫", "if(RV_PLAY>t0){res(false);return}", "", chkWhen],
    ["輸也算", 'if(e&&e.detail==="win")xqReviewAsk("win")', 'if(e)xqReviewAsk("win")', chkWhen],
    ["網頁也叫", 'if(!rvHas())return Promise.resolve(false);', "", chkWhen],
    ["不看間隔", "return!(last&&now-last<RV.GAP)", "return true", chkRate],
    ["一年不限次", "if(yr.length>=RV.MAX)return false;", "", chkRate],
    ["看答案也算", "r.w===1&&!r.l", "r&&!r.l", chkDaily],
    ["補玩也算", "r.w===1&&!r.l", "r.w===1", chkDaily],
    ["重複記也算", "if(!had&&r&&", "if(r&&", chkDaily],
    ["iOS 給 Google Play", 'if(p==="ios")return RV.IOS;', 'if(p==="ios")return RV.AND;', chkShare],
    ["取消還往下", 'catch(e){if(rvAbort(e))return"abort"}}\n  if(typeof navigator', 'catch(e){}}\n  if(typeof navigator', chkShare],
  ];
  await assert.doesNotReject(async () => { await chkWhen(); await chkRate(); await chkDaily(); await chkShare(); chkWire() }, "對照組（原本的程式）要全過");
  for (const [nm, a, b, chk] of M) {
    assert.equal(SRC.split(a).length, 2, nm + "：要改的字串要剛好出現一次");
    const bad = SRC.replace(a, () => b);
    console.log(`改壞「${nm}」：${a.slice(0, 50).replace(/\n/g, "⏎")} → ${b.slice(0, 50).replace(/\n/g, "⏎") || "（刪掉）"}`);
    await assert.rejects(async () => chk(bad), nm + " 沒被抓到");
  }
});
