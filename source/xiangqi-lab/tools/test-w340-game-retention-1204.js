// 12/04 W340：線上對局棋譜「最多 30 天，伺服器空間不夠會提早清（最短 7 天）」（開發者 2026-12-04 22:29 選單選「空間不夠才縮短棋譜期限（推薦）」）
//   ① src/privacy.html 中英文各兩處（第 1 項保留、保留期限一覽）都寫 30 天和 7 天，數字從 HTML 抽出來，中英一致
//   ② 設定頁隱私那句（m/05-settings.js）和英文翻譯（m/07i18n.js）也是 30 天和 7 天，中文鍵兩邊一字不差
//   ③ mqtt-prune.js：G_DAYS 不超過 30、G_MIN_DAYS＝7；judge 的 gDays 低於 7 或高於 30 拒絕，7～30 照算；命令列 --g-days 一樣
//   ④ 改壞驗證：天數改掉、下限拿掉、中英不一致，都會被抓到
// 用法：node --test xiangqi-lab/tools/test-w340-game-retention-1204.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), cp = require("child_process"), os = require("os");
const LAB = path.join(__dirname, ".."), DB = path.join(LAB, "..", "xiangqi-db");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const HTML = rd(path.join(LAB, "src/privacy.html")), SET = rd(path.join(DB, "m/05-settings.js")), I18N = rd(path.join(DB, "m/07i18n.js"));
const PRUNE = path.join(__dirname, "mqtt-prune.js");

/* 從一段文字抽出「棋譜／game record」那幾句的 [最多天數, 最短天數]；抽不到回 null */
function zhDays(s) { const m = /棋譜[^。<]{0,12}最多 ?(?:保留 )?(\d+) 天[^。<]{0,30}?最短 (\d+) 天/.exec(s); return m ? [+m[1], +m[2]] : null }
function enDays(s) { const m = /game records?[^.<]{0,40}at most (\d+) days[^.<]{0,40}?down to (\d+)(?: days)?/i.exec(s); return m ? [+m[1], +m[2]] : null }
function htmlCheck(html) {
  const zh = html.split("\n").filter(l => /線上對局/.test(l) && /棋譜/.test(l)).map(zhDays);
  const en = html.split("\n").filter(l => /online game record|Online game records/.test(l)).map(enDays);
  return { zh, en };
}
function allOk(html, set, i18n) {
  try {
    const { zh, en } = htmlCheck(html);
    if (zh.length !== 2 || en.length !== 2) return false;
    for (const d of [...zh, ...en]) if (!d || d[0] !== 30 || d[1] !== 7) return false;
    const sz = zhDays(set), iz = zhDays(i18n), ie = enDays(i18n);
    if (!sz || !iz || !ie) return false;
    for (const d of [sz, iz, ie]) if (d[0] !== 30 || d[1] !== 7) return false;
    const key = /對局棋譜最多保留 30 天[^。]*。/.exec(set);
    return !!key && i18n.includes(key[0]);
  } catch (e) { return false }
}

test("privacy.html 中英文各兩處：棋譜最多 30 天、空間不夠最短 7 天，中英一致", () => {
  const { zh, en } = htmlCheck(HTML);
  assert.equal(zh.length, 2, "中文要有兩處（第 1 項保留、保留期限一覽）");
  assert.equal(en.length, 2, "英文要有兩處");
  for (const d of zh) assert.deepEqual(d, [30, 7], "中文：" + JSON.stringify(zh));
  for (const d of en) assert.deepEqual(d, [30, 7], "英文：" + JSON.stringify(en));
  assert.doesNotMatch(HTML, /棋譜保留 30 天。|線上對局棋譜：30 天。|kept for 30 days\.|Online game records: 30 days\./, "舊寫法要全部換掉");
});

test("設定頁隱私那句和英文翻譯：30 天、7 天，中文鍵兩邊一字不差", () => {
  assert.deepEqual(zhDays(SET), [30, 7], "05-settings.js");
  assert.deepEqual(zhDays(I18N), [30, 7], "07i18n.js 中文鍵");
  assert.deepEqual(enDays(I18N), [30, 7], "07i18n.js 英文");
  const key = /對局棋譜最多保留 30 天[^。]*。/.exec(SET);
  assert.ok(key && I18N.includes(key[0]), "設定頁那句跟翻譯的中文鍵要一字不差，不然英文版會翻不到");
});

test("mqtt-prune.js：期限 30 天、下限 7 天；gDays 超出範圍拒絕，範圍內照算", () => {
  const P = require(PRUNE), now = Date.UTC(2026, 11, 4), DAY = 864e5;
  assert.ok(P.G_DAYS <= 30, "棋譜期限不能超過隱私權政策寫的 30 天：" + P.G_DAYS);
  assert.equal(P.G_MIN_DAYS, 7, "最短 7 天");
  const msg = JSON.stringify({ at: now - 10 * DAY });
  assert.equal(P.judge("g/abc/s", msg, now).expire, false, "預設 30 天：10 天前的棋譜留著");
  assert.equal(P.judge("g/abc/s", msg, now, { gDays: 7 }).expire, true, "縮成 7 天：10 天前的要清");
  assert.equal(P.judge("g/abc/s", msg, now, { gDays: 30 }).expire, false);
  for (const bad of [0, 6, 6.9, 31, 365]) assert.throws(() => P.judge("g/abc/s", msg, now, { gDays: bad }), /7～30/, "gDays " + bad + " 要拒絕");
  assert.equal(P.judge("h/abc", JSON.stringify({ at: now - 10 * DAY }), now, { gDays: 7 }).expire, false, "戰績摘要不受棋譜期限影響");
  /* W344（o）③（#535 審查意見）：多帶一份不存在的設定檔——改壞範圍檢查做實驗時，程式只會停在「找不到 MQTT 設定檔」（訊息不符照樣紅），不會連到大廳 */
  const NOPE = path.join(os.tmpdir(), "w340-沒有這個設定-" + process.pid + ".json");
  for (const bad of ["6", "31", "abc"]) {
    const r = cp.spawnSync(process.execPath, [PRUNE, "--g-days", bad, "--mqtt-config", NOPE], { encoding: "utf8", timeout: 20000 });
    assert.equal(r.status, 1, "--g-days " + bad + " 要直接結束"); assert.match(r.stdout, /--g-days 要是 7～30 的整數/);
  }
});

test("改壞驗證：天數改掉、中英不一致、設定頁跟翻譯對不上、下限拿掉，都會被抓到", () => {
  assert.equal(allOk(HTML, SET, I18N), true, "原版要過");
  const muts = [
    ["HTML 中文 30→90", HTML.replace("最多保留 30 天", "最多保留 90 天"), SET, I18N],
    ["HTML 英文 7→3", HTML.replace("down to 7 days, if", "down to 3 days, if"), SET, I18N],
    ["HTML 英文 30→90", HTML.replace("Online game records: at most 30 days", "Online game records: at most 90 days"), SET, I18N],
    ["HTML 拿掉一處", HTML.replace(/<li>線上大廳戰績摘要[^\n]*\n/, "\n"), SET, I18N],
    ["設定頁 30→365", HTML, SET.replace("最多保留 30 天", "最多保留 365 天"), I18N],
    ["翻譯英文 30→90", HTML, SET, I18N.replace("game records after at most 30 days", "game records after at most 90 days")],
    ["設定頁改字、翻譯沒跟", HTML, SET.replace("伺服器空間不夠會提早清", "空間不足時提早清"), I18N],
  ];
  for (const [nm, h, s, i] of muts) { assert.notEqual(h + s + i, HTML + SET + I18N, nm + "：改壞位置找不到"); assert.equal(allOk(h, s, i), false, nm + " 沒被抓到") }
  /* 下限拿掉：照原始碼改掉範圍判斷再載入，6 天就不會拒絕 */
  const src = rd(PRUNE).replace(/^#![^\n]*\n/, "").replace("!(o.gDays >= G_MIN_DAYS && o.gDays <= G_DAYS)", "false");   /* 檔頭 #! 那行 new Function 不認 */
  assert.notEqual(src, rd(PRUNE), "下限判斷位置找不到");
  const m = { exports: {} }; new Function("module", "exports", "require", src)(m, m.exports, require);
  assert.doesNotThrow(() => m.exports.judge("g/abc/s", JSON.stringify({ at: 1 }), 2, { gDays: 6 }), "改壞版不會拒絕（對照）");
});
