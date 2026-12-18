// 12/18 W346（玩法盤查 PA093）線上邀請的時制：甲在大廳選 30 分鐘邀請乙（邀請裡 from.tc＝30，乙的視窗寫 30 分鐘），
//   乙還沒回時甲把大廳時制改成 5 分鐘；乙按接受，甲那邊開局用的是「接受那一刻」的 tcPref＝5，雙方棋鐘都是 5 分鐘快棋。
//   修法（src/net.js）：送邀請時把當下的時制記進 pending.tc，收到接受開局時用它（不在清單裡才照現在的）。
// 用 tools/net-harness.js：vm 載入真的 src/net.js，假 MQTT 伺服器、假時鐘；不連任何伺服器。
// 用法：node source/run-tests.js test-net-invite-tc-1218.js
"use strict";
const { assert, test, NET_SRC, world, phone } = require("./net-harness.js");
function mk(S, B, id, name, src) { const P = phone(S, B, { id, name, ...(src ? { src } : {}) }); P.inv = []; P.net.on("invite", x => P.inv.push(x)); P.net.start(); return P }
async function run(src) {
  const { S, B } = world();
  const A = mk(S, B, "aaaa1111", "甲", src), K = mk(S, B, "bbbb2222", "乙", src);
  await S.run(2500);
  A.net.setTc(30); K.net.setTc(30); await S.run(500);
  A.net.invite({ id: K.id, name: "乙" }); await S.run(800);
  assert.equal(K.inv.length, 1, "乙收到甲的邀請"); assert.equal(+K.inv[0].from.tc, 30, "邀請上寫 30 分鐘");
  A.net.setTc(5); await S.run(500);
  K.net.respond(K.inv[0], true); await S.run(2500);
  assert.ok(A.net.game() && K.net.game(), "雙方開局");
  return { a: A.net.game().tc, k: K.net.game().tc };
}
test("甲邀請時是 30 分鐘、乙接受前甲改成 5 分鐘：開局照邀請講好的 30 分鐘", async () => {
  const r = await run();
  assert.equal(r.a, 30); assert.equal(r.k, 30);
});
test("改壞驗證：開局改回用接受那一刻的時制，雙方下成 5 分鐘", async () => {
  const NEW = "const tc=TCS.includes(+ptc)?+ptc:tcPref(),now=Date.now();";
  assert.equal(NET_SRC.split(NEW).length, 2, "改後的寫法要剛好一處");
  const r = await run(NET_SRC.replace(NEW, "const tc=tcPref(),now=Date.now();"));
  console.log("  改壞後雙方棋鐘：甲 " + r.a + "、乙 " + r.k + " 分鐘"); assert.equal(r.a, 5);
});
