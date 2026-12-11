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
];

module.exports = { CASES, slice, fill, evalIn, cssLines };
