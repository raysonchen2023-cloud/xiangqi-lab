/* 12/12 開發者「十大棋館的過場動畫，從首頁過去會出現是預期的，但在十洲棋館進出其他門派時，好像偶爾會再出現過場動畫」（m/07z9n-jhgate.js）。
   根因：只看「上一頁」；門派挑戰、懸賞、殘局的對局頁（#/journey/play、#/db/…、#/canju/…）下完直接回十州棋館，上一頁是對局頁，就又播一次。
   ① 照實際換頁順序（vm 裡發 hashchange）：從首頁進來播；十州棋館 → 門派 → 對局 → 回十州棋館不播；對局後看檢討（#/db/…）再回來也不播
   ② 從外面直接進對局、再到十州棋館（進對局前不在十州棋館）照播；重新整理在對局頁、查不到之前在哪也不播
   ③ 只記 30 筆，不會無限長；同一個網址重複不算換頁
   ④〔原始碼〕對局頁、十州棋館頁的判斷式 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07z9n-jhgate.js"), "utf8");

/* 抽判斷那一段放進沙盒；go(h) 模擬瀏覽器換頁：改網址、發 hashchange；play() 照 Jianghu 包裝的順序問要不要播、播了就記 JHG_DONE */
function load(start) {
  const a = SRC.indexOf("const jhgH="), b = SRC.indexOf("function jhgCss(", a);
  assert.ok(a > 0 && b > a, "抓得到判斷那一段");
  const L = [], c = { location: { href: "https://x/" + (start || "#/") }, addEventListener: (t, f) => { if (t === "hashchange") L.push(f); } };
  vm.createContext(c);
  vm.runInContext("const jhL=(zh,en)=>en;const JH_GATE_IMG='',JH_GATE_MS=0,JH_GATE_RM_MS=0,JH_GATE_LOAD_MS=0;" + SRC.slice(a, b) +
    ";this.visit=jhgVisit;this.want=jhgWant;this.hist=()=>JHG_H.slice();this.done=n=>{JHG_DONE=n};", c);
  const go = (h) => { const old = c.location.href; c.location.href = "https://x/" + h; for (const f of L) f({ newURL: c.location.href, oldURL: old }); };
  const play = (era) => { const V = c.visit(); const w = c.want(V, era || "qin"); if (w) c.done(V.n); return w; };
  return { c, go, play };
}

test("① 門派對局下完回十州棋館不再播；從首頁進來照播", () => {
  const { go, play } = load("#/");
  go("#/jianghu"); assert.equal(play(), true, "從首頁進十州棋館：播（預期）");
  go("#/school/central"); go("#/journey/play"); go("#/jianghu");
  assert.equal(play(), false, "十州棋館 → 門派 → 對局 → 直接回十州棋館：不播（開發者回報的情況）");
  go("#/journey/play"); go("#/jianghu");
  assert.equal(play(), false, "十州棋館 → 懸賞對局 → 回來：不播");
  go("#/journey/play"); go("#/db/review"); go("#/jianghu");
  assert.equal(play(), false, "對局後看檢討再回來：不播");
  go("#/canju/cy/1"); go("#/jianghu");
  assert.equal(play(), false, "常遇春殘局回來：不播");
  go("#/school/central"); go("#/jianghu");
  assert.equal(play(), false, "門內頁回來：照舊不播");
  go("#/"); go("#/jianghu");
  assert.equal(play(), true, "回首頁再進來：播");
});

test("② 進對局前不在十州棋館照播；重新整理在對局頁不播", () => {
  let t = load("#/");
  t.go("#/adventure"); t.go("#/journey/play"); t.go("#/jianghu");
  assert.equal(t.play(), true, "星槎 → 對局 → 十州棋館：進對局前在外面，播");
  t = load("#/journey/play");
  t.go("#/jianghu");
  assert.equal(t.play(), false, "重新整理在對局頁、查不到之前在哪：不播");
  t = load("#/jianghu");
  assert.equal(t.play(), false, "直接開十州棋館網址：不播");
  t = load("#/");
  t.go("#/jianghu"); assert.equal(t.play("ming"), false, "停靠明朝：照舊不播");
});

test("③ 只記 30 筆；同一個網址重複不算換頁", () => {
  const { c, go } = load("#/");
  for (let i = 0; i < 50; i++) go("#/p" + i);
  assert.equal(c.hist().length, 30, "記錄筆數要有上限");
  const n = c.visit().n; go("#/p49"); assert.equal(c.visit().n, n, "同一個網址不算換頁");
});

test("④〔原始碼〕對局頁、十州棋館頁的判斷式", () => {
  assert.match(SRC, /const JHG_GAME=\/\^#\\\/\(journey\\\/play\|db\\\/\|canju\\\/\)\//, "對局頁：#/journey/play、#/db/…、#/canju/…");
  assert.match(SRC, /JHG_IN=\/\^#\\\/\(jianghu\|school\)\(\\\/\|\\\?\|\$\)\//, "十州棋館自己的頁：#/jianghu…、#/school…");
  assert.match(SRC, /while\(i>=0&&JHG_GAME\.test\(H\[i\]\)\)i--/, "往回跳過對局頁");
});
