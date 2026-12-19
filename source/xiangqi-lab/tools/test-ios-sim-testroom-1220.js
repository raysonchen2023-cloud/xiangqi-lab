// 12/20：iOS 模擬器版 App 沒設 xq_netRoot 時只進測試房（開發者 hard rule「測試不可以跑進真實大廳」）。
//   起因：12/19 iOS 預驗 web-20261219-1814，模擬器全新安裝第一次啟動，網頁一開就連正式大廳 xqlab-r7k2q/v1，約 20 秒後才設好測試房。
//   做法：iOS 模擬器版 App 的識別字串本來就多帶 XQSim/1（XQBridgeViewController.swift 的 #if targetEnvironment(simulator)，實機不帶）；
//   net.js 強制測試房那條正則加認 XQSim/。不改原生（改原生要放寬 check-native W112 的注入禁令）。
// 測法：從 src/net.js 原文抽出那一句（try{…ROOT="xqlab-test-local/v1"}catch(e){}），放進 vm 實跑，看各種識別字串跑完 ROOT 是什麼。
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const NET = fs.readFileSync(path.join(SRC, "xiangqi-lab", "src", "net.js"), "utf8");
const SWIFT = ["native/ios", "ios/App/App"].map(d => fs.readFileSync(path.join(SRC, "xiangqi-ios", d, "XQBridgeViewController.swift"), "utf8"));
const LIVE = "xqlab-r7k2q/v1", TEST = "xqlab-test-local/v1";

/* 抽出含 sdk_gphone 的那一句 try{…}catch(e){} */
function pickStmt(src) {
  const lines = src.split("\n").filter(l => /sdk_gphone/.test(l) && /ROOT="xqlab-test-local\/v1"/.test(l));
  assert.strictEqual(lines.length, 1, "net.js 裡強制測試房（含 sdk_gphone）的那一句要剛好一行");
  const l = lines[0].trim();
  assert.ok(l.startsWith("try{") && l.endsWith("catch(e){}"), "那一行要是完整的 try{…}catch(e){}");
  return l;
}
function rootFor(stmt, ua, o) {
  o = o || {};
  const ctx = { ROOT: o.root || LIVE, navigator: { userAgent: ua, webdriver: false }, location: { hostname: o.host || "localhost" }, window: o.win || {} };
  vm.runInNewContext(`var ROOT=${JSON.stringify(ctx.ROOT)};${stmt};this.__R=ROOT;`, ctx);
  return ctx.__R;
}
const IOS_APP = "Mozilla/5.0 (iPhone; CPU iPhone OS 19_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 XQQianqiuApp/1";
const IOS_SIM = IOS_APP + " XQSim/1";
const NATIVE = { Capacitor: { isNativePlatform: () => true } };

test("iOS 模擬器版 App（帶 XQSim/1）沒設 xq_netRoot：只進測試房", () => {
  const s = pickStmt(NET);
  assert.strictEqual(rootFor(s, IOS_SIM, { win: NATIVE }), TEST);
});

test("iOS 實機 App（不帶 XQSim）照舊進正式大廳：玩家不受影響", () => {
  const s = pickStmt(NET);
  assert.strictEqual(rootFor(s, IOS_APP, { win: NATIVE }), LIVE);
});

test("已設 xq_netRoot（測試房）時不被改：驗包的人自己選的房照用", () => {
  const s = pickStmt(NET);
  assert.strictEqual(rootFor(s, IOS_SIM, { win: NATIVE, root: "xqlab-test-imac1/v1" }), "xqlab-test-imac1/v1");
});

test("既有行為不變：Android 模擬器進測試房、github.io 一般瀏覽器進正式大廳", () => {
  const s = pickStmt(NET);
  assert.strictEqual(rootFor(s, "Mozilla/5.0 (Linux; Android 16; sdk_gphone64_x86_64; wv) XQQianqiuApp/1", { win: NATIVE }), TEST);
  assert.strictEqual(rootFor(s, "Mozilla/5.0 (Macintosh) Safari/605.1.15", { host: "raysonchen2023-cloud.github.io" }), LIVE);
});

test("XQSim/1 只在模擬器版加：兩份 XQBridgeViewController.swift 都包在 #if targetEnvironment(simulator) 裡", () => {
  for (const sw of SWIFT) {
    const m = sw.match(/#if targetEnvironment\(simulator\)([\s\S]*?)#endif/);
    assert.ok(m && /XQSim\/1/.test(m[1]), "XQSim/1 要在 #if targetEnvironment(simulator) 區塊內");
    assert.strictEqual((sw.match(/XQSim\/1/g) || []).length, (m[1].match(/XQSim\/1/g) || []).length, "區塊外不能再出現 XQSim/1");
  }
});

test("改壞驗證：正則拿掉 XQSim，模擬器情境就會回到正式大廳", () => {
  const s = pickStmt(NET);
  const bad = s.replace("|XQSim\\/", "");
  assert.notStrictEqual(bad, s, "改壞要真的改到");
  assert.strictEqual(rootFor(bad, IOS_SIM, { win: NATIVE }), LIVE, "對照：沒有 XQSim 那段，模擬器會進正式大廳");
  console.log("  改壞：拿掉 |XQSim\\/ → 模擬器 ROOT =", rootFor(bad, IOS_SIM, { win: NATIVE }));
});
