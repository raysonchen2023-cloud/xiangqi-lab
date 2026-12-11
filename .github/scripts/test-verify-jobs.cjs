// verify.yml 拆成同時跑的工作（W183，開發者 11/27 選「改成同時跑」）的自我測試。
// 用法：node --test .github/scripts/test-verify-jobs.cjs
// 鎖住四件事：
//   ① 每一條檢查指令（拆開前的 24 條；W272 把整支原生金絲雀那條換成跳過、只跑兩條；W221 把單獨的 check-native 換成原地金絲雀、加它的自我測試；W69 高 7（#62）加略過白名單本身；12/11 版面規則加版面閘門，共 28 條）一條不少、各只出現一次，放在該放的工作（清單寫死在這裡，不從 verify.yml 讀，改 verify.yml 改不到基準）；
//   ② 分支保護的必要檢查叫 verify：verify 工作要 needs 四個工作、if: always()（被略過的必要檢查會被當成通過）；
//   ③ 除了 verify 的 always()，沒有工作層的 if、沒有 continue-on-error（不准改成條件式略過或失敗照過）；
//   ④ 實跑 verify 的彙整指令：四個都 success 才結束代碼 0，失敗、取消、略過、空值都要 1；
//   ⑤ 每一步的步驟層 if、id 照拆開前寫死；⑥ 彙整那一步不准有 if、shell、continue-on-error（#242 審查建議 1、2）；
//   ⑦ 整份 verify.yml（不算整行註解）寫死雜湊；⑧ 只准最基本的 YAML 寫法，連雜湊一起改時也擋得住常見的繞法（#242 複審）；
//   ⑨ 原生金絲雀測試拆成的兩條合起來剛好是整支（W272）；
//   ⑩ 原地金絲雀（W221）：自己一個工作，是 checkout、setup-node 之後第一個跑的；不能帶任何縮小範圍的參數或環境變數；單獨的 check-native 不再出現。
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), cp = require("child_process");
const Y = fs.readFileSync(path.join(__dirname, "..", "workflows", "verify.yml"), "utf8");

/* 拆開前（main 937fdfa1）的 run 指令。selftest-ios：自我測試＋iOS 兩步；full：其餘全部 */
const SELFTEST_IOS = [
  "node --test .github/scripts/test-check-text.cjs .github/scripts/test-ci-mode.cjs .github/scripts/test-guard-scan.cjs .github/scripts/test-skip-checks.cjs .github/scripts/test-test-classified.cjs .github/scripts/test-tag-release.cjs .github/scripts/test-check-evidence.cjs .github/scripts/test-base-guard.cjs .github/scripts/test-release-guard.cjs .github/scripts/test-todo-checks.cjs .github/scripts/test-zero-assert.cjs .github/scripts/test-check-verify-log.cjs .github/scripts/test-test-empty.cjs .github/scripts/test-tag-native.cjs",
  "node --test source/xiangqi-ios/scripts/p03d/test-p03d.cjs",
  "node --test --test-skip-pattern=\"W249：git 夾具完整跑\" source/xiangqi-ios/scripts/test-canary-native.cjs"
];
/* W272：原本在 selftest-ios 的「node --test …/test-canary-www.cjs」移到這個工作；「node --test …/test-canary-native.cjs」拆成跳過、只跑兩條，合起來是整支（下面 ⑨ 驗） */
const SELFTEST_IOS_2 = [
  "node --test source/xiangqi-ios/scripts/test-canary-www.cjs",
  "node --test --test-name-pattern=\"W249：git 夾具完整跑\" source/xiangqi-ios/scripts/test-canary-native.cjs",
  "fc-list :lang=zh | grep -q . || { sudo apt-get update -qq && sudo apt-get install -y -qq --no-install-recommends fonts-noto-cjk; }",   /* 12/11 版面閘門要的中文字型（CI 第一次實跑沒有中文字型，金絲雀只判出 1 列）；已經有就不裝 */
  "node source/xiangqi-lab/tools/layout-gate.js"   /* 12/11 版面規則「自動把關」：版面閘門（無頭 Chrome 量標題＋旁段列，含金絲雀），不帶任何縮小範圍的參數 */
];
/* W221：原本在 selftest-ios 的「node …/check-native.js」換成原地金絲雀（迴圈裡 3 次 @clean 就是正式檢查），加上它的自我測試 */
const NATIVE_INPLACE = [
  "bash source/xiangqi-ios/scripts/canary-native-inplace.sh",
  "node --test source/xiangqi-ios/scripts/test-canary-native-inplace.cjs"
];
const FULL = [
  "node .github/scripts/ci-mode.cjs \"$HEAD_REF\" \"$EVENT_NAME\" >> \"$GITHUB_OUTPUT\"",
  "node .github/scripts/check-text.cjs \"origin/$BASE_REF\"",
  "node .github/scripts/guard-release-files.cjs \"origin/$BASE_REF\"",
  "node source/check-build.js --out index.html",
  "node source/xiangqi-lab/tools/verify-all.js --skip release-verify --out verify-ci.txt --tally-out tally-ci.json",
  "node source/xiangqi-lab/tools/oss-scan.js source",
  "node .github/scripts/guard-release-pr.cjs \"origin/$BASE_REF\"",
  "node source/xiangqi-lab/tools/verify-all.js --out verify-ci.txt --tally-out tally-ci.json",
  "node source/xiangqi-lab/tools/make-evidence.js --verify verify-ci.txt --tally tally-ci.json --out evidence-ci.md --report-out testkinds-ci.json",
  "node .github/scripts/check-evidence.cjs data/docs/evidence.md evidence-ci.md",
  "node .github/scripts/check-verify-log.cjs . verify-ci.txt",
  "node source/xiangqi-lab/tools/release-sync-check.js --dir .",
  "node .github/scripts/check-fake-skip.cjs",
  "node .github/scripts/check-zero-assert.cjs \"$RUNNER_TEMP/assert-count\" verify-ci.txt",
  "node .github/scripts/check-test-skips.cjs verify-ci.txt",
  "node .github/scripts/check-skip-allow.cjs --base \"origin/$BASE_REF\"",   /* W69 流程盤點高 7（#62）：略過白名單本身，每條寫缺哪個檔、只減不增 */
  "node .github/scripts/check-test-todos.cjs tally-ci.json --base \"origin/$BASE_REF\"",
  "node .github/scripts/check-test-empty.cjs tally-ci.json",
  "node .github/scripts/check-test-classified.cjs \"origin/$BASE_REF\"",
  "node .github/scripts/scan-changed.cjs \"origin/$BASE_REF\" \"$RUNNER_TEMP/changed-files\""
];

/* 依縮排兩格的工作代號切出每個工作的原文 */
function jobs(y) {
  const lines = y.split("\n"), i = lines.indexOf("jobs:"), out = {};
  let cur = null;
  for (const l of lines.slice(i + 1)) {
    const m = /^  ([A-Za-z0-9_-]+):\s*$/.exec(l);
    if (m) { cur = m[1]; out[cur] = []; continue }
    if (cur) out[cur].push(l);
  }
  for (const k in out) out[k] = out[k].join("\n");
  return out;
}
/* 自我測試那條只准在後面加檔（新增的自我測試），原本的檔一個都不能少、順序不變；其他每條要一字不差 */
const SELF0 = SELFTEST_IOS[0];
const same = (x, r) => x === r || (r === SELF0 && x.startsWith(r + " ") && /^( \.github\/scripts\/test-[a-z0-9-]+\.cjs)+$/.test(x.slice(r.length)));
const runsOf = (s) => s.split("\n").filter((l) => /^\s+run: /.test(l)).map((l) => l.replace(/^\s+run: /, ""));

test("① 29 條檢查指令都在、各只出現一次，放在該放的工作", () => {
  const J = jobs(Y);
  assert.deepEqual(Object.keys(J).sort(), ["full", "native-inplace", "selftest-ios", "selftest-ios-2", "verify"], "工作只能有這五個");
  const all = runsOf(Y);
  for (const r of [...SELFTEST_IOS, ...SELFTEST_IOS_2, ...NATIVE_INPLACE, ...FULL]) assert.equal(all.filter((x) => same(x, r)).length, 1, "這條要剛好出現一次：" + r);
  for (const r of SELFTEST_IOS) assert.ok(runsOf(J["selftest-ios"]).some((x) => same(x, r)), "要在 selftest-ios：" + r);
  for (const r of SELFTEST_IOS_2) assert.ok(runsOf(J["selftest-ios-2"]).includes(r), "要在 selftest-ios-2：" + r);
  for (const r of NATIVE_INPLACE) assert.ok(runsOf(J["native-inplace"]).includes(r), "要在 native-inplace：" + r);
  assert.equal(all.filter((x) => x !== "|").length, SELFTEST_IOS.length + SELFTEST_IOS_2.length + NATIVE_INPLACE.length + FULL.length, "檢查指令總數");
  for (const r of FULL) assert.ok(runsOf(J.full).some((x) => same(x, r)), "要在 full：" + r);
  /* full 要照原本的先後順序（完整驗證先產生 verify-ci.txt、tally-ci.json，後面的稽核才讀得到） */
  const order = runsOf(J.full).filter((r) => FULL.includes(r));
  assert.deepEqual(order, FULL, "full 裡的順序要跟拆開前一樣");
  assert.match(runsOf(J["selftest-ios"]).find((x) => same(x, SELF0)), / \.github\/scripts\/test-verify-jobs\.cjs(\s|$)/, "這支自我測試自己也要在 CI 跑");
  /* 四個工作都要 checkout（完整歷史，比對 origin/main 要用）、裝 Node 24 */
  for (const k of ["selftest-ios", "selftest-ios-2", "native-inplace", "full"]) {
    assert.match(J[k], /- uses: actions\/checkout@v4\n\s+with:\n\s+fetch-depth: 0/, k + " 要完整 checkout");
    assert.match(J[k], /- uses: actions\/setup-node@v4\n\s+with:\n\s+node-version: 24/, k + " 要裝 Node 24");
  }
  /* 工作層的鍵寫死（#359 審查建議 2）：自我測試兩個工作、原地金絲雀不准有 permissions、env、container 等；checkout、setup-node 的 with 只准這一個鍵 */
  const TOP = { "selftest-ios": ["name", "runs-on", "timeout-minutes", "steps"], "selftest-ios-2": ["name", "runs-on", "timeout-minutes", "steps"], "native-inplace": ["name", "runs-on", "timeout-minutes", "steps"], full: ["name", "runs-on", "timeout-minutes", "env", "steps"], verify: ["needs", "if", "runs-on", "timeout-minutes", "steps"] };
  for (const k in TOP) {
    assert.deepEqual([...J[k].matchAll(/^    (?! |#)(\S+?)\s*:/gm)].map((m) => m[1]).sort(), [...TOP[k]].sort(), k + " 的工作層只准這些鍵");
    assert.match(J[k], /^    runs-on: ubuntu-latest$/m);
    if (k === "verify") continue;
    const S = stepsOf(J[k]).filter((x) => /actions\/(checkout|setup-node)@v4/.test(x.key)).map((x) => x.text.trimEnd());
    assert.deepEqual(S, ["      - uses: actions/checkout@v4\n        with:\n          fetch-depth: 0" + (k === "native-inplace" ? "\n          persist-credentials: false" : ""), "      - uses: actions/setup-node@v4\n        with:\n          node-version: 24"], k + " 的 checkout、setup-node 要一字不差");
  }
  assert.match(J.full, /BASE_REF: \$\{\{ github\.base_ref \|\| 'main' \}\}/, "full 要有 BASE_REF");
});

test("② verify 工作：needs 四個工作、if: always()、沒有 name（必要檢查的名稱就是 verify）", () => {
  const v = jobs(Y).verify;
  assert.match(v, /^    needs: \[selftest-ios, selftest-ios-2, native-inplace, full\]$/m);
  assert.match(v, /^    if: always\(\)$/m);
  assert.doesNotMatch(v, /^    name:/m, "verify 不能另取名字，不然必要檢查 verify 對不到");
  assert.deepEqual(runsOf(v), ["|"], "verify 只有一步彙整");
});

test("③ 沒有工作層的條件、沒有 continue-on-error", () => {
  const J = jobs(Y);
  for (const k of ["selftest-ios", "selftest-ios-2", "native-inplace", "full"]) assert.doesNotMatch(J[k], /^    if:/m, k + " 不能有工作層的 if");
  assert.doesNotMatch(Y, /continue-on-error/, "不准失敗照過");
  for (const k of ["selftest-ios", "selftest-ios-2", "native-inplace", "full", "verify"]) assert.doesNotMatch(J[k], /^    strategy:/m, "不准用 matrix 改變要跑的東西");
  /* 兩個自我測試工作的步驟拆開前就沒有條件，拆開後也不能加；原地金絲雀也一樣 */
  for (const k of ["selftest-ios", "selftest-ios-2", "native-inplace"]) assert.doesNotMatch(J[k], /^\s+if:/m, k + " 的步驟不能加條件");
  for (const k of ["selftest-ios", "selftest-ios-2", "native-inplace", "full"]) assert.match(J[k], /^    timeout-minutes: 40$/m, k + " 上限照舊 40 分");
});

test("④ 實跑彙整指令：四個都 success 才 0；失敗、取消、略過、空值都 1", () => {
  const v = jobs(Y).verify.split("\n");
  const i = v.findIndex((l) => /^\s+run: \|$/.test(l));
  const ind = /^(\s*)/.exec(v[i + 1])[1].length;
  const script = v.slice(i + 1).filter((l) => l.trim() === "" || /^(\s*)/.exec(l)[1].length >= ind).map((l) => l.slice(ind)).join("\n");
  const VARS = [["R_SELFTEST_IOS", "selftest-ios"], ["R_SELFTEST_IOS_2", "selftest-ios-2"], ["R_NATIVE_INPLACE", "native-inplace"], ["R_FULL", "full"]];
  for (const [n, k] of VARS) { assert.match(script, new RegExp(n + "\\b")); assert.ok(v.some((l) => l.trim() === n + ": ${{ needs." + k + ".result }}"), n + " 要讀 needs." + k + ".result") }
  const run = (...x) => cp.spawnSync("bash", ["-c", script], { env: { ...process.env, ...Object.fromEntries(VARS.map(([n], q) => [n, x[q]])) }, encoding: "utf8" }).status;
  assert.equal(run("success", "success", "success", "success"), 0);
  const bads = ["failure", "cancelled", "skipped", ""];
  for (let q = 0; q < 4; q++) for (const bad of bads) { const x = ["success", "success", "success", "success"]; x[q] = bad; assert.equal(run(...x), 1, VARS[q][1] + "=" + JSON.stringify(bad) + " 要算不過") }
  for (const a of bads) for (const b of bads) for (let p = 0; p < 4; p++) for (let q = p + 1; q < 4; q++) { const x = ["success", "success", "success", "success"]; x[p] = a; x[q] = b; assert.equal(run(...x), 1) }
  assert.equal(run("failure", "failure", "failure", "failure"), 1);
});

/* 拆開前（main 937fdfa1）每一步的步驟層 if 與 id，照抄過來寫死（#242 審查建議 2）：條件不能改、不能加、不能拿掉 */
const STEP_IF = [
  [
    "run:node --test .github/scripts/test-check-text.cjs .github/scripts/test-ci-mode.cjs .github/scripts/test-guard-scan.cjs .github/scripts/test-skip-checks.cjs .github/scripts/test-test-classified.cjs .github/scripts/test-tag-release.cjs .github/scripts/test-check-evidence.cjs .github/scripts/test-base-guard.cjs .github/scripts/test-release-guard.cjs .github/scripts/test-todo-checks.cjs .github/scripts/test-zero-assert.cjs .github/scripts/test-check-verify-log.cjs .github/scripts/test-test-empty.cjs .github/scripts/test-tag-native.cjs",
    null,
    null
  ],
  [
    "run:bash source/xiangqi-ios/scripts/canary-native-inplace.sh",
    null,
    null
  ],
  [
    "run:node --test source/xiangqi-ios/scripts/test-canary-native-inplace.cjs",
    null,
    null
  ],
  [
    "run:node --test source/xiangqi-ios/scripts/p03d/test-p03d.cjs",
    null,
    null
  ],
  [
    "run:node --test source/xiangqi-ios/scripts/test-canary-www.cjs",
    null,
    null
  ],
  [
    "run:node --test --test-skip-pattern=\"W249：git 夾具完整跑\" source/xiangqi-ios/scripts/test-canary-native.cjs",
    null,
    null
  ],
  [
    "run:node --test --test-name-pattern=\"W249：git 夾具完整跑\" source/xiangqi-ios/scripts/test-canary-native.cjs",
    null,
    null
  ],
  [
    "run:fc-list :lang=zh | grep -q . || { sudo apt-get update -qq && sudo apt-get install -y -qq --no-install-recommends fonts-noto-cjk; }",
    null,
    null
  ],
  [
    "run:node source/xiangqi-lab/tools/layout-gate.js",
    null,
    null
  ],
  [
    "run:node .github/scripts/ci-mode.cjs \"$HEAD_REF\" \"$EVENT_NAME\" >> \"$GITHUB_OUTPUT\"",
    null,
    "mode"
  ],
  [
    "run:node .github/scripts/check-text.cjs \"origin/$BASE_REF\"",
    null,
    null
  ],
  [
    "run:node .github/scripts/guard-release-files.cjs \"origin/$BASE_REF\"",
    "steps.mode.outputs.mode == 'feature'",
    null
  ],
  [
    "run:node source/check-build.js --out index.html",
    "steps.mode.outputs.mode == 'feature'",
    null
  ],
  [
    "run:node source/xiangqi-lab/tools/verify-all.js --skip release-verify --out verify-ci.txt --tally-out tally-ci.json",
    "steps.mode.outputs.mode == 'feature'",
    null
  ],
  [
    "run:node source/xiangqi-lab/tools/oss-scan.js source",
    "steps.mode.outputs.mode == 'feature'",
    null
  ],
  [
    "run:node .github/scripts/guard-release-pr.cjs \"origin/$BASE_REF\"",
    "steps.mode.outputs.mode == 'release'",
    null
  ],
  [
    "run:node source/xiangqi-lab/tools/verify-all.js --out verify-ci.txt --tally-out tally-ci.json",
    "steps.mode.outputs.mode == 'release'",
    null
  ],
  [
    "run:node source/xiangqi-lab/tools/make-evidence.js --verify verify-ci.txt --tally tally-ci.json --out evidence-ci.md --report-out testkinds-ci.json",
    null,
    null
  ],
  [
    "run:node .github/scripts/check-evidence.cjs data/docs/evidence.md evidence-ci.md",
    "steps.mode.outputs.mode == 'release'",
    null
  ],
  [
    "run:node .github/scripts/check-verify-log.cjs . verify-ci.txt",
    "steps.mode.outputs.mode == 'release'",
    null
  ],
  [
    "run:node source/xiangqi-lab/tools/release-sync-check.js --dir .",
    "steps.mode.outputs.mode == 'release'",
    null
  ],
  [
    "run:node .github/scripts/check-fake-skip.cjs",
    null,
    null
  ],
  [
    "run:node .github/scripts/check-zero-assert.cjs \"$RUNNER_TEMP/assert-count\" verify-ci.txt",
    null,
    null
  ],
  [
    "run:node .github/scripts/check-test-skips.cjs verify-ci.txt",
    null,
    null
  ],
  [
    "run:node .github/scripts/check-skip-allow.cjs --base \"origin/$BASE_REF\"",
    null,
    null
  ],
  [
    "run:node .github/scripts/check-test-todos.cjs tally-ci.json --base \"origin/$BASE_REF\"",
    null,
    null
  ],
  [
    "run:node .github/scripts/check-test-empty.cjs tally-ci.json",
    null,
    null
  ],
  [
    "run:node .github/scripts/check-test-classified.cjs \"origin/$BASE_REF\"",
    null,
    null
  ],
  [
    "run:node .github/scripts/scan-changed.cjs \"origin/$BASE_REF\" \"$RUNNER_TEMP/changed-files\"",
    null,
    null
  ],
  [
    "uses:actions/upload-artifact@v4",
    "always()",
    null
  ]
];

/* 找某個鍵的值：任意縮排、前面可以有「- 」（後面幾個空格都行）、鍵名可加單／雙引號、冒號前可以有空格 */
const KEYRE = (k) => new RegExp("^\\s*(?:-\\s+)?(?:" + k + "|'" + k + "'|\"" + k + "\")\\s*:[ \\t]*(.*)$", "m");

/* 步驟層的鍵：只認步驟本身那一層（第一行「      - 」後面，或剛好縮排 8 格），鍵名加引號、冒號前有空格也認得。
   env 底下、run 區塊裡同名的行縮排比較深，不算（#242 第三輪：誘餌 if 放在 env 底下，會被「整步第一個符合的行」誤認）。
   同一步出現兩次以上就回傳一個不可能的值，讓 ⑤ 判失敗。
   「- 」後多空格、整份的怪寫法由 ⑧ 擋。 */
function stepKey(t, k) {
  const re = new RegExp("^(?:        |      - )(?:" + k + "|'" + k + "'|\"" + k + "\")\\s*:[ \\t]*(.*)$", "gm");
  const all = [...t.matchAll(re)].map((m) => m[1]);
  if (all.length > 1) return "〔" + k + " 出現 " + all.length + " 次〕";
  return all[0] || null;
}

/* 切出某個工作的每一步：回傳 [{ key, if, id, text }] */
function stepsOf(jobText) {
  const out = []; let cur = null;
  for (const l of jobText.split("\n")) {
    if (l.startsWith("      - ")) { if (cur) out.push(cur); cur = [l]; } else if (cur) cur.push(l);
  }
  if (cur) out.push(cur);
  return out.map((s) => {
    const t = s.join("\n");
    const run = (/^\s+run: (.*)$/m.exec(t) || [])[1], uses = (/^\s+(?:- )?uses: (.*)$/m.exec(t) || [])[1];
    return { key: run ? "run:" + run : "uses:" + uses, if: stepKey(t, "if"), id: stepKey(t, "id"), text: t };
  });
}

test("⑤ 每一步的步驟層 if、id 都跟拆開前一樣（功能／發布模式的條件、id: mode、上傳紀錄的 always()）", () => {
  const J = jobs(Y), all = [...stepsOf(J["selftest-ios"]), ...stepsOf(J["selftest-ios-2"]), ...stepsOf(J["native-inplace"]), ...stepsOf(J.full)];
  for (const [key, iff, id] of STEP_IF) {
    const hit = all.filter((s) => s.key === key || (key === "run:" + SELF0 && same(s.key.slice(4), SELF0)));
    assert.equal(hit.length, 1, "這一步要剛好一個：" + key);
    assert.equal(hit[0].if, iff, "步驟層 if 不能改：" + key);
    assert.equal(hit[0].id, id, "步驟 id 不能改：" + key);
  }
  /* 拆開後沒有多出別的步驟（checkout、setup-node 四個工作各一次） */
  const extra = all.filter((s) => !/actions\/(checkout|setup-node)@v4/.test(s.key) && !STEP_IF.some(([k]) => k === s.key || (k === "run:" + SELF0 && same(s.key.slice(4), SELF0))));
  assert.deepEqual(extra.map((s) => s.key), [], "不准多出步驟");
});

test("⑥ verify 彙整那一步：不准有步驟層 if、shell、continue-on-error、working-directory（步驟被略過或換了執行程式，工作會算成功）", () => {
  const S = stepsOf(jobs(Y).verify);
  assert.equal(S.length, 1, "verify 只有一步");
  for (const k of ["if", "shell", "continue-on-error", "working-directory", "uses"]) assert.doesNotMatch(S[0].text, KEYRE(k), "彙整步驟不准有 " + k);
  assert.doesNotMatch(Y, KEYRE("defaults"), "任何層級都不准用 defaults 改 shell");
});

/* ⑦ 整份 verify.yml 寫死雜湊（#242 複審：鍵名比對怎麼寫都有合法 YAML 繞得過，改成整份鎖死）。
   整份逐位元組算，註解也算（#242 第三輪：略過註解行的話，註解行裡夾 U+0085 就能藏進真的鍵）。
   任何字元改了都要紅：on、env、shell、defaults、引號鍵、多空格、註解……都包含。
   要改 verify.yml：連這個雜湊一起改，同一個 PR 會被當成計分規則 PR 逐行審（AGENTS.md「PR 審查標準」）。
   重算：用 sha256 算 .github/workflows/verify.yml 整個檔（例如 sha256sum） */
const VERIFY_YML_SHA256 = "3c8a5cee24ba77ecca0879a3c6b01b45ce89d93753e8a4aaeaf9bb929127f71e";
test("⑦ 整份 verify.yml（逐位元組，註解也算）跟寫死的雜湊一樣", () => {
  assert.doesNotMatch(Y, /\r/, "不能有 CR");
  const h = require("crypto").createHash("sha256").update(fs.readFileSync(path.join(__dirname, "..", "workflows", "verify.yml"))).digest("hex");
  assert.equal(h, VERIFY_YML_SHA256, "verify.yml 改了：要連這支測試的 VERIFY_YML_SHA256 一起改，並當計分規則 PR 逐行審");
});

/* ⑧ 結構保險：雜湊更新時給審查者的第二道防線。只准最基本的 YAML 寫法，看起來像在繞過的寫法一律擋。
   run／path 這種「|」區塊的內容是指令文字，不檢查。 */
function yamlProblems(y) {
  const bad = [];
  /* YAML 也會當成換行或特殊字元的：CR、C1 控制字元（含 U+0085 NEL）、U+2028／2029、U+FEFF。一律不准（#242 第三輪） */
  const odd = /[\r\u0080-\u009f\u2028\u2029\ufeff]/.exec(y);
  if (odd) bad.push("有不准用的字元 U+" + odd[0].charCodeAt(0).toString(16).toUpperCase().padStart(4, "0"));
  const lines = y.split("\n");
  let block = -1;
  lines.forEach((raw, i) => {
    const n = i + 1, ind = /^(\s*)/.exec(raw)[1].length;
    if (block >= 0) { if (raw.trim() === "" || ind > block) return; block = -1 }
    if (raw.trim() === "" || /^\s*#/.test(raw)) return;
    if (/\t/.test(/^\s*/.exec(raw)[0])) { bad.push(n + "：縮排有 tab"); return }
    let s = raw.slice(ind), col = ind;
    if (s.startsWith("-")) {
      if (!/^- \S/.test(s)) { bad.push(n + "：「-」後面要剛好一個空格"); return }
      s = s.slice(2); col += 2;
    }
    const m = /^([A-Za-z0-9_-]+):(?: (.*))?$/.exec(s);
    if (!m) { if (raw.slice(ind).startsWith("- ") && !/[:{}&*!]/.test(s)) return; bad.push(n + "：不是「鍵: 值」的基本寫法（鍵名不准加引號、冒號前不准有空格）：" + s.slice(0, 40)); return }
    const [, key, val = ""] = m;
    if (["shell", "defaults", "continue-on-error"].includes(key)) bad.push(n + "：不准用 " + key);
    if (key === "<<") bad.push(n + "：不准用合併鍵");
    if (/^[{&*!]/.test(val) || /\s[&*!][A-Za-z]/.test(" " + val.replace(/\$\{\{[^}]*\}\}/g, ""))) bad.push(n + "：不准用 {…}、錨點、別名、標籤：" + val.slice(0, 40));
    if (/^[|>][-+]?$/.test(val)) block = col;
  });
  return bad;
}

test("⑧ verify.yml 只用最基本的 YAML 寫法：沒有 shell、defaults、continue-on-error；鍵名不加引號、冒號前沒空格、「-」後一個空格；沒有 {…}、錨點、別名、標籤", () => {
  assert.deepEqual(yamlProblems(Y), []);
  /* 檢查器自己也要會抓（不然 ⑧ 永遠是綠的） */
  for (const [what, y] of [
    ["引號鍵", "jobs:\n  a:\n    steps:\n      - 'if': false\n"], ["雙引號鍵", "jobs:\n  a:\n    \"shell\": x\n"], ["冒號前空格", "a:\n  if  : false\n"],
    ["- 後多空格", "s:\n  -   if: false\n"], ["shell", "s:\n  - run: x\n    shell: sh\n"], ["defaults", "defaults:\n  run:\n    shell: sh\n"],
    ["continue-on-error", "s:\n  - run: x\n    continue-on-error: true\n"], ["flow mapping", "s:\n  - {run: x, if: false}\n"], ["錨點", "a: &x\n  b: 1\n"], ["別名", "a: *x\n"],
    ["合併鍵", "a:\n  <<: *x\n"], ["標籤", "a: !!str x\n"], ["tab 縮排", "a:\n\tb: 1\n"],
    ["註解行夾 U+0085", "a:\n  # 註解\u0085  if: false\n"], ["U+2028", "a: 1\u2028b: 2\n"], ["U+2029", "a: 1\u2029b: 2\n"], ["U+FEFF", "\ufeffa: 1\n"], ["CR", "a: 1\r\n"]]) assert.notDeepEqual(yamlProblems(y), [], "⑧ 要抓到：" + what);
  assert.deepEqual(yamlProblems("a:\n  run: |\n    echo \"x: y\" && 'q': 1\n  b: ${{ x || 'main' }}\n  c: [x, y]\n"), [], "| 區塊的內容、${{ }}、[a, b] 不能誤擋");
});

/* ⑨ W272：原生金絲雀測試拆成兩個工作，合起來要剛好是整支。一個 --test-skip-pattern、一個 --test-name-pattern，樣式要同一個字串（這樣天生互補），
   而且這支測試裡真的有、而且只有一項對到（對不到：名稱樣式那邊會沒跑到東西，就白拆了；對到多項：另一邊變輕，照樣互補，但分法跟寫的不一樣） */
test("⑨ 原生金絲雀測試拆兩個工作：同一個樣式，一邊跳過、一邊只跑；測試檔裡剛好一項對到；兩個工作都沒有別的 --test- 參數", () => {
  const all = runsOf(Y).filter((r) => r.includes("test-canary-native.cjs"));
  assert.equal(all.length, 2, "只能有兩條跑 test-canary-native.cjs");
  const P = all.map((r) => /^node --test --test-(skip|name)-pattern="([^"]+)" source\/xiangqi-ios\/scripts\/test-canary-native\.cjs$/.exec(r));
  assert.ok(P[0] && P[1], "要是這兩種寫法：" + all.join("；"));
  assert.deepEqual(P.map((m) => m[1]).sort(), ["name", "skip"], "一邊跳過、一邊只跑");
  assert.equal(P[0][2], P[1][2], "兩邊要同一個樣式");
  const names = [...fs.readFileSync(path.join(__dirname, "..", "..", "source", "xiangqi-ios", "scripts", "test-canary-native.cjs"), "utf8").matchAll(/^test\("((?:[^"\\]|\\.)*)"/gm)].map((m) => m[1]);
  assert.ok(names.length >= 30, "讀不到測試名稱：" + names.length);
  const src = fs.readFileSync(path.join(__dirname, "..", "..", "source", "xiangqi-ios", "scripts", "test-canary-native.cjs"), "utf8");
  /* 測試改名後 name-pattern 配不到會變成 0 項也綠、skip-pattern 變成整套再跑一次；所以樣式要剛好配到一項，而且每一項都讀得到名稱：
     除了開頭 test("…") 這一種寫法，不准有 it／describe／suite／test.only／test.skip、子測試 t.test（名稱樣式對子測試的算法不一樣），不准用單引號或反引號當名稱 */
  assert.equal((src.match(/^(?:test|it|describe|suite|before|after)\b/gm) || []).filter((x) => /^(?:it|describe|suite)$/.test(x)).length, 0, "不准用 it／describe／suite");
  assert.equal((src.match(/^test\(/gm) || []).length, names.length, "每個 test( 都要是 test(\"名稱\"：讀到的名稱數要等於 test( 的數量");
  assert.equal((src.match(/^\s*(?:await\s+)?(?:t|s|ctx)\.test\(/gm) || []).length, 0, "不准有子測試");
  assert.doesNotMatch(src, /^test\.(?:only|skip|todo)\b/m, "不准 test.only／skip／todo");
  const hit = names.filter((n) => new RegExp(P[0][2]).test(n));
  assert.equal(hit.length, 1, "樣式要剛好配到一項測試，配到 " + hit.length + " 項（測試改名了就要改 verify.yml 的樣式）");
  /* 樣式字串整檔只准出現一次，而且那一行就是行首的 test("…", () => {（#359 審查建議 1）：同名的 t.test（含同一行）、縮排的 test(、{ skip: true }、行註解都會紅 */
  assert.equal(src.split(P[0][2]).length - 1, 1, "樣式字串在測試檔裡只准出現一次（同名的子測試兩半都不會跑）");
  assert.match(src.split("\n").find((l) => l.includes(P[0][2])), /^test\("(?:[^"\\]|\\.)*", \(\) => \{/, "那一行要是 test(\"名稱\", () => {，不准帶 skip 等選項");
  assert.equal(names.filter((n) => !new RegExp(P[0][2]).test(n)).length + hit.length, names.length, "兩半加起來要等於全部");
  assert.equal(new Set(names).size, names.length, "測試名稱不能重複");
});

/* ⑩ W221：原地金絲雀的工作。「還沒跑過倉庫裡任何程式」是它的前提（先跑的程式可以在被忽略的檔裡留下狀態），所以步驟的順序、內容整份寫死 */
test("⑩ 原地金絲雀：checkout、setup-node 之後第一個跑；沒有 env、參數（XQ_INPLACE_ONLY 等縮小範圍）；單獨的 check-native 不再出現；權限只有 contents: read", () => {
  const S = stepsOf(jobs(Y)["native-inplace"]);
  assert.deepEqual(S.map((s) => s.key), ["uses:actions/checkout@v4", "uses:actions/setup-node@v4", ...NATIVE_INPLACE.map((r) => "run:" + r)], "步驟和順序寫死");
  for (const s of S.slice(2)) assert.equal(s.text.trimEnd().split("\n").length, 2, "只准 name、run 兩行，不准有 env 等：" + s.key);
  for (const s of S.slice(2)) for (const k of ["env", "working-directory", "shell", "if", "timeout-minutes"]) assert.doesNotMatch(s.text, KEYRE(k), s.key + " 不准有 " + k);
  assert.doesNotMatch(Y, /XQ_INPLACE/, "verify.yml 不准設原地金絲雀的環境變數（縮小範圍、改時限）");
  assert.deepEqual(runsOf(Y).filter((r) => /check-native\.js/.test(r)), [], "不再單獨跑 check-native（認得出「不在迴圈裡」就能放行）");
  for (const r of NATIVE_INPLACE) { assert.doesNotMatch(r, /\$/, "指令不嵌任何變數或 GitHub 欄位"); assert.ok(fs.existsSync(path.join(__dirname, "..", "..", r.split(" ").pop())), "檔要在：" + r) }
  assert.equal((Y.match(/^permissions:\n  contents: read\n\njobs:/gm) || []).length, 1, "權限只有 contents: read");
  assert.equal((Y.match(/^\s*permissions\s*:/gm) || []).length, 1, "不准有別的 permissions");
  assert.equal((Y.match(/^\s*env\s*:/gm) || []).length, 5, "env 只有原本那五處（full 工作層、模式判斷、兩個完整驗證、彙整）");
});
