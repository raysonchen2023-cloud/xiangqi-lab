// W257（開發者 11/29 iPhone 回報「車輪戰這邊會寫上南京到北京的距離，這樣不對吧」）：
// 車輪戰在江南棋館（park3d opt.era＝明朝、opt.indoor＝室內），室內拉遠不浮出朝代大地圖，可是「拉遠看地圖」那套提示照樣跑：
// ③ 剛進場右下「－」發亮＋紙條「南京到北京有多遠？」、① 電腦想棋「到天上看看天下大勢」、② 下完「圓石台底下好像畫著什麼」、拉遠蓋朱印「原來我們在這裡・南京」。
// 修法：室內一開始就把 MH.seen 當成 true（不寫 m_mapSeen），整套都不跑。
// 不開瀏覽器：取出 park3d.js 從 MH_CITY 到 mhTick 結束那段，在 vm 裡給假的場景變數跑真的 mhTick。用法 node --test xiangqi-lab/tools/test-w257-wheel-maphint-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const P = fs.readFileSync(path.join(__dirname, "../src/park3d.js"), "utf8").replace(/\r\n/g, "\n");
const a = P.indexOf("    const MH_CITY="), b = P.indexOf("/* 11/11 省電模式（評比第 2 輪");
const SEG = P.slice(a, b);

function scene(indoor, src) {
  const appended = [], ls = {}, fetched = [];
  const mkEl = () => ({ className: "", innerHTML: "", style: {}, classList: { add() { }, remove() { }, contains: () => false }, querySelector: () => null, append() { }, remove() { } });
  const ctx = vm.createContext({
    Math, Object, String, JSON, Array, Promise,
    opt: { indoor, era: "ming" }, EK: "ming", GIANT: false, selI: -1, checkRing: null, thinking: false, mood: null, lastKf: 0, stopped: false,
    FL: 0, ERAMAP_R: 118, cam: {}, T: { Vector3: function () { this.project = () => ({ x: 0, y: 0 }) } },
    el: { append: d => appended.push(d), querySelector: () => null, clientWidth: 400, clientHeight: 800 },
    document: { getElementById: () => null, createElement: mkEl, head: { append() { } }, querySelector: () => null },
    localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v } },
    fetch: (u) => { fetched.push(u); return new Promise(() => { }) },
    setTimeout: (f) => { f(); return 0 }, requestAnimationFrame: (f) => f(),
  });
  vm.runInContext(src || SEG, ctx);
  const run = (code) => vm.runInContext(code, ctx);
  return { run, tick: (dt) => run("mhTick(" + dt + ")"), appended, ls, fetched, cls: () => appended.map(d => d.className + "｜" + d.innerHTML) };
}

test("取得原始碼段落：MH_CITY、MH、mhTick 都在", () => {
  assert.ok(a > 0 && b > a, "找不到段落"); assert.match(SEG, /function mhTick\(dt\)/); assert.match(SEG, /ming:\[\["南京"\],\["北京"\]\]/);
});

test("對照組（真的園子，室外）：剛進跳「南京到北京有多遠？」、電腦想棋跳竹簡、拉遠蓋朱印並記下看過——證明這幾條路測試走得到", () => {
  const S = scene(false);
  assert.deepEqual(S.fetched, ["data/eramap/labels.json"], "室外沒看過地圖：要載地名");
  S.tick(0.1); assert.ok(S.cls().some(s => /mh-note/.test(s) && /南京到北京有多遠/.test(s)), "③ 紙條");
  S.run("mhClose();thinking=true"); for (let i = 0; i < 4; i++) S.tick(0.5); assert.ok(S.cls().some(s => /mh-top/.test(s) && /天下大勢/.test(s)), "① 電腦想棋");
  S.run("thinking=false;mhClose();lastKf=0.6"); S.tick(0.1); assert.match(S.ls.m_mapSeen || "", /"ming":1/, "拉遠：記下看過");
});

test("車輪戰（室內）：剛進、電腦想棋、下完、拉遠，什麼提示都不跳、不蓋朱印、不載地名、不寫 m_mapSeen", () => {
  const S = scene(true);
  assert.deepEqual(S.fetched, [], "室內不載地名");
  S.tick(0.1);
  S.run("thinking=true"); for (let i = 0; i < 4; i++) S.tick(0.5);
  S.run("thinking=false;mood='win'"); for (let i = 0; i < 4; i++) S.tick(0.5);
  S.run("lastKf=0.6"); S.tick(0.1);
  assert.deepEqual(S.cls(), [], "室內一個提示、朱印都不出現");
  assert.equal(S.ls.m_mapSeen, undefined, "不寫 m_mapSeen：到真的明朝園子照樣會提示");
});

test("改壞驗證：拿掉「室內當成看過」，車輪戰那一項就抓得到南京到北京的紙條", () => {
  const bad = SEG.replace("seen:opt.indoor?true:(", "seen:(");
  assert.notEqual(bad, SEG, "替換要真的有改到");
  const S = scene(true, bad); S.tick(0.1);
  assert.ok(S.cls().some(s => /南京到北京有多遠/.test(s)), "改壞後室內又會跳紙條");
});
