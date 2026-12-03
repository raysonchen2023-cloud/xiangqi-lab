/* 12/3 W307 英文介面驛站信箱：還沒有信的那句、信箱標題夾了朝代名，整段對不上英文字典，整句留中文（#401 預驗時看到）。
   07m-yizhan.js 的 yzMail 直接照語言給英文；朝代英文名用 08b-cpugame.js 的 CG_ERA_EN（用真的那一行）。
   vm 跑真的 yzMail（假的 sheet、npcBonds、npcLetters）：英文介面整個小窗（標題＋內容）不能有中文字；中文介面照舊。最後一項改壞驗證。
   用法：node source/run-tests.js test-w307-yz-mail-en-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const YZ = M("07m-yizhan.js"), CG = M("08b-cpugame.js"), CPU = M("06-cpu.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const ERA_EN = cut(CG, "const CG_ERA_EN=", "\n");
const ERA_LB = cut(CPU, "const eraLabel=", "\n");
const yzPart = (src) => cut(src, "/* W307（12/03）", "/* 旅人、秘境棋友");
const HAN = /[㐀-鿿]/;

function open(k, en, src = YZ) {
  const out = {};
  const c = { console, String, Object, Array, esc: (s) => String(s), i18nLang: () => (en ? "en" : "zh"), npcBonds: () => ({}), npcLetters: () => [],
    sheet: (t, build) => { const b = { innerHTML: "", querySelectorAll: () => [], querySelector: () => null }; build(b); out.title = t; out.html = b.innerHTML } };
  vm.createContext(c); vm.runInContext(ERA_LB + "\n" + ERA_EN + "\n" + yzPart(src), c);
  c.yzMail(k); return out;
}
const text = (h) => String(h).replace(/<[^>]*>/g, " ");

test("英文介面：朝代信箱（漢朝）、青石園信箱，標題和內容都沒有中文字", () => {
  for (const k of ["han", "tang", "classic"]) {
    const o = open(k, true);
    assert.ok(!HAN.test(o.title), k + " 標題有中文：" + o.title);
    assert.ok(!HAN.test(text(o.html)), k + " 內容有中文：" + text(o.html));
  }
  const h = open("han", true); assert.match(h.title, /Letters from the Han/); assert.match(text(h.html), /No letters from the Han yet/);
  assert.match(text(open("classic", true).html), /No letters yet/);
  assert.match(open("tang", true).html, /See all letters/);
});

test("中文介面照舊（字一個沒變）", () => {
  const h = open("han", false);
  assert.equal(h.title, "📮 寄自漢朝的信");
  assert.match(h.html, /還沒有寄自漢朝的信。這一朝的女棋手羈絆到第 3 級，她的信會先送到這裡。/);
  assert.match(h.html, /📮 看全部的信/);
  const c = open("classic", false); assert.equal(c.title, "📮 信箱"); assert.match(c.html, /還沒有信。園子裡的女棋手羈絆到第 3 級，她會寫信寄來這裡。/);
});

test("改壞驗證：英文判斷拿掉（一律中文），英文檢查要紅；原版當對照組要綠", () => {
  const bad = YZ.replace('const yzEn=()=>typeof i18nLang==="function"&&i18nLang()==="en";', "const yzEn=()=>false;");
  assert.notEqual(bad, YZ, "改壞有套上"); console.log("改壞：yzEn 一律回 false；對照組＝原版");
  assert.ok(HAN.test(text(open("han", true, bad).html)) && HAN.test(open("han", true, bad).title), "改壞後英文介面又出現中文");
  assert.ok(!HAN.test(text(open("han", true).html)));
});
