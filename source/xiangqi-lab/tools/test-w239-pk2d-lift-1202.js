// W239（11/29 Windows Claude 2 驗 #288 時量到）：黑洞第一戰正面 412×846，60 號格被左下「▦ 平面棋盤」（.pk2d）蓋住。
// 修法比照 W70：巨盤每 400ms 量一次，左下鈕蓋到格點就往上讓（park3d.js p3PkUp，設 --pk2d-up、鈕和提示加 .pk2d-up）；舊樣式不動，另加 .pk2d-up 覆寫規則。
// 這裡用 vm 跑真的 p3PzLift＋p3PkUp，配假的格點驗；再檢查掛點與樣式；最後做改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w239-pk2d-lift-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const P3 = rd("xiangqi-lab/src/park3d.js"), BH = rd("xiangqi-db/m/07bh-blackhole.js"), CSS = rd("xiangqi-db/m.css");
const grab = src => { const m = /\n  function p3PzLift\([^)]*\)\{[^\n]*\n[^\n]*return best\}\n(?:  \/\*[^\n]*\*\/\n)?  function p3PkUp\([^)]*\)\{[^\n]*\}\n/.exec(src); assert.ok(m, "park3d.js 要有 p3PzLift、p3PkUp"); return m[0] };
const load = code => { const c = {}; vm.runInNewContext(code + "\nthis.f=p3PkUp;", c); return c.f };
// 412×846 手機直向（黑洞滿版 bhx-full）；左下鈕約 81×38，左 10、離底 g0=10
const H = 846, KH = 38, KL = 10, KR = 91, G0 = 10, PAD = 14;
const covered = (up, pts) => pts.filter(p => p.x >= KL - PAD && p.x <= KR + PAD && p.y >= H - G0 - up - KH - PAD && p.y <= H - G0 - up + PAD).length;

test("沒蓋到格點：不用抬（回 0）", () => {
  const f = load(grab(P3));
  assert.equal(f(H, G0, KH, KL, KR, [{ x: 300, y: 820 }, { x: 103, y: 500 }]), 0);
});

test("60 號格在鈕上（103,829 這種位置）：往上抬到不蓋為止", () => {
  const f = load(grab(P3)), pts = [{ x: 60, y: 820 }, { x: 103, y: 760 }, { x: 103, y: 700 }];
  assert.ok(covered(0, pts) > 0, "前提：沒抬時有蓋到");
  const u = f(H, G0, KH, KL, KR, pts);
  assert.ok(u > 0, "要抬"); assert.equal(covered(u, pts), 0, "抬完不蓋任何格點");
});

test("離底距離不同（bh-full 56px）也照實際位置算", () => {
  const f = load(grab(P3)), pts = [{ x: 50, y: H - 56 - 20 }];
  const u = f(H, 56, KH, KL, KR, pts);
  assert.ok(u > 0);
  const top = H - 56 - u - KH, bot = H - 56 - u;
  assert.ok(!(pts[0].y >= top - PAD && pts[0].y <= bot + PAD), "抬完不蓋");
});

test("掛點：巨盤另開 400ms 迴圈呼叫 p3PkUp、設在父層的 --pk2d-up；收進 dock 或在上半部不動；關掉場景清掉變數", () => {
  assert.ok(P3.includes('if(GIANT){let pkU=0,pkH=null;') && P3.includes('const pkT=setInterval(()=>{if(stopped){clearInterval(pkT);'));
  assert.ok(P3.includes("u=p3PkUp(r.height,g0,kr.height,kr.left-r.left,kr.right-r.left,pts)"));
  assert.ok(P3.includes('pkH=k.parentElement;pkH.style.setProperty("--pk2d-up",u+"px")'));
  assert.ok(P3.includes('!x.closest(".pk-control-dock")') && P3.includes("kr.top+pkU>r.top+r.height/2"));
});

test("掛點：鈕和提示泡泡同步 .pk2d-up（要抬才加），關掉場景拿掉", () => {
  assert.ok(P3.includes('const pkC=on=>{if(pkH)for(const t of pkH.querySelectorAll(".pk2d,.pk2d-tip"))t.classList.toggle("pk2d-up",on)}'));
  assert.ok(P3.includes("pkC(pkU>0)}catch(e){}},400)") && P3.includes('if(pkH){pkC(false);pkH.style.removeProperty("--pk2d-up")}'));
});

test("樣式：舊規則不動，另加 .pk2d-up 覆寫規則（四處 bottom 都加 var(--pk2d-up)），選擇器比原規則更具體", () => {
  const V = " + var(--pk2d-up,0px)";
  assert.ok(CSS.includes("\n.pk2d.pk2d-up{bottom:calc(10px" + V + ")}\n") && CSS.includes("\n.pk2d-tip.pk2d-up{bottom:calc(58px" + V + ")}\n"));
  assert.ok(BH.includes("\nbody.bh-full .pk2d.pk2d-up{bottom:calc(56px" + V + ")!important}\n"));
  assert.ok(BH.includes("\nbody.bhx-full .view.fixed>#bbox .pk2d.pk2d-up{bottom:calc(10px + ${B}" + V + ")!important}"));
  assert.ok(BH.includes("\nbody.bhx-full .view.fixed>#bbox .pk2d-tip.pk2d-up{bottom:calc(58px + ${B}" + V + ")!important}\n"));
  /* 覆寫規則要排在原規則後面（同具體度時後者贏；這裡具體度本來就較高，排後面是雙保險） */
  assert.ok(CSS.indexOf(".pk2d.pk2d-up{") > CSS.indexOf("\n.pk2d{") && CSS.indexOf(".pk2d-tip.pk2d-up{") > CSS.indexOf("\n.pk2d-tip{"));
  assert.ok(BH.indexOf("body.bh-full .pk2d.pk2d-up{") > BH.indexOf("body.bh-full .pk2d{"));
  assert.ok(BH.indexOf("#bbox .pk2d.pk2d-up{") > BH.indexOf("#bbox .pk2d{") && BH.indexOf("#bbox .pk2d-tip.pk2d-up{") > BH.indexOf("#bbox .pk2d-tip{"));
  /* 舊規則一字不改（W121、W70 等舊測試逐字比對這幾行） */
  assert.ok(CSS.includes("\n.pk2d{position:absolute;left:calc(10px + env(safe-area-inset-left,0px));bottom:10px;"));
  assert.ok(BH.includes("body.bhx-full .view.fixed>#bbox .pk2d-tip{bottom:calc(58px + ${B})!important}"));
});

test("改壞驗證：少了 g0 換算，或忘了減 8，結果就錯", () => {
  const src = grab(P3), pts = [{ x: 60, y: 820 }, { x: 103, y: 760 }];
  const bad1 = src.replace("H-g0+8", "H"), bad2 = src.replace(",14,24,60)-8}", ",14,24,60)}");
  assert.notEqual(bad1, src); assert.notEqual(bad2, src);
  assert.equal(load(src)(H, G0, KH, KL, KR, []), 0);
  assert.notEqual(load(bad2)(H, G0, KH, KL, KR, []), 0, "忘了減 8：沒格點也抬 8px");
  const q = [{ x: 50, y: H - 56 - 20 }], u1 = load(bad1)(H, 56, KH, KL, KR, q);   /* bh-full 離底 56：少了換算會當成貼底，以為沒蓋到 */
  assert.ok(load(src)(H, 56, KH, KL, KR, q) > 0 && u1 === 0, "少了 g0 換算：該抬卻沒抬");
});
