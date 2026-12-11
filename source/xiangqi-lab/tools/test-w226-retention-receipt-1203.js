// 12/03 W226：檢舉（R-）、刪除請求（D-）先送到開發者的收件處，收件處在同一份試算表的「回條紀錄」分頁記「時間、編號、表單回應碼」。
//   ① tools/sheet-retention.gs 的 retentionDaily 也清「回條紀錄」：超過 RET_RECEIPT_DAYS 的列進「待刪預覽」，RET_APPLY＝false 不動原頁、true 才刪（vm 載入真的 .gs，假的 SpreadsheetApp）
//   ② src/privacy.html 中英文都寫到回條紀錄和保留期限，期限從 HTML 抽出來，跟檢舉、刪除請求的期限比（取兩者較長的那個），也跟 .gs 的天數一致
//   ③ 改壞驗證：期限判斷改掉、天數改掉、HTML 期限改成比檢舉長，都會被抓到
// 用法：node --test xiangqi-lab/tools/test-w226-retention-receipt-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const LAB = path.join(__dirname, "..");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const GS = rd(path.join(__dirname, "sheet-retention.gs")), HTML = rd(path.join(LAB, "src/privacy.html"));
const DAY = 864e5;

/* ---------- 假的試算表 ---------- */
function fakeSheet(name, rows) {
  const sh = { name, data: rows };
  const set = (r, c, v) => { while (sh.data.length < r) sh.data.push([]); sh.data[r - 1][c - 1] = v };
  const width = () => Math.max(0, ...sh.data.map(r => r.length));
  Object.assign(sh, { getName: () => name, clear() { sh.data = [] },
    getDataRange: () => ({ getValues: () => { const w = width(); return sh.data.map(r => Array.from({ length: w }, (_, j) => r[j] === undefined ? "" : r[j])) } }),
    getLastColumn: () => width(), getLastRow: () => sh.data.length,
    deleteRow: r => { assert.ok(r >= 1 && r <= sh.data.length, "deleteRow 列號超出範圍：" + r); sh.data.splice(r - 1, 1) },
    getRange: (r, c, nr, nc) => ({ getValue: () => (sh.data[r - 1] || [])[c - 1], setValue: v => set(r, c, v), setValues: vs => vs.forEach((row, i) => row.forEach((v, j) => set(r + i, c + j, v))),
      clearContent: () => { for (let i = 0; i < (nr || 1); i++) for (let j = 0; j < (nc || 1); j++) set(r + i, c + j, "") } }) });
  return sh;
}
const HEAD = ["時間戳記", "類型", "內容", "線上ID", "已修復", "處理說明", "開發者決定"];
function gsRun(src, receipts, opt) {
  opt = opt || {};
  const now = Date.now(), ago = d => new Date(now - d * DAY);
  /* 回應頁放一列處理完很久的回饋（要清）、一列還沒處理的（不動），確定回條跟原本的清法一起跑、互不干擾 */
  const main = fakeSheet("表單回應 1", [HEAD.slice(), [ago(500), "🐞 問題", "舊的", "a1", true, "", ""], [ago(10), "💡 建議", "新的", "a2", "", "", ""]]);
  const sheets = [main];
  const rc = receipts ? fakeSheet("回條紀錄", [["時間", "編號", "表單回應碼"]].concat(receipts.map(([d, no]) => [ago(d), no, 200]))) : null;
  if (rc) sheets.push(rc);
  const ss = { getSheets: () => sheets, getSheetByName: n => sheets.find(s => s.name === n) || null, insertSheet: n => { const s = fakeSheet(n, []); sheets.push(s); return s } };
  const ctx = { console: { log() { } }, Date, JSON, Math, Object, Array, String, RegExp, isNaN,
    SpreadsheetApp: { getActiveSpreadsheet: () => ss },
    Utilities: { formatDate: (d, tz, f) => { const s = new Date(d.getTime() + 8 * 3600e3).toISOString(); return f.replace("yyyy", s.slice(0, 4)).replace("MM", s.slice(5, 7)).replace("dd", s.slice(8, 10)).replace("HH", s.slice(11, 13)).replace("mm", s.slice(14, 16)) } },
    UrlFetchApp: { fetch: () => ({ getResponseCode: () => 200, getContentText: () => JSON.stringify({ v: 1, ids: {} }) }) } };
  vm.createContext(ctx);
  let s = src; if (opt.apply) { assert.ok(s.includes("const RET_APPLY = false;"), "找得到 RET_APPLY 開關"); s = s.replace("const RET_APPLY = false;", "const RET_APPLY = true;") }
  vm.runInContext(s, ctx, { filename: "sheet-retention.gs" });
  /* 第一次跑時「處理完成日」是今天，回饋列還不會清；這裡只看回條和回應頁有沒有被誤動 */
  const n = ctx.retentionDaily(), pv = ss.getSheetByName("待刪預覽");
  const pvRows = pv ? pv.data.slice(1) : [];
  return { n, main, rc, pv, receiptPreview: pvRows.filter(r => /^回條紀錄/.test(String(r[1]))).map(r => r[3]), nos: rc ? rc.data.slice(1).map(r => r[1]) : null };
}
const RECEIPTS = [[400, "R-1101-AAAA"], [366, "D-1202-BBBB"], [364, "R-1203-CCCC"], [5, "D-1130-DDDD"]];

/* 回條清理該有的行為；src 改壞時要丟錯 */
function checkGs(src) {
  const days = +((src.match(/const RET_RECEIPT_DAYS = (\d+);/) || [])[1]);
  assert.equal(days, 365, "RET_RECEIPT_DAYS 要是 365（收件後一年）");
  const P = gsRun(src, RECEIPTS);
  assert.deepEqual(P.receiptPreview, ["R-1101-AAAA", "D-1202-BBBB"], "超過一年的回條列進待刪預覽、沒過期的不列");
  assert.deepEqual(P.nos, RECEIPTS.map(r => r[1]), "RET_APPLY＝false：回條紀錄原頁一列都不刪");
  assert.equal(P.rc.data[0][0], "時間", "標題列不動");
  assert.equal(P.main.data[1][2], "舊的", "預覽不動回應頁");
  const A = gsRun(src, RECEIPTS, { apply: true });
  assert.deepEqual(A.receiptPreview, ["R-1101-AAAA", "D-1202-BBBB"], "真的刪時也照樣列進預覽");
  assert.deepEqual(A.nos, ["R-1203-CCCC", "D-1130-DDDD"], "RET_APPLY＝true：過期的整列刪掉，沒過期的留著");
  assert.equal(A.rc.data[0][0], "時間", "標題列留著");
  assert.equal(A.main.data.length, 3, "回應頁列數不變（回應頁照舊是整列清空，不是刪列）");
  const N = gsRun(src, null, { apply: true });
  assert.equal(N.receiptPreview.length, 0, "沒有回條紀錄分頁：照常跑、不出錯");
}

test("sheet-retention.gs：回條紀錄超過一年的列進待刪預覽；RET_APPLY＝false 不刪、true 才刪；沒過期的不動", () => checkGs(GS));

test("sheet-retention.gs 改壞驗證：期限判斷、天數、開關改掉都會被抓到", () => {
  const bad = [
    ["期限判斷反過來", GS.replace("if (!t || t.getTime() >= cut) continue;", "if (!t || t.getTime() < cut) continue;")],
    ["期限判斷拿掉", GS.replace("if (!t || t.getTime() >= cut) continue;", "if (!t) continue;")],
    ["天數改成兩年", GS.replace("const RET_RECEIPT_DAYS = 365;", "const RET_RECEIPT_DAYS = 730;")],
    ["預覽模式也刪", GS.replace("if (RET_APPLY) { retClear_(L, plan); retReceiptDelete_(rp); }", "if (RET_APPLY) retClear_(L, plan); retReceiptDelete_(rp);")],
    ["真的刪時沒刪回條", GS.replace("if (RET_APPLY) { retClear_(L, plan); retReceiptDelete_(rp); }", "if (RET_APPLY) { retClear_(L, plan); }")],
    ["回條沒進預覽", GS.replace("retPreview_(L, plan, title); retReceiptPreview_(rp);", "retPreview_(L, plan, title);")],
  ];
  for (const [name, src] of bad) { assert.notEqual(src, GS, name + "：改壞的取代要真的有改到"); assert.throws(() => checkGs(src), name) }
});

/* ---------- ② privacy.html ---------- */
const NUM = { 一: 1, 兩: 2, 二: 2, 三: 3 };
/* 「一年」→365、「90 天」→90；看不懂就丟錯 */
function zhDays(s) {
  let m = /^(\d+) 天$/.exec(s); if (m) return +m[1];
  m = /^([一兩二三])年$/.exec(s); if (m) return NUM[m[1]] * 365;
  throw new Error("看不懂的期限：" + s);
}
function enDays(s) {
  let m = /^(\d+) days$/.exec(s); if (m) return +m[1];
  m = /^(one|two) years?$/.exec(s); if (m) return (m[1] === "one" ? 1 : 2) * 365;
  throw new Error("看不懂的期限：" + s);
}
function section(html, id) { const i = html.indexOf('id="' + id + '"'), j = html.indexOf("<h2", i + 1); assert.ok(i >= 0 && j > i, "找得到 " + id); return html.slice(i, j) }
function checkHtml(html) {
  /* 中文：保留期限一覽 */
  const zk = section(html, "zh-keep");
  const rep = (zk.match(/檢舉：處理完後([^（。，]+)[（。]/) || [])[1], del = (zk.match(/刪除請求：處理完後([^（。，]+)[，。]/) || [])[1];
  const rcp = (zk.match(/回條紀錄（請求編號、收件時間、表單回應碼）：收件後([^（。，]+)。/) || [])[1];
  assert.ok(rep && del && rcp, "保留期限一覽抽得到檢舉、刪除請求、回條紀錄三個期限");
  const want = Math.max(zhDays(rep), zhDays(del));
  assert.equal(zhDays(rcp), want, "回條紀錄的期限＝檢舉、刪除請求兩者中較長的那個");
  assert.match(zk, /每小時筆數：1 小時自動消失/, "保留期限一覽寫到限流計數 1 小時消失");
  /* 中文：送出那一段 */
  const zf = section(html, "zh-sent");
  const f1 = (zf.match(/「回條紀錄」分頁記三樣：請求編號、收件時間、表單回應碼[^<]*?回條紀錄保留到收件後([^（。，]+)。/) || [])[1];
  assert.ok(f1, "「你自己按送出的」那段寫到回條紀錄存什麼、存多久");
  assert.equal(zhDays(f1), want, "送出那段的期限跟保留期限一覽一致");
  assert.match(zf, /不記裝置代號，也不記內容/);
  assert.match(zf, /補送同一筆時認出已經收過/, "寫到為什麼存（補送去重）");
  assert.match(zf, /Apps Script 的暫存區[^<]*1 小時後自動消失/, "寫到限流計數存在 Apps Script 快取、1 小時消失");
  /* 英文 */
  const ek = section(html, "en-keep");
  const erep = (ek.match(/Feedback and reports: ([a-z0-9 ]+?) after resolution/) || [])[1], edel = (ek.match(/Deletion requests: ([a-z0-9 ]+?) after handling/) || [])[1];
  const ercp = (ek.match(/Receipt log for reports and deletion requests \(request number, time received, form response code\): ([a-z0-9 ]+?) after receipt\./) || [])[1];
  assert.ok(erep && edel && ercp, "英文保留期限抽得到三個期限");
  assert.equal(enDays(ercp), Math.max(enDays(erep), enDays(edel)), "英文：回條紀錄的期限＝兩者中較長的那個");
  assert.equal(enDays(ercp), want, "中英文期限一樣");
  const ef = section(html, "en-sent"), ef1 = (ef.match(/Receipt log entries are kept for ([a-z0-9 ]+?) after receipt\./) || [])[1];
  assert.ok(ef1 && enDays(ef1) === want, "英文送出那段的期限一致");
  assert.match(ef, /disappears automatically after 1 hour/);
  /* 跟 .gs 的天數一致 */
  assert.equal(+((GS.match(/const RET_RECEIPT_DAYS = (\d+);/) || [])[1]), want, "sheet-retention.gs 的 RET_RECEIPT_DAYS 跟政策寫的期限一致");
  /* 最後更新 */
  assert.match(html, /最後更新：2026 年 12 月 11 日。/); assert.match(html, /Last updated: 11 December 2026\./);   /* W340 12/04 改棋譜保留寫法，更新日期跟著改；12/05 W261 加「帳號與雲端存檔」再改；12/11 文字盤查（Android 正式版、轉移碼刪除時機、名單向正式網站抓）再改 */
}
test("〔原始碼〕privacy.html：中英文都寫到回條紀錄存什麼、為什麼、存多久，期限跟檢舉／刪除請求一致，也跟 sheet-retention.gs 一致", () => checkHtml(HTML));

test("〔原始碼〕privacy.html 改壞驗證：回條期限比檢舉長、只改中文、拿掉限流說明都會被抓到", () => {
  const bad = [
    ["回條改兩年", HTML.replace("表單回應碼）：收件後一年。", "表單回應碼）：收件後兩年。")],
    ["送出那段改兩年", HTML.replace("回條紀錄保留到收件後一年。", "回條紀錄保留到收件後兩年。")],
    ["英文改兩年", HTML.replace("form response code): one year after receipt.", "form response code): two years after receipt.")],
    ["拿掉限流說明", HTML.replace("1 小時後自動消失", "一直留著")],
    ["拿掉回條那一行", HTML.replace(/<li>檢舉、刪除請求的回條紀錄[^\n]*\n/, "")],
  ];
  for (const [name, h] of bad) { assert.notEqual(h, HTML, name + "：改壞的取代要真的有改到"); assert.throws(() => checkHtml(h), name) }
});
