// 12/11 P3（「點對卻被判錯」盤查）：新手練習任務 4、5「一步將死」，玩家走出困斃（黑方無棋可走、沒被將軍）原本回「這步沒有攻擊到黑將」退回。
//   困斃在象棋算贏：改成也算答對，回饋句換成「黑方無棋可走，困斃也算贏」；提示照舊先給將死。
// 不開瀏覽器：vm 載入 m/07stq-starter.js（配 site/core.js 的 XQCore），實跑 stqJudge、stqHintMv；另外比對 stqMove 用了 stale 那句、07i18n 有英文。
// 用法：node --test xiangqi-lab/tools/test-stq-stalemate-1211.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), M = path.join(ROOT, "xiangqi-db", "m");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const SRC = rd(path.join(M, "07stq-starter.js")), I18N = rd(path.join(M, "07i18n.js"));
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));

function load() {
  const ctx = { XQCore: C, console, store: { get: (k, d) => d, set: () => { } } };
  vm.createContext(ctx);
  return vm.runInContext(SRC + "\n;({STQ_T,STQ_TX,stqJudge,stqHintMv})", ctx);
}
function i18n() {
  const i = I18N.indexOf("#I18N-PURE-BEGIN"), j = I18N.indexOf("/* #I18N-PURE-END */");
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(I18N.slice(I18N.indexOf("\n", i) + 1, j) + ";this.R={I18N_EN,i18nText}", ctx);
  return ctx.R;
}
const sq = s => C.parseSq(s);

test("〔行為〕任務 4 的例子：3k5/9/9/9/9/9/8R/9/9/4K4 俥一進五（i3i8）是困斃，算答對、標 stale；俥一平六（將死）照舊答對、不標 stale", () => {
  const o = load(), T = o.STQ_T[3], B = C.parseFen(T.ps[0]);
  const st = o.stqJudge(T, B, sq("i3"), sq("i8"), 0);
  const nb = C.make(B, sq("i3"), sq("i8"));
  assert.equal(C.inCheck(nb, "b"), false, "例子確實沒將軍"); assert.equal(C.legal(nb, "b").length, 0, "例子確實黑方無棋可走");
  assert.equal(st.ok, true, "困斃要算答對"); assert.equal(st.stale, true);
  const mt = o.stqJudge(T, B, sq("i3"), sq("d3"), 0);
  assert.equal(mt.ok, true); assert.ok(!mt.stale, "將死不標 stale");
});

test("〔行為〕任務 4、5 每一題每一個合法著法：答對＝走完黑方無棋可走（將死或困斃）；困斃都標 stale；其餘照舊分 escape／noCheck；提示仍是將死", () => {
  const o = load(); let stale = 0, mate = 0;
  for (const T of o.STQ_T.filter(T => T.k === "mate")) for (const f of T.ps) {
    const B = C.parseFen(f);
    for (const [a, b] of C.legal(B, "r")) {
      const nb = C.make(B, a, b), ck = C.inCheck(nb, "b"), none = C.legal(nb, "b").length === 0, j = o.stqJudge(T, B, a, b, 0);
      assert.equal(j.ok, none, f + " " + C.notate(B, a, b));
      if (none && !ck) { stale++; assert.equal(j.stale, true) } else if (none) { mate++; assert.ok(!j.stale) }
      else assert.equal(j.why, ck ? "escape" : "noCheck");
    }
    const h = o.stqHintMv(T, B, 0), hb = C.make(B, h[0], h[1]);
    assert.ok(C.inCheck(hb, "b") && C.legal(hb, "b").length === 0, f + " 提示要先給將死，不給困斃");
  }
  assert.ok(stale >= 3, "題目裡確實有困斃著法（" + stale + "）"); assert.ok(mate >= 3);
});

test("〔混合〕答對時困斃說「困斃也算贏」：STQ_TX.stale 有字、≤20 字，stqMove 用它；英文字典有翻", () => {
  const o = load();
  assert.equal(o.STQ_TX.stale, "黑方無棋可走，困斃也算贏"); assert.ok([...o.STQ_TX.stale].length <= 20);
  assert.ok(SRC.includes('stqSay(T.k==="mate"?(r.stale?STQ_TX.stale:STQ_TX.seal):STQ_TX.ok,"ok")'), "stqMove 答對時困斃換句");
  const R = i18n();
  assert.match(R.I18N_EN["黑方無棋可走，困斃也算贏"] || "", /stalemate/i);
  assert.equal(R.i18nText("黑方無棋可走，困斃也算贏"), R.I18N_EN["黑方無棋可走，困斃也算贏"]);
});
