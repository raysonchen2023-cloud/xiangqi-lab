/* W136／W159（外部審核：24 場讓子對弈只有三種初盤；11/30 iMac Claude 1）：讓子對弈的起始盤。
   用真的 data/canju/battles2.json 跑 07g-battle.js 的 battleOddsCfg。盤面價值用 Pikafish（apple-silicon、4 執行緒、每盤 4 秒）量，紅先、紅方視角 cp：
   s 兩個兵：a3i3 +14、c3g3 -19、a3c3 +20、a3g3 +6、a3e3 -6、c3e3 -32
   m 一個傌：b0 -318、h0 -316、b0a3i3 -328、h0a3i3 -310、b0a3g3 -309、h0c3g3 -356
   l 兩個傌：b0h0 -514、＋a3i3 -512、＋a3g3 -529、＋c3g3 -536
   用法 node --test xiangqi-lab/tools/test-w136-odds-boards-1130.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json")) && fs.existsSync(path.join(d, "core.js"))) || path.join(__dirname, "..", "site");
const B = JSON.parse(fs.readFileSync(path.join(SITE, "data", "canju", "battles2.json"), "utf8")), C = require(path.join(SITE, "core.js"));
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07g-battle.js"), "utf8").replace(/\r\n/g, "\n");
const a = SRC.indexOf("const BT_ODDS_BD="), b = SRC.indexOf("const battleKeepTxt=");
assert.ok(a > 0 && b > a, "07g-battle.js 要有 BT_ODDS_BD…battleOddsCfg");
const x = vm.createContext({ D: 1, diffNow: () => x.D }); vm.runInContext(SRC.slice(a, b) + "\nthis.BD=BT_ODDS_BD;this.IX=BT_ODDS_IX;this.cfg=battleOddsCfg;this.tier=btOddsTier;", x);
const ODDS = Object.values(B.eras).flat().filter((c) => c && c.play && c.play.t === "odds");
const at = (d, c) => { x.D = d; return x.cfg(B, c) };
const key = (rm) => [...rm].sort().join(",");
const START = "rnbakabnr/9/1c5c1/p1p1p1p1p/9/9/P1P1P1P1P/1C5C1/9/RNBAKABNR", sq = (u) => (9 - +u[1]) * 9 + "abcdefghi".indexOf(u[0]);

test("〔混合〕24 場都有指定的起始盤；起始盤種數：千秋難度至少 16 種、聽書難度至少 10 種", () => {
  assert.equal(ODDS.length, 24);
  for (const c of ODDS) assert.ok(c.id in x.IX, c.id + " 沒有指定起始盤");
  assert.equal(Object.keys(x.IX).length, 24, "沒有多餘的 id");
  const kinds = (d) => new Set(ODDS.map((c) => key(at(d, c).rm))).size;
  assert.ok(kinds(5) >= 16, "千秋 " + kinds(5)); assert.ok(kinds(1) >= 10, "聽書 " + kinds(1));
});

test("〔混合〕每個起始盤都合法：拿掉的格上真的有紅子、雙方都有合法步、沒人被將、帥將不照面", () => {
  const all = new Set(); for (const c of ODDS) for (let d = 1; d <= 5; d++) all.add(key(at(d, c).rm));
  for (const L of Object.values(x.BD)) for (const rm of L) all.add(key(rm));
  for (const k of all) { const bd = C.parseFen(START), rm = k.split(","); assert.equal(new Set(rm).size, rm.length, k + " 有重複的格");
    for (const u of rm) { assert.match(String(bd[sq(u)]), /^[NP]$/, k + "：" + u + " 不是紅傌或紅兵"); bd[sq(u)] = bd[sq("a4")] }
    for (const s of ["r", "b"]) { assert.ok(C.legal(bd, s).length > 0, k + " " + s + " 沒有合法步"); assert.equal(!!C.inCheck(bd, s), false, k + " " + s + " 開局被將") }
    assert.ok(bd[sq("e0")] === "K" && bd[sq("e9")] === "k" && bd[sq("e6")] === "p", k + "：帥將照面") }
});

test("〔混合〕換難度照同一套規則：檔次跟資料一致、同一檔永遠是同一盤、電腦等級跟資料一樣、說明文字跟實際拿掉的子對得上", () => {
  for (const c of ODDS) { const seen = {}; for (let d = 1; d <= 5; d++) { const o = B.odds[c.play.bk], r = at(d, c), t = x.tier(o.rm[d - 1]);
    assert.ok(t, c.id + " 資料的讓法認得出檔次"); assert.equal(r.lv, o.lv[d - 1], c.id + " 等級");
    const n = r.rm.filter((u) => /^[bh]0$/.test(u)).length, p = r.rm.length - n; assert.equal(n, { s: 0, m: 1, l: 2 }[t], c.id + " 難度 " + d + " 拿掉的傌");
    assert.equal(r.cut, [n ? ["", "一個傌", "兩個傌"][n] : "", p ? "兩個兵" : ""].filter(Boolean).join("、"), c.id); assert.ok(p === 0 || p === 2);
    if (seen[t]) assert.equal(key(r.rm), seen[t], c.id + " 同一檔換難度要同一盤"); seen[t] = key(r.rm) } }
});

test("〔混合〕資料換成認不得的讓法、或沒指定的新場次：照資料原樣", () => {
  x.D = 3; const o = { lv: [1, 1, 4, 1, 1], cut: ["", "", "一個俥", "", ""], rm: [[], [], ["a0"], [], []] };
  const r = x.cfg({ odds: { z: o } }, { id: "qin_5", play: { bk: "z" } }); assert.equal(key(r.rm), "a0"); assert.equal(r.cut, "一個俥");
  const n = at(5, { id: "new_1", play: { bk: "s" } }); assert.equal(key(n.rm), "a3,i3"); assert.equal(x.cfg({ odds: {} }, { id: "qin_5", play: { bk: "z" } }), null);
});
