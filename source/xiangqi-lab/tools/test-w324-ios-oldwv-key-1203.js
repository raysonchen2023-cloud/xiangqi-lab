/* 12/03 W324：iOS 原生 App 電腦棋手啟動失敗時，完整說明視窗永遠不會跳出，只出一行吐司（PDCA）。
   原因：02-shell.js 用 WebView 版號 wv 當「這個版本不再跳出」的鍵；iOS 的 UA 沒有 Chrome/，wv 是空字串，
   store.get("oldWvMute","") 預設也是空字串，所以一開始就當成「按過了」。
   修法：iOS 用「iOS 系統版本／App 版號（XQ_BUILD）」當鍵，Android 用 WebView 版號（讀不到改用 App 版號）；鍵是空字串時不算按過。
   這支用 vm 原樣跑 02-shell.js 那一段（假的 navigator／store／modal／toast），真的按「這個版本不再跳出」，再用同一份存檔重開：
     ① iOS 第一次失敗要跳視窗；按過後同 iOS 版本、同 App 版號只出吐司；App 更新或 iOS 更新要再跳；
     ② Android 照舊：按過同一個 WebView 版本不再跳、WebView 換版再跳；
     ③ Android 讀不到 WebView 版號時改用 App 版號；連 App 版號都沒有，每次都跳（不能當成按過）；
     ④ 改壞驗證：把程式實際改回舊寫法、拿掉「鍵不是空字串」的條件、按鈕存回 wv，對應情境要紅。
   用法：node source/run-tests.js test-w324-ios-oldwv-key-1203.js（或 node --test 這支檔） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SHELL = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "02-shell.js"), "utf8").replace(/\r\n/g, "\n");

const UA_IOS = (v) => "Mozilla/5.0 (iPhone; CPU iPhone OS " + v + " like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 XQQianqiuApp/1";
const UA_IPAD = "Mozilla/5.0 (iPad; CPU OS 18_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 XQQianqiuApp/1";
const UA_AND = (v) => "Mozilla/5.0 (Linux; Android 16; sdk_gphone64_x86_64 Build/BE2A.250530.026.F3; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/" + v + " Mobile Safari/537.36 XQQianqiuApp/1";
const UA_AND_NOCHROME = "Mozilla/5.0 (Linux; Android 16; sdk_gphone64_x86_64; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Mobile Safari/537.36 XQQianqiuApp/1";

/* 02-shell.js 從 coiWarn 說明註解到 NATIVE_OLDWV 視窗那段結束（同 test-w254-oldwv-en-1203.js 的切法） */
function block(src) {
  const a = src.indexOf("/* 11/13 Android 舊 WebView 降級提示"), b = src.indexOf("setTimeout(show,2500)}", a);
  assert.ok(a > 0 && b > a, "02-shell.js 找不到電腦棋手啟動失敗那一段");
  return src.slice(a, b + "setTimeout(show,2500)}".length);
}
/* 跑一次（＝App 開一次）：mem 是存檔，跨次共用；回傳視窗、吐司，以及按下某顆按鈕的函式 */
function open(code, { ua, mem, build }) {
  const timers = [], modals = [], toasts = [];
  const engine = { load: () => Promise.resolve("ok"), search: () => Promise.resolve("ok"), prefetch: () => Promise.resolve("ok") };
  const ctx = {
    OFF: true, navigator: { userAgent: ua, maxTouchPoints: 5 }, self: { crossOriginIsolated: false }, window: {}, XQEngine: engine,
    location: { hostname: "localhost", reload: () => {} }, console: { warn: () => {} },
    sessionStorage: { getItem: () => null, setItem: () => {}, removeItem: () => {} }, performance: { now: () => 60000 },
    store: { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v } },
    document: { querySelector: () => null, body: { classList: { contains: () => false } } },
    setTimeout: (f) => { timers.push(f); return timers.length }, modal: (html, buttons) => { modals.push({ html, buttons }) }, toast: (m) => toasts.push(m),
    esc: (s) => String(s), Promise, Error, String, RegExp,
  };
  if (build !== undefined) ctx.XQ_BUILD = build;
  ctx.window.XQEngine = engine;
  vm.createContext(ctx);
  vm.runInContext(code, ctx);
  for (let i = 0; i < 40 && timers.length; i++) timers.shift()();
  const press = (label) => { const m = modals[modals.length - 1]; assert.ok(m, "沒有視窗可以按"); const b = m.buttons.find((x) => x[0] === label); assert.ok(b, "找不到按鈕：" + label); if (b[1]) b[1]() };
  return { modal: modals.length, toast: toasts.length, press };
}
/* 一連串開 App 的結果：每一步 [ua, build, 要不要按「不再跳出」]，回傳每一步 "視窗"／"吐司"／"沒有" */
function story(code, steps, mem = {}) {
  return steps.map(([ua, build, mute]) => {
    const r = open(code, { ua, mem, build });
    const out = r.modal ? "視窗" : r.toast ? "吐司" : "沒有";
    if (mute && r.modal) r.press("這個版本不再跳出");   /* 沒跳視窗就按不到；正常情況下要按的那一步 WANT 都要求是「視窗」 */
    return out;
  });
}
const B1 = "20261203-0700", B2 = "20261204-0900";
const CASES = {
  ios: [[UA_IOS("18_1"), B1, false], [UA_IOS("18_1"), B1, true], [UA_IOS("18_1"), B1, false], [UA_IOS("18_1"), B2, false], [UA_IOS("18_2"), B2, true], [UA_IOS("18_2"), B2, false]],
  ipad: [[UA_IPAD, B1, false], [UA_IPAD, B1, true], [UA_IPAD, B1, false]],
  and: [[UA_AND("133.0.6943.137"), B1, false], [UA_AND("133.0.6943.137"), B1, true], [UA_AND("133.0.6943.137"), B2, false], [UA_AND("134.0.6998.39"), B2, false]],
  andNoWv: [[UA_AND_NOCHROME, B1, false], [UA_AND_NOCHROME, B1, true], [UA_AND_NOCHROME, B1, false], [UA_AND_NOCHROME, B2, false]],
  andNoKey: [[UA_AND_NOCHROME, undefined, true], [UA_AND_NOCHROME, undefined, false]],
};
const WANT = {
  ios: ["視窗", "視窗", "吐司", "視窗", "視窗", "吐司"],
  ipad: ["視窗", "視窗", "吐司"],
  and: ["視窗", "視窗", "吐司", "視窗"],
  andNoWv: ["視窗", "視窗", "吐司", "視窗"],
  andNoKey: ["視窗", "視窗"],
};
const all = (code) => Object.fromEntries(Object.keys(CASES).map((k) => [k, story(code, CASES[k])]));

test("iOS：第一次失敗跳視窗；按過「這個版本不再跳出」後同版本只出吐司；App 更新、iOS 更新都再跳（iPad 同）", () => {
  const r = all(block(SHELL));
  assert.deepEqual(r.ios, WANT.ios);
  assert.deepEqual(r.ipad, WANT.ipad);
});

test("Android：同一個 WebView 版本按過不再跳（App 更新也不跳）、WebView 換版再跳；讀不到 WebView 版號改用 App 版號；連 App 版號都沒有就每次跳", () => {
  const r = all(block(SHELL));
  assert.deepEqual(r.and, WANT.and);
  assert.deepEqual(r.andNoWv, WANT.andNoWv);
  assert.deepEqual(r.andNoKey, WANT.andNoKey);
});

test("存檔裡記的鍵：iOS 是「ios:系統版本/App 版號」、Android 是 WebView 版號", () => {
  const m1 = {}, m2 = {};
  story(block(SHELL), [[UA_IOS("18_1"), B1, true]], m1);
  story(block(SHELL), [[UA_AND("133.0.6943.137"), B1, true]], m2);
  assert.equal(m1.oldWvMute, "ios:18_1/" + B1);
  assert.equal(m2.oldWvMute, "133.0.6943.137");
});

test("改壞驗證：把程式實際改壞後照樣跑，對應情境要紅", () => {
  const code = block(SHELL);
  const bad = (a, b) => { assert.equal(code.split(a).length, 2, "改壞的位置要剛好一處：" + a.slice(0, 60)); const o = code.split(a).join(b); new vm.Script(o); return all(o) };
  const same = (r) => Object.keys(WANT).every((k) => JSON.stringify(r[k]) === JSON.stringify(WANT[k]));
  /* 只看指定情境：紅的要是該紅的那個，不是被別的情境帶紅 */
  const ok = (r, k) => JSON.stringify(r[k]) === JSON.stringify(WANT[k]);
  assert.equal(same(all(code)), true, "對照組要過");
  /* 舊寫法：鍵就是 wv，iOS 一開始就算按過 */
  assert.equal(same(bad('mute=!!wvKey&&store.get("oldWvMute","")===wvKey', 'mute=store.get("oldWvMute","")===wv')), false, "改回舊寫法");
  assert.equal(ok(bad('mute=!!wvKey&&store.get("oldWvMute","")===wvKey', 'mute=store.get("oldWvMute","")===wv'), "ios"), false, "改回舊寫法：iOS 要紅");
  /* 拿掉「鍵不是空字串」：Android 連 App 版號都沒有時，空鍵＝存檔預設，一開始就算按過 */
  assert.equal(same(bad("mute=!!wvKey&&", "mute=")), false, "拿掉鍵不是空字串的條件");
  assert.equal(ok(bad("mute=!!wvKey&&", "mute="), "andNoKey"), false, "拿掉條件：沒有鍵的 Android 要紅");
  /* 按鈕存回 wv：iOS 按了也沒記到 */
  assert.equal(same(bad('store.set("oldWvMute",wvKey)', 'store.set("oldWvMute",wv)')), false, "按鈕存回 wv");
  assert.equal(ok(bad('store.set("oldWvMute",wvKey)', 'store.set("oldWvMute",wv)'), "ios"), false, "按鈕存回 wv：iOS 要紅");
  /* iOS 鍵不帶 App 版號：App 更新後不再跳 */
  assert.equal(same(bad('+"/"+XB:', '+"/":')), false, "iOS 鍵不帶 App 版號");
  assert.equal(ok(bad('+"/"+XB:', '+"/":'), "ios"), false, "不帶 App 版號：iOS 要紅");
});
