/* 12/3 W326 英文介面解題頁走錯時的說明（💬 原因／對方的反駁／這步不行）整段留中文：note 是一整段多行文字，07i18n 一個文字節點整段查字典，對不上就整段不翻。
   07c-canju.js 的 cjNoteEn：英文介面時逐行處理，已知標籤換英文、剩下照全形空白切段交給真的 i18nText（07i18n 純函式區段）。
   最後一項是改壞驗證：cjNoteEn 不處理（原樣回傳），英文介面又會留下「對方的反駁」等中文。
   用法：node source/run-tests.js test-w326-canju-note-en-1203.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const I18N = M("07i18n.js"), CJ = M("07c-canju.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const PURE = I18N.slice(I18N.indexOf("\n", I18N.indexOf("#I18N-PURE-BEGIN")) + 1, I18N.indexOf("/* #I18N-PURE-END */"));
const NOTE = (src) => cut(src, "const CJ_NOTE_EN=", "/* ---------- 今日茶單");
const CJK = /[㐀-鿿]/;

function load(en, src = CJ) {
  const c = { console, Math, JSON, String, Array, Object, RegExp, Set, Map, Number, i18nLang: () => (en ? "en" : "zh") };
  vm.createContext(c); vm.runInContext(PURE + "\n" + NOTE(src) + "\n;this.f=cjNoteEn;", c, { filename: "07i18n＋07c(cjNoteEn)" });
  return c.f;
}
const WRONG = "對方的反駁：炮八平五　馬2進3　車1平2\n這步不行：";

test("英文介面：對方的反駁、對方應、後續、直接看局面都換英文，著法轉成英文寫法", () => {
  const f = load(true);
  const a = f(WRONG).split("\n");
  assert.match(a[0], /^Opponent's refutation: /); assert.ok(!CJK.test(a[0]), "反駁那一行（標籤＋三手著法）不留中文：" + a[0]);
  assert.match(a[1], /^Why it fails: /);
  assert.equal(f("對方的反駁：（直接看局面）"), "Opponent's refutation: (look at the position directly)");
  const b = f("對方應：炮二平五\n"); assert.match(b, /^Opponent replies: /); assert.ok(!CJK.test(b), b);
  const d = f("後續 2：馬二進三"); assert.match(d, /^Follow-up 2: /); assert.ok(!CJK.test(d), d);
});

test("英文介面：💬 開頭那行照樣處理；翻不出的段落保留原文，不弄丟字", () => {
  const f = load(true);
  const r = f("💬 對方的反駁：炮八平五\n這步不行：某句字典裡沒有的說明");
  assert.match(r, /^💬 Opponent's refutation: /);
  assert.match(r, /Why it fails: 某句字典裡沒有的說明$/, "翻不出的照原文留著");
  assert.equal(f(""), "");
});

test("中文介面：原樣不動", () => {
  const f = load(false);
  for (const s of [WRONG, "對方應：炮二平五\n", "💬 這裡要先將軍"]) assert.equal(f(s), s);
});

test("〔原始碼〕07c 的 note 一律經過 cjNoteEn", () => {
  assert.ok(CJ.includes('note=t=>{const e=$("#note");if(e)e.textContent=cjNoteEn(t||"")};'));
  assert.equal((CJ.match(/function cjNoteEn\(/g) || []).length, 1, "只宣告一次");
});

test("改壞驗證：cjNoteEn 原樣回傳，英文介面又留中文；原版當對照組要乾淨", () => {
  const bad = CJ.replace('function cjNoteEn(t){t=String(t==null?"":t);', 'function cjNoteEn(t){t=String(t==null?"":t);return t;');
  assert.notEqual(bad, CJ, "改壞有套上"); console.log("改壞：cjNoteEn 一律原樣回傳；對照組＝原版");
  assert.ok(CJK.test(load(true, bad)(WRONG).split("\n")[0]), "改壞後反駁那行有中文");
  assert.ok(!CJK.test(load(true)(WRONG).split("\n")[0]));
});
