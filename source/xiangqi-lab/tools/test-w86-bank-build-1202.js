// W86c 仕角炮門「當鋪算兌子」出題條件（開發者 W86 盤整 P3）：兌換帳的淨得失不到 1 分的題不出（tools/shijiao-build.js 的 fit／FIT_MIN）。
//   互吃帳用模組 m/07z9e-shijiao.js 自己的 jhSjSee 重算（跟出題腳本同一支）；不讀 33 MB 的對局檔、不用引擎。
// 用法：node --test xiangqi-lab/tools/test-w86-bank-build-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const { fit, FIT_MIN } = require("./shijiao-build.js");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07z9e-shijiao.js"), "utf8");
const X = vm.runInNewContext(SRC.slice(SRC.indexOf("const JH_SJ_V="), SRC.indexOf("/* 題庫：")) + ";({jhSjSee})");
const see = (fen, t) => X.jhSjSee(C, C.parseFen(fen), "r", t, true);
/* 12/2 以前題庫裡帳差 0.5 分的 10 題（題號是 12/2 那一版的；前三題與 gm16418、gm10529 就是盤整時的 s15～17、s41、s46） */
const OLD = [
  ["s15 gm1015@60","2ba3R1/4ak3/4b4/8C/2p1p4/P8/4cr2P/1n2B3C/2cNA4/4KAB2",58,0.5],
  ["s16 gm24772@28","rC2kab2/4a4/c4nn1r/p1N1p1p2/2b5p/C8/P3P1c1P/6N2/9/1RBAKABR1",18,0.5],
  ["s17 gm1595@54","4kab2/4a4/2n1b4/3r1PNRp/pnp1p4/1rP1c3P/9/4BN3/4A1C2/2RAK1B2",49,0.5],
  ["s41 gm24192@44","1nbak4/4a3c/4b1n2/2CPp3p/4c4/9/4N3P/N3CA2B/9/2B1KA3",31,0.5],
  ["s42 gm16418@18","1r2kabr1/4a4/2n1b2c1/p1p1p2Rp/1c3np2/PR7/2P1P1P1P/N1C1C1N2/9/2BAKAB2",31,0.5],
  ["s47 gm10529@22","1rbaka3/9/n1ccb1n2/pC1Cp3p/2p3p2/9/P1P1P1P1P/2N1B1N2/4A4/1R2KAB2",35,0.5],
  ["s51 gm27962@52","1R3ab1C/3ka4/3c5/4p4/p8/2P3p2/P3P1n1P/2r1B1N2/4A4/4KAB2",5,-0.5],
  ["s52 gm4785@34","3k1abn1/1R2a4/1c2b4/p3C3p/4p1p2/9/P3P1P1P/1r2B1N2/9/2BAKA3",13,-0.5],
  ["s56 gm6815@44","2bak4/4a4/1Rn1bcC2/7rp/p1p1p1P2/9/P1P1P3P/2N1B4/9/3AKAB2",20,-0.5],
  ["s57 gm6960@46","1r3k3/4a4/3a1c2C/p1p3p2/8p/4R1P2/P7P/4C1N2/4A4/1rBAK1B2",13,-0.5]];

test("W86c：原題庫 10 題帳差 0.5 分的（含 s15～17、gm16418、gm10529、s57 gm6960@46）都不再合出題條件", () => {
  assert.equal(OLD.length, 10);
  for (const [id, fen, t, v] of OLD) {
    const r = see(fen, t);
    assert.ok(r, id + " 吃得到");
    assert.equal(r.v, v, id + " 兌換帳");
    assert.equal(Math.abs(r.v), 0.5, id);
    assert.equal(fit(r), false, id + " 不該再出");
  }
});

test("W86c：正好 1 分（吃、不吃）照出；0.5 分、0 分不出；其他條件照舊（吃不到、帳裡有將軍、超過 4 步不出）", () => {
  const r = (v, n = 2, chk = false) => ({ v, chk, pv: Array(n).fill({}) });
  assert.equal(FIT_MIN, 1);
  for (const v of [1, -1, 1.5, -3.5, 9]) assert.equal(fit(r(v)), true, "該出 " + v);
  for (const v of [0, 0.5, -0.5]) assert.equal(fit(r(v)), false, "不該出 " + v);
  assert.equal(fit(null), false);
  assert.equal(fit(r(5, 2, true)), false, "帳裡有將軍");
  assert.equal(fit(r(5, 4)), true, "4 步照出");
  assert.equal(fit(r(5, 5)), false, "5 步不出");
  /* 真的局面：沒人保護的卒，俥白吃 1 分 */
  const b = Array(90).fill(null); b[C.parseSq("d0")] = "K"; b[C.parseSq("f9")] = "k"; b[C.parseSq("a0")] = "R"; b[C.parseSq("a5")] = "p";
  const one = X.jhSjSee(C, b, "r", C.parseSq("a5"), true);
  assert.equal(one.v, 1);
  assert.equal(fit(one), true);
});

test("〔原始碼〕W86c：出題迴圈用 fit 篩，而且在問引擎之前", () => {
  const s = fs.readFileSync(path.join(__dirname, "shijiao-build.js"), "utf8");
  const i = s.indexOf("if (!fit(r)) continue;"), j = s.indexOf("ENG[key] = await engJudge");
  assert.ok(i > 0 && j > i);
});
