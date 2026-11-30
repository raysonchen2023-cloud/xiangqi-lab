/* W55（iMac P-7，11/30 iMac Claude 1）：聲控走棋（06-cpu.js voiceMove，網頁 webkitSpeechRecognition）
   權限被拒、沒網路、沒聽到、沒有麥克風、其他錯誤時：
   ① 提示說清楚「可以直接點棋盤下棋」，不丟原始錯誤碼（原本會顯示「語音辨識失敗：network」）；
   ② 出錯後收起「請說棋步」提示、放掉 VC_REC，不重試；再按一次 🎤 照樣能重新開始；
   ③ 每一句提示在英文字典 I18N_EN 都有翻譯（原本這幾句英文模式會直接顯示中文）。
   用 vm 跑 06-cpu.js 裡真正的 VC_MSG 與 voiceMove（切出那一段），SpeechRecognition 用假的，觸發 onerror。
   用法 node --test xiangqi-lab/tools/test-w55-voice-deny-1130.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = (f) => fs.readFileSync(path.join(M, f), "utf8");

function slice(src) {
  const a = src.indexOf("const VC_MSG="); assert.ok(a >= 0, "06-cpu.js 找不到 VC_MSG");
  const b = src.indexOf("\nconst vcOn=", a); assert.ok(b > a, "找不到 voiceMove 結尾（const vcOn=）");
  return src.slice(a, b);
}
/* 跑一次：觸發 code 這個錯誤，回 {toasts, tipLeft, recFreed, starts} */
function runErr(src, code, throwOnStart) {
  const toasts = [], body = [], recs = [];
  const el = () => { const o = { innerHTML: "", className: "", remove() { const i = body.indexOf(o); if (i >= 0) body.splice(i, 1) }, contains: () => false, querySelector: () => ({ onclick: null }) }; return o };
  function FakeRec() { this.start = () => { if (throwOnStart) throw new Error("x") }; this.abort = () => {}; recs.push(this) }
  const c = { window: {}, toast: (m) => toasts.push(m), vibrate() {}, modal() {}, esc: String, vcMatch: () => [], setTimeout: () => 1, clearTimeout() {},
    document: { createElement: el, body: { append: (o) => body.push(o) }, addEventListener() {}, removeEventListener() {} } };
  c.window = Object.assign(c.window, { webkitSpeechRecognition: FakeRec, addEventListener() {}, removeEventListener() {} });
  vm.createContext(c);
  vm.runInContext("let VC_REC=null,VC_END=null;function vcCancel(){if(VC_END)VC_END()}\n" + slice(src) + "\nthis.__voiceMove=voiceMove;this.__state=()=>({rec:VC_REC})", c);
  c.__voiceMove(() => ({ board: [], legal: [], play() {} }));
  if (!throwOnStart) { assert.equal(recs.length, 1, "要建一個 SpeechRecognition"); recs[0].onerror({ error: code }) }
  return { toasts, tipLeft: body.length, recFreed: c.__state().rec === null, recs: recs.length, c };
}
const SRC = rd("06-cpu.js"), I18N = rd("07i18n.js");

test("① 各種錯誤的提示：說清楚可以直接點棋盤，不丟原始錯誤碼", () => {
  const want = { "not-allowed": /沒有被允許.*點棋盤/, "service-not-allowed": /沒有被允許.*點棋盤/, network: /要連網.*點棋盤/, "audio-capture": /麥克風.*點棋盤/, "no-speech": /沒聽到聲音/, "language-not-supported": /沒成功.*點棋盤/ };
  for (const [code, re] of Object.entries(want)) {
    const r = runErr(SRC, code);
    assert.equal(r.toasts.length, 1, code + "：只跳一句提示");
    assert.match(r.toasts[0], re, code + "：提示內容");
    assert.ok(!/[a-z]{4,}/i.test(r.toasts[0].replace("🎤", "")), code + "：提示不該出現英文錯誤碼，實際「" + r.toasts[0] + "」");
  }
  assert.equal(runErr(SRC, "aborted").toasts.length, 0, "自己取消（aborted）不跳提示");
  assert.match(runErr(SRC, null, true).toasts[0], /無法開始聲控.*點棋盤/, "start() 丟錯時的提示");
});

test("② 出錯後收起提示、放掉 VC_REC，不重試；再按一次 🎤 可以重新開始", () => {
  for (const code of ["not-allowed", "network", "no-speech"]) {
    const r = runErr(SRC, code);
    assert.equal(r.tipLeft, 0, code + "：「請說棋步」提示要收起來");
    assert.ok(r.recFreed, code + "：VC_REC 要放掉（不然下一次按 🎤 會被當成取消）");
    assert.equal(r.recs, 1, code + "：不能自己重試");
  }
});

test("③ 每一句聲控提示在英文字典都有翻譯", () => {
  const c = {}; vm.createContext(c); vm.runInContext(slice(SRC).split("\nfunction voiceMove")[0] + "\nthis.__m=VC_MSG", c);
  const msgs = Object.values(c.__m).concat(["沒聽到棋步，已取消聲控", "已取消聲控，可以直接點棋盤下棋"]);
  const a = I18N.indexOf("const I18N_EN={"); assert.ok(a >= 0);
  for (const m of msgs) assert.ok(I18N.indexOf(JSON.stringify(m) + ":", a) > a, "英文字典沒有「" + m + "」");
});
