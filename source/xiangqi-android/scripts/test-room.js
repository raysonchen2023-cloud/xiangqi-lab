#!/usr/bin/env node
// W291③：Android 測試工具跑完，清掉自己在測試房留下的保留訊息，並數整台伺服器的保留訊息總數。
// 起因：12/01 測試房保留訊息累積到 2048 則（伺服器上限 2000 是整台合計），每次重裝 App 都是新的玩家 id，
//   ROOT/h/<id>（戰績摘要）一直留著；超過上限後正式房也存不進新的保留訊息。
// 做法（cleanAfterRun）：
//   1. 從 App 讀房間（XQNet.root()）和玩家 id（meInfo().id）；房間不是 xqlab-test-*/v1 就什麼都不做（正式房 xqlab-r7k2q 寫死不碰）。
//   2. App 連著大廳就叫它自己的 XQNet.forget()（清 h/、u/，跟設定頁「刪除我的資料」同一條）。
//   3. 強制停止 App（stop 回呼，通常是 adb shell am force-stop），免得它重連又把 h/ 發回去。
//   4. 從這台電腦對 ROOT/h/<id>、ROOT/u/<id> 補發空的保留訊息（App 沒連上時 forget 清不到，這步補上）。
//   5. 訂閱 +/v1/# 數整台伺服器的保留訊息；超過 1500 則回 warn，呼叫的工具要印出來通知。
// 清理結果只寫進報告，不改變原本測試的結束代碼。
// 用法（單獨數）：node scripts/test-room.js --count [--mqtt-config <檔案>]   超過 1500 則結束代碼 3
"use strict";
const LIVE_PREFIX = "xqlab-r7k2q/", WARN = 1500, LIMIT = 2000;
const TEST_ROOT = /^xqlab-test-[\w-]{3,40}\/v1$/, PLAYER_ID = /^[A-Za-z0-9_-]{3,40}$/;

/* 只有 xqlab-test-<名稱>/v1 算測試房；正式房、空值、格式不對都不算 */
function isTestRoot(root) { return typeof root === "string" && TEST_ROOT.test(root) && !root.startsWith(LIVE_PREFIX) }
/* 這個玩家要清的主題；房間不是測試房或 id 不對就丟錯（寧可不清，也不要清錯地方） */
function topicsFor(root, id) {
  if (!isTestRoot(root)) throw new Error("不是測試房，不清：" + root);
  if (!PLAYER_ID.test(String(id || ""))) throw new Error("玩家 id 不對，不清：" + id);
  return [root + "/h/" + id, root + "/u/" + id];
}
/* 整台伺服器的保留訊息統計：topics 是收到的非空保留訊息主題 */
function summarize(topics) {
  const byRoom = {}; let live = 0;
  for (const t of topics) { const room = t.split("/")[0]; byRoom[room] = (byRoom[room] || 0) + 1; if (t.startsWith(LIVE_PREFIX)) live++ }
  const total = topics.length;
  return { total, live, test: total - live, byRoom, warn: total > WARN, limit: LIMIT, warnAt: WARN };
}

/* ---------- 連線部分（MQTT 3.1.1 over WebSocket，寫法跟 xiangqi-lab/tools/mqtt-prune.js 一樣） ---------- */
function mqttKit(argv) {
  const MQ = require("../../xiangqi-lab/tools/mqtt-config.js"), CFG = MQ.load(argv || []);
  /* 沒有 mqtt-config.json 時 load 會改連公開伺服器：那不是 App 用的伺服器，清不到也數不準，寧可停下 */
  if (CFG.url === MQ.DEFAULT_URL) throw new Error("沒有專用伺服器設定（tools/mqtt-config.json、--mqtt-config 或 XQ_MQTT_CONFIG），不連公開伺服器");
  const te = new TextEncoder(), td = new TextDecoder();
  const str = (x) => { const b = te.encode(x); return [b.length >> 8, b.length & 255, ...b] };
  const vlen = (n) => { const a = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; a.push(d) } while (n > 0); return a };
  const pkt = (h, body) => new Uint8Array([h, ...vlen(body.length), ...body]);
  /* 連上、訂閱 +/v1/#，收保留訊息到安靜 3 秒（最多 90 秒）；回傳 {ws, got: Map(主題 → 內容)} */
  function collect() {
    return new Promise((res, rej) => {
      const ws = new WebSocket(CFG.url, ["mqtt"]); ws.binaryType = "arraybuffer";
      let buf = new Uint8Array(0), last = 0, subOk = false; const got = new Map();
      const fail = setTimeout(() => { try { ws.close() } catch (e) { } rej(new Error("90 秒內沒收完（連不上或太慢）")) }, 90000);
      const chk = setInterval(() => { if (subOk && Date.now() - last > 3000) { clearTimeout(fail); clearInterval(chk); res({ ws, got }) } }, 500);
      ws.onopen = () => ws.send(MQ.connectPacket({ clientId: "xqroom" + Date.now().toString(36), keepalive: 60, username: CFG.username, password: CFG.password }));
      ws.onmessage = (e) => {
        const n = new Uint8Array(e.data), b = new Uint8Array(buf.length + n.length); b.set(buf); b.set(n, buf.length); buf = b;
        for (;;) {
          if (buf.length < 2) return; let len = 0, mul = 1, i = 1, d; do { if (i >= buf.length) return; d = buf[i++]; len += (d & 127) * mul; mul *= 128 } while (d & 128);
          if (buf.length < i + len) return; const p = buf.slice(0, i + len), body = p.slice(i); buf = buf.slice(i + len); const type = p[0] >> 4;
          if (type === 2) { if (body[1] !== 0) { clearTimeout(fail); clearInterval(chk); return rej(new Error("伺服器拒絕連線（代碼 " + body[1] + "）")) } ws.send(pkt(0x82, [0, 1, ...str("+/v1/#"), 0])) }
          else if (type === 9) { if (body[2] & 0x80) { clearTimeout(fail); clearInterval(chk); return rej(new Error("不准訂閱 +/v1/#（ACL 權限要再檢查）")) } subOk = true; last = Date.now() }
          else if (type === 3) { const tl = (body[0] << 8) | body[1], topic = td.decode(body.slice(2, 2 + tl)), msg = td.decode(body.slice(2 + tl + ((p[0] & 6) ? 2 : 0))); last = Date.now(); if ((p[0] & 1) && msg !== "") got.set(topic, msg) }
        }
      };
      ws.onerror = () => { }; ws.onclose = () => { };
    });
  }
  const bye = (c) => { try { c.ws.send(new Uint8Array([0xE0, 0])); c.ws.close() } catch (e) { } };
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /* 對指定主題發空的保留訊息（伺服器就刪掉保留的那則）；每則隔 150 毫秒（專用伺服器每條連線每秒最多收 10 則） */
  async function clear(topics) {
    for (const t of topics) if (!isTestRoot(t.split("/").slice(0, 2).join("/"))) throw new Error("不是測試房的主題，不清：" + t);
    const c = await collect(); const had = topics.filter((t) => c.got.has(t));
    for (const t of topics) { c.ws.send(pkt(0x31, [...str(t)])); await wait(150) }
    await wait(1500); bye(c); return had;
  }
  async function count() { const c = await collect(); bye(c); return summarize([...c.got.keys()]) }
  return { clear, count };
}

/* c：player-state.js 的 CDP 連線（有 ev）；o.stop：停止 App 的函式；o.kit：測試用替身（預設真的連伺服器） */
async function cleanAfterRun(c, o) {
  o = o || {}; const out = { at: new Date().toISOString() };
  try {
    const info = JSON.parse(await c.ev('JSON.stringify((()=>{try{return{root:window.XQNet&&XQNet.root?XQNet.root():null,id:typeof meInfo==="function"?meInfo().id:null,st:window.XQNet&&XQNet.status?XQNet.status():null}}catch(e){return{err:String(e)}}})())'));
    Object.assign(out, { root: info.root, id: info.id, status: info.st });
    if (!isTestRoot(info.root)) { out.skipped = "不是測試房，不清（" + info.root + "）"; return out }
    const topics = topicsFor(info.root, info.id);
    out.forgot = info.st === "up" ? JSON.parse(await c.ev('JSON.stringify(!!(window.XQNet&&XQNet.forget&&XQNet.forget()))')) : false;
    if (o.stop) { try { await new Promise((r) => setTimeout(r, 800)); o.stop(); out.stopped = true } catch (e) { out.stopped = false; out.stopErr = String(e.message || e) } }
    const kit = o.kit || mqttKit(o.argv);
    out.hadOnServer = await kit.clear(topics); out.cleared = topics;
    out.server = await kit.count();
    if (out.server.warn) out.notice = `⚠ 整台伺服器保留訊息 ${out.server.total} 則，超過 ${WARN}（上限 ${LIMIT}）：請通知開發者，並用 myClaude/tools/mqtt-prune-test.js 清測試房`;
  } catch (e) { out.error = String(e.message || e) }
  return out;
}
/* 給工具印一行摘要 */
function line(r) {
  if (!r) return "測試房清理：沒有執行";
  if (r.error) return "△ 測試房清理失敗：" + r.error;
  if (r.skipped) return "測試房清理：" + r.skipped;
  return `測試房清理：${r.root} 玩家 ${r.id}（App forget ${r.forgot ? "有" : "沒有"}、電腦補清時還在的 ${(r.hadOnServer || []).length} 則）；整台保留訊息 ${r.server.total} 則（測試 ${r.server.test}、正式 ${r.server.live}）` + (r.notice ? "\n" + r.notice : "");
}
module.exports = { isTestRoot, topicsFor, summarize, cleanAfterRun, line, mqttKit, WARN, LIMIT, LIVE_PREFIX };

if (require.main === module) {
  const argv = process.argv.slice(2);
  if (!argv.includes("--count")) { console.error("用法：node scripts/test-room.js --count [--mqtt-config <檔案>]（超過 " + WARN + " 則結束代碼 3）"); process.exit(2) }
  mqttKit(argv).count().then((s) => { console.log(`整台伺服器保留訊息 ${s.total} 則（測試 ${s.test}、正式 ${s.live}；警示 ${WARN}、上限 ${LIMIT}）`, JSON.stringify(s.byRoom)); process.exit(s.warn ? 3 : 0) })
    .catch((e) => { console.error("✘ " + e.message); process.exit(2) });
}
