// 玩法盤查 PA016（12/12，P1）：線上對戰不收單方面的悔棋。
//   畫面上線上對戰本來就不給悔棋（m/09b-preload.js：要比真實力），但改過的 App 直接送「少一步」的狀態，以前對手照收、這盤照樣計分。
//   修法在 src/net.js：okNext 步數比手上少的一律不收；authOk 簽成悔棋（undo）的動作誰簽都不收（觀眾也不收）；
//     gameIn 收到步數比手上少的（舊版局、或簽成別種動作的）記一筆可疑事件（suspicious），不中斷連線。
//   也驗：正常落子、和棋提議、終局照收；跳號補齊（漏了中間一份、用 nd 補）照樣通過。
//   改壞驗證：把修法逐一改回去，對應的情境要失敗。
//   用 tools/net-harness.js：vm 載入 App 真正的 src/net.js，WebSocket 接記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
// 用法：node source/run-tests.js test-net-undo-1212.js
"use strict";
const { assert, test, fs, path, J, NET_SRC, world, phone, move, core, startGame, noErrors, ROOT } = require("./net-harness.js");
const LEGACY = fs.readFileSync(path.join(__dirname, "fixtures/net-legacy-1111.js"), "utf8");
const deq = (a, b, m) => assert.deepEqual(J(a), J(b), m);
const mv = g => J(g.moves);
const play = async (S, seq) => { for (const [P, u] of seq) { move(P, u); await S.run(1200) } };
/* src：兩支手機都載入這份 net.js（改壞驗證用）；不給＝真正的 src/net.js */
const game = (src, o) => { const { S, B } = world(); o = Object.assign({ tc: 10 }, o); if (src) { o.A = Object.assign({ src }, o.A); o.K = Object.assign({ src }, o.K) } return startGame(S, B, o).then(t => ({ S, B, ...t })) };
const watcher = async (S, B, gid, src) => { const V = phone(S, B, { id: "wwww9999", name: "觀眾", hash: "#/pvp", ...(src ? { src } : {}) }); V.net.start(); await S.run(2000); V.net.watch(gid); await S.run(2000); return V };
/* 改過的 App 把悔棋簽成「同步」（sync），想躲過 authOk 的悔棋檢查：只改送出時的動作標籤 */
const MISLABEL = [`if(L<K)return"undo";`, `if(L<K)return"sync";`];
const relabel = src => { const s = src || NET_SRC, i = s.indexOf(MISLABEL[0]); assert.ok(i >= 0, "actOf 的悔棋標籤要找得到"); return s.slice(0, i) + MISLABEL[1] + s.slice(i + MISLABEL[0].length) };

/* 紅方送少一步（悔掉自己剛走的那步），黑方、觀眾都不收；紅方不再走，黑方照舊 3 分鐘判他超時、記勝 */
async function undoOne(src) {
  const { S, B, red, black, gid } = await game(src);
  const V = await watcher(S, B, gid, src);
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "e2e6"]]);   // 紅炮五進四（送炮）
  const before = mv(black.net.game()), rev0 = black.net.game().rev; assert.equal(before.length, 3);
  red.net.update(n => { n.moves.pop(); n.draw = null }); await S.run(1500);
  assert.equal(red.net.game().moves.length, 2, "紅方自己那份悔掉了");
  deq(mv(black.net.game()), before, "黑方不收悔棋，盤面不變"); assert.equal(black.net.game().rev, rev0, "黑方手上這份沒換");
  assert.ok(black.net.suspicious().some(x => x.gid === gid), "黑方記一筆可疑事件");
  deq(mv(V.net.game()), before, "觀眾也不收悔棋"); assert.ok(V.net.suspicious().some(x => x.gid === gid), "觀眾也記可疑事件");
  move(red, "h0g2"); await S.run(1500);
  deq(mv(black.net.game()), before, "紅方悔完改走別步，黑方照樣不收");
  move(black, "i9i8"); await S.run(1500);
  assert.equal(black.net.game().moves.length, 4, "黑方照常落子");
  await S.run(185000);
  const g = black.net.game(); assert.ok(g.result && g.result.timeout, "紅方不在黑方這盤上走，黑方判他超時"); assert.equal(g.result.w, "b");
  deq(black.hist().map(h => h.res), ["w"], "該贏的那盤照樣計分");   /* 紅方是改過的 App，他自己那支記什麼管不到 */
  noErrors(S);
}
/* 少兩步：紅方一次悔兩步（連黑方那步一起） */
async function undoTwo(src) {
  const { S, red, black, gid } = await game(src);
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "h0g2"], [black, "i9h9"], [red, "e2e6"]]);
  const before = mv(black.net.game()); assert.equal(before.length, 5);
  red.net.update(n => { n.moves.pop(); n.moves.pop(); n.draw = null }); await S.run(1500);
  assert.equal(red.net.game().moves.length, 3);
  deq(mv(black.net.game()), before, "少兩步也不收");
  assert.ok(black.net.suspicious().some(x => x.gid === gid), "記一筆可疑事件");
  noErrors(S);
}
/* 改過的 App 把悔棋簽成 sync（authOk 認不出是悔棋）：okNext 照樣擋、gameIn 記可疑事件 */
async function undoMislabeled(src) {
  const { S, red, black, gid } = await game(relabel(src));
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "e2e6"]]);
  const before = mv(black.net.game());
  red.net.update(n => { n.moves.pop(); n.draw = null }); await S.run(1500);
  assert.equal(red.net.game().moves.length, 2);
  deq(mv(black.net.game()), before, "簽成 sync 的悔棋也不收");
  assert.ok(black.net.suspicious().some(x => x.gid === gid && /悔棋/.test(x.why)), "記成「單方面悔棋」的可疑事件");
  noErrors(S);
}
/* 對方是舊版 App（簽名以前的 net.js，這盤標 legacy、不驗簽）：舊版送悔棋，新版不收、記可疑事件 */
async function undoLegacy(src) {
  const { S, A, K, red, black, gid } = await game(src, { A: { src: LEGACY } });
  const L = A, N = K; assert.equal(N.net.signState(), "legacy");
  if (L === red) await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "e2e6"]]); else await play(S, [[red, "h2e2"], [black, "h9g7"]]);
  const before = mv(N.net.game());
  L.net.update(n => { n.moves.pop(); n.draw = null }); await S.run(1500);
  assert.equal(L.net.game().moves.length, before.length - 1, "舊版那支自己悔掉了");
  deq(mv(N.net.game()), before, "新版不收舊版送來的悔棋");
  assert.ok(N.net.suspicious().some(x => x.gid === gid && /悔棋/.test(x.why)), "記成「單方面悔棋」的可疑事件");
  noErrors(S);
}
/* 合法的動作照收：落子、提和、同意和（終局）雙方一致、照常計分 */
async function drawOk(src) {
  const { S, red, black } = await game(src);
  await play(S, [[red, "h2e2"], [black, "h9g7"], [red, "h0g2"]]);
  deq(mv(black.net.game()), mv(red.net.game()), "落子雙方一致");
  red.net.update(n => { n.draw = "r" }); await S.run(1500);
  assert.equal(black.net.game().draw, "r", "黑方收到紅方提和");
  black.net.update(n => { n.result = { w: null, why: "雙方同意和棋" }; n.draw = null }); await S.run(1500);
  assert.ok(red.net.game().result && red.net.game().result.w === null && !red.net.game().result.abort, "紅方收到同意和棋");
  deq(red.hist().map(h => h.res), black.hist().map(h => h.res), "雙方都記同一個結果"); assert.equal(red.hist().length, 1, "和棋照常計分");
  deq(black.net.suspicious(), []); deq(red.net.suspicious(), []);
  noErrors(S);
}
/* 跳號補齊照樣通過：黑方漏了紅方開再來一局那份（rev R+1），又收到新局第一步（R+2），先暫放、用 nd 補齊（同 test-net-link.js ④） */
async function gapOk(src) {
  const { S, B, gid, ...t0 } = await game(src);
  await play(S, [[t0.red, "h2e2"], [t0.black, "h7e7"]]);
  t0.black.net.update(n => { n.result = { w: "r", why: "黑方認輸" }; n.draw = null }); await S.run(1500);
  const red = t0.black, black = t0.red, R = red.net.game().rev, d0 = B.deliver, re = new RegExp(`"rev":${R + 1}[,}]`);
  B.deliver = (c, bytes) => { if (c.P === black) { const s = Buffer.from(bytes).toString("utf8"); if (s.includes(`/g/${gid}/s`) && re.test(s)) return } d0(c, bytes) };
  red.net.update(n => { const t = n.red; n.red = n.black; n.black = t; n.moves = []; n.result = null; n.draw = null; n.id = "undo-gap-1" }); await S.run(300);
  move(red, "b0c2"); await S.run(300);
  assert.ok(await S.until(() => black.net.game().id === "undo-gap-1" && black.net.game().moves.length === 1 && black.net.game().rev === red.net.game().rev, 8000), "8 秒內補齊");
  deq(core(black.net.game()), core(red.net.game()));
  assert.ok(black.net.linkStats().gap >= 1 && black.net.linkStats().nd >= 1, "有暫放、有跟對方要");
  deq(black.net.suspicious(), [], "不是可疑事件");
  noErrors(S);
}

test("PA016：紅方單方面悔一步，黑方、觀眾都不收，盤面不變、記可疑事件；紅方不再走，黑方判他超時、記勝", () => undoOne());
test("PA016：一次悔兩步也不收", () => undoTwo());
test("PA016：改過的 App 把悔棋簽成別種動作（sync），照樣不收、記成單方面悔棋", () => undoMislabeled());
test("PA016：舊版 App（不驗簽的 legacy 局）送悔棋，新版不收、記可疑事件", () => undoLegacy());
test("合法的動作照收：落子、提和、同意和棋，雙方一致、照常計分、沒有可疑事件", () => drawOk());
test("合法的跳號補齊照收：漏了中間一份（再來一局），暫放、用 nd 補齊後照 rev 套用", () => gapOk());
test("〔原始碼〕okNext 不再有「對方悔掉他自己的一步」那條；authOk 的悔棋一律不收", () => {
  assert.ok(!NET_SRC.includes(`else if(B.length===A.length-1)`), "okNext 不能再收少一步");
  assert.ok(NET_SRC.includes(`if(A==="undo")return false;`));
});

/* 改壞驗證：[名稱, 改前（修好的寫法）, 改後, 要失敗的情境] */
const MUT = [
  ["okNext 改回「收對方悔掉他自己的一步」", `    else if(B.length!==A.length)return false;   /* 玩法盤查 PA016`, `    else if(B.length===A.length-1){if(a.cup||((A.length-1)%2?o!=="b":o!=="r"))return false}\n    else if(B.length!==A.length)return false;   /* 玩法盤查 PA016`, undoMislabeled],
  ["okNext 改回（舊版局）", `    else if(B.length!==A.length)return false;   /* 玩法盤查 PA016`, `    else if(B.length===A.length-1){if(a.cup||((A.length-1)%2?o!=="b":o!=="r"))return false}\n    else if(B.length!==A.length)return false;   /* 玩法盤查 PA016`, undoLegacy],
  ["authOk 改回「悔棋是被悔那步的人簽就收」", `if(A==="undo")return false;`, `if(A==="undo"&&moverOf(n)!==s)return false;`, undoOne],
  ["gameIn 拿掉「步數變少記可疑事件」", `if(x.id===G.id&&x.moves.length<G.moves.length)sgBad(x,"對方單方面悔棋（線上對戰不能悔棋）");else if(x.rev>G.rev+1)`, `if(x.rev>G.rev+1)`, undoLegacy],
];
for (const [name, a, b, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  const i = NET_SRC.indexOf(a); assert.ok(i >= 0 && NET_SRC.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
  const src = NET_SRC.slice(0, i) + b + NET_SRC.slice(i + a.length); assert.notEqual(src, NET_SRC, "要真的改到");
  console.log(`改壞「${name}」：net.js 第 ${NET_SRC.slice(0, i).split("\n").length} 行\n  改前：${a}\n  改後：${b || "（刪掉）"}`);
  await assert.rejects(run(src), "改壞後情境要失敗");
  await run();   // 對照組：同一個情境用真正的 net.js 要過
});
