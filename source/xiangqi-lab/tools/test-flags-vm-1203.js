// W289（12/3，#287 審查建議）遠端開關 00f-flags.js 的行為：用 vm 載入真檔案、假的 fetch／localStorage／document，模擬「關掉 → 重開 App」。
//   ① 抓到一份「關」：xqFlag 變關、存進 localStorage.xqFlags；重開（重新載入同一支檔、同一份 localStorage）讀不到開關檔時，照上一次的值還是關著。
//   ② 從沒抓到過又讀不到：全開，也不寫 xqFlags。
//   ③ 格式不對的開關檔（中文代號、off 是陣列）整份不採用：手上那份不動、存檔也不動（只能關、不能開）。
//   ④ 60 秒內回前景不重抓；超過 60 秒會重抓。
//   ⑤ 兩次抓取，舊的回應晚到不採用。
// 用法：node --test xiangqi-lab/tools/test-flags-vm-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const F = path.join(__dirname, "..", "..", "xiangqi-db", "m", "00f-flags.js"), SRC = fs.readFileSync(F, "utf8").replace(/\r\n/g, "\n");
const tick = () => new Promise((r) => setImmediate(r));
const settle = async () => { for (let i = 0; i < 6; i++) await tick() };
const OFF = (k) => ({ v: 1, off: { [k]: "測試" } });

/* 開一次 App：store＝同一份 localStorage（Map）；reply(url)＝這次 fetch 怎麼回（物件＝回 JSON、"fail"＝拒絕、函式＝自己控制 Promise） */
function boot(store, reply, src = SRC, now = { t: 1_000_000 }) {
  const ls = { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: (k) => store.delete(k) };
  const listeners = {}, calls = [];
  const document = { visibilityState: "visible", addEventListener: (e, f) => { (listeners[e] = listeners[e] || []).push(f) } };
  const fetch = (url) => { calls.push(url); const r = typeof reply === "function" ? reply(calls.length) : reply; if (r && typeof r.then === "function") return r; return r === "fail" ? Promise.reject(new Error("離線")) : Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(r))) }) };
  const ctx = { localStorage: ls, document, fetch, setTimeout, AbortController, CustomEvent: class { constructor(t, o) { this.type = t; this.detail = o && o.detail } }, Date: { now: () => now.t }, Promise, JSON, Object, String };
  ctx.window = ctx; ctx.dispatchEvent = () => true;
  vm.createContext(ctx); vm.runInContext(src, ctx);
  return { ctx, calls, front: () => (listeners.visibilitychange || []).forEach((f) => f()), now };
}

async function chkKeep(src) {
  const store = new Map();
  const a = boot(store, OFF("halls8"), src); await settle();
  const ok1 = a.ctx.xqFlag("halls8") === false && a.ctx.xqFlag("play_horse") === true && /halls8/.test(store.get("xqFlags") || "");
  const b = boot(store, "fail", src); await settle();   /* 重開、讀不到 */
  const ok2 = b.ctx.xqFlag("halls8") === false && b.calls.length === 1;
  const c = boot(store, { v: 1, off: {} }, src); await settle();   /* 重開、main 的開關檔已經不關了 */
  return ok1 && ok2 && c.ctx.xqFlag("halls8") === true && store.get("xqFlags") === JSON.stringify({ v: 1, off: {} });
}
async function chkNever(src) {
  const store = new Map(), a = boot(store, "fail", src); await settle();
  const b = boot(store, { notOff: 1 }, src); await settle();
  return a.ctx.xqFlag("halls8") === true && !store.has("xqFlags") && b.ctx.xqFlag("halls8") === true && !store.has("xqFlags");
}
async function chkBad(src) {
  const store = new Map(); boot(store, OFF("halls8"), src); await settle(); const saved = store.get("xqFlags");
  const res = [];
  for (const bad of [{ v: 1, off: { "門內": "x" } }, { v: 1, off: { halls8: "x", "壞 代號": "y" } }, { v: 1, off: ["halls8"] }, { v: 1, off: null }, { v: 1 }]) {
    const x = boot(store, bad, src); await settle(); res.push(x.ctx.xqFlag("halls8") === false && store.get("xqFlags") === saved);
  }
  return res.every(Boolean);
}
async function chkFront(src) {
  const store = new Map(), now = { t: 5_000_000 };
  const a = boot(store, (n) => (n === 1 ? { v: 1, off: {} } : OFF("halls8")), src, now); await settle();
  now.t += 30_000; a.front(); await settle(); const n30 = a.calls.length, on30 = a.ctx.xqFlag("halls8");
  now.t += 31_000; a.front(); await settle();
  return n30 === 1 && on30 === true && a.calls.length === 2 && a.ctx.xqFlag("halls8") === false;
}
async function chkLate(src) {
  const store = new Map(), now = { t: 9_000_000 }; let release;
  const slow = new Promise((r) => { release = r });
  const a = boot(store, (n) => (n === 1 ? slow : OFF("play_horse")), src, now);
  now.t += 16_000 + 61_000; a.front(); await settle();   /* 第一次卡住超過 15 秒、也過了 60 秒 → 第二次抓到「關 play_horse」 */
  const mid = a.ctx.xqFlag("play_horse") === false;
  release({ ok: true, json: () => Promise.resolve(OFF("halls8")) }); await settle();   /* 舊的回應晚到 */
  return a.calls.length === 2 && mid && a.ctx.xqFlag("play_horse") === false && a.ctx.xqFlag("halls8") === true && /play_horse/.test(store.get("xqFlags"));
}

test("① 抓到「關」就存；重開讀不到照上一次關著；main 改回不關、重開抓到就開回來", async () => { assert.ok(await chkKeep(SRC)) });
test("② 從沒抓到過、讀不到或格式不對：全開、不寫存檔", async () => { assert.ok(await chkNever(SRC)) });
test("③ 格式不對的開關檔整份不採用：手上那份、存檔都不動", async () => { assert.ok(await chkBad(SRC)) });
test("④ 回前景：60 秒內不重抓，超過才重抓並套用", async () => { assert.ok(await chkFront(SRC)) });
test("⑤ 舊的回應晚到不採用", async () => { assert.ok(await chkLate(SRC)) });

test("改壞驗證：開機不讀存檔、不存檔、壞代號丟掉剩下照收、60 秒限制拿掉、舊回應照收，都要抓得到", async () => {
  const bad = async (chk, a, b) => { assert.equal(SRC.split(a).length, 2, "改壞點要剛好一處：" + a.slice(0, 50)); assert.equal(await chk(SRC.replace(a, () => b)), false, a.slice(0, 50)) };
  await bad(chkKeep, 'try{const s=localStorage.getItem("xqFlags");if(s)xqFlagsApply(JSON.parse(s))}catch(e){}', "");
  await bad(chkKeep, 'try{localStorage.setItem("xqFlags",JSON.stringify({v:j.v||1,off:XQ_FLAGS_OFF}))}catch(e){}', "");
  await bad(chkBad, "if(ks.some(k=>!/^[a-z0-9_-]{1,40}$/i.test(k)))return false;", "");
  await bad(chkFront, "if(XQ_FLAGS_AT&&now-XQ_FLAGS_AT<60000)return;", "");
  await bad(chkLate, "if(my!==XQ_FLAGS_SEQ)return;", "");
});
