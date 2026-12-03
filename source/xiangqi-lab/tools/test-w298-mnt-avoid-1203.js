/* W298（12/03）iPad 13 吋橫向「看懂這盤最關鍵的一步」：講解卡（07z9o-mentor.js mntCard 的 .mnt-card）右端文字被小帥（bot3d.js）蓋住。
   原因：bot3d 的讓位禁區 KO_T 只認 .card、p、.muted、[data-bot-avoid]…，.mnt-card 不算、講解文字是沒有 class 的 div。
   修法：mntCard 建卡時標 data-bot-avoid（跟 07z5 .cr-card、07xsm 同一套）。
   行為：07z9o-mentor.js 整支在 vm 跑 mntCard，用假的 document 看建出來的卡有沒有標；bot3d 的禁區清單用原始碼比對（標〔原始碼〕） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const MN = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m/07z9o-mentor.js"), "utf8");
const BOT = fs.readFileSync(path.join(ROOT, "xiangqi-lab", "src", "bot3d.js"), "utf8");

function fakeEl(tag) {
  const e = { tag, attrs: {}, children: [], className: "", style: {}, innerHTML: "", parentNode: null,
    setAttribute(k, v) { this.attrs[k] = String(v); }, hasAttribute(k) { return k in this.attrs; },
    remove() { if (this.parentNode) this.parentNode.children = this.parentNode.children.filter((x) => x !== this); },
    insertBefore(n, ref) { n.parentNode = this; const i = this.children.indexOf(ref); this.children.splice(i < 0 ? this.children.length : i, 0, n); },
    querySelector(q) { const cls = q.replace(/^\./, ""); return this.children.find((x) => x.className === cls) || null; } };
  return e;
}
function load(src) {
  const c = {}; vm.createContext(c);
  vm.runInContext(`const document={createElement:t=>MK(t)};const ptyGet=()=>({look:"x_miaogirl"});const oscGet=()=>({});const OSC={MST:[],act:()=>""};
    const oscEn=()=>false;const WX_CHARS={x_miaogirl:{n:"駱躍梅"}};const esc=s=>String(s);` + src + ";this.card=mntCard;", Object.assign(c, { MK: fakeEl }));
  return c;
}
function build(src) {
  const c = load(src), par = fakeEl("div"), box = fakeEl("div"); par.insertBefore(box, null);
  c.card(box, "失著", "炮二進二");
  return par.children.find((x) => x.className === "mnt-card");
}

test("講解卡建出來就標 data-bot-avoid，小帥照禁區避開；同一頁再叫一次不重複建卡", () => {
  const card = build(MN);
  assert.ok(card, "有建出 .mnt-card");
  assert.ok(card.hasAttribute("data-bot-avoid"), "卡上要有 data-bot-avoid");
  assert.match(card.innerHTML, /炮二進二/, "講解文字照舊");
  const c = load(MN), par = fakeEl("div"), box = fakeEl("div"); par.insertBefore(box, null);
  c.card(box, "失著", "炮二進二"); c.card(box, "正著", "傌八進七");
  assert.equal(par.children.filter((x) => x.className === "mnt-card").length, 1, "同一個父元素只放一張");
});

test("〔原始碼〕bot3d 的讓位禁區 KO_T 認 [data-bot-avoid]，而且 koScan 每輪重掃（新建的卡也算）", () => {
  const m = /KO_T\s*=\s*'([^']+)'/.exec(BOT);
  assert.ok(m, "bot3d.js 找得到 KO_T");
  assert.ok(m[1].split(",").map((s) => s.trim()).includes("[data-bot-avoid]"), "KO_T 要含 [data-bot-avoid]");
  assert.ok(!m[1].split(",").map((s) => s.trim()).includes(".mnt-card"), "這次靠屬性避開，不改 bot3d 的清單");
  assert.match(BOT, /document\.querySelectorAll\(sel\)/, "koScan 的 add 用 document.querySelectorAll 掃");
  assert.match(BOT, /add\(KO_T,"t"\)/, "koScan 每輪都掃 KO_T");
});

test("改壞驗證：拿掉 data-bot-avoid 那一句，第一項就會紅", () => {
  const bad = MN.replace('c.setAttribute("data-bot-avoid","");', "");
  assert.notEqual(bad, MN, "改壞有套上（真的拿掉了那一句）");
  const card = build(bad);
  assert.ok(card, "對照組照樣建得出卡");
  assert.ok(!card.hasAttribute("data-bot-avoid"), "改壞後卡上沒有 data-bot-avoid（＝修前的樣子，會被小帥蓋）");
});
