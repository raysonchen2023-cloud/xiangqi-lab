/* W204（外部審核第 18 項）：古戰場 300 張戰役卡每張都要有出處。
   旗艦戰役寫在 flag.src，其他卡寫在 histSrc（跟原本 15 張「📜 史實」卡同一個欄位）。
   出處寫到篇名或卷次：正史、《資治通鑑》不能只寫書名。還沒查到有把握出處的卡列在 PENDING（W204 待查），查到填上後要從這裡拿掉。
   出處尚未經史學顧問複核。
   用法 node --test xiangqi-lab/tools/test-w204-battle-src-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
/* 功能 PR 不能改網站 data/：正本放素材原始資料夾 xiangqi-db/art/canju/battles2.json，發布時組版複製到 data/canju/ */
const ART = path.join(__dirname, "..", "..", "xiangqi-db", "art", "canju", "battles2.json");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "canju", "battles2.json")));
const WEB = SITE ? path.join(SITE, "data", "canju", "battles2.json") : null;
const RAW = fs.readFileSync(fs.existsSync(ART) ? ART : WEB, "utf8");
const B = JSON.parse(RAW);

/* W204 待查：沒有把握的出處先不填，等史學顧問或再查證 */
const PENDING = {
  sui_23: "W204 待查：雀鼠谷之戰（616，李淵對歷山飛）出處的卷篇沒把握",
  wudai_21: "W204 待查：福州之戰（947，吳越對南唐）出處的卷篇沒把握",
  ming_8: "W204 待查：屯門海戰（1521，汪鋐）出處的卷篇沒把握",
};
const BOOKS = ["史記", "漢書", "後漢書", "三國志", "晉書", "宋書", "南齊書", "梁書", "陳書", "魏書", "北齊書", "周書", "隋書", "南史", "北史", "舊唐書", "新唐書", "舊五代史", "新五代史", "宋史", "遼史", "金史", "元史", "明史", "清史稿", "資治通鑑"];
const srcOf = (c) => (c.flag ? c.flag.src : c.histSrc);

/* 回傳問題清單；空的＝通過 */
function check(data, pending) {
  const bad = [], cards = Object.values(data.eras).flat(), ids = new Set(cards.map((c) => c.id));
  for (const id of Object.keys(pending)) if (!ids.has(id)) bad.push(id + "：待查清單裡的卡不存在");
  for (const c of cards) {
    const s = srcOf(c);
    if (pending[c.id]) { if (typeof s === "string" && s.trim()) bad.push(c.id + "：已經有出處，請從待查清單拿掉"); continue }
    if (typeof s !== "string" || !s.trim()) { bad.push(c.id + " " + c.name + "：沒有出處"); continue }
    if (s !== s.trim() || /[\x00-\x1f\x7f]/.test(s)) bad.push(c.id + "：出處有前後空白或控制字元");
    if (!/《[^》]+》/.test(s)) bad.push(c.id + "：出處沒有書名號");
    for (const m of s.matchAll(/《([^》．]+)》/g)) if (BOOKS.includes(m[1]) && !/^\s*卷|^〈|^（|^第/.test(s.slice(m.index + m[0].length))) bad.push(c.id + "：《" + m[1] + "》只寫書名，沒寫篇名或卷次");
  }
  return bad;
}

test("〔原始碼〕300 張戰役卡都有出處（flag.src 或 histSrc），只有 W204 待查的 3 張例外", () => {
  const cards = Object.values(B.eras).flat();
  assert.equal(cards.length, 300);
  assert.deepEqual(check(B, PENDING), []);
  assert.equal(cards.filter((c) => { const s = srcOf(c); return typeof s === "string" && s.trim() }).length, 300 - Object.keys(PENDING).length);
});

test("〔原始碼〕素材原始資料跟網站那份比：只多了出處，其他欄位一字不差；換行是 LF、沒有控制字元", (t) => {
  assert.ok(fs.existsSync(ART), "xiangqi-db/art/canju/battles2.json 不存在");
  assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f\r]/.test(RAW), "有 CR 或控制字元");
  if (!WEB) return t.skip("沒有網站的 data/canju/battles2.json 可比");
  const W = JSON.parse(fs.readFileSync(WEB, "utf8"));
  const strip = (d) => { const c = JSON.parse(JSON.stringify(d)); for (const x of Object.values(c.eras).flat()) if (!x.hist && !x.flag) delete x.histSrc; return c };
  assert.deepEqual(strip(B), strip(W));
});

test("〔原始碼〕改壞驗證：拿掉一張出處、只寫書名、待查卡填了沒拿掉、待查清單寫錯卡號，都會被抓到", () => {
  const cp = () => JSON.parse(JSON.stringify(B)), find = (d, id) => Object.values(d.eras).flat().find((c) => c.id === id);
  let d = cp(); delete find(d, "qin_3").histSrc;
  assert.ok(check(d, PENDING).some((m) => m.startsWith("qin_3 ") && m.includes("沒有出處")));
  d = cp(); find(d, "qin_3").histSrc = "《史記》";
  assert.ok(check(d, PENDING).some((m) => m.startsWith("qin_3：") && m.includes("只寫書名")));
  d = cp(); find(d, "song_1").flag.src = "";
  assert.ok(check(d, PENDING).some((m) => m.startsWith("song_1 ")));
  d = cp(); find(d, "ming_8").histSrc = "《明史．佛郎機傳》";
  assert.ok(check(d, PENDING).some((m) => m.startsWith("ming_8：") && m.includes("待查清單")));
  assert.ok(check(B, { ...PENDING, qin_999: "x" }).some((m) => m.startsWith("qin_999")));
  d = cp(); find(d, "qin_6").histSrc = "《史記．孫子吳起列傳》\r";
  assert.ok(check(d, PENDING).some((m) => m.startsWith("qin_6：") && m.includes("控制字元")));
});
