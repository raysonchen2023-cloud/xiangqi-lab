// W317（12/03）：#380（W291③ 測試房清理）審查留下的 5 點建議（xiangqi-android/scripts/test-room.js、check-flags.js）
//   ① clear 先訂閱整台才刪：訂閱被拒或逾時就一則都不清 → 改成連上就發空的保留訊息，另外連一次去數。
//   ② QoS0 發完沒讀回就記成已清 → count 時確認那兩個主題已經不在，還在就是清理失敗。
//   ③ check-flags 中途出錯走 catch 時沒有清。
//   ④ 測試缺口：clear 的第二層防護、接線只比原始碼文字、清理失敗改到結束代碼都不會紅。
//   ⑤ 公開伺服器只比完整網址字串，用 host 寫 broker.emqx.io 或換連接埠就擋不到。
// 做法：假的 MQTT 伺服器（WebSocket 替身，照 MQTT 3.1.1 封包回 CONNACK、SUBACK、保留訊息，記下每條連線做了什麼）跑真的 test-room.js；
//   check-flags.js 用子行程整支照實際流程跑（預載檔把 adb、CDP、模擬器檢查、攔截換成替身，WebSocket 換成假伺服器），不連真的伺服器、不碰正式大廳。
// 每點都有改壞驗證：把改壞的複本寫到暫存資料夾再 require／執行，同一個情境一定要以 AssertionError 失敗。
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), os = require("os"), cp = require("child_process");
const SRC = path.join(__dirname, "..", "..");
const SCR = path.join(SRC, "xiangqi-android", "scripts");
const TR = require(path.join(SCR, "test-room.js"));
const FLAGS = path.join(SCR, "check-flags.js"), SCENES = path.join(SCR, "check-scenes.js");

const ROOM = "xqlab-test-xq_test/v1", ID = "dev42abc", TOPICS = [ROOM + "/h/" + ID, ROOM + "/u/" + ID];
const LIVE_T = "xqlab-r7k2q/v1/h/liveP", OTHER_T = ROOM + "/h/other1";
const FAST = { connect: 3000, max: 5000, quiet: 60, tick: 10, gap: 1, flush: 5 };

const TMP = [];
const mkTmp = () => { const d = fs.mkdtempSync(path.join(os.tmpdir(), "w317-")); TMP.push(d); return d };
test.after(() => { for (const d of TMP) { try { fs.rmSync(d, { recursive: true, force: true }) } catch (e) { } } });
const cfgFile = (o) => { const f = path.join(mkTmp(), "mqtt.json"); fs.writeFileSync(f, JSON.stringify(Object.assign({ username: "", password: "" }, o))); return f };
/* 專用伺服器設定（假網址，.invalid 不會解析；連線一律走假伺服器替身） */
const PRIV = cfgFile({ url: "wss://mqtt.test.invalid:8084/mqtt" });

/* 假的 MQTT 伺服器：每 new 一次算一條連線；state.store＝伺服器上的保留訊息；state.log＝每條連線做了什麼。
   opt.refuse：CONNACK 回拒絕代碼；opt.denySub：SUBACK 回 0x80；opt.ignoreDelete：收到空的保留訊息也不刪（模擬 QoS0 掉了）。
   這個函式會被 toString 放進子行程的預載檔，不能用外面的變數 */
function makeFakeWS(state, opt) {
  opt = opt || {};
  const te = new TextEncoder(), td = new TextDecoder();
  const vlen = (n) => { const a = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; a.push(d) } while (n > 0); return a };
  const str = (x) => { const b = te.encode(x); return [b.length >> 8, b.length & 255, ...b] };
  return class FakeWS {
    constructor(url) { this.id = ++state.conns; this.closed = false; state.log.push({ conn: this.id, op: "open", url }); setImmediate(() => { if (!this.closed && this.onopen) this.onopen() }) }
    push(bytes) { const u = new Uint8Array(bytes); setImmediate(() => { if (!this.closed && this.onmessage) this.onmessage({ data: u.buffer }) }) }
    send(data) {
      if (this.closed) throw new Error("連線已關");
      const b = new Uint8Array(data), type = b[0] >> 4; let len = 0, mul = 1, i = 1, d;
      do { d = b[i++]; len += (d & 127) * mul; mul *= 128 } while (d & 128);
      const body = b.slice(i, i + len);
      if (type === 1) { state.log.push({ conn: this.id, op: "connect" }); this.push([0x20, 2, 0, opt.refuse || 0]) }
      else if (type === 8) {
        const tl = (body[2] << 8) | body[3], filter = td.decode(body.slice(4, 4 + tl));
        state.log.push({ conn: this.id, op: "subscribe", filter }); this.push([0x90, 3, body[0], body[1], opt.denySub ? 0x80 : 0]);
        if (!opt.denySub && filter === "+/v1/#") for (const t of Object.keys(state.store)) if (t.split("/")[1] === "v1") { const pb = [...str(t), ...te.encode(state.store[t])]; this.push([0x31, ...vlen(pb.length), ...pb]) }
      } else if (type === 3) {
        const tl = (body[0] << 8) | body[1], topic = td.decode(body.slice(2, 2 + tl)), qos = (b[0] >> 1) & 3, payload = td.decode(body.slice(2 + tl + (qos ? 2 : 0))), retain = Boolean(b[0] & 1);
        state.log.push({ conn: this.id, op: "publish", topic, retain, qos, payload });
        if (retain) { if (payload === "") { if (!opt.ignoreDelete) delete state.store[topic] } else state.store[topic] = payload }
      } else if (type === 14) state.log.push({ conn: this.id, op: "disconnect" });
    }
    close() { if (this.closed) return; this.closed = true; state.log.push({ conn: this.id, op: "close" }); setImmediate(() => { if (this.onclose) this.onclose() }) }
  };
}
const freshState = () => { const st = { conns: 0, log: [], store: {} }; for (const t of [...TOPICS, OTHER_T, LIVE_T]) st.store[t] = "x"; return st };
/* 假的 CDP 連線：照 App 狀態回答 ev */
function fakeC(st) {
  return { ev: async (code) => { if (/XQNet\.forget\(\)/.test(code)) return "true"; if (/XQNet\.root\(\)/.test(code)) return JSON.stringify({ root: st.root, id: st.id, st: st.status }); throw new Error("沒預期的 ev：" + code) } };
}
const upC = () => fakeC({ root: ROOM, id: ID, status: "up" });

/* 改壞的複本：test-room.js、check-flags.js、mqtt-config.js 照原本的相對位置抄到暫存資料夾，套上改壞的地方（每處都要真的找得到） */
const COPY = ["xiangqi-android/scripts/test-room.js", "xiangqi-android/scripts/check-flags.js", "xiangqi-lab/tools/mqtt-config.js", "xiangqi-android/scripts/check-scenes.js"];
function mutant(edits) {
  const d = mkTmp(); const used = new Set();
  for (const rel of COPY) {
    let s = fs.readFileSync(path.join(SRC, rel), "utf8");
    for (const [k, e] of edits.entries()) if (e.file === rel) { const at = s.indexOf(e.from); assert.ok(at >= 0, "改壞用的字串找不到：" + e.from); s = s.slice(0, at) + e.to + s.slice(at + e.from.length); used.add(k) }
    fs.mkdirSync(path.dirname(path.join(d, rel)), { recursive: true }); fs.writeFileSync(path.join(d, rel), s);
  }
  assert.equal(used.size, edits.length, "每處改壞都要套上");
  return { tr: () => require(path.join(d, COPY[0])), flags: path.join(d, COPY[1]), scenes: path.join(d, COPY[3]) };
}
/* 改壞的複本跑同一個情境，一定要以 AssertionError 失敗（不是別的錯，也不能通過） */
const mustFail = (p) => assert.rejects(p, (e) => { assert.ok(e instanceof assert.AssertionError, "改壞的複本要以斷言失敗，實際是：" + (e && e.stack)); return true });
const TR_FILE = COPY[0], CF_FILE = COPY[1], CS_FILE = COPY[3];

/* ---------- 情境（同一份給正本跑、給改壞的複本跑） ---------- */

/* ① 清理連上就發空的保留訊息、不訂閱；之後去數時訂閱被拒，也已經清掉了 */
async function scClearFirst(T) {
  const st = freshState(), kit = T.mqttKit(["--mqtt-config", PRIV], { WebSocket: makeFakeWS(st, { denySub: true }), timing: FAST });
  let sent; try { sent = await kit.clear(TOPICS) } catch (e) { assert.fail("訂閱被拒時 clear 照樣要清：" + e.message) }
  assert.deepEqual(sent, TOPICS);
  for (const t of TOPICS) assert.equal(st.store[t], undefined, "要被清掉：" + t);
  assert.equal(st.store[OTHER_T], "x", "別人的不動"); assert.equal(st.store[LIVE_T], "x", "正式房不動");
  const c1 = st.log.filter((x) => x.conn === 1);
  assert.ok(!c1.some((x) => x.op === "subscribe"), "清理那條連線不訂閱整台");
  assert.deepEqual(c1.filter((x) => x.op === "publish").map((x) => [x.topic, x.retain, x.payload]), TOPICS.map((t) => [t, true, ""]), "對兩個主題發空的保留訊息");
  assert.ok(c1.some((x) => x.op === "disconnect"), "發完要斷線");
  await assert.rejects(kit.count(TOPICS), /不准訂閱/);
  /* 走 cleanAfterRun 整條：清掉了，但數不到、沒讀回確認 → 記 error，不記成已清 */
  const st2 = freshState();
  const r = await T.cleanAfterRun(upC(), { argv: ["--mqtt-config", PRIV], deps: { WebSocket: makeFakeWS(st2, { denySub: true }), timing: FAST } });
  for (const t of TOPICS) assert.equal(st2.store[t], undefined, "cleanAfterRun 也要先清掉：" + t);
  assert.deepEqual(r.sent, TOPICS); assert.match(String(r.error), /不准訂閱/); assert.equal(r.cleared, undefined);
}

/* ② 另開一條連線數，確認兩個主題已經不在才記成已清；伺服器沒刪（QoS0 掉了）就是清理失敗 */
async function scVerify(T) {
  let st = freshState();
  let r = await T.cleanAfterRun(upC(), { argv: ["--mqtt-config", PRIV], deps: { WebSocket: makeFakeWS(st), timing: FAST } });
  assert.equal(r.error, undefined, String(r.error)); assert.deepEqual(r.cleared, TOPICS); assert.deepEqual(r.server.stillThere, []);
  assert.equal(r.server.total, 2); assert.equal(r.server.live, 1);
  const pubConn = st.log.find((x) => x.op === "publish").conn, subConn = st.log.find((x) => x.op === "subscribe").conn;
  assert.notEqual(pubConn, subConn, "清和數是兩條連線");
  assert.ok(st.log.findIndex((x) => x.op === "subscribe") > st.log.map((x) => x.op).lastIndexOf("publish"), "清完才去數");
  assert.match(T.line(r), /讀回確認已不在/);
  st = freshState();
  r = await T.cleanAfterRun(upC(), { argv: ["--mqtt-config", PRIV], deps: { WebSocket: makeFakeWS(st, { ignoreDelete: true }), timing: FAST } });
  assert.match(String(r.error), /還在/, "伺服器上還在就要記失敗");
  assert.deepEqual(r.leftover, TOPICS); assert.equal(r.cleared, undefined); assert.match(T.line(r), /清理失敗/);
}

/* ④ clear() 第二層防護：主題裡混了不是測試房的，整批不清、連線都不開 */
async function scSecondLayer(T) {
  for (const bad of [LIVE_T, "xqlab-test-xq_test/v2/h/x", "xqlab-test-ab/v1/h/x", "other/v1/h/x"]) {
    const st = freshState(), kit = T.mqttKit(["--mqtt-config", PRIV], { WebSocket: makeFakeWS(st), timing: FAST });
    let err = null; try { await kit.clear([TOPICS[0], bad]) } catch (e) { err = e }
    assert.ok(err && /不是測試房的主題/.test(err.message), "混了 " + bad + " 要整批不清：" + (err && err.message));
    assert.equal(st.conns, 0, "連線都不能開：" + bad); assert.equal(st.store[LIVE_T], "x"); assert.equal(st.store[TOPICS[0]], "x");
  }
}

/* ⑤ 公開伺服器用主機名稱判斷：host 寫法、大小寫、換連接埠、ws://、結尾的點、子網域都擋；專用伺服器照常 */
async function scPublicHost(T) {
  const st = freshState(), WS = makeFakeWS(st);
  for (const o of [{ host: "broker.emqx.io", port: 8083 }, { host: "BROKER.EMQX.IO" }, { url: "ws://broker.emqx.io:8083/mqtt" }, { url: "wss://broker.emqx.io./mqtt" }, { url: "wss://Broker.Emqx.Io:443/other" }, { url: "wss://eu.broker.emqx.io:8084/mqtt" }])
    assert.throws(() => T.mqttKit(["--mqtt-config", cfgFile(o)], { WebSocket: WS }), /不連公開伺服器/, JSON.stringify(o));
  for (const o of [{ url: "wss://mqtt.test.invalid:8084/mqtt" }, { host: "broker.emqx.io.example.test" }])
    assert.doesNotThrow(() => T.mqttKit(["--mqtt-config", cfgFile(o)], { WebSocket: WS }), JSON.stringify(o));
  assert.equal(st.conns, 0);
}

/* check-flags.js 子行程：預載檔把 adb、CDP、player-state、device-guard、cdn-route 換成替身，WebSocket 換成假伺服器；
   check-flags.js 自己的等待（sleep）縮成 0，test-room.js 的等待照實際時間。這個函式會被 toString 放進預載檔 */
function preloadMain(cfg) {
  const fs = require("fs"), Module = require("module"), cp = require("child_process");
  const state = { conns: 0, log: [], store: {}, preload: 0 };
  for (const t of cfg.retained) state.store[t] = "x";
  globalThis.WebSocket = makeFakeWS(state, cfg.broker);
  process.on("exit", () => { try { fs.writeFileSync(cfg.stateOut, JSON.stringify(state)) } catch (e) { } });
  const oT = global.setTimeout;
  global.setTimeout = function (fn, ms, ...a) { const at = String(new Error().stack).split("\n")[2] || ""; return oT.call(this, fn, at.includes(cfg.target) ? 0 : ms, ...a) };
  cp.execFileSync = (file, args) => {
    const a = args.slice(2); state.log.push({ op: "adb", args: a.join(" ") });
    if (a[1] === "pidof") return Buffer.from("1234"); if (a[1] === "dumpsys") return Buffer.from("    versionName=9.9\n"); if (a[1] === "getprop") return Buffer.from("sdk");
    return Buffer.from("");
  };
  const FLAGS_URL = "https://flags.test.invalid/flags.json", rlog = [{ url: FLAGS_URL }];
  const mkC = () => ({
    ev: async (code) => {
      if (code.includes("XQNet.forget()")) return "true";
      if (code.includes("XQNet.root()")) return JSON.stringify({ root: cfg.root, id: cfg.id, st: "up" });
      if (code.includes("XQNet.status")) return "up";   /* check-scenes 的 roomClean 等大廳連上 */
      if (code.includes('localStorage.getItem("xqFlags")')) return JSON.stringify({ v: 1, off: { [cfg.code]: "x" } });
      if (code.includes("location.hash =")) { const m = code.match(/for \(const s of (\[.*\])\) has\[s\]/), has = {}; for (const s of m ? JSON.parse(m[1]) : []) has[s] = true; return { hash: "#x", has } }
      if (code.includes("xqFlag") || code.includes('typeof route==="function"')) return true;
      return null;
    },
    send: async () => ({}), close() { },
  });
  const fakes = {
    "./cdp.js": { connect: async () => mkC() },
    "./player-state.js": { setupPlayer: async () => { if (cfg.failSetup) throw new Error("玩家狀態沒設成（替身）"); return { fake: true } }, waitPreload: async () => { state.preload++; return state.preload !== cfg.failPreloadAt } },
    "./device-guard.js": { checkDevice: () => (cfg.notEmu ? { ok: false, emulator: false, message: "不是模擬器（替身）" } : { ok: true, emulator: true }) },
    "./cdn-route.js": { routeCdn: async () => rlog, probeOk: async () => true, summarize: () => ({ fake: true }), judgeOutside: () => ({ code: 0, why: "" }), runOutside: async () => null, apkDataFiles: () => [], FLAGS_URL },
  };
  const oR = Module.prototype.require;
  Module.prototype.require = function (id) { if (String(this.filename || "").endsWith(cfg.target + ".js") && Object.prototype.hasOwnProperty.call(fakes, id)) return fakes[id]; return oR.apply(this, arguments) };
}
const PRELOAD_SRC = makeFakeWS.toString() + "\n(" + preloadMain.toString() + ")(JSON.parse(require(\"fs\").readFileSync(process.env.W317_CFG, \"utf8\")));\n";
/* 整支 check-flags.js 跑一次：o.failPreloadAt＝第幾次等預載時失敗（走 catch）；o.broker＝假伺服器的設定 */
function runFlags(flagsPath, o) {
  o = o || {}; const d = mkTmp(), out = path.join(d, "out"), stOut = path.join(d, "state.json"), pcfg = path.join(d, "pre.json"), pre = path.join(d, "preload.js"), codes = path.join(d, "codes.json");
  fs.writeFileSync(codes, JSON.stringify({ codes: [{ code: "play_a", sid: "central", spot: "a" }, { code: "play_b", sid: "screen", spot: "b" }] }));
  fs.writeFileSync(pcfg, JSON.stringify({ target: "check-flags", root: ROOM, id: ID, code: "play_a", retained: Object.keys(freshState().store), broker: o.broker || {}, failPreloadAt: o.failPreloadAt || 0, stateOut: stOut }));
  fs.writeFileSync(pre, PRELOAD_SRC);
  const env = Object.assign({}, process.env, { W317_CFG: pcfg }); delete env.NODE_TEST_CONTEXT; delete env.XQ_MQTT_CONFIG;
  const r = cp.spawnSync(process.execPath, ["-r", pre, flagsPath, "--codes", codes, "--only", "play_a", "--out", out, "--mqtt-config", PRIV], { encoding: "utf8", env, timeout: 90000, windowsHide: true });
  const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")) } catch (e) { return null } };
  return { code: r.status, R: rd(path.join(out, "flags.json")), st: rd(stOut), out: String(r.stdout) + String(r.stderr) + (r.error ? String(r.error) : "") };
}

/* ③ 中途出錯（第 2 次等預載失敗）走 catch：結束代碼照舊 2，也要清這次的 h/、u/ */
async function scCatchCleans(flagsPath) {
  const r = runFlags(flagsPath, { failPreloadAt: 2 });
  assert.ok(r.R && r.st, "沒有 flags.json 或伺服器紀錄：" + r.out);
  assert.equal(r.code, 2, r.out); assert.match(String(r.R.error), /預載頁/);
  assert.ok(r.R.testRoom && Array.isArray(r.R.testRoom.cleared), "catch 也要清：" + JSON.stringify(r.R.testRoom));
  assert.deepEqual(r.R.testRoom.cleared, TOPICS);
  for (const t of TOPICS) assert.equal(r.st.store[t], undefined, "伺服器上要被清掉：" + t);
  assert.equal(r.st.store[LIVE_T], "x"); assert.equal(r.st.store[OTHER_T], "x");
  assert.ok(r.st.log.some((x) => x.op === "adb" && /force-stop/.test(x.args)), "清之前停 App");
}

/* ④ 跑完的接線：照實際流程跑完，報告有 testRoom、伺服器上真的清掉、印出摘要 */
async function scRunCleans(flagsPath) {
  const r = runFlags(flagsPath, {});
  assert.ok(r.R && r.st, "沒有 flags.json 或伺服器紀錄：" + r.out);
  assert.equal(r.code, 1, "替身畫面設計成開關關不掉，應該是不通過：" + r.out); assert.equal(r.R.error, undefined, r.out);
  assert.ok(r.R.testRoom && Array.isArray(r.R.testRoom.cleared), "跑完要清：" + JSON.stringify(r.R.testRoom));
  for (const t of TOPICS) assert.equal(r.st.store[t], undefined, "伺服器上要被清掉：" + t);
  assert.match(r.out, /測試房清理：xqlab-test-xq_test\/v1 玩家 dev42abc/);
}

/* ④ 清理不影響結束代碼：同一輪清理成功、清理失敗（伺服器拒絕連線），結束代碼要一樣；走 catch 時也照舊 2 */
async function scExitCode(flagsPath) {
  const ok = runFlags(flagsPath, {}), bad = runFlags(flagsPath, { broker: { refuse: 5 } });
  assert.ok(ok.R && bad.R, ok.out + bad.out);
  assert.ok(Array.isArray(ok.R.testRoom && ok.R.testRoom.cleared), JSON.stringify(ok.R.testRoom));
  assert.match(String(bad.R.testRoom && bad.R.testRoom.error), /拒絕連線/);
  assert.equal(ok.code, 1, ok.out); assert.equal(bad.code, ok.code, "清理失敗不能改結束代碼：" + bad.out);
  const badCatch = runFlags(flagsPath, { failPreloadAt: 2, broker: { refuse: 5 } });
  assert.ok(badCatch.R, badCatch.out); assert.match(String(badCatch.R.testRoom && badCatch.R.testRoom.error), /拒絕連線/);
  assert.equal(badCatch.code, 2, badCatch.out);
}

/* check-scenes.js 子行程（W317 後續）：同一套替身；o.failSetup＝設玩家狀態時出錯（過了裝置檢查之後）；o.notEmu＝裝置檢查不過 */
function runScenes(scenesPath, o) {
  o = o || {}; const d = mkTmp(), out = path.join(d, "out"), stOut = path.join(d, "state.json"), pcfg = path.join(d, "pre.json"), pre = path.join(d, "preload.js");
  fs.writeFileSync(pcfg, JSON.stringify({ target: "check-scenes", root: ROOM, id: ID, code: "x", retained: Object.keys(freshState().store), broker: o.broker || {}, failSetup: !!o.failSetup, notEmu: !!o.notEmu, stateOut: stOut }));
  fs.writeFileSync(pre, PRELOAD_SRC);
  const env = Object.assign({}, process.env, { W317_CFG: pcfg }); delete env.NODE_TEST_CONTEXT; delete env.XQ_MQTT_CONFIG;
  const r = cp.spawnSync(process.execPath, ["-r", pre, scenesPath, "--mode", "online", "--out", out, "--mqtt-config", PRIV], { encoding: "utf8", env, timeout: 90000, windowsHide: true });
  const rd = (f) => { try { return JSON.parse(fs.readFileSync(f, "utf8")) } catch (e) { return null } };
  return { code: r.status, R: rd(path.join(out, "scenes.json")), st: rd(stOut), out: String(r.stdout) + String(r.stderr) + (r.error ? String(r.error) : "") };
}

/* ⑥ check-scenes 過了裝置檢查後出錯走 catch：結束代碼照舊 2，也清這次的 h/、u/；裝置檢查就沒過（不是模擬器）：不碰這台、不連伺服器 */
async function scScenesCatch(scenesPath) {
  const r = runScenes(scenesPath, { failSetup: true });
  assert.ok(r.R && r.st, "沒有 scenes.json 或伺服器紀錄：" + r.out);
  assert.equal(r.code, 2, r.out); assert.match(String(r.R.error), /玩家狀態沒設成/);
  assert.ok(r.R.testRoom && Array.isArray(r.R.testRoom.cleared), "catch 也要清：" + JSON.stringify(r.R.testRoom) + r.out);
  assert.deepEqual(r.R.testRoom.cleared, TOPICS);
  for (const t of TOPICS) assert.equal(r.st.store[t], undefined, "伺服器上要被清掉：" + t);
  assert.equal(r.st.store[LIVE_T], "x"); assert.equal(r.st.store[OTHER_T], "x");
  assert.match(r.out, /測試房清理：xqlab-test-xq_test\/v1 玩家 dev42abc/);
  const bad = runScenes(scenesPath, { failSetup: true, broker: { refuse: 5 } });
  assert.ok(bad.R, bad.out); assert.match(String(bad.R.testRoom && bad.R.testRoom.error), /拒絕連線/); assert.equal(bad.code, 2, "清理失敗結束代碼照舊 2：" + bad.out);
  const ne = runScenes(scenesPath, { notEmu: true });
  assert.ok(ne.R && ne.st, ne.out); assert.equal(ne.code, 2, ne.out); assert.match(String(ne.R.error), /不是模擬器/);
  assert.equal(ne.R.testRoom, undefined, "裝置檢查沒過不清");
  assert.equal(ne.st.conns, 0, "裝置檢查沒過不連伺服器");
  assert.ok(!ne.st.log.some((x) => x.op === "adb" && /am (force-stop|start)/.test(x.args)), "裝置檢查沒過不動 App：" + JSON.stringify(ne.st.log));
}

/* ---------- 正本 ---------- */
test("〔行為〕① 清理連上就發空的保留訊息、不先訂閱整台；之後數的時候訂閱被拒，也已經清掉（cleanAfterRun 記 error、不記成已清）", () => scClearFirst(TR));
test("〔行為〕② 另開一條連線數，讀回確認兩個主題已經不在才記成已清；伺服器沒刪就記清理失敗、列出還在的主題", () => scVerify(TR));
test("〔行為〕④ clear() 第二層防護：混了正式房、v2、名稱太短、別的根的主題，整批不清、連線都不開", () => scSecondLayer(TR));
test("〔行為〕⑤ 公開伺服器用主機名稱判斷：host 寫法、大小寫、換連接埠、ws://、結尾的點、子網域都擋；專用伺服器照常", () => scPublicHost(TR));
test("〔行為〕③ check-flags 中途出錯走 catch：結束代碼 2，也清掉這次的 h/、u/（整支子行程照實際流程跑）", () => scCatchCleans(FLAGS));
test("〔行為〕④ check-flags 跑完的清理接線：報告有 testRoom.cleared、伺服器上真的清掉、印出摘要", () => scRunCleans(FLAGS));
test("〔行為〕④ check-flags 清理不影響結束代碼：清理成功、伺服器拒絕連線兩次結束代碼一樣；走 catch 時照舊 2", () => scExitCode(FLAGS));
test("〔行為〕⑥ check-scenes 中途出錯走 catch：結束代碼 2，也清掉這次的 h/、u/；清理失敗不改結束代碼；不是模擬器就不碰（整支子行程照實際流程跑）", () => scScenesCatch(SCENES));

/* ---------- 改壞驗證 ---------- */
test("〔行為〕改壞驗證①：clear 改回先訂閱整台再刪 → 訂閱被拒時一則都沒清，情境要紅", () =>
  mustFail(scClearFirst(mutant([{ file: TR_FILE, from: "    return session({\n      up: async (ws, ctl) => {", to: "    await count();\n    return session({\n      up: async (ws, ctl) => {" }]).tr())));
test("〔行為〕改壞驗證②：數的時候不確認主題還在不在、或還在也不記失敗 → 情境要紅（兩種）", async () => {
  await mustFail(scVerify(mutant([{ file: TR_FILE, from: "s.stillThere = check.filter((t) => got.has(t))", to: "s.stillThere = []" }]).tr()));
  await mustFail(scVerify(mutant([{ file: TR_FILE, from: "if (Array.isArray(left) && left.length) {", to: "if (false) {" }]).tr()));
});
test("〔行為〕改壞驗證④：拿掉 clear() 逐主題的第二層防護 → 情境要紅", () =>
  mustFail(scSecondLayer(mutant([{ file: TR_FILE, from: "    for (const t of topics) if (!isTestRoot(t.split(\"/\").slice(0, 2).join(\"/\"))) throw new Error(\"不是測試房的主題，不清：\" + t);\n", to: "" }]).tr())));
test("〔行為〕改壞驗證⑤：公開伺服器改回只比完整網址字串 → 情境要紅", () =>
  mustFail(scPublicHost(mutant([{ file: TR_FILE, from: "if (isPublicUrl(CFG.url, MQ.DEFAULT_URL)) throw", to: "if (CFG.url === MQ.DEFAULT_URL) throw" }]).tr())));
test("〔行為〕改壞驗證③：check-flags 的 catch 拿掉清理 → 情境要紅", () =>
  mustFail(scCatchCleans(mutant([{ file: CF_FILE, from: "save(); await room(); console.error(\"✘ \" + R.error); process.exit(2) }", to: "save(); console.error(\"✘ \" + R.error); process.exit(2) }" }]).flags)));
test("〔行為〕改壞驗證④：接線改成 null && TR.cleanAfterRun、或拿掉跑完的清理 → 情境要紅（兩種；原始碼比對測試對前者照樣會過）", async () => {
  await mustFail(scRunCleans(mutant([{ file: CF_FILE, from: "R.testRoom = await TR.cleanAfterRun(c,", to: "R.testRoom = null && await TR.cleanAfterRun(c," }]).flags));
  await mustFail(scRunCleans(mutant([{ file: CF_FILE, from: "    await room();   /* W291③", to: "    /* W291③" }]).flags));
});
test("〔行為〕改壞驗證⑥：check-scenes 的 catch 拿掉清理、或裝置檢查前就算動過 App → 情境要紅（兩種）", async () => {
  await mustFail(scScenesCatch(mutant([{ file: CS_FILE, from: "    if (began && !O.keepRoom) { R.testRoom = await roomClean();", to: "    if (false) { R.testRoom = await roomClean();" }]).scenes));
  await mustFail(scScenesCatch(mutant([{ file: CS_FILE, from: "  let began = false;", to: "  let began = true;" }]).scenes));
});
test("〔行為〕改壞驗證④：清理失敗改到結束代碼 → 情境要紅", () =>
  mustFail(scExitCode(mutant([{ file: CF_FILE, from: "  process.exit(code);\n}", to: "  process.exit(R.testRoom && R.testRoom.error ? 2 : code);\n}" }]).flags)));
