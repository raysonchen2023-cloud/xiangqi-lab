/* W320（P3，12/03 Windows Claude 1）：首頁一鍵「📊 看上一盤」的賽後報告（AppConsoleLab 封測報告 PDCA，開發者 12/03 選做）。
   檢查：03-home-quiz.js 的 hmLastFill——這支手機對電腦下完過才出現；開的是人機對局最新那一盤（items[0]），
   照 08b-cpugame.js review() 的做法記 openReport＝"play/<編號>" 再轉到 #/db/play/<編號>；沒下過、讀取失敗都不出現；英文介面是英文。
   用法 node --test xiangqi-lab/tools/test-w320-last-game-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (f) => fs.readFileSync(path.join(ROOT, f), "utf8").replace(/\r\n/g, "\n");
const HOME = rd("xiangqi-db/m/03-home-quiz.js");

/* 只抽 hmLastFill 這一個函式出來跑 */
function fnSrc(src, name) {
  const i = src.indexOf("function " + name + "(");
  assert.ok(i >= 0, "找不到 " + name);
  const j = src.indexOf("\nfunction ", i + 1);
  return src.slice(i, j < 0 ? src.length : j);
}

async function run(items, { en = false, fail = false, bid, inSheet } = {}) {
  const btn = { onclick: null }, box = { innerHTML: "", querySelector: (s) => (s === "#hLastGo" && box.innerHTML.includes('id="hLastGo"') ? btn : null) };
  const v = { isConnected: true, querySelector: (s) => (s === "#" + (bid || "hLast") ? box : null) };
  const S = {}, ctx = {
    closed: 0, closeSheet() { ctx.closed++; },
    store: { get: (k, d) => (k in S ? S[k] : d), set: (k, x) => { S[k] = x; } },
    location: { hash: "#/" },
    esc: (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]),
    vibrate() {},
    i18nLang: () => (en ? "en" : "zh"),
    api: (u) => { ctx.asked = u; return fail ? Promise.reject(new Error("壞掉")) : Promise.resolve({ items }); },
  };
  vm.createContext(ctx);
  vm.runInContext(fnSrc(HOME, "hmLastFill") + ";this.go=hmLastFill;", ctx);
  ctx.go(v, bid, inSheet);
  await new Promise((r) => setImmediate(r));
  return { box, btn, S, ctx };
}
const CPU = rd("xiangqi-db/m/08b-cpugame.js");

const G1 = { id: "g9", red: "你", black: "幻影棋客・三段", result: "红胜" }, G2 = { id: "g8", red: "隋元明", black: "你", result: "和" };

test("下完過：首頁出現「看上一盤的賽後報告」，寫對手和結果，讀的是人機對局", async () => {
  const { box, ctx } = await run([G1, G2]);
  assert.equal(ctx.asked, "/db/items?c=play");
  assert.ok(box.innerHTML.includes("看上一盤的賽後報告"));
  assert.ok(box.innerHTML.includes("對 幻影棋客・三段"), "對手是不是「你」的那一方");
  assert.ok(box.innerHTML.includes("红胜"));
  assert.ok(/min-height:44px/.test(box.innerHTML), "按鈕高度夠手指按");
});

test("點下去：記 openReport＝play/<最新那盤>，轉到 #/db/play/<編號>（開的是 items[0]，不是別盤）", async () => {
  const { btn, S, ctx } = await run([G1, G2]);
  btn.onclick();
  assert.equal(S.openReport, "play/g9");
  assert.equal(ctx.location.hash, "#/db/play/g9");
});

test("第二個入口：對電腦的開新局選單填 #nsLast，點了先關選單再開同一盤；首頁那個不關選單", async () => {
  const a = await run([G1, G2], { bid: "nsLast", inSheet: true });
  assert.ok(a.box.innerHTML.includes("看上一盤的賽後報告"), "選單裡也出現");
  a.btn.onclick();
  assert.equal(a.ctx.closed, 1, "先關選單");
  assert.equal(a.S.openReport, "play/g9"); assert.equal(a.ctx.location.hash, "#/db/play/g9");
  const h = await run([G1]); h.btn.onclick();
  assert.equal(h.ctx.closed, 0, "首頁沒有選單可關");
});

test("〔原始碼〕08b-cpugame.js newSheet：選單最下面有 #nsLast 空位，畫完呼叫 hmLastFill(b,\"nsLast\",true)", () => {
  const i = CPU.indexOf("function newSheet(");
  assert.ok(i >= 0);
  const s = CPU.slice(i, CPU.indexOf("\n  function ", i + 1));
  assert.ok(s.includes(`'<div id="nsLast"></div>';`), "空位");
  assert.ok(s.includes('try{if(typeof hmLastFill==="function")hmLastFill(b,"nsLast",true)}catch(e){}'), "呼叫");
});

test("執黑的那盤：對手寫紅方", async () => {
  const { box } = await run([G2]);
  assert.ok(box.innerHTML.includes("對 隋元明"));
});

test("沒下過電腦、讀取失敗、沒有編號：都不出現，也不丟錯", async () => {
  for (const [items, o, n] of [[[], {}, "沒下過"], [null, {}, "清單是空的"], [[G1], { fail: true }, "讀取失敗"], [[{ red: "你" }], {}, "沒有編號"]]) {
    const { box } = await run(items, o);
    assert.equal(box.innerHTML, "", n);
  }
});

test("英文介面：標題和對手前綴是英文", async () => {
  const { box } = await run([G1], { en: true });
  assert.ok(box.innerHTML.includes("Report on your last game"));
  assert.ok(box.innerHTML.includes("vs 幻影棋客"));
  assert.ok(!box.innerHTML.includes("看上一盤"));
});

test("〔原始碼〕只放在首頁（不是對戰頁、學習頁）；local.js 人機對局讀出來是最新在前", () => {
  const h = HOME.slice(HOME.indexOf("function Home("));
  assert.ok(h.includes('線上棋友・同桌對弈・每週比賽")}</div><div id="hLast"></div>`:""}'), "空位在 !hub 那一段");
  assert.ok(h.includes("try{if(!hub)hmLastFill(v)}catch(e){}"), "只有首頁才去填");
  const L = rd("xiangqi-lab/src/local.js");
  assert.ok(/async function gameItems\(kind\)\{const list=\(await idb\.get\("games:"\+kind\)\)\|\|\[\];\s*return list\.slice\(\)\.reverse\(\)/.test(L), "存檔往尾端加、讀出來反過來排，items[0] 才是最後下完的");
});

test("改壞驗證：拿第二筆、或忘了記 openReport，會被抓到", async () => {
  const bad1 = HOME.replace("const it=d&&d.items&&d.items[0]", "const it=d&&d.items&&d.items[1]");
  const bad2 = HOME.replace('store.set("openReport","play/"+it.id);', "");
  assert.notEqual(bad1, HOME); assert.notEqual(bad2, HOME);
  for (const [src, n] of [[bad1, "拿第二筆"], [bad2, "沒記 openReport"]]) {
    const btn = { onclick: null }, box = { innerHTML: "", querySelector: () => btn };
    const S = {}, ctx = { store: { get: () => null, set: (k, x) => { S[k] = x; } }, location: { hash: "#/" }, esc: String, vibrate() {}, i18nLang: () => "zh", api: () => Promise.resolve({ items: [G1, G2] }) };
    vm.createContext(ctx); vm.runInContext(fnSrc(src, "hmLastFill") + ";this.go=hmLastFill;", ctx);
    ctx.go({ isConnected: true, querySelector: () => box }); await new Promise((r) => setImmediate(r));
    btn.onclick();
    assert.ok(S.openReport !== "play/g9" || ctx.location.hash !== "#/db/play/g9", n + " 應該被抓到");
  }
});
