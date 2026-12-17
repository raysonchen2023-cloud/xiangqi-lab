// 12/17 W346（PA039）：一盞茶／每日同題「🔭 試走 3 步」：走滿 3 步（或將死、困斃、引擎算不出來）之後棋盤還能繼續點，
//   每點一步又問一次 Pikafish，扣一次 5 修為就能跟引擎對走到底。根因：07c-canju.js tryDone 只把 busy 放開、TR 還在，tryTap 沒檢查試走結束。
//   修法：tryDone 標 TR.over，tryTap 看到 over（或沒有 TR）就不動。
// 驗法：照盤查 R3 的 cjharness（07c-canju.js 原文放進 vm，假的 DOM、store、Board、假引擎替對方走第一個合法步），開一題中殺，
//   按試走後連點 8 次棋盤：只能走 3 步、引擎只被問 3 次、第 4 次點了盤面不變；將死收尾的情形另外驗。
// 用法：node source/run-tests.js test-canju-try-lock-1217.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..", "..");
const SITE = [path.join(__dirname, "..", "site"), ROOT].find((d) => fs.existsSync(path.join(d, "core.js")));
const C = require(path.join(SITE, "core.js"));
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07c-canju.js"), "utf8").replace(/\r\n/g, "\n");
const SET = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "canju-set.json"), "utf8"));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function make(src, hash) {
  const S = new Map(), st = { acts: [], draw: null, toasts: [] };
  const mkEl = () => { const kids = {}; const e = { textContent: "", _html: "", style: {}, dataset: {}, isConnected: true, classList: { add() {}, remove() {}, toggle() {} }, append() {}, prepend() {}, remove() {}, setAttribute() {}, insertAdjacentHTML() {},
    querySelector(q) { return kids[q] || (kids[q] = mkEl()) }, querySelectorAll() { return [] }, set innerHTML(h) { e._html = h; for (const k in kids) delete kids[k] }, get innerHTML() { return e._html } }; return e };
  let calls = 0, spent = 0;
  const ctx = { console, Promise, Math, Date, JSON, setTimeout: (f, ms) => setTimeout(f, Math.min(ms, 5)), clearTimeout, window: { XQCore: C }, XQCore: C, location: { hash }, navigator: {},
    document: { getElementById: () => null, createElement: () => mkEl(), querySelector: () => null, head: { append() {} }, body: { append() {} } },
    fetch: async (u) => { const p = path.join(SITE, u), has = fs.existsSync(p), t = has ? fs.readFileSync(p, "utf8") : ""; return has ? { ok: true, status: 200, json: async () => JSON.parse(t) } : { ok: false, status: 404 } },   /* 假的 fetch：網站檔有就回、沒有就 404（不是略過測試） */
    store: { get: (k, d) => (S.has(k) ? JSON.parse(S.get(k)) : d), set: (k, v) => { S.set(k, JSON.stringify(v)) } },
    esc: (s) => String(s == null ? "" : s), toast: (t) => { st.toasts.push(t) }, vibrate() {}, sheet() {}, closeSheet() {}, modal() {}, confirmBox: (m, go) => go(), setTop() {}, setTabs() {}, goUp() {},
    Board: (tap) => { st.tap = tap; return { svg: {}, draw: (b, o) => { st.draw = { b: b.slice(), o: o || {} } } } }, actionBar: (el, a) => { st.acts = a },
    hintInfo: () => ({ left: 9, bonus: 0, full: false }), useHint: () => ({ full: false }), undoLeft: () => 0, addXP() {}, insightN: () => 0, xpInfo: () => ({ rest: 100, L: 10 }), xpSpend: (n) => { spent += n; return true }, localDay: () => "2026-12-17",
    requestAnimationFrame: (f) => setTimeout(f, 1),
    api: async (u, o) => { calls++; const L = C.legal(o.board, o.side); const m = L[0]; return { lines: [{ pvm: [C.iccs(m[0], m[1])] }] } } };
  vm.createContext(ctx); vm.runInContext(src + ";this.API={CanjuPlay}", ctx);
  return { st, mkEl, API: ctx.API, get calls() { return calls }, get spent() { return spent }, act: (id) => { const a = st.acts.find((x) => x[0] === id); assert.ok(a, "沒有這顆按鈕：" + id + "（現有 " + st.acts.map((x) => x[0]).join("、") + "）"); return a[3]() } };
}
/* 開一題、按試走、連點 8 次棋盤（每次挑紅方中間那個合法步）；回傳走出去幾步、引擎被問幾次、狀態列最後有哪些鈕 */
async function tryRun(src, P) {
  const H = make(src, "#/canju/" + P.id); H.API.CanjuPlay(H.mkEl(), P.id); await sleep(300);
  H.act("try"); await sleep(50);
  let n = 0;
  for (let i = 0; i < 8; i++) {
    const b = H.st.draw.b, L = C.legal(b, "r"); if (!L.length) break;
    const before = H.st.draw.b.join(","), m = L[Math.floor(L.length / 2)]; H.st.tap(m[0]); H.st.tap(m[1]); await sleep(80);
    if (H.st.draw.b.join(",") === before) break; n++;
  }
  return { n, calls: H.calls, spent: H.spent, acts: [...H.st.acts].map((a) => a[0]) };
}
const PICK = SET.items.find((x) => x.t === "中殺" && x.n >= 4 && x.side === "r");

test("試走 3 步：走滿 3 步就鎖住，只剩「回到題目」；引擎只被問 3 次", async () => {
  assert.ok(PICK, "題庫要有一題紅先、4 步以上的中殺");
  const r = await tryRun(SRC, PICK);
  assert.equal(r.n, 3, "只能走 3 步（實際 " + r.n + "）"); assert.equal(r.calls, 3, "引擎只被問 3 次"); assert.equal(r.spent, 5, "只扣一次 5 修為");
  assert.deepEqual(r.acts, ["back"], "試走結束只剩「回到題目」");
});
test("改壞驗證：tryTap 拿掉試走結束的檢查（改回原本），走滿 3 步後還能一直走", async () => {
  const a = "function tryTap(x){if(busy||!TR||TR.over)return;"; assert.equal(SRC.split(a).length, 2, "改前的寫法要剛好出現一次");
  const r = await tryRun(SRC.replace(a, "function tryTap(x){if(busy)return;"), PICK);
  console.log(`  改回原本：走了 ${r.n} 步、引擎被問 ${r.calls} 次`);
  assert.ok(r.n > 3 && r.calls > 3, "改壞卻沒抓到");
});
