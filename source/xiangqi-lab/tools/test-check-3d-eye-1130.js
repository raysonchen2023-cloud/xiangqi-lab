// W264（11/30）：封測 P0-3D 真實觸控檢查 xiangqi-android/scripts/check-3d.js 連跑很久時，App 的護眼提醒（m/07m5-family.js，.fm-card.fm-eye）
//   會在情境中間跳出來蓋住落點，被判「合法落點被蓋住」而誤判失敗。check-3d 改成每個情境開局前執行 EYE_RESET 把護眼、休息提醒計時歸零。
//   這支用 vm 載入真正的 07m5-family.js（假的 DOM、假的 store），把計時調到已經過門檻，驗：
//   ① 不歸零：App 自己的 fmTry 真的會跳出護眼卡（證明這個測試環境觸發得到）
//   ② 執行 check-3d 的 EYE_RESET 後：fmTry 不再跳卡、eyeResetOk 通過（含關掉重開從 store 接著算、卡片已經跳出、一般玩家 60 分鐘休息卡）
//   ③ 反測：把 EYE_RESET 裡的歸零拿掉（照 check-3d.js 原始碼改壞後載入），fmTry 照樣跳卡、eyeResetOk 判失敗
//   ④〔混合〕run() 在開局（START）之前呼叫 EYE_RESET、歸零失敗就丟錯；summary.json 有 eyeReset；拿掉那一步，這項檢查會紅
// 用法：node --test xiangqi-lab/tools/test-check-3d-eye-1130.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm"), Module = require("module");
const F = path.join(__dirname, "..", "..", "xiangqi-android", "scripts", "check-3d.js");
const FAM = path.join(__dirname, "..", "..", "xiangqi-db", "m", "07m5-family.js");
const rd = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const SRC = rd(F), FAM_SRC = rd(FAM);
const C3 = require(F);
const MIN = 6e4;

/* 用改過的原始碼載入一份 check-3d（檔名照舊，require 的共用模組找得到）；只用到匯出的純函式，不會跑實機流程 */
function loadVariant(src) { const m = new Module(F, module); m.filename = F; m.paths = Module._nodeModulePaths(path.dirname(F)); m._compile(src, F); return m.exports }

/* 假的 DOM：元素記 innerHTML，querySelector 用 #id 回一個假元素（護眼卡要掛 onclick），用 class 清單時看 innerHTML 有沒有那個 class */
function el(tag) {
  const e = { tagName: String(tag).toUpperCase(), id: "", className: "", children: [], parent: null, html: "", hidden: false, style: {}, textContent: "",
    classList: { contains: () => false, add() { }, remove() { }, toggle() { } },
    set innerHTML(v) { this.html = String(v) }, get innerHTML() { return this.html },
    setAttribute(k, v) { this[k] = v }, getAttribute(k) { return this[k] == null ? null : this[k] }, addEventListener() { },
    append(...c) { for (const x of c) { x.parent = this; this.children.push(x) } },
    remove() { if (this.parent) { this.parent.children = this.parent.children.filter((x) => x !== this); this.parent = null } },
    querySelector(sel) {
      if (/^#[\w-]+$/.test(sel)) return el("div");
      const cls = sel.split(",").map((s) => s.trim()).filter((s) => /^\.[\w-]+$/.test(s)).map((s) => s.slice(1));
      if (cls.length) return cls.some((c) => new RegExp("class=\"[^\"]*\\b" + c + "\\b").test(this.html)) ? el("div") : null;
      return null;
    },
    querySelectorAll() { return [] } };
  return e;
}
function memStore(init) {
  const m = new Map(Object.entries(init || {}).map(([k, v]) => [k, JSON.stringify(v)]));
  return { get: (k, d) => m.has(k) ? JSON.parse(m.get(k)) : d, set: (k, v) => { m.set(k, JSON.stringify(v === undefined ? null : v)) }, map: m };
}
/* 一支假手機：載入真的 07m5-family.js；storeInit 模擬關掉重開前存下的計時 */
function phone(storeInit) {
  const body = el("body"), head = el("head");
  const find = (root, id) => { for (const c of root.children) { if (c.id === id) return c; const x = find(c, id); if (x) return x } return null };
  const document = { body, head, hidden: false, createElement: el, getElementById: (id) => find(body, id) || find(head, id), querySelector: () => null, querySelectorAll: () => [], addEventListener() { } };
  const ctx = { console, Date, Math, JSON, document, store: memStore(storeInit), location: { hash: "#/", href: "http://localhost/" },
    setTimeout: () => 0, clearTimeout() { }, setInterval: () => 0, clearInterval() { }, addEventListener() { }, removeEventListener() { }, dispatchEvent() { return true },
    CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } },
    localDay: () => "2026-11-30", esc: (s) => String(s), toast() { }, vibrate() { } };
  ctx.window = ctx; vm.createContext(ctx);
  vm.runInContext(FAM_SRC, ctx, { filename: "07m5-family.js" });
  const run = (code) => vm.runInContext(code, ctx);
  return { ctx, run, card: () => { const o = document.getElementById("fmOv"); return o ? (/fm-card fm-eye/.test(o.html) ? "eye" : /fm-card fm-ses/.test(o.html) ? "ses" : "other") : null } };
}
/* 把護眼計時調到已經過門檻（35 分鐘＞30 分鐘） */
const overEye = (p) => p.run(`FM_E.acc=35*6e4;FM_E.due=FM_EYE_MIN*6e4;fmSaveE();true`);

test("① 不歸零：護眼計時過門檻時，App 自己的 fmTry 會跳出護眼卡（這個測試環境真的觸發得到）", () => {
  const p = phone();
  assert.equal(p.card(), null);
  overEye(p);
  p.run("fmTry()");
  assert.equal(p.card(), "eye", "門檻到了應該跳護眼卡，沒跳代表這支測試觸發不到、後面的『不跳』不算數");
});

test("② 執行 check-3d 的 EYE_RESET：計時歸零、讀回來是 0、eyeResetOk 通過，之後 fmTry 不跳護眼卡", () => {
  const p = phone();
  overEye(p);
  const r = p.run(C3.EYE_RESET);
  const R = JSON.parse(JSON.stringify(r));
  assert.equal(R.present, true);
  assert.equal(R.acc, 0);
  assert.equal(R.due, 30 * MIN);
  assert.deepEqual(R.saved, { acc: 0, due: 30 * MIN }, "存檔 fmEye 也要歸零，關掉重開才不會接著算");
  assert.equal(R.card, false);
  assert.equal(C3.eyeResetOk(R), true);
  p.run("fmTry()");
  assert.equal(p.card(), null, "歸零後不該跳護眼卡");
  /* 情境跑個幾分鐘（每 3 秒 fmTick 累積），還遠不到 30 分鐘 */
  p.run("FM_E.acc+=5*6e4;fmTry()");
  assert.equal(p.card(), null);
});

test("② 關掉重開：store 裡的護眼計時已過門檻（5 分鐘內接著算），EYE_RESET 後不跳卡", () => {
  const p = phone({ fmEye: { acc: 40 * MIN, due: 30 * MIN, at: Date.now() - 1000 } });
  assert.ok(p.run("FM_E.acc") >= p.run("FM_E.due"), "載入時應該從 store 接著算（過門檻）");
  p.run("fmTry()");
  assert.equal(p.card(), "eye", "不歸零會跳卡");
  const p2 = phone({ fmEye: { acc: 40 * MIN, due: 30 * MIN, at: Date.now() - 1000 } });
  assert.equal(C3.eyeResetOk(JSON.parse(JSON.stringify(p2.run(C3.EYE_RESET)))), true);
  p2.run("fmTry()");
  assert.equal(p2.card(), null);
});

test("② 開局前護眼卡已經跳出來：EYE_RESET 用 App 的 fmClose 關掉，讀回來 card＝false", () => {
  const p = phone();
  overEye(p); p.run("fmTry()");
  assert.equal(p.card(), "eye");
  const R = JSON.parse(JSON.stringify(p.run(C3.EYE_RESET)));
  assert.equal(R.card, false);
  assert.equal(p.card(), null);
  assert.equal(C3.eyeResetOk(R), true);
});

test("② 一般玩家連玩 60 分鐘的休息卡（fm-ses）也一起歸零", () => {
  const now = Date.now(), day = (() => { const d = new Date(now); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0") })();
  const ses = { fmSes: { d: day, acc: 61 * MIN, at: now - 1000, due: 0, gen: 0 } };
  const p = phone(ses); p.run("fmTry()");
  assert.equal(p.card(), "ses", "不歸零會跳休息卡");
  const p2 = phone(ses);
  const R = JSON.parse(JSON.stringify(p2.run(C3.EYE_RESET)));
  assert.equal(R.sesAcc, 0);
  assert.equal(C3.eyeResetOk(R), true);
  p2.run("fmTry()");
  assert.equal(p2.card(), null);
});

test("eyeResetOk：App 沒有護眼計時、沒歸零、存檔沒歸零、休息計時沒歸零、卡片還在，都判失敗", () => {
  const ok = { present: true, acc: 0, due: 30 * MIN, min: 30 * MIN, sesAcc: 0, saved: { acc: 0, due: 30 * MIN }, card: false };
  assert.equal(C3.eyeResetOk(ok), true);
  assert.equal(C3.eyeResetOk(null), false);
  assert.equal(C3.eyeResetOk({ present: false }), false);
  assert.equal(C3.eyeResetOk({ ...ok, acc: 1 }), false);
  assert.equal(C3.eyeResetOk({ ...ok, due: 0 }), false);
  assert.equal(C3.eyeResetOk({ ...ok, saved: null }), false);
  assert.equal(C3.eyeResetOk({ ...ok, saved: { acc: 5, due: 1 } }), false);
  assert.equal(C3.eyeResetOk({ ...ok, sesAcc: 3 }), false);
  assert.equal(C3.eyeResetOk({ ...ok, card: true }), false);
  assert.equal(C3.eyeResetAll([{ eyeReset: ok }, { eyeReset: ok }]), true);
  assert.equal(C3.eyeResetAll([{ eyeReset: ok }, {}]), false, "有一個情境沒歸零就不是全部");
  assert.equal(C3.eyeResetAll([]), false);
});

test("③ 反測：EYE_RESET 拿掉歸零那步（照 check-3d.js 原始碼改壞後載入），fmTry 照樣跳護眼卡、eyeResetOk 判失敗", () => {
  const bad = SRC.replace("FM_E.acc=0;", "");
  assert.notEqual(bad, SRC, "check-3d.js 的 EYE_RESET 找不到 FM_E.acc=0;，這項反測沒改到東西");
  const V = loadVariant(bad);
  assert.notEqual(V.EYE_RESET, C3.EYE_RESET);
  const p = phone();
  overEye(p);
  const R = JSON.parse(JSON.stringify(p.run(V.EYE_RESET)));
  assert.equal(C3.eyeResetOk(R), false, "沒歸零的版本，核對要抓得到");
  p.run("fmTry()");
  assert.equal(p.card(), "eye", "沒歸零的版本會被護眼卡蓋住");
  /* 只拿掉關卡片那步：卡片已經跳出來時要被判失敗 */
  const bad2 = SRC.replace('if(o&&o.querySelector(".fm-eye,.fm-ses"))fmClose();', "");
  assert.notEqual(bad2, SRC);
  const p2 = phone(); overEye(p2); p2.run("fmTry()");
  assert.equal(C3.eyeResetOk(JSON.parse(JSON.stringify(p2.run(loadVariant(bad2).EYE_RESET)))), false);
  /* 只拿掉休息計時歸零：60 分鐘休息卡照樣跳 */
  const bad3 = SRC.replace('store.set("fmSes",{d:fmDayOf(now),acc:0,at:now,due:0,gen:0});', "");
  assert.notEqual(bad3, SRC);
  const now = Date.now(), d = new Date(now), day = d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
  const p3 = phone({ fmSes: { d: day, acc: 61 * MIN, at: now - 1000, due: 0, gen: 0 } });
  assert.equal(C3.eyeResetOk(JSON.parse(JSON.stringify(p3.run(loadVariant(bad3).EYE_RESET)))), false);
  p3.run("fmTry()");
  assert.equal(p3.card(), "ses");
});

/* run() 的開局前步驟（〔混合〕：看原始碼的先後順序；實機流程要模擬器才跑得到） */
function runOrderOk(src) {
  const i = src.indexOf("async function run("), j = src.indexOf("\n}\n", i);
  if (i < 0 || j < 0) return false;
  const body = src.slice(i, j);
  const a = body.indexOf("await ready()"), b = body.indexOf("R.eyeReset = await c.ev(EYE_RESET)"), c = body.indexOf("if (!eyeResetOk(R.eyeReset)) throw"), d = body.indexOf("await c.ev(START[");
  return a >= 0 && b > a && c > b && d > c;
}
test("〔混合〕④ run() 在 ready() 之後、開局 START 之前執行 EYE_RESET，歸零失敗就丟錯；summary.json 寫 eyeReset；拿掉那一步這項會紅", () => {
  assert.equal(runOrderOk(SRC), true);
  assert.equal(runOrderOk(SRC.replace("    R.eyeReset = await c.ev(EYE_RESET);\n", "")), false, "拿掉歸零那一步，順序檢查要抓得到");
  assert.equal(runOrderOk(SRC.replace(/    if \(!eyeResetOk\(R\.eyeReset\)\) throw[^\n]*\n/, "")), false, "拿掉失敗就丟錯，要抓得到");
  assert.match(SRC, /S\.eyeReset = \{ how: [^\n]*all: eyeResetAll\(S\.results\) \};\n\s*fs\.writeFileSync\(path\.join\(O\.out, "summary\.json"\)/);
  /* 不是用略過或已知問題處理：EYE_RESET 不碰已知問題清單、不改 pass */
  assert.doesNotMatch(C3.EYE_RESET, /known|pass|skip/i);
});
