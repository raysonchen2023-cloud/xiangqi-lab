#!/usr/bin/env node
// 象棋千秋：版面閘門——「標題＋旁段」同一列的地方，逐寬度、中英文量，標題被擠折、超框、重疊就紅燈
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
//
// 起因：開發者 12/11 定的版面規則（AGENTS.md「版面：字不能被擠折、截掉或疊住」的「自動把關」），同類問題修到第 6 次。
// 做法（12/11 盤查 9 處、練功房 .cr-pick 用過、量過可靠的那一套）：
//   ・案例在 layout-cases.js：從原始檔切出真的樣板和 CSS，${…} 換成範例值；載入真的 source/xiangqi-db/m.css；
//     英文頁載 07i18n.js 的 I18N_CSS，字串用 App 自己的 i18nText 翻（data-noi18n 的元素照 App 的規矩不翻）。
//   ・每個案例放進固定寬度的容器（不靠 --window-size），寬度 320、375、390、430、466（iPhone Duo 外螢幕）、768、1180；語言 zh、en。
//   ・無頭 Chrome --dump-dom 開頁，頁面裡量完把原始數字寫進 <pre id="out">；判定在 node 這邊做（judge，自我測試直接測）。
//   ・判定：標題放得下一行卻被擠成兩行以上（行數＞1，或高度＞1.3 倍單行高）、標題或旁段超出列或外框、標題跟旁段重疊、
//     列 scrollWidth＞clientWidth、列裡的字被 overflow 或 ellipsis 截掉、標題或旁段跑出外層 overflow 容器的可視範圍、上下超框、旁段放得下卻換行。標題本身就比外框寬（英文長字）另外記，不算錯。
//   ・金絲雀：每次同時量一份故意壞掉的樣本（練功房分組標題換回 #710 之前的舊寫法、硬塞一行會超框的列、疊在標題上的旁段、用 ellipsis 截掉的標題、外層 overflow 切掉的列、line-clamp 截掉的旁段），
//     每一份都要被判出對應的錯；判不出來＝閘門瞎了，整體結束代碼 2。
// 用法：node layout-gate.js [--root <倉庫根>] [--chrome <路徑>] [--json out.json] [--i18n-ext <英文外掛字典 data/i18n-en.json>]
//   --i18n-ext：英文外掛字典（正本 xiangqi-db/i18n-en.json，只放 CDN）。給了才量得到外掛字典才有的英文；讀不到、不是物件、併 0 筆都不算過（2）
//   Chrome 找的順序：--chrome、環境變數 CHROME_BIN、PATH 裡的 google-chrome、google-chrome-stable、chromium、chromium-browser、
//   macOS 的 /Applications/Google Chrome.app/Contents/MacOS/Google Chrome。找不到不算過（結束代碼 2）。
// 結束代碼：0 全過；1 有版面錯；2 工具本身出錯（找不到 Chrome、案例切不到、Chrome 沒跑完、少了結果、金絲雀沒被判錯）
// 量測用的 html 放系統暫存資料夾（os.tmpdir），跑完刪掉，不寫進倉庫。
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), vm = require("vm"), cp = require("child_process"), crypto = require("crypto");
const { CASES } = require("./layout-cases.js");

/* 466＝iPhone Duo 外螢幕（12/11 在 Duo 模擬器合起來實量 App 的 innerWidth 466、高 678，dpr 3；#714 審查要求補上） */
const WIDTHS = [320, 375, 390, 430, 466, 768, 1180];
/* 12/11 第 1 期實量發現：7 種寬度原本並排在同一頁、Chrome 視窗固定 1400 寬，m.css 的 @media (min-width:700px) 在 320 也套用、
   (max-width:359px) 永遠不套用，量到的不是手機的版面。改成每種寬度各開一次 Chrome，視窗用真的裝置尺寸（CSS px）：
   iPhone SE 320×568、iPhone 8 375×667、iPhone 15 390×844、iPhone 15 Pro Max 430×932、iPhone Duo 外螢幕 466×678（模擬器實量）、
   iPad 直 768×1024、iPad 橫 1180×820。量測腳本回報頁面實際的寬度，跟要量的寬度不同就不算（回 2） */
const VIEWPORTS = { 320: 568, 375: 667, 390: 844, 430: 932, 466: 678, 768: 1024, 1180: 820 };
const LANGS = ["zh", "en"];
const TOL = 0.5;          /* 邊界容許的次像素誤差 */
const WRAP_H = 1.3;       /* 標題高度超過單行高的 1.3 倍＝折行（AGENTS.md 版面規則：高度 ≤ 1.3 倍行高） */
const CHROME_NAMES = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser"];
const CHROME_MAC = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

/* ---------- 找 Chrome ---------- */
/* o：{ arg, env, platform, exists(p), pathDirs }，都可注入（自我測試用） */
function findChrome(o = {}) {
  const env = o.env || process.env, platform = o.platform || process.platform;
  const exists = o.exists || ((p) => { try { return fs.statSync(p).isFile() } catch (e) { return false } });
  if (o.arg) return exists(o.arg) ? o.arg : null;   /* 指定了就只認它：路徑錯了要失敗，不能默默換一支 */
  if (env.CHROME_BIN) return exists(env.CHROME_BIN) ? env.CHROME_BIN : null;
  const dirs = o.pathDirs || String(env.PATH || "").split(path.delimiter).filter(Boolean);
  for (const n of CHROME_NAMES) for (const d of dirs) { const p = path.join(d, n); if (exists(p)) return p }
  if (platform === "darwin" && exists(CHROME_MAC)) return CHROME_MAC;
  return null;
}

/* ---------- 沙盒：原始檔裡的程式一律在子程序跑（#714 後續，iMac Claude 1 審查） ----------
   為什麼：原本在主程序用 vm 跑 07i18n.js 的 PURE 段、練功房的 CR_LV／ZG_X／樣板運算式，context 裡放了主程序的 console、函式；
   PR 只要在 07i18n.js 寫 console.log.constructor("return process")() 就拿到 process，把結束代碼改成 0（實測：印 91 列錯、回 0）。
   vm 不是安全邊界，所以改成：主程序只把「要算什麼」交給子程序（node layout-gate.js --sandbox），收回字串或 JSON 值，
   主程序自己不執行任何一行 PR 的程式。子程序就算被逃出去，也只碰得到子程序自己；它回的值本來就是 PR 的內容（翻譯、樣板的值）。
   子程序被殺、逾時、回的格式不對、結果數量對不上，一律丟錯（＝案例切不到，結束代碼 2），不會當通過。 */
const SB_TIMEOUT = 60000;
/* 子程序那一邊：stdin 讀 { pure, cssExpr, tasks, nonce }，stdout 寫 @@SB-nonce@@[結果…]@@SB-nonce@@ */
function sandboxMain(req) {
  const ctx = vm.createContext(Object.create(null));   /* 不放任何主程序的物件 */
  const run = (code) => vm.runInContext(code, ctx, { timeout: 5000 });
  let i18nErr = null;
  try { run(String(req.pure) + "\n;globalThis.__T=(typeof i18nText===\"function\")?i18nText:null;") } catch (e) { i18nErr = "07i18n.js 的 PURE 段跑不起來：" + (e && e.message) }
  /* 12/12 英文外掛字典（--i18n-ext）：照 App 自己的 i18nExtMerge 併進去（PURE 段裡的同一支函式），回報併了幾筆 */
  let extN = null;
  if (req.ext != null && !i18nErr) {
    try { extN = Number(run("i18nExtMerge(JSON.parse(" + JSON.stringify(JSON.stringify(req.ext)) + "))")) } catch (e) { i18nErr = "英文外掛字典併不進去：" + (e && e.message) }
  }
  run('globalThis.__help=function(lang){return{crEn:function(){return lang==="en"},esc:function(x){return String(x)},crT:function(x){if(lang!=="en"||!globalThis.__T)return x;var r=globalThis.__T(x);return r==null?x:r}}};');
  const J = (v) => JSON.stringify(v);
  return (req.tasks || []).map((t) => {
    try {
      if (t.k === "T") { if (i18nErr) throw Error(i18nErr); return { v: run("(function(s){var r=globalThis.__T?globalThis.__T(s):null;return r==null?null:String(r)})(" + J(String(t.s)) + ")") } }
      if (t.k === "extN") { if (i18nErr) throw Error(i18nErr); return { v: extN } }
      /* #750 第九輪複審：句型要照 App 的方式數（i18nCore 會先去掉前後圖示、照分隔符號切段再逐段套 pat，整格比對會漏）。
         在這個沙盒（沒併外掛字典）裡，每條句型單獨用 App 的 i18nExtMerge 併進去，逐格用閘門同一套 T（整句 i18nText，翻不出照「・（）／ 空白」拆段）翻，
         跟沒併時比，數有幾種格子被換掉；數完把 I18N_PATX、I18N_EXN 清回去再換下一條 */
      if (t.k === "patN") { if (i18nErr) throw Error(i18nErr);
        return { v: JSON.parse(run("(function(P,C){var T=function(s){var r=globalThis.__T(s);if(r!=null)return r;return s.split(/([・（）()／ ]+)/).map(function(p){if(!p||/[・（）()／ ]/.test(p))return p;var q=globalThis.__T(p);return q==null?p:q}).join('')};" +
          "var base=C.map(T),out=[];for(var i=0;i<P.length;i++){I18N_PATX.length=0;I18N_EXN=0;I18N_CACHE.clear();var ok=i18nExtMerge({pat:[P[i]]});var n=0;if(ok)for(var j=0;j<C.length;j++)if(T(C[j])!==base[j])n++;out.push(n)}" +
          "I18N_PATX.length=0;I18N_EXN=0;I18N_CACHE.clear();return JSON.stringify(out)})(" + J(t.pats) + "," + J(t.cells) + ")")) } }
      if (t.k === "css") return { v: String(run("[" + String(req.cssExpr) + "].join(\"\\n\")")) };
      if (t.k === "json") return { v: JSON.parse(run("JSON.stringify(" + String(t.ex) + ")") || "null") };
      if (t.k === "expr") { const vars = t.vars || {}, names = Object.keys(vars).filter((n) => /^[A-Za-z_$][\w$]*$/.test(n));
        return { v: String(run("(function(){var __h=globalThis.__help(" + J(String(t.lang)) + "),crEn=__h.crEn,esc=__h.esc,crT=__h.crT;var __v=JSON.parse(" + J(J(vars)) + ");" +
          names.map((n) => "var " + n + "=__v[" + J(n) + "];").join("") + "return String((" + String(t.ex) + "))})()")) } }
      throw Error("看不懂的工作 " + t.k);
    } catch (e) { return { err: String(e && e.message || e) } }
  });
}
/* 主程序這一邊：開子程序跑一批工作，回結果陣列（只接受 JSON） */
function sandboxRunner(o = {}) {
  const spawn = o.spawnSync || cp.spawnSync;
  return (req) => {
    const nonce = crypto.randomBytes(12).toString("hex");
    const r = spawn(process.execPath, [__filename, "--sandbox"], { input: JSON.stringify({ ...req, nonce }), encoding: "utf8", timeout: o.timeout || SB_TIMEOUT, maxBuffer: 1 << 26,
      env: { PATH: process.env.PATH || "" }, stdio: ["pipe", "pipe", "pipe"] });
    if (r.error) throw Error("沙盒子程序沒跑完：" + r.error.message);
    if (r.status !== 0) throw Error("沙盒子程序結束代碼 " + r.status + (r.signal ? "（訊號 " + r.signal + "）" : "") + "：" + String(r.stderr || "").split("\n")[0]);
    const m = new RegExp("@@SB-" + nonce + "@@([\\s\\S]*?)@@SB-" + nonce + "@@").exec(String(r.stdout || ""));
    if (!m) throw Error("沙盒子程序沒有回結果");
    const res = JSON.parse(m[1]);
    if (!Array.isArray(res) || res.length !== req.tasks.length) throw Error("沙盒回的結果數量不對（要 " + req.tasks.length + " 個）");
    return res;
  };
}
/* 查表：算過的直接回（值只收字串／null／JSON），沒算過的記下來、先回預設值；flush() 把記下來的一次交給子程序 */
function makeEval(run, src, ext) {
  const memo = new Map(), pending = new Map();
  const get = (task, dflt, fix) => { const k = JSON.stringify(task);
    if (memo.has(k)) { const r = memo.get(k); if (r.err) throw Error(r.err); return fix(r.v) }
    pending.set(k, task); return dflt };
  const str = (v) => (typeof v === "string" ? v : String(v == null ? "" : v));
  return {
    one: (s) => get({ k: "T", s: String(s) }, null, (v) => (typeof v === "string" ? v : null)),
    css: () => get({ k: "css" }, "", str),
    json: (ex) => get({ k: "json", ex: String(ex) }, null, (v) => v),
    expr: (ex, lang, vars) => get({ k: "expr", ex: String(ex), lang: String(lang), vars: JSON.parse(JSON.stringify(vars || {})) }, "", str),
    extN: () => get({ k: "extN" }, null, (v) => (v == null ? null : Number(v))),
    pendingCount: () => pending.size,
    flush() {
      if (!pending.size) return false;
      const keys = [...pending.keys()], tasks = [...pending.values()]; pending.clear();
      const res = run(ext != null ? { pure: src.pure, cssExpr: src.cssExpr, tasks, ext } : { pure: src.pure, cssExpr: src.cssExpr, tasks });
      keys.forEach((k, i) => { const r = res[i]; memo.set(k, r && typeof r === "object" && r.err != null ? { err: String(r.err) } : { v: r && typeof r === "object" ? r.v : undefined }) });
      return true;
    },
  };
}
/* 英文：從 07i18n.js 切出 PURE 段和 I18N_CSS 的陣列內容（只切字串，不執行）；整段翻不到就照「・（）／ 空白」拆開逐段翻（App 的 DOM 翻譯也是逐段找得到的就換） */
function i18nSrc(read) {
  const src = read("xiangqi-db/m/07i18n.js");
  const a = src.indexOf("#I18N-PURE-BEGIN"), b = src.indexOf("/* #I18N-PURE-END */");
  if (a < 0 || b < 0) throw Error("07i18n.js 找不到 #I18N-PURE-BEGIN／#I18N-PURE-END，英文翻不了");
  const c0 = src.indexOf("const I18N_CSS=["), c1 = c0 < 0 ? -1 : src.indexOf('].join("\\n");', c0);
  if (c0 < 0 || c1 < 0) throw Error("07i18n.js 找不到 const I18N_CSS");
  return { pure: src.slice(src.indexOf("\n", a) + 1, b), cssExpr: src.slice(c0 + "const I18N_CSS=[".length, c1) };
}
function i18nOf(ev) {
  const one = ev.one;
  const T = (s) => { const m = /^(\s*)([\s\S]*?)(\s*)$/.exec(s); if (!m[2]) return s; let r = one(m[2]);
    if (r == null) r = m[2].split(/([・（）()／ ]+)/).map((p) => /[・（）()／ ]/.test(p) || !p ? p : (one(p) ?? p)).join(""); return m[1] + r + m[3] };
  return { T, one, css: ev.css() };
}
/* 英文頁：文字節點用 T 翻，但直接在 data-noi18n 元素裡的不翻（App 自己已經給了英文） */
/* #750 第六輪複審：App 把翻譯當純文字顯示（textContent），這裡也要跳脫 < > &，不然字典寫 <span hidden> 就能把長字藏起來、閘門量不到。
   沒翻的原樣留著（原文裡的 &amp; 這類實體不動） */
/* #750 第七輪複審：補 1～6 字的短探針，限長度的句型（^[一-龥]{1,6}$）也要探得到 */
const EXT_PAT_MAX = 6;   /* 一條句型最多能中幾種沒翻的中文格子（#750 第八輪：正式字典最多 3） */
const EXT_PROBES = ["這是一句閘門自己編的探針句子", "探針：甲乙丙丁戊己庚辛", "不存在的中文句子，的了嗎呢", "囗", "甲乙", "丙丁戊", "探針句子", "閘門探針甲", "探針甲乙丙丁"];
const escText = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const toEn = (html, T) => html.replace(/(<[^>]*>)([^<>]+)(?=<)/g, (m, tag, txt) => { if (/\bdata-noi18n\b/.test(tag)) return m; const r = T(txt); return tag + (r === txt ? txt : escText(r)) });

/* ---------- 頁面裡跑的量測（只量原始數字，不判定） ---------- */
function MEASURE(N) {
  function lineTops(node) { const r = document.createRange(); r.selectNodeContents(node); const tops = []; for (const q of r.getClientRects()) { if (q.width < 1) continue; if (!tops.some((t) => Math.abs(t - q.top) < q.height * 0.5)) tops.push(q.top) } return tops.length }
  function box(node) { if (node.nodeType === 1) return node.getBoundingClientRect(); const r = document.createRange(); r.selectNodeContents(node); return r.getBoundingClientRect() }
  function one(node) { const c = document.createElement("span"); c.style.cssText = "position:absolute;visibility:hidden;white-space:nowrap;width:auto;max-width:none";
    if (node.nodeType === 1) { const k = node.cloneNode(true); k.style.whiteSpace = "nowrap"; c.style.font = getComputedStyle(node).font; c.append(...k.childNodes) } else c.textContent = node.textContent;
    node.parentNode.appendChild(c); const b = c.getBoundingClientRect(); c.remove(); return { w: b.width, h: b.height } }
  const R4 = (b) => b && { l: b.left, r: b.right, t: b.top, b: b.bottom };
  function pickT(row, sel) { for (const s of sel.split("|")) { if (s === "TEXT") { if (row.querySelector(".fx-t")) continue; for (const n of row.childNodes) if (n.nodeType === 3 && n.textContent.trim()) return n } else { const e = row.querySelector(s); if (e) return e } } return null }
  window.addEventListener("load", () => setTimeout(() => {
    const out = [];
    document.querySelectorAll("section[data-case]").forEach((sec) => {
      const base = { c: sec.dataset.case, w: +sec.dataset.w, nofold: sec.dataset.nofold === "1", lang: document.documentElement.dataset.lang, vw: document.documentElement.clientWidth, vh: window.innerHeight };
      const rows = sec.querySelectorAll(sec.dataset.row);
      if (!rows.length) { out.push({ ...base, ri: -1, noRow: true }); return }
      const bx = sec.querySelector("[data-box]").firstElementChild.getBoundingClientRect();
      rows.forEach((row, ri) => {
        const cs = getComputedStyle(row), rr = row.getBoundingClientRect(), pl = parseFloat(cs.paddingLeft) || 0, pr = parseFloat(cs.paddingRight) || 0;
        const t = pickT(row, sec.dataset.t), s = row.querySelector(sec.dataset.s);
        const m = { ...base, ri, inner: rr.width - pl - pr, row: R4(rr), rowPadR: pr, box: R4(bx), scrollW: row.scrollWidth, clientW: row.clientWidth, gap: parseFloat(cs.columnGap) || 0 };
        /* 截字：列裡的元素把溢出藏起來（overflow 不是 visible，或 text-overflow:ellipsis），內容又比框寬或高 → 玩家看不到被截的字 */
        const clip = [];
        for (const e of row.querySelectorAll("*")) { const ec = getComputedStyle(e); if (ec.display === "none") continue;
          const hid = ec.overflowX !== "visible" || ec.overflowY !== "visible" || ec.textOverflow === "ellipsis";
          if (hid && (e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) clip.push({ text: e.textContent.trim().slice(0, 40), sw: e.scrollWidth, cw: e.clientWidth, sh: e.scrollHeight, ch: e.clientHeight }) }
        m.clip = clip;
        if (!t) { out.push({ ...m, noT: true }); return }
        const o = one(t), tb = box(t);
        Object.assign(m, { tText: t.textContent.trim().slice(0, 40), tLines: lineTops(t), tOneW: o.w, tOneH: o.h, t: R4(tb) });
        if (s) { const so = one(s), sb = s.getBoundingClientRect(); let other = 0, nOther = 0;
          /* 列裡其他東西（例如大廳標題前的圖示）也算進一行寬 */
          for (const k of row.children) { if (k === s || k === t || k.contains(t) || getComputedStyle(k).position === "absolute") continue; other += k.getBoundingClientRect().width; nOther++ }
          Object.assign(m, { sText: s.textContent.trim().slice(0, 40), sLines: lineTops(s), sOneW: so.w, s: R4(sb), other, nOther }) }
        /* 外層把字切掉（#714 第 3 輪）：從標題、旁段往上走到 [data-box]（列本身也算），overflow 不是 visible 的祖先，
           都拿它的可視範圍（扣掉邊框）比一次；標題或旁段有一邊跑出去＝被外層切掉 */
        const anc = [], dbox = sec.querySelector("[data-box]");
        for (const [nm, node, txt] of [["標題", t, m.tText], ["旁段", s, m.sText]]) { if (!node) continue;
          const ib = box(node); let e = node.nodeType === 1 ? node.parentElement : node.parentNode;
          while (e) { const ec = getComputedStyle(e);
            if (ec.overflowX !== "visible" || ec.overflowY !== "visible") { const r = e.getBoundingClientRect(), bl = parseFloat(ec.borderLeftWidth) || 0, bt = parseFloat(ec.borderTopWidth) || 0;
              const v = { l: r.left + bl, t: r.top + bt, r: r.left + bl + e.clientWidth, b: r.top + bt + e.clientHeight };
              if (ib.left < v.l - 0.5 || ib.right > v.r + 0.5 || ib.top < v.t - 0.5 || ib.bottom > v.b + 0.5) anc.push({ who: nm, text: txt, tag: (e.tagName + "." + (e.className || "")).slice(0, 40), item: R4(ib), view: v }) }
            if (e === dbox) break; e = e.parentElement } }
        m.anc = anc;
        out.push(m);
      });
    });
    document.getElementById("out").textContent = "@@LAYOUT-" + N + "@@" + JSON.stringify(out) + "@@END-" + N + "@@";
  }, 400));
}

/* ---------- 判定（node 這邊，自我測試直接測） ---------- */
const ov = (a, b) => !(a.r <= b.l + TOL || b.r <= a.l + TOL || a.b <= b.t + TOL || b.b <= a.t + TOL);
const NEED_TOL = 4;
function judge(m) {
  const issues = [], info = [];
  if (m.noRow) return { issues: ["找不到列（樣板或選擇器對不上）"], info };
  if (m.noT) return { issues: ["找不到標題（樣板或選擇器對不上）"], info };
  /* 行數：文字行頂數，或高度超過單行高 1.3 倍，取大的 */
  const tH = m.t.b - m.t.t, tl = Math.max(m.tLines, m.tOneH > 0 && tH > m.tOneH * WRAP_H ? 2 : 1);
  if (tl > 1) {
    /* 12/12：「放得下」用一行寬 ≤ 列內寬判斷，不加 TOL。兩個數都是 getBoundingClientRect 的小數像素（不是 clientWidth 整數），
       一行寬 218.2、列內寬 218 時瀏覽器換行是對的；原本 inner＋TOL 會把 (inner, inner+0.5] 這 0.5px 的「真的放不下」判成放得下還折行（帶英文外掛字典實跑：圖鑑 en 320、每月變化 en 430 各 1 列）。
       標題、旁段兩處同一個標準；nofold 的標題在這 0.5px 裡照樣由下面的「不准折卻折行」判錯 */
    if (m.tOneW <= m.inner) issues.push(`標題折行（${tl} 行）：${m.tText}，一行寬 ${m.tOneW.toFixed(0)}、列內寬 ${m.inner.toFixed(0)}`);
    /* 12/12 #731 審查：案例標了 nofold（標題、按鈕，照 AGENTS.md 版面規則不准折）時，按鈕自己當列、被旁邊擠窄而折行也算錯；
       沒標 nofold 的（可以換行的說明、長句按鈕）照舊只記在 info */
    else if (m.nofold) issues.push(`不准折卻折行（${tl} 行）：${m.tText}，一行寬 ${m.tOneW.toFixed(0)}、列內寬 ${m.inner.toFixed(0)}`);
    else info.push(`標題本身比列寬，只能換行（${tl} 行，${m.tOneW.toFixed(0)}＞${m.inner.toFixed(0)}）`);
  }
  for (const [nm, b, txt] of [["標題", m.t, m.tText], ["旁段", m.s, m.sText]]) {
    if (!b) continue;
    if (b.r > m.box.r + TOL || b.l < m.box.l - TOL) issues.push(`超出外框：${nm}「${txt}」右緣 ${b.r.toFixed(1)}／外框 ${m.box.r.toFixed(1)}`);
    if (b.b > m.box.b + TOL || b.t < m.box.t - TOL) issues.push(`超出外框（上下）：${nm}「${txt}」${b.t.toFixed(1)}～${b.b.toFixed(1)}／外框 ${m.box.t.toFixed(1)}～${m.box.b.toFixed(1)}`);
    if (b.r > m.row.r + TOL) issues.push(`超出列：${nm}「${txt}」`);
  }
  if (m.s) {
    if (ov(m.t, m.s)) issues.push(`標題跟旁段重疊：「${m.tText}」／「${m.sText}」`);
    const same = Math.abs(m.s.t - m.t.t) < (tH / Math.max(1, tl)) * 0.8 || m.s.t < m.t.b - 2;
    const sw = m.sLines === 1 ? Math.max(m.s.r - m.s.l, m.sOneW) : m.sOneW, need = m.tOneW + sw + m.gap * (1 + m.nOther) + m.other;
    if (same) info.push("旁段同一行、" + (Math.abs(m.s.r - (m.row.r - m.rowPadR)) < 1.5 ? "靠右" : "不靠右"));
    else info.push("旁段換行");
    /* NEED_TOL：「需要」是標題、旁段各自量的寬度加間距算出來的，少算了行內空白與小數點捨入；12/11 CI（Noto CJK）一盞茶 375 寬算出需要 296、列寬 297，
       瀏覽器實際放不下而換行，是估算誤差不是版面錯。只在差 4px 以上（明顯放得下）才算錯；旁段換到下一行本身不違反 AGENTS.md 版面規則。 */
    if (!same && need <= m.inner - NEED_TOL && tl === 1) issues.push(`放得下一行卻換行：需要 ${need.toFixed(0)}、列內寬 ${m.inner.toFixed(0)}`);
    if (m.sLines > 1 && sw <= m.inner && !same) issues.push("旁段自己一行放得下還折行");   /* 標準同上面標題（不加 TOL） */
  }
  if (m.scrollW > m.clientW + 1) issues.push(`列內容溢出：scrollWidth ${m.scrollW}＞clientWidth ${m.clientW}`);
  /* 12/11 #714 複審：h4>span 改 overflow:hidden＋text-overflow:ellipsis，「宗師之境」被截成「…」，原本判不出來 */
  for (const a of m.anc || []) issues.push(`字被外層切掉：${a.who}「${a.text}」在 ${a.tag} 的可視範圍外（項目 ${a.item.l.toFixed(0)},${a.item.t.toFixed(0)}～${a.item.r.toFixed(0)},${a.item.b.toFixed(0)}／可視 ${a.view.l.toFixed(0)},${a.view.t.toFixed(0)}～${a.view.r.toFixed(0)},${a.view.b.toFixed(0)}）`);
  for (const c of m.clip || []) issues.push(`字被截掉：「${c.text}」內容 ${c.sw}×${c.sh}、框 ${c.cw}×${c.ch}（overflow 藏起來或 ellipsis）`);
  return { issues, info };
}

/* ---------- 組頁 ---------- */
const escAttr = (s) => String(s).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");
function sectionHtml(c, inner, w) {
  const wrap = c.wrap === "card" ? `<div class="card" style="line-height:${c.lh || 1.5}">${inner}</div>` : `<div style="line-height:${c.lh || 1.5}">${inner}</div>`;
  return `<section data-case="${escAttr(c.id)}" data-w="${w}" data-row="${escAttr(c.row)}" data-t="${escAttr(c.t)}" data-s="${escAttr(c.s)}" data-nofold="${c.nofold ? 1 : 0}" style="width:${w}px;border-top:1px solid #c00">` +
    `<div class="pad" data-box${c.cw ? ` style="padding:0;width:${c.cw(w)}px"` : ""}>${wrap}</div></section>\n`;
}
/* 頁面裡只有帶 nonce 的量測腳本能跑（CSP 放在 <head> 第一個）：PR 的樣板、翻譯字串就算夾了 <script>、onerror，也跑不起來、改不了量測結果；
   結果的開頭結尾記號也帶同一個 nonce（每次執行隨機產生，PR 的內容事先不知道），頁面裡寫死的假結果對不上 */
function pageHtml({ lang, mcss, i18nCss, css, body, kind, nonce }) {
  if (!/^[0-9a-f]{16,}$/.test(String(nonce || ""))) throw Error("pageHtml 要 nonce");
  return `<!doctype html><html lang="${lang === "en" ? "en" : "zh-Hant"}" data-lang="${lang}" data-page="${kind}"><head><meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'"><meta charset="utf-8"><style>${mcss}</style><style>${lang === "en" ? i18nCss : ""}</style><style>${css}</style>` +
    `<style>html,body{height:auto!important;overflow:visible!important;margin:0!important;padding:0!important}::-webkit-scrollbar{display:none}</style></head><body>${body}<pre id="out"></pre><script nonce="${nonce}">(${MEASURE.toString()})(${JSON.stringify(nonce)})</script></body></html>`;
}

/* 12/11：無頭 Chrome 的視窗最窄 500、高度也不等於可視範圍，--window-size 量不出 320 的手機。
   改成外層頁放一個 iframe（srcdoc，寬高照裝置），量測頁在 iframe 裡排版：iframe 有自己的可視範圍，@media 照它的寬高算。
   srcdoc 跟外層同源、沿用外層的 CSP，裡面只有帶 nonce 的量測腳本能跑；外層腳本（同一個 nonce）等 iframe 寫出結果，抄到外層的 #out 給 --dump-dom 讀 */
function framePage(inner, w, h, nonce) {
  if (!/^[0-9a-f]{16,}$/.test(String(nonce || ""))) throw Error("framePage 要 nonce");
  if (!(w > 0 && h > 0)) throw Error("framePage 要寬高");
  const copy = function (N) {
    const t0 = Date.now(), tick = () => {
      let d = null; try { d = document.getElementById("xqf").contentDocument } catch (e) { d = null }
      const o = d && d.getElementById("out"), s = o ? o.textContent : "";
      if (s.indexOf("@@END-" + N + "@@") >= 0) { document.getElementById("out").textContent = s; return }
      if (Date.now() - t0 < 4000) setTimeout(tick, 50);
    };
    tick();
  };
  return `<!doctype html><html><head><meta http-equiv="Content-Security-Policy" content="script-src 'nonce-${nonce}'"><meta charset="utf-8"><style>html,body{margin:0;padding:0}iframe{border:0;display:block}</style></head><body>` +
    `<iframe id="xqf" width="${w}" height="${h}" srcdoc="${escAttr(inner)}"></iframe><pre id="out"></pre><script nonce="${nonce}">(${copy.toString()})(${JSON.stringify(nonce)})</script></body></html>`;
}

/* 金絲雀：故意壞掉的樣本，每一份都要被判出 expect 裡的錯 */
const CR_OLD_H4 = ".cr-pick .cr-sec h4{margin:0 0 6px;font-size:15px;display:flex;justify-content:space-between;gap:6px}.cr-pick .cr-sec h4 small{font-weight:400;color:var(--muted);font-size:13px}";
const CANARY = [
  { id: "金絲雀A 練功房分組標題舊寫法（#710 之前：space-between、沒有 nowrap／wrap）", expect: /^標題折行/, base: "1 練功房選難度 分組標題（難度）",
    /* 原始檔的分組標題 CSS 行（.cr-pick .cr-sec h4 開頭）整行換成舊寫法；一行都換不到就丟錯（金絲雀做不出來不能算數） */
    css: (realCss) => { const L = realCss.split("\n"), i = L.findIndex((l) => l.startsWith(".cr-pick .cr-sec h4{")); if (i < 0) throw Error("練功房 CSS 找不到「.cr-pick .cr-sec h4{」開頭的那一行");
      return L.filter((l, k) => k === i || !l.startsWith(".cr-pick .cr-sec h4")).map((l) => (l === L[i] ? CR_OLD_H4 : l)).join("\n") } },
  { id: "金絲雀B 硬塞一行、旁段 nowrap 超出外框", expect: /^(超出外框|超出列|列內容溢出)/, row: ".lgc-b", t: ".lgc-b>b", s: ".lgc-b>span",
    html: '<div class="lgc-b" style="display:flex;justify-content:space-between;gap:6px"><b style="white-space:nowrap">背景下載</b><span style="white-space:nowrap">常用的都下載好了；其他朝代、西市、觀星臺第一次去時才下載，全部下載好了</span></div>' },
  { id: "金絲雀C 旁段絕對定位疊在標題上", expect: /^標題跟旁段重疊/, row: ".lgc-c", t: ".lgc-c>b", s: ".lgc-c>span",
    html: '<div class="lgc-c" style="position:relative;display:flex;gap:6px"><b style="white-space:nowrap">千秋擂主碑</b><span style="position:absolute;left:8px;top:0;white-space:nowrap">雲端・本機</span></div>' },
  { id: "金絲雀D 標題用 ellipsis 截掉（#714 複審）", expect: /^字被截掉/, row: ".lgc-d", t: ".lgc-d>b", s: ".lgc-d>span",
    html: '<div class="lgc-d" style="display:flex;gap:6px"><b style="flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">宗師之境・千秋擂主碑・背景下載</b><span style="flex:none;white-space:nowrap">常用的都下載好了，其他第一次去時才下載</span></div>' },
  { id: "金絲雀E 外層 overflow:hidden＋固定高度把列切掉（#714 第 3 輪）", expect: /^字被外層切掉/, row: ".lgc-e>div", t: ".lgc-e>div>b", s: ".lgc-e>div>span",
    html: '<div class="lgc-e" style="overflow:hidden;height:30px"><div style="display:flex;flex-wrap:wrap;gap:2px 6px"><b style="flex:none;white-space:nowrap">千秋擂主碑</b><span>雲端・本機</span></div><div style="display:flex;flex-wrap:wrap;gap:2px 6px"><b style="flex:none;white-space:nowrap">背景下載</b><span>常用的都下載好了</span></div></div>' },
  { id: "金絲雀F 旁段 line-clamp 一行截掉（#714 第 3 輪）", expect: /^字被截掉/, row: ".lgc-f", t: ".lgc-f>b", s: ".lgc-f>span",
    html: '<div class="lgc-f" style="display:flex;flex-wrap:wrap;gap:2px 6px"><b style="flex:none;white-space:nowrap">背景下載</b><span style="min-width:0;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:1;overflow:hidden">常用的都下載好了；其他朝代、西市、觀星臺第一次去時才下載，全部下載好了就不再提醒，也可以在設定裡關掉背景下載</span></div>' },
  /* 12/11 每種寬度各一頁（iframe 照裝置寬高）之後，加兩個只在某種寬度才壞的樣本：證明 @media 真的照那種裝置套用。
     onlyW＝只有這幾種寬度要被判錯，其他寬度一個錯都不能有（寬度並排在 1400 寬同一頁時，G 一個都判不出來、H 每種寬度都判錯） */
  { id: "金絲雀G 只有 320 套用的 @media (max-width:359px) 讓旁段不換行超框", expect: /^(超出外框|超出列|列內容溢出)/, onlyW: [320], row: ".lgc-g", t: ".lgc-g>b", s: ".lgc-g>span",
    html: '<style>@media (max-width:359px){.lgc-g>span{white-space:nowrap}}</style><div class="lgc-g" style="display:flex;flex-wrap:wrap;gap:2px 6px"><b style="flex:none;white-space:nowrap">背景下載</b><span style="min-width:0">常用的都下載好了；其他朝代、西市、觀星臺第一次去時才下載，全部約一百二十 MB，建議連上 Wi-Fi 再下載</span></div>' },
  { id: "金絲雀H 只有 iPad 橫向套用的 @media (orientation:landscape) and (min-width:900px) 讓旁段疊到標題上", expect: /^標題跟旁段重疊/, onlyW: [1180], row: ".lgc-h", t: ".lgc-h>b", s: ".lgc-h>span",
    html: '<style>.lgc-h{position:relative}@media (orientation:landscape) and (min-width:900px){.lgc-h>span{position:absolute;left:0;top:0}}</style><div class="lgc-h" style="display:flex;flex-wrap:wrap;gap:2px 6px"><b style="flex:none;white-space:nowrap">背景下載</b><span style="min-width:0">常用的都下載好了</span></div>' },
  /* 12/12 #743 審查：nofold 的按鈕自己當列、被擠到比字窄而折行（#731 案例 15 挑戰電腦分頁鈕的形狀）。
     沒有 nofold 這個判斷時只記 info，閘門判不出來＝瞎了 */
  { id: "金絲雀I 不准折的分頁鈕被擠窄折行（nofold）", expect: /^不准折卻折行/, nofold: true, row: ".lgc-i>button", t: "TEXT",
    html: '<div class="lgc-i" style="display:flex;width:100px;gap:2px"><button style="flex:1;min-width:0;padding:2px 4px;font-size:14px;white-space:normal">🥇 晉級賽</button><button style="flex:1;min-width:0;padding:2px 4px;font-size:14px;white-space:normal">📚 練功房</button></div>' },
];

/* 讀原始檔：rel 相對 source/（倉庫是 <root>/source；run-tests 的暫存配置是 tools/../..） */
const reader = (srcDir) => (rel) => fs.readFileSync(path.join(srcDir, rel), "utf8");

/* 組出全部頁面：回傳 { pages:[{kind,lang,html,expect:[[case,w]...]}], cutErrors:[] } */
/* 沙盒要來回幾輪：每輪把還沒算的一次交給子程序，算完再組一次；正常 3 輪內收斂（CR_LV → 樣板運算式 → 翻譯） */
const SB_ROUNDS = 8;
function buildPages(read, o = {}) {
  let mcss, src;
  try { mcss = read("xiangqi-db/m.css") } catch (e) { return { pages: [], cutErrors: ["讀不到 xiangqi-db/m.css：" + e.message] } }
  try { src = i18nSrc(read) } catch (e) { return { pages: [], cutErrors: ["英文：" + e.message] } }
  const ev = makeEval(o.sandbox || sandboxRunner(), src, o.ext), nonce = o.nonce || crypto.randomBytes(16).toString("hex");
  for (let round = 0; round < SB_ROUNDS; round++) {
    const r = buildOnce(read, mcss, ev, nonce);
    const extN = o.ext != null ? ev.extN() : null;
    let more;
    try { more = ev.flush() } catch (e) { return { pages: [], cutErrors: ["沙盒：" + e.message] } }
    if (!more) return { ...r, nonce, extN };
  }
  return { pages: [], cutErrors: ["沙盒來回 " + SB_ROUNDS + " 輪還有沒算完的（原始檔的運算式一直產生新的翻譯？）"] };
}
function buildOnce(read, mcss, ev, nonce) {
  const cutErrors = [], pages = [];
  let i18n;
  try { i18n = i18nOf(ev) } catch (e) { cutErrors.push("英文：" + e.message); return { pages, cutErrors } }
  const built = {};
  for (const c of CASES) {
    try {
      const css = c.css ? c.css(read) : "";
      const zh = c.html(read, "zh", ev), en = toEn(c.html(read, "en", ev), i18n.T);
      if (!zh || !en) throw Error(c.id + "：切出來是空的");
      built[c.id] = { c, css, html: { zh, en } };
    } catch (e) { cutErrors.push(`案例切不到「${c.id}」（${c.file}）：${e.message}`) }
  }
  if (cutErrors.length) return { pages, cutErrors };
  for (const lang of LANGS) {
    let css = "";
    for (const id in built) css += built[id].css + "\n";
    for (const w of WIDTHS) {
      let body = "";
      const expect = [];
      for (const id in built) { body += sectionHtml(built[id].c, built[id].html[lang], w); expect.push([id, w]) }
      const html = pageHtml({ lang, mcss, i18nCss: i18n.css, css, body, kind: "cases", nonce });
      pages.push({ kind: "cases", lang, w, html, frame: framePage(html, w, VIEWPORTS[w], nonce), expect });
    }
  }
  /* 金絲雀頁：繁中、每個寬度各一頁；A 用真的練功房樣板配舊 CSS */
  let css = "";
  const ks = [];
  for (const k of CANARY) {
    let c, inner;
    if (k.base) { const b = built[k.base]; c = { ...b.c, id: k.id }; inner = b.html.zh; try { css += k.css(b.css) + "\n" } catch (e) { cutErrors.push(k.id + "：" + e.message); continue } }
    else { c = { id: k.id, wrap: "raw", row: k.row, t: k.t, s: k.s, nofold: k.nofold }; inner = k.html }
    ks.push([c, inner]);
  }
  if (cutErrors.length) return { pages: [], cutErrors };
  for (const w of WIDTHS) {
    let body = "";
    const expect = [];
    for (const [c, inner] of ks) { body += sectionHtml(c, inner, w); expect.push([c.id, w]) }
    const html = pageHtml({ lang: "zh", mcss, i18nCss: "", css, body, kind: "canary", nonce });
    pages.push({ kind: "canary", lang: "zh", w, html, frame: framePage(html, w, VIEWPORTS[w], nonce), expect });
  }
  return { pages, cutErrors };
}

const unesc = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
/* 從 --dump-dom 的輸出取回量測結果；取不到回 null */
function parseDom(dom, nonce) {
  if (!/^[0-9a-f]{16,}$/.test(String(nonce || ""))) return null;
  const d = String(dom || ""), A = "@@LAYOUT-" + nonce + "@@", B = "@@END-" + nonce + "@@", i = d.indexOf(A), j = i < 0 ? -1 : d.indexOf(B, i);
  if (i < 0 || j < 0 || d.indexOf(A, i + 1) >= 0) return null;   /* 一份頁面只能有一段結果 */
  const m = [null, d.slice(i + A.length, j)];
  try { return JSON.parse(unesc(m[1])) } catch (e) { return null }
}

/* 真的開 Chrome：回傳 --dump-dom 的輸出 */
function chromeLauncher(chrome, profile) {
  return (file, size) => cp.execFileSync(chrome, ["--headless=new", "--hide-scrollbars", "--disable-gpu", "--no-first-run", "--no-default-browser-check", ...(process.platform === "linux" ? ["--no-sandbox"] : []),
    "--user-data-dir=" + profile, "--allow-file-access-from-files", "--virtual-time-budget=5000", "--window-size=1400,1400", "--dump-dom", "file://" + file],
  { encoding: "utf8", maxBuffer: 1 << 28, timeout: 120000, stdio: ["ignore", "pipe", "ignore"] });
}

/* 金絲雀有沒有瞎（純函式）：rows＝這個金絲雀量到的每一列。一列都沒判出要的錯＝瞎；
   有 onlyW 的：onlyW 的每一種寬度都要判出要的錯，其他寬度不能有任何錯（判在錯的寬度＝@media 套錯了） */
function canaryBlind(k, rows) {
  const hit = (x) => x.issues.some((i) => k.expect.test(i));
  if (!rows.some(hit)) return true;
  if (!k.onlyW) return false;
  for (const w of k.onlyW) if (!rows.some((x) => x.m.w === w && hit(x))) return true;
  return rows.some((x) => !k.onlyW.includes(x.m.w) && x.issues.length > 0);
}

/* 主流程：o = { root, chrome, json, env, platform, pathDirs, exists, launch, log }；回傳結束代碼 */
function run(o = {}) {
  const log = o.log || ((s) => console.log(s));
  const srcDir = o.root ? path.join(path.resolve(o.root), "source") : path.resolve(__dirname, "..", "..");
  let launch = o.launch;
  if (!launch) {
    const chrome = findChrome({ arg: o.chrome, env: o.env, platform: o.platform, pathDirs: o.pathDirs, exists: o.exists });
    if (!chrome) { log("✘ 找不到 Chrome（照順序找過：--chrome、CHROME_BIN、" + CHROME_NAMES.join("、") + "、" + CHROME_MAC + "）。版面沒有量，不算過。"); return 2 }
    log("Chrome：" + chrome);
    /* 12/11 CI 第一次實跑：ubuntu 沒有中文字型時，中文用替代字形排，寬度跟手機（蘋方、Noto CJK）不同，金絲雀只判出 1 列（iMac 6 列）。
       Linux 上一定要有中文字型（fc-list :lang=zh），沒有就不量、不算過；CI 先裝 fonts-noto-cjk。macOS 內建蘋方，不用查。 */
    if ((o.platform || process.platform) === "linux") {
      let fams = "";
      try { fams = (o.fcList || (() => cp.execFileSync("fc-list", [":lang=zh", "family"], { encoding: "utf8" })))() } catch (e) { fams = "" }
      fams = String(fams).split("\n").map((x) => x.trim()).filter(Boolean);
      if (!fams.length) { log("✘ 這台 Linux 沒有中文字型（fc-list :lang=zh 是空的）：中文寬度跟手機不同，量了也不準。先裝 fonts-noto-cjk。版面沒有量，不算過。"); return 2 }
      log("中文字型：" + fams.slice(0, 3).join("；"));
    }
    launch = (file, tmp, size) => chromeLauncher(chrome, path.join(tmp, "profile"))(file, size);
  }
  /* 12/12 英文外掛字典（data/i18n-en.json，正本 xiangqi-db/i18n-en.json 只放 CDN、公開倉庫沒有）：
     首頁三張大卡、結果視窗按鈕、收藏頁等很多英文字只在外掛字典裡；沒給的話英文頁留中文，量到的寬度偏小。
     --i18n-ext <檔> 給了就照 App 的 i18nExtMerge 併進去；檔案讀不到、不是 JSON、一筆都沒併進去都不算過（2）。沒給照舊量，但明白寫出來 */
  let ext = null;
  if (o.i18nExt != null) {   /* 有沒有帶參數看 != null，空字串也算帶了（readFileSync("") 會失敗→2） */
    try { ext = JSON.parse(fs.readFileSync(path.resolve(o.i18nExt), "utf8")) } catch (e) { log("✘ 英文外掛字典讀不到或不是 JSON：" + o.i18nExt + "（" + (e && e.message || e) + "）。版面沒有量，不算過。"); return 2 }
  }
  /* 12/12 #750 審查：檔案內容是 null、數字、字串、陣列也是「帶了參數卻沒有字典」，一律不算過（不能變成「沒給字典」照舊量） */
  if (o.i18nExt != null && (ext === null || typeof ext !== "object" || Array.isArray(ext))) { log("✘ 英文外掛字典 " + o.i18nExt + " 不是物件（內容是 " + (ext === null ? "null" : Array.isArray(ext) ? "陣列" : typeof ext) + "）。版面沒有量，不算過。"); return 2 }
  /* #750 第三輪複審：en 要是普通物件、pat 要是陣列。{"en":"str"}、{"en":[…]} 會被 Object.keys 拆成一個個字元或元素，算成「併進 N 筆」 */
  if (o.i18nExt != null) {
    const isObj = (v) => v !== null && typeof v === "object" && !Array.isArray(v);
    if ("en" in ext && !isObj(ext.en)) { log("✘ 英文外掛字典 " + o.i18nExt + " 的 en 不是物件（" + (Array.isArray(ext.en) ? "陣列" : ext.en === null ? "null" : typeof ext.en) + "）。版面沒有量，不算過。"); return 2 }
    if ("pat" in ext && !Array.isArray(ext.pat)) { log("✘ 英文外掛字典 " + o.i18nExt + " 的 pat 不是陣列（" + (ext.pat === null ? "null" : typeof ext.pat) + "）。版面沒有量，不算過。"); return 2 }
    /* #750 第四輪複審：逐項查。en 的值不是字串會被 App 默默丟掉；pat 元素不是 [字串, 字串, 字串?] 時 new RegExp(undefined) 變成 /(?:)/，
       英文頁冒出 "undefined" 還判全過。所以 en 每個值都要是字串，pat 每項都要是陣列、[0][1] 是字串、[2] 沒給或是字串、[0] 編得成 RegExp */
    /* #750 第五輪複審：空字串也擋（換上去等於把字拿掉） */
    const badEn = isObj(ext.en) ? Object.keys(ext.en).filter((k) => typeof ext.en[k] !== "string" || ext.en[k] === "") : [];
    if (badEn.length) { log("✘ 英文外掛字典 " + o.i18nExt + " 的 en 有 " + badEn.length + " 個值不是字串或是空字串（例如「" + badEn[0] + "」）。版面沒有量，不算過。"); return 2 }
    const patBad = (p) => {
      if (!Array.isArray(p)) return "不是陣列";
      if (typeof p[0] !== "string" || typeof p[1] !== "string") return "[0]、[1] 要是字串";
      if (p[2] !== undefined && typeof p[2] !== "string") return "[2] 要是字串或不給";
      let re;
      try { re = new RegExp(p[0]) } catch (e) { return "[0] 不是合法的正規式（" + (e && e.message) + "）" }
      /* #750 第五輪複審：會匹配空字串的句型（""、"(?:)"、"a*"、"$"）每一格都會中，整格換成樣板，閘門卻照樣量；正式字典沒有這種句型 */
      if (re.test("")) return "[0] 會匹配空字串（每一格都會被換掉）";
      /* #750 第六輪複審：[\s\S]、.、「的」這種句型不中空字串，卻會把整頁格子都換掉。拿幾句介面不會有的中文去探，中了就擋（正式字典 0 條會中） */
      for (const probe of EXT_PROBES) if (re.test(probe)) return "[0] 連探針句「" + probe + "」都會中（太寬，整頁格子都會被換掉）";
      return "";
    };
    const pats = Array.isArray(ext.pat) ? ext.pat : [];
    for (let i = 0; i < pats.length; i++) { const why = patBad(pats[i]); if (why) { log("✘ 英文外掛字典 " + o.i18nExt + " 的 pat 第 " + (i + 1) + " 項格式不對：" + why + "。版面沒有量，不算過。"); return 2 } }
  }
  const rd = o.read || reader(srcDir);
  const { pages, cutErrors, nonce, extN } = buildPages(rd, { sandbox: o.sandbox, ext });
  if (o.i18nExt != null && !cutErrors.length) {
    if (!(extN > 0)) { log("✘ 英文外掛字典 " + o.i18nExt + " 一筆都沒有併進去（格式不對？要有 en 或 pat）。版面沒有量，不算過。"); return 2 }
    /* #750 第五輪複審：extN 是 App 自己數的，__proto__、案例裡沒有的字、永遠不中的句型都算「有併」。
       用同一個 nonce 另建一份沒給字典的頁，英文案例頁至少要有一頁不一樣，才算字典真的有作用 */
    const base = buildPages(rd, { sandbox: o.sandbox, nonce });
    const enOf = (ps) => ps.filter((p) => p.kind === "cases" && p.lang === "en").map((p) => p.html);
    const a = enOf(base.pages), b = enOf(pages);
    if (base.cutErrors.length || a.length !== b.length) { log("✘ 英文外掛字典 " + o.i18nExt + "：沒給字典的對照頁建不起來，比不出字典有沒有作用。版面沒有量，不算過。"); return 2 }
    const diff = b.filter((h, i) => h !== a[i]).length;
    /* #750 第六輪複審：逐個文字節點比。原本有中文、給了字典後變成空的（樣板 ""、"$1" 配空群組、en 值只有空白／零寬／全形空白）＝字被拿掉，不算過 */
    const textsOf = (h) => [...h.replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, "").matchAll(/>([^<>]*)</g)].map((x) => x[1]);
    /* #750 第七輪複審：不用列舉空白字元（會漏 LRM、軟連字號、U+034F、U+2061～2064），換完沒有任何字母、數字、標點、符號就算空 */
    /* #750 第八輪複審：先去掉 Default_Ignorable（Hangul 填充字 U+3164 這類屬於 \p{Lo}，看不見卻算字母） */
    const BLANK = { test: (t) => !/[\p{L}\p{N}\p{P}\p{S}]/u.test(t.replace(/\p{Default_Ignorable_Code_Point}/gu, "")) };
    /* #750 第八輪複審：固定探針一定繞得過（^.{15,}$、否定前瞻），改成直接數：拿沒給字典時英文頁還留著的中文格子，逐條算每個句型中幾格。
       正式字典單條最多中 3 格，繞過的寫法中 9～66 格；超過 EXT_PAT_MAX 格就不算過 */
    const cells = [...new Set(a.flatMap((h) => textsOf(h).map((t) => t.trim()).filter((t) => /[\u4e00-\u9fff]/.test(t))))];
    const xp = Array.isArray(ext.pat) ? ext.pat : [];
    let pn;
    /* 每條約 15 毫秒（真字典 2481 條約 40 秒）：每 150 條一個工作（沙盒每段程式 5 秒上限），這一次子程序放寬到 180 秒 */
    try { const src0 = i18nSrc(rd), tasks = [];
      for (let i = 0; i < xp.length; i += 150) tasks.push({ k: "patN", pats: xp.slice(i, i + 150), cells });
      const res = tasks.length ? (o.sandbox || sandboxRunner({ timeout: 180000 }))({ pure: src0.pure, cssExpr: src0.cssExpr, tasks }) : [];
      const bad = res.find((r) => !r || r.err != null || !Array.isArray(r.v));
      pn = bad ? { err: bad && bad.err != null ? bad.err : "格式不對" } : { v: res.flatMap((r) => r.v) } } catch (e) { pn = { err: String(e && e.message) } }
    if (!pn || pn.err != null || !Array.isArray(pn.v) || pn.v.length !== xp.length) { log("✘ 英文外掛字典 " + o.i18nExt + "：照 App 的方式數句型中幾格時出錯（" + String(pn && pn.err || "結果數量不對") + "）。版面沒有量，不算過。"); return 2 }
    if (xp.length) log("英文外掛字典的句型：照 App 的方式（去前後圖示、切段）逐條單獨數，" + xp.length + " 條裡每條最多換掉 " + Math.max(0, ...pn.v) + " 種沒翻的中文格子（上限 " + EXT_PAT_MAX + "）");
    for (let i = 0; i < xp.length; i++) {
      const n = pn.v[i];
      if (n > EXT_PAT_MAX) { log("✘ 英文外掛字典 " + o.i18nExt + " 的 pat 第 " + (i + 1) + " 項太寬：沒翻的中文格子 " + cells.length + " 種裡中了 " + n + " 種（上限 " + EXT_PAT_MAX + "），整片格子都會被換掉。版面沒有量，不算過。"); return 2 }
    }
    for (let i = 0; i < a.length; i++) {
      const ta = textsOf(a[i]), tb = textsOf(b[i]);
      if (ta.length !== tb.length) { log("✘ 英文外掛字典 " + o.i18nExt + "：給了字典後英文案例頁的文字節點數不同（" + ta.length + "→" + tb.length + "），翻譯插進了標籤？版面沒有量，不算過。"); return 2 }
      const k = ta.findIndex((t, j) => /[\u4e00-\u9fff]/.test(t) && BLANK.test(tb[j]));
      if (k >= 0) { log("✘ 英文外掛字典 " + o.i18nExt + "：「" + ta[k].trim().slice(0, 30) + "」給了字典後變成空的（字被拿掉，量不到真正的寬度）。版面沒有量，不算過。"); return 2 }
    }
    if (!diff) { log("✘ 英文外掛字典 " + o.i18nExt + "（App 數到 " + extN + " 筆），但英文案例頁跟沒給字典時一模一樣（一格都沒換）。版面沒有量，不算過。"); return 2 }
    log("英文外掛字典有作用：英文案例頁 " + b.length + " 頁裡有 " + diff + " 頁跟沒給字典時不同");
    log("英文外掛字典：" + o.i18nExt + "，併進 " + extN + " 筆");
  } else if (o.i18nExt == null) log("△ 沒給英文外掛字典（--i18n-ext）：只用 07i18n.js 內建字典，外掛字典才有的字在英文頁留中文，英文寬度量得偏小");
  if (cutErrors.length) { for (const e of cutErrors) log("✘ " + e); log("✘ 有案例切不到：樣板改了要更新 layout-cases.js。版面沒有量完，不算過。"); return 2 }
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "xq-layout-"));
  const all = [];
  try {
    for (const p of pages) {
      const file = path.join(tmp, `${p.kind}-${p.lang}-${p.w}.html`), size = [p.w, VIEWPORTS[p.w]];
      if (!size[1]) { log(`✘ ${p.w}px 沒有對應的裝置高度（VIEWPORTS）`); return 2 }
      fs.writeFileSync(file, p.frame);   /* 外層頁（iframe 照裝置寬高）；p.html 是 iframe 裡的量測頁 */
      let dom;
      try { dom = launch(file, tmp, size) } catch (e) { log(`✘ Chrome 跑 ${p.kind}-${p.lang} 失敗：${(e && e.message || e).toString().split("\n")[0]}`); return 2 }
      const res = parseDom(dom, nonce);
      if (!res) { log(`✘ ${p.kind}-${p.lang}：頁面沒有寫出量測結果（Chrome 沒跑完或腳本出錯）`); return 2 }
      /* 每個案例×寬度都要有結果，少一個都不算 */
      const miss = p.expect.filter(([c, w]) => !res.some((r) => r.c === c && r.w === w));
      if (miss.length) { log(`✘ ${p.kind}-${p.lang}：少了 ${miss.length} 組結果，例如「${miss[0][0]}」${miss[0][1]}px`); return 2 }
      /* 頁面實際的寬度要等於要量的寬度（視窗沒照尺寸開、出現捲軸吃掉寬度，量到的就不是那種手機）；高度也要對，直向、橫向的 @media 才準 */
      const vbad = res.find((r) => r.vw !== p.w || r.vh !== size[1]);
      if (vbad) { log(`✘ ${p.kind}-${p.lang}-${p.w}：頁面實際是 ${vbad.vw}×${vbad.vh}，不是要量的 ${size[0]}×${size[1]}（@media 會套錯）。版面沒有量對，不算過。`); return 2 }
      for (const r of res) all.push({ kind: p.kind, lang: p.lang, m: r, ...judge(r) });
    }
  } finally { fs.rmSync(tmp, { recursive: true, force: true }) }

  /* 金絲雀：每一份都要被判出對應的錯 */
  const blind = CANARY.filter((k) => canaryBlind(k, all.filter((x) => x.kind === "canary" && x.m.c === k.id)));
  const real = all.filter((x) => x.kind === "cases");
  /* 結果表：案例×寬度×語言 */
  const key = (x) => x.m.c + "\t" + x.m.w + "\t" + x.lang, groups = new Map();
  for (const x of real) { const k = key(x); if (!groups.has(k)) groups.set(k, { c: x.m.c, w: x.m.w, lang: x.lang, n: 0, bad: [] }); const g = groups.get(k); g.n++; for (const i of x.issues) g.bad.push(i) }
  log("案例\t寬度\t語言\t量了幾列\t結果");
  for (const g of groups.values()) log(`${g.c}\t${g.w}\t${g.lang}\t${g.n}\t${g.bad.length ? "✘ " + g.bad.length + " 個錯：" + g.bad[0] : "✔"}`);
  const nRows = real.length, nBad = real.filter((x) => x.issues.length).length, nCombo = [...groups.values()].filter((g) => g.bad.length).length;
  log(`合計：${CASES.length} 個案例 × ${WIDTHS.length} 種寬度 × ${LANGS.length} 種語言，量了 ${nRows} 列；有錯的列 ${nBad}、有錯的組合 ${nCombo}／${groups.size}`);
  for (const k of CANARY) { const rows = all.filter((x) => x.kind === "canary" && x.m.c === k.id), hit = rows.filter((x) => x.issues.some((i) => k.expect.test(i)));
    log(`金絲雀：${k.id}：${canaryBlind(k, rows) ? (hit.length ? "✘ 判錯的寬度不對（" + hit.map((x) => x.m.w).join("、") + "；要的是 " + k.onlyW.join("、") + "，其他寬度不能有錯）" : "✘ 沒被判錯") : "被判錯（" + hit.length + " 列" + (k.onlyW ? "，只在 " + k.onlyW.join("、") : "") + "），閘門有效"}`) }
  if (o.json) fs.writeFileSync(o.json, JSON.stringify({ widths: WIDTHS, langs: LANGS, results: all.map((x) => ({ kind: x.kind, lang: x.lang, case: x.m.c, w: x.m.w, ri: x.m.ri, issues: x.issues, info: x.info, m: x.m })), canaryBlind: blind.map((k) => k.id) }, null, 1));
  if (blind.length) { log("✘ 閘門瞎了：故意壞掉的樣本沒有被判錯（" + blind.map((k) => k.id).join("、") + "），這一輪不算。"); return 2 }
  if (nBad) { log(`✘ 版面有錯：${nBad} 列（標題被擠折、超框、重疊或溢出），照 AGENTS.md「版面：字不能被擠折、截掉或疊住」修`); return 1 }
  log("✔ 版面全過");
  return 0;
}

function parseArgs(argv) {
  const o = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--root" || a === "--chrome" || a === "--json") { if (i + 1 >= argv.length) throw Error(a + " 後面要接路徑"); o[a.slice(2)] = argv[++i] }
    else if (a === "--i18n-ext") { if (i + 1 >= argv.length || !argv[i + 1]) throw Error(a + " 後面要接路徑"); o.i18nExt = argv[++i] }   /* 空字串也擋（#750 複審） */
    else throw Error("看不懂的參數：" + a);
  }
  return o;
}

module.exports = { WIDTHS, VIEWPORTS, LANGS, framePage, canaryBlind, WRAP_H, NEED_TOL, CANARY, CHROME_NAMES, CHROME_MAC, findChrome, judge, buildPages, parseDom, toEn, i18nSrc, sandboxMain, sandboxRunner, makeEval, reader, run, parseArgs };

if (require.main === module && process.argv[2] === "--sandbox") {
  /* 沙盒子程序：只讀 stdin 的工作、寫回結果；不讀檔、不看參數以外的東西 */
  let input = "";
  process.stdin.setEncoding("utf8");
  process.stdin.on("data", (d) => { input += d });
  process.stdin.on("end", () => {
    let req;
    try { req = JSON.parse(input) } catch (e) { process.stderr.write("沙盒：stdin 不是 JSON\n"); process.exit(2) }
    const nonce = String(req.nonce || "");
    const out = JSON.stringify(sandboxMain(req));
    process.stdout.write("@@SB-" + nonce + "@@" + out + "@@SB-" + nonce + "@@", () => process.exit(0));
  });
} else if (require.main === module) {
  let code;
  let o;
  try { o = parseArgs(process.argv.slice(2)) } catch (e) { console.log("✘ " + e.message + "（用法：node layout-gate.js [--root <倉庫根>] [--chrome <路徑>] [--json out.json] [--i18n-ext data/i18n-en.json]）"); o = null; code = 2 }
  if (o) try { code = run(o) } catch (e) { console.log("✘ 版面閘門出錯：" + (e && e.stack || e)); code = 2 }
  process.exitCode = code;
}
