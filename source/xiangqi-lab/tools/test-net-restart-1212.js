// 玩法盤查 PA016-a（12/12，P1）：App 重開後，收到的第一份對局狀態也要跟自己手上的比對。
//   以前 src/net.js 不把對局存在手機裡，重開後手上沒有對局（G 是 null），收到的第一份一律照收、不經 okNext：
//   改過的 App 趁我關著 App 時把悔棋簽成 sync（或改掉前面的棋步）送出去，我重開就收下少一步／被改過的那份。
//   修法：自己有下的對局，每次收下或送出就把那份簽好名的訊息存進 localStorage（xq_netSnap，最近 30 盤）；
//     重開後收到這盤的第一份，先把存的那份驗簽、接回來，再照平常的規則（okNext、flagRace、sgFix）處理收到的那份。
//   驗：重開後收到少一步→不收、記可疑；改過中間某步→不收、記可疑；對方正常往下走→照收；存的比伺服器新→補送自己這份；
//     快照不存在或壞掉→照舊收；再來一局→照收；觀眾照收、不存快照；localStorage 筆數有上限。
//   改壞驗證：把修法逐一拿掉，對應的情境要失敗（同一情境用真的 src/net.js 當對照組要過）。
//   用 tools/net-harness.js：vm 載入 App 真正的 src/net.js，WebSocket 接記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
//   App 重開＝同一支手機（localStorage、IndexedDB 金鑰都留著）重新載入 net.js（同 test-net-reconnect.js ②）。
// 用法：node source/run-tests.js test-net-restart-1212.js
"use strict";
const { assert, test, J, NET_SRC, ROOT, world, phone, move, core, startGame, noErrors, memStorage } = require("./net-harness.js");
const deq = (a, b, m) => assert.deepEqual(J(a), J(b), m);
const mv = g => J(g.moves);
const NAME = { aaaa1111: "甲", bbbb2222: "乙" };
const play = async (S, seq) => { for (const [P, u] of seq) { move(P, u); await S.run(1200) } };
/* 改過的 App 把悔棋簽成「同步」（sync），想躲過 authOk 的悔棋檢查（同 test-net-undo-1212.js） */
const MISLABEL = [`if(L<K)return"undo";`, `if(L<K)return"sync";`];
const relabel = s => { const i = s.indexOf(MISLABEL[0]); assert.ok(i >= 0, "actOf 的悔棋標籤要找得到"); return s.slice(0, i) + MISLABEL[1] + s.slice(i + MISLABEL[0].length) };
/* src：兩支手機（和重開後那支）載入的 net.js；不給＝真正的 src/net.js。bad：紅方（攻擊者）改成把悔棋簽成 sync */
const game = async src => {
  const { S, B } = world(), s = src || NET_SRC;
  const t = await startGame(S, B, { tc: 10, A: { src: s }, K: { src: s } });
  return { S, B, src: s, ...t };
};
/* App 被滑掉（計時器停、連線斷） */
const kill = async (S, P) => { P.close(); await S.run(1000) };
/* 同一支手機重開：localStorage、IndexedDB 都還在 */
const reopen = async (S, B, P, src, o) => {
  const again = phone(S, B, { id: P.id, name: NAME[P.id] || "觀眾", storage: P.storage, idb: P.idb, hash: "#/pvp", src, ...(o || {}) });
  assert.equal(again.net.game(), null, "剛重開手上沒有對局");
  again.net.start(); await S.run(4000);
  return again;
};
const snapN = P => Object.keys(JSON.parse(P.storage.getItem("xq_netSnap") || "{}")).length;

/* ① 黑方關著 App 時，紅方（改過的 App）把悔棋簽成 sync 送出；黑方重開不收、記可疑，伺服器上補回自己那份 */
async function undoWhileClosed(src) {
  const t = await game(src), { S, B, gid, red, black } = t;
  red.close();   // 紅方換成改過的 App：同一支手機重開、載入把悔棋簽成 sync 的 net.js
  const evil = await reopen(S, B, red, relabel(t.src));
  assert.equal(evil.net.side(), "r");
  await play(S, [[evil, "h2e2"], [black, "h9g7"], [evil, "e2e6"]]);
  const before = mv(black.net.game()); assert.equal(before.length, 3);
  await kill(S, black);
  evil.net.update(n => { n.moves.pop(); n.draw = null }); await S.run(1500);
  assert.equal(B.game(gid).moves.length, 2, "伺服器上留的是紅方悔掉的那份");
  const again = await reopen(S, B, black, t.src);
  assert.ok(again.net.game(), "重開後接回對局"); assert.equal(again.net.side(), "b");
  deq(mv(again.net.game()), before, "不收少一步的那份，盤面是自己關 App 前那份");
  assert.ok(again.net.suspicious().some(x => x.gid === gid && /悔棋/.test(x.why)), "記一筆「單方面悔棋」的可疑事件");
  const t1 = S.now; await S.run(6000);
  assert.ok(B.log.some(x => x.at >= t1 - 4000 && x.from === again.tag && x.topic === `${ROOT}/g/${gid}/s` && JSON.parse(x.payload).moves.length === 3), "把自己這份重送到伺服器（sgFix）");   /* 紅方是改過的 App，他會再蓋回去，伺服器上最後留哪份管不到 */
  move(again, "i9i8"); await S.run(1500);
  assert.equal(again.net.game().moves.length, 4, "黑方照常接著下");
  noErrors(S);
}
/* ② 黑方關著 App 時，紅方把第一步改成別的（步數一樣、簽成 sync）；黑方重開不收、記可疑 */
async function rewriteWhileClosed(src) {
  const t = await game(src), { S, B, gid, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "e2e6"]]);
  const before = mv(black.net.game());
  await kill(S, black);
  red.net.update(n => { n.moves[0] = n.moves[0].slice(); n.moves[0][0] = 64; n.draw = null });   // h2e2 → b2e2（炮二平五改成炮八平五，後面的步照樣合法）
  await S.run(1500);
  assert.notDeepEqual(J(B.game(gid).moves[0]), before[0], "伺服器上留的第一步被改了"); assert.equal(B.game(gid).moves.length, 3);
  const again = await reopen(S, B, black, t.src);
  deq(mv(again.net.game()), before, "不收改過前面棋步的那份");
  assert.ok(again.net.suspicious().some(x => x.gid === gid && /改過前面的棋步/.test(x.why)), "記一筆「改過前面的棋步」的可疑事件");
  noErrors(S);
}
/* ③ 合法：黑方關著 App 時，紅方正常往下走一步；重開照收，沒有可疑事件 */
async function normalWhileClosed(src) {
  const t = await game(src), { S, B, gid, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h7e7"]]);
  await kill(S, black);
  move(red, "h0g2"); await S.run(1500);
  const again = await reopen(S, B, black, t.src);
  assert.equal(again.net.game().moves.length, 3, "收下關著時對方走的那一步");
  deq(core(again.net.game()), core(red.net.game()));
  deq(again.net.suspicious(), [], "沒有可疑事件");
  move(again, "h9g7"); await S.run(1500);
  assert.equal(red.net.game().moves.length, 4, "接著下");
  noErrors(S);
}
/* ④ 合法：黑方剛落子、還沒送到伺服器就關 App（快照比伺服器新）；重開後補送自己這份，紅方收到 */
async function snapNewer(src) {
  const t = await game(src), { S, B, gid, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h7e7"], [red, "h0g2"]]);
  black.offline(); move(black, "h9g7"); await S.run(500);
  assert.equal(black.net.game().moves.length, 4); assert.equal(B.game(gid).moves.length, 3, "伺服器上還是 3 步");
  await kill(S, black);
  const again = await reopen(S, B, black, t.src);
  assert.ok(await S.until(() => red.net.game().moves.length === 4, 10000), "重開後補送自己那步，紅方收到");
  assert.equal(again.net.game().moves.length, 4);
  deq(core(again.net.game()), core(red.net.game()));
  deq(again.net.suspicious(), []); deq(red.net.suspicious(), []);
  noErrors(S);
}
/* ⑤ 快照不存在、或壞掉：照舊直接收（跟修之前一樣），不丟錯 */
async function noSnap(src, how) {
  const t = await game(src), { S, B, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h7e7"]]);
  await kill(S, black);
  move(red, "h0g2"); await S.run(1500);
  if (how === "gone") black.storage.removeItem("xq_netSnap");
  else if (how === "junk") black.storage.setItem("xq_netSnap", "{壞掉");
  else black.storage.setItem("xq_netSnap", JSON.stringify({ [t.gid]: { s: "{\"gid\":", t: 1 } }));
  const again = await reopen(S, B, black, t.src);
  assert.equal(again.net.game().moves.length, 3, "照舊收下伺服器上那份");
  deq(again.net.suspicious(), []);
  noErrors(S);
}
/* ⑥ 合法：上一盤結束後黑方關 App，紅方開「再來一局」；重開照收新局 */
async function rematchWhileClosed(src) {
  const t = await game(src), { S, B, gid, red, black } = t;
  await play(S, [[red, "h2e2"], [black, "h7e7"]]);
  black.net.update(n => { n.result = { w: "r", why: "黑方認輸" }; n.draw = null }); await S.run(1500);
  await kill(S, black);
  red.net.update(n => { const x = n.red; n.red = n.black; n.black = x; n.moves = []; n.result = null; n.draw = null; n.id = "restart-rematch-1"; n.clk = { r: n.tc * 60000, b: n.tc * 60000 } });
  await S.run(1500);
  const again = await reopen(S, B, black, t.src);
  assert.equal(again.net.game().id, "restart-rematch-1", "收下再來一局");
  assert.equal(again.net.side(), "r", "換邊：這盤黑方改執紅");
  deq(again.net.suspicious(), []);
  noErrors(S);
}
/* ⑦ 觀眾不存快照；觀眾關 App 重開，照舊收伺服器上那份 */
async function watcherRestart(src) {
  const t = await game(src), { S, B, gid, red, black } = t;
  const V = phone(S, B, { id: "wwww9999", name: "觀眾", hash: "#/pvp", src: t.src }); V.net.start(); await S.run(2000); V.net.watch(gid); await S.run(2000);
  await play(S, [[red, "h2e2"], [black, "h7e7"], [red, "h0g2"]]);
  assert.equal(V.net.game().moves.length, 3);
  assert.equal(snapN(V), 0, "觀眾不存快照");
  await kill(S, V);
  move(black, "h9g7"); await S.run(1500);
  const again = await reopen(S, B, V, t.src);
  assert.equal(again.net.game().moves.length, 4, "觀眾重開照收");
  deq(again.net.suspicious(), []);
  noErrors(S);
}
/* ⑧ 筆數上限：先塞 40 盤舊快照，下一盤以後只留 30 盤，新的這盤一定在 */
async function capped(src) {
  const old = {}; for (let i = 0; i < 40; i++) old["old" + i] = { s: "{}", t: 1000 + i, id: "x", r: 1 };
  const { S, B } = world(), s = src || NET_SRC;
  const st = () => memStorage([["xq_tc", "10"], ["xq_tcV", "2"], ["xq_netSnap", JSON.stringify(old)]]);
  const A = phone(S, B, { id: "aaaa1111", name: "甲", storage: st(), src: s }), K = phone(S, B, { id: "bbbb2222", name: "乙", storage: st(), src: s });
  A.net.start(); K.net.start(); await S.run(2000);
  let inv = null; K.net.on("invite", x => { inv = x }); A.net.invite({ id: K.id, name: "乙" }); await S.run(500); K.net.respond(inv, true); await S.run(1500);
  const gid = A.net.game().gid, red = A.net.side() === "r" ? A : K;
  move(red, "h2e2"); await S.run(1500);
  for (const P of [A, K]) {
    const m = JSON.parse(P.storage.getItem("xq_netSnap"));
    assert.ok(Object.keys(m).length <= 30, "最多 30 盤，實際 " + Object.keys(m).length);
    assert.ok(m[gid] && typeof m[gid].s === "string" && JSON.parse(m[gid].s).moves.length === 1, "這盤的最新一份有存");
    assert.ok(!m.old0, "最舊的那幾盤被清掉");
  }
  noErrors(S);
}

test("PA016-a：黑方關著 App 時紅方（改過的 App）把悔棋簽成 sync 送出，黑方重開不收、記可疑事件、補回自己那份，接著照常下", () => undoWhileClosed());
test("PA016-a：黑方關著 App 時紅方改掉前面的一步（步數不變），黑方重開不收、記可疑事件", () => rewriteWhileClosed());
test("合法：黑方關著 App 時紅方正常往下走，重開照收、沒有可疑事件、接著下", () => normalWhileClosed());
test("合法：自己剛落子還沒送到伺服器就關 App（快照比伺服器新），重開後補送自己這份", () => snapNewer());
test("快照不存在：照舊直接收伺服器上那份", () => noSnap(null, "gone"));
test("快照整個壞掉（不是 JSON）：照舊直接收、不丟錯", () => noSnap(null, "junk"));
test("快照裡這盤那份壞掉：照舊直接收、不丟錯", () => noSnap(null, "bad"));
test("合法：上一盤結束後關 App，對方開「再來一局」，重開照收新局", () => rematchWhileClosed());
test("觀眾：不存快照，重開照收伺服器上那份", () => watcherRestart());
test("localStorage 的快照最多 30 盤，最新這盤一定在", () => capped());

/* 改壞驗證：[名稱, 改前（修好的寫法）, 改後, 要失敗的情境] */
const MUT = [
  ["重開後不先接回存的那份（＝修之前）", `function snapPrime(x){try{`, `function snapPrime(x){return null;try{`, undoWhileClosed],
  ["重開後不先接回存的那份（改過前面的棋步）", `function snapPrime(x){try{`, `function snapPrime(x){return null;try{`, rewriteWhileClosed],
  ["收下時不存快照", `wire={gid:x.gid,rev:x.rev,s:msg};snapPut(x,msg);`, `wire={gid:x.gid,rev:x.rev,s:msg};`, undoWhileClosed],
  ["送出時不存快照", `lkRing(g.gid,g.rev,s);snapPut(g,s);`, `lkRing(g.gid,g.rev,s);`, snapNewer],
  ["拿掉「改過前面的棋步」記可疑事件", `sgBad(x,"重開 App 後收到的對局改過前面的棋步")`, `0`, rewriteWhileClosed],
  ["拿掉筆數上限", `const ks=Object.keys(SNAP);if(ks.length>SNAP_MAX)`, `const ks=Object.keys(SNAP);if(false)`, capped],
];
for (const [name, a, b, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  const i = NET_SRC.indexOf(a); assert.ok(i >= 0 && NET_SRC.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
  const src = NET_SRC.slice(0, i) + b + NET_SRC.slice(i + a.length); assert.notEqual(src, NET_SRC, "要真的改到");
  console.log(`改壞「${name}」：net.js 第 ${NET_SRC.slice(0, i).split("\n").length} 行\n  改前：${a}\n  改後：${b}`);
  await assert.rejects(run(src), "改壞後情境要失敗");
  await run();   // 對照組：同一個情境用真正的 net.js 要過
});
