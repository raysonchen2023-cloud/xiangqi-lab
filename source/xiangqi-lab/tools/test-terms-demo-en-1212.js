// 12/12 W346 術語示範英文（象棋規則 › 術語，m/03-home-quiz.js）：英文介面的示範說明、開局著法不夾中文。
//   ① terms.json 每個有示範（sh）的術語都有英文說明，不含中日韓字元；對照表沒有多出 terms.json 沒有的術語（vm 實跑 rulesTermShEn）
//   ② 對照表沒有的術語退回不帶中文的通用句，不顯示中文
//   ③ 示範著法、開局著法轉成遊戲英文記譜（炮二平五→C2.5，vm 實跑 rulesTermMv＋07i18n 的 i18nMove）；每個開局的每一步都轉得了
//   ④〔原始碼〕示範三種文字（還沒看、看了、不能走）英文分支不寫中文；中文介面去掉資料裡重複的著法前綴（巡河炮、騎河炮）
// 用法：node source/run-tests.js test-terms-demo-en-1212.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const QZ = rd("xiangqi-db/m/03-home-quiz.js"), I18N = rd("xiangqi-db/m/07i18n.js");
const D = JSON.parse(rd("xiangqi-lab/site/data/terms.json"));
const CJK = /[⺀-鿿豈-﫿＀-￯]/;

/* 07i18n 的 i18nMove 那一段（數字表、棋子表、記譜轉換）＋ 03-home-quiz 的 RULES_TERM_SH_EN 到 rulesTermMv，放進沙盒跑 */
function cut(src, from, toFn) {
  const a = src.indexOf(from), z0 = src.indexOf(toFn, a), z = src.indexOf("\n", z0);
  assert.ok(a >= 0 && z0 > a && z > z0, "找不到 " + from + " 到 " + toFn);
  return src.slice(a, z);
}
function load() {
  const c = {};
  vm.createContext(c);
  for (const k of ["const I18N_NUM=", "const I18N_PL=", "const I18N_PN="]) {
    const a = I18N.indexOf(k);
    assert.ok(a >= 0, "07i18n 找不到 " + k);
    vm.runInContext(I18N.slice(a, I18N.indexOf("\n", a)), c);
  }
  vm.runInContext(cut(I18N, "function i18nCnNum(", "function i18nWxf(") + ";this.i18nWxf=i18nWxf;", c);
  vm.runInContext(cut(QZ, "const RULES_TERM_SH_EN=", "function rulesTermMv(") + ";this.R={SH:RULES_TERM_SH_EN,sh:rulesTermShEn,mv:rulesTermMv};", c);
  return c.R;
}

test("① 每個有示範的術語都有英文說明，不夾中文，對照表沒有多出來的術語", () => {
  const R = load(), sh = D.items.filter((t) => t.sh);
  assert.ok(sh.length >= 30, "有示範的術語太少（" + sh.length + "），資料可能讀錯");
  for (const t of sh) {
    assert.ok(R.SH[t.n], t.n + " 沒有英文示範說明");
    const m = R.sh(t, t.sh);
    assert.ok(!CJK.test(m), t.n + " 的英文示範說明夾中文：" + m);
    assert.ok(m.length > 20, t.n + " 的英文示範說明太短：" + m);
  }
  const names = new Set(sh.map((t) => t.n));
  for (const k of Object.keys(R.SH)) assert.ok(names.has(k), "對照表多出 terms.json 沒有示範的術語：" + k);
});

test("② 對照表沒有的術語退回不帶中文的通用句", () => {
  const R = load();
  for (const S of [{ illegal: false, msg: "中文說明" }, { illegal: true, msg: "中文說明" }]) {
    const m = R.sh({ n: "還沒翻的新術語" }, S);
    assert.ok(m && !CJK.test(m), "退回的說法夾中文：" + m);
  }
});

test("③ 示範著法、開局著法都轉成遊戲英文記譜", () => {
  const R = load();
  assert.equal(R.mv("炮二平五"), "C2.5");
  assert.equal(R.mv("馬8進7"), "H8+7");
  assert.equal(R.mv("不是記譜"), "不是記譜", "轉不了要照原樣");
  let n = 0;
  for (const t of D.items) {
    if (t.sh && t.sh.cn) { const w = R.mv(t.sh.cn); assert.ok(!CJK.test(w), t.n + " 的示範著法沒轉成英文：" + t.sh.cn + "→" + w); n++; }
    if (t.op) for (const c of t.op.cn) { const w = R.mv(c); assert.ok(!CJK.test(w), t.n + " 的開局著法沒轉成英文：" + c + "→" + w); n++; }
  }
  assert.ok(n >= 40, "轉換的著法太少（" + n + "）");
});

test("④〔原始碼〕示範文字英文分支不寫中文；中文介面去掉重複的著法前綴", () => {
  const a = QZ.indexOf("else if(t.sh){"), z = QZ.indexOf("else{let n=0", a);
  assert.ok(a > 0 && z > a, "找不到示範那一段");
  const seg = QZ.slice(a, z);
  let k = 0;
  for (const m of seg.matchAll(/EN\?("[^"]*"|`[^`]*`|[A-Za-z_]+\([^)]*\))/g)) { assert.ok(!CJK.test(m[1]), "英文分支夾中文：" + m[1]); k++; }
  assert.ok(k >= 4, "英文分支太少（" + k + "），寫法可能改了");
  assert.match(seg, /const msg=EN\?rulesTermShEn\(t,S\):/, "說明文字要依介面語言挑");
  assert.match(seg, /S\.msg\.startsWith\(S\.cn\+"："\)\?S\.msg\.slice\(S\.cn\.length\+1\)/, "中文介面要去掉重複的著法前綴");
  assert.doesNotMatch(seg, /cap\.textContent=[^;]*S\.msg/, "顯示要用處理過的 msg，不能直接用 S.msg");
  assert.match(QZ, /\$\{esc\(EN\?rulesTermMv\(c\):c\)\}/, "開局著法英文介面要轉記譜");
});
