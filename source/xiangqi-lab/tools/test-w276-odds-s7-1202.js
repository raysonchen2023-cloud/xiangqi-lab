/* W276（12/2）：讓子對弈 s 檔（拿掉兩個兵）第 7 種起始盤 e3i3，給順昌之戰（song_9）。資料端之後把順昌的 play.bk 從 m 改成 s，改前改後都要成立。
   Pikafish 2026-09-06（2 執行緒、每盤 6 秒、量 3 次），紅先、紅方視角 cp 的 3 次平均：
   既有 6 盤 a3i3 +18、c3g3 -20、a3c3 +27、a3g3 +7、a3e3 -6、c3e3 -32（範圍 -32～+27、跨度 58）；新盤 e3i3 -6（單次 -5～-8）在範圍內
   沒採用的 c3i3 +7、g3i3 +25、e3g3 -38（超出範圍）。用真的 data/canju/battles2.json 跑 07g-battle.js 的 battleOddsCfg
   用法 node --test xiangqi-lab/tools/test-w276-odds-s7-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json")) && fs.existsSync(path.join(d, "core.js"))) || path.join(__dirname, "..", "site");
const RAW = fs.readFileSync(path.join(SITE, "data", "canju", "battles2.json"), "utf8"), C = require(path.join(SITE, "core.js"));
const ALL = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07g-battle.js"), "utf8").replace(/\r\n/g, "\n");
const a = ALL.indexOf("const BT_ODDS_BD="), b = ALL.indexOf("const battleKeepTxt=");
assert.ok(a > 0 && b > a, "07g-battle.js 要有 BT_ODDS_BD…battleOddsCfg");
const SRC = ALL.slice(a, b);
const key = (rm) => [...rm].sort().join(",");
/* 載入一份程式和一種資料（順昌 bk 指定成 m 或 s），回傳「第 d 級難度各場的盤」 */
function load(src, bk) {
  const B = JSON.parse(RAW), odds = Object.values(B.eras).flat().filter((c) => c && c.play && c.play.t === "odds"), sc = odds.find((c) => c.id === "song_9");
  assert.ok(sc, "資料要有順昌 song_9"); sc.play.bk = bk;
  const x = vm.createContext({ D: 1, diffNow: () => x.D }); vm.runInContext(src + "\nthis.BD=BT_ODDS_BD;this.cfg=battleOddsCfg;", x);
  const at = (d, c) => { x.D = d; return x.cfg(B, c) };
  return { odds, B, sc, BD: x.BD, at, bd: (d) => Object.fromEntries(odds.map((c) => [c.id, key(at(d, c).rm)])) };
}
const kinds = (o) => new Set(Object.values(o)).size;
/* W276 之前其他 23 場的盤：[聽書, 第 2～5 級] */
const OLD = {
  qin_5: ["a3,i3", "b0"],
  han_7: ["b0", "b0,h0"],
  han_5: ["h0", "a3,b0,h0,i3"],
  han_25: ["a3,i3", "a3,i3"],
  sanguo_11: ["c3,g3", "c3,g3"],
  sanguo_3: ["a3,b0,i3", "a3,b0,g3,h0"],
  weijin_4: ["c3,g3", "h0"],
  nanbei_8: ["a3,h0,i3", "b0,c3,g3,h0"],
  nanbei_16: ["a3,c3", "a3,b0,i3"],
  sui_6: ["b0", "b0,h0"],
  sui_16: ["a3,c3", "a3,c3"],
  sui_22: ["a3,g3", "a3,h0,i3"],
  sui_23: ["a3,g3", "a3,g3"],
  sui_24: ["h0", "a3,b0,h0,i3"],
  tang_1: ["a3,b0,i3", "a3,b0,g3,h0"],
  tang_16: ["a3,e3", "a3,e3"],
  tang_18: ["a3,e3", "a3,b0,g3"],
  tang_25: ["c3,e3", "c3,e3"],
  wudai_3: ["a3,g3", "a3,g3"],
  song_19: ["a3,h0,i3", "b0,c3,g3,h0"],
  yuan_14: ["h0", "a3,b0,h0,i3"],
  yuan_5: ["c3,g3", "c3,g3"],
  qing_1: ["a3,c3", "a3,c3"],
};
const START = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR", sq = (u) => (9 - +u[1]) * 9 + "abcdefghi".indexOf(u[0]);
const MIRROR = { a: "i", b: "h", c: "g", e: "e", g: "c", h: "b", i: "a" };
function legal(k) {
  const bd = C.parseFen(START), rm = k.split(",");
  for (const u of rm) { assert.match(String(bd[sq(u)]), /^[NP]$/, k + "：" + u + " 不是紅傌或紅兵"); bd[sq(u)] = bd[sq("a4")] }
  for (const s of ["r", "b"]) { assert.ok(C.legal(bd, s).length > 0, k + " " + s + " 沒有合法步"); assert.equal(!!C.inCheck(bd, s), false, k + " " + s + " 開局被將") }
  const e = []; for (let r = 8; r > 0; r--) if (bd[sq("e" + r)] !== bd[sq("a4")]) e.push(r);
  assert.ok(bd[sq("e0")] === "K" && bd[sq("e9")] === "k" && e.length > 0, k + "：帥將照面");
}

test("〔混合〕順昌 bk 是 m 或 s：千秋起始盤至少 16 種、聽書至少 10 種", () => {
  for (const bk of ["m", "s"]) { const L = load(SRC, bk); assert.equal(L.odds.length, 24);
    assert.ok(kinds(L.bd(5)) >= 16, bk + " 千秋 " + kinds(L.bd(5))); assert.ok(kinds(L.bd(1)) >= 10, bk + " 聽書 " + kinds(L.bd(1))) }
});

test("〔混合〕順昌：m 照舊是 h0＋c3g3、s 是新的 e3i3，兩種都合法、不跟別場重複，換難度照資料的檔次和等級", () => {
  const M = load(SRC, "m"), S = load(SRC, "s");
  assert.deepEqual([1, 2, 3, 4, 5].map((d) => M.bd(d).song_9), ["c3,e3", "c3,g3,h0", "c3,g3,h0", "c3,g3,h0", "c3,g3,h0"], "資料還是 m 檔：五檔都跟改版前一樣（聽書 c3e3）");
  assert.deepEqual([1, 2, 3, 4, 5].map((d) => S.bd(d).song_9), Array(5).fill("e3,i3"));
  for (const [L, bk] of [[M, "m"], [S, "s"]]) for (let d = 1; d <= 5; d++) { const o = L.bd(d), r = L.at(d, L.sc);
    legal(o.song_9); if (!(bk === "m" && d === 1)) assert.equal(Object.values(o).filter((k) => k === o.song_9).length, 1, bk + " 第 " + d + " 級順昌跟別場同一盤");   /* m 資料聽書那檔照改版前（c3e3，跟別場同盤也是改版前就這樣），不檢查重複 */
    assert.equal(r.lv, L.B.odds[bk].lv[d - 1]); assert.equal(r.cut, /h0/.test(o.song_9) ? "一個傌、兩個兵" : "兩個兵") }
  const s = M.BD.s.map(key); assert.equal(s.length, 7); assert.equal(new Set(s).size, 7, "s 檔 7 種都不同"); s.forEach(legal);
  assert.equal(key(s[6].split(",").map((u) => MIRROR[u[0]] + u[1])), "a3,e3", "e3i3 是 a3e3 的左右鏡像，價值才會一樣");
});

test("〔混合〕其他 23 場的盤一個不變（m、s 兩種資料、五種難度）", () => {
  assert.equal(Object.keys(OLD).length, 23);
  for (const bk of ["m", "s"]) { const L = load(SRC, bk); for (let d = 1; d <= 5; d++) { const o = L.bd(d); delete o.song_9;
    assert.deepEqual(o, Object.fromEntries(L.odds.filter((c) => c.id !== "song_9").map((c) => [c.id, OLD[c.id][d > 1 ? 1 : 0]])), bk + " 第 " + d + " 級") } }
});

test("〔混合〕改壞驗證：沒有第 7 種、順昌只寫 5 或只寫 6，上面的規則就不成立", () => {
  const sub = (from, to) => { assert.equal(SRC.split(from).length, 2, "找不到 " + from); return SRC.replace(from, () => to) };
  const IX = "song_9:{s:6,m:5,\"m:s\":5}", low = (src, bk) => kinds(load(src, bk).bd(5)) < 16;
  assert.ok(low(sub(',["e3","i3"]],', "],"), "s"), "拿掉第 7 種，s 要不到 16");
  assert.ok(low(sub(IX, "song_9:5"), "s"), "只寫 5，s 要不到 16");
  assert.ok(low(sub(IX, "song_9:6"), "m"), "只寫 6，m 要不到 16");
  assert.equal(load(sub(",\"m:s\":5}", "}"), "m").bd(1).song_9, "e3,i3", "拿掉 m:s，資料還是 m 檔時聽書就先換成 e3i3（改版前是 c3e3）");
});
