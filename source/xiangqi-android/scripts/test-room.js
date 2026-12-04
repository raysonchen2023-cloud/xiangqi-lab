#!/usr/bin/env node
// W291③：Android 測試工具跑完，清掉自己在測試房留下的保留訊息，並數整台伺服器的保留訊息總數。
// 起因：12/01 測試房保留訊息累積到 2048 則（伺服器上限 2000 是整台合計），每次重裝 App 都是新的玩家 id，
//   ROOT/h/<id>（戰績摘要）一直留著；超過上限後正式房也存不進新的保留訊息。
// 做法（cleanAfterRun）：
//   1. 從 App 讀房間（XQNet.root()）和玩家 id（meInfo().id）；房間不是 xqlab-test-*/v1 就什麼都不做（正式房 xqlab-r7k2q 寫死不碰）。
//   2. App 連著大廳就叫它自己的 XQNet.forget()（清 h/、u/，跟設定頁「刪除我的資料」同一條）。
//   3. 強制停止 App（stop 回呼，通常是 adb shell am force-stop），免得它重連又把 h/ 發回去。
//   4. 從這台電腦對 ROOT/h/<id>、ROOT/u/<id> 補發空的保留訊息（App 沒連上時 forget 清不到，這步補上）。
//      W317①：連上就直接發，不先訂閱整台再刪；訂閱被拒、數太久都不會擋到清理。
//   5. 另外連一次，訂閱 +/v1/# 數整台伺服器的保留訊息；超過 1500 則回 warn，呼叫的工具要印出來通知。
//      W317②：同一次順便確認那兩個主題已經不在；還在就記成清理失敗（QoS0 發出去沒有回條，只有讀回來才算數）。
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
/* W317⑤：公開伺服器用主機名稱判斷（不分大小寫、結尾的點去掉，不管 ws／wss、連接埠、路徑），子網域也算；
   網址解析不了也當成不能連。原本只比完整網址字串，設定檔用 host 寫 broker.emqx.io 或換連接埠就擋不到 */
function isPublicUrl(url, defUrl) {
  const host = (u) => { try { return new URL(String(u)).hostname.toLowerCase().replace(/\.+$/, "") || null } catch (e) { return null } };
  const pub = host(defUrl), me = host(url);
  return !me || !pub || me === pub || me.endsWith("." + pub);
}

/* ---------- 連線部分（MQTT 3.1.1 over WebSocket，寫法跟 xiangqi-lab/tools/mqtt-prune.js 一樣） ----------
   deps（測試用）：WebSocket＝假連線替身；timing＝把等待時間調短。正式跑不傳，用全域 WebSocket 和預設時間 */
function mqttKit(argv, deps) {
  deps = deps || {};
  const MQ = require("../../xiangqi-lab/tools/mqtt-config.js"), CFG = MQ.load(argv || []);
  /* 沒有 mqtt-config.json 時 load 會改連公開伺服器：那不是 App 用的伺服器，清不到也數不準，寧可停下 */
  if (isPublicUrl(CFG.url, MQ.DEFAULT_URL)) throw new Error("沒有專用伺服器設定（tools/mqtt-config.json、--mqtt-config 或 XQ_MQTT_CONFIG），或設定指向公開伺服器，不連公開伺服器");
  const WS = deps.WebSocket || globalThis.WebSocket;
  const T = Object.assign({ connect: 30000, max: 90000, quiet: 3000, tick: 500, gap: 150, flush: 1500 }, deps.timing || {});
  const te = new TextEncoder(), td = new TextDecoder();
  const str = (x) => { const b = te.encode(x); return [b.length >> 8, b.length & 255, ...b] };
  const vlen = (n) => { const a = []; do { let d = n % 128; n = Math.floor(n / 128); if (n > 0) d |= 128; a.push(d) } while (n > 0); return a };
  const pkt = (h, body) => new Uint8Array([h, ...vlen(body.length), ...body]);
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  /* 一條連線：連上、等 CONNACK 成功才叫 job.up(ws, ctl)；之後收到的封包交給 job.pkt(type, 整包, 內容, ctl)。
     ctl.done(值)／ctl.fail(錯) 結束；結束時一定送 DISCONNECT 並關線；ms 內沒結束就算失敗 */
  function session(job, ms, what) {
    return new Promise((res, rej) => {
      let ws = null, buf = new Uint8Array(0), over = false, up = false;
      const tm = setTimeout(() => end(new Error(what + "：" + Math.round(ms / 1000) + " 秒內沒做完（連不上或太慢）")), ms);
      function end(err, val) { if (over) return; over = true; clearTimeout(tm); try { ws.send(new Uint8Array([0xE0, 0])); ws.close() } catch (e) { } if (err) rej(err); else res(val) }
      const ctl = { done: (v) => end(null, v), fail: (e) => end(e), isOver: () => over };
      try { ws = new WS(CFG.url, ["mqtt"]) } catch (e) { return end(new Error(what + "：連不上（" + e.message + "）")) }
      ws.binaryType = "arraybuffer";
      ws.onopen = () => ws.send(MQ.connectPacket({ clientId: "xqroom" + Date.now().toString(36), keepalive: 60, username: CFG.username, password: CFG.password }));
      ws.onmessage = (e) => {
        const n = new Uint8Array(e.data), b = new Uint8Array(buf.length + n.length); b.set(buf); b.set(n, buf.length); buf = b;
        for (;;) {
          if (over || buf.length < 2) return; let len = 0, mul = 1, i = 1, d; do { if (i >= buf.length) return; d = buf[i++]; len += (d & 127) * mul; mul *= 128 } while (d & 128);
          if (buf.length < i + len) return; const p = buf.slice(0, i + len), body = p.slice(i); buf = buf.slice(i + len); const type = p[0] >> 4;
          if (type === 2 && !up) { if (body[1] !== 0) return end(new Error("伺服器拒絕連線（代碼 " + body[1] + "）")); up = true; Promise.resolve().then(() => job.up(ws, ctl)).catch((x) => end(x)) }
          else if (up && job.pkt) job.pkt(type, p, body, ctl);
        }
      };
      ws.onerror = () => { };
      ws.onclose = () => end(new Error(what + "：連線中途斷了"));
    });
  }
  /* 對指定主題發空的保留訊息（伺服器就刪掉保留的那則）；每則隔 150 毫秒（專用伺服器每條連線每秒最多收 10 則）。
     W317①：連上就發，不先訂閱整台；第二層防護：每個主題都要在測試房，不然連線都不開 */
  async function clear(topics) {
    for (const t of topics) if (!isTestRoot(t.split("/").slice(0, 2).join("/"))) throw new Error("不是測試房的主題，不清：" + t);
    return session({
      up: async (ws, ctl) => {
        for (const t of topics) { if (ctl.isOver()) return; ws.send(pkt(0x31, [...str(t)])); await wait(T.gap) }
        await wait(T.flush); ctl.done(topics.slice());
      },
    }, T.connect + topics.length * T.gap + T.flush, "補清");
  }
  /* 另開一條連線訂閱 +/v1/#，收保留訊息到安靜 3 秒（最多 90 秒）。check＝要確認已經不在的主題（W317②），結果放 stillThere */
  async function count(check) {
    const got = new Map(); let last = 0, chk = null;
    try {
      await session({
        up: (ws) => ws.send(pkt(0x82, [0, 1, ...str("+/v1/#"), 0])),
        pkt: (type, p, body, ctl) => {
          if (type === 9) {
            if (body[2] & 0x80) return ctl.fail(new Error("不准訂閱 +/v1/#（ACL 權限要再檢查）"));
            last = Date.now(); if (!chk) chk = setInterval(() => { if (Date.now() - last > T.quiet) ctl.done() }, T.tick);
          } else if (type === 3) {
            const tl = (body[0] << 8) | body[1], topic = td.decode(body.slice(2, 2 + tl)), msg = td.decode(body.slice(2 + tl + ((p[0] & 6) ? 2 : 0))); last = Date.now();
            if (p[0] & 1) { if (msg !== "") got.set(topic, msg); else got.delete(topic) }
          }
        },
      }, T.max, "數保留訊息");
    } finally { clearInterval(chk) }
    const s = summarize([...got.keys()]);
    if (Array.isArray(check)) s.stillThere = check.filter((t) => got.has(t));
    return s;
  }
  return { clear, count };
}

/* c：player-state.js 的 CDP 連線（有 ev）；o.stop：停止 App 的函式；o.kit：測試用替身（預設真的連伺服器）；o.deps：傳給 mqttKit 的測試替身 */
async function cleanAfterRun(c, o) {
  o = o || {}; const out = { at: new Date().toISOString() };
  try {
    const info = JSON.parse(await c.ev('JSON.stringify((()=>{try{return{root:window.XQNet&&XQNet.root?XQNet.root():null,id:typeof meInfo==="function"?meInfo().id:null,st:window.XQNet&&XQNet.status?XQNet.status():null}}catch(e){return{err:String(e)}}})())'));
    Object.assign(out, { root: info.root, id: info.id, status: info.st });
    if (!isTestRoot(info.root)) { out.skipped = "不是測試房，不清（" + info.root + "）"; return out }
    const topics = topicsFor(info.root, info.id);
    out.forgot = info.st === "up" ? JSON.parse(await c.ev('JSON.stringify(!!(window.XQNet&&XQNet.forget&&XQNet.forget()))')) : false;
    if (o.stop) { try { await new Promise((r) => setTimeout(r, 800)); o.stop(); out.stopped = true } catch (e) { out.stopped = false; out.stopErr = String(e.message || e) } }
    const kit = o.kit || mqttKit(o.argv, o.deps);
    out.sent = await kit.clear(topics);
    out.server = await kit.count(topics);
    if (out.server.warn) out.notice = `⚠ 整台伺服器保留訊息 ${out.server.total} 則，超過 ${WARN}（上限 ${LIMIT}）：請通知開發者，並用 myClaude/tools/mqtt-prune-test.js 清測試房`;
    /* W317②：讀回來確認過才記成已清；還在就是清理失敗 */
    const left = out.server.stillThere;
    if (Array.isArray(left) && left.length) { out.leftover = left; throw new Error("補清後伺服器上還在：" + left.join("、")) }
    if (Array.isArray(left)) out.cleared = topics; else out.verified = false;
  } catch (e) { out.error = String(e.message || e) }
  return out;
}
/* 給工具印一行摘要 */
function line(r) {
  if (!r) return "測試房清理：沒有執行";
  if (r.error) return "△ 測試房清理失敗：" + r.error;
  if (r.skipped) return "測試房清理：" + r.skipped;
  return `測試房清理：${r.root} 玩家 ${r.id}（App forget ${r.forgot ? "有" : "沒有"}、電腦補清 ${(r.sent || []).length} 則、${r.cleared ? "讀回確認已不在" : "沒有讀回確認"}）；整台保留訊息 ${r.server.total} 則（測試 ${r.server.test}、正式 ${r.server.live}）` + (r.notice ? "\n" + r.notice : "");
}
module.exports = { isTestRoot, topicsFor, summarize, isPublicUrl, cleanAfterRun, line, mqttKit, WARN, LIMIT, LIVE_PREFIX };

if (require.main === module) {
  const argv = process.argv.slice(2);
  if (!argv.includes("--count")) { console.error("用法：node scripts/test-room.js --count [--mqtt-config <檔案>]（超過 " + WARN + " 則結束代碼 3）"); process.exit(2) }
  mqttKit(argv).count().then((s) => { console.log(`整台伺服器保留訊息 ${s.total} 則（測試 ${s.test}、正式 ${s.live}；警示 ${WARN}、上限 ${LIMIT}）`, JSON.stringify(s.byRoom)); process.exit(s.warn ? 3 : 0) })
    .catch((e) => { console.error("✘ " + e.message); process.exit(2) });
}
