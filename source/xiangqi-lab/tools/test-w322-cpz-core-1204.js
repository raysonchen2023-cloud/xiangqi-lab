/* W322（12/04）自訂殘局題 cpz-core：切出 m/10f-cpz.js 的純函式段，用真的 core.js（XQCore）實跑。
   鎖的事照規格第 7 節：網址來回一致、只收 v／f／n／s 四個欄位且各自白名單、正解要合法且最後一步讓守方無棋可走、
   題目文字只由固定字串和 n 組成、判對錯（正解不問電腦、別的殺法問電腦、殺不到或太慢算錯、電腦不能用只比對正解）、守方應法、出題前驗證。 */
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const C = require("../site/core.js");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "10f-cpz.js"), "utf8");
function core(src) {
  const a = src.indexOf("/* BEGIN cpz-core */"), b = src.indexOf("/* END cpz-core */");
  assert.ok(a >= 0 && b > a, "找不到 cpz-core 區段");
  const ctx = { btoa: s => Buffer.from(String(s), "binary").toString("base64"), atob: s => Buffer.from(String(s), "base64").toString("binary"), encodeURIComponent, decodeURIComponent };
  vm.createContext(ctx);
  vm.runInContext(src.slice(a, b) + ";this.X={cpzB64,cpzB64d,cpzEnc,cpzReplay,cpzParse,cpzMate,cpzJudge,cpzReply,cpzCheck,cpzTitle,CPZ_MAX};", ctx);
  return ctx.X;
}
const X = core(SRC);
const M1 = { fen: "4ka3/4a4/9/9/9/9/9/9/9/3K1R3 w", n: 1, sol: ["f0e0"] };            /* 紅先一步殺 */
const M2 = { fen: "CR1aka3/9/9/9/9/9/9/9/9/3K5 w", n: 2, sol: ["b9b7", "d9e8", "b7e7"] }; /* 紅先兩步殺 */
const q = o => X.cpzEnc(o);
const plain = o => o && { fen: o.fen, atk: o.atk, n: o.n, sol: [...o.sol] };

test("① 編碼、解碼來回一致；正解在網址裡看不出明碼", () => {
  for (const P of [M1, M2]) {
    const s = q(P);
    assert.deepEqual(plain(X.cpzParse(s, C)), { fen: P.fen, atk: "r", n: P.n, sol: P.sol });
    assert.ok(!s.includes(P.sol[0]), "正解要包一層 base64url：" + s);
    assert.match(s, /^v=1&f=[^&]+&n=[1-5]&s=[A-Za-z0-9_-]+$/);
  }
  /* 預驗（Windows Claude 2）：n 要跟正解的攻方步數一樣，網址把 n=1 改成 2 不能變成「2 步殺」 */
  assert.equal(X.cpzParse(q({ ...M2, n: 5 }), C), null, "n 比正解長要拒絕");
  assert.equal(X.cpzParse(q(M1).replace("n=1", "n=2"), C), null, "改網址的 n 要拒絕");
  assert.equal(X.cpzParse(q({ ...M2, n: 1 }), C), null, "n 比正解短要拒絕");
});

test("② 網址只收 v、f、n、s 四個欄位，各自白名單；不合格一律拒絕", () => {
  const ok = q(M2), bad = [
    ok + "&t=1", ok + "&n=2", ok.replace("v=1", "v=2"), ok.replace("n=2", "n=0"), ok.replace("n=2", "n=6"), ok.replace("n=2", "n=2x"),
    ok.replace(/s=[^&]+/, "s=" + X.cpzB64("b9b7.d9e8.b7e7<script>")), ok.replace(/s=[^&]+/, "s=a+b"), ok.replace(/s=[^&]+/, "s="),
    ok.replace(/f=[^&]+/, "f=" + encodeURIComponent("CR1aka3/9/9/9/9/9/9/9/9/3K5")), ok.replace(/f=[^&]+/, "f=%E0%A4%A"),
    ok.replace(/f=[^&]+/, "f=" + encodeURIComponent("CR1aka3/9/9/9/9/9/9/9/3K5 w")),
    "v=1", "", null, "x".repeat(X.CPZ_MAX + 1),
  ];
  for (const s of bad) assert.equal(X.cpzParse(s, C), null, "要拒絕：" + s);
  assert.equal(X.cpzParse(ok, C, () => ({ ok: false })), null, "額外局面檢查（fenChk）不過也拒絕");
  assert.ok(X.cpzParse(ok, C, () => ({ ok: true })));
});

test("③ 正解每一步要合法、最後一步讓守方無棋可走、攻方步數不超過 n", () => {
  const rej = [
    { ...M2, sol: ["b9b7", "d9e8", "b7b6"] },          /* 每步合法，但最後一步不是殺 */
    { ...M2, sol: ["b9b7", "d9e8"] },                  /* 偶數步：最後一步是守方 */
    { ...M2, sol: ["b9b7", "e9e8", "b7e7"] },          /* 守方走了不合法的一步 */
    { ...M2, n: 1 },                                    /* 兩步殺說成一步殺 */
    { ...M1, sol: ["f0f9"] },                           /* 一步但不是殺 */
  ];
  for (const P of rej) assert.equal(X.cpzParse(q(P), C), null, "要拒絕：" + P.sol.join("."));
});

test("④ 題目文字只由固定字串和 n 組成；黑先也對", () => {
  assert.equal(X.cpzTitle("r", 3), "🧩 朋友出的題・紅先 3 步殺");
  assert.equal(X.cpzTitle("b", 1), "🧩 朋友出的題・黑先 1 步殺");
  assert.equal(X.cpzTitle("<script>", "<b>"), "🧩 朋友出的題・紅先 NaN 步殺", "亂塞的值不會原樣出現");
  assert.ok(!/cpzTitle\([^)]*(\.fen|\.sol|o\.f|o\.s)/.test(SRC), "題目文字不能用到網址欄位");
});

test("⑤ 電腦結果換成攻方幾步殺：紅方視角的 mate，正＝紅殺", () => {
  assert.equal(X.cpzMate({ lines: [{ mate: 3 }] }, "r"), 3);
  assert.equal(X.cpzMate({ lines: [{ mate: -2 }] }, "b"), 2);
  assert.equal(X.cpzMate({ lines: [{ mate: -2 }] }, "r"), null, "反過來被殺不算");
  assert.equal(X.cpzMate({ lines: [{ mate: null, vr: 900 }] }, "r"), null);
  assert.equal(X.cpzMate({ lines: [] }, "r"), null);
  assert.equal(X.cpzMate(null, "r"), null);
});

test("⑥ 判對錯：正解不問電腦、別的殺法問電腦、太慢或殺不到算錯、電腦不能用只比對正解", () => {
  const J = o => X.cpzJudge({ n: 3, k: 0, atk: "r", ...o });
  assert.deepEqual({ ...J({ mated: true }) }, { ok: true, by: "mate" });
  assert.deepEqual({ ...J({ onSol: true }) }, { ok: true, by: "sol" }, "照正解走直接算對（eng 沒給也不要求問電腦）");
  assert.deepEqual({ ...J({}) }, { need: true }, "不在正解上又沒問過電腦 → 要先問");
  assert.deepEqual({ ...J({ eng: { lines: [{ mate: 2 }] } }) }, { ok: true, by: "eng", d: 2 }, "剩 2 步、電腦說 2 步殺 → 對");
  assert.deepEqual({ ...J({ eng: { lines: [{ mate: 3 }] } }) }, { ok: false, by: "eng", d: 3 }, "剩 2 步、電腦說 3 步殺 → 太慢");
  assert.deepEqual({ ...J({ eng: { lines: [{ mate: null }] } }) }, { ok: false, by: "eng", d: null });
  assert.deepEqual({ ...J({ k: 1, eng: { lines: [{ mate: 2 }] } }) }, { ok: false, by: "eng", d: 2 }, "已走 1 步、剩 1 步 → 2 步殺太慢（剩餘步數要扣掉已走的）");
  assert.deepEqual({ ...J({ k: 2, onSol: true }) }, { ok: false, by: "slow" }, "最後一步沒殺到就是錯，就算前面照正解");
  for (const e of [null, { dead: true }, { err: "引擎沒回應" }]) assert.equal(J({ eng: e }).by, "noeng");
});

test("⑦ 守方應法：在正解上照正解；不在正解上用電腦第 1 條；都不能用就走第一個合法著法", () => {
  const b1 = X.cpzReplay(C, M2.fen, ["b9b7"]).board;
  assert.equal(X.cpzReply({ onSol: true, k: 0, sol: M2.sol, eng: { lines: [{ mv: "f9e8" }] } }, C, b1, "b"), "d9e8");
  const L = C.legal(b1, "b").map(([f, t]) => C.iccs(f, t)), other = L.find(m => m !== "d9e8");
  assert.equal(X.cpzReply({ onSol: false, k: 0, sol: M2.sol, eng: { lines: [{ mv: other }] } }, C, b1, "b"), other);
  assert.equal(X.cpzReply({ onSol: false, k: 0, sol: M2.sol, eng: { lines: [{ mv: "a0a1" }] } }, C, b1, "b"), L[0], "電腦給的不合法就走第一個合法著法");
  const mated = X.cpzReplay(C, M2.fen, M2.sol);
  assert.equal(X.cpzReply({ onSol: true, k: 1, sol: M2.sol }, C, mated.board, mated.side), null, "已經將死就沒有應法");
});

test("⑧ 出題前驗證：沒殺、殺得比 n 慢不能出；比 n 快提示改步數；第二條也殺提示有別的殺法", () => {
  assert.deepEqual({ ...X.cpzCheck({ lines: [{ mate: null }] }, "r", 3) }, { ok: false, why: "none" });
  assert.deepEqual({ ...X.cpzCheck({ lines: [{ mate: 4 }] }, "r", 3) }, { ok: false, why: "long", d: 4 });
  assert.deepEqual({ ...X.cpzCheck({ lines: [{ mate: 2 }, { mate: null }] }, "r", 3) }, { ok: true, d: 2, short: true, multi: false });
  assert.deepEqual({ ...X.cpzCheck({ lines: [{ mate: -3 }, { mate: -3 }] }, "b", 3) }, { ok: true, d: 3, short: false, multi: true });
});

test("⑨ 改壞驗證：真程式改壞一處，上面的檢查要抓得到", () => {
  const swap = (a, b) => { assert.equal(SRC.split(a).length - 1, 1, "改壞驗證換不到：" + a); return core(SRC.replace(a, () => b)) };
  /* n 白名單放寬 */
  assert.ok(swap("CPZ_NRE=/^[1-5]$/", "CPZ_NRE=/^\\d+$/").cpzParse(q(M2).replace("n=2", "n=02"), C), "n 白名單放寬後 n=02 會被收");
  assert.ok(swap("(sol.length+1)/2!==n", "(sol.length+1)/2>n").cpzParse(q(M1).replace("n=1", "n=2"), C), "n 只當上限時改網址的 n 會被收");
  /* 不檢查多的欄位 */
  assert.ok(swap("if(!/^[vfns]$/.test(k)||k in o)return null;", "").cpzParse(q(M2) + "&t=1", C));
  /* 照正解走也要問電腦 */
  assert.deepEqual({ ...swap("if(o.onSol)return{ok:true,by:\"sol\"};", "").cpzJudge({ n: 3, k: 0, atk: "r", onSol: true }) }, { need: true });
  /* 剩餘步數不扣已走 */
  assert.equal(swap("const left=o.n-o.k-1;", "const left=o.n-1;").cpzJudge({ n: 3, k: 1, atk: "r", eng: { lines: [{ mate: 2 }] } }).ok, true);
  /* 不檢查最後一步是殺 */
  assert.ok(swap("if(!R.ok||C.legal(R.board,R.side).length)return null;", "if(!R.ok)return null;").cpzParse(q({ ...M1, sol: ["f0f9"] }), C));
});
