/* 12/2 W304＋W253：PR 預覽站（*.xiangqi-pr-preview.pages.dev）的兩個問題。
   W304：sw.js 在預覽站也把 data/、engine/ 先導到 CDN（正式站的檔）、程式先拿快取，PR 改的 data、模組在預覽站看不到。
         修法：sw.js 只在預覽網域改成「先問預覽站自己、沒有才問 CDN、不讀快取、不預先存檔」；preview-build.js 把 src 的 sw.js 蓋版號放到根目錄，預覽站才跑得到新的 sw.js。
   W253：App 的 WebView 開預覽站一開就跳「WebView 版本太舊」：App 只替自己的來源（localhost）開跨來源隔離，別的網址本來就沒有多執行緒，跟 WebView 新舊無關。
         修法：02-shell.js 的 nwvKind 看網域和 WebView 主版本，預覽站不跳視窗、引擎失敗時給對的說法；154 以上不說「太舊」。
   做法：用 vm 配假的 self／fetch／caches 真的跑 src/sw.js 的 fetch、install 事件；02-shell 那一段原樣抽出來跑；preview-build 在暫存資料夾實跑。不開瀏覽器。
   每一段都有改壞驗證：把修正拿掉，同一個情境的結果要變回原本的錯。
   用法：node source/run-tests.js test-w304-preview-site-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), os = require("os");
const LAB = path.join(__dirname, ".."), SRC = path.join(LAB, "..");
/* 倉庫根目錄：run-tests 把它連成 xiangqi-lab/site；在公開倉庫直接 node --test 時是 source/ 的上一層（照 test-preview-build-1121 的找法） */
const ROOT = [path.join(LAB, "site"), path.join(SRC, "..")].find(d => fs.existsSync(path.join(d, "source", "preview-build.js")));
const PB = ROOT && path.join(ROOT, "source", "preview-build.js");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const SW = rd(path.join(LAB, "src", "sw.js"));
const SHELL = rd(path.join(SRC, "xiangqi-db", "m", "02-shell.js"));
const CDN = "https://xiangqi-cdn.pages.dev/";
const PV = "https://w96-hidden-friends.xiangqi-pr-preview.pages.dev/", PROD = "https://raysonchen2023-cloud.github.io/xiangqi-lab/";

/* ---------- 假的 service worker 環境 ---------- */
/* route(url) 回 {status, body}；fetch 每次呼叫都記下網址與 cache 模式 */
function swEnv(base, route, code = SW) {
  const calls = [], listeners = {}, opened = [], st = { skip: 0 };
  const cache = { match: async () => undefined, put: async () => {}, keys: async () => [] };
  const fetch = async (input, init) => {
    const url = typeof input === "string" ? input : input.url;
    calls.push({ url, cache: init && init.cache });
    const r = route(url);
    if (r === "neterr") throw new TypeError("network error");
    return new Response(r.body, { status: r.status, headers: { "content-type": "text/plain" } });
  };
  const self = {
    location: new URL("sw.js", base),
    addEventListener: (t, f) => { listeners[t] = f },
    skipWaiting: async () => { st.skip++ },
    clients: { claim: async () => {}, matchAll: async () => [] },
    crossOriginIsolated: false,
  };
  const ctx = {
    self, fetch, Response, Headers, URL, AbortController, ReadableStream, TextEncoder, Uint8Array, Promise, Error, TypeError, String, Date, Map, Set, JSON, Math, Number, Array, RegExp,
    setTimeout, clearTimeout, crypto: globalThis.crypto, console,
    caches: { open: async k => { opened.push(k); return cache }, keys: async () => [], delete: async () => true, match: async () => undefined },
  };
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  const req = (rel, { mode = "cors", headers = {} } = {}) => ({ method: "GET", url: new URL(rel, base).href, mode, headers: new Headers(headers), cache: "default", signal: new AbortController().signal });
  /* 送一個 fetch 事件，回傳 respondWith 給的回應（沒有 respondWith＝交給瀏覽器直接上網，回 null） */
  const get = async (rel, o) => { let p = null; listeners.fetch({ request: req(rel, o), respondWith: x => { p = x } }); return p ? await p : null };
  const install = async () => { let w = null; listeners.install({ waitUntil: x => { w = x } }); await w };
  return { calls, get, install, opened, st };
}
/* 預覽站：分支真檔都在（PR 改過的內容），preload.json 也在；.gitignore 的大圖、被刪的 nnue 不在（404）。CDN 是正式站的舊內容 */
const pvRoute = u => {
  if (u.startsWith(CDN)) return /parts\.json$/.test(u) ? { status: 404, body: "nf" } : { status: 200, body: "CDN 正式站內容 " + u.slice(CDN.length) };
  if (/data\/(kaiju|preload)\.json|index\.html|\/$|core\.js/.test(u)) return { status: 200, body: "分支內容 " + u };
  return { status: 404, body: "Not found\n" };
};
const noVer = s => s.replace(/const VERSION="[^"]*";/, 'const VERSION="20261202-0000";');
const SWV = noVer(SW);
/* 改壞：把預覽網域判斷拿掉（＝修正前的行為） */
const SW_BROKEN = SWV.replace(/const PREVIEW=[^;]+;/, "const PREVIEW=false;");

test("W304 預覽站：PR 改過的 data/kaiju.json 直接拿預覽站自己的（分支真檔），不先問 CDN", async () => {
  assert.match(SWV, /const PREVIEW=\/\(\^\|\\\.\)xiangqi-pr-preview\\\.pages\\\.dev\$\/\.test\(self\.location\.hostname\);/);
  const e = swEnv(PV, pvRoute, SWV);
  const r = await e.get("data/kaiju.json");
  assert.ok(r, "預覽站的 data 請求也要經過 service worker（才補得上隔離標頭）");
  assert.match(await r.text(), /^分支內容 /);
  assert.equal(e.calls.filter(c => c.url.startsWith(CDN)).length, 0, "分支有這個檔就不能去問 CDN：" + JSON.stringify(e.calls));
  assert.equal(e.calls[0].cache, "no-cache", "不拿瀏覽器快取裡的舊檔");
  assert.equal(r.headers.get("cross-origin-embedder-policy"), "require-corp", "跨來源隔離標頭照舊（電腦棋手要多執行緒）");
});

test("W304 改壞驗證：拿掉預覽網域判斷，同一個請求就變回先問 CDN、拿到正式站的舊內容", async () => {
  assert.notEqual(SW_BROKEN, SWV, "改壞沒有生效");
  const e = swEnv(PV, pvRoute, SW_BROKEN);
  const r = await e.get("data/kaiju.json");
  assert.match(await r.text(), /^CDN 正式站內容 /);
  assert.ok(e.calls.some(c => c.url === CDN + "data/kaiju.json"));
});

test("W304 預覽站：分支沒有的檔（.gitignore 的大圖、被刪掉的 pikafish.nnue）才改問 CDN", async () => {
  const e = swEnv(PV, pvRoute, SWV);
  const r = await e.get("data/park/qin_360.webp");
  assert.match(await r.text(), /^CDN 正式站內容 data\/park\/qin_360\.webp/);
  assert.equal(e.calls[0].url, PV + "data/park/qin_360.webp", "先問預覽站自己");
  const e2 = swEnv(PV, pvRoute, SWV);
  const n = await e2.get("engine/pikafish.nnue");
  assert.match(await n.text(), /^CDN 正式站內容 engine\/pikafish\.nnue/);
  /* 程式檔、banlist 不轉 CDN：預覽站沒有就照實回 404 */
  const e3 = swEnv(PV, pvRoute, SWV);
  assert.equal((await e3.get("nope.js")).status, 404);
  assert.equal(e3.calls.filter(c => c.url.startsWith(CDN)).length, 0);
  /* 網路錯、CDN 也拿不到：回 503，不丟例外 */
  const e4 = swEnv(PV, () => "neterr", SWV);
  assert.equal((await e4.get("core.js")).status, 503);
});

test("W304 預覽站：頁面每次問網路（no-store），不拿快取裡的 index.html；安裝時不預先存 APP_FILES、直接接管", async () => {
  const e = swEnv(PV, pvRoute, SWV);
  const r = await e.get("./", { mode: "navigate" });
  assert.match(await r.text(), /^分支內容 /);
  assert.deepEqual(e.calls.map(c => c.cache), ["no-store"]);
  const i = swEnv(PV, pvRoute, SWV);
  await i.install();
  assert.equal(i.calls.length, 0, "預覽站安裝時不抓 APP_FILES（不然又是 CDN 的正式檔）");
  assert.equal(i.st.skip, 1);
  assert.deepEqual(i.opened, ["xqlab-app-20261202-0000"], "開一個同名空快取，首頁版號（appVer）讀得到");
});

test("W304 正式站行為不變：github.io 上 data/ 照舊先問 CDN；拿掉 W304 段落後跟修正前的根目錄 sw.js 逐字相同（版號除外）", async () => {
  const prodRoute = u => u.startsWith(CDN) ? { status: 200, body: "CDN " + u } : { status: 200, body: "GH " + u };
  const e = swEnv(PROD, prodRoute, SWV);
  const r = await e.get("data/kaiju.json");
  assert.match(await r.text(), /^CDN /);
  assert.equal(e.calls.find(c => !/preload|big-books/.test(c.url)).url, CDN + "data/kaiju.json");
  /* 正式站 sw.js 的 fetch／install 流程跟修正前逐行一樣：預覽分支只在 PREVIEW 為真時進去 */
  /* 12/10：每日殘局網頁的放行（兩行，逐字）是 W304 之後才加的，發布前根目錄還沒有，兩邊都拿掉再比；多改一個字就拿不掉、照樣紅 */
  const DAILY = '  /* 12/10 下載量 PDCA v4：每日殘局的獨立網頁（daily/ 目錄和 daily/日期.html，tools/daily-pages.js 產生）也一樣，直接問網路 */\n  if(/^daily(\\/(index\\.html|\\d{4}-\\d{2}-\\d{2}\\.html)?)?$/.test(rel))return;\n';
  assert.equal(SWV.split(DAILY).length, 2, "src/sw.js 的每日殘局放行要剛好是這兩行");
  /* 12/19 首頁畫風「寫實」：外觀快取多收 homemap-real（一行說明＋正則多一個資料夾，逐字），發布前根目錄還沒有，兩邊都拿掉再比 */
  const HMR = "    // 12/19 首頁畫風「寫實」：data/homemap-real/（跟 data/homemap/ 同檔名，07z hmDir）也進這個快取，切過去看過一次之後改版不用重抓\n";
  assert.equal(SWV.split(HMR).length, 2, "src/sw.js 的寫實圖說明要剛好是這一行"); assert.equal(SWV.split("|homemap|homemap-real|").length, 2, "外觀快取正則的 homemap-real 要剛好一處");
  /* 12/23 W521（一個檔 CDN 失敗不再拖累全部檔）：改到 CDN 失敗處理，發布前根目錄還是舊的，兩邊都逐字換回改之前的寫法再比。新增的兩段用 sha256 釘住，多改一個字就換不掉、照樣紅。行為由 test-w521-sw-cdndown-1223.js 驗 */
  const W521_CUT = [[/\/\* 12\/23 W521（場景底圖整張空白）[\s\S]*?\nfunction cdnFail\(q\)[^\n]*\n/, "0812b33d129c6cbc"], [/\/\* 12\/23 W521：GitHub 也沒有[^\n]*\n/, "cc92d9baa80d1f78"]];
  const W521 = [
    ["FP=null;const cdnBad=new Map();", "FP=null;"],
    ["const cdnAble=(rel,req)=>!PREVIEW&&", "const useCdn=(rel,req)=>!PREVIEW&&"],
    ["&&!(req&&req.headers.has(\"range\"));\nconst useCdn=(rel,req)=>cdnAble(rel,req)&&Date.now()>cdnDown&&Date.now()>(cdnBad.get(rel)||0);", "&&Date.now()>cdnDown&&!(req&&req.headers.has(\"range\"));"],
    ["網路錯、逾時或 5xx 就記 cdnFail(q)（q.rel＝整檔的路徑、q.ms＝逾時）。", "網路錯或 5xx 之後 2 分鐘都直接走 GitHub。"],
    ["async function cdnRaw(rel,mode,sig,q){", "async function cdnRaw(rel,mode,sig){"],
    ["ac.abort(),q.ms||10000);", "ac.abort(),10000);"],
    ["if(r.status>=500)cdnFail(q);", "if(r.status>=500)cdnDown=Date.now()+120000;"],
    ["if(!(sig&&sig.aborted))cdnFail(q);return null}}\n/* 切塊", "if(!(sig&&sig.aborted))cdnDown=Date.now()+120000;return null}}\n/* 切塊"],
    ["中途斷掉時回應會出錯，這個檔接下來 2 分鐘先走 GitHub */", "中途斷掉時回應會出錯，接下來 2 分鐘改走 GitHub */"],
    ["async function cdnParts(rel,mode,sig,want,q){", "async function cdnParts(rel,mode,sig,want){"],
    ["cdnRaw(rel+\".parts.json\",mode,sig,q)", "cdnRaw(rel+\".parts.json\",mode,sig)"],
    ["cdnRaw(dir+P.parts[0].f,mode,sig,q)", "cdnRaw(dir+P.parts[0].f,mode,sig)"],
    ["（回應出錯，這個檔接下來 2 分鐘先走 GitHub）；畫面自己取消的不算 CDN 失敗 */", "（回應出錯，接下來 2 分鐘改走 GitHub） */"],
    ["cdnRaw(dir+P.parts[i].f,mode,sig,q)", "cdnRaw(dir+P.parts[i].f,mode,sig)"],
    ["if(!(sig&&sig.aborted))cdnFail(q);ctl.error(err)", "cdnDown=Date.now()+120000;ctl.error(err)"],
    ["async function cdnGet(rel,url,mode,sig,onStale,q={rel}){", "async function cdnGet(rel,url,mode,sig,onStale){"],
    ["const p=await cdnParts(rel,mode,sig,want,q)", "const p=await cdnParts(rel,mode,sig,want)"],
    ["const r=await cdnRaw(rel,mode,sig,q)", "const r=await cdnRaw(rel,mode,sig)"],
    ["(await cdnParts(rel,mode,sig,want,q))", "(await cdnParts(rel,mode,sig,want))"],
    ["catch(e){if(!(sig&&sig.aborted))cdnFail(q);return null}}\n/* 先試", "catch(e){return null}}\n/* 先試"],
    ["const sig=req&&req.signal,q={rel,bad:cdnAble(rel,req)},ask=()=>cdnGet(rel,url,mode,sig,o=>{st=o},q);if(useCdn(rel,req)){q.bad=false;const r=await ask();", "if(useCdn(rel,req)){const r=await cdnGet(rel,url,mode,req&&req.signal,o=>{st=o});"],
    ["if(!st){const g=await gh();if(!q.bad||!g||g.ok||(sig&&sig.aborted)||!(await cdnAlive()))return g;q.ms=5000;return(await ask())||st||g}\n  try", "if(!st)return gh();try"],
    [".json$/.test(url.pathname)){if(cdnAble(rel,req))", ".json$/.test(url.pathname)){if(useCdn(rel,req))"],
    ["has(\"pre\")){if(cdnAble(rel,req))", "has(\"pre\")){if(useCdn(rel,req))"],
    ["const res=await viaCdn(req,rel,url,\"no-cache\",()=>fetch(req.url,{cache:\"no-cache\"}));if(res.ok)await c.put(req.url,res.clone());return isolate(res)}\n    // 外觀圖", "const res=await fetch(req.url,{cache:\"no-cache\"});if(res.ok)await c.put(req.url,res.clone());return isolate(res)}\n    // 外觀圖"],
  ];
  const sha = x => require("crypto").createHash("sha256").update(x).digest("hex").slice(0, 16);
  for (const [re, h] of W521_CUT) assert.equal(sha((SWV.match(re) || [""])[0]), h, "src/sw.js 的 W521 新增段被改過：" + re);
  for (const [n] of W521) assert.equal(SWV.split(n).length, 2, "src/sw.js 的 W521 改動要剛好一處：" + n);
  const un521 = s => W521.reduce((x, [n, o]) => x.replace(n, () => o), W521_CUT.reduce((x, [re, h]) => x.replace(re, m => sha(m) === h ? "" : m), s));
  const strip = s => un521(s).replace(HMR, "").replace("|homemap|homemap-real|", "|homemap|").replace(DAILY, "").replace(/\/\* W304（12\/2）[\s\S]*?const PREVIEW=[^;]+;\n/, "").replace("!PREVIEW&&", "")
    .replace(/if\(PREVIEW\)\{e\.waitUntil[^\n]*?return\}[^\n]*?\*\/ ?/, "").replace(/\n  if\(PREVIEW\)\{e\.respondWith\(pvGet[^\n]*/, "").replace(/\/\* W304：預覽站的抓法[\s\S]*?status:503,headers:\{"content-type":"text\/plain; charset=utf-8"\}\}\)\}\n/, "");
  const before = strip(SWV);
  for (const k of ["PREVIEW", "pvGet"]) assert.ok(!before.includes(k), "拿掉 W304 段落後還剩 " + k);
  /* 對照倉庫根目錄的 sw.js（main 上是修正前那份；發布後是這份蓋版號）：兩邊都拿掉 W304 段落、版號換成同一個，要逐字相同 */
  assert.ok(ROOT, "找不到倉庫根目錄（run-tests 的 xiangqi-lab/site 或公開倉庫根目錄）");
  assert.equal(strip(noVer(rd(path.join(ROOT, "sw.js")))), before, "正式站那條路徑跟修正前不一樣");
});

/* ---------- preview-build.js：src 的 sw.js 蓋版號放到根目錄 ---------- */
test("W304 preview-build：syncSw 把 src 的 sw.js 換上 release.json 版號放到根目錄；佔位字不對就停", () => {
  const { syncSw } = require(PB);
  const d = fs.mkdtempSync(path.join(os.tmpdir(), "w304-")), s = path.join(d, "source", "xiangqi-lab", "src");
  try {
    fs.mkdirSync(s, { recursive: true });
    fs.writeFileSync(path.join(s, "sw.js"), 'x\nconst VERSION="__VERSION__";\nconst PREVIEW=1;\n');
    fs.writeFileSync(path.join(d, "sw.js"), 'x\nconst VERSION="20261202-0947";\n');
    assert.equal(syncSw(d, "20261202-0947"), true);
    assert.equal(fs.readFileSync(path.join(d, "sw.js"), "utf8"), 'x\nconst VERSION="20261202-0947";\nconst PREVIEW=1;\n');
    assert.equal(syncSw(d, "20261202-0947"), false, "一樣就不再寫");
    assert.throws(() => syncSw(d, "bad"), /版號不對/);
    fs.writeFileSync(path.join(s, "sw.js"), 'const VERSION="__VERSION__";const VERSION="__VERSION__";');
    assert.throws(() => syncSw(d, "20261202-0947"), /佔位字|VERSION/);
    /* 實際的 src/sw.js 也要剛好一個佔位字 */
    assert.equal(SW.split('const VERSION="__VERSION__";').length, 2);
    const pb = rd(PB);
    assert.match(pb, /swSynced = syncSw\(root, version\);/, "完整建置要呼叫 syncSw");
  } finally { fs.rmSync(d, { recursive: true, force: true }) }
});

/* ---------- 02-shell.js：W253 WebView 太舊的判斷 ---------- */
function oldWvBlock(src = SHELL) {
  const a = src.indexOf("/* 11/13 Android 舊 WebView 降級提示"), b = src.indexOf("setTimeout(show,2500)}", a);
  assert.ok(a > 0 && b > a, "02-shell.js 找不到降級提示那一段");
  return src.slice(a, b + "setTimeout(show,2500)}".length);
}
const UA = v => `Mozilla/5.0 (Linux; Android 16; sdk_gphone64_x86_64; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/${v} Mobile Safari/537.36 XQQianqiuApp/1`;
function shellEnv({ ua = UA("133.0.6943.137"), host = "localhost", src = SHELL } = {}) {
  const timers = [], modals = [], toasts = [], warns = [], engine = { load: () => Promise.resolve("真的"), search: () => Promise.resolve("真的"), prefetch: () => Promise.resolve("真的") };
  const ctx = {
    OFF: true, navigator: { userAgent: ua }, self: { crossOriginIsolated: false }, window: { XQEngine: engine }, XQEngine: engine, location: { hostname: host },
    store: { get: (k, d) => d, set: () => {} }, document: { querySelector: () => null },
    setTimeout: (f, t) => { timers.push({ f, t }) }, modal: (html, b) => { modals.push(html) }, toast: m => toasts.push(m),
    console: { warn: m => warns.push(m) }, esc: s => String(s), Promise, Error, String, RegExp,
  };
  vm.createContext(ctx);
  vm.runInContext(oldWvBlock(src), ctx);
  while (timers.length) timers.shift().f();
  return { ctx, modals, toasts, warns, engine };
}

test("W253 nwvKind：看網域和 WebView 主版本——預覽站＝site、localhost 133＝照舊跳、154 以上不說太舊、iOS 照舊", () => {
  const code = SHELL.slice(SHELL.indexOf("const NWV_OK="), SHELL.indexOf("function nwvNote("));
  const k = new Function(code + ";return nwvKind")();
  assert.equal(k(UA("133.0.6943.137"), "8013bbaf.xiangqi-pr-preview.pages.dev", false), "site");
  assert.equal(k(UA("154.0.8037.73"), "raysonchen2023-cloud.github.io", false), "site");
  assert.equal(k(UA("133.0.6943.137"), "localhost", false), "modal");
  assert.equal(k(UA("153.0.1.1"), "localhost", false), "modal");
  assert.equal(k(UA("154.0.8037.73"), "localhost", false), "new");
  assert.equal(k("Mozilla/5.0 (iPhone) XQQianqiuApp/1", "localhost", true), "modal");
  assert.equal(k("Mozilla/5.0 (iPhone) XQQianqiuApp/1", "127.0.0.1", true), "modal", "iOS 本機伺服器 127.0.0.1 也是 App 內建頁面");
  assert.equal(k(UA("133.0.6943.137"), null, false), "modal", "讀不到網域時照舊");
});

test("W253 App 的 WebView 開預覽站：不跳「WebView 太舊」視窗；改用備用棋手，引擎失敗說的是「不是 App 內建頁面」", async () => {
  const e = shellEnv({ host: "8013bbaf.xiangqi-pr-preview.pages.dev" });
  assert.equal(e.modals.length, 0, "預覽站不能跳「需要更新手機元件」");
  assert.equal(e.toasts.length, 0);
  assert.equal(e.ctx.window.XQ_ENG_FALLBACK, 1, "對局照樣改請備用棋手");
  assert.ok(e.warns.some(w => /不是 App 內建的頁面/.test(w)));
  await assert.rejects(e.engine.search(), err => /不是 App 內建的頁面/.test(err.message) && !/太舊/.test(err.message));
});

test("W253 改壞驗證：nwvKind 一律回 modal（＝修正前），同一個預覽站情境就跳出「WebView 版本太舊」", () => {
  const bad = SHELL.replace("function nwvKind(ua,host,ios){", 'function nwvKind(ua,host,ios){return"modal";');
  assert.notEqual(bad, SHELL);
  const e = shellEnv({ host: "8013bbaf.xiangqi-pr-preview.pages.dev", src: bad });
  assert.equal(e.modals.length, 1);
  assert.match(e.modals[0], /WebView 版本太舊/);
});

test("W253 App 內建頁面：WebView 133 照舊跳原本的說明；154 以上沒隔離不說太舊、改說沒有啟動成功", async () => {
  const a = shellEnv({ host: "localhost" });
  assert.equal(a.modals.length, 1);
  assert.match(a.modals[0], /Android System WebView 版本太舊/);
  assert.match(a.modals[0], /133\.0\.6943\.137/);
  const b = shellEnv({ ua: UA("154.0.8037.73"), host: "localhost" });
  assert.equal(b.modals.length, 0);
  assert.equal(b.toasts.length, 1);
  assert.ok(!/太舊/.test(b.toasts[0]) && /沒有啟動成功/.test(b.toasts[0]));
  await assert.rejects(b.engine.load(), err => !/太舊/.test(err.message));
});

test("〔原始碼〕改到的 js 是 LF、一行程式裡沒有 // 註解", () => {
  for (const f of [path.join(LAB, "src", "sw.js"), path.join(SRC, "xiangqi-db", "m", "02-shell.js"), PB]) {
    const raw = fs.readFileSync(f, "utf8");
    assert.ok(!raw.includes("\r"), "有 CRLF：" + f);
  }
  for (const s of [SW.slice(SW.indexOf("/* W304")), oldWvBlock()]) {
    for (const ln of s.split("\n")) if (/PREVIEW|pvGet|nwv|NWV_/.test(ln)) assert.ok(!/[^:"'`]\/\/ /.test(ln.replace(/https?:\/\//g, "")), "不能有 // 註解：" + ln.slice(0, 60));
  }
});
