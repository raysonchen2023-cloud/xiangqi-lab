// W288②（12/02）：直接打開 #/canju/dq/<日期>/<題號> 時，名冊檔的 nr 還沒載，第 2 版規則生效以後的正確題號會被誤判「網址對不上」
//   原本 dqXM（m/07dq-daily.js）同步比對 pid 和 dqPickId(k)；只有每日同題頁會先呼叫 dqLoadNR，直接開解題網址時 DQ.RNR 還是 null＝照第 1 版算。
//   修正後：還沒試著載過名冊時，先載名冊、還在同一頁才重畫一次再比；載過（載到、載不到都算）才判定對不上。
//   ① 名冊還沒載、題號是第 2 版的正確題：先回「題目準備中…」、去載名冊；載到後重畫，這次放行、題號不變
//   ② 載過名冊以後，被改過的題號（第 1 版那題）照舊擋下，不會再去載
//   ③ 載名冊期間換了頁：不重畫
//   ④ 離線載不到：只試一次就判定（照第 1 版比對），不會一直重畫、一直抓
//   ⑤ 題號本來就對得上（nr.from 以前、第 1 版＝第 2 版）：不用等名冊，直接放行
// 用法：node source/run-tests.js test-w288-dqxm-nr-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const MOD = path.join(__dirname, "..", "..", "xiangqi-db", "m", "07dq-daily.js");
const TEXT = fs.readFileSync(MOD, "utf8").replace(/\r\n/g, "\n");
const NOW = Date.parse("2028-09-10T04:00:00Z");   /* 假裝今天是 2028-09-10（臺灣時間），2028-09-05 是補玩的過去日期 */
const DAY = "2028-09-05";

/* 一個 vm＝一支剛打開 App 的手機（名冊還沒載）。fetchRes：名冊檔的回應（Error＝離線） */
function phone(fetchRes) {
  class FD extends Date { constructor(...a) { if (a.length) super(...a); else super(NOW) } static now() { return NOW } }
  const st = {}, calls = [], routes = [];
  const ctx = {
    Date: FD, Math, JSON, Set, Map, Object, Array, String, Number, isNaN, decodeURIComponent, Promise, setTimeout, console,
    location: { hash: "" },
    store: { get: (k, d) => (k in st ? st[k] : d), set: (k, v) => { st[k] = v } },
    esc: s => String(s),
    fetch: async u => { calls.push(u); if (fetchRes instanceof Error) throw fetchRes; return { ok: true, status: 200, json: async () => fetchRes } },
    route: () => { routes.push(ctx.location.hash) }
  };
  vm.createContext(ctx);
  vm.runInContext(TEXT + "\n;this.X={DQ,dqXM,dqPickId,dqSetNR,dqLoadNR}", ctx, { filename: "07dq-daily.js" });
  return { X: ctx.X, ctx, calls, routes };
}
const flush = () => new Promise(r => setTimeout(r, 0));

/* 先在另一支手機算出兩版的題號：同一天第 1 版、第 2 版不同 */
const REF = phone({}), NR = REF.X.DQ.NR;
const V1 = REF.X.dqPickId(DAY);
REF.X.dqSetNR(NR);
const V2 = REF.X.dqPickId(DAY);

test("前提：這一天第 1 版、第 2 版的題號不同（不然測不出誤判）", () => {
  assert.ok(NR && DAY >= NR.from, `${DAY} 在第 2 版生效日 ${NR && NR.from} 以後`);
  assert.equal(V1, "sq114c9");
  assert.ok(V2 && V2 !== V1, `第 1 版 ${V1}、第 2 版 ${V2}`);
});

test("① 名冊還沒載、第 2 版正確題號：先等名冊，載到後重畫一次就放行", async () => {
  const P = phone({ nr: { from: NR.from, days: NR.days } }), H = "#/canju/dq/" + DAY + "/" + V2;
  P.ctx.location.hash = H;
  const a = P.X.dqXM("dq/" + DAY + "/" + V2);
  assert.equal(a.err, "題目準備中…", "還沒載名冊時不能直接判定對不上");
  await flush(); await flush();
  assert.deepEqual(P.calls, ["data/daily-roster.json"], "去載了名冊檔");
  assert.deepEqual(P.routes, [H], "還在同一頁：重畫一次");
  const b = P.X.dqXM("dq/" + DAY + "/" + V2);
  assert.equal(b.err, undefined, "載到名冊後放行：" + b.err);
  assert.equal(b.id, V2);
});

test("② 載過名冊以後，被改過的題號照舊擋下，不會再去載", async () => {
  const P = phone({ nr: { from: NR.from, days: NR.days } });
  await P.X.dqLoadNR();
  const a = P.X.dqXM("dq/" + DAY + "/" + V1);
  assert.match(a.err, /對不上/);
  assert.equal(a.back(), "#/daily/" + DAY);
  await flush();
  assert.equal(P.calls.length, 1, "沒有再抓名冊");
  assert.deepEqual(P.routes, []);
});

test("③ 載名冊期間換了頁：不重畫", async () => {
  const P = phone({ nr: { from: NR.from, days: NR.days } });
  P.ctx.location.hash = "#/canju/dq/" + DAY + "/" + V2;
  assert.equal(P.X.dqXM("dq/" + DAY + "/" + V2).err, "題目準備中…");
  P.ctx.location.hash = "#/canju";
  await flush(); await flush();
  assert.deepEqual(P.routes, []);
});

test("④ 離線載不到：只試一次就照第 1 版判定，不會一直重畫、一直抓", async () => {
  const P = phone(new Error("離線")), H = "#/canju/dq/" + DAY + "/" + V2;
  P.ctx.location.hash = H;
  assert.equal(P.X.dqXM("dq/" + DAY + "/" + V2).err, "題目準備中…");
  await flush(); await flush();
  assert.deepEqual(P.routes, [H]);
  const b = P.X.dqXM("dq/" + DAY + "/" + V2);
  assert.match(b.err, /對不上/, "載不到名冊＝照第 1 版比對");
  await flush(); await flush();
  assert.equal(P.calls.length, 1, "dqXM 沒有再去抓");
  assert.deepEqual(P.routes, [H], "沒有再重畫");
  assert.equal(P.X.dqXM("dq/" + DAY + "/" + V1).err, undefined, "第 1 版那題照舊能玩");
});

test("⑤ 題號本來就對得上：不用等名冊，直接放行", async () => {
  const P = phone({ nr: { from: NR.from, days: NR.days } });
  const k = "2026-12-01", id = P.X.dqPickId(k);
  const a = P.X.dqXM("dq/" + k + "/" + id);
  assert.equal(a.err, undefined);
  assert.equal(a.id, id);
  await flush();
  assert.deepEqual(P.calls, [], "沒有去抓名冊");
});
