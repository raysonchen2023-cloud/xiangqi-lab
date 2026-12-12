// 象棋千秋：版面閘門（layout-gate.js）的案例——「標題＋旁段」同一列的地方
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
//
// 起因：開發者 12/11 定的版面規則（AGENTS.md「版面：字不能被擠折、截掉或疊住」），同類問題修到第 6 次（#301、#612、#617、#637、#653、#710）。
// 每個案例都從原始檔切出「真的樣板」和 CSS，只把 ${…} 換成範例值（或在沙盒子程序裡照原本的運算式算出來），所以原始檔的寫法改了，量的就是新寫法。
// 切不到（樣板改名、搬家）一律丟錯、寫明是哪個案例，layout-gate.js 收到就整體算失敗，不會默默略過。
// 範例值用玩家會看到的最長狀態（提示小字、鎖住說明、最大的數字）。
//
// 每個案例：
//   id      顯示用名稱（第一段是編號）
//   file    主要讀哪支原始檔（切不到時的錯誤訊息用）
//   wrap    "card"＝包在 .card 裡、"raw"＝直接放
//   lh      外層行高（照那個畫面實際的行高）
//   cw(w)   內容寬度（沒有就用 .pad 的 12px 內距）
//   row     列的選擇器；t 標題、s 旁段（t 可寫 "TEXT|.fx-t"：列裡直接的文字節點，有 .fx-t 時改量 .fx-t）
//   css(read)、html(read, lang, ev)   read(相對 source/ 的路徑) 讀原始檔；lang 是 zh／en；ev 是 layout-gate.js 的沙盒
//   （#714 後續：原始檔裡的程式——CR_LV、ZG_X、樣板運算式、i18nText——一律交給 ev 在子程序跑，這支不用 vm、不在主程序執行 PR 的程式；
//     ev.json(運算式) 回 JSON 值、ev.expr(運算式, lang, 變數) 回字串；還沒算出來時回預設值，layout-gate 會再跑一輪補上）
"use strict";

/* 從 s 裡切出 a 開頭、到 b（含）為止的片段；切不到就丟錯，錯誤訊息帶案例名稱 */
function slice(s, a, b, id) {
  const i = s.indexOf(a);
  if (i < 0) throw Error((id ? id + "：" : "") + "找不到開頭 " + a);
  const j = s.indexOf(b, i + a.length);
  if (j < 0) throw Error((id ? id + "：" : "") + "找不到結尾 " + b);
  return s.slice(i, j + b.length);
}

/* 把樣板的 ${…} 依序換掉（平衡括號、略過字串與巢狀樣板）。
   vals 是陣列＝依序換成範例值，個數要剛好對上（多或少都丟錯：樣板改了就要看一下案例）；
   vals 是函式＝vals(運算式原文, 第幾個) 的回傳值（在沙盒子程序裡照原本的運算式算） */
function fill(s, vals, id) {
  let out = "", i = 0, k = 0;
  while (i < s.length) {
    if (s[i] === "$" && s[i + 1] === "{") {
      let d = 1, j = i + 2, q = null;
      while (j < s.length && d) {
        const ch = s[j];
        if (q) {
          if (ch === "\\") { j += 2; continue }
          if (ch === q) q = null;
          else if (q === "`" && ch === "$" && s[j + 1] === "{") { let d2 = 1; j += 2; while (d2 && j < s.length) { if (s[j] === "{") d2++; else if (s[j] === "}") d2--; j++ } continue }   /* 巢狀樣板裡的 ${ 也要配對 */
        } else if (ch === '"' || ch === "'" || ch === "`") q = ch;
        else if (ch === "{") d++;
        else if (ch === "}") d--;
        j++;
      }
      if (d) throw Error(id + "：樣板的 ${ 沒有配對");
      const ex = s.slice(i + 2, j - 1);
      if (typeof vals === "function") out += vals(ex, k++);
      else { if (k >= vals.length) throw Error(id + "：範例值不夠，第 " + (k + 1) + " 個 ${" + ex + "}（樣板改了，請更新 layout-cases.js）"); out += vals[k++] }
      i = j;
    } else out += s[i++];
  }
  if (typeof vals !== "function" && k !== vals.length) throw Error(id + "：範例值太多（樣板只有 " + k + " 個 ${…}，給了 " + vals.length + " 個；樣板改了，請更新 layout-cases.js）");
  return out;
}

/* 照原本的運算式算（在沙盒子程序裡）：vars 只放 JSON 值（字串、數字、布林、物件、陣列），樣板會用到的 crEn、esc、crT 由沙盒自己定義 */
const evalIn = (ev, lang, vars, id) => (ex) => { try { return ev.expr(ex, lang, vars) } catch (e) { throw Error(id + "：樣板運算式算不出來 ${" + ex + "}：" + e.message) } };

/* 原始檔裡符合 re 的 CSS 行（不含 @media） */
const cssLines = (s, re, id) => { const L = s.split("\n").filter((l) => re.test(l) && !/@media/.test(l)); if (!L.length) throw Error(id + "：切不到 CSS " + re); return L.join("\n") };

const M = "xiangqi-db/m/";
const legendOf = (read, id) => { const s = read(M + "06c-cup.js"), a = s.indexOf("function cloudLegend"); if (a < 0) throw Error(id + "：找不到 function cloudLegend"); return slice(s.slice(a), "<span class=\"cloudleg", "</span>", id) };
const ICON = `<img class="ti eic" alt="" src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 10 10'%3E%3Ccircle cx='5' cy='5' r='5'/%3E%3C/svg%3E">`;
const SVG = '<svg viewBox="0 0 120 28" style="width:120px;height:28px;vertical-align:middle"></svg>';

/* 練功房選難度（07z5-cpuroom.js）：分組標題 h4 的 CSS 和三種列 */
const CR = M + "07z5-cpuroom.js";
const crCss = (read, id) => cssLines(read(CR), /^\.cr-pick/, id);
const crLv = (src, id, ev) => { const m = /^const CR_LV=(\[.*\]);$/m.exec(src); if (!m) throw Error(id + "：找不到 const CR_LV"); const v = ev.json(m[1]); if (v == null) return []; if (!Array.isArray(v)) throw Error(id + "：CR_LV 不是陣列"); return v };
const crWrap = (h) => `<div class="cr-pick">${h}</div>`;

/* ---------- 第 1 期（12/11 盤點計畫第 4 節）共用 ----------
   這一批全部只切字串、填範例值，不執行原始檔裡的任何程式（沒有 vm、沒有 eval／Function），所以 #717 把程式搬到沙盒子程序後也不用改。
   nofold：true＝量的是「標題／按鈕」，照 AGENTS.md 版面規則不准折；false＝可以換行的說明，只查超框、截字、溢出。
   （#743 起 layout-gate.js 的 judge 讀 nofold：nofold:true 的標題折行就算錯「不准折卻折行」；false 只記在 info。） */
/* 原始檔裡一定要有的片段（拿來當範例值或確認寫法沒變）；沒有就丟錯 */
const need = (s, sub, id) => { if (!s.includes(sub)) throw Error(id + "：原始檔找不到「" + sub.slice(0, 80) + "」（改了就要看一下案例）"); return sub };
/* 從 07i18n.js 讀一個翻譯鍵的英文（只用正則切字串、JSON.parse 解跳脫，不執行） */
const enKey = (read, key, id) => { const s = read(M + "07i18n.js"), m = new RegExp('"' + key.replace(/\./g, "\\.") + '":"((?:[^"\\\\]|\\\\.)*)"').exec(s);
  if (!m) throw Error(id + "：07i18n.js 找不到翻譯鍵 " + key); return JSON.parse('"' + m[1] + '"') };
/* 08b 的 cgT("鍵","中文") 預設字；lang=en 用 07i18n.js 的英文 */
const cgOf = (s, read, lang, key, id) => { const m = new RegExp('cgT\\("' + key.replace(/\./g, "\\.") + '","([^"]+)"').exec(s); if (!m) throw Error(id + "：找不到 cgT(\"" + key + "\")"); return lang === "en" ? enKey(read, key, id) : m[1] };
/* 從原始 CSS 取出跟案例有關的 @media (max-width／min-width:Npx){…} 區塊，原封不動帶進案例 CSS。
   #723 起每種寬度一個 iframe、寬度＝螢幕寬，@media 照實生效，不用再改寫成 @container。 */
function mqBlocks(css, re) {
  const out = []; let i = 0;
  while ((i = css.indexOf("@media", i)) >= 0) {
    const o = css.indexOf("{", i); if (o < 0) break;
    const cond = css.slice(i + 6, o).trim(); let d = 1, j = o + 1;
    while (j < css.length && d) { if (css[j] === "{") d++; else if (css[j] === "}") d--; j++ }
    const body = css.slice(o + 1, j - 1);
    if (/^\((max|min)-width:\s*\d+px\)$/.test(cond) && re.test(body)) out.push("@media " + cond + "{" + body + "}");
    i = j;
  }
  return out;
}
/* 07i18n.js 裡 I18N_CSS 的字串（一行一個 "…" 字面值）中，符合 re 的 @media 寫法 */
const i18nMq = (read, re) => read(M + "07i18n.js").split("\n").filter((l) => /^\s*"@media \(max-width/.test(l) && re.test(l))
  .flatMap((l) => [...l.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => JSON.parse('"' + m[1] + '"')));
const CG = M + "08b-cpugame.js", ST = M + "05-settings.js", DQ = M + "07dq-daily.js", CX = M + "07i-codex.js", SH = M + "02-shell.js";

const CASES = [
  { id: "1 練功房選難度 分組標題（難度）", file: CR, wrap: "raw", cw: (w) => w - 32, row: ".cr-sec>h4", t: ".cr-sec>h4>span", s: ".cr-sec>h4>small",
    css: (read) => crCss(read, "1 練功房選難度 分組標題（難度）"),
    html: (read, lang, ev) => {
      const id = "1 練功房選難度 分組標題（難度）", s = read(CR), tp = slice(s, '<div class="cr-sec${dim?" dim":""}"><h4>', "</h4>", id);
      /* 第 3 組起是「上一卷還沒贏過」的狀態，說明最長（玩家會看到的最長狀態） */
      return crWrap(crLv(s, id, ev).map(([a, z, nm, note], i) => fill(tp, evalIn(ev, lang, { a, z, nm, note, dim: i >= 2 }, id), id) + "</div>").join(""));
    } },
  { id: "2 練功房選難度 分組標題（掌櫃）", file: CR, wrap: "raw", cw: (w) => w - 32, row: ".cr-sec>h4", t: ".cr-sec>h4>span", s: ".cr-sec>h4>small",
    css: (read) => crCss(read, "2 練功房選難度 分組標題（掌櫃）"),
    html: (read, lang, ev) => {
      const id = "2 練功房選難度 分組標題（掌櫃）", s = read(CR), tp = slice(s, '<div class="cr-sec"><h4><span>${esc(OPT_ZG.name)}', "</h4>", id);
      const o = read(M + "07m3-opptalk.js"), nm = /const OPT_ZG=\{name:"([^"]+)"/.exec(o), zx = /^const ZG_X=(\{.*\});$/m.exec(o);
      if (!nm || !zx) throw Error(id + "：07m3-opptalk.js 找不到 OPT_ZG.name 或 const ZG_X");
      const zgx = ev.json("(" + zx[1] + ")");
      return crWrap(fill(tp, evalIn(ev, lang, { OPT_ZG: { name: nm[1] }, ZG_X: zgx == null ? {} : zgx }, id), id) + "</div>");
    } },
  { id: "3 練功房選難度 分組標題（棋風）", file: CR, wrap: "raw", cw: (w) => w - 32, row: ".cr-sec>h4", t: ".cr-sec>h4>span", s: ".cr-sec>h4>small",
    css: (read) => crCss(read, "3 練功房選難度 分組標題（棋風）"),
    html: (read, lang, ev) => {
      const id = "3 練功房選難度 分組標題（棋風）", tp = slice(read(CR), '<div class="cr-sec${on?"":" dim"}" id="crStySec"><h4>', "</h4>", id);
      return crWrap(fill(tp, evalIn(ev, lang, { on: true }, id), id) + "</div>");
    } },
  { id: "4 09b-preload 背景下載", file: M + "09b-preload.js", wrap: "card", lh: 1.9, row: ".row", t: ".row>span", s: ".row>b",
    html: (read) => { const id = "4 09b-preload 背景下載", s = read(M + "09b-preload.js"), tp = slice(slice(s, "function preStatRow", "\n", id), '<div class="row', "</b></div>", id);
      return ["常用的都下載好了；其他朝代、西市、觀星臺第一次去時才下載", "省流量中：還有 12 個檔暫停下載（約 30 MB）", "還有 12 個檔在背景下載（約 30 MB）", "全部下載好了"].map((x) => fill(tp, [x], id)).join("") } },
  { id: "5 04-stats 讀懂地圖列", file: M + "04-stats.js", wrap: "card", lh: 1.6, row: ".row", t: ".row>b", s: ".row>span",
    html: (read) => { const id = "5 04-stats 讀懂地圖列", s = read(M + "04-stats.js"), tp = slice(slice(s, "row=(ic,nm,N,unit,f,mine,verb,tip)=>", "</small></span></div>", id), '<div class="row', "</small></span></div>", id);
      return [["🏆", "特級大師對局"], ["🍵", "一盞茶殘局"], ["💎", "妙棋精選"]].map(([a, b]) => `<div style="margin:12px 0 4px">${fill(tp, [a, b, "100", "88", "100"], id)}</div>`).join("") } },
  { id: "6 04-stats 每月變化", file: M + "04-stats.js", wrap: "card", lh: 1.6, row: ".row", t: ".row>small", s: ".row>span",
    html: (read) => { const id = "6 04-stats 每月變化", s = read(M + "04-stats.js"), i = s.indexOf("📈 每月變化</small>");
      if (i < 0) throw Error(id + "：找不到「📈 每月變化</small>」");
      const tp = slice(s.slice(s.lastIndexOf("<div", i)), "<div", "</b></span></div>", id);
      return ["比上個月多 12 個百分點", "比 2025 年 11 月少 12 個百分點", "跟上個月一樣"].map((x) => fill(tp, [SVG, "var(--accent)", x], id)).join("") } },
  { id: "7 06c-cup 對陣表輪次", file: M + "06c-cup.js", wrap: "raw", row: ".sec-t", t: "TEXT|.fx-t", s: ".cloudleg",
    html: (read) => { const id = "7 06c-cup 對陣表輪次", s = read(M + "06c-cup.js"), tp = slice(slice(s, "h+=`<div class=\"sec-t", "\n", id), '<div class="sec-t', "</div>", id), L = legendOf(read, id);
      return [["兵卒過河", "十六強"], ["車馬爭先", "八強"], ["炮震中原", "準決賽"], ["九宮論劍", "決賽（紅黑各一盤）"], ["雙士爭輝", "季軍戰"]].map(([a, b]) => fill(tp, [a, b], id).replace("</div>", L + "</div>")).join("") } },
  { id: "8 06c-cup 千秋擂主碑", file: M + "06c-cup.js", wrap: "raw", row: ".sec-t", t: "TEXT|.fx-t", s: ".cloudleg",
    html: (read) => { const id = "8 06c-cup 千秋擂主碑", s = read(M + "06c-cup.js"), tp = slice(slice(s, "function hall(H)", "</div>`}", id), '<div class="sec-t', "</div>", id); return fill(tp, [legendOf(read, id)], id) } },
  { id: "9 02-shell 正在對戰", file: M + "02-shell.js", wrap: "raw", row: ".sec-t", t: "TEXT|.fx-t", s: ".cloudleg",
    html: (read) => { const id = "9 02-shell 正在對戰", s = read(M + "02-shell.js"), i = s.indexOf('data-sec="live">${ETIMG');
      if (i < 0) throw Error(id + "：找不到 data-sec=\"live\" 的大廳標題");
      const tp = s.slice(s.lastIndexOf("<div", i), s.indexOf("</div>", i) + 6);
      return ["12", "3", "128"].map((n) => fill(tp, [ICON, n, legendOf(read, id)], id)).join("") } },
  { id: "10 07i-codex 圖鑑標題", file: M + "07i-codex.js", wrap: "raw", row: ".cx-h", t: ".cx-h>b", s: ".cx-h>span",
    css: (read) => cssLines(read(M + "07i-codex.js"), /^(\.cx-|html\[lang=en\] \.cx-)/, "10 07i-codex 圖鑑標題"),
    html: (read) => { const id = "10 07i-codex 圖鑑標題", s = read(M + "07i-codex.js"), tp = slice(s, '<button class="cx-c', "</span></span>", id);
      return [["石桌往事・第一集", "已收 40／40 關"], ["紙譜新局・第二集", "🔒 第一集都過了才打開"], ["《雲河七星》章節", "已收 13／13 章"], ["朝代珍品", "已收 130／130 件"], ["修為", "Lv 100・登堂入室"], ["九九消寒圖", "已收 81／81 瓣"], ["秘境棋友", "已收 13／13 位"]]
        .map(([a, b]) => `<div style="margin-bottom:8px">${fill(tp, ["", "x", "📜", a, b], id)}</span></button></div>`).join("") } },
  { id: "11 07dq-daily 補玩紀錄", file: M + "07dq-daily.js", wrap: "card", row: ".dq-past>button", t: ".dq-past>button>span:first-child", s: ".dq-past>button>span.muted",
    css: (read) => cssLines(read(M + "07dq-daily.js"), /^\.dq-past/, "11 07dq-daily 補玩紀錄"),
    html: (read) => { const id = "11 07dq-daily 補玩紀錄", s = read(M + "07dq-daily.js"), tp = slice(s, '<button data-dqd="', "</span></button>", id);
      return `<div class="dq-past">${["👁 看了答案（補玩）", "✔ 解開", "補玩 ›"].map((r) => fill(tp, ["2026-12-10", "123", "12/10", "🍵", "一盞", r], id)).join("")}</div>` } },
  { id: "12 07bht-td 塵封天賦", file: M + "07bht-td.js", wrap: "raw", cw: (w) => Math.min(w - 48, 340) - 40, row: ".bt-dust", t: ".bt-dust>span", s: ".bt-dust>.btn",
    css: (read) => cssLines(read(M + "07bht-td.js"), /^\.bt-dust/, "12 07bht-td 塵封天賦"),
    html: (read) => { const id = "12 07bht-td 塵封天賦", s = read(M + "07bht-td.js"), tp = slice(s, '<div class="bt-dust">', "</button></div>", id);
      return fill(tp, ["1234", " ・<span>天賦</span> <b>12</b>／12"], id) } },

  /* ===== 第 1 期（12/11）：玩家每盤都會看到、風險最高的按鈕與標題 ===== */
  /* 13 結果視窗按鈕：08b resBtns 四種組合（快局、園子、從這步重下、掌門復盤）；主要鈕整排、wide 整排、次要三顆一排（m.css .modal.res .mb .btn.ghost：flex:1 1 auto、min-width:0、white-space:normal、text-wrap:balance，可以縮、可以折）；拆成三個：13（三顆長句，可以換行）、13c（其他主要鈕與 wide，不准折）、13b（次要三顆，不准折）；長句用 data-lg 標出來，只加屬性、不改樣子。
     按鈕的 class 照 00-util.js modal() 的寫法組；視窗本身 position:fixed 改成跟著版面走（只改定位，內距、寬度上限照原本） */
  { id: "13 08b 結果視窗按鈕（四種 resBtns）三顆長句", file: CG, wrap: "raw", cw: (w) => w, row: ".mb>.btn[data-lg]", t: "TEXT", nofold: false,   /* 看懂關鍵步、復盤關鍵步、去茶肆正式上桌（英文「Understand the key move of this game」354px、「Go to the Teahouse for rated play」），最長狀態整列寬也放不下，照規則可以換行 */
    css: () => RES_CSS, html: (read, lang) => resBtnsHtml(read, lang, "13 08b 結果視窗按鈕（四種 resBtns）三顆長句") },
  /* 13c 其他主要鈕與 wide（再來一局、換一位棋友、回門派、回驛站…）：現況每種寬度都一行，照規則不准折（12/12 #731 第三輪複審：wide 擠到 26% 折成 5 行原本不報） */
  { id: "13c 08b 結果視窗主要鈕與 wide（長句以外）", file: CG, wrap: "raw", cw: (w) => w, row: ".mb>.btn:not(.ghost):not([data-lg]),.mb>.btn.wide:not([data-lg])", t: "TEXT", nofold: true,
    css: () => RES_CSS, html: (read, lang) => resBtnsHtml(read, lang, "13c 08b 結果視窗主要鈕與 wide（長句以外）") },
  /* 13b 次要三顆（檢討、首頁、看看棋盤；.ghost 不是 wide）：一排擠三顆，字短，照規則不准折（12/12 #731 複審：原本跟長句同一案例 nofold:false，擠窄折了也不報） */
  { id: "13b 08b 結果視窗次要鈕（ghost 不是 wide）", file: CG, wrap: "raw", cw: (w) => w, row: ".mb>.btn.ghost:not(.wide)", t: "TEXT", nofold: true,
    css: () => RES_CSS, html: (read, lang) => resBtnsHtml(read, lang, "13b 08b 結果視窗次要鈕（ghost 不是 wide）") },
  /* 14 對局按鈕列：05-settings actionBar 的按鈕寫法＋08b 的按鈕清單；一般對局（寶物、悔棋（3）、新局、認輸、擺盤）和盲棋（悔棋、新局、認輸、偷看（3）） */
  { id: "14 05-settings 對局按鈕列 actionBar（含盲棋）", file: ST, wrap: "raw", cw: (w) => w, row: ".actions>button:not([hidden])", t: "TEXT", nofold: true,
    html: (read, lang) => {
      const id = "14 05-settings 對局按鈕列 actionBar（含盲棋）", sb = read(ST), s = read(CG);
      const inner = slice(slice(sb, "function actionBar(box,items)", "box.append(b)", id), "b.innerHTML=`", "`;", id).slice("b.innerHTML=`".length, -2);
      need(sb, 'if(pri)b.className="pri"', id);
      const def = slice(s, 'const acts=actionBar(v.querySelector("#acts"),[', "]]);", id);
      const items = [...def.matchAll(/\["(\w+)","([^"]+)",cgT\("([\w.]+)","([^"]+)"\)[^\]]*\]/g)].map((m) => ({ id: m[1], ic: m[2], key: m[3], zh: m[4], pri: /,true\]$/.test(m[0]) }));
      if (items.map((x) => x.id).join() !== "bag,undo,new,resign,review,setup,peek") throw Error(id + "：08b 的按鈕清單變了：" + items.map((x) => x.id).join());
      const lab = (x) => (lang === "en" ? enKey(read, x.key, id) : x.zh);
      /* 悔棋（剩幾張）、偷看（剩幾次）：照 08b 換字的寫法 */
      need(s, 'cgT("game.undoN","悔棋（"+undoLeft()+"）",{n:undoLeft()})', id);
      const undoN = lang === "en" ? enKey(read, "game.undoN", id).replace("{n}", "3") : "悔棋（3）";
      const peekL = slice(s, "acts.peek.innerHTML='", "'};", id); need(peekL, "偷看（'+Math.max(0,3-n)+'）", id);
      const btn = (x, label, hide) => `<button${x.pri ? ' class="pri"' : ""} data-act="${x.id}"${hide ? " hidden" : ""}>${fill(inner, [x.ic, label], id)}</button>`;
      const bar = (show, lb) => `<div class="actions" id="acts" style="margin-bottom:12px">${items.map((x) => btn(x, lb[x.id] || lab(x), !show.includes(x.id))).join("")}</div>`;
      return bar(["bag", "undo", "new", "resign", "setup"], { undo: undoN }) + bar(["undo", "new", "resign", "peek"], { peek: "偷看（3）" });
    } },
  /* 15 挑戰電腦頂欄的晉級賽／練功房分頁鈕（.cpu-seg 放在 #title 的位置）：頂欄樣板切自 m.html，右邊 🌳、🏠、🗺 三顆（挑戰電腦時實際的數量），返回鈕「走回雅間」 */
  { id: "15 08b 頂欄 .cpu-seg 晉級賽／練功房", file: CG, wrap: "raw", cw: (w) => w, row: ".cpu-seg>button", t: "TEXT", nofold: false,   /* 兩顆等寬分頁鈕，沒辦法移到下一行；#730 讓它放不下時換行（不截字）。暫時允許換行：英文 320～390「Practice room」現在會折兩行，等英文盤查 PR 把英文標籤縮短後改成 nofold:true（分頁鈕算按鈕，照規則不准折） */
    css: (read) => { const id = "15 08b 頂欄 .cpu-seg 晉級賽／練功房", re = /cpu-seg|#title|#back/;
      const mc = mqBlocks(read("xiangqi-db/m.css"), re), mi = mqBlocks(i18nMq(read, re).join("\n"), re);
      if (!mc.some((x) => /\.cpu-seg button/.test(x))) throw Error(id + "：m.css 找不到窄螢幕 .cpu-seg 的 @media 寫法");
      if (!mi.some((x) => /\.cpu-seg button/.test(x))) throw Error(id + "：07i18n.js 找不到英文窄螢幕 .cpu-seg 的 @media 寫法");
      const mq = [...mc, ...mi];
      return cssLines(read(M + "07z6-sitemap.js"), /^#topRight \.stm-btn/, id) + "\n" + mq.join("\n") },
    html: (read) => {
      const id = "15 08b 頂欄 .cpu-seg 晉級賽／練功房", s = read(CG), sm = read(M + "07z6-sitemap.js");
      const tb = slice(read("xiangqi-db/m.html"), '<div class="topbar" id="topbar">', "</span></div>", id);
      const seg = slice(s, 'seg.innerHTML=`', "`;", id).slice('seg.innerHTML=`'.length, -2);
      need(seg, '<button data-m="rank" role="tab">', id); need(s, 'b.innerHTML="<b>‹</b>走回雅間"', id); need(sm, 'b.className="ib stm-btn";', id);
      const st = slice(sm, 'b.innerHTML="<b aria-hidden=\\"true\\">', '</b>"', id).slice('b.innerHTML="'.length, -1).replace(/\\"/g, '"');
      return (tb.replace(need(tb, ' hidden><b>‹</b>返回</button>', id), '><b>‹</b>走回雅間</button>')
        .replace(need(tb, '<h1 id="title">象棋千秋</h1>', id), `<h1 id="title"><div class="cpu-seg" role="tablist">${seg.replace('<button data-m="rank" role="tab">', '<button data-m="rank" role="tab" class="on">')}</div></h1>`)
        .replace(need(tb, '<span id="topRight"></span>', id), `<span id="topRight"><button class="ib">🌳</button><button class="ib">🏠</button><button class="ib stm-btn">${st}</button></span>`));
    } },
  /* 16 對手列右邊的段位／難度晶片（.cpu-chip，b、small 都是 overflow-wrap:anywhere，b 加 text-wrap:balance；不是 nowrap）：玩家列切自 05-settings playerHTML、晶片切自 08b；晉級賽、練功房各一 */
  { id: "16 08b 對手列 .cpu-chip", file: CG, wrap: "raw", cw: (w) => w, row: ".cpu-chip>span>*", t: "TEXT", nofold: true,
    html: (read) => {
      const id = "16 08b 對手列 .cpu-chip", s = read(CG), sb = read(ST);
      const pl = slice(slice(sb, "function playerHTML(side,name,sub,clock)", "\n", id), 'return`<div class="av ${side}', "`}", id).slice("return`".length, -2);
      const chip = slice(s, '`<button class="cpu-chip', "</button>`", id).slice(1, -1);
      need(read(M + "00-util.js"), 'const rkTw=s=>String(s==null?"":s).replace(/^業(\\d)$/,"業餘$1級")', id);
      return [[" rk", "段位與開新局", "🏅 業餘9級", "1500 分"], ["", "換難度", "第 18 級", "業餘9級"]]
        .map((c) => `<div class="player" id="pTop">${fill(pl, ["b", "", "將", "", "幻影棋客", "🥇 晉級賽", ""], id)}${fill(chip, c, id)}</div>`).join("");
    } },
  /* 17 設定 →「⚙ 更多設定」九條開關列（快棋、預走、左撇子、純淨畫面、老闆鍵、震動回饋、高對比、色弱、專注棋盤）：標題 b 不准折；下面的灰字說明可以換行。
     ${…} 只有「原生版／網頁版」兩種字，取比較長的那一句（玩家會看到的最長狀態） */
  { id: "17 05-settings 設定開關列（九條）", file: ST, wrap: "raw", row: "label.row", t: "label.row>span>b", nofold: true,
    html: (read) => {
      const id = "17 05-settings 設定開關列（九條）", sb = read(ST);
      const seg = slice(sb, '<label class="row" style="justify-content:space-between;padding:8px 2px"><span><b>⚡ 快棋模式', '<div class="sec-t" data-i18n="set.moveFx">', id);
      const longest = (ex) => { const L = [...ex.matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((m) => m[1]).sort((a, b) => b.length - a.length); if (!L.length) throw Error(id + "：${" + ex + "} 裡沒有字串可以當範例值"); return L[0] };
      const rows = (seg.match(/<label class="row"[\s\S]*?<\/label>/g) || []).map((r) => fill(r, longest, id));
      if (rows.length < 9) throw Error(id + "：只切到 " + rows.length + " 條開關列（要 9 條）");
      const dt = need(sb, '<details class="card" style="padding:10px 12px;margin-top:14px"><summary style="font-weight:700;cursor:pointer" data-i18n="set.more">⚙ 更多設定</summary>', id);
      return dt.replace("<details ", "<details open ") + rows.join("") + "</details>";
    } },
  /* 18 設定 → 📱 換手機：舊手機產生碼／新手機輸入碼兩顆並排（nowrap、min-width:0） */
  { id: "18 05-settings 換手機轉移碼兩鈕", file: ST, wrap: "raw", row: ".row>.btn", t: "TEXT", nofold: true,
    html: (read) => slice(read(ST), '<div class="sec-t">📱 換手機</div><div class="card">', "</button></div></div>", "18 05-settings 換手機轉移碼兩鈕") },
  /* 19 首頁三張大卡（.hub3 .hubc）＋對戰、學習頁的長條（T()，只取全部是字面值的呼叫）：標題 .t 不准折（閘門量）；右邊的 .go 是 m.css:137 自己寫 nowrap（不是閘門量的）；副標 .s 可以換行（m.css .tile .s 是 text-wrap:balance、.hubc .s 是 white-space:normal!important）。
     .home 最寬 680、≥700 內距 16（m.css 的 @media；案例只帶 .tile 這幾條，容器寬度照螢幕寬換算） */
  { id: "19 03-home-quiz 首頁卡 hub3＋T() 長條", file: M + "03-home-quiz.js", wrap: "raw", cw: (w) => Math.min(w, 680) - (w >= 700 ? 32 : 24), row: ".tile", t: ".tile .t", nofold: true,   /* 不設 s：右邊「開始 ›」是 flex:none、nowrap，在橫排 flex 裡跟左邊文字塊垂直置中；英文 320 寬副標折成兩行時箭頭中線低於標題底，「放得下卻換行」會誤判。箭頭超出照樣由「列內容溢出」（scrollWidth）抓 */
    html: (read) => {
      const id = "19 03-home-quiz 首頁卡 hub3＋T() 長條", s = read(M + "03-home-quiz.js");
      const hub = slice(s, '<div class="hub3" aria-label="下棋與研究">', '</div><div class="hero strips">', id).slice(0, -'<div class="hero strips">'.length);
      const T = slice(s, "const T=(k,go,ic,t,id,s,x,cta)=>`", "`;", id).slice("const T=(k,go,ic,t,id,s,x,cta)=>`".length, -2);
      const calls = [...s.matchAll(/\bT\("(k\d)","([^"]*)","([^"]*)","([^"]*)","([^"]*)","([^"]*)"(?:,"([^"]*)","([^"]*)")?\)/g)];
      if (calls.length < 10) throw Error(id + "：T(...) 字面值呼叫只找到 " + calls.length + " 個");
      return hub + `<div class="hero strips" style="margin-top:12px">${calls.map(([, k, go, ic, t, i, sub, x, cta]) => fill(T, [k, x || "", go, ic, t, i ? ` id="${i}"` : "", sub, cta || "›"], id)).join("")}</div>`;
    } },
  /* 20 練功房「上一盤還沒下完」列（.cr-cont）：按鈕「繼續上一盤 ›」不准折（左邊說明可以換行，在 flex 裡不會跟按鈕疊）；卡片原本絕對定位在場景圖上（左右各 5%），這裡改成跟著版面走 */
  { id: "20 07z5-cpuroom 繼續上一盤 .cr-cont", file: CR, wrap: "raw", row: ".cr-cont>button", t: "TEXT", nofold: true,   /* 量按鈕自己的字（t 用元素會把按鈕內距算進高度，誤判折行） */
    css: (read) => cssLines(read(CR), /^\.cr-card/, "20 07z5-cpuroom 繼續上一盤 .cr-cont"),
    html: (read) => {
      const id = "20 07z5-cpuroom 繼續上一盤 .cr-cont", s = read(CR);
      const tp = slice(s, '<div class="cr-cont"><span>上一盤${lm}還沒下完</span>', "</div>", id); need(s, "`練功房第 ${CR_ST.level} 級`", id);
      return `<div class="cr-card" style="position:relative;left:auto;right:auto;top:auto;margin:0 5%"><p class="cr-one">第 18 級・宗師之境，你執紅方（先走）。</p>${["練功房第 18 級", "晉級賽"].map((x) => fill(tp, [x], id)).join("")}</div>`;
    } },
  /* 21 每日一題結果頁按鈕列（.cj-row）：分享成績／成績圖、再解一次（不改成績）／回一盞茶、去解今天的 #N */
  { id: "21 07dq-daily 每日一題按鈕列", file: DQ, wrap: "raw", cw: (w) => w, row: ".cj-row>.btn", t: "TEXT", nofold: true,
    css: (read) => cssLines(read(DQ), /^\.dq-/, "21 07dq-daily 每日一題按鈕列") + "\n" + cssLines(read(M + "07c-canju.js"), /^\.cj-wrap\{/, "21 07dq-daily 每日一題按鈕列"),
    html: (read) => {
      const id = "21 07dq-daily 每日一題按鈕列", s = read(DQ);
      const a = slice(s, "function dqBtnHTML(){return`", "`}", id).slice("function dqBtnHTML(){return`".length, -2);
      const b = slice(s, '<div class="cj-row"><button class="btn ghost" id="dqRe">', "</div>", id);
      const c = fill(slice(s, '<div class="cj-row"><button class="btn" id="dqT">', "</div>", id), ["1234"], id);
      return `<div class="cj-wrap"><div class="card">${a}${c}</div>${b}</div>`;
    } },
  /* 22 每日一題方格圖例（.dq-lg）：可以換行的說明，只查超框、截字 */
  { id: "22 07dq-daily 每日一題圖例", file: DQ, wrap: "raw", cw: (w) => w, row: ".cj-wrap>.card", t: "p.dq-lg", nofold: false,   /* 量段落本身（量文字節點會把行尾懸掛的全形空白「　」算成超出列） */
    css: (read) => cssLines(read(DQ), /^\.dq-/, "22 07dq-daily 每日一題圖例") + "\n" + cssLines(read(M + "07c-canju.js"), /^\.cj-wrap\{/, "22 07dq-daily 每日一題圖例"),
    html: (read) => {
      const id = "22 07dq-daily 每日一題圖例", s = read(DQ), tp = slice(s, '<p class="dq-lg">', "</p>", id);
      const E = /EMO:\{g:"([^"]+)",y:"([^"]+)",h:"([^"]+)",x:"([^"]+)"\}/.exec(s); if (!E) throw Error(id + "：找不到 DQ.EMO");
      return `<div class="cj-wrap"><div class="card">${fill(tp, E.slice(1, 5), id)}</div></div>`;
    } },
  /* 23 圖鑑卡片的狀態列 .cx-s 和說明 .cx-say（可以換行的說明）：名稱、說明切自 07i-codex 的卡片清單，狀態列照原始樣板填最大的數字。≥640 兩欄（07i-codex 的 @media） */
  { id: "23 07i-codex 圖鑑 .cx-s／.cx-say", file: CX, wrap: "raw", cw: (w) => (w >= 640 ? (w - 24 - 8) / 2 : w - 24), row: ".cx-b>div", t: "TEXT", nofold: false,
    css: (read) => cssLines(read(CX), /^(\.cx-|html\[lang=en\] \.cx-)/, "23 07i-codex 圖鑑 .cx-s／.cx-say"),
    html: (read) => {
      const id = "23 07i-codex 圖鑑 .cx-s／.cx-say", s = read(CX), tp = slice(s, '<button class="cx-c${f?" full":""}"', "›</span></button>", id);
      const card = (cid) => { const l = s.split("\n").find((x) => x.includes(`{id:"${cid}",`)); if (!l) throw Error(id + "：卡片清單找不到 " + cid);
        const m = /ic:"([^"]+)",nm:"([^"]+)",(?:lv:1,)?say:"([^"]+)"/.exec(l), st = /s:`([^`]*)`/.exec(l); if (!m || !st) throw Error(id + "：" + cid + " 切不到名稱、說明或狀態列");
        return { ic: m[1], nm: m[2], say: m[3], s: fill(st[1], (ex) => (/^jt\?/.test(ex) ? "・棋罐大師" : "216"), id) } };
      return ["items", "legend", "seal", "hist"].map((k) => { const c = card(k);
        return fill(tp, ["", k, c.ic, c.nm, "已收 216／216 關", '<span class="st-bar"><i style="width:100%"></i></span>', `<div class="cx-s">${c.s}</div>`, c.say], id) }).map((h) => `<div style="margin-bottom:8px">${h}</div>`).join("");
    } },
  /* 24 大廳對局卡第一行（.gc-l1 的 .gc-p：名字 b 是 min-width:0＋white-space:nowrap、沒有 ellipsis，可以縮卻不換行，名字太長會溢出；段位 small 是 flex:none＋nowrap）：假資料，兩人都在＋只剩一人兩種 */
  { id: "24 02-shell 大廳對局卡 .gc-l1", file: SH, wrap: "raw", row: ".gc-p", t: ".gc-p>b", s: ".gc-p>small", nofold: true,
    html: (read) => lobbyCards(read, "24 02-shell 大廳對局卡 .gc-l1") },
  /* 25 大廳對局卡第二行（.gc-l2）：右邊「👀 回去看」鈕不准折；左邊「⏱ 每方 30 分・👀 128 人在看 ›」可以換行 */
  { id: "25 02-shell 大廳對局卡 .gc-l2", file: SH, wrap: "raw", row: ".gc-l2>.pill", t: "TEXT", nofold: true,   /* 量按鈕自己的字（理由同 20）；左邊說明在 flex 裡可以換行 */
    html: (read) => lobbyCards(read, "25 02-shell 大廳對局卡 .gc-l2") },
];

/* 大廳對局卡（02-shell.js Lobby 的 card、pn 樣板）：假資料 */
/* 13、13b 共用：結果視窗四種 resBtns 組合（快局、園子、從這步重下、掌門復盤） */
const RES_CSS = "[data-case] .modal,[data-case] .modal .box{animation:none!important}";
function resBtnsHtml(read, lang, id) {
      const s = read(CG), u = read(M + "00-util.js"), lg = read(M + "07-legend.js");
      need(u, 'm.innerHTML=`<div class="box">${html}<div class="mb"></div></div>`', id);
      need(u, 'b.className="btn"+(ghost?" ghost":"")+(typeof ghost==="string"?" "+ghost:"")', id);
      const def = slice(s, "const resBtns=(main,back,noRev,back2)=>[", "]];", id);
      for (const p of ["...(main?[main]:[])", '...(back?[[back[0],back[1],"wide"]]:[])', '...(back2?[[back2[0],back2[1],"wide"]]:[])', "...(noRev?[]:[[cgT(\"res.review\""]) need(def, p, id);
      const gk = [...def.matchAll(/cgT\("(res\.\w+)","([^"]+)"\)/g)].map((m) => m[1]);
      if (gk.join() !== "res.review,res.home,res.viewBoard") throw Error(id + "：resBtns 的次要鈕不是「檢討、首頁、看看棋盤」：" + gk.join());
      const cls = (g) => "btn" + (g ? " ghost" : "") + (typeof g === "string" ? " " + g : "");
      const L = (k) => cgOf(s, read, lang, k, id);
      const res = (main, back, noRev, back2) => [main && [main], back && [back, "wide"], back2 && [back2, "wide"], ...(noRev ? [] : [[L(gk[0]), true]]), [L(gk[1]), true], [L(gk[2]), true]].filter(Boolean);
      need(s, '["♟ "+nx[0],nx[1]]', id); need(s, '"⚔ 去"+QKH+"正式上桌"', id); need(s, 'hbHubN():"茶肆"', id);
      const park = [need(s, '["🔄 換一位棋友"', id), need(s, '["⚔ 再下一盤（同一位）"', id)].map((x) => x.slice(2, -1));
      need(lg, '["‹ 回"+(jRetName(r)||"門派")', id);
      const t1 = [need(s, '["🧠 練一題同樣的棋理 ›"', id), need(s, '["♟ 再下一盤快速對局"', id), need(s, '["‹ 回到剛才那一步"', id)].map((x) => x.slice(2, -1));
      need(s, '"再挑戰這一關 ›":"再下一盤 ›"', id); need(lg, '"inn:")?"驛站"', id);
      const combos = [
        res(L("res.keyMove"), "♟ " + L("res.again"), false, "⚔ 去茶肆正式上桌"),          /* 快局：看懂關鍵步／再來一局／去茶肆正式上桌 */
        res(park[0], park[1], false, "‹ 回門派"),                                         /* 園子：換一位棋友／再下一盤（同一位）／回門派 */
        res(t1[0], t1[1], true, t1[2]),                                                    /* 從這步重下：沒有檢討鈕（次要兩顆） */
        res(L("res.keyMoveZm"), "再挑戰這一關 ›", false, "‹ 回驛站"),                     /* 十派掌門沒贏：復盤關鍵步 */
      ];
      const LONG = new Set([L("res.keyMove"), L("res.keyMoveZm"), "⚔ 去茶肆正式上桌"]);   /* 13 量這三顆（data-lg），13c 量其他主要鈕與 wide */
      return combos.map((B) => `<div class="modal res" style="position:relative;inset:auto;z-index:auto;background:none"><div class="box"><div class="em">💪</div><h2>這盤輸了</h2><div class="mb">${B.map(([t, g]) => `<button class="${cls(g)}"${LONG.has(t) ? ' data-lg="1"' : ""}>${t}</button>`).join("")}</div></div></div>`).join("");
}

function lobbyCards(read, id) {
  const s = read(SH), cup = read(M + "06c-cup.js");
  const pn = slice(s, "pn=p=>`", "`,anyBot", id).slice("pn=p=>`".length, -"`,anyBot".length);
  const card = slice(s, 'return `<div class="card" style="margin-bottom:8px${watching', "</button></div></div>`", id).slice("return `".length, -1);
  const vs = need(s, "'<span class=\"gc-vs\">對</span>'", id).slice(1, -1), one = need(s, "'<span class=\"gc-vs\">對 （暫時不在大廳）</span>'", id).slice(1, -1);
  const badge = need(cup, "' <span title=\"本週擂主\" style=\"font-size:13px\">🏆</span>'", id).slice(1, -1);
  const tc = fill(need(s, "`⏱ 每方 ${+tc} 分・`", id).slice(1, -1), ["30"], id);
  const ww = fill(slice(s, '`<button class="gc-w" data-ws="${esc(g)}">', "</button>`", id).slice(1, -1), ["g1", "128"], id);
  const P = (n, r, b) => fill(pn, ["u1", n, b ? badge : "", r], id);
  return [fill(card, [";border:2px solid var(--accent2)", P("千秋棋院試棋人・石桌棋話", "入門3", true) + vs + P("雲河星槎掌舵人", "業9"), "", tc, ww, "g1", "回去看"], id),
    fill(card, ["", P("東海釣叟・觀星臺常客", "專1-1"), one, tc, "還沒有人在看", "g2", "觀看"], id)].join("");
}

module.exports = { CASES, slice, fill, evalIn, cssLines };
