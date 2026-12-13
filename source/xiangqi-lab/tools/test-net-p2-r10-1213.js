// 玩法盤查第 10 輪線上對戰（12/13）：PA047（P1）＋PA055、PA062、PA064、PA076、PA077、PA078、PA104（P2）
//   PA047 對方已回大廳（或停在結果視窗沒動），我按「再來一局」，3 分鐘後判他超時、我拿積分，可以一直刷。
//         修法（src/net.js rmNote／rmIn／rmFree）：記下每一輪再來一局是誰按的；再來一局的盤、被判超時的人一步都沒走（不到 2 步）而且沒按再來一局＝沒同意：照樣判超時、不計分。
//   PA055 斷線幾秒時按認輸／同意和，對方同時走了一步：連回後兩支手機永遠對不上。修法（revSib）：同一個 rev 的兩份「下一步」，照 revPick 選同一份，輸的那邊改用贏的那份。
//         斷線中（status 不是 up）按「再來一局」先擋（local.js），連上、對齊後再按。
//   PA062 按了隨機配對還在找對手時接受別人的邀請，下完又自己掛回「正在找對手」被配走。修法：接受邀請也停掉隨機配對（respond）。
//   PA064 對方提和後又收回（或走了一步），我按還開著的視窗「拒絕」反而變成我提和。修法：local.js 拒絕時提和已不在就什麼都不做；09b-preload 提和不在了就收掉視窗。
//   PA076 輪到我走、對方切出去 90 秒，我就能按「判和（不計分）」洗掉快輸的盤。修法：canAbort 只在輪到對方時給（peerInfo）；07hs-netsig 說明改寫。
//   PA077 對局中收到邀請、對方已撤回，視窗還開著，按接受→確定，手上這盤白輸。修法：撤回時把邀請視窗、按接受後的確認視窗一起收掉（02-shell）；
//         net.js 記下撤回的邀請（ivCancel），正在下棋時 respond 不接受已撤回的邀請。
//   PA078 我走完就離線，對方走一步、等 3 分鐘判我超時後回大廳；我回來時反過來判他超時，兩邊各記一勝。
//         修法（okNext）：我剛連回來時，對方那份「我超時」若照這一手起算時間（含存下的快照時間）確實到了 3 分鐘，就收下。
//   PA104 判對方超時、跳出結果視窗，他那一步晚到、判決撤銷，視窗還開著，按「回大廳」就判我離開算輸。
//         修法（09b-preload）：結果不見了就收掉結果視窗；「回大廳」先看這盤是不是又在下了，是就跟「離開這盤」一樣先確認（resLobby）。
//   連線用 tools/net-harness.js：vm 載入 App 真正的 src/net.js，WebSocket 接記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
//   再來一局、落子、提和、認輸用 src/local.js netPvp 原文；畫面程式從 m/*.js 原檔擷取，放在假環境裡跑（modal 只記錄、不畫）。
//   改壞驗證：每一處修法換回 main 版的寫法，對應的情境要失敗（同一情境用修好的原檔當對照組要過）。
// 用法：node source/run-tests.js test-net-p2-r10-1213.js
"use strict";
const { assert, test, fs, path, vm, LAB, J, NET_SRC, MV, world, startGame, phone, memStorage, move, core, noErrors } = require("./net-harness.js");
const M = path.join(LAB, "../xiangqi-db/m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SRC0 = { net: NET_SRC, local: fs.readFileSync(path.join(LAB, "src/local.js"), "utf8"), shell: rd("02-shell.js"), util: rd("00-util.js"), preload: rd("09b-preload.js"), netsig: rd("07hs-netsig.js"), i18n: rd("07i18n.js") };
const cut = (s, from, to, what) => { const i = s.indexOf(from); assert.ok(i >= 0, what + "：找不到開頭 " + from); const j = s.indexOf(to, i + from.length); assert.ok(j > i, what + "：找不到結尾 " + to); return s.slice(i, j) };
const res = P => { const g = P.net.game(); return g && g.result ? { w: g.result.w, why: g.result.why } : null };
const hs = P => P.hist().map(h => h.res + ":" + h.why + ":" + h.n);
const pts = P => P.net.rating().pts;
const TX_ACCEPT = "你有一盤進行中的對局，接受邀請會判你離開對局、算輸，確定？";

/* 這支手機的 api("/pvp/…")＝local.js 的 netPvp 原文；手機裡的 new Date() 也走假時鐘（新局的對局 id 用它） */
const FAKE_DATE = "(function(){const D0=Date;Date=class extends D0{constructor(...a){if(a.length)super(...a);else super(__S.now)}};Date.now=()=>__S.now})();";
function wire(P, src) {
  const L = (src || SRC0).local, i0 = L.indexOf("async function netPvp(p,b){"), i1 = L.indexOf("\n    return netState()}", i0);
  assert.ok(i0 >= 0 && i1 > i0, "src/local.js 找不到 netPvp");
  vm.runInContext(FAKE_DATE + "(function(){const C=XQCore,{legal,stateRebuild,stateApply,judgeState,opp}=XQCore,PLAYER={r:'紅方',b:'黑方'};const netBuild=()=>{const g=XQNet.game();if(!g)return null;const S={moves:g.moves.map(([f,t])=>({f,t})),rc:g.rc||null};stateRebuild(S);return{S,g}};const netState=()=>{const g=XQNet.game();return g?{draw:g.draw,result:g.result}:null};" + L.slice(i0, i1 + "\n    return netState()}".length) + ";window.__api=netPvp})();", P.ctx);
  const f = (u, b) => P.ctx.__api(u, b || {}); f.mv = u => f("/pvp/move", { f: MV(u)[0], t: MV(u)[1] }); return f;
}
const open = async (src, tc, seed) => { const { S, B } = world(), s = (src || SRC0).net, sd = o => seed ? { seed: seed + o } : {}; const t = await startGame(S, B, { tc: tc || 10, A: { src: s, ...sd(0) }, K: { src: s, ...sd(7) } }); return { S, B, ...t, R: wire(t.red, src), K: wire(t.black, src) } };
/* 12/13 #788 複審：net.js 重連等待（backoff）最長約 72 秒，以前寫死等 60 秒，種子 36、83 這種重連比較慢的就紅。改成等 status 變 up（最多 3 分鐘），連上後再給 15 秒交換狀態 */
const backOnline = async (S, P) => { P.online(); assert.ok(await S.until(() => P.net.status() === "up", 3 * 60000), "3 分鐘內要連得回來"); await S.run(15000) };
const reopen = async (S, B, P, name, src) => { const again = phone(S, B, { id: P.id, name, storage: P.storage, idb: P.idb, hash: "#/pvp", src: (src || SRC0).net }); again.net.start(); await S.run(4000); return again };

/* ---------- PA047：對方沒按再來一局、一步都沒走：判超時、不計分 ---------- */
async function rematchAbsent(src, mode) {
  const t = await open(src), { S, red, black, R, K } = t;
  await R.mv("h2e2"); await S.run(1200); await K.mv("h9g7"); await S.run(1200); await K("/pvp/resign"); await S.run(1500);
  assert.deepEqual(J([hs(red), hs(black)]), [["w:黑方認輸:2"], ["l:黑方認輸:2"]], "第一盤黑方認輸，照常計分");
  const p0 = [pts(red), pts(black)];
  if (mode === "left") { black.net.leave(); await S.run(3000) }
  await R("/pvp/new"); await S.run(2000);
  assert.equal(red.net.side(), "b", "按再來一局的人換執黑，輪到對方（紅）先走");
  if (mode === "present") assert.equal(black.net.game().moves.length, 0, "對方手機收到新局（停在結果視窗沒動）");
  await S.run(3 * 60000 + 10000);
  assert.deepEqual(res(red), { w: "b", why: "紅方超過 3 分鐘沒走，超時判負" }, "照樣判超時（這盤結束）");
  assert.deepEqual(J([hs(red), hs(black)]), [["w:黑方認輸:2"], ["l:黑方認輸:2"]], "再來一局對方沒同意、一步都沒走：兩邊都不多記這一盤（以前我多記一勝、對方多記一敗）");
  assert.deepEqual([pts(red), pts(black)], p0, "積分沒變");
  /* 再按一次再來一局，我執紅、走一步，對方還是不在：一樣不計分 */
  await R("/pvp/new"); await S.run(1500); assert.equal(red.net.side(), "r"); await R.mv("h2e2"); await S.run(3 * 60000 + 10000);
  assert.deepEqual(res(red), { w: "r", why: "黑方超過 3 分鐘沒走，超時判負" });
  assert.deepEqual(J([hs(red), hs(black), pts(red), pts(black)]), J([["w:黑方認輸:2"], ["l:黑方認輸:2"], ...p0]), "第二次刷也不計分");
  noErrors(S);
}
/* 對照：對方收到再來一局、走了一步，換按的人自己不走 → 他超時照舊計分（按了再來一局＝同意） */
async function rematchMoved(src) {
  const t = await open(src), { S, red, black, R, K } = t;
  await R.mv("h2e2"); await S.run(1200); await K.mv("h9g7"); await S.run(1200); await K("/pvp/resign"); await S.run(1500);
  await R("/pvp/new"); await S.run(2000);
  await K.mv("h2e2"); await S.run(3 * 60000 + 10000);
  assert.deepEqual(res(red), { w: "r", why: "黑方超過 3 分鐘沒走，超時判負" }, "按再來一局的人（執黑）自己 3 分鐘沒走");
  assert.deepEqual(res(black), res(red));
  assert.deepEqual(J([hs(red)[0], hs(black)[0]]), ["l:黑方超過 3 分鐘沒走，超時判負:1", "w:黑方超過 3 分鐘沒走，超時判負:1"], "他自己按的再來一局：照舊計分，兩邊記的一樣");
  noErrors(S);
}
/* 對照：兩邊同時按再來一局（PA075 那種，各開一份、收斂成同一份）＝兩個人都同意：0 步超時照舊計分 */
async function rematchBoth(src) {
  const t = await open(src), { S, red, black, R, K } = t;
  await R.mv("h2e2"); await S.run(1200); await K.mv("h9g7"); await S.run(1200); await R("/pvp/resign"); await S.run(5000);
  const h0 = [red.hist().length, black.hist().length];
  await S.run(1000 - S.now % 1000);
  await R("/pvp/new"); await S.run(5); await K("/pvp/new"); await S.run(8000);
  assert.equal(red.net.game().id, black.net.game().id, "收斂成同一盤");
  await S.run(200000);
  const g = red.net.game(); assert.ok(g.result && g.result.timeout, "新紅方 3 分鐘沒走，超時");
  assert.deepEqual([red.hist().length, black.hist().length], [h0[0] + 1, h0[1] + 1], "兩個人都按了再來一局：照舊計分");
  noErrors(S);
}

/* ---------- PA055：斷線中認輸／同意和，對方同時走了一步 ---------- */
async function open4(src) { const t = await open(src), { S, R, K } = t; for (const [api, u] of [[R, "h2e2"], [K, "h9g7"], [R, "h0g2"], [K, "i9h9"]]) { await api.mv(u); await S.run(1200) } return t }
async function flakyConverge(src, kind) {
  const t = await open4(src), { S, red, black, R, K } = t;
  if (kind === "draw") { await R("/pvp/draw", { side: "r" }); await S.run(1500); assert.equal(black.net.game().draw, "r", "黑方收到紅方提和") }
  black.offline(); await S.run(3000);
  if (kind === "draw") await K("/pvp/draw"); else await K("/pvp/resign");
  await R.mv("i0h0"); await S.run(5000); black.online();
  await S.run(5 * 60000);
  assert.deepEqual(core(red.net.game()), core(black.net.game()), "連回 5 分鐘：兩支手機收斂成同一份（以前一邊已結束、一邊還在等）");
  const want = kind === "draw" ? { w: null, why: "雙方同意和棋" } : { w: "r", why: "黑方認輸" };
  assert.deepEqual(res(red), want, "斷線那方的" + (kind === "draw" ? "同意和" : "認輸") + "成立（跟兩邊都連著線時一樣）");
  assert.deepEqual(J([hs(red), hs(black)]), kind === "draw" ? [["d:雙方同意和棋:4"], ["d:雙方同意和棋:4"]] : [["w:黑方認輸:4"], ["l:黑方認輸:4"]], "戰績兩邊一致");
  assert.deepEqual(J([red.net.suspicious(), black.net.suspicious()]), [[], []], "沒有可疑事件");
  noErrors(S);
}
/* 斷線中（看門狗已發現）按再來一局：先擋，連上後再按 */
async function rematchOffline(src) {
  const t = await open4(src), { S, red, black, R, K } = t;
  await K("/pvp/resign"); await S.run(3000);
  black.offline(); await S.run(40000);
  assert.notEqual(black.net.status(), "up", "黑方手機已經知道斷線");
  await assert.rejects(K("/pvp/new"), /網路斷線中/, "斷線中按再來一局先擋");
  assert.equal(black.net.game().result && black.net.game().result.why, "黑方認輸", "黑方手上還是剛才那盤");
  await backOnline(S, black);
  assert.equal(black.net.status(), "up");
  await K("/pvp/new"); await S.run(3000);
  assert.equal(red.net.game().id, black.net.game().id, "連上後照常開新局");
  assert.equal(red.net.game().result, null);
  noErrors(S);
}

/* ---------- PA062：接受邀請也停掉隨機配對 ---------- */
async function seekSticky(src) {
  const { S, B } = world(), s = (src || SRC0).net;
  const mk = (id, name) => { const P = phone(S, B, { id, name, src: s }); P.ev = []; for (const e of ["start", "matched"]) P.net.on(e, () => P.ev.push(e)); P.inv = []; P.net.on("invite", x => P.inv.push(x)); P.net.start(); return P };
  const A = mk("aaaa1111", "甲"), Bp = mk("bbbb2222", "乙"), Cp = mk("cccc3333", "丙"); await S.run(2500);
  A.net.seek(true); await S.run(1500); assert.equal(A.net.seeking(), true, "甲按了隨機配對");
  Bp.net.invite({ id: A.id, name: "甲" }); await S.run(800); A.net.respond(A.inv[0], true); await S.run(2000);
  assert.equal(A.net.seeking(), false, "甲接受乙的邀請：隨機配對停掉（以前還開著）");
  const gid = A.net.game().gid, red = A.net.side() === "r" ? A : Bp, black = red === A ? Bp : A, R = wire(red, src), K = wire(black, src);
  for (const [api, u] of [[R, "h2e2"], [K, "h9g7"], [R, "h0g2"], [K, "i9h9"]]) { await api.mv(u); await S.run(1200) }
  await (Bp === red ? R : K)("/pvp/resign"); await S.run(3000);
  A.ev.length = 0; Cp.net.seek(true); await S.run(15000);
  assert.equal(A.net.game().gid, gid, "丙按隨機配對：甲沒被配走，還在剛才那盤的結果畫面");
  assert.deepEqual(A.ev, [], "甲沒有收到新局");
  assert.equal(Cp.net.game(), null, "丙沒配到甲");
  await S.run(4 * 60000);
  assert.equal(A.hist().length, 1, "甲只有剛才那一盤的紀錄（以前被配走、3 分鐘超時判負）");
  noErrors(S);
}

/* ---------- PA064：提和收回後按還開著的「拒絕」 ---------- */
async function drawStale(src, how) {
  const t = await open(src), { S, red, black, R, K } = t;
  await R.mv("h2e2"); await S.run(1200); await K.mv("h9g7"); await S.run(1200);
  await R("/pvp/draw", { side: "r" }); await S.run(1200); assert.equal(black.net.game().draw, "r", "黑方收到紅方提和（跳出同意／拒絕視窗）");
  if (how === "move") await R.mv("h0g2"); else if (how === "withdraw") await R("/pvp/draw", { side: "r" });
  await S.run(1200);
  if (how) assert.equal(black.net.game().draw, null, "紅方" + (how === "move" ? "走了一步" : "收回提和") + "，提和不在了");
  await K("/pvp/draw", { side: "r" }); await S.run(1500);   // 黑方按視窗上的「拒絕」（09b-preload 送 side＝提和方）
  assert.deepEqual([red.net.game().draw, black.net.game().draw], [null, null], "按「拒絕」後兩邊都沒有提和（以前變成黑方向紅方提和）");
  assert.deepEqual([res(red), res(black)], [null, null], "棋局照常");
  noErrors(S);
}
/* 09b-preload：提和不在了就把還開著的視窗收掉 */
function drawBoxClose(src) {
  const line = cut((src || SRC0).preload, "if(drawBox&&(", "\n", "09b-preload.js 收提和視窗");
  const f = new Function("st", "drawAsked", "drawBox", "mdUnsay", line + ";return drawBox");
  const box = () => { const b = { open: true, remove() { b.open = false } }; return b };
  let b = box(); assert.equal(f({ draw: "r", result: null, moves: [1, 2] }, "r2", b, () => { }), b, "提和還在：視窗留著"); assert.ok(b.open);
  for (const [why, st] of [["對方收回提和", { draw: null, result: null, moves: [1, 2] }], ["對方走了一步（提和自動取消）", { draw: null, result: null, moves: [1, 2, 3] }], ["換成另一次提和", { draw: "r", result: null, moves: [1, 2, 3, 4] }], ["棋局結束", { draw: "r", result: { w: "r" }, moves: [1, 2] }]]) {
    b = box(); assert.equal(f(st, "r2", b, () => { }), null, why + "：視窗收掉"); assert.equal(b.open, false, why + "：視窗真的關了");
  }
}

/* ---------- PA076：輪到我走時不給判和（不計分） ---------- */
function sigUI(P) {
  const sig = SRC0.netsig, toasts = [], loc = { hash: "#/pvp" };
  const env = { window: { XQNet: P.net }, location: loc, toast: t => toasts.push(t), Date: { now: () => P.ctx.__S.now }, document: { hidden: false }, modal() { }, console }; env.window.window = env.window;
  vm.createContext(env);
  vm.runInContext(cut(sig, "const NSG=", "/* ---- 連線狀態小卡", "07hs-netsig.js") + ";" + cut(sig, "function nsgDo(", "/* Android 三方實測 P2-1", "07hs-netsig.js nsgDo") + ";this.nsgAskSpec=nsgAskSpec;this.nsgDo=nsgDo", env);
  return { ...env, toasts };
}
async function abortOnMyTurn(src) {
  const t = await open4(src), { S, red, black } = t;
  black.offline(); await S.run(95000);
  const P = red.net.peer();
  assert.deepEqual(J({ st: P.st, oppTurn: P.oppTurn }), { st: "gone", oppTurn: false }, "對方 95 秒沒回應，現在輪到我（紅）走");
  assert.equal(P.canAbort, false, "輪到我走：不給判和／離開（不計分）（以前給）");
  const U = sigUI(red), A = U.nsgAskSpec(P);
  assert.deepEqual(J(A.opts.map(o => o.k)), ["wait", "lobby"], "視窗只有「繼續等」「回大廳（這盤保留）」");
  assert.ok(A.html.includes("輪到你走時不能判和或中止"), "說明寫清楚為什麼不能判和");
  U.nsgDo("draw"); await S.run(3000);
  assert.equal(res(red), null, "照舊按判和也不成立");
  await backOnline(S, black);
  assert.deepEqual([res(red), res(black)], [null, null], "對方回來，棋局繼續");
  assert.deepEqual([red.hist(), black.hist()], [[], []]);
  noErrors(S);
}
/* 對照：輪到對方走、他 95 秒沒回應 → 照舊可以判和（不計分） */
async function abortOnOppTurn(src) {
  const t = await open4(src), { S, red, black, R } = t;
  await R.mv("i0h0"); await S.run(1200);
  black.offline(); await S.run(95000);
  const P = red.net.peer();
  assert.deepEqual(J({ st: P.st, oppTurn: P.oppTurn, canAbort: P.canAbort }), { st: "gone", oppTurn: true, canAbort: true }, "輪到對方、他沒回應：照舊可以判和（不計分）");
  const U = sigUI(red); assert.deepEqual(J(U.nsgAskSpec(P).opts.map(o => o.k)), ["wait", "draw", "leave"]);
  U.nsgDo("draw"); assert.equal(res(red).why, "對方長時間沒回應，判和（不計分）");
  noErrors(S);
}

/* ---------- PA077：對方撤回邀請，視窗一起收掉 ---------- */
function shellUI(P, src) {
  src = src || SRC0;
  const MODALS = [], TOASTS = [], loc = { hash: "#/pvp" };
  const modal = (html, buttons, cls) => { const m = { html, buttons, cls, isConnected: true, remove() { m.isConnected = false; const i = MODALS.indexOf(m); if (i >= 0) MODALS.splice(i, 1) } }; MODALS.push(m); return m };
  const E = { XQNet: P.net, window: { XQNet: P.net }, location: loc, modal, mdUnsay() { }, toast: t => TOASTS.push(String(t)), vibrate() { }, closeSheet() { },
    lbnShow: (p, n) => (p && typeof p === "object" ? p.name : n || p) || "", isCloud: () => false, cloudTag: () => "", goGame: () => { loc.hash = "#/pvp" }, route() { }, ruleLine: undefined, lbsInviteBtn: undefined };
  const env = new Proxy(E, { has: (t, k) => typeof k === "string" && (k in t || !(k in globalThis)), get: (t, k) => k in t ? t[k] : typeof k === "string" && k in globalThis ? globalThis[k] : () => "" });
  const code = [cut(src.util, "const esc=", "\n", "00-util.js esc"), cut(src.util, "function confirmBox(", "\n", "00-util.js confirmBox"), cut(src.shell, "const NET_LEAVE_TX=", "// 不管在哪個畫面都能收到邀請", "02-shell.js netLeaveAsk"),
    cut(src.shell, `  XQNet.on("invite",x=>{`, `\n  XQNet.on("tcwait"`, "02-shell.js 邀請視窗"), cut(src.shell, `  XQNet.on("cancel"`, "\n", "02-shell.js 撤回邀請")].join("\n");
  new Function("__env", "with(__env){" + code + "\n}")(env);
  const press = (m, label) => { const b = m.buttons.find(x => x && x[0] === label); assert.ok(b, "要有「" + label + "」：" + JSON.stringify(m.buttons.map(x => x && x[0]))); m.remove(); if (b[1]) b[1]() };
  return { MODALS, TOASTS, press, loc, top: () => MODALS[MODALS.length - 1] || null };
}
async function staleInvite(src, step) {
  const t = await open4(src), { S, B } = t, K = t.red, A = t.black;   // 乙＝紅方（收到丙的邀請），甲＝黑方
  const C = phone(S, B, { id: "cccc3333", name: "丙", src: (src || SRC0).net, storage: memStorage([["xq_tc", "10"], ["xq_tcV", "2"]]) }); C.net.start(); await S.run(2000);
  let raw = null; K.net.on("invite", x => { raw = x });
  const U = shellUI(K, src);
  C.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  const inv = U.top(); assert.ok(inv && inv.html.includes("邀請你下一盤"), "乙（對局中）跳出丙的邀請");
  let ask = null;
  if (step === "asked") { U.press(inv, "接受"); ask = U.top(); assert.ok(ask && ask.html.includes(TX_ACCEPT), "按接受：先跳確認（會判你離開、算輸）") }
  C.net.cancelInvite(); await S.run(800);
  assert.ok(U.TOASTS.some(x => x.includes("取消了邀請")), "乙看到「丙 取消了邀請」");
  if (step === "asked") { assert.equal(ask.isConnected, false, "按了接受、確認視窗還開著時對方撤回：確認視窗一起收掉（以前按確定就白輸一盤）"); assert.equal(U.MODALS.includes(ask), false) }
  else { assert.equal(inv.isConnected, false, "邀請視窗收掉（以前還開著，按接受→確定就白輸一盤）"); assert.equal(U.MODALS.includes(inv), false) }
  if (step === "direct") { assert.equal(K.net.respond(raw, true), false, "正在下棋時，已撤回的邀請 respond 不接受"); await S.run(3000) }
  assert.equal(K.net.playing(), true, "乙還在跟甲下"); assert.equal(A.net.game().result, null, "甲那盤沒有結果");
  await S.run(15000);
  assert.deepEqual([A.hist(), K.hist()], [[], []], "沒有人被記勝負");
  noErrors(S);
}

/* ---------- PA078：我離線時被判超時，回來後收下，不反判對方 ---------- */
/* 12/13 改壞驗證固定種子：黑方重連的等待時間是亂數（net.js backoff 用 Math.random）。重連拖到約 40 秒時，黑方先收到紅方那份「黑方超時」，
   不用走 okNext 那一行就收斂了，改壞那行沒機會出錯；30 個種子裡有 1 個（17）、不固定種子 20 次裡有 1 次漏抓，CI 因此時好時壞（#786 第一輪）。
   正式測項照舊不固定種子（重連改成等 status 變 up，見 backOnline）；只有改壞驗證和它的對照組固定用種子 1（實跑過：改壞必失敗、原檔必過）。 */
const FW_SEED = 1;
async function flagWhileAway(src, mode, seed) {
  const t = await open(src, 0, seed), { S, B, red, black, R } = t;
  await R.mv("h2e2"); await S.run(1200); await t.K.mv("h9g7"); await S.run(1200);
  if (mode === "close") black.close(); else black.offline();
  await S.run(10000); await R.mv("h0g2"); await S.run(200000);
  const TO = { w: "r", why: "黑方超過 3 分鐘沒走，超時判負" };
  assert.deepEqual(res(red), TO, "紅方判黑方超時");
  red.net.leave(); await S.run(2000);   // 紅方看到勝利，按「回大廳」
  let b2 = black; if (mode === "close") b2 = await reopen(S, B, black, "乙", src); else await backOnline(S, black);
  await S.run(5000);
  assert.deepEqual(res(b2), TO, (mode === "close" ? "黑方重開 App" : "黑方連回來") + "：收下「黑方超時」（以前反過來判紅方超時）");
  assert.equal(b2.net.playing(), false);
  await S.run(4 * 60000);
  assert.deepEqual(res(b2), TO, "再過 4 分鐘還是同一個結果");
  assert.deepEqual(J([hs(red), hs(b2)]), [["w:黑方超過 3 分鐘沒走，超時判負:3"], ["l:黑方超過 3 分鐘沒走，超時判負:3"]], "兩邊記的一樣（以前各記一勝）");
  assert.deepEqual([pts(red), pts(b2)], [24, 0]);
  noErrors(S);
}

/* ---------- PA104：判決撤銷時收掉結果視窗；回大廳先確認 ---------- */
function resRevoke(src) {
  const line = cut((src || SRC0).preload, "if(NET&&!st.result&&shownResult===st.id){", "\n", "09b-preload.js 結果撤銷");
  const f = new Function("NET", "st", "shownResult", "resBox", "seat", "toast", "mdUnsay", line + ";return{shownResult,resBox}");
  const box = { open: true, remove() { box.open = false } }, toasts = [];
  const o = f(true, { id: "g1", result: null }, "g1", box, "r", t => toasts.push(t), () => { });
  assert.equal(box.open, false, "結果被撤銷（對方那一步晚到）：結果視窗收掉（以前還開著）");
  assert.deepEqual(J(o), { shownResult: null, resBox: null }, "之後真的分出結果時照樣再跳");
  assert.deepEqual(toasts, ["對方那一步送到了，棋局繼續"]);
  const b2 = { open: true, remove() { b2.open = false } };
  f(true, { id: "g1", result: { w: "r" } }, "g1", b2, "r", () => { }, () => { }); assert.equal(b2.open, true, "結果還在：視窗不動");
}
function resLobbyBtn(src) {
  const P = (src || SRC0).preload;
  const fn = cut(P, "function resLobby(){", "\n", "09b-preload.js resLobby");
  const iife = cut(P, `(()=>{const again=()=>post("/pvp/new"`, `})(),"res")}}`, "09b-preload.js 結果視窗按鈕") + "})()";
  const run = st => {
    const log = [];
    const XQNet = { leave: () => log.push("leave"), playing: () => !st.result, oppOnline: () => true };
    const f = new Function("NET", "seat", "st", "XQNet", "window", "goUp", "confirmBox", "post", "store", "location", "goHome", fn + ";const btns=" + iife + ";btns[0][1]()");
    f(true, "r", st, XQNet, { XQNet }, h => log.push("goUp " + h), (t, yes, l) => log.push("confirm " + t), () => { }, { set() { } }, {}, () => { });
    return log;
  };
  assert.deepEqual(run({ id: "g1", result: { w: "r", why: "黑方超時" }, moves: [1, 2] }), ["leave", "goUp #/lobby"], "結果還在：按「🌐 回大廳 ›」直接回大廳");
  assert.deepEqual(run({ id: "g1", result: null, moves: [1, 2, 3] }), ["confirm 對方還在線上，離開會算你認輸，確定？"], "判決撤銷、這盤又在下：按「🌐 回大廳 ›」先確認，不直接判我離開（以前直接判輸）");
}

test("PA047：對方按了回大廳，我按再來一局刷超時：照樣判超時、兩邊都不計分", () => rematchAbsent(null, "left"));
test("PA047：對方停在結果視窗沒動，我按再來一局刷超時：一樣不計分（兩支手機一致）", () => rematchAbsent(null, "present"));
test("PA047 對照：對方收到再來一局、走了一步，按的人自己超時：照舊計分", () => rematchMoved());
test("PA047 對照：兩邊同時按再來一局（兩個人都同意），0 步超時照舊計分", () => rematchBoth());
test("PA055：斷線中認輸、對方同時走一步：連回後收斂成同一份、戰績一致", () => flakyConverge(null, "resign"));
test("PA055：斷線中同意和、對方同時走一步（提和取消）：連回後收斂、戰績一致", () => flakyConverge(null, "draw"));
test("PA055：斷線中按再來一局先擋，連上後照常開", () => rematchOffline());
test("PA062：找對手中接受別人的邀請，隨機配對停掉，下完不會被配走", () => seekSticky());
test("PA064：對方提和後走了一步，按還開著的「拒絕」：不會變成我提和", () => drawStale(null, "move"));
test("PA064：對方提和後收回，按還開著的「拒絕」：不會變成我提和", () => drawStale(null, "withdraw"));
test("PA064 對照：提和還在時按「拒絕」照常撤掉", () => drawStale(null, null));
test("PA064：提和不在了（收回、走了一步、換一次、結束），提和視窗收掉", () => drawBoxClose());
test("PA076：輪到我走、對方 95 秒沒回應：不給判和（不計分）", () => abortOnMyTurn());
test("PA076 對照：輪到對方走、他 95 秒沒回應：照舊可以判和（不計分）", () => abortOnOppTurn());
test("PA077：對局中邀請被撤回，邀請視窗一起收掉", () => staleInvite(null, "open"));
test("PA077：按了接受、確認視窗還開著時被撤回，確認視窗一起收掉", () => staleInvite(null, "asked"));
test("PA077：正在下棋時，respond 不接受已撤回的邀請（不判手上這盤離開）", () => staleInvite(null, "direct"));
test("PA078：我離線時被判超時、對方回大廳，我連回來：收下超時，戰績一致", () => flagWhileAway(null, "offline"));
test("PA078：我關了 App 被判超時、對方回大廳，我重開：收下超時，戰績一致", () => flagWhileAway(null, "close"));
test("PA104：判決撤銷時收掉結果視窗、提示棋局繼續", () => resRevoke());
test("PA104：結果視窗的「回大廳」，這盤又在下時先確認", () => resLobbyBtn());
test("PA076、PA104、PA055：新字串都有英文翻譯", () => {
  for (const k of ["輪到你走時不能判和或中止：走完換他，他超過 3 分鐘沒走會照規則判他超時。", "對方那一步送到了，棋局繼續", "網路斷線中，連上後再按「再來一局」"])
    assert.match(SRC0.i18n, new RegExp(JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ':"[A-Za-z][^"]*"'), "07i18n.js 要有英文：" + k);
});

/* 改壞驗證：[名稱, 哪個檔, 改前（修好的寫法）, 改後（main 版的寫法）, 要失敗的情境] */
const MUT = [
  ["PA047 不看 rmFree", "net", `||rmFree(G))return;`, `)return;`, s => rematchAbsent(s, "left")],
  ["PA047 收到對方的再來一局不記（rmIn）", "net", `lkHear(x);rmIn(x);`, `lkHear(x);`, s => rematchAbsent(s, "present")],
  ["PA055 revSib 拿掉", "net", `&&!okNext(G,x)&&!revSib(x)){`, `&&!okNext(G,x)){`, s => flakyConverge(s, "resign")],
  ["PA055 斷線中按再來一局不擋", "local", `if(XQNet.status&&XQNet.status()!=="up")throw new Error("網路斷線中，連上後再按「再來一局」");`, ``, rematchOffline],
  ["PA062 接受邀請不停隨機配對", "net", `if(ok)seeking=0;`, ``, seekSticky],
  ["PA064 拒絕時不看提和還在不在", "local", `if(dSide&&dSide!==sd&&g.draw!==dSide)return netState();`, ``, s => drawStale(s, "move")],
  ["PA064 提和視窗不收", "preload", `{try{drawBox.remove();if(typeof mdUnsay==="function")mdUnsay(drawBox)}catch(e){}drawBox=null}`, `{}`, drawBoxClose],
  ["PA076 輪到我也給 canAbort", "net", `canAbort:st==="gone"&&!G.cup&&oppTurn,`, `canAbort:st==="gone"&&!G.cup,`, abortOnMyTurn],
  ["PA077 撤回時不收視窗", "shell", `XQNet.on("cancel",x=>{toast(\`\${lbnShow(x.from)} 取消了邀請\`);const v=x&&x._inv;`, `XQNet.on("cancel",x=>{toast(\`\${lbnShow(x.from)} 取消了邀請\`);const v=null;`, s => staleInvite(s, "open")],
  ["PA077 確認視窗沒記在邀請上", "shell", `[["接受",()=>{acc();x._ask=NET_LEAVE_LAST}],`, `[["接受",acc],`, s => staleInvite(s, "asked")],
  ["PA077 net.js 不記原本那則邀請", "net", `ivSeen.set(k,x);`, `ivSeen.set(k,1);`, s => staleInvite(s, "open")],
  ["PA077 respond 收已撤回的邀請", "net", `if(ok&&ivGone(x)&&playing())return false;`, ``, s => staleInvite(s, "direct")],
  ["PA078 okNext 不收連回時的超時", "net", `if(b.result.timeout&&w===o&&B.length===A.length+1&&tmOf(b)===me&&backAt>0&&`, `if(false&&b.result.timeout&&w===o&&B.length===A.length+1&&tmOf(b)===me&&backAt>0&&`, s => flagWhileAway(s, "offline", FW_SEED)],
  ["PA104 結果撤銷不收視窗", "preload", `{shownResult=null;if(resBox){try{resBox.remove();`, `{shownResult=null;if(false){try{resBox.remove();`, resRevoke],
  ["PA104 回大廳不確認", "preload", `["🌐 回大廳 ›",()=>resLobby()]`, `["🌐 回大廳 ›",()=>{XQNet.leave();goUp("#/lobby")}]`, resLobbyBtn],
];
const FN = { net: "src/net.js", local: "src/local.js", shell: "02-shell.js", preload: "09b-preload.js" };
for (const [name, f, a, b, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  const s = SRC0[f], i = s.indexOf(a); assert.ok(i >= 0 && s.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
  const src = { ...SRC0, [f]: s.slice(0, i) + b + s.slice(i + a.length) }; assert.notEqual(src[f], s, "要真的改到");
  console.log(`改壞「${name}」：${FN[f]} 第 ${s.slice(0, i).split("\n").length} 行\n  改前：${a}\n  改後：${b || "（拿掉）"}`);
  let err = null; try { await run(src) } catch (e) { err = e }
  assert.ok(err, "改壞後情境要失敗"); console.log("  改壞後失敗在：" + String(err.message).split("\n")[0]);
  await run({ ...SRC0 });   // 對照組：同一個情境用修好的原檔要過
});
