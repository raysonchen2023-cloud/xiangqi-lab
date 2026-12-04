/* W343⑩（12/04，iMac Claude 2 預驗 #512 時看到）：名冊客簿書頁上「目前只有你在線上……（按右上角 📤 分享）」的 📤 被 mfTx 濾掉，
   只剩「按右上角  分享」；英文「share with 📤 at top right」變成「share with at top right」。書頁本來就不放 emoji（古書樣式），
   所以不保留 📤，改成濾 emoji 之前先換成文字：中文「分享鈕」、英文「tap the share button」。
   取出真的 mfTx 實跑，原文從 07i18n.js 的中英對照抓（跟畫面上同一句）；改壞驗證拿同一套檢查跑改壞的程式。 */
"use strict";
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m");
const SRC = fs.readFileSync(path.join(M, "07x3-rostermap.js"), "utf8");
const I18N = fs.readFileSync(path.join(M, "07i18n.js"), "utf8");

function mfTxOf(src) {
  const line = src.split("\n").find(l => l.startsWith("const mfTx="));
  assert.ok(line, "找得到 const mfTx=");
  const body = line.slice("const mfTx=".length, line.indexOf(";"));
  return (0, eval)(body);
}
const pair = (() => {
  const k = "目前只有你在線上。請朋友打開象棋千秋（按右上角 📤 分享），他們就會出現在這裡。";
  const i = I18N.indexOf(JSON.stringify(k) + ":");
  assert.ok(i >= 0, "07i18n.js 找得到這句的中英對照");
  const rest = I18N.slice(i + JSON.stringify(k).length + 1);
  return { zh: k, en: JSON.parse(rest.slice(0, rest.indexOf('"', 1) + 1)) };
})();

function chk(src = SRC) {
  const f = mfTxOf(src);
  const zh = f(pair.zh), en = f(pair.en);
  assert.equal(zh, "目前只有你在線上。請朋友打開象棋千秋（按右上角分享鈕），他們就會出現在這裡。");
  assert.match(en, /\(tap the share button at top right\)/, en);
  assert.doesNotMatch(zh + en, /📤/u);
  assert.equal(f("🟢 熟面孔 ⭐"), "熟面孔", "其他 emoji 照舊濾掉");
}

test("⑩ 客簿那句的 📤 換成文字，不會濾掉後缺字（中、英）", () => {
  assert.match(pair.zh, /📤/u, "原文真的有 📤（原文改了這支測試要跟著改）");
  assert.match(pair.en, /share with 📤/u);
  chk();
});

/* #524 預驗（iMac Claude 2）：畫面上 📤 早被 02-shell 換成 <img class="eic emi" alt="📤">，客簿讀 textContent 讀不到 📤。
   這裡用一個小假 DOM（文字＋圖片節點，cloneNode／querySelectorAll("img[alt]")／replaceWith／textContent 照瀏覽器行為）走跟畫面一樣的路。 */
function fakeEl(parts) {
  const mk = kids => ({
    get textContent() { return kids.map(k => (k.img ? "" : k.t)).join("") },
    cloneNode() { return mk(kids.map(k => Object.assign({}, k))) },
    querySelectorAll(sel) {
      assert.equal(sel, "img[alt]");
      return kids.filter(k => k.img && k.alt).map(k => ({ alt: k.alt, replaceWith(t) { kids[kids.indexOf(k)] = { t: String(t) } } }));
    },
  });
  return mk(parts.map(p => (typeof p === "string" ? { t: p } : { img: true, alt: p.img })));
}
function mfAltOf(src) {
  const line = src.split("\n").find(l => l.startsWith("const mfAlt="));
  assert.ok(line, "找得到 const mfAlt=");
  return (0, eval)(line.slice("const mfAlt=".length, line.lastIndexOf("};") + 1));
}
function chkDom(src = SRC) {
  const f = mfTxOf(src), alt = mfAltOf(src);
  const [a, b] = pair.zh.split("📤"), [c, d] = pair.en.split("📤");
  const zhEl = fakeEl([a, { img: "📤" }, b]), enEl = fakeEl([c, { img: "📤" }, d]);
  assert.doesNotMatch(zhEl.textContent, /📤/u, "假 DOM 跟畫面一樣：textContent 讀不到 📤");
  assert.equal(f(alt(zhEl)), "目前只有你在線上。請朋友打開象棋千秋（按右上角分享鈕），他們就會出現在這裡。");
  assert.match(f(alt(enEl)), /\(tap the share button at top right\)/);
  assert.equal(zhEl.textContent.includes("分享鈕"), false, "取字用複本，不改畫面上的節點");
}

test("⑩ 走 DOM：📤 已經是 <img alt> 時，客簿照樣顯示「分享鈕」", () => {
  chkDom();
  const lines = SRC.split("\n");
  assert.ok(lines.some(l => l.includes("E.push({m:mfTx(mfAlt(n))})")), "客簿說明那一行用 mfAlt 取字");
  assert.ok(lines.some(l => l.includes('E.push({m:c?mfTx(mfAlt(c)):"連線中"})')), "沒有分段時的說明也用 mfAlt");
  assert.equal(SRC.includes("E.push({m:mfTx(n.textContent)})"), false, "舊的直接讀 textContent 要拿掉");
});

test("改壞驗證：mfAlt 不換圖（直接讀 textContent）就抓得到", () => {
  const BAD = SRC.replace('c.querySelectorAll("img[alt]").forEach(i=>i.replaceWith(i.alt));', "");
  assert.notEqual(BAD, SRC, "要真的改到");
  assert.throws(() => chkDom(BAD));
});

test("改壞驗證：拿掉換字就抓得到", () => {
  const BAD = SRC.replace('.replace(/\\s*📤\\s*分享/g,"分享鈕").replace(/share with 📤/g,"tap the share button")', "");
  assert.notEqual(BAD, SRC, "要真的改到");
  assert.throws(() => chk(BAD));
  const BAD2 = SRC.replace('.replace(/share with 📤/g,"tap the share button")', "");
  assert.notEqual(BAD2, SRC);
  assert.throws(() => chk(BAD2), "只拿掉英文那段也要抓到");
});
