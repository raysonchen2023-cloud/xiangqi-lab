// 玩法盤查 PA075（12/13，P1）：一盤結束後兩邊幾乎同時按「再來一局」，兩支手機各開一份新局，要收斂成同一份。
//   以前：相差不到一則訊息的傳送時間（假 MQTT 單程 20 毫秒，這裡測 5、30 毫秒）又在同一秒內按，兩份新局的對局 id、紅黑、棋步、棋鐘都一樣，
//   只有開局時間 tk 不同。src/net.js 的 revTie 看 gKey（不含 tk）一樣就各留各的；新紅方第一步簽的「前一份雜湊」是他自己那份，
//   黑方手上是另一份，sgVet 當成拼接不收。兩邊各等 3 分鐘，紅方判黑方超時加分，黑方沒記這一敗，戰績對不上。
//   修法：revTie 改看簽名涵蓋的內容（hcStr）一樣才不理；不一樣照 revPick 選（gKey 也一樣時比 hcStr），兩端選同一份、輸的改用贏的那份。
//   驗：①同一秒內相差 5 毫秒 ②同一秒內相差 30 毫秒 ③跨過一秒相差 5 毫秒（兩份對局 id 不同）④跨過一秒相差 30 毫秒
//       → 兩支手機收斂成同一份新局（簽名涵蓋的內容一模一樣），新紅方第一步黑方 3 秒內收到，3 分鐘後雙方都記「黑方超時」（紅勝、黑敗），沒有可疑事件
//     ⑤對照：相差 200 毫秒，第二個人按的時候已經收到新局，被擋「這局還沒下完」，照常下
//   再來一局、落子、認輸都用 src/local.js netPvp 的原文（從檔案擷取，不另外寫一份）。
//   改壞驗證：把 revTie、revPick 換回修正前的寫法，①②要失敗（同一情境用真的 src/net.js 當對照組要過）。
//   用 tools/net-harness.js：vm 載入 App 真正的 src/net.js，WebSocket 接記憶體裡的假 MQTT 伺服器、假時鐘；不連正式或測試伺服器、不開瀏覽器。
// 用法：node source/run-tests.js test-net-rematch-race-1213.js
"use strict";
const { assert, test, fs, path, vm, LAB, J, NET_SRC, MV, world, startGame, noErrors } = require("./net-harness.js");
const LOCAL = fs.readFileSync(path.join(LAB, "src/local.js"), "utf8");
const i0 = LOCAL.indexOf("async function netPvp(p,b){"), i1 = LOCAL.indexOf("\n    return netState()}", i0);
if (i0 < 0 || i1 < 0) throw new Error("src/local.js 找不到 netPvp");
const NETPVP = LOCAL.slice(i0, i1 + "\n    return netState()}".length);
/* 手機裡的 new Date() 也走假時鐘（net-harness 只換了 Date.now）：local.js 用 new Date() 產生新局的對局 id（只到秒） */
const FAKE_DATE = "(function(){const D0=Date;Date=class extends D0{constructor(...a){if(a.length)super(...a);else super(__S.now)}};Date.now=()=>__S.now})();";
function wire(P) { // 這支手機的 api("/pvp/…")＝local.js 的 netPvp
  vm.runInContext(FAKE_DATE + "(function(){const C=XQCore,{legal,stateRebuild,stateApply,judgeState,opp}=XQCore,PLAYER={r:'紅方',b:'黑方'};const netBuild=()=>{const g=XQNet.game();if(!g)return null;const S={moves:g.moves.map(([f,t])=>({f,t})),rc:g.rc||null};stateRebuild(S);return{S,g}};const netState=()=>{const g=XQNet.game();return g?{draw:g.draw,result:g.result}:null};" + NETPVP + ";window.__api=netPvp})();", P.ctx);
  const f = (u, b) => P.ctx.__api(u, b || {}); f.mv = u => f("/pvp/move", { f: MV(u)[0], t: MV(u)[1] }); return f;
}
const res = P => { const g = P.net.game(); return g && g.result ? { w: g.result.w, why: g.result.why } : null };
/* 簽名涵蓋的內容（去掉 rev、at、sg、rl；跟 net.js hcStr 同一套欄位） */
const body = P => { const g = J(P.net.game()); for (const k of ["rev", "at", "sg", "rl"]) delete g[k]; return JSON.stringify(g) };
const TIMEOUT_B = "黑方超過 3 分鐘沒走，超時判負";

/* 一盤下 4 步後紅方認輸，兩人相差 dt 毫秒按再來一局（cross：第一個人按在某一秒的最後幾毫秒，第二個人落在下一秒） */
async function race(dt, cross, src) {
  const { S, B } = world();
  const s = src || NET_SRC, { red, black } = await startGame(S, B, { tc: 10, A: { src: s }, K: { src: s } });
  const R = wire(red), K = wire(black);
  for (const [api, u] of [[R, "h2e2"], [K, "h9g7"], [R, "h0g2"], [K, "i9h9"]]) { await api.mv(u); await S.run(1200) }
  await R("/pvp/resign"); await S.run(5000);
  assert.deepEqual(res(black), { w: "b", why: "紅方認輸" }, "上一盤紅方認輸");
  const old = red.net.game().id, r0 = Math.max(red.net.game().rev, black.net.game().rev), h0 = [red.hist().length, black.hist().length];
  /* 對齊秒：同一秒＝第一個人按在某一秒的開頭附近；跨秒＝第一個人按在某一秒的最後 (dt−3) 毫秒內，第二個人落到下一秒 */
  const ms = S.now % 1000, lead = cross ? Math.max(2, dt - 3) : 0;
  await S.run(cross ? (2000 - ms - lead) % 1000 || 1000 : (ms > 900 ? 1000 - ms + 50 : 0));
  await R("/pvp/new"); const id1 = red.net.game().id;
  await S.run(dt);
  let blocked = null; try { await K("/pvp/new") } catch (e) { blocked = e.message }
  const id2 = blocked ? null : black.net.game().id;
  await S.run(8000);
  if (dt < 40) {
    assert.equal(blocked, null, "第二個人按的時候還沒收到對方開的新局（相差不到一則訊息的傳送時間）");
    if (cross) assert.notEqual(id1, id2, "跨過一秒：兩份新局的對局 id 不同"); else assert.equal(id1, id2, "同一秒：兩份新局的對局 id 一樣");
  } else assert.equal(blocked, "這局還沒下完", "對照組：第二個人按的時候已經收到新局");
  const g = red.net.game();
  assert.notEqual(g.id, old, "換了新局");
  assert.equal(black.net.game().id, g.id, "兩支手機在同一盤新局");
  assert.ok(Math.max(red.net.game().rev, black.net.game().rev) <= r0 + 3, "兩邊選同一份、各轉送一次就停（rev 不會一直漲＝沒有互相轉送停不下來）：上一盤 rev " + r0 + "，現在 " + red.net.game().rev + "／" + black.net.game().rev);
  const nr = g.red.id === red.id ? red : black, nb = nr === red ? black : red, NR = nr === red ? R : K;
  assert.equal(nr.net.side(), "r"); assert.equal(nb.net.side(), "b"); assert.equal(nr, black, "原黑方改執紅");
  await NR.mv("h2e2"); await S.run(3000);
  assert.equal(nr.net.game().moves.length, 1);
  assert.equal(nb.net.game().moves.length, 1, "新紅方第一步，新黑方 3 秒內收到（以前收不到，各等 3 分鐘）");
  assert.equal(body(red), body(black), "兩支手機的新局內容（簽名涵蓋的部分，含開局時間 tk）一模一樣");
  assert.equal(red.net.game().rev, black.net.game().rev, "rev 一樣");
  await S.run(200000);
  assert.deepEqual(res(nr), { w: "r", why: TIMEOUT_B }, "新黑方 3 分鐘沒走，新紅方判超時");
  assert.deepEqual(res(nb), { w: "r", why: TIMEOUT_B }, "新黑方那邊也是同一個結果（以前是空的）");
  const hr = nr.hist(), hb = nb.hist();
  assert.equal(hr.length, (nr === red ? h0[0] : h0[1]) + 1, "新紅方多記一筆"); assert.equal(hb.length, (nb === red ? h0[0] : h0[1]) + 1, "新黑方也多記一筆（以前沒記這一敗）");
  assert.equal(hr[0].res, "w"); assert.equal(hb[0].res, "l");
  assert.equal(hr[0].why, TIMEOUT_B); assert.equal(hb[0].why, TIMEOUT_B, "兩邊記的是同一個結果");
  assert.equal(hr[0].n, hb[0].n, "兩邊記的步數一樣");
  assert.equal(body(red), body(black), "最後兩邊的對局一模一樣");
  assert.deepEqual(J([red.net.suspicious(), black.net.suspicious()]), [[], []], "沒有可疑事件（沒有被當成拼接或竄改）");
  assert.deepEqual(J([red.net.signState(), black.net.signState()]), ["signed", "signed"], "仍是簽名局");
  noErrors(S);
}
const sameId5 = src => race(5, false, src), sameId30 = src => race(30, false, src);

test("PA075：同一秒內相差 5 毫秒按再來一局（對局 id 一樣）：收斂成同一份，第一步收得到，超時與戰績兩邊一致", () => sameId5());
test("PA075：同一秒內相差 30 毫秒按再來一局（對局 id 一樣）：收斂成同一份，第一步收得到，超時與戰績兩邊一致", () => sameId30());
test("PA075：跨過一秒相差 5 毫秒按再來一局（對局 id 不同）：收斂成同一份", () => race(5, true));
test("PA075：跨過一秒相差 30 毫秒按再來一局（對局 id 不同）：收斂成同一份", () => race(30, true));
test("PA075 對照：相差 200 毫秒，第二個人被擋「這局還沒下完」，照常下", () => race(200, false));

/* 改壞驗證：[名稱, 改前（修好的寫法）, 改後（修正前的寫法）, 要失敗的情境] */
const MUT = [
  ["revTie 換回修正前（gKey 一樣就不理）", `function revTie(x){if(!G||x.gid!==G.gid||hcStr(x)===hcStr(G))return;`, `function revTie(x){if(!G||x.gid!==G.gid||gKey(x)===gKey(G))return;`, sameId5],
  ["revTie 換回修正前（相差 30 毫秒）", `function revTie(x){if(!G||x.gid!==G.gid||hcStr(x)===hcStr(G))return;`, `function revTie(x){if(!G||x.gid!==G.gid||gKey(x)===gKey(G))return;`, sameId30],
  ["revPick 拿掉 hcStr 比較（gKey 一樣時兩端都選自己那份）", `const ka=gKey(a),kb=gKey(b);if(ka!==kb)return ka<kb?a:b;return hcStr(a)<=hcStr(b)?a:b}`, `return gKey(a)<=gKey(b)?a:b}`, sameId5],
];
for (const [name, a, b, run] of MUT) test("改壞驗證：" + name + " → 對應情境要失敗", async () => {
  const i = NET_SRC.indexOf(a); assert.ok(i >= 0 && NET_SRC.indexOf(a, i + 1) < 0, "改前的寫法要剛好出現一次：" + a);
  const src = NET_SRC.slice(0, i) + b + NET_SRC.slice(i + a.length); assert.notEqual(src, NET_SRC, "要真的改到");
  console.log(`改壞「${name}」：net.js 第 ${NET_SRC.slice(0, i).split("\n").length} 行\n  改前：${a}\n  改後：${b}`);
  let err = null; try { await run(src) } catch (e) { err = e }
  assert.ok(err, "改壞後情境要失敗"); console.log("  改壞後失敗在：" + String(err.message).split("\n")[0]);
  await run();   // 對照組：同一個情境用真正的 net.js 要過
});
