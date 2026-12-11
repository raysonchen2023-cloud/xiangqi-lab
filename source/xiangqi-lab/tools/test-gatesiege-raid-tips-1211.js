// 12/11 星門圍城急襲關第 13～24 關的開局吐司（say）照 v2 實際行為改寫（文字盤查 C-2，P3）。
//   原本四種說法（星樞愛架砲、急著過河、見子就吃、縮著保將）講的是舊塔防的「性格加權」（07bht-td.js psBonus），
//   v2（07sg2-siege2.js）電腦選步只看 SG2.decide 的局面評分和搜尋深度，關卡資料也沒有 ps 欄位。這支檢查：
//   ① v2 的關卡資料、選步程式確實沒有性格；
//   ② 13～24 關的 say／tip 不再出現性格說法；
//   ③ say 裡提到「第 N 回合」落子的，那一回合真的有星門波次；
//   ④ 每一句新 say 在 07i18n.js 的 I18N_EN 都有英文。
// 用法：node source/run-tests.js test-gatesiege-raid-tips-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const ctx = { console, Math, JSON }; vm.createContext(ctx);
vm.runInContext(rd("xiangqi-db/m/07bhg-gatesiege.js") + "\n" + rd("xiangqi-db/m/07sg2-siege2.js") + "\n;this.GSV=GSV;this.SG2G=SG2G;", ctx);
const { GSV } = ctx;
const RAID = [13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24];
const OLD = ["星樞愛架砲：小心炮後面藏著的那一擊。", "星樞的子急著過河——先擋住河口。", "星樞見子就吃——別把子白白送進它的射程。", "星樞縮著保將——要多顆子合力才打得開。"];
const TRAIT = ["性格", "愛架砲", "急著過河", "見子就吃", "縮著保將", "保將", "愛吃子"];

test("v2 沒有性格選步：急襲關資料沒有 ps 欄位，07sg2-siege2.js 不看 ps／psBonus", () => {
  for (const n of RAID) {
    const V = GSV.LV[n];
    assert.ok(V && V.mid, `第 ${n} 關應該是中局急襲關`);
    assert.equal(V.ps, undefined, `第 ${n} 關不該有性格欄位 ps`);
  }
  const SRC = rd("xiangqi-db/m/07sg2-siege2.js");
  assert.ok(!/psBonus|\.ps\b/.test(SRC), "07sg2-siege2.js 出現了性格加權，這支測試和 say 都要重看");
});

test("13～24 關的 say／tip 不再寫星樞的性格", () => {
  for (const n of RAID) {
    for (const k of ["say", "tip"]) {
      const s = String(GSV.LV[n][k] || "");
      assert.ok(s, `第 ${n} 關沒有 ${k}`);
      assert.ok(!OLD.includes(s), `第 ${n} 關 ${k} 還是舊句子：${s}`);
      for (const w of TRAIT) assert.ok(!s.includes(w), `第 ${n} 關 ${k} 還寫著「${w}」：${s}`);
    }
  }
});

test("say 提到第幾回合落子，那一回合真的有星門波次", () => {
  let seen = 0;
  for (const n of RAID) {
    const V = GSV.LV[n], ats = new Set(V.waves.map(w => w.at));
    for (const m of V.say.matchAll(/第 (\d+)(?: 回合|、)/g)) {
      assert.ok(ats.has(+m[1]), `第 ${n} 關 say 寫第 ${m[1]} 回合，但波次只在 ${[...ats].join("、")}`);
      seen++;
    }
  }
  assert.ok(seen >= 10, "大部分急襲關的 say 都寫了星門落子的回合，數到 " + seen);
});

test("每一句新 say 在 07i18n.js 的 I18N_EN 都有英文，而且只登記一次", () => {
  const SRC = rd("xiangqi-db/m/07i18n.js"), CJK = /[㐀-鿿]/;
  const says = [...new Set(RAID.map(n => GSV.LV[n].say))];
  assert.equal(says.length, 12, "12 關各一句、不重複");
  for (const s of says) {
    const key = JSON.stringify(s) + ":", i = SRC.indexOf(key);
    assert.ok(i > 0, `I18N_EN 找不到：${s}`);
    assert.equal(SRC.indexOf(key, i + 1), -1, `I18N_EN 重複：${s}`);
    const v = SRC.slice(i + key.length).match(/^"((?:[^"\\]|\\.)*)"/);
    assert.ok(v && v[1] && !CJK.test(v[1]), `英文不對：${v && v[1]}`);
  }
});
