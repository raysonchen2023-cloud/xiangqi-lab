/* 11/30 開發者 iPhone 實機（星門圍城・序章 A3，3D）：輸了之後「再打一次」，新局的帥不見（體力條還在，3D 棋子沒畫）。
   重現（預覽站實跑）：將死時 park3d mateFx 把帥從頭往下消融，約十幾秒後才藏起來（hide）並記下「藏的時候的盤面」；結果卡先跳出來，
   玩家在消融播完前就按「再打一次」→ 新局畫好、帥看得到 → 舊的消融播完，hide 把新局的帥藏起來，還把新局開局記成藏的盤面，第一步之前都不放回來。
   修法：mateFx 開始時記下這一盤（CAPKEY＝gid｜開局），播放中、收尾 hide、減少動態那一條，換了一盤就把帥還原（visible、縮放）、不記 MATED。
   檢查：〔原始碼〕三個地方都看 stale()；〔混合〕用 vm 跑抽出來的 stale／back／hide 邏輯：同一盤照舊藏、換盤就還原不藏。
   用法 node --test xiangqi-lab/tools/test-mate-retry-king-1130.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "src", "park3d.js"), "utf8").replace(/\r\n/g, "\n");
const a = SRC.indexOf("const mateFx=o=>{"), MF = SRC.slice(a, SRC.indexOf("\n    const ", a + 20) > 0 ? a + 12000 : a + 12000);

test("〔原始碼〕mateFx 記下開始時是哪一盤；逐格消融、hide、減少動態三處換盤都還原、不藏", () => {
  assert.ok(a > 0, "park3d.js 要有 mateFx");
  assert.match(MF, /const gk=CAPKEY,stale=\(\)=>CAPKEY!==gk,back=\(\)=>\{g\.visible=true;g\.scale\.setScalar\(s0\)\};/);
  assert.match(MF, /const hide=\(\)=>\{if\(stale\(\)\)\{back\(\);return\}/, "hide 換盤就還原、不記 MATED");
  assert.match(MF, /if\(stale\(\)\)\{if\(!g\.visible\|\|g\.scale\.y!==s0\)back\(\)\}else if\(s>=d0&&g\.visible\)/, "逐格消融換盤就停");
  assert.match(MF, /if\(RDM\)\{anims\.push\(\{t:0,d:\.9,rt:1,f:p=>\{if\(stale\(\)\)back\(\);else g\.scale\.set/, "減少動態那一條也一樣");
});

test("〔混合〕同一盤：消融完藏起來、記 MATED；播到一半換了一盤：帥還原、不藏、不記 MATED", () => {
  const i = MF.indexOf("const gk=CAPKEY"), j = MF.indexOf("snd(\"start\")", i); assert.ok(i > 0 && j > i);
  const body = MF.slice(i, j);   /* gk／stale／back／hide 這一段 */
  const run = (changeGame) => {
    const g = { visible: true, scale: { y: .2, setScalar(v) { this.y = v } } };
    const c = vm.createContext({ CAPKEY: "cpu:A|start", g, s0: 1, kx: 0, kz: 0, TOP: 0, GFOC: null, MATED: null, LBK: "B1",
      gntFx: (o) => o, T: { Object3D: function () { this.position = { set() { } } } } });
    vm.runInContext(body + "\nthis.hide=hide;", c);
    if (changeGame) { c.CAPKEY = "cpu:B|start"; c.LBK = "B2" }
    c.hide();
    return { vis: g.visible, sy: g.scale.y, mated: c.MATED };
  };
  const same = run(false); assert.equal(same.vis, false, "同一盤：藏起來"); assert.ok(same.mated && same.mated.k === "B1", "同一盤：記 MATED");
  const other = run(true); assert.equal(other.vis, true, "換盤：帥看得到"); assert.equal(other.sy, 1, "換盤：縮放還原"); assert.equal(other.mated, null, "換盤：不記 MATED");
});
