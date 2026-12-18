// 12/18 W346（玩法盤查 PA092）雙方互邀：甲邀請乙、乙也邀請甲，兩個人都按「接受」。
//   以前：接受時 dropPend 撤掉自己的邀請、送 cancel；對方正在等開局（waitA）收到就結束，兩邊都跳「對方已經撤回邀請，這盤沒有開始」，誰也沒開成。
//   修法（src/net.js）：接受的就是「我邀請的那個人」的邀請時，cancel 多帶 acc（我接受的那一則）；他看到 acc 是他送給我的邀請＝互邀，不結束等待；
//   兩邊各收到對方的接受時照代號比，代號小的那一則算數，送出那一則的人開局，另一邊照樣等那一盤。
//   沒動 test-net-invite-stale-1213.js 釘住的那幾段原文（新分支加在前面）。
// 用 tools/net-harness.js：vm 載入真的 src/net.js，假 MQTT 伺服器、假時鐘；不連任何伺服器。
// 用法：node source/run-tests.js test-net-mutual-invite-1218.js
"use strict";
const { assert, test, NET_SRC, world, phone } = require("./net-harness.js");
function mk(S, B, id, name, src) {
  const P = phone(S, B, { id, name, ...(src ? { src } : {}) }); P.inv = []; P.fail = []; P.ev = [];
  P.net.on("invite", x => P.inv.push(x)); for (const e of ["start", "matched", "matchfail", "cancel"]) P.net.on(e, x => { P.ev.push(e); if (e === "matchfail") P.fail.push(x && x.why) });
  P.net.start(); return P;
}
const opp = P => { const g = P.net.game(); return g ? (g.red.id === P.id ? g.black.id : g.red.id) : null };
async function mutual(src, both) {
  const { S, B } = world();
  const A = mk(S, B, "aaaa1111", "甲", src), K = mk(S, B, "bbbb2222", "乙", src);
  await S.run(2500);
  A.net.invite({ id: K.id, name: "乙" }); K.net.invite({ id: A.id, name: "甲" }); await S.run(800);
  const ia = A.inv.find(x => x.from.id === K.id), ik = K.inv.find(x => x.from.id === A.id);
  assert.ok(ia && ik, "兩邊都收到對方的邀請");
  A.net.respond(ia, true); if (both) K.net.respond(ik, true);
  await S.run(4000);
  return { A, K, ga: A.net.game(), gk: K.net.game() };
}
test("互邀、兩邊同時按接受：開成一盤（代號小的那一則），沒有人收到「撤回邀請」", async () => {
  const { A, K, ga, gk } = await mutual(undefined, true);
  assert.deepEqual([A.fail, K.fail], [[], []], "沒有 matchfail");
  assert.ok(ga && gk, "兩邊都在對局裡"); assert.equal(ga.gid, gk.gid, "同一盤");
  assert.equal(opp(A), K.id); assert.equal(opp(K), A.id);
  assert.ok(!K.ev.includes("cancel") && !A.ev.includes("cancel"), "互邀不跳「取消了邀請」");
});
test("互邀、只有甲按接受：照常開成乙那一盤", async () => {
  const { A, K, ga, gk } = await mutual(undefined, false);
  assert.ok(ga && gk); assert.equal(ga.gid, gk.gid); assert.deepEqual(A.fail, []);
});
test("改壞驗證：拿掉「cancel 帶 acc＝互邀不結束等待」，兩邊都被告知對方撤回、沒有對局", async () => {
  const NEW = 'x.acc&&sentG.get(String(x.acc))===String(x.from.id))ivCancel(x);';
  assert.equal(NET_SRC.split(NEW).length, 2, "改後的寫法要剛好一處");
  const { A, K, ga, gk } = await mutual(NET_SRC.replace(NEW, 'false)ivCancel(x);'), true);
  console.log("  改壞後：甲 matchfail " + JSON.stringify(A.fail) + "、乙 " + JSON.stringify(K.fail) + "、甲在對局 " + !!ga + "、乙在對局 " + !!gk);
  assert.ok(A.fail.length + K.fail.length > 0 || !(ga && gk && ga.gid === gk.gid));
});
