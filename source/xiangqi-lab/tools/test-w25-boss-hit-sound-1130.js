/* W25（P2；11/21 開發者 iPhone 實機回報「太虛星尊放招打到棋盤時沒有音效」，11/30 開發者再問「為何隕星碎的時候沒有發出我之前說的音效」）：
   bossfx3d.js 三招只有畫面，沒有聲音。改成：三招打到棋盤那一下（隕星落地、虛空鎖鎖上、星河震波）各叫一次 api.snd(k, 強度)，
   07bhf-bossfx.js 建特效時把 snd 接到 07bh 的 bhHitSnd（11/12 開發者要「氣勢非常強」合成的那個重擊聲，走「棋子音效」音量）。
   檢查：① 〔原始碼〕三招各自在震動畫面那一下叫 snd，強度照招式；② vm 跑 bossfx3d 的 snd：有 api.snd 才叫、丟例外不影響特效；
         ③ vm 跑 07bhf 交給 create 的 snd：叫到 bhHitSnd、強度照傳；沒有 bhHitSnd 也不出錯。
   用法 node --test xiangqi-lab/tools/test-w25-boss-hit-sound-1130.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const FX = fs.readFileSync(path.join(__dirname, "..", "src", "bossfx3d.js"), "utf8").replace(/\r\n/g, "\n");
const BF = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07bhf-bossfx.js"), "utf8").replace(/\r\n/g, "\n");

test("〔原始碼〕三招打到棋盤那一下各叫一次 snd：隕星落地（大招 1、一般 .75）、虛空鎖 .45、星河震 .9", () => {
  assert.match(FX, /shake\(o\.big \? 10 : 6\); snd\("meteor", o\.big \? 1 : \.75\);\n\s*mark\("隕星落地"\);/);
  assert.match(FX, /shake\(4\); snd\("lock", \.45\);/);
  assert.match(FX, /shake\(9\); snd\("river", \.9\);/);
  assert.equal((FX.match(/\bsnd\("(meteor|lock|river)"/g) || []).length, 3, "三招各一次，不多不少");
});

test("〔混合〕bossfx3d 的 snd：有 api.snd 才叫、參數照傳；api.snd 丟例外也不會讓特效中斷", () => {
  const a = FX.indexOf("function snd(k, v){"); assert.ok(a >= 0, "bossfx3d.js 要有 function snd(k, v)");
  const line = FX.slice(a, FX.indexOf("\n", a));
  const run = (api) => { const c = vm.createContext({ api }); vm.runInContext(line + "\nthis.snd=snd;", c); return c.snd };
  const got = []; run({ snd: (k, v) => got.push([k, v]) })("meteor", 1); assert.deepEqual(got, [["meteor", 1]]);
  assert.doesNotThrow(() => run({})("lock", .45), "沒給 api.snd 不出錯");
  assert.doesNotThrow(() => run({ snd: () => { throw new Error("x") } })("river", .9), "api.snd 丟例外被吞掉");
});

test("〔混合〕07bhf 交給 XQBossFx3D.create 的 snd 接到 bhHitSnd，強度照傳；沒有 bhHitSnd 也不出錯", () => {
  const m = BF.match(/snd:(\(k,v\)=>\{try\{if\(typeof bhHitSnd==="function"\)bhHitSnd\(v\)\}catch\(e\)\{\}\})/);
  assert.ok(m, "07bhf-bossfx.js 建特效時要給 snd，接到 bhHitSnd");
  assert.ok(BF.indexOf(m[0]) > BF.indexOf("XQBossFx3D.create({"), "snd 要在 create 的參數裡");
  const hit = []; const c = vm.createContext({ bhHitSnd: (s) => hit.push(s) }); const f = vm.runInContext("(" + m[1] + ")", c);
  f("meteor", .75); f("river", .9); assert.deepEqual(hit, [.75, .9]);
  const c2 = vm.createContext({}); assert.doesNotThrow(() => vm.runInContext("(" + m[1] + ")", c2)("lock", .45));
});
