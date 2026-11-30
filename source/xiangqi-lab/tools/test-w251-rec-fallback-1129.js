// W251（開發者 11/29 iPhone 回報）：我的開局點「推薦對局」只跳「正在挑推薦的大師對局，請等一下」就沒下文。
// 原因：04-stats.js recommendGames 挑不到大師對局（例如玩家的「巡河炮」在棋庫叫「中炮巡河炮…」）就直接 return，推薦那塊永遠不插，
// 07z3 的手卷只會一直跳提示；第一次還要等 34 MB 的大師棋庫下載完，挑好了也不會自動打開。
// 修法：挑不到退回大師最常下的中炮（紅方）並寫明原因；兩個棋庫都讀不到也放一塊說明；07z3 點了還沒排好的那塊，排好就自動打開。
// 不開瀏覽器：只取出 04-stats.js 的 OPEN_KW＋recommendGames 在 vm 跑，餵假棋庫與假 DOM。07z3 的自動打開另外在 PR 預覽站實點驗證。
// 用法 node --test xiangqi-lab/tools/test-w251-rec-fallback-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db", p), "utf8").replace(/\r\n/g, "\n");
const ST = M("m/04-stats.js"), KJ = M("m/07z3-openmap.js");
const a = ST.indexOf("const OPEN_KW="), b = ST.indexOf("// ================= 我的戰績");
const SEG = ST.slice(a, b);

/* 假棋庫：開局名稱照原始碼用的寫法（原始碼是簡體「对」，建站時整份轉成繁體，棋庫也是繁體，兩邊一起轉） */
const mkItems = (rows) => rows.map(([open, result], i) => ({ id: "g" + i, open, result, red: "甲" + i, black: "乙" + i, year: 2000 + i }));
const BOOK = {
  xuyinchuan: mkItems([["B30 中炮对屏风马", "紅勝"], ["C44 中炮过河车对屏风马", "黑勝"]]),
  gmgames: mkItems([["B05 中炮对进左马", "紅勝"], ["C01 中炮对屏风马", "紅勝"], ["D10 中炮巡河炮对屏风马", "黑勝"], ["C40 中炮过河车对屏风马", "黑勝"], ["A60 仙人指路对卒底炮", "紅勝"], ["B10 中炮对反宫马", "紅勝"]]),
};

function run(SRC, T, apiFail) {
  const inserted = [], store = {};
  const box = { isConnected: true, querySelector: () => null, insertBefore: (el) => inserted.push(el) };
  const ctx = vm.createContext({
    Math, Object, String, JSON, Array, Promise, Map, Set,
    store: { get: (k, d) => (k in store ? store[k] : d), set: (k, v) => { store[k] = v } },
    api: async (u) => { const c = (u.match(/c=([^&]+)/) || [])[1]; if (apiFail) throw new Error("離線"); return { items: BOOK[c] || [] } },
    esc: s => String(s).replace(/[&<>"]/g, ""), oppTw: s => s, vibrate: () => { }, location: {},
    document: { createElement: () => ({ innerHTML: "", querySelectorAll: () => [] }) },
  });
  vm.runInContext(SRC, ctx);
  return { go: () => vm.runInContext("recommendGames", ctx)(box, T, { g: 0, o: 0, b: 0 }, {}), inserted, store };
}
/* 開局準確度 60（低於 75）＝加強開局：挑 acc 最低的那個開局 */
const T_OPEN = (n, sd) => ({ r: sd === "r" ? { [n]: { n: 5, acc: [60] } } : {}, b: sd === "b" ? { [n]: { n: 5, acc: [60] } } : {} });

test("取得原始碼段落：OPEN_KW 與 recommendGames 都在", () => {
  assert.ok(a > 0 && b > a, "找不到段落"); assert.match(SEG, /async function recommendGames/);
});

test("正常：執黑屏風馬挑得到大師黑勝的對局，說明照原本寫（沒有「找不到」）", async () => {
  const R = run(SEG, T_OPEN("屏風馬（對中炮）", "b")); await R.go();
  assert.equal(R.inserted.length, 1); const h = R.inserted[0].innerHTML;
  assert.match(h, /推薦練習/); assert.doesNotMatch(h, /找不到/); assert.match(h, /屏風馬/);
  assert.ok((h.match(/data-id=/g) || []).length >= 2, "至少挑到 2 盤（假棋庫只有兩盤黑勝的屏風馬）");
});

test("挑不到（巡河炮在棋庫叫「中炮巡河炮…」）：退回大師最常下的中炮紅勝 3 盤，說明寫出巡河炮找不到", async () => {
  const R = run(SEG, T_OPEN("巡河炮", "r")); await R.go();
  assert.equal(R.inserted.length, 1, "原本這裡什麼都不插，推薦那塊永遠不出現");
  const h = R.inserted[0].innerHTML;
  assert.match(h, /巡河炮/); assert.match(h, /找不到/); assert.match(h, /中炮/);
  assert.equal((h.match(/data-id=/g) || []).length, 3, "退回中炮後挑滿 3 盤");
  assert.match(h, /dot w">紅/, "退回後顯示紅方");
  assert.equal(R.store.recShown.length, 3, "挑到的有記進 recShown，下次換別盤");
});

test("兩個棋庫都讀不到（沒網路、還沒下載）：照樣放一塊推薦練習的說明，不會靜悄悄沒東西", async () => {
  const R = run(SEG, T_OPEN("中炮", "r"), true); await R.go();
  assert.equal(R.inserted.length, 1); const h = R.inserted[0].innerHTML;
  assert.match(h, /sec-t" data-kj2k="scr">推薦練習/, "07z3 認得出這塊是推薦（data-kj2k，英文也認得）"); assert.match(h, /棋庫還沒準備好/); assert.doesNotMatch(h, /34 MB/, "iOS 包裡已經有棋庫，說明不寫下載大小（iMac Claude 1 iOS 預驗提醒）"); assert.doesNotMatch(h, /data-id=/);
  assert.equal(R.store.recShown, undefined, "沒挑到就不動 recShown");
});

test("gmgames 讀回來不是棋庫（例如預覽站回「Not found」文字、沒有丟錯）：不會整個當掉，照樣用許銀川挑、插推薦", async () => {
  /* 換掉 api：gmgames 回一段字串（Windows Claude 2 在 Android 預覽站看到的情形），xuyinchuan 照舊 */
  const inserted = [], called = [], box = { isConnected: true, querySelector: () => null, insertBefore: (el) => inserted.push(el) };
  const ctx = vm.createContext({
    Math, Object, String, JSON, Array, Promise, Map, Set, store: { get: (k, d) => d, set() { } },
    /* 許銀川只有 1 盤中炮紅勝，挑不滿 3 盤，一定會去讀 gmgames（才走得到「讀回來不是棋庫」那條路） */
    api: async (u) => { const c = (u.match(/c=([^&]+)/) || [])[1]; called.push(c); return c === "gmgames" ? "Not found" : { items: BOOK.xuyinchuan } },
    esc: s => String(s), oppTw: s => s, vibrate() { }, location: {}, document: { createElement: () => ({ innerHTML: "", querySelectorAll: () => [] }) },
  });
  vm.runInContext(SEG, ctx);
  await vm.runInContext("recommendGames", ctx)(box, T_OPEN("中炮", "r"), { g: 0, o: 0, b: 0 }, {});
  assert.ok(called.includes("gmgames"), "測試要真的走到讀 gmgames 那一步");
  assert.equal(inserted.length, 1, "推薦那塊要插進來");
  assert.equal((inserted[0].innerHTML.match(/data-id=/g) || []).length, 1, "用許銀川挑到那 1 盤");
});

test("推薦那塊（挑到、讀不到兩種）、執紅／執黑／中局的標題都帶 data-kj2k，選 English 翻掉標題也認得出", async () => {
  const R1 = run(SEG, T_OPEN("中炮", "r")); await R1.go(); assert.match(R1.inserted[0].innerHTML, /<div class="sec-t" data-kj2k="scr">/);
  const R2 = run(SEG, T_OPEN("中炮", "r"), true); await R2.go(); assert.match(R2.inserted[0].innerHTML, /<div class="sec-t" data-kj2k="scr">/);
  assert.match(ST, /<div class="sec-t" data-kj2k="\$\{sd==="r"\?"red":"blk"\}">\$\{title\}/, "〔原始碼〕執紅、執黑表頭");
  assert.match(ST, /<div class="sec-t" data-kj2k="mid">中局的著法/, "〔原始碼〕中局表頭");
});

/* 07z3 認區塊：取出 kj2K、kj2E 兩行在 vm 跑 */
const KLINES = (src) => { const i = src.indexOf("  const kj2K="), j = src.indexOf("  const kj2Tag="); return src.slice(i, j) };
test("07z3 認區塊：先看 data-kj2k，翻成英文的「Suggested practice」也認得是推薦；沒有標記的中文標題照舊認；英文又沒標記才認不出", () => {
  const ctx = vm.createContext({}); vm.runInContext(KLINES(KJ) + ";this.E=kj2E;", ctx);
  const E = ctx.E, el = (k, t) => ({ dataset: k ? { kj2k: k } : {}, textContent: t });
  assert.equal(E(el("scr", "Suggested practice")), "scr");
  assert.equal(E(el("red", "As Red: my openings")), "red");
  assert.equal(E(el("mid", "Middlegame moves")), "mid");
  assert.equal(E(el("", "執黑：我怎麼應")), "blk", "沒有標記的舊標題照文字認");
  assert.equal(E(el("", "Suggested practice")), "", "沒標記的英文標題認不出（這就是原本的 bug）");
});

test("改壞驗證：kj2E 改回只看文字，英文的推薦就認不出", () => {
  const bad = KJ.replace("const kj2E=e=>e&&e.dataset&&e.dataset.kj2k||kj2K(e?e.textContent:\"\");", "const kj2E=e=>kj2K(e?e.textContent:\"\");");
  assert.notEqual(bad, KJ, "替換要真的有改到");
  const ctx = vm.createContext({}); vm.runInContext(KLINES(bad) + ";this.E=kj2E;", ctx);
  assert.notEqual(ctx.E({ dataset: { kj2k: "scr" }, textContent: "Suggested practice" }), "scr", "改壞後抓得到");
});

test("改壞驗證：拿掉退回中炮那段，「挑不到」那一項就抓得到", async () => {
  const bad = SEG.replace(/let miss="";if\(!pick\.length[^\n]*\n/, 'let miss="";\n');
  assert.notEqual(bad, SEG, "改壞的替換要真的有改到");
  const R = run(bad, T_OPEN("巡河炮", "r")); await R.go();
  const h = (R.inserted[0] || {}).innerHTML || "";
  assert.ok(!/data-id=/.test(h), "改壞後挑不到任何一盤，原本的測試應該會失敗");
});

test("〔原始碼〕07z3：點了還沒排好的推薦，記在 kj2Wait；#ob 插進那一塊就叫 one() 自動打開；推薦 20 秒沒出現就提示晚點再點", () => {
  assert.match(KJ, /let kj2Wait=null;/);
  assert.match(KJ, /if\(kj2Wait&&Date\.now\(\)<kj2Wait\.until&&v\.querySelector\(`#ob>\[data-kj2b~="\$\{kj2Wait\.k\}"\]`\)\)\{const w=kj2Wait;kj2Wait=null;one\(w\.k,w\.t\)\}/);
  assert.match(KJ, /if\(ld\|\|k==="scr"\)\{const w=kj2Wait=\{k,t,until:Date\.now\(\)\+20000\}/);
  assert.match(KJ, /挑好會自動打開/);
  const o = KJ.indexOf("const one=(k,t)=>{"), q = KJ.indexOf('if(!v.querySelector(`#ob>[data-kj2b~="${k}"]`))', o), s = KJ.indexOf("S=X&&X._S;if(!S)return false", o);
  assert.ok(o > 0 && q > o && s > q, "先看那一塊排好沒有、再看面板建好沒有（剛進頁就點也要記下來等）");
  assert.doesNotMatch(KJ, /\/\/[^\n]*kj2Wait/, "新加的註解不用 // 接在程式後面");
});
