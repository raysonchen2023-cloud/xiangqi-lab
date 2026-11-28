// W70（11/22 W67 落點遮蔽掃描在黑洞第一戰正面抓到）：合法落點 43 號格被右下角按鈕列 .pzoom 的 ⇅ 蓋住。開發者選「要修：按鈕讓開棋盤」。
// 修法（park3d.js p3PzLift）：巨盤的按鈕列沿右邊往上，找第一個不蓋到任何棋格交叉點的高度；都會蓋到就挑蓋到最少的。
// 這裡用 vm 單獨跑 p3PzLift，配假的格點驗各種情況；再檢查巨盤有接上、場景關掉會停；最後做改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w70-pzoom-lift-1128.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const P3 = fs.readFileSync(path.join(__dirname, "../src/park3d.js"), "utf8").replace(/\r\n/g, "\n");
const BH = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07bh-blackhole.js"), "utf8").replace(/\r\n/g, "\n");
const grab = src => { const m = /\n  function p3PzLift\([^)]*\)\{[^\n]*\n[^\n]*return best\}\n/.exec(src); assert.ok(m, "park3d.js 要有 p3PzLift"); return m[0] };
const load = code => { const ctx = {}; vm.runInNewContext(code + "\nthis.f=p3PzLift;", ctx); return ctx.f };
// 375×812 手機直向；按鈕列 5 顆（34×5＋6×4＝194 高），右邊 8px：左 333、右 367
const H = 812, CH = 194, L = 333, R = 367, PAD = 14, STEP = 24, TOP = 60;
const covered = (b, pts) => pts.filter(p => p.x >= L - PAD && p.x <= R + PAD && p.y >= H - b - CH - PAD && p.y <= H - b + PAD).length;
test("沒蓋到任何格點：照舊貼底 8px", () => {
  const f = load(grab(P3));
  assert.equal(f(H, CH, L, R, [{ x: 100, y: 700 }, { x: 300, y: 790 }], PAD, STEP, TOP), 8);
  assert.equal(f(H, CH, L, R, [], PAD, STEP, TOP), 8);
});
test("W70 的情況：右下有一個格點（約 374,687）→ 往上讓到不蓋住", () => {
  const f = load(grab(P3)), pts = [{ x: 360, y: 687 }, { x: 200, y: 687 }];
  const b = f(H, CH, L, R, pts, PAD, STEP, TOP);
  assert.ok(b > 8, "要往上移");
  assert.equal(covered(b, pts), 0, "移完不蓋任何格點");
  assert.equal(covered(b - STEP, pts), b - STEP >= 8 ? covered(b - STEP, pts) : 0);
  assert.ok(covered(b - STEP, pts) > 0, "挑的是最低的那個不蓋住的高度");
});
test("右邊一整排都有格點：挑蓋到最少的，不會跑出畫面上方", () => {
  const f = load(grab(P3)), pts = [];
  for (let y = 80; y <= 800; y += 72) pts.push({ x: 350, y });
  pts.push({ x: 350, y: 760 }, { x: 350, y: 780 });
  const b = f(H, CH, L, R, pts, PAD, STEP, TOP);
  assert.ok(H - b - CH >= TOP, "上緣要留給右上角工具列");
  let min = Infinity; for (let x = 8; H - x - CH >= TOP; x += STEP) min = Math.min(min, covered(x, pts));
  assert.equal(covered(b, pts), min, "蓋到最少");
  assert.ok(covered(b, pts) < covered(8, pts));
});
test("畫面太矮放不下：照舊貼底", () => {
  const f = load(grab(P3));
  assert.equal(f(240, CH, L, R, [{ x: 350, y: 200 }], PAD, STEP, TOP), 8);
});
test("〔原始碼〕巨盤才接上、每 400ms 重算、場景關掉就停", () => {
  assert.ok(P3.includes("if(GIANT){let pzB=8;const pzT=setInterval(()=>{if(stopped){clearInterval(pzT);return}"), "巨盤才啟動、stopped 時清掉計時器");
  assert.ok(P3.includes("const ex=Math.max(0,Math.round(r.bottom-zr.bottom)-pzB),b=p3PzLift(r.height-ex,zr.height,zr.left-r.left,zr.right-r.left,pts,14,24,60);if(b!==pzB){pzB=b;zb.style.bottom=b+\"px\";zb.style.setProperty(\"--pz-lift\",b+\"px\")}"), "用 p3PzLift 的結果改 bottom，同時設 --pz-lift；先扣掉別的樣式加的距離");
  assert.ok(!/className="pzoom";zb\.style\.cssText="[^"]*transition/.test(P3), "按鈕列不能有 transition（移動中量位置會量錯）");
  assert.ok(P3.includes("for(let i=0;i<90;i++){const q=screenOf(i)"), "90 個交叉點都要算");
});
test("改壞驗證：p3PzLift 一律回 8（不讓開），W70 的格點又會被蓋住", () => {
  const bad = P3.replace(grab(P3), "\n  function p3PzLift(){return 8}\n");
  assert.notEqual(bad, P3);
  const f = load("\n  function p3PzLift(){return 8}\n"), pts = [{ x: 360, y: 687 }];
  assert.ok(covered(f(H, CH, L, R, pts, PAD, STEP, TOP), pts) > 0, "壞版本會蓋住，代表上面的檢查抓得到");
});
test("〔原始碼〕黑洞滿版（07bh bhx-full）的 !important 改讀 --pz-lift，不再寫死 8px（W70 第一版就是被它蓋掉）", () => {
  assert.ok(BH.includes("body.bhx-full .view.fixed>#bbox .pzoom{right:calc(8px + ${R})!important;bottom:calc(var(--pz-lift,8px) + ${B})!important}"));
  assert.ok(!BH.includes("bottom:calc(8px + ${B})!important}"), "不能再寫死 8px＋安全區");
  const css = /body\.bhx-full[^`]*`/.exec(BH); assert.ok(css && !/\.pzoom\{[^}]*bottom:[^}]*\}/.test(css[0].replace(/bottom:calc\(var\(--pz-lift,8px\) \+ \$\{B\}\)!important/, "")), "滿版樣式裡不能有別條寫死 .pzoom bottom 的規則");
});
test("黑洞滿版底下多了安全區 ex：用 H−ex 算，實際位置（b＋ex）不蓋格點", () => {
  const f = load(grab(P3)), EX = 34, pts = [{ x: 360, y: 687 }];
  const b = f(H - EX, CH, L, R, pts, PAD, STEP, TOP);
  assert.equal(covered(b + EX, pts), 0, "加上安全區後的實際位置不蓋 687 那格");
  assert.ok(H - (b + EX) - CH >= TOP, "上緣照樣留給工具列");
});
