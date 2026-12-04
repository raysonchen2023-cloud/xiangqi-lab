// W107-E（P3，12/05）：手機轉橫向時，酒肆（對戰分頁）等場景頁右半邊空白。
// 原因：07sw scwKind 要短邊 ≥ 600 才換 iPad 橫式圖，手機橫放照舊直式圖，07t3 r07Wide 走側欄（圖縮成左邊一欄、右邊只有幾顆入口鈕疊在模糊底上）。
// 修法：07sw 多一條 scwKindPh（手機橫放、場景頁有橫式圖就也用它，07fl xflHmw cover 填滿），scwPick／scwPre 改問它；scwKind 本身不改（船上主畫面照舊用它）；
// 07z4 書齋牆（studymap）開頁也照 scwKind（SCW_PH_NO），跟 mzScwSync 一致，手機橫放照舊原圖。
// 不開瀏覽器：純計算、量畫面都在 vm 跑真的 07sw（假的 #view）。用法 node source/run-tests.js test-w107e-phone-landscape-1205.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db", p), "utf8").replace(/\r\n/g, "\n");
const SRC = M("m/07sw-scenewide.js");
/* 假的畫面：vw×vh、頂欄 top 高（#view 的可用高＝vh−top） */
function load(vw, vh, top) {
  const V = { clientWidth: vw, clientHeight: vh - top, scrollTop: 0, getBoundingClientRect: () => ({ top, left: 0, width: vw, height: vh - top }) };
  const ctx = vm.createContext({ setTimeout: () => 0, clearTimeout: () => { }, requestAnimationFrame: () => 0, addEventListener: () => { }, isFinite, Math, Object, String,
    localStorage: { getItem: () => null }, getComputedStyle: () => ({ paddingBottom: "0", paddingLeft: "0", paddingRight: "0" }),
    document: { documentElement: { clientHeight: vh } }, innerHeight: vh });
  vm.runInContext(SRC, ctx);
  vm.runInContext("SCW_CDN=true", ctx);
  ctx.__V = V;
  return ctx;
}
const BT = "data/hubmap/battle_qin.webp?v=1";   // 秦・酒肆（對戰分頁）原圖
const run = (C, s) => vm.runInContext(s, C);

test("手機橫放（844×390、667×375、956×440）：場景頁換橫式圖；iPad 橫向照舊換", () => {
  for (const [vw, vh] of [[844, 390], [667, 375], [956, 440], [932, 430]]) {
    const C = load(vw, vh, 59), r = run(C, `scwPre(__V,${JSON.stringify(BT)})`);
    assert.equal(r.k, "l1610", `${vw}×${vh} 手機橫放要用橫式圖（不再走側欄、右半邊空白）`);
    assert.match(r.src, /hubmap\/battle_qin_l1610\.webp/, `${vw}×${vh} 載秦・酒肆的橫式圖`);
    assert.equal(run(C, `scwPick(__V,null,"hubmap/battle_qin")`), "l1610", "轉向時 scwSync 問的 scwPick 也一致");
  }
  const C = load(1180, 820, 86);
  assert.equal(run(C, `scwPre(__V,${JSON.stringify(BT)})`).k, "l1610", "iPad Air 11 橫向照舊");
});

test("手機直向、iPad 直向、太矮、接近正方形照舊原圖", () => {
  const cases = [[390, 844, 59, "手機直向"], [820, 1180, 86, "iPad 直向"], [844, 250, 59, "可用高不到 200（太矮）"], [560, 420, 59, "可用寬 ÷ 可用高不到 1.6"]];
  for (const [vw, vh, top, nm] of cases) {
    const C = load(vw, vh, top), r = run(C, `scwPre(__V,${JSON.stringify(BT)})`);
    assert.equal(r.k, "", nm); assert.equal(r.src, BT, nm + "：原圖網址不動");
  }
  const C = load(844, 390, 59);
  assert.equal(run(C, `scwPre(__V,"data/hubmap/battle_dawn_qin.webp")`).k, "", "沒有橫式圖條目的圖照舊原圖（側欄）");
});

test("scwKindPh 純計算：門檻與開關；scwKind 本身不變（手機橫放照舊回原圖，船上主畫面、書齋牆用它）", () => {
  const C = load(844, 390, 59), [kind, ph] = run(C, "[scwKind,scwKindPh]");
  assert.equal(kind(844, 331, 844, 390), "", "scwKind 手機橫放照舊");
  assert.equal(ph(844, 331, 844, 390), "l1610");
  assert.equal(ph(1180, 734, 1180, 820), "l1610", "iPad 橫向（scwKind 那條）");
  assert.equal(ph(390, 785, 390, 844), "");
  assert.equal(ph(844, 199, 844, 258), "", "可用高 199");
  assert.equal(ph(844, 200, 844, 259), "l1610", "可用高 200 剛好");
  assert.equal(ph(480, 300, 480, 340), "l1610", "寬÷高剛好 1.6（審查 #541 第 2 點：邊界）"); assert.equal(ph(479, 300, 479, 340), "", "寬÷高差一點不到 1.6");
  assert.equal(ph(0, 331, 844, 390), "");
  run(C, "SCW_PH=false");
  assert.equal(run(C, "scwKindPh(844,331,844,390)"), "", "開關關掉＝照舊側欄");
  const C2 = load(844, 390, 59);
  assert.equal(run(C2, `scwPick(__V,null,"hubmap/battle_qin",1)`), "", "noPh 手機橫放照舊原圖");
  run(C2, `SCW["studymap/study_day"]={ready:true,f:"studymap/study_day_l1610",w:2560,h:1600,S:{}}`);   // 書齋牆條目在 07z4（MZ_L），這裡只載 07sw，照同樣格式登記一條
  assert.ok(run(C2, `!!scwEntry("studymap/study_day")`), "書齋牆有橫式圖條目（不然下面這項測不到東西）");
  assert.equal(run(C2, `scwPre(__V,"data/studymap/study_day.webp?v=1").k`), "", "書齋牆（studymap）手機橫放開頁照舊原圖，跟 07z4 mzScwSync（scwKind）一致");
});

