/* W344（o）12/05：#535（W340）審查不擋的意見——mqtt-prune.js 的 --g-days 漏值被默默忽略、沒測試確認 --g-days 真的傳進 judge。
   ① parseCli：--id、--g-days、--root 後面沒值（在最後、或下一個又是 -- 旗標）就報錯；範圍外照舊報「--g-days 要是 7～30 的整數」
   ② judgeAll（主程式也用它）：gDays 7 時 10 天前的棋譜要清、沒給時照 30 天留著；給 --id 時不跑轉移碼整組判斷
   ③ 直接執行：漏值在連線前就結束（結束代碼 1），不會連到大廳
   用法 node --test xiangqi-lab/tools/test-w344o-prune-cli-1205.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), cp = require("child_process"), os = require("os"), path = require("path");
const PRUNE = path.join(__dirname, "mqtt-prune.js"), P = require(PRUNE);

test("① parseCli：帶值旗標漏值報錯，正常值照解", () => {
  assert.deepEqual(P.parseCli([]), { apply: false, id: null, root: null, gDays: undefined });
  assert.deepEqual(P.parseCli(["--g-days", "7", "--apply", "--root", "xq_test", "--id", "abc123"]), { apply: true, id: "abc123", root: "xq_test", gDays: 7 });
  for (const [argv, flag] of [[["--g-days"], "--g-days"], [["--g-days", "--apply"], "--g-days"], [["--root"], "--root"], [["--root", "--apply"], "--root"], [["--apply", "--id"], "--id"], [["--id", "--g-days", "7"], "--id"]]) {
    const r = P.parseCli(argv);
    assert.equal(r.err, flag + " 後面要接值", argv.join(" "));
  }
  for (const bad of ["6", "31", "abc", "7.5"]) assert.equal(P.parseCli(["--g-days", bad]).err, "--g-days 要是 7～30 的整數", bad);
});

test("② judgeAll：--g-days 真的傳進 judge；--id 時不做轉移碼整組判斷", () => {
  const now = Date.UTC(2026, 11, 5), DAY = 864e5;
  const got = [["g/abc/s", JSON.stringify({ at: now - 10 * DAY })], ["h/abc", JSON.stringify({ at: now - 10 * DAY })]];
  const g = (rows) => rows.find((x) => x.rel === "g/abc/s");
  assert.equal(g(P.judgeAll(got, now, P.parseCli(["--g-days", "7"]))).expire, true, "7 天：10 天前的棋譜要清");
  assert.equal(g(P.judgeAll(got, now, P.parseCli([]))).expire, false, "沒給：照 30 天留著");
  assert.equal(g(P.judgeAll(got, now, P.parseCli(["--g-days", "30"]))).expire, false);
  assert.throws(() => P.judgeAll(got, now, { gDays: 6 }), /7～30/, "繞過 parseCli 傳 6 天，judge 照樣拒絕");
  /* 轉移碼：說明過期 → 沒給 --id 時整組清；給 --id 時不跑整組判斷 */
  const x = [["x/0123456789abcdef0123/m", JSON.stringify({ exp: now - DAY })], ["x/0123456789abcdef0123/0", "密文"]];
  assert.ok(P.judgeAll(x, now, P.parseCli([])).some((r) => r.rel === "x/0123456789abcdef0123/m" && r.expire), "沒給 --id：過期轉移碼要清");
  assert.equal(P.judgeAll(x, now, P.parseCli(["--id", "abc123"])).filter((r) => r.kind === "x").length, 0, "給 --id：只處理刪除請求");
});

test("③ 直接執行：漏值在連線前結束", () => {
  /* 多帶一份不存在的設定檔：就算有人改壞參數檢查，也只會停在「找不到 MQTT 設定檔」，不會連到大廳（#535 審查意見③同一個坑） */
  const NOPE = path.join(os.tmpdir(), "w344o-沒有這個設定-" + process.pid + ".json");
  for (const argv of [["--g-days"], ["--root", "--apply"], ["--g-days", "6"]]) {
    const r = cp.spawnSync(process.execPath, [PRUNE, ...argv, "--mqtt-config", NOPE], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.status, 1, argv.join(" ") + " 要直接結束");
    assert.doesNotMatch(r.stdout, /連線到/, argv.join(" ") + " 不能連線");
    assert.match(r.stdout, /後面要接值|7～30 的整數/);
  }
});
