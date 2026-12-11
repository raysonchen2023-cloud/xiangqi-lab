// 12/11 開發者回報「對方認輸 畫面卻出現絕殺」：線上對戰的認輸、超時、離線也借 killFx 動畫（09b-preload 意見回饋 323），
// 大字卻一律寫「絕殺」。改成：將死、困斃照舊；其他結束原因由 09b 傳 o.word＝「獲勝」（自己贏、旁觀）或「落敗」，原因留在下面的小字。
// 用 vm 實跑 00-util.js 決定大字那一行、09b-preload.js 組 killFx 參數那一段，不開瀏覽器。
// 改壞驗證：09b 不傳 word（換回舊寫法）→ ① 紅；00-util 不認 o.word → ① ② 紅；英文字典拿掉 → ③ 紅。
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "../../xiangqi-db/m");
const rd = (f) => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const U = rd("00-util.js"), P = rd("09b-preload.js"), I = rd("07i18n.js");

/* 00-util.js killFx 決定大字、要不要用「絕殺」書法字形的那兩句 */
function wordOf(o, why) {
  const a = U.indexOf("const pick=kxPick,G=KILL_GLY,word="), b = U.indexOf("\n", U.indexOf("\n", a) + 1);
  assert.ok(a > 0 && b > a, "00-util.js 找不到 killFx 決定大字那一行");
  const c = { o, why, kxPick: (x) => x, KILL_GLY: { kill: "KILLGLY", hong: "H", hei: "K" } };
  vm.createContext(c);
  vm.runInContext(U.slice(a, b) + ";this.r={word,kg};", c);
  return c.r;
}
/* 09b-preload.js 線上對戰結束時組給 killFx 的參數 */
function optsOf(why, win, mine) {
  const a = P.indexOf("const mate=/將死|困斃/.test(st.result.why");
  const b = P.indexOf("try{killFx(bd.svg,win,st.result.why,k,isFlip(),", a);
  assert.ok(a > 0 && b > a, "09b-preload.js 找不到線上對戰組 killFx 參數那一段");
  const e = P.indexOf(")}catch", b);
  const call = P.slice(b + 4, e + 1).replace(/^killFx\(/, "args(");
  const c = { st: { result: { why } }, win, mine, w: "r", k: 4, bd: { svg: 1 }, isFlip: () => false, args: (...x) => x[5] };
  vm.createContext(c);
  vm.runInContext(P.slice(a, b) + ";this.o=" + call + ";", c);
  return c.o;
}

test("① 線上對戰：對方認輸、超時、離線，大字不寫絕殺", () => {
  for (const why of ["黑方認輸", "黑方超時", "黑方離線，判紅方勝", "黑方斷線太久"]) {
    for (const [win, mine] of [[true, "r"], [false, "b"], [true, null]]) {
      const o = optsOf(why, win, mine), r = wordOf(o, why);
      assert.notEqual(r.word, "絕殺", `${why}（${mine || "旁觀"}）大字還是絕殺`);
      assert.equal(r.kg, null, `${why} 還在用「絕殺」書法字形`);
      assert.equal(r.word, win ? "獲勝" : "落敗");
      assert.match(o.cap, /認輸|超時|離線|斷線/, `${why} 小字要寫原因`);
    }
  }
  assert.equal(optsOf("黑方認輸", true, "r").cap, "對方認輸・你贏了！");
  assert.equal(optsOf("紅方認輸", false, "r").cap, "你認輸");
});

test("② 將死、困斃照舊", () => {
  const m = optsOf("紅方將死黑方", true, "r");
  assert.equal(m.word, undefined, "將死不該帶 word");
  assert.equal(wordOf(m, "紅方將死黑方").word, "絕殺");
  assert.equal(wordOf(m, "紅方將死黑方").kg, "KILLGLY");
  assert.equal(wordOf(optsOf("黑方困斃", true, "r"), "黑方困斃").word, "困斃");
  /* 挑戰電腦（08b、01-board）不傳 o.word，只在將死、困斃播：大字照舊 */
  assert.equal(wordOf({ side: "r" }, "將死").word, "絕殺");
});

test("③ 英文介面：獲勝、落敗有翻譯", () => {
  assert.ok(I.includes('"獲勝":"Victory"'), "07i18n 少了 獲勝");
  assert.ok(I.includes('"落敗":"Defeat"'), "07i18n 少了 落敗");
});
