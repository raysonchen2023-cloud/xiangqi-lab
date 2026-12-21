// 12/21 Android 正式候選 web-20261221-0453 模擬器三項發現的 3D 破圖（P0）：
//   首頁用「目前」畫風進過 3D，切「🖼 寫實」不重載，再開練功房新局，3D 棋盤沿對角線黑一半；車、將、砲的棋面也常黑半邊（兩種畫風都有）。
//   查到的原因：park3d.js 程式畫的貼圖（cv()：棋盤 boardTex、棋面 faceTex、木紋石紋等）用 GPU 加速畫布，上傳成 WebGL 貼圖時在 GPU 裡複製，
//   模擬器（WebView 133、-gpu host）偶爾只複製到一個三角形；畫布內容本身是好的（getImageData 讀回正常），把同一張貼圖再傳一次就恢復。
//   修法：cv() 第一次取 2d 時帶 willReadFrequently:true（C2D），改用 CPU 畫布，上傳走一般像素路徑，不經 GPU 複製；畫的內容不變。
// 驗法：不開瀏覽器。從 park3d.js 原始碼切出 C2D＋cv() 在 vm 跑（假畫布記下 getContext 的參數），一般路徑、黑洞巨盤分段畫（CVQ）路徑都要帶 willReadFrequently；
//   再確認棋盤、棋面、木紋都經過 cv()。最後一項是改壞驗證：拿掉任一路徑的 C2D、或改成 false，檢查要紅。
// 用法：node source/run-tests.js test-real-board-switch-1221.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const P3 = fs.readFileSync(path.join(SRC, "xiangqi-lab/src/park3d.js"), "utf8").replace(/\r\n/g, "\n");

/* 切出 C2D 常數＋cv()，在 vm 跑：回傳每次 getContext 的 [種類, 參數] */
function runCv(src, { queued }) {
  const a = src.indexOf("const C2D="), b = src.indexOf("\n  const noise=", a);
  assert.ok(a > 0 && b > a, "park3d 切不到 C2D＋cv()");
  const body = src.slice(a, b);
  assert.match(body, /function cv\(w,h,f\)\{/, "切出來的段落沒有 cv()");
  const calls = [], drawn = [];
  function Canvas() { this.width = 0; this.height = 0 }
  Canvas.prototype.getContext = function (kind, opt) { calls.push([kind, opt]); return { kind } };
  const ctx = vm.createContext({
    document: { createElement: t => { assert.equal(t, "canvas"); return new Canvas() } },
    HTMLCanvasElement: Canvas, T: { CanvasTexture: function (c) { this.image = c } }, srgb: t => t, ANI: 8,
    CVQ: queued ? [] : null, drawn });
  vm.runInContext(body + "\nvar __t=cv(64,32,(g,w,h)=>drawn.push([w,h]));" + (queued ? "CVQ.forEach(j=>j());" : ""), ctx);
  return { calls, drawn, tex: ctx.__t };
}
function check(src) {
  for (const queued of [false, true]) {
    const r = runCv(src, { queued });
    const tag = queued ? "黑洞巨盤分段畫（CVQ）" : "一般";
    assert.equal(JSON.stringify(r.drawn), "[[64,32]]", tag + "：畫的動作照樣跑一次");
    assert.ok(r.calls.length >= 1, tag + "：沒取 2d");
    const [kind, opt] = r.calls[0];
    assert.equal(kind, "2d", tag + "：第一次取的不是 2d");
    assert.ok(opt && opt.willReadFrequently === true, tag + "：第一次取 2d 沒帶 willReadFrequently:true（GPU 畫布上傳會黑半邊）");
    assert.equal(r.tex.image.width, 64, tag + "：貼圖用的是同一張畫布");
  }
  /* 棋盤、棋面、木紋都經過 cv()（不是自己另開畫布） */
  assert.match(src, /const boardTex=\(onReady,paint=drawBoard\)=>\{const t=MOB\?cv\(1040,1140,/, "棋盤貼圖 boardTex 沒走 cv()");
  assert.match(src, /faceCache\[key\]=cv\(FN,FN,/, "朝代棋面沒走 cv()");
  assert.match(src, /const plainFace=\(ch,red\)=>faceCache\[ch\]\|\|\(faceCache\[ch\]=cv\(FN,FN,/, "木棋棋面沒走 cv()");
  assert.match(src, /const TX=\(w,h,f,rx,ry\)=>\{const t=cv\(w,h,f\);/, "木紋 TX 沒走 cv()");
}

test("程式畫的貼圖（cv）第一次取 2d 帶 willReadFrequently:true：一般、黑洞巨盤分段畫兩條路徑；棋盤、棋面、木紋都走 cv", () => check(P3));
test("改壞驗證：拿掉一般路徑的 C2D、拿掉 CVQ 路徑的 C2D、改成 false，檢查都要紅", () => {
  const mut = (s, a, b) => { assert.ok(s.includes(a), "改壞點找不到：" + a); return s.split(a).join(b) };
  const cases = [
    ["一般路徑不帶 C2D", mut(P3, 'else f(c.getContext("2d",C2D),w,h);', 'else f(c.getContext("2d"),w,h);')],
    ["CVQ 路徑不帶 C2D", mut(P3, 'f(gc.call(c,"2d",C2D),w,h);', 'f(gc.call(c,"2d"),w,h);')],
    ["willReadFrequently 改成 false", mut(P3, "const C2D={willReadFrequently:true};", "const C2D={willReadFrequently:false};")],
    ["棋盤不走 cv（另開畫布）", mut(P3, "const t=MOB?cv(1040,1140,", "const t=MOB?cv2(1040,1140,")]];
  for (const [n, bad] of cases) { let msg = "";
    assert.throws(() => { try { check(bad) } catch (e) { msg = e.message; throw e } }, assert.AssertionError, "改壞後應該紅：" + n);
    console.log("改壞「" + n + "」→ 紅：" + msg.split("\n")[0].slice(0, 80)) }
});
