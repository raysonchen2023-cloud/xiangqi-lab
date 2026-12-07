// W261（12/07）iPhone TestFlight 建置 8 登入失敗：正式 iOS 包從 App 內本機伺服器 http://127.0.0.1:<埠號> 載入網頁，
//   帳號 Worker 的 ALLOW_ORIGINS 沒有這個來源，預檢回 403（#593 補上）。這裡把兩邊對起來：
//   ① XQLoopbackServer.swift 的埠號 → 組成 http://127.0.0.1:<埠號>，要在 wrangler.toml 的 ALLOW_ORIGINS 裡；
//   ② Worker 實跑：這個來源的預檢要回 204、帶回同一個 Access-Control-Allow-Origin；不在清單的來源回 403；
//   ③ xq-account/.gitignore 要擋 .wrangler/（部署留下的快取含 Cloudflare 帳號資訊）；
//   ④ 改壞驗證：從 ALLOW_ORIGINS 拿掉這個來源、或把埠號改掉，①②要判失敗。
// 用法：node source/run-tests.js test-w261-ios-origin-1207.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const ROOT = path.join(__dirname, "..", "..");
const rd = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8").replace(/\r\n/g, "\n");
const SWIFT = rd("xiangqi-ios", "native", "ios", "XQLoopbackServer.swift");
const TOML = rd("xiangqi-lab", "tools", "xq-account", "wrangler.toml");
const WORKER = path.join(ROOT, "xiangqi-lab", "tools", "xq-account", "worker.js");

const portOf = s => { const m = s.match(/static let port: UInt16 = (\d+)/); assert.ok(m, "XQLoopbackServer.swift 找不到 static let port"); return +m[1] };
const originsOf = t => { const m = t.match(/^ALLOW_ORIGINS = "([^"]*)"$/m); assert.ok(m, "wrangler.toml 找不到 ALLOW_ORIGINS"); return m[1].split(",").map(x => x.trim()).filter(Boolean) };
const iosOrigin = s => "http://127.0.0.1:" + portOf(s);

async function preflight(origins, origin) {
  const mod = await import("file://" + WORKER + "?t=" + Date.now() + Math.random());
  const W = mod.default || mod;
  const req = new Request("https://acct.test/v1/login", { method: "OPTIONS", headers: { Origin: origin, "Access-Control-Request-Method": "POST", "Access-Control-Request-Headers": "content-type,authorization" } });
  const r = await W.fetch(req, { ALLOW_ORIGINS: origins.join(","), SESSION_SECRET: "s".repeat(40), UID_PEPPER: "p".repeat(40), SAVES: {} }, { waitUntil() {} });
  return { st: r.status, acao: r.headers.get("access-control-allow-origin") };
}

test("① iOS 本機伺服器的來源（照 XQLoopbackServer.swift 的埠號組）在 wrangler.toml 的 ALLOW_ORIGINS 裡", () => {
  assert.equal(portOf(SWIFT), 47821, "埠號上架後不能改（改了玩家存檔就看不到），這裡順便釘住");
  assert.ok(originsOf(TOML).includes(iosOrigin(SWIFT)), "ALLOW_ORIGINS 要有 " + iosOrigin(SWIFT));
});

test("② Worker 實跑：iOS 來源的預檢回 204 並帶回同一個來源；不在清單的來源回 403", async () => {
  const o = originsOf(TOML);
  const ok = await preflight(o, iosOrigin(SWIFT));
  assert.equal(ok.st, 204); assert.equal(ok.acao, iosOrigin(SWIFT));
  const bad = await preflight(o, "https://evil.example");
  assert.equal(bad.st, 403);
});

test("③ xq-account/.gitignore 擋 .wrangler/", () => {
  const g = rd("xiangqi-lab", "tools", "xq-account", ".gitignore").split("\n").map(x => x.trim());
  assert.ok(g.includes(".wrangler/") || g.includes(".wrangler"), ".gitignore 要有 .wrangler/");
});

test("④ 改壞驗證：拿掉 iOS 來源、或埠號改掉，①②都要判失敗", async () => {
  const io = iosOrigin(SWIFT), o = originsOf(TOML);
  const dropped = o.filter(x => x !== io);
  assert.equal(dropped.length, o.length - 1, "改壞要真的拿掉一個來源");
  assert.ok(!dropped.includes(io), "對照：拿掉後清單裡沒有 iOS 來源");
  assert.equal((await preflight(dropped, io)).st, 403, "拿掉後 Worker 的預檢要回 403（＝12/07 實機看到的情形）");
  const swift2 = SWIFT.replace("static let port: UInt16 = 47821", "static let port: UInt16 = 47822");
  assert.notEqual(swift2, SWIFT, "改壞要真的換到埠號");
  assert.ok(!o.includes(iosOrigin(swift2)), "埠號改掉後，組出來的來源不在 ALLOW_ORIGINS（①會紅）");
});
