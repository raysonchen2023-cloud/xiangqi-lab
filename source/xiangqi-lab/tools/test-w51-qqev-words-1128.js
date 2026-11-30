// W51（11/28 開發者選「改用詞＋答『沒有』」）：攔路棋客不能有賭博的味道——「押走、押在、押著」改成「借走、借放」，沒有真錢、一定歸還；
// App Store 年齡分級問卷「模擬賭博」由開發者答 None，審查備註由 Windows Claude 2 寫。英文從 pledge 改成 borrow／lend，放內建字典。
// 這裡檢查：07h-qqev.js 畫面字串（去掉註解）沒有「押」「賭」；每句新中文在內建字典都有英文；兩個新句型實際跑得出英文；改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w51-qqev-words-1128.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = path.join(__dirname, "../../xiangqi-db/m/");
const Q = fs.readFileSync(M + "07h-qqev.js", "utf8").replace(/\r\n/g, "\n"), I = fs.readFileSync(M + "07i18n.js", "utf8").replace(/\r\n/g, "\n");
const lits = src => [...src.replace(/\/\*[\s\S]*?\*\//g, "").matchAll(/(["'`])((?:\\.|(?!\1)[^\\])*?)\1/g)].map(m => m[2]);
const bad = src => lits(src).filter(t => /[押賭]/.test(t));
const NEW = ["你身上沒有寶物可借，輸了也不扣東西", "借走 2 件寶物，7 天後寄回驛站", "被借走了（7 天後寄回驛站）", "東西先借放在我這兒。", "你身上沒有寶物，什麼都沒借走", "看答案就算沒擋住，寇首會把東西借走。確定？", "被借走、被扣著的東西一定回得來：親手贖回，或時間到了自動歸還。修為永遠不會被扣。", "借放在"];
test("〔原始碼〕攔路棋客畫面字串沒有「押」「賭」", () => assert.deepEqual(bad(Q), []));
test("〔原始碼〕新的「借」說法都在 07h-qqev.js，而且內建字典都有英文", () => {
  for (const t of NEW) { assert.ok(Q.includes(t), "07h-qqev.js 少了：" + t); assert.ok(I.includes(JSON.stringify(t) + ":\""), "內建字典少了：" + t) }
  assert.ok(Q.includes("${P.nm}借走了${"), "珍品冊改成「誰借走了什麼」");
});
test("兩個新句型實際跑得出英文（T 翻得出才翻、翻不出回 null）", () => {
  const pick = re => { const L = I.split("\n").find(l => l.includes(re)); assert.ok(L, "找不到句型：" + re); return (0, eval)("(" + L.trim().replace(/,\s*\/\*.*\*\/\s*$/, "").replace(/,$/, "") + ")") };
  const [r1, f1] = pick("借走 (.+)——(.+)就還");
  const T = s => ({ "2 件寶物": "2 items", "到長安的園子贏一盤棋": "win a game in the Chang'an garden", "趙敏": "Zhao Min", "珍品〈玉佩〉": "the treasure <Jade>" })[s] ?? null;
  assert.equal(f1("借走 2 件寶物——到長安的園子贏一盤棋就還；7 天後寄回驛站".match(r1), T), "Borrows 2 items — win a game in the Chang'an garden; sent back to the inn in 7 days");
  assert.equal(f1("借走 甲——乙就還；7 天後寄回驛站".match(r1), T), null, "翻不出就回 null，交給別的字典");
  const [r2, f2] = pick("(.+?)借走了(.+)");
  assert.equal(f2("趙敏借走了珍品〈玉佩〉".match(r2), T), "Zhao Min has borrowed the treasure <Jade>");
});
test("改壞驗證：把「押走」放回去，檢查要抓得到", () => {
  const broken = Q.replace("\"借走 2 件寶物，7 天後寄回驛站\"", "\"押走 2 件寶物，7 天後寄回驛站\"");
  assert.notEqual(broken, Q);
  assert.deepEqual(bad(broken), ["押走 2 件寶物，7 天後寄回驛站"]);
});
