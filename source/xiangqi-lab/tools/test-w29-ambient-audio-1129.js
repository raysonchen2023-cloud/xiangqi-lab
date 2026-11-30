// W29（P3，11/28 開發者選「改：鎖定畫面不顯示」）：iPhone 鎖定畫面、控制中心出現播放控制，而且靜音鍵打開時配樂還會響。
// 原因：01-board unlockAudio 每次點選都把 navigator.audioSession 改成 playback，蓋掉原生 XQSpeechPlugin 設好的 .ambient。
// 修法（01-board xqAmbSess）：原生 App（xqNat()）設 ambient、把 Media Session 的資訊和按鈕清成 null；網頁版照舊 playback；
//   原生 App 在模組載入時先設一次（早於任何播放），之後每次點選再設一次。
// 這裡用 vm 實跑 01-board 原文裡的 xqAmbSess 和載入時那一行，假的 navigator 記錄 audioSession.type 和 mediaSession 被設成什麼；
// 對照組：網頁版不設 ambient、不碰 Media Session；改壞驗證：拿掉修正會被抓到。
// 用法：node --test xiangqi-lab/tools/test-w29-ambient-audio-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const B = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/01-board.js"), "utf8").replace(/\r\n/g, "\n");
const RE_FN = /function xqAmbSess\(\)\{[^\n]*\n[^\n]*\n/, RE_BOOT = /\nif\(typeof xqNat==="function"&&xqNat\(\)\)xqAmbSess\(\);\n/;
const ACTS = ["play", "pause", "stop", "seekbackward", "seekforward", "seekto", "previoustrack", "nexttrack"];
const MUST = ["play", "pause", "seekbackward", "seekforward", "previoustrack", "nexttrack"];   /* 工單點名一定要清的 */

/* 假的 navigator：記錄每一次設定；audioSession 預設 auto（WebKit 的預設值），mediaSession 先放一份「被當成媒體」的狀態 */
function fakeNav({ sess = true, ms = true } = {}) {
  const log = { types: [], handlers: {}, metaSets: 0 };
  const nav = {};
  if (sess) { let t = "auto"; nav.audioSession = { get type() { return t }, set type(v) { t = v; log.types.push(v) } } }
  if (ms) {
    let meta = { title: "配樂" };
    nav.mediaSession = {
      get metadata() { return meta }, set metadata(v) { meta = v; log.metaSets++ },
      setActionHandler(k, fn) { if (k === "seekto" && nav._noSeekto) throw new TypeError("不支援 seekto"); log.handlers[k] = fn },
    };
    for (const k of ACTS) log.handlers[k] = () => {};   /* 先當作有人登記過按鈕：清掉才算數 */
  }
  return { nav, log };
}
/* 從原文抽出 xqAmbSess 和載入時那一行，在 vm 裡跑；nat＝xqNat() 回什麼 */
function load(src, nat, nav) {
  const fm = RE_FN.exec(src), bm = RE_BOOT.exec(src);
  assert.ok(fm, "01-board 找不到 xqAmbSess"); assert.ok(bm, "01-board 找不到原生 App 載入時呼叫 xqAmbSess 那一行");
  const c = { navigator: nav, xqNat: () => nat, calls: 0 }; vm.createContext(c);
  vm.runInContext(fm[0] + bm[0] + ";this.xqAmbSess=xqAmbSess", c);
  return c;
}

test("原生 App：模組載入時就把 audioSession 設成 ambient（早於任何播放）", () => {
  const { nav, log } = fakeNav();
  load(B, true, nav);
  assert.deepEqual(log.types, ["ambient"], "載入時要設一次 ambient，不能是 playback");
  assert.equal(nav.audioSession.type, "ambient");
});
test("原生 App：Media Session 的資訊和工單點名的每顆按鈕都清成 null", () => {
  const { nav, log } = fakeNav();
  load(B, true, nav);
  assert.equal(log.metaSets, 1, "metadata 要被設過一次");
  assert.equal(nav.mediaSession.metadata, null);
  for (const k of MUST) { assert.ok(k in log.handlers, k + " 沒有記錄"); assert.equal(log.handlers[k], null, k + " 要清成 null") }
  for (const k of ACTS) assert.equal(log.handlers[k], null, k + " 也要清成 null");
});
test("原生 App：之後點選（unlockAudio 再呼叫）被改回 playback 也會拉回 ambient；已是 ambient 不重複設", () => {
  const { nav, log } = fakeNav();
  const c = load(B, true, nav);
  c.xqAmbSess();
  assert.deepEqual(log.types, ["ambient"], "已經是 ambient 就不再設");
  nav.audioSession.type = "playback";   /* 模擬別處改回 playback */
  c.xqAmbSess();
  assert.deepEqual(log.types, ["ambient", "playback", "ambient"]);
  assert.equal(nav.audioSession.type, "ambient");
});
test("原生 App：某一顆按鈕不支援（setActionHandler 丟錯）時，其他按鈕照清", () => {
  const { nav, log } = fakeNav(); nav._noSeekto = true;
  load(B, true, nav);
  assert.equal(typeof log.handlers.seekto, "function", "seekto 丟錯就保持原樣");
  for (const k of ACTS.filter(k => k !== "seekto")) assert.equal(log.handlers[k], null, k + " 要清成 null");
  assert.deepEqual(log.types, ["ambient"]);
});
test("原生 App：沒有 audioSession（iOS 16 以前、Android WebView）、也沒有 mediaSession 時不出錯", () => {
  const a = fakeNav({ sess: false }); load(B, true, a.nav);
  assert.equal(a.nav.audioSession, undefined); assert.equal(a.log.metaSets, 1, "只有 mediaSession 時照樣清");
  const b = fakeNav({ sess: false, ms: false }); const c = load(B, true, b.nav);
  assert.doesNotThrow(() => c.xqAmbSess());
  const d = load(B, true, undefined);   /* 連 navigator 都沒有 */
  assert.doesNotThrow(() => d.xqAmbSess());
});
test("對照組：網頁版載入時什麼都不設；點選時照舊設 playback，不設 ambient、不碰 Media Session", () => {
  const { nav, log } = fakeNav();
  const c = load(B, false, nav);
  assert.deepEqual(log.types, [], "網頁版載入時不設");
  assert.equal(log.metaSets, 0);
  c.xqAmbSess();
  assert.deepEqual(log.types, ["playback"], "網頁版點選時照舊 playback（靜音鍵打開也有聲音）");
  assert.equal(log.metaSets, 0, "網頁版不清 metadata");
  for (const k of ACTS) assert.equal(typeof log.handlers[k], "function", "網頁版不動 " + k);
  assert.ok(!log.types.includes("ambient"));
});
test("〔原始碼〕unlockAudio 改呼叫 xqAmbSess，不再自己寫死 playback；全檔只有 xqAmbSess 設 audioSession.type", () => {
  assert.ok(B.includes("const unlockAudio=()=>{primeVoice();xqAmbSess();\n"));
  assert.ok(!B.includes('navigator.audioSession.type="playback"'), "unlockAudio 不能再直接設 playback");
  assert.equal((B.match(/audioSession\.type=/g) || []).length, 1, "只能有 xqAmbSess 那一處設 type");
});
test("改壞驗證：拿掉修正（原生也設 playback、不清 Media Session）會被抓到", () => {
  const bad = B.replace(RE_FN, 'function xqAmbSess(){try{if(navigator.audioSession&&navigator.audioSession.type!=="playback")navigator.audioSession.type="playback"}catch(e){}}\n\n');
  assert.notEqual(bad, B, "改壞沒有套上");
  const { nav, log } = fakeNav();
  load(bad, true, nav);
  assert.deepEqual(log.types, ["playback"], "壞版本在原生 App 設成 playback：上面的檢查會紅");
  assert.equal(log.metaSets, 0, "壞版本不清 metadata");
  assert.equal(typeof log.handlers.play, "function", "壞版本不清按鈕");
});
