// 玩法盤查 PA046（12/13，P1）：「再來一局」的新局，每步 3 分鐘要從新局開始那一刻起算。
//   以前 src/net.js 這一手的起算時間（arr）只在「步數變了、或換了 gid」時重設；再來一局沿用同一個 gid，上一盤 0 步就結束（開局就認輸、0 步超時）時新局也是 0 步，
//   arr.t 還是上一盤開局那一刻：結果視窗停超過 3 分鐘再按再來一局，新局幾秒內就判紅方「超過 3 分鐘沒走，超時判負」，而且計分；停不到 3 分鐘也被扣掉上一盤用掉的時間。
//   修法：新的一盤（換了對局 id、或結果從有變成沒有）也重設起算時間；gameIn（收到的）、update（自己按的）、revTie（同 rev 裁決收下的）三處都一樣。
//   驗：①上一盤 0 步認輸、停 4 分鐘再按再來一局 → 新局兩支手機的每步剩餘都從 3 分鐘起算，3 分鐘內不判超時；真的 3 分鐘沒走照樣判
//       ②停 1 分鐘再按 → 新局每步剩餘還是將近 3 分鐘（不扣上一盤的時間）
//       ③上一盤 0 步超時結束、再按再來一局 → 新局不會馬上判超時，接著照常下
//   再來一局的動作用 local.js netPvp "/pvp/new" 的原文（從檔案擷取，不另外寫一份）。
//   改壞驗證：把 gameIn、update 的條件換回 main 版，對應的情境要失敗（同一情境用真的 src/net.js 當對照組要過）。
//   用 tools/net-harness.js：vm 載入 App 真正的 src/net.js，WebSocket 接記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
// 用法：node source/run-tests.js test-net-rematch-turn-1213.js
"use strict";
const { assert, test, fs, path, vm, LAB, J, NET_SRC, world, move, core, startGame, noErrors } = require("./net-harness.js");
const deq = (a, b, m) => assert.deepEqual(J(a), J(b), m);
const LOCAL = fs.readFileSync(path.join(LAB, "src/local.js"), "utf8");
/* local.js 再來一局（交換紅黑、清棋步和結果、換新的對局 id）那一行原文 */
const NEW_SRC = (() => { const m = /else if\(p==="\/pvp\/new"\)\{[^\n]*\n\s*(XQNet\.update\(n=>\{const r=n\.red;[^\n]*?\}\))\}/.exec(LOCAL); assert.ok(m, "local.js 要找得到再來一局的 XQNet.update"); return m[1] })();
const rematch = P => { const g = P.net.game(); assert.ok(g.result, "上一盤要已經結束"); vm.runInContext(NEW_SRC, P.ctx); assert.notEqual(P.net.game().id, g.id, "新局換了對局 id") };
const res = P => { const g = P.net.game(); return g && g.result ? { w: g.result.w, why: g.result.why } : null };
const TIMEOUT_R = "紅方超過 3 分鐘沒走，超時判負";
/* 手機裡的 new Date() 也走假時鐘（net-harness 只換了 Date.now）：local.js 用 new Date() 產生新局的對局 id，
   不換的話測試在同一秒內跑完，新舊兩盤的 id 會一模一樣（真的手機上兩盤至少隔幾秒，id 一定不同） */
const FAKE_DATE = "(function(){const D0=Date;Date=class extends D0{constructor(...a){if(a.length)super(...a);else super(__S.now)}};Date.now=()=>__S.now})()";
const game = async src => {
  const { S, B } = world(), s = src || NET_SRC;
  const t = await startGame(S, B, { tc: 10, A: { src: s }, K: { src: s } });
  for (const P of [t.red, t.black]) vm.runInContext(FAKE_DATE, P.ctx);
  return { S, B, src: s, ...t };
};
const sec = P => Math.round(P.net.turnLeft() / 1000);

/* ① 上一盤紅方 0 步認輸，兩人停 4 分鐘，原黑方按再來一局（他改執紅）：新局 3 分鐘內不判超時，真的 3 分鐘沒走照樣判 */
async function idleLong(src) {
  const t = await game(src), { S, red, black } = t;
  await S.run(20000);
  red.net.update(n => { n.result = { w: "b", why: "紅方認輸" }; n.draw = null }); await S.run(1500);
  deq(res(black), { w: "b", why: "紅方認輸" }); deq(black.hist(), [], "0 步不計分");
  await S.run(4 * 60000);
  rematch(black); await S.run(1500);
  const nr = black, nb = red;
  assert.equal(nr.net.side(), "r", "按再來一局的原黑方改執紅"); assert.equal(nb.net.side(), "b");
  assert.equal(nr.net.game().id, nb.net.game().id, "兩邊都在新局");
  assert.equal(res(nr), null, "新局剛開始，按的人那邊沒有結果"); assert.equal(res(nb), null, "新局剛開始，對方那邊沒有結果（以前 0.5 秒內就判紅方超時）");
  assert.ok(sec(nr) >= 175, "按的人（新紅）每步剩餘從 3 分鐘起算，實際 " + sec(nr) + " 秒");
  assert.ok(sec(nb) >= 175, "對方（新黑）看新紅的每步剩餘從 3 分鐘起算，實際 " + sec(nb) + " 秒");
  await S.run(165000);
  assert.equal(res(nb), null, "新局 2 分 45 秒還沒判超時"); assert.equal(res(nr), null);
  deq(nr.hist(), [], "沒有記任何勝負"); deq(nb.hist(), []);
  await S.run(30000);
  deq(res(nb), { w: "b", why: TIMEOUT_R }, "新紅真的 3 分鐘沒走：照樣判超時");
  assert.ok(await S.until(() => res(nr) !== null, 10000), "兩邊都收到");
  deq(core(nr.net.game()), core(nb.net.game()), "兩端一致");
  noErrors(S);
}
/* ② 停 1 分鐘再按：新局每步剩餘還是將近 3 分鐘，不扣上一盤用掉的時間 */
async function idleShort(src) {
  const t = await game(src), { S, red, black } = t;
  await S.run(10000);
  red.net.update(n => { n.result = { w: "b", why: "紅方認輸" }; n.draw = null }); await S.run(1500);
  await S.run(60000);
  rematch(black); await S.run(1500);
  assert.ok(sec(black) >= 175, "按的人（新紅）每步剩餘從 3 分鐘起算，實際 " + sec(black) + " 秒（以前約 108 秒）");
  assert.ok(sec(red) >= 175, "對方（新黑）看新紅的每步剩餘從 3 分鐘起算，實際 " + sec(red) + " 秒");
  move(black, "h2e2"); await S.run(1500);
  assert.equal(red.net.game().moves.length, 1, "新紅照常走第一步"); assert.equal(res(red), null);
  noErrors(S);
}
/* ③ 上一盤 0 步超時結束（紅方 3 分鐘沒走），原紅方 10 秒後按再來一局（他改執黑）：新局不會馬上判超時，接著照常下 */
async function afterZeroTimeout(src) {
  const t = await game(src), { S, red, black } = t;
  await S.run(3 * 60000 + 10000);
  deq(res(black), { w: "b", why: TIMEOUT_R }, "上一盤紅方 0 步超時");
  const h0 = [red.hist().length, black.hist().length];
  await S.run(10000);
  rematch(red); await S.run(1500);
  const nr = black, nb = red;
  assert.equal(nr.net.side(), "r"); assert.equal(nb.net.side(), "b");
  await S.run(10000);
  assert.equal(res(nr), null, "新局沒有馬上判超時"); assert.equal(res(nb), null);
  assert.ok(sec(nr) >= 165 && sec(nb) >= 165, "兩邊每步剩餘都從新局開始算：新紅 " + sec(nr) + " 秒、新黑 " + sec(nb) + " 秒");
  move(nr, "h2e2"); await S.run(1500);
  assert.equal(nb.net.game().moves.length, 1, "新紅照常走第一步");
  deq([nb.hist().length, nr.hist().length], h0, "新局沒有多記任何勝負");
  noErrors(S);
}

test("PA046：上一盤 0 步認輸、停 4 分鐘再按再來一局，新局 3 分鐘內不判超時，3 分鐘沒走照樣判", () => idleLong());
test("PA046：停 1 分鐘再按再來一局，新局每步剩餘還是從 3 分鐘起算", () => idleShort());
test("PA046：上一盤 0 步超時結束後再來一局，新局不會馬上判超時、接著照常下", () => afterZeroTimeout());

/* 改壞驗證：[名稱, 改前（修好的寫法）, 改後（main 版的寫法）, 要失敗的情境] */
const MUT = [
  ["gameIn 換回 main 版（只看步數、gid）", `if(turnNew(G,x))arr={n:x.moves.length,t:obsTk(x,G)};`, `if(!G||x.gid!==G.gid||x.moves.length!==G.moves.length)arr={n:x.moves.length,t:obsTk(x,G)};`, idleLong],
  ["gameIn 換回 main 版（0 步超時之後）", `if(turnNew(G,x))arr={n:x.moves.length,t:obsTk(x,G)};`, `if(!G||x.gid!==G.gid||x.moves.length!==G.moves.length)arr={n:x.moves.length,t:obsTk(x,G)};`, afterZeroTimeout],
  ["update 換回 main 版（只看步數、gid）", `if(turnNew(G,n))arr={n:n.moves.length,t:n.at};`, `if(n.moves.length!==G.moves.length||n.gid!==G.gid)arr={n:n.moves.length,t:n.at};`, idleShort],
  ["新的一盤不算（拿掉對局 id、結果的判斷）", `a.id!==b.id||a.moves.length!==b.moves.length||(!!a.result&&!b.result);`, `a.moves.length!==b.moves.length;`, idleLong],
];
for (const [name, a, b, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  const i = NET_SRC.indexOf(a); assert.ok(i >= 0 && NET_SRC.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
  const src = NET_SRC.slice(0, i) + b + NET_SRC.slice(i + a.length); assert.notEqual(src, NET_SRC, "要真的改到");
  console.log(`改壞「${name}」：net.js 第 ${NET_SRC.slice(0, i).split("\n").length} 行\n  改前：${a}\n  改後：${b}`);
  await assert.rejects(run(src), "改壞後情境要失敗");
  await run();   // 對照組：同一個情境用真正的 net.js 要過
});
