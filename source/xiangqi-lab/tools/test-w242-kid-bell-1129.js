// W242（11/29，P0，Apple 1.2、5.1）：兒童模式或家長關掉線上大廳時，送意見回饋、檢舉、刪除請求的 XQNet.bell()
// 以前會 want＝true 再 connect()：一連上就帶著玩家編號連到伺服器、每 30 秒送在線狀態。
// 修法：net.js connect() 每次現問 window.XQ_NETOFF()（07m5 掛的 fmNetOff）；關著就不連、want 歸零。家長同一次使用中把大廳打開就照常連。
// 這裡用假 MQTT 伺服器＋假時鐘、vm 載入真正的 src/net.js（net-harness）；不連任何伺服器。
// 用法：node --test xiangqi-lab/tools/test-w242-kid-bell-1129.js
"use strict";
const { assert, test, fs, path, world, phone, noErrors, NET_SRC } = require("./net-harness.js");
const M5 = fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m/07m5-family.js"), "utf8").replace(/\r\n/g, "\n");
const kid = { on: true };
const mk = (o = {}) => { const { S, B } = world(); const P = phone(S, B, { id: "k1d00000000000000001", name: "小朋友", ctx: { XQ_NETOFF: () => kid.on }, ...o }); return { S, B, P } };
const sent = P => P.sockets.length;

test("兒童模式：送意見回饋、檢舉、刪除請求（三次 bell）都不連線，status 是 off、沒開任何連線", async () => {
  kid.on = true; const { S, P } = mk();
  for (const kind of ["feedback", "report", "delete"]) P.net.bell({ kind, msg: "測試" });
  await S.run(60000);
  assert.equal(sent(P), 0, "不能開任何連線（以前 bell 會 connect）");
  assert.equal(P.net.status(), "off", "want 要歸零（不是 connecting）");
  await S.run(5 * 60000);
  assert.equal(sent(P), 0, "過了 5 分鐘也沒有重試連線");
  noErrors(S);
});

test("兒童模式：putRetained、start() 也不連（所有路都經過 connect）", async () => {
  kid.on = true; const { S, P } = mk();
  P.net.putRetained("xqlab-r7k2q/v1/x/test", "1");
  P.net.start();
  await S.run(30000);
  assert.equal(sent(P), 0);
  assert.equal(P.net.status(), "off");
  noErrors(S);
});

test("家長同一次使用中把大廳打開：之後 start() 照常連上", async () => {
  kid.on = true; const { S, P } = mk();
  P.net.bell({ kind: "feedback" }); await S.run(20000); assert.equal(sent(P), 0);
  kid.on = false; P.net.start();
  const ok = await S.until(() => P.net.status() === "up", 30000);
  assert.ok(ok, "家長打開後要連得上");
  assert.ok(sent(P) >= 1);
  noErrors(S);
});

test("沒有兒童模式（XQ_NETOFF 回 false）：bell 照舊會連上送出", async () => {
  kid.on = false; const { S, P } = mk();
  P.net.bell({ kind: "feedback" });
  const ok = await S.until(() => P.net.status() === "up", 30000);
  assert.ok(ok, "一般玩家送回饋照舊連得上");
  noErrors(S);
});

test("〔原始碼〕07m5 把 fmNetOff 掛成 window.XQ_NETOFF；net.js connect 開頭先問它", () => {
  assert.ok(M5.includes("try{window.XQ_NETOFF=fmNetOff}catch(e){}"));
  assert.ok(NET_SRC.includes("function connect(){if(cli||!want)return;if(netOff()){want=false;clearTimeout(retryT);return}"));
});

test("改壞驗證：connect 不問 XQ_NETOFF，兒童模式送回饋又會連線", async () => {
  const bad = NET_SRC.replace("if(netOff()){want=false;clearTimeout(retryT);return}", "");
  assert.notEqual(bad, NET_SRC);
  kid.on = true; const { S, P } = mk({ src: bad });
  P.net.bell({ kind: "feedback" });
  await S.run(30000);
  assert.ok(sent(P) > 0, "壞版本會連線，代表上面的檢查抓得到");
});
