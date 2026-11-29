/* 開發者 11/29 TestFlight 回報：玩到一半切到別的 App，再切回遊戲，背景音樂就沒聲音。
   原因：切回前景時 01-board.js 的 visibilitychange 沒有點選就呼叫 play()；iOS 常常回報成功（paused＝false、時間在走），
   可是音訊工作階段還沒重新啟用，其實沒聲音。點畫面時原本只在 paused 才重建播放器，所以一直救不回來。
   修法：從背景回來後的第一次點選，iPhone／iPad 一律丟掉舊播放器、在這次點選裡重建再播，從原本的位置接著播；其他平台照舊只在停著時重建。
   這支用 vm 跑 01-board.js 裡真正的那段點選監聽（從 const bgmRebuild 到監聽結尾），bgmSync 換成記錄呼叫。
   用法 node --test xiangqi-lab/tools/test-bgm-ios-resume-1129.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "01-board.js"), "utf8").replace(/\r\n/g, "\n");

function snippet(src) {
  const a = src.indexOf("const bgmRebuild=");
  assert.ok(a >= 0, "01-board.js 找不到 bgmRebuild");
  const end = "{passive:true,capture:true});", b = src.indexOf(end, a);
  assert.ok(b > a, "找不到點選監聽的結尾");
  return src.slice(a, b + end.length);
}
/* 跑一次：kind＝MY_KIND，a＝播放器狀態，wake＝是不是剛從背景回來；回 {rebuilt, synced, at} */
function tap(src, kind, a, wake) {
  const L = {}, calls = [];
  const old = a ? Object.assign({ removeAttribute() {}, load() {}, pause() { this.paused = true } }, a) : null;
  const c = { MY_KIND: kind, BGM: { a: old, wake }, store: { get: (k, d) => (k === "bgm" ? true : d) }, bgmSync: () => calls.push(1),
    document: { addEventListener: (t, f) => { (L[t] = L[t] || []).push(f) } } };
  vm.createContext(c); vm.runInContext(snippet(src), c);
  assert.ok(L.pointerdown && L.touchend, "pointerdown、touchend 都要掛");
  L.pointerdown[0]();
  return { rebuilt: c.BGM.a !== old, synced: calls.length > 0, at: c.BGM.at, wake: c.BGM.wake };
}

test("iPhone、iPad：切回來後第一次點選，播放器顯示在播也要重建，並記下原本的位置", () => {
  for (const k of ["iPhone", "iPad"]) {
    const r = tap(SRC, k, { paused: false, currentTime: 28.2 }, 1);
    assert.ok(r.rebuilt, k + "：顯示在播的舊播放器要丟掉重建");
    assert.ok(r.synced, k + "：要在這次點選裡呼叫 bgmSync 重新播");
    assert.equal(r.at, 28.2, k + "：要記下原本播到哪裡");
    assert.equal(r.wake, 0, k + "：點過之後清掉 wake");
  }
});

test("其他平台：在播就不重建（不多中斷一次）；停著才重建", () => {
  for (const k of ["Android", "電腦", "其他"]) {
    const r = tap(SRC, k, { paused: false, currentTime: 10 }, 1);
    assert.ok(!r.rebuilt, k + "：在播的播放器不該重建");
    const p = tap(SRC, k, { paused: true, currentTime: 10 }, 1);
    assert.ok(p.rebuilt && p.synced, k + "：停著的播放器照舊重建再播");
  }
});

test("沒從背景回來（wake＝0）的點選，iOS 也不重建", () => {
  const r = tap(SRC, "iPhone", { paused: false, currentTime: 5 }, 0);
  assert.ok(!r.rebuilt, "平常點畫面不該打斷音樂");
});

test("bgmSync 會把重建的播放器移到原本的位置（BGM.at）", () => {
  const a = SRC.indexOf("async function bgmSync("), b = SRC.indexOf("\n/*", a);
  const body = SRC.slice(a, b);
  assert.match(body, /if\(BGM\.at\)\{const at=BGM\.at,el=BGM\.a;BGM\.at=0;/, "bgmSync 要讀 BGM.at");
  assert.match(body, /el\.currentTime=at/, "要把 currentTime 設回原本的位置");
  assert.ok(body.indexOf("if(BGM.at)") < body.indexOf("BGM.a.src=u"), "要在設 src 之前掛好 loadedmetadata");
});
