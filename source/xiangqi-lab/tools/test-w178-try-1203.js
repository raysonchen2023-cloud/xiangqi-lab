// W178（開發者 12/2 選單）：一盞茶、每日同題解題頁的「🔭 試走 3 步」
//   規格：每次扣 5 修為、每題 2 次；只扣這一級多出來的部分、不掉級；用過算用了提示、不給完美；只在一盞茶和每日同題解題頁。
//   ① xpSpend（m/07-legend.js）在 vm 實跑：本級餘額夠才扣、等級不變；不夠就不扣、回 false；不經 addXP（不分給夥伴、不送每日 +20）
//   ② 07c-canju.js：CJ_TRY 是 5 修為、2 次、3 步；只有一盞茶（cjRun）和每日同題（DQ.RK）有按鈕
//   ③ 試走開始前先檢查次數和修為，扣到才記次數；用過就算用了提示（R.hintUsed、那一步 sx.h），完美的條件本來就排除用了提示
//   ④ 試走另外問 /an/engine，不讀題目的解答樹，也不寫解題進度 R.path；試走中點棋盤只走試走的局面
//   ⑤ 每日同題：那一步記了提示就是 🟦（dqSq 在 vm 實跑）
//   ⑥ 新字串（含帶數字的句子）翻得出英文
// 用法：node source/run-tests.js test-w178-try-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const LEG = rd("07-legend.js"), CJ = rd("07c-canju.js"), DQF = rd("07dq-daily.js"), I18 = rd("07i18n.js");
const fnBody = (src, head) => { const a = src.indexOf(head); assert.ok(a >= 0, "找得到 " + head); const b = src.indexOf("\n  function ", a + head.length); return src.slice(a, b > 0 ? b : a + 3000) };

/* ① 切出 XP_TITLES／xpNeed／xpInfo 和 xpSpend，在 vm 裡跑 */
function xpVm(xp0) {
  const a = LEG.indexOf("const XP_TITLES="), b = LEG.indexOf("\nfunction xpChip", a), c = LEG.indexOf("function xpSpend("), d = LEG.indexOf("\n", c);
  assert.ok(a >= 0 && b > a && c > 0 && d > c, "找得到 xpInfo、xpSpend");
  const st = { xp: xp0 }, calls = [];
  const ctx = { store: { get: (k, v) => (k in st ? st[k] : v), set: (k, v) => { st[k] = v } }, ptyOnXp: n => calls.push(n), Math };
  vm.createContext(ctx);
  vm.runInContext(LEG.slice(a, b) + "\n" + LEG.slice(c, d) + "\n;this.X={xpInfo,xpSpend}", ctx);
  return { ...ctx.X, st, calls };
}

test("① xpSpend：本級餘額夠才扣、等級不變；不夠就不扣；不分給夥伴", () => {
  const V = xpVm(100), I0 = V.xpInfo();
  assert.equal(I0.L, 2); assert.equal(I0.rest, 20);
  assert.equal(V.xpSpend(5), true); assert.equal(V.st.xp, 95); assert.equal(V.xpInfo().L, 2, "等級不變");
  for (let i = 0; i < 3; i++) assert.equal(V.xpSpend(5), true);
  assert.equal(V.st.xp, 80); assert.equal(V.xpInfo().L, 2); assert.equal(V.xpInfo().rest, 0);
  assert.equal(V.xpSpend(5), false, "本級餘額 0：不扣"); assert.equal(V.st.xp, 80, "不會扣到掉級");
  const W = xpVm(83); assert.equal(W.xpSpend(5), false, "本級餘額 3 < 5"); assert.equal(W.st.xp, 83);
  assert.equal(W.xpSpend(0), false); assert.equal(W.xpSpend(-5), false, "負數不能拿來加修為"); assert.equal(W.st.xp, 83);
  const Z = xpVm(0); assert.equal(Z.xpSpend(5), false); assert.equal(Z.st.xp, 0);
  assert.deepEqual(V.calls, [], "扣修為不經 ptyOnXp");
  const body = LEG.slice(LEG.indexOf("function xpSpend("), LEG.indexOf("\n", LEG.indexOf("function xpSpend(")));
  assert.ok(!/addXP|ptyOnXp|xpDay/.test(body), "不經 addXP、不分給夥伴、不碰每日第一次 +20");
});

test("② CJ_TRY 是 5 修為、每題 2 次、3 步；只有一盞茶和每日同題有按鈕", () => {
  const m = /const CJ_TRY=\{cost:(\d+),max:(\d+),plies:(\d+),ms:(\d+)\};/.exec(CJ);
  assert.ok(m, "找得到 CJ_TRY");
  assert.deepEqual([+m[1], +m[2], +m[3]], [5, 2, 3]);
  assert.ok(CJ.includes('const TRY_OK=RK==="cjRun"||!!(XM&&typeof DQ!=="undefined"&&XM.rk===DQ.RK);'), "只有一盞茶（cjRun）和每日同題（DQ.RK）");
  assert.ok(/RK:"cjRunDQ"/.test(DQF), "每日同題的 RK 是 cjRunDQ");
  /* 其他用 CanjuPlay 的（珍品藏局、古法殘局、輿圖、教練作業、星槎…）RK 都不是這兩個 */
  assert.ok(CJ.includes('RK=XM?XM.rk||"cjRunX":Z?"cjRunZ":HS?"cjRunH":"cjRun"'), "藏局、古法殘局、其他 XM 的 RK 不同");
  assert.equal((CJ.match(/\["try","🔭"/g) || []).length, 1);
  assert.ok(/if\(TRY_OK&&node\)a\.push\(\["try","🔭"/.test(CJ), "按鈕只在 TRY_OK 時加");
});

test("③ 先檢查次數和修為，扣到才記次數；用過就算用了提示", () => {
  const g = fnBody(CJ, "function tryGo(){");
  const iMax = g.indexOf("(R.tryN|0)>=CJ_TRY.max"), iSpend = g.indexOf("if(!xpSpend(CJ_TRY.cost))return poor();"), iN = g.indexOf("R.tryN=(R.tryN|0)+1");
  assert.ok(iMax >= 0 && iSpend > iMax && iN > iSpend, "次數 → 扣修為 → 記次數");
  assert.ok(g.includes("xpInfo().rest<CJ_TRY.cost"), "按之前先看本級餘額");
  assert.ok(g.includes("R.hintUsed=true") && g.includes('cjSx(R,step,"h",1)') && g.includes("R.hm=Math.max(R.hm||0,1)"), "算用了提示，每日同題那一步記提示");
  assert.ok(g.includes("save()"), "次數存進解題進度（重開還在）");
  assert.ok(/const perfect=!R\.ans&&R\.mist===0&&!R\.hintUsed&&!R\.gift/.test(CJ), "完美的條件排除用了提示");
});

test("④ 試走另外問引擎、不讀解答樹、不寫 R.path；試走中點棋盤只走試走的局面", () => {
  const a = CJ.indexOf("function tryGo(){"), b = CJ.indexOf("  function tap(x){", a), T = CJ.slice(a, b);
  assert.ok(T.includes('api("/an/engine",{board:T.b,side:op,ms:CJ_TRY.ms,multipv:1})'), "問 /an/engine");
  assert.ok(!/P\.tree|node\.o|cjW\(|R\.path/.test(T), "試走不讀題目的解答樹，也不碰 R.path");
  assert.ok(/  function tap\(x\)\{if\(TR\)return tryTap\(x\);/.test(CJ), "試走中點棋盤交給 tryTap");
  assert.ok(T.includes("if(TR!==T||!here())return;"), "等引擎時結束試走或換頁：不再動棋盤");
  assert.ok(T.includes("if(T.n>=CJ_TRY.plies)return tryDone("), "走滿 3 步就結束");
});

test("⑤ 每日同題：那一步記了提示就是 🟦", () => {
  const a = DQF.indexOf("function dqSq("), b = DQF.indexOf("\nfunction ", a + 10);
  const ctx = { Math }; vm.createContext(ctx);
  vm.runInContext(DQF.slice(a, b) + "\n;this.f=dqSq", ctx);
  const R = { path: ["a", "b"], sx: {} }; R.sx[0] = { m: 0, h: 1 };
  assert.equal(ctx.f(R, 2)[0], "h", "試走那一步記成提示（🟦）");
  assert.ok(/EMO:\{g:"🟩",y:"🟨",h:"🟦"/.test(DQF));
});

test("⑥ 新字串翻得出英文（含帶數字的句子）", () => {
  const i = I18.indexOf("#I18N-PURE-BEGIN"), j = I18.indexOf("/* #I18N-PURE-END */"), ctx = {};
  vm.createContext(ctx);
  vm.runInContext(I18.slice(I18.indexOf("\n", i) + 1, j) + ";this.T=i18nText", ctx);
  const want = {
    "試走 3 步（−5 修為・剩 2 次）": "Try 3 moves (−5 XP, 2 left)",
    "這一題的試走用完了（每題 2 次）": "No trials left for this puzzle (2 per puzzle)",
    "🔭 試走：黑方走・第 3／3 步（不算進解題）": "🔭 Trial: Black to move · move 3/3 (doesn't count)",
    "🔭 試走結束（走了 3 步）": "🔭 Trial over (3 moves)",
    "結束試走、回到題目": "End trial, back to the puzzle"
  };
  for (const [k, v] of Object.entries(want)) assert.equal(ctx.T(k), v, k);
  for (const k of ["這一級的修為不到 5，還不能試走（不會扣到掉級）", "試走 3 步：扣 5 修為（這一題還能試 1 次）。從現在的局面自由走 3 步，看 Pikafish 怎麼應，不算進解題；用過這一題就算用了提示、不算完美。確定？", "🔭 Pikafish 在想…", "🔭 被將死了，試走結束"])
    assert.ok(ctx.T(k) && !/[㐀-鿿]/.test(ctx.T(k)), "翻得出：" + k);
});
