"use strict";
/* W336（12/03 開發者手機 18:46 收到假的「手機玩家在設定 3 分鐘沒動」）：我們在 Android 模擬器的 Chrome 開正式站，
   Chrome 的精簡識別字串不帶機型，被當成真玩家。網頁版改問 navigator.userAgentData 的機型，模擬器（sdk_gphone…／Android SDK built for…）不記不送。
   用 vm 跑 m/05b-save.js 真的 stkTestEnv、stkOn 和啟動時問機型那一行；假的 userAgentData 照 Chrome 的介面（getHighEntropyValues 回 Promise）。 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SAVE = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "05b-save.js"), "utf8");
const fn = (name) => { const m = SAVE.match(new RegExp("^function " + name + "\\(.*$", "m")); assert.ok(m, "抓得到 " + name); let s = m[0], i = SAVE.indexOf(s) + s.length;
  while (!/^\s*$|^(function|const|let|\/\*)/.test(SAVE.slice(i + 1).split("\n")[0])) { const ln = SAVE.slice(i + 1).split("\n")[0]; s += "\n" + ln; i += ln.length + 1 } return s };
const ASK = SAVE.split("\n").filter((l) => l.startsWith("try{const d=navigator.userAgentData;"));
test("啟動時問機型那一行只有一行，而且在頂層", () => assert.equal(ASK.length, 1));
const CHROME_UA = "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36";
async function load({ origin = "https://raysonchen2023-cloud.github.io", ua = CHROME_UA, nat = false, uad = undefined } = {}) {
  const c = { location: { origin }, navigator: { userAgent: ua, webdriver: false, userAgentData: uad }, window: { XQ_NATIVE: nat },
    localStorage: { getItem: () => null }, store: { get: (k, d) => d },
    APP_HOME: "https://raysonchen2023-cloud.github.io/xiangqi-lab/", xqNat: () => nat, DEVMODE: () => false, fnTest: () => false, URL, String };
  vm.createContext(c); vm.runInContext(fn("stkTestEnv") + "\n" + fn("stkOn") + "\n" + ASK[0] + "\n;this.X={stkTestEnv,stkOn};", c);
  await new Promise((r) => setImmediate(r));
  return c.X;
}
const uadOf = (model) => ({ mobile: true, platform: "Android", getHighEntropyValues: async (hints) => (hints.includes("model") ? { model, platform: "Android" } : {}) });
test("網頁版正式站：Android 模擬器的 Chrome 不送；真機照舊送", async () => {
  for (const m of ["sdk_gphone64_x86_64", "sdk_gphone64_arm64", "Android SDK built for x86"]) {
    const X = await load({ uad: uadOf(m) });
    assert.equal(X.stkTestEnv(), true, m + " 算測試");
    assert.equal(X.stkOn(), false, m + " 不送");
  }
  for (const m of ["Pixel 9", "SM-S9280", ""]) assert.equal((await load({ uad: uadOf(m) })).stkOn(), true, (m || "空機型") + " 照舊送");
});
test("問機型之前（Promise 還沒回）照舊算真玩家：live 包要 3 分鐘後才送，送前會再問一次", async () => {
  let ok; const uad = { getHighEntropyValues: () => new Promise((r) => { ok = r }) };
  const X = await load({ uad });
  assert.equal(X.stkOn(), true, "還沒回");
  ok({ model: "sdk_gphone64_x86_64" }); await new Promise((r) => setImmediate(r));
  assert.equal(X.stkOn(), false, "回來之後擋下");
});
test("沒有 userAgentData、問機型失敗、介面不完整：照舊送，不會整個關掉", async () => {
  assert.equal((await load()).stkOn(), true, "Safari／Firefox 沒有 userAgentData");
  assert.equal((await load({ uad: { getHighEntropyValues: async () => { throw new Error("拒絕") } } })).stkOn(), true, "問機型失敗");
  assert.equal((await load({ uad: {} })).stkOn(), true, "沒有 getHighEntropyValues");
  assert.equal((await load({ uad: { getHighEntropyValues: () => { throw new Error("同步丟錯") } } })).stkOn(), true, "同步丟錯");
});
test("原生 App：識別字串沒寫機型、只有 userAgentData 寫模擬器時也擋；真機照舊", async () => {
  assert.equal((await load({ origin: "https://localhost", nat: true, uad: uadOf("sdk_gphone64_x86_64") })).stkOn(), false);
  assert.equal((await load({ origin: "https://localhost", nat: true, uad: uadOf("Pixel 9") })).stkOn(), true);
});
test("非正式站本來就不送，跟機型無關", async () => {
  assert.equal((await load({ origin: "http://localhost:8838", uad: uadOf("Pixel 9") })).stkOn(), false);
});
