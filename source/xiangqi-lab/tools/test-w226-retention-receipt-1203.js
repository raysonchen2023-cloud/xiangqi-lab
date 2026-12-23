// 12/03 W226：檢舉（R-）、刪除請求（D-）先送到開發者的收件處，收件處在同一份試算表的「回條紀錄」分頁記「時間、編號、表單回應碼」。
//   ① tools/sheet-retention.gs 的 retentionDaily 也清「回條紀錄」：超過 RET_RECEIPT_DAYS 的列進「待刪預覽」，RET_APPLY＝false 不動原頁、true 才刪（vm 載入真的 .gs，假的 SpreadsheetApp）
//   ② src/privacy.html 中英文都寫到回條紀錄和保留期限，期限從 HTML 抽出來，跟檢舉、刪除請求的期限比（取兩者較長的那個），也跟 .gs 的天數一致
//   ③ 改壞驗證：期限判斷改掉、天數改掉、HTML 期限改成比檢舉長，都會被抓到
//   ④ 政策日期（12/23 起不再寫死某一天，每次改政策不用改測試）：中英文同一天、格式固定、日期真的存在、不早於 2026-12-11、不晚於 release.json 版號的日期和今天，
//      privacy.md、family.md 的「最後核對」也是同一天；每一種改壞都要紅，而且要因為那個原因紅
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
/* 政策日期一律換成 YYYYMMDD 數字比。格式照現在頁面的寫法（不補零），日期要真的存在（11 月 31 日不算） */
const EN_MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const DATE_MIN = 20261211;   /* 改成比對之前寫死的那一天：日期只會往後，不會比它早 */
const ZH_DATE = "\\d{4} 年 \\d{1,2} 月 \\d{1,2} 日", RE_ZH = new RegExp("最後更新：(" + ZH_DATE + ")。", "g"), RE_EN = /Last updated: (\d{1,2} [A-Z][a-z]+ \d{4})\./g, RE_MD = new RegExp("^最後核對：(" + ZH_DATE + ")", "gm");
const zhD = n => `${Math.floor(n / 1e4)} 年 ${Math.floor(n / 100) % 100} 月 ${n % 100} 日`, enD = n => `${n % 100} ${EN_MON[Math.floor(n / 100) % 100 - 1]} ${Math.floor(n / 1e4)}`;
const ymdOf = ms => { const t = new Date(ms); return t.getUTCFullYear() * 1e4 + (t.getUTCMonth() + 1) * 100 + t.getUTCDate() };
const msOf = n => Date.UTC(Math.floor(n / 1e4), Math.floor(n / 100) % 100 - 1, n % 100), plus = (n, d) => ymdOf(msOf(n) + d * DAY);
const real = (n, what) => { assert.equal(ymdOf(msOf(n)), n, "日期不存在：" + what); return n };
function one(text, re, mark, name) {   /* 只能有一處，而且那一處的格式要對 */
  assert.equal(text.split(mark).length - 1, 1, name + "：「" + mark + "」要剛好一處");
  const m = [...text.matchAll(re)]; assert.equal(m.length, 1, name + "：「" + mark + "」後面的日期格式不對"); return m[0][1];
}
function zhYmd(s, name) { const m = s.match(/\d+/g).map(Number), n = m[0] * 1e4 + m[1] * 100 + m[2]; assert.equal(zhD(n), s, name + "：日期格式不對（不補零）：" + s); return real(n, s) }
function htmlDate(html, name) {
  const zs = one(html, RE_ZH, "最後更新：", name), es = one(html, RE_EN, "Last updated:", name), z = zhYmd(zs, name);
  const p = es.split(" "), mo = EN_MON.indexOf(p[1]) + 1; assert.ok(mo > 0, name + "：英文月份不對：" + es);
  const e = +p[2] * 1e4 + mo * 100 + +p[0]; assert.equal(enD(e), es, name + "：英文日期格式不對（不補零）：" + es); real(e, es);
  assert.equal(e, z, `${name}：中英文日期不一致（${zs}／${es}）`);
  assert.ok(z >= DATE_MIN, `${name}：日期倒退，早於 ${zhD(DATE_MIN)}：${zs}`);
  return z;
}
function mdDate(md, name) { const l = md.split("\n").filter(x => x.startsWith("最後核對：")); assert.equal(l.length, 1, name + "：開頭是「最後核對：」的行要剛好一行"); const m = [...l[0].matchAll(RE_MD)]; assert.equal(m.length, 1, name + "：「最後核對」後面的日期格式不對"); return zhYmd(m[0][1], name) }
/* 上限取「release.json 版號的日期」和「今天（臺灣時間）」較早的那個。
   公開倉庫一定有 release.json，沒有或版號格式不對就紅，不當作沒有上限；只有開發者電腦的資料夾還沒組過網站時（need＝false）退回只比今天。
   source 的 privacy.html 改了、還沒發布（跟網站根目錄那份不一樣）：md 要跟網站那份同一天（md 跟發布一起換）；source 那份不能比網站那份早，也不能晚於今天——
   那一版還沒有版號，拿上一版的版號比沒有意義。發布 PR 兩份一定相同（guard-release-pr.cjs 比對），就會照版號比 */
function checkDates({ src, site, priv, fam, release, need, today }) {
  const s = htmlDate(src, "src/privacy.html"), w = htmlDate(site, "網站 privacy.html");
  for (const [name, t] of [["privacy.md", priv], ["family.md", fam]]) { const d = mdDate(t, name); assert.equal(d, w, `${name} 的最後核對（${zhD(d)}）跟 privacy.html 的最後更新（${zhD(w)}）不是同一天`) }
  const ver = (/^(\d{8})-\d{4}$/.exec(String(release)) || [])[1];
  if (need) assert.ok(ver, "release.json 要有版號（YYYYMMDD-HHMM）：" + release);
  if (ver) assert.ok(w <= real(+ver, "版號 " + release), `日期晚於發布版號 ${release}：${zhD(w)}`);
  assert.ok(w <= today, "日期在未來（晚於今天，臺灣時間）：" + zhD(w));
  if (src !== site) { assert.ok(s >= w, `還沒發布的政策日期倒退：${zhD(s)} 早於網站上的 ${zhD(w)}`); assert.ok(s <= today, "還沒發布的政策日期在未來：" + zhD(s)) }
  return w;
}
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
  /* 最後更新：中英文各一處、同一天、不早於 2026-12-11（跟別的檔、版號的比對在下面 checkDates） */
  htmlDate(html, "privacy.html");
}
/* 印出改到什麼：第一個不同的地方前後各留一小段 */
function changed(a, b) {
  let i = 0; while (i < a.length && a[i] === b[i]) i++;
  let x = a.length, y = b.length; while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y-- }
  const cut = s => s.length > 60 ? s.slice(0, 60) + `…（共 ${s.length} 字）` : s, one = s => cut(s.replace(/\n/g, "⏎"));
  const l = Math.max(0, i - 14); return `「${one(a.slice(l, x + 8))}」→「${one(b.slice(l, y + 8))}」`;
}
const red = (fn, name, why) => { let msg = ""; assert.throws(fn, e => { msg = String(e.message).split("\n")[0]; return e.code === "ERR_ASSERTION" && (!why || why.test(msg)) }, name + "：要紅，而且要因為這個原因紅"); return msg.slice(0, 90) };
test("〔原始碼〕privacy.html：中英文都寫到回條紀錄存什麼、為什麼、存多久，期限跟檢舉／刪除請求一致，也跟 sheet-retention.gs 一致", () => checkHtml(HTML));

test("〔原始碼〕privacy.html 改壞驗證：回條期限比檢舉長、只改中文、拿掉限流說明都會被抓到", t => {
  const bad = [
    ["回條改兩年", HTML.replace("表單回應碼）：收件後一年。", "表單回應碼）：收件後兩年。")],
    ["送出那段改兩年", HTML.replace("回條紀錄保留到收件後一年。", "回條紀錄保留到收件後兩年。")],
    ["英文改兩年", HTML.replace("form response code): one year after receipt.", "form response code): two years after receipt.")],
    ["拿掉限流說明", HTML.replace("1 小時後自動消失", "一直留著")],
    ["拿掉回條那一行", HTML.replace(/<li>檢舉、刪除請求的回條紀錄[^\n]*\n/, "")],
    ["拿掉英文回條那一行", HTML.replace(/<li>Receipt log for reports and deletion requests[^\n]*\n/, "")],
    ["拿掉整段保留期限一覽", HTML.replace(section(HTML, "zh-keep"), 'id="zh-keep">')],
    ["拿掉整段英文保留期限", HTML.replace(section(HTML, "en-keep"), 'id="en-keep">')],
  ];
  for (const [name, h] of bad) { assert.notEqual(h, HTML, name + "：改壞的取代要真的有改到"); t.diagnostic(name + "｜" + changed(HTML, h) + "｜紅：" + red(() => checkHtml(h), name)) }
});

/* ---------- ④ 政策日期 ---------- */
const SITE = path.join(LAB, "site"), docs = f => rd(path.join(SITE, "data/docs", f));
const readRel = () => { try { return JSON.parse(rd(path.join(SITE, "release.json"))).version } catch (e) { return null } };
const NOW = () => ({ src: HTML, site: rd(path.join(SITE, "privacy.html")), priv: docs("privacy.md"), fam: docs("family.md"), release: readRel(), need: process.env.XQ_PUBLIC_COPY === "1", today: ymdOf(Date.now() + 8 * 3600e3) });
test("〔原始碼〕政策日期：privacy.html 中英文、privacy.md、family.md 同一天，不早於 2026-12-11、不晚於發布版號的日期", t => {
  const o = NOW(), w = checkDates(o); t.diagnostic(`政策日期 ${zhD(w)}；版號 ${o.release || "沒有（只比今天）"}；${o.src === o.site ? "source 跟網站同一份" : "source 有還沒發布的修改"}`);
});
test("〔原始碼〕政策日期改壞驗證：中英文不一致、只改一份、倒退、未來、格式錯都會紅；換成新日期不用改測試", t => {
  /* 固定一組「剛發布」的情境：內容用真的檔，日期、版號、今天自己設，所以以後政策換日期也照樣成立 */
  const D = 20270105, zh = (h, n) => h.replace(RE_ZH, "最後更新：" + zhD(n) + "。"), en = (h, n) => h.replace(RE_EN, "Last updated: " + enD(n) + "."), md = (x, n) => x.replace(RE_MD, "最後核對：" + zhD(n));
  const R = NOW(), at = n => ({ src: en(zh(R.site, n), n), site: en(zh(R.site, n), n), priv: md(R.priv, n), fam: md(R.fam, n) });
  const ok = { ...at(D), release: "20270105-0900", need: true, today: D };
  assert.equal(checkDates(ok), D, "對照組：四處都換成新日期、跟版號同一天＝綠");
  assert.equal(checkDates({ ...ok, release: "20270108-0900", today: 20270109 }), D, "對照組：之後的版本沒改政策＝綠");
  const next = { ...ok, today: 20270107, src: en(zh(ok.src, 20270107), 20270107) };
  assert.equal(checkDates(next), D, "對照組：source 先改、還沒發布，日期是今天＝綠");
  assert.equal(checkDates({ ...ok, release: null, need: false }), D, "對照組：開發者電腦沒有 release.json，只比今天＝綠");
  const html = f => ({ ...ok, src: f(ok.src), site: f(ok.site) }), old = plus(D, -1), fut = plus(D, 1);
  const bad = [
    ["只改中文日期", html(h => zh(h, old)), /中英文日期不一致/],
    ["只改英文日期", html(h => en(h, old)), /中英文日期不一致/],
    ["只改 privacy.html", html(h => en(zh(h, old), old)), /privacy\.md 的最後核對.*不是同一天/],
    ["只改 privacy.md", { ...ok, priv: md(ok.priv, old) }, /privacy\.md 的最後核對.*不是同一天/],
    ["只改 family.md", { ...ok, fam: md(ok.fam, old) }, /family\.md 的最後核對.*不是同一天/],
    ["四處一起倒退到 12 月 10 日", { ...ok, ...at(20261210) }, /日期倒退/],
    ["四處一起改成版號的隔天", { ...ok, ...at(fut), today: plus(D, 30) }, /日期晚於發布版號/],
    ["四處和版號一起寫成明天", { ...ok, ...at(fut), release: fut + "-0900" }, /日期在未來/],
    ["沒有 release.json", { ...ok, release: null }, /release\.json 要有版號/],
    ["版號格式不對", { ...ok, release: "web-1.9" }, /release\.json 要有版號/],
    ["不存在的日期（2 月 30 日）", { ...ok, ...at(20270230), release: "20270401-0900", today: 20270401 }, /日期不存在/],
    ["中文日期補零", html(h => h.replace("年 1 月 5 日。", "年 01 月 05 日。")), /日期格式不對/],
    ["拿掉英文日期", html(h => h.replace(RE_EN, "")), /「Last updated:」要剛好一處/],
    ["中文日期寫兩處", html(h => h.replace(RE_ZH, x => x + x)), /「最後更新：」要剛好一處/],
    ["privacy.md 拿掉最後核對", { ...ok, priv: ok.priv.replace(RE_MD, "核對") }, /最後核對：」的行要剛好一行/],
    ["還沒發布的 source 日期倒退", { ...ok, src: en(zh(ok.src, old), old) }, /還沒發布的政策日期倒退/],
    ["還沒發布的 source 日期在未來", { ...next, src: en(zh(ok.src, 20270108), 20270108) }, /還沒發布的政策日期在未來/],
  ];
  for (const [name, o, why] of bad) {
    const base = name.startsWith("還沒發布的 source 日期在未來") ? next : ok, diff = ["src", "site", "priv", "fam", "release", "today"].filter(k => o[k] !== base[k]);
    assert.ok(diff.length, name + "：改壞要真的有改到");
    t.diagnostic(name + "｜" + diff.map(k => k + " " + changed(String(base[k]), String(o[k]))).join("；") + "｜紅：" + red(() => checkDates(o), name, why));
  }
});
