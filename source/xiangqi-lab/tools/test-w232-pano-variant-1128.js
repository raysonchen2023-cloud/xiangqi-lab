// W232（11/28 iMac Claude 2 驗收 iOS 建置號 3 時發現）：夜裡 iPad 先橫向開首頁、再轉直向，左右長卷變成白天的 home_classic_pano_l／r，
// 中間卻是冬夜 home_classic_winter_night。原因：07z 開頁時用 l1610 橫版就把 wv 設成空的，傳給 07hmp hmpInit 記成 P._hmpWv；
// 轉直向時 hmpSet 用這個空值，hmpVar 退回 classic（白天）。修法（07hmp）：hmpWvOf(P) 記下的是空的就當場向 07w7 sw7HomeWx 取真正的變體。
// 這裡用 vm 跑真的 07hmp 純計算：重現空變體退回 classic；hmpWvOf 會補上冬夜；hmpSet 用它；改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w232-pano-variant-1128.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const H = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07hmp-pano.js"), "utf8").replace(/\r\n/g, "\n");
function load(src, sw7) {
  const c = { hbIsCl: () => true, sw7HomeWx: sw7 }; vm.createContext(c);
  const pick = re => { const m = re.exec(src); assert.ok(m, "07hmp 找不到：" + re); return m[0] };
  vm.runInContext([pick(/const HMP_ON=[^;]*;/), pick(/const HMP_PANO=\{[^}]*\};/), pick(/const HMP_BAD=[^;]*;/), pick(/function hmpVar\(hk,wv,cl\)\{[^\n]*\}/), pick(/function hmpWvOf\(P\)\{[^\n]*\}/)].join("\n") + ";this.hmpVar=hmpVar;this.hmpWvOf=hmpWvOf", c);
  return c;
}
test("重現：長卷記成空變體＝退回 classic（白天）；冬夜變體才會挑冬夜長卷", () => {
  const { hmpVar } = load(H, () => "classic_winter_night");
  assert.equal(hmpVar("", "", true), "classic", "空變體退回 classic：W232 的現象");
  assert.equal(hmpVar("", "classic_winter_night", true), "classic_winter_night");
  assert.equal(hmpVar("l1610", "classic_winter_night", true), "", "橫向照舊不開長卷");
});
test("hmpWvOf：橫向開頁記成空的，轉直向時當場取冬夜；已記住的變體照舊用", () => {
  const { hmpVar, hmpWvOf } = load(H, () => "classic_winter_night");
  assert.equal(hmpWvOf({ _hmpWv: "" }), "classic_winter_night", "空的要補上 07w7 的變體");
  assert.equal(hmpVar("", hmpWvOf({ _hmpWv: "" }), true), "classic_winter_night", "轉直向挑到冬夜長卷，不是白天");
  assert.equal(hmpWvOf({ _hmpWv: "classic_spring" }), "classic_spring", "已記住的照舊");
  const { hmpWvOf: noSw } = load(H, undefined);
  assert.equal(noSw({ _hmpWv: "" }), "", "07w7 沒載入時照舊回空（退回 classic）不出錯");
});
test("〔原始碼〕hmpSet 用 hmpWvOf(P) 挑長卷", () => {
  assert.ok(H.includes('const v=hmpVar(k,hmpWvOf(P),cl);if(v===(P.dataset.hmp||""))return;'));
  assert.ok(!H.includes("hmpVar(k,P._hmpWv,cl)"), "不能再直接用記下的 _hmpWv（橫向開頁時是空的）");
});
test("改壞驗證：hmpWvOf 不補值（只回 _hmpWv），轉直向又會挑到白天", () => {
  const bad = H.replace(/function hmpWvOf\(P\)\{[^\n]*\}/, 'function hmpWvOf(P){return P&&P._hmpWv||""}');
  assert.notEqual(bad, H);
  const { hmpVar, hmpWvOf } = load(bad, () => "classic_winter_night");
  assert.equal(hmpVar("", hmpWvOf({ _hmpWv: "" }), true), "classic", "壞版本會退回白天，代表上面的檢查抓得到");
});
