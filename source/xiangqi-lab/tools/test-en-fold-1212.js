"use strict";
/* 12/12 P3 雜項（AGENTS.md 版面規則：按鈕的字不折不截，放不下就整列換行或縮字，最小 12px）：英文版兩顆按鈕的字折成兩行。
   ① 擂台卡（m/06-cpu.js arenaSheet）「⚔ Challenge champion」＋「🏮 Qianqiu seal album」一列 flex 2:1，320 寬兩顆都折（「🏮 千秋印譜」中文 320 寬也折）。
      修法：那一列加 class ar-row；m.css .row.ar-row 整列可以換行、.row.ar-row>.btn 不折（權重蓋過 07i18n 的 html[lang=en] .btn{white-space:normal}）；
      英文「⛵ Back to the Star Raft, bound for …」是整句、比 320 寬卡片長，自己佔一列可以換行（flex-basis:100%!important 蓋過行內 flex:2）。
   ② 一盞茶、每日同題解題頁（m/07c-canju.js）動作列 #acts：「🔭 Try 3 moves (−5 XP, 2 left)」375～466 寬照 07i18n 的 white-space:normal 折兩行；
      320 寬照 359px 以下的 min-width:0 縮到比字窄、字超出按鈕。
      修法：07i18n 在那兩條後面加一條（權重相同、後寫的贏）英文 #acts 可以換行、按鈕 nowrap、min-width:auto；m.css #acts 可以換行（中文 320 寬四顆最後一顆超出 4px 一起修）。
   檢查方式：照真的 CSS（m.css＋07i18n.js 的 I18N_CSS，I18N_CSS 用 vm 算出陣列）做一個小的層疊計算——
     挑出會套到「#acts 裡的按鈕」「擂台列的 .btn」的規則，照 @media (max-width／min-width) 在 320、375 寬成不成立、權重、先後，算出最後的 white-space、min-width、flex-wrap；
     改壞驗證：拿掉新規則、把新規則搬到 359px 那條前面、拿掉 m.css 那兩條，算出來就會折或縮。
   真的在無頭 Chrome 量（320、375、390、430、466、768、1180 × 繁中、英文）寫在 PR 描述；這支不開瀏覽器（CI、開發者電腦都能跑）。
   用法：node source/run-tests.js test-en-fold-1212.js */
const test = require("node:test"), assert = require("node:assert/strict"), fs = require("fs"), path = require("path"), vm = require("vm");
const rd = (p) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", p), "utf8").replace(/\r\n/g, "\n");
const MCSS = rd("m.css"), I18N = rd("m/07i18n.js"), CPU = rd("m/06-cpu.js");

/* I18N_CSS 陣列：只有字串字面值和註解，用 vm 算出來（不執行 07i18n 的其他程式） */
function i18nCss(src) {
  const a = src.indexOf("const I18N_CSS=["), b = src.indexOf('].join("\\n");', a);
  assert.ok(a >= 0 && b > a, "找得到 07i18n.js 的 const I18N_CSS");
  return vm.runInNewContext("[" + src.slice(a + "const I18N_CSS=[".length, b) + "].join('\\n')");
}
/* 拆 CSS：[{sel, decl, media}]，照原始順序；@media 只拆一層（m.css、I18N_CSS 都只有一層）；@container、@supports 這類條件記在 media 裡，算的時候當不成立（手機直向不會進 iPad 兩欄） */
function rules(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = [];
  let i = 0;
  const block = (from) => { let d = 0, j = from; for (; j < css.length; j++) { if (css[j] === "{") d++; else if (css[j] === "}") { d--; if (!d) return j } } return -1 };
  while (i < css.length) {
    const o = css.indexOf("{", i); if (o < 0) break;
    const head = css.slice(i, o).trim(), e = block(o); if (e < 0) break;
    if (head.startsWith("@")) {
      const inner = css.slice(o + 1, e), re = /([^{}]+)\{([^{}]*)\}/g; let m;
      while ((m = re.exec(inner))) for (const s of splitSel(m[1])) out.push({ sel: s, decl: m[2], media: head });
    } else for (const s of splitSel(head)) out.push({ sel: s, decl: css.slice(o + 1, e), media: "" });
    i = e + 1;
  }
  return out;
}
/* 逗號分開的選擇器（括號裡的逗號不拆） */
function splitSel(s) { const out = []; let d = 0, c = ""; for (const ch of s) { if (ch === "(") d++; if (ch === ")") d--; if (ch === "," && !d) { out.push(c.trim()); c = "" } else c += ch } if (c.trim()) out.push(c.trim()); return out }
/* 寬度 w 時這個條件成不成立：只認 @media 的 max-width／min-width（可以用 and 接）；其他條件（orientation、max-height、@container…）一律當不成立 */
function mediaOk(media, w) {
  if (!media) return true;
  const m = /^@media\s*(.*)$/.exec(media); if (!m) return false;
  const parts = m[1].split(/\s+and\s+/);
  for (const p of parts) {
    const x = /^\(\s*(max|min)-width\s*:\s*(\d+)px\s*\)$/.exec(p.trim()); if (!x) return false;
    if (x[1] === "max" && w > +x[2]) return false;
    if (x[1] === "min" && w < +x[2]) return false;
  }
  return true;
}
/* 簡易權重 [id, class/屬性/虛擬類, 元素] */
function spec(sel) {
  const s = sel.replace(/::?[\w-]+\(/g, "(");
  const id = (s.match(/#[\w-]+/g) || []).length, cls = (s.match(/\.[\w-]+|\[[^\]]+\]|:[\w-]+/g) || []).length;
  const el = (s.replace(/#[\w-]+|\.[\w-]+|\[[^\]]+\]|:[\w-]+|\([^)]*\)/g, " ").match(/\b[a-z][\w-]*\b/g) || []).length;
  return [id, cls, el];
}
const cmp = (a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
/* 宣告裡某個屬性的值（同一條寫兩次取後面的）；回 {v, imp} 或 null */
function prop(decl, name) {
  let r = null; const re = new RegExp("(?:^|;)\\s*" + name + "\\s*:\\s*([^;]+)", "g"); let m;
  while ((m = re.exec(decl))) { const v = m[1].trim(); r = { v: v.replace(/\s*!important$/, ""), imp: /!important$/.test(v) } }
  return r;
}
/* 層疊：rs 是已經挑好會套到這個元素的規則（照原始順序），inline 是行內樣式；回最後的值 */
function cascade(rs, w, name, inline) {
  let best = null, bk = null;
  rs.forEach((r, idx) => {
    if (!mediaOk(r.media, w)) return;
    let p = prop(r.decl, name);
    if (!p && name === "flex-basis") { const f = prop(r.decl, "flex"); if (f) p = { v: flexBasis(f.v), imp: f.imp } }
    if (!p) return;
    const k = [p.imp ? 1 : 0, 0, ...spec(r.sel), idx];
    if (!bk || cmpKey(k, bk) >= 0) { best = p.v; bk = k }
  });
  if (inline) { let p = prop(inline, name); if (!p && name === "flex-basis") { const f = prop(inline, "flex"); if (f) p = { v: flexBasis(f.v), imp: f.imp } }
    if (p && !(bk && bk[0] === 1 && !p.imp)) best = p.v }   /* 行內贏一般規則，輸給 !important */
  return best;
}
function cmpKey(a, b) { for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] - b[i]; return 0 }
/* flex 簡寫的基準：flex:2 → 0%，flex:1 1 auto → auto */
function flexBasis(v) { const t = v.trim().split(/\s+/); if (t.length === 1) return /^\d/.test(t[0]) ? "0%" : t[0] === "none" ? "auto" : t[0] === "auto" ? "auto" : t[0]; return t[2] || "0%" }

/* 會套到「#acts 裡的一般按鈕」（不是 .pri、沒有 data-act 條件、不是 :has 這類看兄弟數量的）、和 #acts 本身的規則；英文頁 html[lang=en] 成立 */
const actsBtn = (all, lang) => all.filter((r) => {
  const s = r.sel.replace(/\s+/g, " ").replace(/ ?> ?/g, ">");
  if (/html\[lang\^?=en\]/.test(s) && lang !== "en") return false;
  if (/html:|html\[(?!lang)|body\.|\.pri|data-act|:has|:active|:disabled|\.ic\b|::|\.lh-|\[hidden\]/.test(s)) return false;
  return /^(html\[lang\^?=en\] )?(\.actions|#acts)[ >]button$/.test(s);
});
const actsBox = (all, lang) => all.filter((r) => {
  const s = r.sel.replace(/\s+/g, " ");
  if (/html\[lang=en\]/.test(s) && lang !== "en") return false;
  if (/html:|html\[(?!lang)|body\.|:has|\.lh-/.test(s)) return false;
  return /^(html\[lang=en\] )?(\.actions|#acts)$/.test(s);
});
/* 擂台列：.row.ar-row 本身、裡面的 .btn（#arGo、#arBk 這種一般鈕；#arShip 另外算） */
const arBtn = (all, lang, id) => all.filter((r) => {
  const s = r.sel.replace(/\s+/g, " ").replace(/ ?> ?/g, ">");
  if (/html\[lang=en\]/.test(s) && lang !== "en") return false;
  if (/html:|html\[(?!lang)|body\.|:has|:active|:disabled|\.ghost|\.pz-|::|\.modal|\.opt/.test(s)) return false;
  return /^(html\[lang=en\] )?\.btn$/.test(s) || /^(html\[lang=en\] )?\.row\.ar-row>\.btn$/.test(s) || (id && new RegExp("^(html\\[lang=en\\] )?\\.row\\.ar-row>#" + id + "$").test(s));
});
const arBox = (all) => all.filter((r) => /^\.row(\.ar-row)?$/.test(r.sel.trim()));

function compute(mcss, i18n) {
  const all = [...rules(mcss), ...rules(i18nCss(i18n))];   /* App 裡 07i18n 的 <style> 比 m.css 晚插進 head */
  const out = {};
  for (const lang of ["zh", "en"]) for (const w of [320, 375]) {
    const b = actsBtn(all, lang), x = actsBox(all, lang);
    out[lang + w] = {
      actsWs: cascade(b, w, "white-space") || "normal", actsMinW: cascade(b, w, "min-width") || "auto", actsWrap: cascade(x, w, "flex-wrap") || "nowrap",
      actsFs: parseFloat(cascade(b, w, "font-size") || "0"),
      arWs: cascade(arBtn(all, lang), w, "white-space") || "normal", arWrap: cascade(arBox(all), w, "flex-wrap") || "nowrap",
      shipWs: cascade(arBtn(all, lang, "arShip"), w, "white-space") || "normal", shipBasis: cascade(arBtn(all, lang, "arShip"), w, "flex-basis", "flex:2"),
    };
  }
  return out;
}
/* 判定：按鈕不折（nowrap）、不縮到比字窄（min-width 不是 0）、整列可以換行、英文字 ≥12px；擂台列同理，英文整句那顆自己一列 */
function bad(c) {
  const e = [];
  for (const [k, v] of Object.entries(c)) {
    if (v.actsWs !== "nowrap") e.push(k + " #acts 按鈕會折（white-space:" + v.actsWs + "）");
    if (/^0(px)?$/.test(v.actsMinW)) e.push(k + " #acts 按鈕會縮到比字窄（min-width:0）");
    if (v.actsWrap !== "wrap") e.push(k + " #acts 放不下時不換列（flex-wrap:" + v.actsWrap + "）");
    if (k.startsWith("en") && !(v.actsFs >= 12)) e.push(k + " #acts 英文字小於 12px（" + v.actsFs + "）");
    if (v.arWs !== "nowrap") e.push(k + " 擂台鈕會折（white-space:" + v.arWs + "）");
    if (v.arWrap !== "wrap") e.push(k + " 擂台列放不下時不換列");
    if (k.startsWith("en") && v.shipBasis !== "100%") e.push(k + " 英文整句「回星槎」沒有自己一列（flex-basis:" + v.shipBasis + "）");
  }
  return e;
}

test("〔原始碼〕擂台列有 class ar-row，兩顆鈕照舊（⚔ 挑戰擂主／🏮 千秋印譜）", () => {
  assert.ok(CPU.includes('<div class="row ar-row" style="gap:8px">${!away?`<button class="btn" id="arGo" style="flex:2">⚔ 挑戰擂主</button>`'), "擂台列是 .row.ar-row");
  assert.ok(CPU.includes('<button class="btn" id="arShip" style="flex:2">') && CPU.includes('<button class="btn ghost" id="arBk" style="flex:1">🏮 千秋印譜</button>'));
});

test("〔原始碼〕320、375 寬繁中／英文：#acts 按鈕與擂台鈕照層疊算出來都不折、不縮到比字窄、整列可以換行", () => {
  const c = compute(MCSS, I18N);
  assert.deepEqual(bad(c), [], JSON.stringify(c));
  assert.equal(c.en320.actsFs, 12, "英文 #acts 字 12px（版面規則下限）");
  assert.equal(c.zh375.shipBasis, "0%", "中文「回星槎」照舊 flex:2（不動中文外觀）");
});

test("〔原始碼〕改壞驗證：拿掉新規則、搬到 359px 那條前面、拿掉 m.css 兩條，都會被判出來", () => {
  const NEW = '"html[lang=en] #acts{flex-wrap:wrap;row-gap:2px}html[lang=en] #acts>button{white-space:nowrap;min-width:auto}",';
  const OLD359 = '"@media (max-width:359px){html[lang=en] #acts button{flex:1 1 auto;min-width:0;font-size:12px;padding-left:0;padding-right:0;letter-spacing:-.03em}}",';
  assert.ok(I18N.includes(NEW) && I18N.includes(OLD359) && I18N.indexOf(NEW) > I18N.indexOf(OLD359), "新規則在 359px 那條後面");
  const cases = [
    ["拿掉英文 #acts 新規則", MCSS, I18N.replace(NEW, ""), /en375 #acts 按鈕會折|en320 #acts 按鈕會縮/],
    ["新規則搬到 359px 那條前面", MCSS, I18N.replace(NEW, "").replace(OLD359, NEW + OLD359), /en320 #acts 按鈕會縮到比字窄/],
    ["拿掉 m.css 的 #acts 換列", MCSS.replace("#acts{flex-wrap:wrap;row-gap:2px}", ""), I18N, /zh320 #acts 放不下時不換列/],
    ["拿掉 m.css 擂台鈕 nowrap", MCSS.replace(".row.ar-row>.btn{white-space:nowrap}", ""), I18N, /en320 擂台鈕會折/],
    ["拿掉 m.css 擂台列換行", MCSS.replace(".row.ar-row{flex-wrap:wrap}", ""), I18N, /擂台列放不下時不換列/],
    ["英文整句拿掉 !important（蓋不過行內 flex:2）", MCSS, I18N.replace("flex-basis:100%!important", "flex-basis:100%"), /英文整句「回星槎」沒有自己一列/],
  ];
  for (const [nm, m, i, re] of cases) {
    assert.ok(m !== MCSS || i !== I18N, nm + "：改壞有套上");
    const e = bad(compute(m, i));
    assert.ok(e.some((x) => re.test(x)), nm + "：要被判出來，實際 " + JSON.stringify(e));
  }
});
