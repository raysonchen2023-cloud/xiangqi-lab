#!/usr/bin/env node
// 象棋千秋：12/24 四個小修——看棋頁頂欄標題、打字時面板頂到狀態列、聲音提示蓋到鈕、棋譜庫用簡體搜尋
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later（見倉庫根目錄 LICENSE）
// 用法 node source/run-tests.js test-noalc-followup-1224.js；真的畫面在 PR 描述的量測表
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const M = f => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", f), "utf8").replace(/\r\n/g, "\n");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a); return s.slice(i, j) };
const swap = (s, a, b) => { assert.equal(s.split(a).length, 2, "改壞要剛好改到一處：" + a.slice(0, 40)); return s.replace(a, () => b) };
test("〔行為〕頂欄：有返回鍵、三個以上圖示的窄螢幕頁收進「⋯」；對局頁照舊兩個就收；寬螢幕、沒有返回鍵的不收", () => {
  const S = M("02-shell.js"), e = cut(S, "if(right&&right.length>=2&&innerWidth<520&&", "}catch(e){}");
  const f = (n, w, back, hash, src = e) => new Function("right", "innerWidth", "back", "location", "let k=0;const tr=0,topMore=()=>k++;" + src + ";return k")(Array(n).fill([]), w, back, { hash });
  assert.ok(f(4, 390, "#/db/x", "#/db/x/1")); assert.ok(f(3, 320, "#/x", "#/other")); assert.ok(f(2, 390, "#/x", "#/cpu/1")); assert.ok(!f(4, 768, "#/db/x", "#/db/x/1")); assert.ok(!f(2, 390, "#/x", "#/school")); assert.ok(!f(3, 390, false, "#/"));
  assert.ok(!f(4, 390, "#/db/x", "#/db/x/1", swap(e, "else if(right&&back&&right.length>=3&&innerWidth<520)topMore(tr,right)", "")), "改壞對照：看棋頁不收")
});
test("〔行為〕棋譜庫搜尋：簡體找得到繁體對局（名烟总汇、名烟总汇长白山），一般字照舊", () => {
  const D = M("10-db.js"), ts = cut(M("09-askbot.js"), "const TS_MAP=", "const toS="), body = cut(D, "  const T2S={};", "  const qi=v.querySelector");
  const s2 = b => new Function(ts + b + "return s2")(), ok = s2(body);
  for (const [a, b] of [["名煙總匯", "名烟总汇"], ["黑龍江名煙總匯長白山", "黑龙江名烟总汇长白山"], ["寶雞菸廠", "宝鸡菸厂"], ["趙國榮", "赵国荣"], ["屏風馬", "屏风马"]]) assert.equal(ok(a), ok(b), a);
  assert.notEqual(ok("呂欽"), ok("李來羣")); const bad = s2(swap(body, "for(const k in TS_MAP)if(!T2S[k])T2S[k]=TS_MAP[k]", "")); assert.notEqual(bad("名煙總匯"), bad("名烟总汇"), "改壞對照")
});
/* 假的矩形 */
const rect = (l, t, w, h) => ({ left: l, top: t, width: w, height: h, right: l + w, bottom: t + h });
test("〔行為〕聲音提示：原位置沒蓋到東西不動；蓋到鈕就換一塊空的；沒有空的挑蓋到最少的", () => {
  const src = cut(M("01-board.js"), "function sndPillObs(", 'addEventListener("resize",()=>setTimeout(sndPillAt');
  const run = (obs, s = src) => { const p = { style: { left: "" }, getBoundingClientRect: () => rect(100, 60, 190, 30) }, els = obs.map(r => ({ closest: () => null, getBoundingClientRect: () => r }));
    new Function("p", "document", "innerWidth", "innerHeight", s + ";sndPillFree(p,52)")(p, { querySelector: () => null, querySelectorAll: () => els }, 390, 844); return p.style };
  const hit = (st, o) => { const l = parseFloat(st.left), t = parseFloat(st.top); return o.some(b => l < b.right && l + 190 > b.left && t < b.bottom && t + 30 > b.top) };
  assert.equal(run([rect(10, 300, 100, 44)]).left, ""); const o = [rect(290, 56, 90, 40), rect(0, 100, 390, 60)], st = run(o); assert.ok(st.left && !hit(st, o), JSON.stringify(st));
  assert.equal(run([rect(0, 0, 390, 844)]).left, "", "整張場景圖不算障礙");
  const full = Array.from({ length: 30 }, (_, i) => rect(0, i * 29, 390, 28)); assert.ok(parseFloat(run(full).top || 60) + 30 <= 844);
  assert.equal(run(o, swap(src, "bc>0&&y+h", "false&&y+h")).left, "", "改壞對照：不找空位")
});
test("〔行為〕打字時面板貼在鍵盤上緣、頂端不超過狀態列；收鍵盤還原", () => {
  const src = cut(M("00-util.js"), "function sheetKb(", "try{if(window.visualViewport)for(");
  const sh = { dataset: {}, style: {}, contains: () => true, querySelector: () => ({ scrollTop: 0, getBoundingClientRect: () => rect(0, 100, 390, 300) }) }, a = { tagName: "INPUT", getBoundingClientRect: () => rect(20, 200, 200, 44) };
  const go = (vv, act, s = src) => new Function("document", "window", "innerHeight", "getComputedStyle", s + ";sheetKb()")({ getElementById: () => sh, activeElement: act, documentElement: {}, body: { append() {} }, createElement: () => ({ style: {}, offsetHeight: 59, remove() {} }) }, { visualViewport: vv }, 844, () => ({}));
  const top = vv => vv.offsetTop + vv.height - parseFloat(sh.style.maxHeight);   /* 面板最高時的上緣（畫面座標） */
  for (const vv of [{ height: 500, offsetTop: 0 }, { height: 500, offsetTop: 200 }]) { go(vv, a); assert.equal(sh.dataset.kb, "1"); assert.equal(parseFloat(sh.style.bottom), 844 - vv.offsetTop - 500); assert.ok(top(vv) - vv.offsetTop >= 59 + 8, "上緣在狀態列下面") }
  go({ height: 844, offsetTop: 0 }, a); assert.equal(sh.style.maxHeight, ""); assert.equal(sh.dataset.kb, undefined);
  go({ height: 500, offsetTop: 0 }, { tagName: "BUTTON" }); assert.equal(sh.style.maxHeight, "", "不是在打字就不動");
  go({ height: 500, offsetTop: 0 }, a, swap(src, "vv.height-T-8", "vv.height")); assert.ok(top({ height: 500, offsetTop: 0 }) < 59, "改壞對照：不留狀態列")
});
test("〔行為〕長標題：先把返回鍵收成「‹」，還超過兩行才不限行數、頂欄長高；放得下、寬螢幕、有星晷的頁不動", () => {
  const I = M("07i18n.js"), run = (n, n2, o = {}, src = I) => { const got = {}, K = { hidden: !!o.hid, dataset: {} }, T = { scrollWidth: o.sw || 80, clientWidth: 80, querySelector: () => null, style: { setProperty: (k, v) => { got[k] = v } } };
    const doc = { getElementById: id => id === "title" ? T : id === "back" ? K : { classList: { contains: c => c === o.cls } }, createRange: () => ({ selectNodeContents() {}, getClientRects: () => Array.from({ length: K.dataset.bks ? n2 : n }, (_, i) => ({ width: 50, top: i * 20, bottom: i * 20 + 18 })) }) };
    new Function("document", "innerWidth", "i18nTitleFit", cut(src, "function i18nTitleLong(", "function i18nTitleWatch(") + ";i18nTitleLong()")(doc, o.vw || 390, () => {}); return [K.dataset.bks || "", got["-webkit-line-clamp"] || "", got["max-height"] || ""].concat(got["white-space"] || []) };
  const no = ["", "", ""]; assert.deepEqual(run(2, 2), no); assert.deepEqual(run(3, 2), ["1", "", ""]); assert.deepEqual(run(5, 3), ["1", "none", "none"]); assert.deepEqual(run(3, 3, { hid: 1 }), ["", "none", "none"]);
  assert.deepEqual(run(3, 3, { vw: 768 }), no); assert.deepEqual(run(3, 3, { cls: "clk-on" }), no); assert.deepEqual(run(1, 1, { vw: 768, sw: 200 }), ["", "", "", "normal"], "平板一行放不下就換行"); assert.deepEqual(run(1, 1, { vw: 768, sw: 200, cls: "clk-on" }), no); assert.deepEqual(run(5, 3, {}, swap(I, "return Y.length>2||", "return ")), no, "改壞對照：不看行數");
  assert.ok(I.includes("i18nTitleFit();i18nTitleLong()")); assert.match(M("00-util.js"), /#topbar #back\[data-bks\]\{flex:0 0 44px/);
});
test("〔行為〕對局、看棋頁的聲音提示：蓋不到空位時縮成小圖示，不壓名字和鈕；看棋頁的對手列也算", () => {
  const B = M("01-board.js"), src = cut(B, "function sndPillAt(", "/* 12/24：提示會蓋到底下的鈕") + cut(B, "function sndPillObs(", "/* 沒有棋盤的頁");
  const run = (boxes, btns, s = src) => { const p = { style: {}, dataset: {}, getBoundingClientRect: () => { const w = p.dataset.mini ? 34 : 228, h = p.dataset.mini || p.style.padding ? 22 : 30; return rect(p.style.left ? parseFloat(p.style.left) : (320 - w) / 2, p.style.top ? parseFloat(p.style.top) : 64, w, h) } }, el = r => ({ closest: () => null, getClientRects: () => [r], getBoundingClientRect: () => ({ ...r }) });
    const doc = { getElementById: id => id === "sndPill" ? p : boxes["#" + id] ? {} : null, querySelector: q => boxes[q] ? el(boxes[q]) : null, querySelectorAll: q => q === ".topbar" ? [] : btns.map(el) };
    new Function("document", "innerWidth", "innerHeight", "sndPillFree", s + ";sndPillAt()")(doc, 320, 568, () => { p.free = 1 }); const r = p.getBoundingClientRect(); return { p, over: [...Object.values(boxes), ...btns].filter(b => r.left < b.right && r.right > b.left && r.top < b.bottom && r.bottom > b.top).length } };
  const full = { "#topbar": rect(0, 0, 320, 60), "#vTop": rect(0, 60, 320, 60), "#bbox": rect(0, 120, 320, 320), "#vBot": rect(0, 440, 320, 50), "#acts": rect(0, 525, 320, 43) }, btns = [rect(10, 492, 190, 30)];
  const a = run(full, btns); assert.equal(a.p.dataset.mini, "1"); assert.equal(a.over, 0, JSON.stringify(a.p.style)); assert.ok(!a.p.free, "看棋頁走棋盤那套");
  const gap = run({ ...full, "#bbox svg": rect(0, 120, 320, 320) }, btns, swap(src, "e.viewBox&&e.viewBox.baseVal", "{width:320,height:220}")); assert.ok(!gap.p.dataset.mini, "棋盤上下的留白放得下整句"); assert.ok(parseFloat(gap.p.style.top) >= 124 && parseFloat(gap.p.style.top) + 30 <= 170, JSON.stringify(gap.p.style));
  const roomy = { "#topbar": rect(0, 0, 320, 60), "#vTop": rect(0, 60, 320, 60), "#bbox": rect(0, 170, 320, 270) }, c = run(roomy, []); assert.ok(!c.p.dataset.mini); assert.equal(c.over, 0);
  assert.ok(run(full, btns, swap(src, "if(bc>0){p.dataset.mini", "if(0){p.dataset.mini")).over > 0, "改壞對照");
});
