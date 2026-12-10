// 12/11 星門圍城第 1～12 關的開局吐司（say）、輸了的提示（tip）照現行 v2 規則改寫（文字盤查 C-1，P1）。
//   07bhg-gatesiege.js 的 LV 擺法、波次照舊給 v2（07sg2-siege2.js）用，但 say／tip 原本講的是舊規則（星核、入侵卒扣血、護陣加防、奪靈馬、
//   長驅直入、斷路令、隔山星砲、卒將號令），v2 都沒有。這支檢查：
//   ① 1～12 關的 say／tip 不再出現舊規則才有的招式名和機制詞；
//   ② 句子裡提到的招式名（「」括起來的、或任何一個招式表裡的名字）都在 v2 的招式表（SG2G.ESK 星樞三招、SG2G.SK 夥伴招、鎮印）；
//   ③ 每一句在 07i18n.js 的 I18N_EN 都有英文（沒改的兩句英文在外掛字典 data/i18n-en.json，另外列）。
// 用法：node source/run-tests.js test-gatesiege-tips-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const ctx = { console, Math, JSON }; vm.createContext(ctx);
vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js") + "\n" + rd("xiangqi-db/m/07sg2-siege2.js") + "\n;this.GSV=GSV;this.SG2G=SG2G;", ctx);
const { GSV, SG2G } = ctx;
const MAIN = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const lines = () => MAIN.flatMap(n => [["say", GSV.LV[n].say], ["tip", GSV.LV[n].tip]].map(([k, s]) => ({ n, k, s: String(s || "") })));

/* v2 的招式名：星樞三招＋夥伴招＋鎮印 */
const V2 = new Set(Object.values(SG2G.ESK).map(e => e.nm).concat(SG2G.SK.map(s => s.nm), [SG2G.ZY.nm]));
/* 舊規則才有的招式名（舊 GSV.ESK 的全名和簡稱，扣掉 v2 也有的「星樞護盾」）＋已確認 v2 沒有的機制詞 */
const OLD_SK = [...new Set(Object.values(GSV.ESK).flatMap(e => [e.nm, e.sn]).filter(x => x && !V2.has(x)))];
const GONE = ["長驅直入", "斷路令", "隔山星砲", "卒將號令", "入侵卒", "入侵", "護陣", "奪靈", "星核", "元氣", "DEF+", "預告", "拆陣", "號令卒", "星砲"];

test("舊招式名確實是舊表才有：長驅直入、斷路令、隔山星砲、卒將號令都在舊 GSV.ESK、不在 v2", () => {
  for (const nm of ["長驅直入", "斷路令", "隔山星砲", "卒將號令"]) {
    assert.ok(OLD_SK.includes(nm), nm + " 應該是舊表的招");
    assert.ok(!V2.has(nm), nm + " 不該在 v2 招式表");
  }
  assert.deepEqual(Object.values(SG2G.ESK).map(e => e.nm), ["回氣", "星落", "星樞護盾"], "v2 星樞只有三招");
});

test("1～12 關的 say／tip 不再提舊規則的招式名和機制", () => {
  for (const { n, k, s } of lines()) {
    assert.ok(s, `第 ${n} 關沒有 ${k}`);
    for (const w of OLD_SK.concat(GONE)) assert.ok(!s.includes(w), `第 ${n} 關 ${k} 還寫著「${w}」：${s}`);
  }
});

test("提到的招式名都在 v2 招式表", () => {
  const ALL = [...V2].concat(OLD_SK);
  for (const { n, k, s } of lines()) {
    for (const m of s.matchAll(/「([^」]+)」/g)) assert.ok(V2.has(m[1]), `第 ${n} 關 ${k} 括起來的「${m[1]}」不在 v2 招式表`);
    for (const nm of ALL) if (s.includes(nm)) assert.ok(V2.has(nm), `第 ${n} 關 ${k} 提到「${nm}」，v2 沒有這招`);
  }
  const t6 = GSV.LV[6].tip;
  for (const e of Object.values(SG2G.ESK)) assert.ok(t6.includes(e.nm), "守關第 6 關提示要講到星樞的「" + e.nm + "」");
  assert.match(t6, /中、難的星樞/, "星樞招只在中、難放（易不放），提示要寫明");
});

test("每一句都有英文：新句子在 07i18n.js 的 I18N_EN，沒改的兩句在外掛字典", () => {
  const SRC = rd("xiangqi-db/m/07i18n.js"), CJK = /[㐀-鿿]/;
  const EXT = new Set(["左翼先來、右翼後到——俥只有一隻，兩邊怎麼顧？", "俥停在通暢的橫線上，一步就能換到另一翼；另一邊先用便宜的子、或花 20 靈部署到補給點頂住"]);
  let n12 = 0;
  for (const { n, k, s } of lines()) {
    if (EXT.has(s)) continue;
    const key = JSON.stringify(s) + ":", i = SRC.indexOf(key);
    assert.ok(i > 0, `第 ${n} 關 ${k} 在 I18N_EN 找不到：${s}`);
    assert.equal(SRC.indexOf(key, i + 1), -1, `第 ${n} 關 ${k} 在 I18N_EN 重複`);
    const v = SRC.slice(i + key.length).match(/^"((?:[^"\\]|\\.)*)"/);
    assert.ok(v && v[1] && !CJK.test(v[1]), `第 ${n} 關 ${k} 的英文不對：${v && v[1]}`);
    n12++;
  }
  assert.equal(n12, 22, "改寫 22 句（12 關 × 2 句，扣掉沒改的 2 句）");
});
