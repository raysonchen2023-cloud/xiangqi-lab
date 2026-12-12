// 玩法盤查 PA061（12/13，P1）＋ PA063（同一區，P2）：我送出的邀請對方一直沒回，之後才按「接受」。
//   PA061 以前：我已經接受丙的邀請、下到一半，乙才按「接受」，我的手機照樣開新局、把我拉去跟乙下，跟丙那盤沒有任何提示就丟下（丙等 3 分鐘判我超時、他加分）。
//   PA063 以前：把「已送出邀請」的卡片關掉（不等於取消）改按「隨機配對」，手動邀請還掛著（pending），tryMatch 永遠不配、別人來配對也被我的手機自動婉拒。
//   修法（src/net.js）：
//     ①接受別人的邀請（respond）、去觀戰或進擂台（watch）、改按隨機配對（seek）、改邀請別人（invite）時，先撤掉自己還掛著的手動邀請（dropPend，跟「取消邀請」一樣送 cancel 給對方）
//     ②收到自己送過的邀請（sentG）晚到的「接受」，或我正在下別盤：不開局，回 cancel 給他（我正在下、或正在等開局時帶 busy）
//     ③接受邀請後正在等開局（waitGame）的那一方，收到「他」回的 cancel：馬上結束等待（matchfail 帶 why＝busy／cancel），不用空等 12 秒、也不會進一盤空局；
//       別人冒他的名義送 cancel、或冒乙送「接受」都不理
//   02-shell.js 的 matchfail 視窗照 why 跳「對方已經在下別盤／已經撤回邀請，這盤沒有開始」（有英文）。
//   驗：①PA061 主情境 ②邀請掛著時去觀戰 ③邀請乙沒回、改邀請丙 ④PA063 隨機配對配得到 ⑤我按「取消邀請」後他才按接受 ⑥正常邀請照常開局
//       ⑦冒名的 cancel、接受不理（對方等不到開局照舊 12 秒後結束） ⑧畫面字句與英文
//   用 tools/net-harness.js：vm 載入 App 真正的 src/net.js，WebSocket 接記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
//   畫面那一行從 m/02-shell.js 原檔擷取（不另外寫一份）。
//   改壞驗證：把每一處修法換回修正前的寫法，對應的情境要失敗（同一情境用真的 src/net.js 當對照組要過）。
// 用法：node source/run-tests.js test-net-invite-stale-1213.js
"use strict";
const { assert, test, fs, path, LAB, ROOT, NET_SRC, world, phone, move, noErrors } = require("./net-harness.js");
const M = path.join(LAB, "../xiangqi-db/m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SHELL = rd("02-shell.js"), I18N = rd("07i18n.js");
const TX_BUSY = "對方已經在下別盤，這盤沒有開始", TX_GONE = "對方已經撤回邀請，這盤沒有開始";

/* 一支手機上線，記下收到的事件 */
function mk(S, B, id, name, src) {
  const P = phone(S, B, { id, name, ...(src ? { src } : {}) });
  P.ev = []; P.inv = []; P.fail = []; P.cx = [];
  for (const e of ["start", "matched", "matchfail", "cancel", "reply"]) P.net.on(e, x => { P.ev.push(e); if (e === "matchfail") P.fail.push({ x: JSON.parse(JSON.stringify(x)), at: S.now }); if (e === "cancel") P.cx.push(x.from && x.from.id) });
  P.net.on("invite", x => P.inv.push(x));
  P.net.start(); return P;
}
async function three(src, more) {
  const { S, B } = world();
  const A = mk(S, B, "aaaa1111", "甲", src), K = mk(S, B, "bbbb2222", "乙", src), C = mk(S, B, "cccc3333", "丙", src);
  const D = more ? mk(S, B, "dddd4444", "丁", src) : null;
  await S.run(2500);
  return { S, B, A, K, C, D };
}
const opp = P => { const g = P.net.game(); return g ? (g.red.id === P.id ? g.black.id : g.red.id) : null };
/* 乙按「接受」之後：多久收到 matchfail、帶什麼 */
/* pre：3 秒後先檢查邀請的那一方（甲）有沒有被拉走，再檢查乙 */
async function lateAccept(t, P, inv, why, pre) {
  const at = t.S.now; P.ev.length = 0; P.fail.length = 0;
  P.net.respond(inv, true);
  await t.S.run(3000);
  if (pre) pre();
  assert.equal(P.fail.length, 1, P.net.me().name + "按接受後 3 秒內要收到明確結果（matchfail），不能空等 12 秒；實際事件 " + JSON.stringify(P.ev));
  assert.equal(P.fail[0].x.why, why, "結果的原因");
  assert.equal(P.fail[0].x.auto, false);
  assert.ok(P.fail[0].at - at < 3000, "3 秒內");
  assert.equal(P.net.active(), false, "沒有進一盤空局"); assert.equal(P.net.game(), null);
  assert.ok(!P.ev.includes("start"), "沒有開局");
}
/* 甲、丙下一盤（丙邀請、甲接受），走 4 步 */
async function acceptAndPlay(t) {
  const { S, A, C } = t;
  C.net.invite({ id: A.id, name: "甲" }); await S.run(800);
  const x = A.inv.find(v => v.from.id === C.id); assert.ok(x, "甲收到丙的邀請");
  A.net.respond(x, true); await S.run(2000);
  assert.equal(opp(A), C.id, "甲跟丙開局"); assert.equal(opp(C), A.id);
  const red = A.net.side() === "r" ? A : C, black = red === A ? C : A;
  for (const [P, u] of [[red, "h2e2"], [black, "h9g7"], [red, "h0g2"], [black, "i9h9"]]) { move(P, u); await S.run(1200) }
  assert.equal(A.net.game().moves.length, 4); assert.equal(C.net.game().moves.length, 4);
  return { red, black };
}

/* ① PA061：甲邀請乙（乙沒回），甲接受丙的邀請下到第 4 步，乙才按接受 → 甲不被拉走、丙那盤照常；乙馬上收到「對方已經在下別盤」 */
async function inGame(src) {
  const t = await three(src), { S, A, K, C } = t;
  A.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  assert.equal(K.inv.length, 1, "乙收到甲的邀請");
  const { red, black } = await acceptAndPlay(t);
  const cx = K.cx.slice();
  A.ev.length = 0;
  await lateAccept(t, K, K.inv[0], "busy", () => {
    assert.equal(opp(A), C.id, "甲還在跟丙那盤（以前被拉去跟乙開新局）：甲的對手 " + opp(A) + "、甲事件 " + JSON.stringify(A.ev));
    assert.equal(A.net.game().moves.length, 4); assert.equal(A.net.game().result, null);
    assert.ok(!A.ev.includes("start"), "甲沒有被拉去開新局：" + JSON.stringify(A.ev));
  });
  assert.deepEqual(cx, [A.id], "甲接受丙的邀請時，就撤掉給乙的邀請（乙收到「取消了邀請」）");
  assert.equal(C.net.oppOnline(), true, "丙看甲還在這盤");
  move(red, "c3c4"); await S.run(1500);
  assert.equal(black.net.game().moves.length, 5, "甲丙接著照常下");
  assert.deepEqual([A.hist().length, C.hist().length], [0, 0], "沒有記任何勝負");
  noErrors(S);
}
/* ② 邀請掛著時去觀戰（擂台也走 watch）：乙晚按接受 → 甲還在看那盤，乙收到「已經撤回邀請」 */
async function watching(src) {
  const t = await three(src, true), { S, A, K, C, D } = t;
  C.net.invite({ id: D.id, name: "丁" }); await S.run(800);
  D.net.respond(D.inv[0], true); await S.run(2000);
  const cd = C.net.game().gid;
  A.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  A.net.watch(cd); await S.run(2000);
  assert.deepEqual(K.cx, [A.id], "甲去觀戰時撤掉給乙的邀請");
  A.ev.length = 0;
  await lateAccept(t, K, K.inv[0], "cancel");
  assert.equal(A.net.gid(), cd, "甲還在看丙丁那盤"); assert.equal(A.net.side(), null, "甲是觀眾");
  assert.ok(!A.ev.includes("start"), "甲沒有被拉去開新局");
  noErrors(S);
}
/* ③ 邀請乙沒回，改邀請丙、丙接受開局；乙晚按接受 → 甲還在跟丙那盤，乙收到「對方已經在下別盤」 */
async function reinvite(src) {
  const t = await three(src), { S, A, K, C } = t;
  A.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  A.net.invite({ id: C.id, name: "丙" }); await S.run(800);
  assert.deepEqual(K.cx, [A.id], "改邀請丙時撤掉給乙的邀請");
  const x = C.inv.find(v => v.from.id === A.id); C.net.respond(x, true); await S.run(2000);
  assert.equal(opp(A), C.id, "甲跟丙開局");
  A.ev.length = 0;
  await lateAccept(t, K, K.inv[0], "busy");
  assert.equal(opp(A), C.id, "甲還在跟丙那盤"); assert.ok(!A.ev.includes("start"));
  noErrors(S);
}
/* ④ PA063：邀請乙沒回、把等待卡片關掉（不等於取消），改按隨機配對；丙也在找 → 15 秒內配到，乙收到取消；別人來配對不會被婉拒 */
async function seekAfterInvite(src) {
  const t = await three(src), { S, A, K, C } = t;
  A.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  A.net.seek(true); C.net.seek(true);
  assert.ok(await S.until(() => opp(A) === C.id && opp(C) === A.id, 15000), "15 秒內甲、丙配對成功（以前永遠配不到）：甲 seeking " + A.net.seeking() + "、丙 seeking " + C.net.seeking());
  assert.deepEqual(K.cx, [A.id], "改按隨機配對時撤掉給乙的邀請");
  await S.run(1500);
  assert.ok(A.ev.includes("matched") && C.ev.includes("matched"));
  await lateAccept(t, K, K.inv[0], "busy");
  assert.equal(opp(A), C.id, "乙晚按接受，甲還在跟丙那盤");
  noErrors(S);
}
/* ⑤ 我按「取消邀請」之後，他才按接受（取消還沒傳到、或他沒看到）→ 他馬上收到「已經撤回邀請」，我這邊什麼都沒開 */
async function cancelledRace(src) {
  const t = await three(src), { S, A, K } = t;
  A.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  A.net.cancelInvite(); await S.run(800);
  assert.deepEqual(K.cx, [A.id], "乙收到取消");
  A.ev.length = 0;
  await lateAccept(t, K, K.inv[0], "cancel");
  assert.equal(A.net.active(), false, "甲沒有開局"); assert.ok(!A.ev.includes("start"));
  noErrors(S);
}
/* ⑥ 正常邀請：乙按接受照常開局，雙方都沒收到取消 */
async function normal(src) {
  const t = await three(src), { S, A, K } = t;
  A.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  K.net.respond(K.inv[0], true); await S.run(2000);
  assert.equal(opp(A), K.id); assert.equal(opp(K), A.id);
  assert.ok(A.ev.includes("start"), "甲收到「對方接受了」");
  assert.deepEqual([A.cx, K.cx, K.fail], [[], [], []]);
  await S.run(15000); assert.deepEqual(K.fail, [], "開局後不會被 12 秒的等待逾時打斷");
  noErrors(S);
}
/* ⑦ 冒名：丁拿乙那則邀請的 gid 冒送「接受」給甲，甲不回、也不因此忘掉乙那則（乙晚按照樣收到結果）；
     乙接受甲的邀請後甲剛好斷線，丁冒甲的名義送 cancel 給乙，乙不理，照舊 12 秒後才結束等待 */
async function forged(src) {
  const t = await three(src, true), { S, B, A, K, C, D } = t;
  const sent = []; const pub0 = B.publish; B.publish = (topic, payload, retain, from) => { if (from && from.P === A && topic.startsWith(ROOT + "/i/")) sent.push(topic.slice(ROOT.length + 3) + ":" + JSON.parse(payload).type); return pub0(topic, payload, retain, from) };
  A.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  const gid = K.inv[0].gid;
  C.net.invite({ id: A.id, name: "甲" }); await S.run(800); A.net.respond(A.inv.find(v => v.from.id === C.id), true); await S.run(2000);
  sent.length = 0;
  B.publish(`${ROOT}/i/${A.id}`, JSON.stringify({ type: "accept", gid, from: { id: D.id, name: "丁", rules: K.inv[0].from.rules }, at: S.now }), false, null); await S.run(1500);
  assert.deepEqual(sent, [], "冒名的接受：甲不回任何訊息");
  assert.equal(opp(A), C.id);
  await lateAccept(t, K, K.inv[0], "busy");
  /* 第二段：甲邀請丙以外的新對象丁，丁按接受的同時甲斷線（對局送不出去），丙冒甲送 cancel 給丁 */
  const { S: S2, B: B2 } = world();
  const A2 = mk(S2, B2, "aaaa1111", "甲", src), D2 = mk(S2, B2, "dddd4444", "丁", src), C2 = mk(S2, B2, "cccc3333", "丙", src);
  await S2.run(2500);
  A2.net.invite({ id: D2.id, name: "丁" }); await S2.run(800);
  A2.offline();
  const at = S2.now; D2.net.respond(D2.inv[0], true); await S2.run(800);
  B2.publish(`${ROOT}/i/${D2.id}`, JSON.stringify({ type: "cancel", gid: D2.inv[0].gid, busy: 1, from: { id: C2.id, name: "甲" }, at: S2.now }), false, null);
  await S2.run(3000);
  assert.deepEqual(D2.fail, [], "冒名的 cancel：丁照舊在等開局");
  assert.equal(D2.net.active(), true);
  await S2.run(10000);
  assert.equal(D2.fail.length, 1, "照舊 12 秒等不到才結束"); assert.equal(D2.fail[0].x.why, undefined, "逾時結束不帶原因（跟以前一樣）"); assert.ok(D2.fail[0].at - at >= 11000);
  assert.ok(D2.cx.includes(C2.id), "冒名的 cancel 照舊只跳「取消了邀請」");
}

test("PA061：邀請乙沒回、接受丙的邀請下到一半，乙才按接受 → 甲不被拉走、丙那盤照常；乙 3 秒內收到「對方已經在下別盤」", () => inGame());
test("PA061：邀請掛著時去觀戰（擂台也走同一條），乙晚按接受 → 甲還在看那盤；乙收到「已經撤回邀請」", () => watching());
test("PA061：邀請乙沒回、改邀請丙開局，乙晚按接受 → 甲還在跟丙那盤", () => reinvite());
test("PA063：邀請乙沒回、關掉等待卡片改按隨機配對 → 15 秒內配到，乙收到取消", () => seekAfterInvite());
test("PA061：按「取消邀請」後對方才按接受 → 他馬上收到「已經撤回邀請」，我這邊沒開局", () => cancelledRace());
test("PA061：正常邀請照常開局，不多送取消、不被等待逾時打斷", () => normal());
test("PA061：冒名的接受、cancel 一律不理（對方等不到開局照舊 12 秒才結束）", () => forged());

/* ⑧ 畫面：matchfail 那一行（02-shell.js 原文）照 why 跳對的字；兩句都有英文 */
test("〔混合〕PA061：matchfail 視窗照原因跳「已經在下別盤／已經撤回邀請」，兩句都有英文", () => {
  const m = /^\s*XQNet\.on\("matchfail",x=>\{[^\n]*?\}\);/m.exec(SHELL); assert.ok(m, "02-shell.js 要找得到 matchfail 那一行");
  const run = x => { let f = null, said = null; const loc = { hash: "#/pvp" }; new Function("XQNet", "toast", "location", m[0])({ on: (e, g) => { if (e === "matchfail") f = g } }, s => { said = s }, loc); f(x); return [said, loc.hash] };
  assert.deepEqual(run({ auto: false, why: "busy" }), [TX_BUSY, "#/lobby"]);
  assert.deepEqual(run({ auto: false, why: "cancel" }), [TX_GONE, "#/lobby"]);
  assert.deepEqual(run({ auto: false }), ["對方離開了，這盤沒有開始", "#/lobby"], "逾時照舊");
  assert.deepEqual(run({ auto: true, why: "busy" }), ["對方離開了，繼續幫你找對手…", "#/lobby"], "隨機配對照舊繼續找");
  for (const k of [TX_BUSY, TX_GONE]) assert.match(I18N, new RegExp(JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ':"[^"]*didn\'t start"'), "07i18n.js 要有英文：" + k);
});

/* 改壞驗證：[名稱, [[改前（修好的寫法）, 改後（修正前的寫法）]…], 要失敗的情境] */
const ACC_NEW = `else if(x.type==="accept"&&sentG.get(x.gid)===String(x.from.id)&&(!pending||pending.gid!==x.gid||playing())){`;
const MUT = [
  ["respond 接受時不撤邀請", [["if(ok){endOnLeave();dropPend()}", "if(ok)endOnLeave();"]], inGame],
  ["晚到的接受不回覆（拿掉 sentG 那一支）", [[ACC_NEW, `else if(false){`]], inGame],
  ["整個修正前：respond 不撤邀請、收到接受只看 pending（甲被拉去跟乙開局）", [["if(ok){endOnLeave();dropPend()}", "if(ok)endOnLeave();"], [ACC_NEW, `else if(false){`]], inGame],
  ["watch 不撤邀請", [["watch(gid){endOnLeave();dropPend();", "watch(gid){endOnLeave();"]], watching],
  ["invite 不撤舊邀請", [["invite(to){seeking=0;dropPend();", "invite(to){seeking=0;"]], reinvite],
  ["seek 不撤手動邀請（PA063）", [["if(on&&pending&&!pending.auto)dropPend();", ""]], seekAfterInvite],
  ["等開局那一方收到 cancel 不結束等待", [[`else if(x.type==="cancel"&&waitA&&waitA.gid===x.gid&&waitA.from===String(x.from.id))`, `else if(false)`]], cancelledRace],
  ["等開局那一方不看 cancel 是誰送的", [[`waitA.from===String(x.from.id))waitEnd`, `true)waitEnd`]], forged],
  ["晚到的接受不看是誰送的", [[`sentG.get(x.gid)===String(x.from.id)&&`, `sentG.has(x.gid)&&`]], forged],
];
for (const [name, subs, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  let src = NET_SRC;
  console.log(`改壞「${name}」：`);
  for (const [a, b] of subs) {
    const i = src.indexOf(a); assert.ok(i >= 0 && src.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
    console.log(`  net.js 第 ${src.slice(0, i).split("\n").length} 行\n    改前：${a}\n    改後：${b}`);
    src = src.slice(0, i) + b + src.slice(i + a.length);
  }
  assert.notEqual(src, NET_SRC, "要真的改到");
  await assert.rejects(run(src), e => { console.log(`  → ${run.name} 失敗（預期）：${String(e && e.message).split("\n")[0]}`); return true });
  await run();   // 對照組：同一個情境用真正的 net.js 要過
});
