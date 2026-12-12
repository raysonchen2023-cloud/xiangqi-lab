// 玩法盤查 PA017（12/12，P1）：線上對戰不收單方面的中止。
//   快輸的一方直接送「對局中止」（{w:null, abort:true}，不計分），以前對手一律照收，該贏的那盤不計分。
//   修法在 src/net.js okNext：中止只有 abortOk 核對得過（不到 2 步、舊棋規的盤、自己剛從斷線／背景／凍結回來 2 分鐘內）才收。
//   （同批的 PA016 單方面悔棋還沒修：照工單要「少一步不收」，會讓既有的 test-net-link.js ④ 跳號那項失敗，要另外決定）
//   也驗：正常落子、正常認輸照樣計分；開局取消、對方斷線後判和（peerAbort）這些合法的中止照樣收。
//   改壞驗證：把修法逐一改回去（或把合法條件拿掉），對應的情境要失敗。
//   用 tools/net-harness.js：vm 載入 App 真正的 src/net.js，WebSocket 接記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
// 用法：node source/run-tests.js test-net-unilateral-1212.js
"use strict";
const { assert, test, J, NET_SRC, world, move, startGame, noErrors } = require("./net-harness.js");
const deq = (a, b, m) => assert.deepEqual(J(a), J(b), m);
const mv = g => J(g.moves);
const play = async (S, seq) => { for (const [P, u] of seq) { move(P, u); await S.run(1200) } };
/* src：兩支手機都載入這份 net.js（改壞驗證用）；不給＝真正的 src/net.js */
const game = (src) => { const { S, B } = world(), o = { tc: 10 }; if (src) { o.A = { src }; o.K = { src } } return startGame(S, B, o).then(t => ({ S, B, ...t })) };

async function normal(src) {
  const { S, red, black } = await game(src);
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "h0g2"], [black, "i9h9"]]);
  assert.equal(black.net.game().moves.length, 4); deq(mv(black.net.game()), mv(red.net.game()), "雙方棋步一致");
  black.net.update(n => { n.result = { w: "r", why: "黑方認輸" } }); await S.run(1500);
  assert.equal(red.net.game().result.w, "r", "紅方收到黑方認輸");
  deq(red.hist().map(h => h.res), ["w"]); deq(black.hist().map(h => h.res), ["l"]);
  noErrors(S);
}
async function pa017(src) {
  const { S, red, black } = await game(src);
  await play(S, [[red, "a3a4"], [black, "h7h0"], [red, "a4a5"]]);           // 黑砲白吃紅馬
  red.net.update(n => { n.result = { w: null, abort: true, why: "對局取消" } }); await S.run(1500);
  assert.equal(red.net.game().result.abort, true, "紅方自己那份是中止");
  assert.equal(black.net.game().result, null, "黑方不收單方面的中止");
  assert.equal(black.net.game().moves.length, 3);
  move(black, "h0h4"); await S.run(1500);
  assert.equal(black.net.game().moves.length, 4, "黑方照常落子");
  await S.run(185000);
  const g = black.net.game(); assert.ok(g.result && g.result.timeout, "紅方不走，黑方判他超時"); assert.equal(g.result.w, "b");
  deq(black.hist().map(h => h.res), ["w"], "該贏的那盤照樣計分");
  noErrors(S);
}
async function cancelEarly(src) {
  for (const n of [0, 1]) {
    const { S, red, black } = await game(src);
    if (n) await play(S, [[red, "h2e2"]]);
    red.net.update(n => { n.result = { w: null, abort: true, why: "對局取消" } }); await S.run(1500);
    const g = black.net.game(); assert.ok(g.result && g.result.abort, n + " 步：黑方收下中止");
    deq(black.hist(), [], "不計分"); deq(red.hist(), []);
    noErrors(S);
  }
}
async function goneAbort(src) {
  const { S, red, black } = await game(src);
  await play(S, [[red, "h2e2"], [black, "h7e7"], [red, "h0g2"]]);
  black.offline(); await S.run(100000);
  assert.equal(red.net.peer().st, "gone"); assert.equal(red.net.peerAbort("draw"), true);
  assert.equal(red.net.game().result.abort, true);
  black.online(); black.fire("online");
  assert.ok(await S.until(() => { const g = black.net.game(); return !!(g && g.result && g.result.abort) }, 60000), "黑方連回來後收下中止");
  assert.equal(black.net.game().moves.length, 3);
  deq(black.hist(), []); deq(red.hist(), []);
  noErrors(S);
}

test("正常對局照舊：落子雙方一致，認輸後雙方都計分", () => normal());
test("PA017：快輸的紅方單方面送「對局中止」，黑方不收；紅方不再走，黑方照舊 3 分鐘判他超時、記勝", () => pa017());
test("合法的中止照收：還沒走（對局取消）、只走一步就中止，對方都收（本來就不計分）", () => cancelEarly());
test("合法的中止照收：黑方斷線 90 秒，紅方判和（peerAbort）；黑方連回來後收下中止、雙方都不計分", () => goneAbort());

/* 改壞驗證：[名稱, 改前（修好的寫法）, 改後, 要失敗的情境] */
const MUT = [
  ["PA017 改回「中止一律收」", `if(w===me)return true;if(b.result.abort)return abortOk(a,b);`, `if(w===me||b.result.abort)return true;`, pa017],
  ["合法條件拿掉「不到 2 步」", `return b.moves.length<2||a.rules!==RULE_ID||`, `return a.rules!==RULE_ID||`, cancelEarly],
  ["合法條件拿掉「對局中重新連上」", `if(cur)backAt=upAt;`, ``, goneAbort],
];
for (const [name, a, b, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  const i = NET_SRC.indexOf(a); assert.ok(i >= 0 && NET_SRC.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
  const src = NET_SRC.slice(0, i) + b + NET_SRC.slice(i + a.length); assert.notEqual(src, NET_SRC, "要真的改到");
  console.log(`改壞「${name}」：net.js 第 ${NET_SRC.slice(0, i).split("\n").length} 行\n  改前：${a}\n  改後：${b || "（刪掉）"}`);
  await assert.rejects(run(src), "改壞後情境要失敗");
  await run();   // 對照組：同一個情境用真正的 net.js 要過
});
