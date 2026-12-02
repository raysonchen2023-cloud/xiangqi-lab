/* 12/03 W254：英文模式下「電腦棋手沒有啟動成功／電腦棋手需要更新手機元件」視窗只有「知道了」是英文，標題、說明、「這個版本不再跳出」都是寫死的中文。
   修法：照同一個流程旁邊 coiWarn 視窗的做法，在 m/07i18n.js 的字典（I18N_EN）新增詞條，02-shell.js 不動（中文模式逐字不變）。
   英文模式時 07i18n 的 MutationObserver 會把新加進畫面的文字節點逐段查字典換掉（i18nLine）；這支測試照同一條路：
     ① 用 vm 原樣跑 02-shell.js 那一段（假的 navigator／location／modal／toast／store），收集真的會顯示給玩家的字：
        視窗標題、說明的每個文字節點（<br> 切開）、兩顆按鈕、吐司、XQEngine 退回的錯誤訊息（06-cpu／08b 用 toast(e.message) 顯示，local.js 加「⚠ 」前綴）；
     ② 用 vm 載入 07i18n.js 的純函式區段，每個文字節點過 i18nLine，結果不能留中日韓文字；
     ③ 中文模式：同一套假資料跑出來的字，跟 origin/main（改之前）跑出來的雜湊相同；
     ④ 改壞驗證：從字典拿掉 iOS 說明、Android 標題、「這個版本不再跳出」、預覽站那句，對應情境要紅。
   情境：iOS App、Android App（WebView 133＝太舊）、Android App（WebView 160＝不是太舊、沒啟動成功）、App 開預覽站（不是內建頁面）、網頁版沒有多執行緒（coiWarn）。
   用法：node source/run-tests.js test-w254-oldwv-en-1203.js（或 node --test 這支檔） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), crypto = require("crypto");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const SHELL = rd(path.join(M, "02-shell.js")), I18N = rd(path.join(M, "07i18n.js"));
const CJK = /[㐀-鿿豈-﫿]/;

const UA_IOS = "Mozilla/5.0 (iPhone; CPU iPhone OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 XQQianqiuApp/1";
const UA_AND = v => "Mozilla/5.0 (Linux; Android 16; sdk_gphone64_x86_64 Build/BE2A.250530.026.F3; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/" + v + " Mobile Safari/537.36 XQQianqiuApp/1";
const UA_WEB = "Mozilla/5.0 (Linux; Android 16) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/133.0.6943.137 Mobile Safari/537.36";

/* 02-shell.js 從 coiWarn 說明註解到 NATIVE_OLDWV 視窗那段結束（setTimeout(show,2500)}） */
function block(src) {
  const a = src.indexOf("/* 11/13 Android 舊 WebView 降級提示"), b = src.indexOf("setTimeout(show,2500)}", a);
  assert.ok(a > 0 && b > a, "02-shell.js 找不到電腦棋手啟動失敗那一段");
  return src.slice(a, b + "setTimeout(show,2500)}".length);
}
/* 假環境：計時器手動推進；modal／toast 記下來；store 用記憶體 */
function run(code, { ua, host = "localhost", mem = {}, coi = false, web = false }) {
  const timers = [], modals = [], toasts = [], ss = {};
  const engine = { load: () => Promise.resolve("ok"), search: () => Promise.resolve("ok"), prefetch: () => Promise.resolve("ok") };
  const ctx = {
    OFF: true, navigator: { userAgent: ua, maxTouchPoints: 5 }, self: { crossOriginIsolated: coi }, window: {}, XQEngine: engine,
    location: { hostname: host, reload: () => {} }, console: { warn: () => {} },
    sessionStorage: { getItem: k => ss[k] == null ? null : ss[k], setItem: (k, v) => { ss[k] = String(v) }, removeItem: k => { delete ss[k] } },
    performance: { now: () => 60000 },
    store: { get: (k, d) => k in mem ? mem[k] : d, set: (k, v) => { mem[k] = v } },
    document: { querySelector: () => null, body: { classList: { contains: () => false } } },
    setTimeout: f => { timers.push(f); return timers.length }, modal: (html, buttons) => { modals.push({ html, buttons: Array.from(buttons, b => b[0]) }) }, toast: m => toasts.push(m),
    esc: s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
    Promise, Error, String, RegExp,
  };
  ctx.window.XQEngine = engine;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  if (web) vm.runInContext('coiWarn({engine:1,turn:"b",human:"r"})', ctx);
  for (let i = 0; i < 40 && timers.length; i++) timers.shift()();
  return { modals, toasts, engine };
}
/* 收集一個情境畫面上看得到的字：視窗的文字節點與按鈕、吐司、引擎錯誤訊息（toast 原句、local.js 的「⚠ 」前綴） */
async function scene(code, o) {
  const r = run(code, o), out = [];
  for (const m of r.modals) {
    const t = m.html.replace(/<br\s*\/?>/g, "\u0000").replace(/<[^>]*>/g, "\u0000").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    for (const s of t.split("\u0000")) if (s.trim()) out.push(["視窗", s]);
    for (const b of m.buttons) out.push(["按鈕", b]);
  }
  for (const t of r.toasts) out.push(["吐司", t]);
  for (const k of ["load", "search", "prefetch"]) {
    const msg = await r.engine[k]().then(() => null, e => e.message);
    if (msg != null) { out.push(["引擎錯誤", msg]); out.push(["引擎錯誤（local.js）", "⚠ " + msg.slice(0, 160)]) }
  }
  return { out, modals: r.modals.length, toasts: r.toasts.length };
}
const SCENES = {
  "iOS App（預設：第一次失敗跳視窗，W324）": { ua: UA_IOS },
  "iOS App（按過這個版本不再跳出，W324）": { ua: UA_IOS, mem: { oldWvMute: "ios:18_1/" } },
  "iOS App（視窗）": { ua: UA_IOS, mem: { oldWvMute: "其他版本" } },
  "Android App WebView 133（太舊，視窗）": { ua: UA_AND("133.0.6943.137") },
  "Android App WebView 133（按過這個版本不再跳出）": { ua: UA_AND("133.0.6943.137"), mem: { oldWvMute: "133.0.6943.137" } },
  "Android App WebView 160（沒啟動成功）": { ua: UA_AND("160.0.7000.1") },
  "App 開預覽站（不是內建頁面）": { ua: UA_AND("160.0.7000.1"), host: "w96.xiangqi-pr-preview.pages.dev" },
  "iOS App 開預覽站": { ua: UA_IOS, host: "w96.xiangqi-pr-preview.pages.dev" },
  "網頁版沒有多執行緒（coiWarn）": { ua: UA_WEB, web: true },
};

/* 07i18n.js 純函式區段（跟 test-i18n.js 同一個載法） */
function loadI18n(src) {
  const i = src.indexOf("#I18N-PURE-BEGIN"), j = src.indexOf("/* #I18N-PURE-END */");
  assert.ok(i > 0 && j > i, "找不到 #I18N-PURE 區段");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(src.slice(src.indexOf("\n", i) + 1, j) + ";this.R={I18N_EN,i18nLine}", ctx, { filename: "07i18n(純函式)" });
  return ctx.R;
}
/* 英文模式：每個文字節點照 MutationObserver 的做法過 i18nLine；回傳還留中文的 */
async function leftovers(R) {
  const bad = [];
  for (const [name, o] of Object.entries(SCENES)) {
    const s = await scene(block(SHELL), o);
    for (const [kind, v] of s.out) {
      if (!CJK.test(v)) continue;
      const t = R.i18nLine(v), en = t == null ? v : t;
      if (CJK.test(en)) bad.push(name + "／" + kind + "：" + v);
    }
  }
  return bad;
}

test("每個情境真的有東西顯示（假環境有觸發到該走的路）", async () => {
  const n = {};
  for (const [name, o] of Object.entries(SCENES)) { const s = await scene(block(SHELL), o); n[name] = [s.modals, s.toasts] }
  assert.deepEqual(n, {
    "iOS App（預設：第一次失敗跳視窗，W324）": [1, 0],
    "iOS App（按過這個版本不再跳出，W324）": [0, 1],
    "iOS App（視窗）": [1, 0],
    "Android App WebView 133（太舊，視窗）": [1, 0],
    "Android App WebView 133（按過這個版本不再跳出）": [0, 1],
    "Android App WebView 160（沒啟動成功）": [0, 1],
    "App 開預覽站（不是內建頁面）": [0, 0],
    "iOS App 開預覽站": [0, 0],
    "網頁版沒有多執行緒（coiWarn）": [1, 0],
  });
});

test("英文模式：iOS、Android、預覽站、網頁版各情境的視窗標題、說明、兩顆按鈕、吐司、引擎錯誤訊息都翻得出英文，不留中日韓文字", async () => {
  const R = loadI18n(I18N);
  assert.deepEqual(await leftovers(R), []);
  /* 抽幾句看翻出來的樣子對不對（iOS 不提 Android、Play 商店；Android 不提 iOS） */
  const ios = await scene(block(SHELL), SCENES["iOS App（視窗）"]), and = await scene(block(SHELL), SCENES["Android App WebView 133（太舊，視窗）"]);
  const en = s => s.out.map(([, v]) => CJK.test(v) ? R.i18nLine(v) : v);
  const I = en(ios), A = en(and);
  assert.ok(I.includes("The computer opponent didn't start"), "iOS 標題：" + I[1]);
  assert.ok(A.includes("The computer opponent needs a phone update"), "Android 標題：" + A[1]);
  assert.ok(I.includes("Got it") && I.includes("Don't show again for this version"), "兩顆按鈕：" + I.slice(-8));
  assert.ok(A.some(s => /^Current WebView version: 133\.0\.6943\.137$/.test(s)), "WebView 版本那行：" + A.join(" | "));
  assert.ok(!I.join(" ").match(/Android|Play Store/), "iOS 不提 Android、Play 商店");
  assert.ok(!A.join(" ").match(/iOS/), "Android 不提 iOS");
  assert.ok(A.some(s => /Android System WebView is too old/.test(s)));
  assert.ok(I.some(s => /update iOS or contact us\.?$/.test(s)));
});

/* 中文模式基準：origin/main（改之前，81771f22）的 02-shell.js 用同一套假資料跑出來的字，JSON 的 SHA-256 */
/* 12/03 W324 起：iOS 預設情境刻意改成跳視窗、另補「按過不再跳出」情境，這兩個不算進雜湊（W324 自己的測試管）；
   其他情境仍然跟改之前（c0cdf1f4 的 02-shell.js，W254 沒動這檔）逐字相同 */
const ZH_SKIP = new Set(["iOS App（預設：第一次失敗跳視窗，W324）", "iOS App（按過這個版本不再跳出，W324）"]);
const ZH_BASE = "f87254c9759ee25159f7ddb792e65d1d39608c3f0b025781c2fbd0d2896ceef8";
async function zhDigest(code) {
  const all = {};
  for (const [name, o] of Object.entries(SCENES)) if (!ZH_SKIP.has(name)) all[name] = (await scene(code, o)).out;
  return { all, h: crypto.createHash("sha256").update(JSON.stringify(all)).digest("hex") };
}
test("中文模式：視窗、吐司、錯誤訊息跟改之前逐字相同（02-shell.js 這段沒動，中文不經字典）", async () => {
  const { all, h } = await zhDigest(block(SHELL));
  assert.equal(h, ZH_BASE, "中文輸出跟改之前不同：" + JSON.stringify(all).slice(0, 400));
  assert.ok(JSON.stringify(all).includes("電腦棋手需要更新手機元件") && JSON.stringify(all).includes("這個版本不再跳出"));
  const a = await scene(block(SHELL), SCENES["iOS App（預設：第一次失敗跳視窗，W324）"]), b = await scene(block(SHELL), SCENES["iOS App（視窗）"]);
  assert.deepEqual(a.out, b.out, "W324：iOS 第一次失敗跳出的視窗要跟原本 iOS 視窗逐字相同");
  const m = await scene(block(SHELL), SCENES["iOS App（按過這個版本不再跳出，W324）"]);
  assert.ok(m.out.some(([k, v]) => k === "吐司" && /^⚠ /.test(v)), "W324：按過不再跳出後只出吐司");
});

test("改壞驗證：從字典拿掉 iOS 說明、Android 標題、「這個版本不再跳出」、預覽站那句，對應情境就留中文（測試會紅）", async () => {
  const cut = (src, key) => {
    const re = new RegExp('\\n?\\s*"' + key.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + '":"(?:[^"\\\\]|\\\\.)*",?');
    const out = src.replace(re, "");
    assert.notEqual(out, src, "改壞沒有生效：" + key);
    return out;
  };
  const cases = [
    ["電腦棋手沒有啟動成功，請把 App 完全關掉再重新開啟；若一直失敗，請更新 iOS 或聯絡我們", /^iOS App.*電腦棋手沒有啟動成功.*更新 iOS/],
    ["電腦棋手需要更新手機元件", /^Android App WebView 133（太舊，視窗）／視窗：電腦棋手需要更新手機元件$/],
    ["這個版本不再跳出", /／按鈕：這個版本不再跳出$/],
    ["這個網址不是 App 內建的頁面（例如 PR 預覽站），App 只替內建頁面開多執行緒，電腦棋手在這裡不能用；要驗電腦棋手請用 Chrome 開這個網址", /^App 開預覽站.*引擎錯誤/],
  ];
  for (const [key, re] of cases) {
    const bad = await leftovers(loadI18n(cut(I18N, key)));
    assert.ok(bad.some(b => re.test(b)), "拿掉「" + key.slice(0, 20) + "」應該要紅，實際：" + JSON.stringify(bad));
  }
});

test("〔原始碼〕W254 新增的詞條在純函式區段裡、沒有彎引號；02-shell.js 這段的中文原句還在（字典靠原句對得上）", () => {
  const j = I18N.indexOf("/* #I18N-PURE-END */"), k = I18N.indexOf("12/03 W254");
  assert.ok(k > 0 && k < j, "W254 詞條要放在 #I18N-PURE-END 前面");
  const seg = I18N.slice(k, j);
  assert.doesNotMatch(seg, /[‘’“”]/, "英文不用彎引號");
  for (const s of ["電腦棋手需要更新手機元件", "這個版本不再跳出", "要等更新才能用", "目前的 WebView 版本"]) assert.ok(block(SHELL).includes(s), "02-shell.js 找不到：" + s);
});
