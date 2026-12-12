// 玩法盤查 PA048（12/13，P1）：對局中會離開這盤的按鈕，不能一按就判自己「離開對局」落敗。
//   以前：對局中點對手名牌開「棋友資料」（m/04-stats.js oppCard），卡上出「👀 觀看他的對局」——他正在下的就是我們這盤，一按 XQNet.watch 先 endOnLeave，
//     沒有任何確認就判我「離開對局」落敗並扣分；大廳棋友卡（02-shell.js playerCard）、邀請視窗的「接受」、千秋盃的觀戰鈕（06c-cup.js、07y7-cupmap.js）也一樣沒確認。
//   修法：對手正在下的就是自己這盤時，卡片不出觀戰鈕（netMyGame）；其他會離開進行中對局的鈕，先跳確認、寫明會判你離開、算輸（netLeaveAsk，02-shell.js），
//     邀請的確認按「婉拒」＝婉拒這個邀請。沒在下棋（已經下完）時照舊直接走。
//   驗：①對局畫面點對手名牌：卡上沒有觀戰鈕，對局照常
//       ②棋友卡看別盤（第三、四個人在下的）：按了先跳確認（寫明算輸），取消就什麼都不動；確定才離開（判離開對局）、改去觀戰
//       ③大廳棋友卡（playerCard）同①②
//       ④對局中收到邀請按「接受」：先跳確認；按婉拒＝婉拒邀請、對局照常；再收到一次按接受、確定才離開並跟新的人開局
//       ⑤已經下完時收到邀請按「接受」：不跳確認，直接開局（跟以前一樣）
//       ⑥千秋盃兩顆觀戰鈕：對局中先確認；沒在下棋時直接去觀戰
//       ⑦兩句確認都有英文翻譯
//   UI 程式從 m/*.js 原檔擷取（不另外寫一份），放在假的畫面環境（sheet、modal 只記錄、不畫）裡跑；XQNet 是 tools/net-harness.js 載入的真的 src/net.js，
//     手機之間走記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
//   改壞驗證：把每一處修法換回 main 版的寫法，對應的情境要失敗（同一情境用修好的原檔當對照組要過）。
// 用法：node source/run-tests.js test-net-leave-confirm-1213.js
"use strict";
const { assert, test, fs, path, LAB, world, phone, move, startGame, memStorage, noErrors } = require("./net-harness.js");
const M = path.join(LAB, "../xiangqi-db/m");
const rd = f => fs.readFileSync(path.join(M, f), "utf8").replace(/\r\n/g, "\n");
const SRC0 = { shell: rd("02-shell.js"), stats: rd("04-stats.js"), cup: rd("06c-cup.js"), cupmap: rd("07y7-cupmap.js"), util: rd("00-util.js"), i18n: rd("07i18n.js") };
const TX_WATCH = "你有一盤進行中的對局，去觀戰會判你離開對局、算輸，確定？", TX_ACCEPT = "你有一盤進行中的對局，接受邀請會判你離開對局、算輸，確定？";
const LEFT_R = "紅方離開對局";

/* 從原檔擷取一段：from 開頭、到 to 之前（to 不含） */
const cut = (s, from, to, what) => { const i = s.indexOf(from); assert.ok(i >= 0, what + "：找不到開頭 " + from); const j = s.indexOf(to, i + from.length); assert.ok(j > i, what + "：找不到結尾 " + to); return s.slice(i, j) };
/* 千秋盃賽程表的觀戰鈕那一行：box.querySelectorAll("[data-cw]")… 到這一行最後（拿掉行尾註解和收尾的 }） */
const cupLine = s => { const i = s.indexOf(`box.querySelectorAll("[data-cw]")`); assert.ok(i >= 0, "06c-cup.js 要找得到觀戰鈕"); let l = s.slice(i, s.indexOf("\n", i)).replace(/\s*\/\*.*\*\/\s*$/, ""); assert.ok(l.endsWith("}"), "觀戰鈕那一行要用 } 收尾：" + l); return l.slice(0, -1) };
/* 千秋盃地圖大掛盤：if(feat){…return} */
const cupmapFeat = s => { const i = s.indexOf(`P.querySelector("#cp2Brd").onclick=()=>{if(feat){`); assert.ok(i >= 0, "07y7-cupmap.js 要找得到大掛盤"); const a = s.indexOf("if(feat){", i), b = s.indexOf("return}", a); return s.slice(a, b + "return}".length) };

/* 假的畫面元素：querySelector("#id") 看 innerHTML 裡有沒有那顆鈕 */
const el = () => { const kids = {}; return { innerHTML: "", querySelectorAll: () => [], querySelector(q) { const m = /^#([\w-]+)$/.exec(q); if (!m || !this.innerHTML.includes(`id="${m[1]}"`)) return null; return kids[m[1]] || (kids[m[1]] = { id: m[1], onclick: null }) } } };

/* 一支手機的 UI：把擷取的程式放進假環境，XQNet 用這支手機真的 net.js */
function ui(P, src) {
  src = src || SRC0;
  const MODALS = [], SHEETS = [], loc = { hash: "#/pvp" }, invited = [];
  const E = {
    XQNet: P.net, window: { XQNet: P.net }, location: loc,
    modal: (html, buttons, cls) => { const m = { html, buttons, cls }; MODALS.push(m); return m },
    sheet: (t, fn) => { const b = el(); SHEETS.push({ t, b }); fn(b) }, closeSheet() { }, toast() { }, vibrate() { },
    store: { get: (k, d) => d, set() { } }, oppHist: () => [], oppSnapSave() { }, lbnShow: (p, n) => (p && typeof p === "object" ? p.name : n || p) || "",
    isCloud: () => false, cloudTag: () => "", cloudTip: () => "", devBotTag: () => "", api: () => Promise.resolve({ items: [] }), netRecover: () => Promise.resolve(false), playerGames() { },
    ST: {}, invite: p => invited.push(p), goGame: () => { loc.hash = "#/pvp" }, route() { }, ruleLine: undefined, lbsInviteBtn: undefined,
  };
  const env = new Proxy(E, { has: (t, k) => typeof k === "string" && (k in t || !(k in globalThis)), get: (t, k) => k in t ? t[k] : typeof k === "string" && k in globalThis ? globalThis[k] : () => "" });
  const code = [
    cut(src.util, "const esc=", "\n", "00-util.js esc"), cut(src.util, "function confirmBox(", "\n", "00-util.js confirmBox"),
    src.shell.includes("const NET_LEAVE_TX=") ? cut(src.shell, "const NET_LEAVE_TX=", "// 不管在哪個畫面都能收到邀請", "02-shell.js netLeaveAsk") : "",
    cut(src.stats, "function oppCard(oid,name,opt){", "\n/* 意見回饋 494", "04-stats.js oppCard"),
    cut(src.shell, "  function playerCard(p){", "\n  function invite(p,ok){", "02-shell.js playerCard"),
    "function cupBox(box){" + cupLine(src.cup) + "}",
    "function cupFeat(feat){" + cupmapFeat(src.cupmap) + "}",
    "function onInvite(){" + cut(src.shell, `  XQNet.on("invite",x=>{`, `\n  XQNet.on("tcwait"`, "02-shell.js 邀請視窗") + "}",
    "return {oppCard,playerCard,cupBox,cupFeat,onInvite}",
  ].join("\n");
  const F = new Function("__env", "with(__env){" + code + "\n}")(env);
  const top = () => MODALS[MODALS.length - 1] || null;
  /* 按視窗上的鈕（跟 00-util modal 一樣：先關掉視窗再呼叫） */
  const press = (m, label) => { const b = m.buttons.find(x => x && x[0] === label); assert.ok(b, "視窗上要有「" + label + "」：" + JSON.stringify(m.buttons.map(x => x && x[0]))); MODALS.splice(MODALS.indexOf(m), 1); if (b[1]) b[1]() };
  const lastSheet = () => SHEETS[SHEETS.length - 1].b;
  return { ...F, MODALS, top, press, lastSheet, loc, invited };
}

/* 紅黑兩支手機下到第 4 步（離開＝判輸），另外丙丁兩支在下另一盤 */
const tcSt = () => memStorage([["xq_tc", "10"], ["xq_tcV", "2"]]);
async function setup(o) {
  const { S, B } = world();
  const t = await startGame(S, B, { tc: 10 });
  for (const [P, u] of [[t.red, "h2e2"], [t.black, "h9g7"], [t.red, "h0g2"], [t.black, "i9h9"]]) { move(P, u); await S.run(1200) }
  const C = phone(S, B, { id: "cccc3333", name: "丙", storage: tcSt() }), D = phone(S, B, { id: "dddd4444", name: "丁", storage: tcSt() });
  C.net.start(); D.net.start(); await S.run(2000);
  let cd = null;
  if (!(o && o.noCD)) {
    let inv = null; D.net.on("invite", x => { inv = x }); C.net.invite({ id: D.id, name: "丁" }); await S.run(500); assert.ok(inv, "丁收到丙的邀請"); D.net.respond(inv, true); await S.run(1500);
    cd = C.net.game().gid; assert.ok(cd && D.net.game() && D.net.game().gid === cd, "丙丁開了另一盤");
  }
  await S.run(16000);   // 等大廳名單（在線狀態）傳到
  return { S, B, ...t, C, D, cd };
}
const stillOn = (t, m) => { assert.equal(t.red.net.playing(), true, m + "：紅方還在下這盤"); assert.equal(t.red.net.game().result, null, m + "：這盤沒有結果"); assert.equal(t.black.net.game().result, null, m + "：黑方那邊也沒有結果") };
const leftLoss = async t => { await t.S.run(3000); assert.deepEqual(t.black.net.game().result && { w: t.black.net.game().result.w, why: t.black.net.game().result.why }, { w: "b", why: LEFT_R }, "確定之後才判紅方離開對局") };

/* ① 對局畫面點對手名牌（oppCard）：對手在跟我下的這盤 → 卡上沒有觀戰鈕 */
async function oppCardOwn(src) {
  const t = await setup({ noCD: true }), U = ui(t.red, src);
  const live = t.red.net.people().find(x => x.id === t.black.id);
  assert.ok(live && live.st === "playing" && live.gid === t.gid, "紅方看得到黑方正在下我們這盤");
  U.oppCard(t.black.id, "乙");
  const b = U.lastSheet(), pw = b.querySelector("#pw");
  if (pw) { pw.onclick(); await t.S.run(3000) }   // 有鈕的話照玩家會做的按下去，看結果
  assert.equal(pw, null, "對手在跟我下的這盤：卡上不出「觀看他的對局」");
  stillOn(t, "看完對手的卡");
  noErrors(t.S);
}
/* ② 棋友卡看別盤（丙在跟丁下）：先跳確認；取消不動；確定才離開、改去觀戰 */
async function oppCardOther(src) {
  const t = await setup(), U = ui(t.red, src);
  U.oppCard(t.C.id, "丙");
  const pw = U.lastSheet().querySelector("#pw"); assert.ok(pw, "丙在下別盤：卡上有「觀看他的對局」");
  pw.onclick(); await t.S.run(1500);
  const m = U.top(); assert.ok(m && m.html.includes(TX_WATCH), "按了先跳確認，寫明會判你離開對局、算輸");
  stillOn(t, "確認視窗開著時");
  U.press(m, "取消"); await t.S.run(3000);
  stillOn(t, "按取消之後"); assert.equal(U.loc.hash, "#/pvp");
  U.oppCard(t.C.id, "丙"); U.lastSheet().querySelector("#pw").onclick();
  U.press(U.top(), "確定");
  await leftLoss(t);
  assert.equal(t.red.net.gid(), t.cd, "紅方改去看丙丁那盤"); assert.equal(t.red.net.side(), null, "紅方是觀眾");
  noErrors(t.S);
}
/* ③ 大廳棋友卡（playerCard）：同①② */
async function playerCardBoth(src) {
  const t = await setup(), U = ui(t.red, src);
  const pB = t.red.net.people().find(x => x.id === t.black.id), pC = t.red.net.people().find(x => x.id === t.C.id);
  U.playerCard(pB);
  const own = U.lastSheet().querySelector("#pw");
  if (own) { own.onclick(); await t.S.run(3000) }
  assert.equal(own, null, "大廳棋友卡：對手在跟我下的這盤不出觀戰鈕");
  stillOn(t, "看完對手的卡");
  U.playerCard(pC);
  U.lastSheet().querySelector("#pw").onclick(); await t.S.run(1500);
  const m = U.top(); assert.ok(m && m.html.includes(TX_WATCH), "看別盤先跳確認");
  stillOn(t, "確認視窗開著時");
  U.press(m, "確定"); await leftLoss(t);
  assert.equal(t.red.net.gid(), t.cd);
  noErrors(t.S);
}
/* ④ 對局中收到邀請：接受先跳確認；婉拒＝婉拒邀請、對局照常；再一次接受＋確定才離開、跟丙開局 */
async function inviteWhilePlaying(src) {
  const t = await setup({ noCD: true }), U = ui(t.red, src);
  U.onInvite();
  let reply = null; t.C.net.on("reply", r => { reply = r });
  t.C.net.invite({ id: t.red.id, name: "甲" }); await t.S.run(1500);
  let inv = U.top(); assert.ok(inv && /邀請你下一盤/.test(inv.html), "紅方對局中也會跳邀請視窗");
  U.press(inv, "接受"); await t.S.run(1500);
  const m = U.top(); assert.ok(m && m.html.includes(TX_ACCEPT), "按接受先跳確認，寫明會判你離開對局、算輸");
  stillOn(t, "確認視窗開著時");
  U.press(m, "婉拒"); await t.S.run(1500);
  assert.ok(reply && reply.ok === false, "確認視窗按婉拒＝婉拒這個邀請，丙收到婉拒");
  stillOn(t, "婉拒之後");
  t.C.net.invite({ id: t.red.id, name: "甲" }); await t.S.run(1500);
  U.press(U.top(), "接受"); await t.S.run(500);
  U.press(U.top(), "確定");
  await leftLoss(t);
  assert.ok(await t.S.until(() => t.C.net.game() && t.red.net.game() && t.red.net.game().gid === t.C.net.game().gid, 15000), "紅方跟丙開了新局");
  noErrors(t.S);
}
/* ⑤ 已經下完：收到邀請按接受，不跳確認、直接開局 */
async function inviteAfterEnd(src) {
  const t = await setup({ noCD: true }), U = ui(t.red, src);
  t.black.net.update(n => { n.result = { w: "r", why: "黑方認輸" }; n.draw = null }); await t.S.run(1500);
  assert.equal(t.red.net.playing(), false, "這盤下完了");
  U.onInvite();
  t.C.net.invite({ id: t.red.id, name: "甲" }); await t.S.run(1500);
  U.press(U.top(), "接受");
  assert.equal(U.MODALS.length, 0, "沒在下棋：不跳確認");
  assert.ok(await t.S.until(() => t.C.net.game() && t.red.net.game() && t.red.net.game().gid === t.C.net.game().gid, 15000), "直接跟丙開局");
  noErrors(t.S);
}
/* ⑥ 千秋盃賽程表的觀戰鈕、地圖的大掛盤：對局中先確認；沒在下棋時直接去觀戰 */
async function cupButtons(src) {
  for (const which of ["賽程表", "大掛盤"]) {
    const t = await setup(), U = ui(t.red, src);
    const btn = { dataset: { cw: t.cd }, onclick: null };
    const go = () => { if (which === "賽程表") { U.cupBox({ querySelectorAll: q => q === "[data-cw]" ? [btn] : [] }); btn.onclick() } else U.cupFeat(t.cd) };
    go(); await t.S.run(1500);
    const m = U.top(); assert.ok(m && m.html.includes(TX_WATCH), which + "：對局中按觀戰先跳確認");
    stillOn(t, which + " 確認視窗開著時");
    U.press(m, "取消"); await t.S.run(1500); stillOn(t, which + " 按取消之後");
    go(); U.press(U.top(), "確定"); await leftLoss(t);
    assert.equal(t.red.net.gid(), t.cd, which + "：確定之後去看那盤");
    t.red.net.leave(); await t.S.run(1500);
    go(); await t.S.run(1500);
    assert.equal(U.MODALS.length, 0, which + "：沒在下棋時不跳確認"); assert.equal(t.red.net.gid(), t.cd, which + "：直接去觀戰");
    noErrors(t.S);
  }
}

test("PA048：對局畫面點對手名牌，對手在跟我下的這盤不出「觀看他的對局」，對局照常", () => oppCardOwn());
test("PA048：棋友卡看別盤先跳確認（寫明算輸），取消不動、確定才離開並改去觀戰", () => oppCardOther());
test("PA048：大廳棋友卡同樣不出自己這盤的觀戰鈕，看別盤先確認", () => playerCardBoth());
test("PA048：對局中收到邀請按接受先確認；婉拒＝婉拒邀請、對局照常；接受＋確定才離開並開新局", () => inviteWhilePlaying());
test("已經下完時收到邀請按接受，不跳確認、直接開局", () => inviteAfterEnd());
test("PA048：千秋盃賽程表觀戰鈕、地圖大掛盤：對局中先確認，沒在下棋直接去觀戰", () => cupButtons());
test("PA048：兩句確認都有英文翻譯", () => {
  for (const k of [TX_WATCH, TX_ACCEPT]) assert.match(SRC0.i18n, new RegExp(JSON.stringify(k).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + ':"[^"]*lose[^"]*"'), "07i18n.js 要有英文：" + k);
});

/* 改壞驗證：[名稱, 哪個檔, 改前（修好的寫法）, 改後（main 版的寫法）, 要失敗的情境] */
const MUT = [
  ["棋友卡（oppCard）自己這盤照樣出觀戰鈕", "stats", `live&&live.st==="playing"&&live.gid&&!netMyGame(live.gid)?`, `live&&live.st==="playing"&&live.gid?`, oppCardOwn],
  ["棋友卡（oppCard）觀戰鈕不確認", "stats", `if(pw)pw.onclick=()=>{closeSheet();netLeaveAsk("watch",()=>{XQNet.watch(live.gid);location.hash="#/pvp"})}})}`, `if(pw)pw.onclick=()=>{closeSheet();XQNet.watch(live.gid);location.hash="#/pvp"}})}`, oppCardOther],
  ["大廳棋友卡（playerCard）自己這盤照樣出觀戰鈕", "shell", `p.st==="playing"&&p.gid&&!netMyGame(p.gid)?`, `p.st==="playing"&&p.gid?`, playerCardBoth],
  ["大廳棋友卡（playerCard）觀戰鈕不確認", "shell", `if(pw)pw.onclick=()=>{closeSheet();netLeaveAsk("watch",()=>{XQNet.watch(p.gid);location.hash="#/pvp"})}})}`, `if(pw)pw.onclick=()=>{closeSheet();XQNet.watch(p.gid);location.hash="#/pvp"}})}`, playerCardBoth],
  ["邀請視窗「接受」不確認", "shell", `const acc=pre=>{const go=()=>{if(typeof pre==="function")pre();if(XQNet.active()&&XQNet.game()&&!XQNet.game().result&&XQNet.side())XQNet.leave();XQNet.respond(x,true);goGame()};netLeaveAsk("accept",go,()=>XQNet.respond(x,false))};`, `const acc=()=>{const go=()=>{XQNet.respond(x,true);goGame()};if(XQNet.active()&&XQNet.game()&&!XQNet.game().result&&XQNet.side())XQNet.leave();go()};`, inviteWhilePlaying],
  ["千秋盃賽程表觀戰鈕不確認", "cup", `box.querySelectorAll("[data-cw]").forEach(x=>x.onclick=()=>netLeaveAsk("watch",()=>{XQNet.watch(x.dataset.cw);location.hash="#/pvp"}))}`, `box.querySelectorAll("[data-cw]").forEach(x=>x.onclick=()=>{XQNet.watch(x.dataset.cw);location.hash="#/pvp"})}`, cupButtons],
  ["千秋盃地圖大掛盤不確認", "cupmap", `if(feat){netLeaveAsk("watch",()=>{XQNet.watch(feat);location.hash="#/pvp"});return}`, `if(feat){XQNet.watch(feat);location.hash="#/pvp";return}`, cupButtons],
];
for (const [name, f, a, b, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  const s = SRC0[f], i = s.indexOf(a); assert.ok(i >= 0 && s.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
  const src = { ...SRC0, [f]: s.slice(0, i) + b + s.slice(i + a.length) }; assert.notEqual(src[f], s, "要真的改到");
  console.log(`改壞「${name}」：${{ stats: "04-stats.js", shell: "02-shell.js", cup: "06c-cup.js", cupmap: "07y7-cupmap.js" }[f]} 第 ${s.slice(0, i).split("\n").length} 行\n  改前：${a}\n  改後：${b}`);
  await assert.rejects(run(src), "改壞後情境要失敗");
  await run();   // 對照組：同一個情境用修好的原檔要過
});
