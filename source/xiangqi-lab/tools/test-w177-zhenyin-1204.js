// W177（開發者 12/03 選單「星門圍城每局一次『鎮印』（推薦）」）：星門圍城 v2（m/07sg2-siege2.js）
//   至少一方千秋印是金印，每局可以用一次「鎮印」：選一顆己子，它和周圍一圈（3×3）的己子兩回合內防禦力 +10；不花靈力、算這回合放的招；序章沒有。
//   難組 8 關各自第一次打贏，送 1 件還沒收的珍品（07c-canju cjRelic），一關只送一次。
// 不開瀏覽器、不叫引擎；改壞驗證把同一套檢查拿去跑改壞的程式，對應的檢查都要抓到。
// 用法：node --test xiangqi-lab/tools/test-w177-zhenyin-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const GS = rd("xiangqi-db/m/07bhg-gatesiege.js"), SRC = rd("xiangqi-db/m/07sg2-siege2.js");
const ALL = { R: { ck: "x_swordboy", L: 20 }, N: { ck: "x_miaogirl", L: 20 }, B: { ck: "x_spiritgirl", L: 20 }, A: { ck: "x_shi", L: 20 }, K: { ck: "x_shuai", L: 20 }, C: { ck: "x_martialgirl", L: 20 }, P: { ck: "x_bing", L: 20 } };

/* o.gold：金印幾方（沒給＝沒有 sealGoldN 函式）；o.mem：假存檔 */
function load(src = SRC, o = {}) {
  const mem = Object.assign({}, o.mem || {}), relic = [];
  const ctx = { console, Math, JSON, Promise, store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    cjRelic: (era, opt) => { relic.push({ era, from: opt && opt.from }); return Promise.resolve({ era, it: { id: "x" } }) } };
  if (o.gold != null) ctx.sealGoldN = () => o.gold;
  vm.createContext(ctx);
  vm.runInContext(GS + "\n" + src + "\n;this.GSV=GSV;this.SG2=SG2;this.SG2G=SG2G;this.sg2ZyRelic=sg2ZyRelic;", ctx);
  return { ctx, mem, relic };
}
function game(E, lv, o = {}) {
  const { GSV, SG2G } = E.ctx, Q = (lu, xi) => GSV.LSQ(lu, xi);
  let start = GSV.startFen(lv, C);
  if (o.pcs) { const b = new Array(90).fill(null); for (const [p, lu, xi] of o.pcs) b[Q(lu, xi)] = p; start = C.fen(b, "r").split(" ")[0] }
  const P = { start, startTurn: "r", board: C.parseFen(start), turn: "r", moves: [], human: "r", pos: [] }; P.pos = [C.fen(P.board, "r")];
  P.td = SG2G.boot({ mode: SG2G.MODE, lv, diff: o.diff || 2, sq: ALL, tal: {}, zy: o.zy }, P, C); P.td.waves = [];
  return { P, Q };
}
/* 自訂盤：帥 5,1；三顆己子圍在 5,3 周圍、一顆在外面 */
const PCS = [["K", 5, 1], ["k", 4, 10], ["R", 5, 3], ["N", 4, 4], ["P", 6, 2], ["C", 5, 5], ["r", 1, 9]];
const H1 = 13, E1 = 10, PRO = 31;   /* 難 1、易 1、序章 A1（GRP） */

/* ---------- 各項檢查（改壞驗證拿同一套再跑） ---------- */
function chkGate(src = SRC) {
  /* 有金印、正式關：有；序章：沒有；沒有金印：沒有；沒有 sealGoldN（模組沒載）：沒有 */
  let E = load(src, { gold: 1 }); let { P } = game(E, E1, { pcs: PCS }); assert.equal(P.td.zy, 1, "有金印的正式關要有鎮印");
  assert.equal(E.ctx.SG2G.why(P, "zy", C), "", "有金印、還沒用：可以放");
  E = load(src, { gold: 1 }); ({ P } = game(E, PRO)); assert.ok(!P.td.zy, "序章不能有鎮印"); assert.match(E.ctx.SG2G.why(P, "zy", C), /序章/);
  E = load(src, { gold: 0 }); ({ P } = game(E, E1, { pcs: PCS })); assert.ok(!P.td.zy, "沒有金印不能有"); assert.match(E.ctx.SG2G.why(P, "zy", C), /金印/);
  E = load(src, {}); ({ P } = game(E, E1, { pcs: PCS })); assert.ok(!P.td.zy, "千秋印模組沒載到，不能有");
  /* 鎮印不在夥伴招式池裡（ptySkPool 照 SK 的 ch 篩），也不在 td.sk */
  assert.ok(!E.ctx.SG2G.SK.some((s) => s.id === "zy"), "鎮印不能放進 SK");
  assert.ok(!P.td.sk.includes("zy"));
}
function chkEffect(src = SRC) {
  const E = load(src, { gold: 1 }), { P, Q } = game(E, E1, { pcs: PCS }), S = P.td.s, sp0 = JSON.stringify(P.td.sp);
  const g0 = S.g.slice(), R = P.td.rnd;
  const r = E.ctx.SG2G.cast(P, { k: "zy", tg: [Q(5, 3)] }, C); assert.ok(!r.err, "放不出來：" + r.err);
  /* 3×3 內的己子 +10，帥（5,1 在兩格外）、5,5 的炮（兩格外）不加；敵子不加 */
  for (const [lu, xi] of [[5, 3], [4, 4], [6, 2]]) assert.equal(S.g[Q(lu, xi)] - g0[Q(lu, xi)], 10, `${lu},${xi} 在 3×3 內要 +10`);
  for (const [lu, xi] of [[5, 1], [5, 5], [1, 9], [4, 10]]) assert.equal(S.g[Q(lu, xi)], g0[Q(lu, xi)], `${lu},${xi} 不在 3×3 內（或是敵子）不能加`);
  assert.equal(S.ge[Q(5, 3)], R + 1, "兩回合內（到 R+1）");
  assert.equal(JSON.stringify(P.td.sp), sp0, "不花任何一位的靈力，也不多出奇怪的靈力欄");
  assert.equal(P.td.sk1, P.td.rnd, "算這回合放的招");
  assert.equal(P.td.used.zy, 1);
  /* 同一回合不能再放別的招；隔回合也不能再放鎮印 */
  assert.match(E.ctx.SG2G.why(P, "shen3", C) || "", /這回合/, "放了鎮印，同一回合不能再放帥令安軍");
  P.td.sk1 = -1; assert.match(E.ctx.SG2G.why(P, "zy", C), /一次/, "每局一次");
  assert.ok(E.ctx.SG2G.cast(P, { k: "zy", tg: [Q(5, 3)] }, C).err);
}
function chkTarget(src = SRC) {
  const E = load(src, { gold: 1 }), { P, Q } = game(E, E1, { pcs: PCS });
  const T = E.ctx.SG2G.targets(P, "zy", [], C); assert.ok(T.includes(Q(5, 1)) && T.includes(Q(5, 3)), "己子（含帥）都能選");
  assert.ok(!T.includes(Q(1, 9)), "不能選敵子"); assert.ok(E.ctx.SG2G.cast(P, { k: "zy", tg: [Q(1, 9)] }, C).err, "選敵子要擋下");
}
function chkRelic(src = SRC) {
  const prog = (lv, w) => ({ v2: { [lv]: { 2: { w, l: 0, d: 0 } } } });
  let E = load(src, { gold: 1 }), td = { lv: H1 };
  assert.ok(E.ctx.sg2ZyRelic(td, prog(H1, 1)), "難組第一次打贏要送"); assert.equal(E.relic.length, 1); assert.match(E.relic[0].from, /難 1/);
  assert.equal(E.ctx.sg2ZyRelic(td, prog(H1, 1)), null, "同一關不送第二次（記在 sg2Relic）"); assert.equal(E.relic.length, 1);
  E = load(src, { gold: 1 }); assert.equal(E.ctx.sg2ZyRelic({ lv: E1 }, prog(E1, 1)), null, "易組不送"); assert.equal(E.relic.length, 0);
  E = load(src, { gold: 1 }); assert.equal(E.ctx.sg2ZyRelic(td, { v2: { [H1]: { 1: { w: 1 }, 3: { w: 1 } } } }), null, "以前用別的難度贏過，不算第一次"); assert.equal(E.relic.length, 0);
  /* 不用金印也送（金印只管鎮印） */
  E = load(src, {}); assert.ok(E.ctx.sg2ZyRelic(td, prog(H1, 1))); assert.equal(E.relic.length, 1);
}
function chkWire(src = SRC) {
  /* 畫面：有鎮印時另一行「千秋印」放按鈕；結算 sg2End 打贏才叫 sg2ZyRelic；規則說明寫到 */
  assert.match(src, /\$\{td\.zy\?`<div class="sg2-skr"><span>千秋印<\/span>\$\{sk\("zy"\)\}<\/div>`:""\}/, "招式列要有千秋印那一行");
  assert.match(src, /store\.set\("gsv",P\);if\(w&&w===st\.human\)try\{sg2ZyRelic\(td,P\)\}/, "sg2End 打贏才送珍品");
  assert.match(src, /<li><b>鎮印<\/b>：至少有一方千秋印鑄成金印/, "規則說明要寫鎮印");
  /* 沒有 CRLF、控制字元；新加的漢字都在朝代字型字集裡 */
  assert.ok(!/\r/.test(fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07sg2-siege2.js"), "utf8")), "不能有 CRLF");
  assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(src), "不能有控制字元");
  const CS = new Set([...rd("xiangqi-db/fonts/charset.txt")]), miss = [...new Set([...("鎮印每局一次要有千秋金印選一顆己子它和周圍一圈的兩回合內防禦力不花靈算這放招序章沒難組關各自第打贏送件還收珍品鑄成用已")])].filter((c) => !CS.has(c));
  assert.deepEqual(miss, [], "字集缺字");
}

test("有金印的正式關才有鎮印：序章、沒金印、千秋印模組沒載都沒有；不放進夥伴招式池", () => chkGate());
test("效果：選的子和周圍 3×3 的己子防禦 +10 兩回合；不花靈力、算這回合的招；每局一次", () => chkEffect());
test("目標：己子（含帥）都能選，敵子不行", () => chkTarget());
test("難組 8 關各自第一次打贏送 1 件珍品；同關不送第二次、易組不送、以前贏過不送；跟金印無關", () => chkRelic());
test("〔原始碼〕接線：招式列「千秋印」一行、sg2End 打贏送珍品、規則說明；沒有 CRLF／控制字元、字都在字集", () => chkWire());

test("改壞驗證：每一種改壞，對應的檢查都要抓到", () => {
  const M = [
    ["序章也給", "td.zy=!V.pro&&(", "td.zy=(", chkGate],
    ["不看金印", "&&typeof sealGoldN===\"function\"&&sealGoldN()>0", "", chkGate],
    ["3×3 變 5×5", "Math.abs(RW(q)-RW(c))<=1&&Math.abs(CL(q)-CL(c))<=1", "Math.abs(RW(q)-RW(c))<=2&&Math.abs(CL(q)-CL(c))<=2", chkEffect],
    ["加 +5 不是 +10", "for(const q of L)defUp(X.td,q,10,X.R+1)", "for(const q of L)defUp(X.td,q,5,X.R+1)", chkEffect],
    ["不擋第二次", "once:1,seal:1", "seal:1", chkEffect],
    ["扣到空白靈力欄", "if(c)td.sp[s.ch]-=c;", "td.sp[s.ch]-=c;", chkEffect],
    ["易組也送", "if(!H.includes(td.lv))return null;", "", chkRelic],
    ["同關送兩次", "if(G[td.lv])return null;", "", chkRelic],
    ["不看以前贏過", "if(w!==1)return null;", "", chkRelic],
    ["招式列沒放", "${td.zy?`<div class=\"sg2-skr\"><span>千秋印</span>${sk(\"zy\")}</div>`:\"\"}", "", chkWire],
  ];
  assert.doesNotThrow(() => { chkGate(); chkEffect(); chkTarget(); chkRelic(); chkWire() }, "對照組（原本的程式）要全過");
  for (const [nm, a, b, chk] of M) {
    assert.equal(SRC.split(a).length, 2, nm + "：要改的字串要剛好出現一次");
    const bad = SRC.replace(a, () => b);
    console.log(`改壞「${nm}」：${a.slice(0, 60)} → ${b.slice(0, 60) || "（刪掉）"}`);
    assert.throws(() => chk(bad), nm + " 沒被抓到");
  }
});
