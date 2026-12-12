// 玩法盤查 PA045（12/13，P1）：App 重開後接回存的快照（PA016-a），這一手的起算時間要沿用快照記的那一刻，不能從「重開那一刻」重算。
//   以前：輪到我走時把 App 滑掉超過 3 分鐘，對方合理判我超時（他那邊記一勝）；我重開後 snapPrime 先接回存的那份，gameIn 把 arr.t 設成現在，
//     接著收到的超時結果在 okNext 用「每步還剩將近 3 分鐘」去比、不收，畫面還顯示對局進行中；我走一步就把對方的勝場推翻（flagRace 收下那步）。
//   修法：快照多記 n（步數）、a（這一手的起算時間）；接回的那份輪到我走、還沒結束時，arr.t 改回 a。
//   驗：①關 App 超過 3 分鐘、對方已判超時 → 重開照收、記一負，對方的勝場保留，兩端一致（跟只斷線沒關 App 一樣）
//       ②關 App 不到 3 分鐘 → 重開後每步剩餘照實扣掉關著的時間（不是重新給 3 分鐘），接著照常下
//       ③關 App 超過 3 分鐘、對方還沒判（他也斷線）→ 重開後每步剩餘是 0，我走的那步帶的 lft（落子當下的剩餘時間，雙端競逐 flagTie 用）照實是負的
//       ④PA016 的保護照舊：重開後收到少一步的那份照樣不收、記可疑事件
//   改壞驗證：把修法換回 main 版（不接回起算時間、快照不記起算時間），對應的情境要失敗（同一情境用真的 src/net.js 當對照組要過）。
//   用 tools/net-harness.js：vm 載入 App 真正的 src/net.js，WebSocket 接記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
// 用法：node source/run-tests.js test-net-restart-flag-1213.js
"use strict";
const { assert, test, J, NET_SRC, world, phone, move, core, startGame, noErrors } = require("./net-harness.js");
const deq = (a, b, m) => assert.deepEqual(J(a), J(b), m);
const NAME = { aaaa1111: "甲", bbbb2222: "乙" };
const play = async (S, seq) => { for (const [P, u] of seq) { move(P, u); await S.run(1200) } };
const game = async src => {
  const { S, B } = world(), s = src || NET_SRC;
  const t = await startGame(S, B, { tc: 10, A: { src: s }, K: { src: s } });
  return { S, B, src: s, ...t };
};
/* 同一支手機重開：localStorage、IndexedDB 都還在 */
const reopen = async (S, B, P, src) => {
  const again = phone(S, B, { id: P.id, name: NAME[P.id], storage: P.storage, idb: P.idb, hash: "#/pvp", src });
  assert.equal(again.net.game(), null, "剛重開手上沒有對局");
  again.net.start(); await S.run(4000);
  return again;
};
const TIMEOUT_B = "黑方超過 3 分鐘沒走，超時判負";
const res = P => { const g = P.net.game(); return g && g.result ? { w: g.result.w, why: g.result.why } : null };
const hist = P => P.hist().map(h => h.res + ":" + h.why);

/* ① 輪到黑方時黑方把 App 滑掉 200 秒，紅方判他超時；黑方重開要照收、記一負，紅方的勝場保留 */
async function closedPastLimit(src) {
  const t = await game(src), { S, B, gid, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "h0g2"]]);
  black.close(); await S.run(200000);
  deq(res(red), { w: "r", why: TIMEOUT_B }, "紅方手機判黑方超時");
  assert.equal(B.game(gid).result && B.game(gid).result.w, "r", "伺服器上留的是超時那份");
  const again = await reopen(S, B, black, t.src); await S.run(5000);
  deq(res(again), { w: "r", why: TIMEOUT_B }, "黑方重開後收下超時結果（以前停在對局進行中）");
  assert.equal(again.net.playing(), false, "不再是進行中的對局");
  deq(hist(again), ["l:" + TIMEOUT_B], "黑方記一負");
  await S.run(4 * 60000);
  deq(hist(red), ["w:" + TIMEOUT_B], "紅方的勝場保留、沒被撤回");
  deq(core(again.net.game()), core(red.net.game()), "兩端一致");
  deq(again.net.suspicious(), [], "沒有可疑事件");
  noErrors(S);
}
/* ② 輪到黑方時關 App 60 秒就重開：每步剩餘要扣掉關著的時間，接著照常下 */
async function closedShort(src) {
  const t = await game(src), { S, B, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "h0g2"]]);
  black.close(); await S.run(60000);
  const again = await reopen(S, B, black, t.src);
  assert.equal(again.net.game().moves.length, 3); assert.equal(res(again), null, "還沒超時，對局照常");
  const left = again.net.turnLeft();
  assert.ok(left <= 180000 - 60000, "每步剩餘要扣掉關著的 60 秒以上，實際剩 " + left + " 毫秒（以前重開就重新給將近 3 分鐘）");
  assert.ok(left > 60000, "也不能多扣，實際剩 " + left + " 毫秒");
  move(again, "i9h9"); await S.run(1500);
  assert.equal(red.net.game().moves.length, 4, "黑方接著走，紅方收到");
  assert.equal(res(red), null); deq(again.net.suspicious(), []);
  noErrors(S);
}
/* ③ 輪到黑方時關 App 200 秒，紅方剛好也斷線（沒判）；黑方重開後每步剩餘是 0，走一步帶的 lft 照實是負的（以前是將近 3 分鐘，拿來推翻對方合理的超時判決） */
async function closedNoClaim(src) {
  const t = await game(src), { S, B, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "h0g2"]]);
  red.offline(); black.close(); await S.run(200000);
  assert.equal(res(red), null, "紅方斷線中，還沒判");
  const again = await reopen(S, B, black, t.src);
  assert.equal(again.net.turnLeft(), 0, "黑方重開時這一手已經超過 3 分鐘");
  move(again, "i9h9"); await S.run(1500);
  const g = again.net.game();
  assert.equal(g.moves.length, 4);
  assert.ok(typeof g.lft === "number" && g.lft < 0 && g.lft > -60000, "黑方這步帶的剩餘時間 lft 要照實（超過 3 分鐘約 20 秒＝負的），實際 " + g.lft);
  red.online(); red.fire("online"); await S.run(30000);
  deq(core(again.net.game()), core(red.net.game()), "紅方回來後兩端一致");
  noErrors(S);
}
/* ④ PA016 的保護照舊：黑方關 App 時伺服器上換成少一步的那份，重開照樣不收、記可疑事件 */
async function undoStillBlocked(src) {
  const t = await game(src), { S, B, gid, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "h0g2"]]);
  const before = J(black.net.game().moves);
  black.close(); await S.run(1000);
  red.net.update(n => { n.moves.pop(); n.draw = null }); await S.run(1500);
  const again = await reopen(S, B, black, t.src);
  deq(J(again.net.game().moves), before, "不收少一步的那份");
  assert.ok(again.net.suspicious().some(x => x.gid === gid), "記可疑事件");
  noErrors(S);
}

test("PA045：輪到我走時關 App 超過 3 分鐘、對方已判超時，重開照收、記一負，對方的勝場保留", () => closedPastLimit());
test("PA045：關 App 不到 3 分鐘，重開後每步剩餘照實扣掉關著的時間，接著照常下", () => closedShort());
test("PA045：關 App 超過 3 分鐘、對方還沒判，重開後每步剩餘是 0，走的那步帶的剩餘時間照實", () => closedNoClaim());
test("PA016 照舊：重開後收到少一步的那份不收、記可疑事件", () => undoStillBlocked());

/* 改壞驗證：[名稱, 改前（修好的寫法）, 改後（main 版的寫法）, 要失敗的情境] */
const RESTORE = `\n      if(G===y&&!y.result&&side()&&tmOf(y)===side()&&arr.n===y.moves.length&&o.n===y.moves.length&&typeof o.a==="number"&&o.a<=Date.now())arr={n:arr.n,t:o.a};   /* PA045：輪到我走的那一手，從重開前就開始算 */`;
const MUT = [
  ["接回快照後不沿用起算時間（＝main 版）：超時判決", RESTORE, ``, closedPastLimit],
  ["接回快照後不沿用起算時間（＝main 版）：每步剩餘", RESTORE, ``, closedShort],
  ["接回快照後不沿用起算時間（＝main 版）：重開後走的那步", RESTORE, ``, closedNoClaim],
  ["快照不記起算時間", `SNAP[g.gid]={s,t:Date.now(),id:g.id,r:g.rev,n,a};`, `SNAP[g.gid]={s,t:Date.now(),id:g.id,r:g.rev};`, closedPastLimit],
];
for (const [name, a, b, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  const i = NET_SRC.indexOf(a); assert.ok(i >= 0 && NET_SRC.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
  const src = NET_SRC.slice(0, i) + b + NET_SRC.slice(i + a.length); assert.notEqual(src, NET_SRC, "要真的改到");
  console.log(`改壞「${name}」：net.js 第 ${NET_SRC.slice(0, i).split("\n").length} 行\n  改前：${a.trim()}\n  改後：${b || "（拿掉）"}`);
  await assert.rejects(run(src), "改壞後情境要失敗");
  await run();   // 對照組：同一個情境用真正的 net.js 要過
});
