// W346（P3 雜項）#501 後續：jStart 本身超過 12 秒才回來時，看門機制（bhxInvTick）已經先重開一張邀局卡「星樞棋局・序局」；
//   原本那次 jStart 回來、進場後，那張重開的卡（.modal.prolog）還留著，再按一次「入局」會多開一次 jStart。
//   修法在 m/07bh-blackhole.js bhxGo 的 jStart 回呼：進場一開頭把沒有 .keep 的 .modal.prolog 收掉。
//   平常改網址後 02-shell route() 也會清掉視窗，但 hashchange 是之後才到，而且 route() 被家長時段、體力等閘門擋下時不會清；這裡不靠它。
// 不開瀏覽器：vm 載入真的 bhxIntro、bhxGo 和看門函式（到 bhxInvArm 為止），假計時器、假 DOM（改網址「不」自動清視窗，模擬 hashchange 還沒到）、假的 jStart（先不叫回呼）。
// 改壞驗證：在原始碼字串上拿掉這次加的那一句（不動檔案），確認只換到 1 處、字串真的變了，壞版本要紅、對照組要綠。
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const BH0 = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07bh-blackhole.js"), "utf8").replace(/\r\n/g, "\n");
const FIX = 'try{document.querySelectorAll(".modal.prolog:not(.keep)").forEach(m=>m.remove())}catch(e){}';
function cut(BH, a, b) { const i = BH.indexOf(a), j = BH.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a); return BH.slice(i, BH.indexOf("\n", j) + 1) }

function kit(BH) {
  let now = 0; const T = [];
  const S = { bk: true, modals: [], hash: "#/adventure", toasts: [], reveal: 0, goes: [] };
  const store = new Map();
  const mk = (html, buttons, cls) => { const m = { html, buttons, cls: cls || "", remove() { const i = S.modals.indexOf(m); if (i >= 0) S.modals.splice(i, 1) } }; S.modals.push(m); return m };
  const has = (m, c) => new RegExp("\\b" + c + "\\b").test(m.cls);
  const ctx = {
    console, Date: { now: () => now },
    setTimeout: (f, ms) => { T.push({ at: now + (ms || 0), f }); return T.length },
    requestIdleCallback: () => {}, requestAnimationFrame: () => {},
    document: {
      getElementById: id => id === "bhxBk" && S.bk ? {} : null,
      querySelector: q => q === ".modal.prolog" ? (S.modals.find(m => has(m, "prolog")) || null) : q === ".modal" ? (S.modals[0] || null) : null,
      querySelectorAll: q => { assert.equal(q, ".modal.prolog:not(.keep)"); return S.modals.filter(m => has(m, "prolog") && !has(m, "keep")) },
    },
    location: { get hash() { return S.hash }, set hash(v) { S.hash = v } },   /* 改網址當下 hashchange 還沒到：視窗還在 */
    MODAL_HOLD: 0,
    OP: {}, opVol() {}, opPlay() {}, bhxPreImg() {}, bhxPreFetch() {}, bhxPreParse() {}, esc: s => String(s), BHX_TXT: { start: "來者", open: "落子" },
    modal: mk, toast: s => S.toasts.push(s), bhxBack: v => { if (!v) S.bk = false }, bhxReveal: () => { S.reveal++ },
    store: { get: (k, d) => store.has(k) ? store.get(k) : d, set: (k, v) => store.set(k, v) },
    BHX_ID: "bh:xu", BHX_FEN: "x", ROUTE_N: 1, jPlayOk: () => true, bhBell() {}, PARK: null,
    jStart: (id, b, go) => { S.goes.push(go) },   /* 慢：先不叫回呼，由測試決定什麼時候回來 */
  };
  vm.createContext(ctx);
  vm.runInContext("var BHX_W=0;\n" + cut(BH, "function bhxIntro(){", "function bhxInvArm(){"), ctx);
  const advance = ms => { const end = now + ms; for (;;) { T.sort((a, b) => a.at - b.at); if (!T.length || T[0].at > end) break; const t = T.shift(); now = t.at; t.f() } now = end };
  const press = () => { const m = S.modals.find(x => has(x, "prolog")); assert.ok(m, "邀局卡在"); m.remove(); m.buttons[0][1]() };
  return { S, mk, run: s => vm.runInContext(s, ctx), advance, press, invites: () => S.modals.filter(m => has(m, "prolog")).length };
}

/* 主情境（改壞驗證也用這支）：按入局 → jStart 超過 12 秒 → 看門重開邀局卡 → 原本那次 jStart 才回來 */
function chkSlow(BH) {
  const K = kit(BH);
  K.run("bhxIntro()"); K.press(); assert.equal(K.S.goes.length, 1);
  K.advance(12600); assert.equal(K.invites(), 1, "前提：看門機制已經重開一張邀局卡");
  const keep = K.mk("<p>新版本</p>", [], "prolog keep");   /* 換頁也不關的卡（例如新版本通知）不能被收掉 */
  K.S.goes[0](true);
  assert.equal(K.S.hash, "#/journey/play", "進場了"); assert.equal(K.S.reveal, 1);
  assert.equal(K.invites(), 1, "重開的邀局卡收掉了，只剩 .keep 那張");
  assert.ok(K.S.modals.includes(keep), ".keep 的卡留著");
  assert.equal(K.run("BHX_INV"), null);
  K.advance(60000); assert.equal(K.S.modals.filter(m => /星樞棋局/.test(m.html)).length, 0, "之後也不會再重開");
  return K;
}

test("jStart 超過 12 秒才回來：進場時把看門機制重開的邀局卡收掉（.keep 的卡留著）", () => { chkSlow(BH0) });

test("jStart 正常（12 秒內）回來：沒有多的卡，照常進場", () => {
  const K = kit(BH0);
  K.run("bhxIntro()"); K.press(); K.advance(3000); assert.equal(K.invites(), 0);
  K.S.goes[0](true); assert.equal(K.invites(), 0); assert.equal(K.S.hash, "#/journey/play"); assert.equal(K.S.reveal, 1);
});

test("改壞驗證：拿掉進場時收卡那一句，主情境要紅；對照組要綠", () => {
  const k = BH0.split(FIX).length - 1;
  console.log("改壞：拿掉 bhxGo 回呼裡的「" + FIX + "」｜原文出現 " + k + " 處");
  assert.equal(k, 1, "改壞的前提：原文剛好一處");
  const BAD = BH0.replace(FIX, "");
  assert.notEqual(BAD, BH0, "改完字串真的變了");
  assert.throws(() => chkSlow(BAD), /收掉/, "壞版本要紅"); console.log("  壞版本：紅（如預期）");
  chkSlow(BH0); console.log("  對照組：綠");
});
