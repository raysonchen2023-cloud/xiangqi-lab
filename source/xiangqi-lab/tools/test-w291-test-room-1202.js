// W291③（12/02）：Android 測試工具跑完清掉自己在測試房留的保留訊息、數整台伺服器總數（xiangqi-android/scripts/test-room.js）
// 起因：測試房保留訊息累積到 2048 則（伺服器上限 2000 是整台合計），每次重裝 App 都是新玩家 id，h/<id> 一直留著。
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const SCR = path.join(__dirname, "..", "..", "xiangqi-android", "scripts");
const TR = require(path.join(SCR, "test-room.js"));

test("〔行為〕只有 xqlab-test-<名稱>/v1 算測試房；正式房、空值、格式不對都不算", () => {
  assert.equal(TR.isTestRoot("xqlab-test-xq_test/v1"), true);
  for (const r of ["xqlab-r7k2q/v1", null, undefined, "", "xqlab-test-ab/v1", "xqlab-test-xq_test/v1/h", "xqlab-test-a/b/v1", "xqlab-test-xq_test/v2", "x/xqlab-test-xq_test/v1"]) assert.equal(TR.isTestRoot(r), false, String(r));
});

test("〔行為〕topicsFor：測試房＋合法玩家 id 才給 h/、u/ 兩個主題；正式房或 id 不對就丟錯（寧可不清）", () => {
  assert.deepEqual(TR.topicsFor("xqlab-test-xq_test/v1", "abc123"), ["xqlab-test-xq_test/v1/h/abc123", "xqlab-test-xq_test/v1/u/abc123"]);
  assert.throws(() => TR.topicsFor("xqlab-r7k2q/v1", "abc123"), /不是測試房/);
  for (const id of [null, "", "ab", "a/b", "+", "#", "a".repeat(41)]) assert.throws(() => TR.topicsFor("xqlab-test-xq_test/v1", id), /玩家 id/, String(id));
});

test("〔行為〕summarize：分房間、正式房另計；超過 1500 才警示（1500 不警示、1501 警示）", () => {
  const mk = (n, room) => Array.from({ length: n }, (_, i) => room + "/h/p" + i);
  let s = TR.summarize([...mk(1400, "xqlab-test-xq_test/v1"), ...mk(100, "xqlab-r7k2q/v1")]);
  assert.equal(s.total, 1500); assert.equal(s.live, 100); assert.equal(s.test, 1400); assert.equal(s.warn, false);
  assert.equal(s.byRoom["xqlab-test-xq_test"], 1400); assert.equal(s.byRoom["xqlab-r7k2q"], 100);
  s = TR.summarize(mk(1501, "xqlab-test-a1b/v1")); assert.equal(s.warn, true); assert.equal(s.limit, 2000);
});

/* 假的 CDP 連線：照 App 狀態回答 ev */
function fakeC(st) {
  const calls = [];
  return { calls, ev: async (code) => { calls.push(code); if (/XQNet\.forget\(\)/.test(code)) return JSON.stringify(st.forgetOk !== false); if (/XQNet\.root\(\)/.test(code)) return JSON.stringify({ root: st.root, id: st.id, st: st.status }); throw new Error("沒預期的 ev：" + code) } };
}
function fakeKit(total) { const k = { cleared: null, clear: async (t) => { k.cleared = t; return t.slice(0, 1) }, count: async () => TR.summarize(Array.from({ length: total }, (_, i) => "xqlab-test-xq_test/v1/h/p" + i)) }; return k }

test("〔行為〕cleanAfterRun：測試房且連著大廳→叫 App forget、停 App、從電腦補清這個人的 h/、u/、數總數", async () => {
  const c = fakeC({ root: "xqlab-test-xq_test/v1", id: "dev42abc", status: "up" }), kit = fakeKit(10); let stopped = 0;
  const r = await TR.cleanAfterRun(c, { kit, stop: () => stopped++ });
  assert.equal(r.forgot, true); assert.equal(stopped, 1); assert.equal(r.stopped, true);
  assert.deepEqual(kit.cleared, ["xqlab-test-xq_test/v1/h/dev42abc", "xqlab-test-xq_test/v1/u/dev42abc"]);
  assert.equal(r.server.total, 10); assert.equal(r.notice, undefined); assert.equal(r.error, undefined);
  assert.ok(c.calls.some((x) => /XQNet\.forget\(\)/.test(x)));
});

test("〔行為〕App 沒連上大廳：不叫 forget（清不到），但還是從電腦清這個人的 h/、u/", async () => {
  const c = fakeC({ root: "xqlab-test-xq_test/v1", id: "dev42abc", status: "connecting" }), kit = fakeKit(3);
  const r = await TR.cleanAfterRun(c, { kit });
  assert.equal(r.forgot, false); assert.ok(!c.calls.some((x) => /XQNet\.forget\(\)/.test(x)));
  assert.deepEqual(kit.cleared, ["xqlab-test-xq_test/v1/h/dev42abc", "xqlab-test-xq_test/v1/u/dev42abc"]);
});

test("〔行為〕App 在正式房：什麼都不清、不 forget、不停 App、不連伺服器", async () => {
  const c = fakeC({ root: "xqlab-r7k2q/v1", id: "dev42abc", status: "up" }), kit = fakeKit(3); let stopped = 0;
  const r = await TR.cleanAfterRun(c, { kit, stop: () => stopped++ });
  assert.match(r.skipped, /不是測試房/); assert.equal(kit.cleared, null); assert.equal(stopped, 0);
  assert.ok(!c.calls.some((x) => /XQNet\.forget\(\)/.test(x)));
});

test("〔行為〕整台超過 1500 則：回 notice 要通知；連線出錯只記 error、不丟出去（不改原本測試的結束代碼）", async () => {
  let r = await TR.cleanAfterRun(fakeC({ root: "xqlab-test-xq_test/v1", id: "dev42abc", status: "up" }), { kit: fakeKit(1600) });
  assert.match(r.notice, /1600 則，超過 1500/); assert.match(TR.line(r), /⚠/);
  const bad = { clear: async () => { throw new Error("連不上") }, count: async () => ({}) };
  r = await TR.cleanAfterRun(fakeC({ root: "xqlab-test-xq_test/v1", id: "dev42abc", status: "up" }), { kit: bad });
  assert.equal(r.error, "連不上"); assert.match(TR.line(r), /清理失敗/);
});

test("〔行為〕沒有專用伺服器設定（會落到公開伺服器 broker.emqx.io）就停下，不連、不清；cleanAfterRun 只記 error", async () => {
  const os = require("os"), MQ = require(path.join(__dirname, "mqtt-config.js"));
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), "w291-")), "pub.json");
  fs.writeFileSync(f, JSON.stringify({ url: MQ.DEFAULT_URL, username: "", password: "" }));
  assert.throws(() => TR.mqttKit(["--mqtt-config", f]), /不連公開伺服器/);
  const r = await TR.cleanAfterRun(fakeC({ root: "xqlab-test-xq_test/v1", id: "dev42abc", status: "connecting" }), { argv: ["--mqtt-config", f] });
  assert.match(r.error, /不連公開伺服器/); assert.equal(r.cleared, undefined);
  fs.rmSync(path.dirname(f), { recursive: true, force: true });
});

test("〔原始碼〕check-scenes、check-flags 跑完都接上清理（預設清、--keep-room 才不清），用 TR. 前綴不跟本檔函式撞名", () => {
  const S = fs.readFileSync(path.join(SCR, "check-scenes.js"), "utf8"), F = fs.readFileSync(path.join(SCR, "check-flags.js"), "utf8");
  for (const [n, s] of [["check-scenes", S], ["check-flags", F]]) {
    assert.match(s, /const TR = require\("\.\/test-room\.js"\)/, n);
    assert.match(s, /TR\.cleanAfterRun\(c, \{ stop: \(\) => adb\("shell", "am", "force-stop", PKG\), argv: process\.argv\.slice\(2\) \}\)/, n);
    assert.match(s, /--keep-room/, n);
    for (const k of Object.keys(TR)) assert.ok(!new RegExp("function " + k + "\\b").test(s), n + " 不能有同名函式 " + k);
  }
  assert.match(S, /if \(!O\.keepRoom\) \{ R\.testRoom = await roomClean\(\); save\(\); console\.log\(TR\.line\(R\.testRoom\)\) \}/);
  assert.ok(S.lastIndexOf("R.testRoom = await roomClean()") > S.lastIndexOf("try { net(true) } catch (e) { }"), "check-scenes 跑完的清理要在網路恢復之後");
  /* W317 後續：catch 裡也會清（中途出錯），那一處要在同一段 catch 先恢復網路 */
  const ci = S.indexOf("R.testRoom = await roomClean()"), cs = S.lastIndexOf("} catch (e) {", ci);
  assert.ok(cs >= 0 && S.slice(cs, ci).includes("try { net(true) } catch (e2) { }"), "check-scenes catch 裡的清理也要先恢復網路");
});
