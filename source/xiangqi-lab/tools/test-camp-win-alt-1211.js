// 12/11 P3（「點對卻被判錯」盤查）：新手訓練營（07-legend.js CAMP）殘局題，走的不是 line／alt 但已經把對方將死或困斃（象棋都算贏），
//   原本被說「不是這步，再想想」還記失誤：第 6 課「用俥吃掉對方的卒」走俥九平六（a0d0）直接將死、第 11 課「雙車錯」走俥九平四（a8f8）困斃。
//   修法：07-legend.js 新增 lvWinAlt（回 "mate"／"stale"／""）與 LV_WIN_TX；殘局題 tap 在 alt、soft 之後、記失誤之前先問它，是贏棋就只說明、不記失誤。
// 不開瀏覽器：從 07-legend.js 切出 CAMP、lvSq、lvWinAlt、LV_WIN_TX 用 site/core.js 的 XQCore 實跑；tap 的先後順序比對原始碼；07i18n 有英文。
// 用法：node --test xiangqi-lab/tools/test-camp-win-alt-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), M = path.join(ROOT, "xiangqi-db", "m");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const LEG = rd(path.join(M, "07-legend.js")), I18N = rd(path.join(M, "07i18n.js"));
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const line = (s, head) => { const i = s.indexOf(head); assert.ok(i >= 0, "找不到：" + head); return s.slice(i, s.indexOf("\n", i)) };

function load() {
  const ctx = { window: { XQCore: C } }; vm.createContext(ctx);
  vm.runInContext([line(LEG, "const lvSq="), line(LEG, "function lvWinAlt("), line(LEG, "const LV_WIN_TX="), line(LEG, "const CAMP=")].join("\n") + ";this.R={lvSq,lvWinAlt,LV_WIN_TX,CAMP}", ctx);
  return ctx.R;
}
function i18n() {
  const i = I18N.indexOf("#I18N-PURE-BEGIN"), j = I18N.indexOf("/* #I18N-PURE-END */");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(I18N.slice(I18N.indexOf("\n", i) + 1, j) + ";this.R={I18N_EN,i18nText}", ctx);
  return ctx.R;
}
const item = (R, n) => R.CAMP[n - 1].steps.find(s => s.t === "puzzle").items[0];

test("〔行為〕第 6 課走俥九平六（a0d0）＝將死、第 11 課走俥九平四（a8f8）＝困斃：lvWinAlt 認得出來，不算失誤", () => {
  const R = load();
  const c6 = item(R, 6), b6 = C.parseFen(c6.start.fen), [f6, t6] = R.lvSq("a0d0");
  assert.equal(c6.line[0], "a0a6", "第 6 課的正解是吃卒"); assert.ok(C.legal(b6, "r").some(([a, b]) => a === f6 && b === t6));
  assert.equal(R.lvWinAlt(C, b6, f6, t6, "r"), "mate");
  const c11 = item(R, 11), b11 = C.parseFen(c11.start.fen), [f11, t11] = R.lvSq("a8f8");
  assert.ok(C.legal(b11, "r").some(([a, b]) => a === f11 && b === t11));
  assert.equal(R.lvWinAlt(C, b11, f11, t11, "r"), "stale");
  assert.equal(R.lvWinAlt(C, b6, ...R.lvSq("a0a6"), "r"), "", "吃卒不是贏棋（照 line 走，本來就對）");
});

test("〔行為〕全部 12 課殘局題的每一個合法著法：lvWinAlt 跟規則一致（對方無棋可走才算，將軍了但能逃、普通著法都回空字串）", () => {
  const R = load(); let n = 0, w = 0;
  for (const G of R.CAMP) for (const st of G.steps) if (st.t === "puzzle") for (const it of st.items) {
    const b = C.parseFen(it.start.fen), me = it.start.turn, op = me === "r" ? "b" : "r";
    for (const [f, t] of C.legal(b, me)) {
      const nb = C.make(b, f, t), none = C.legal(nb, op).length === 0, r = R.lvWinAlt(C, b, f, t, me); n++;
      assert.equal(r, none ? (C.inCheck(nb, op) ? "mate" : "stale") : "", G.n + " " + C.iccs(f, t)); if (r) w++;
    }
  }
  assert.ok(n > 100 && w >= 3, "有實際跑到（著法 " + n + "、贏棋 " + w + "）");
  assert.match(R.LV_WIN_TX.mate, /將死/); assert.match(R.LV_WIN_TX.stale, /困斃也算贏/);
});

test("〔原始碼〕殘局題 tap：照 line／alt 走、soft 說明之後，記失誤（不是這步，再想想）之前先問 lvWinAlt，是贏棋就只說明、return", () => {
  const i = LEG.indexOf("function tap(x){const L=C.legal(b,turn);"), seg = LEG.slice(i, LEG.indexOf("\n        sel=L.some", i));
  const a = seg.indexOf("if(it.soft){toast(it.soft)"), w = seg.indexOf("{const w=lvWinAlt(C,b,sel,x,turn);if(w){toast(LV_WIN_TX[w]);sel=-1;draw();return}}"), m = seg.indexOf('miss("不是這步，再想想")');
  assert.ok(i > 0 && a > 0 && w > a && m > w, "順序：soft → lvWinAlt → miss（" + [a, w, m] + "）");
});

test("〔混合〕兩句說明英文字典都有翻", () => {
  const R = load(), E = i18n();
  for (const s of Object.values(R.LV_WIN_TX)) { assert.ok(E.I18N_EN[s], "缺英文：" + s); assert.equal(E.i18nText(s), E.I18N_EN[s]) }
});
