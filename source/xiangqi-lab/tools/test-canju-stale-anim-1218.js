// 12/18 W346（玩法盤查 PA094）一盞茶／每日同題解題頁：走錯一步、對方的反駁還在自動播時，按返回再馬上點回同一題，
//   舊的一頁的反駁動畫（anim）繼續播，播完把新一頁的說明換成「對方的反駁…這步不行」、動作列換成接在舊頁上的「退回重想」。
//   原因：anim 每一步只看 v.isConnected，畫面容器換頁後是同一個（還連著），網址也一樣，舊頁分不出自己已經不在了。
//   修法：07c-canju.js CanjuPlay 每開一次記一個頁號（v.cjPg），here() 多比頁號；anim 每一步、結束前都看 here()，不在就停、不動畫面。
// 驗法：原文取出 CanjuPlay 開頭的 H0／PG／here 與 anim 整段，用真的 core.js 走棋，在 vm 裡開兩次「同一題」的頁（同一個容器、同一個網址）。
//   改壞驗證：anim 改回只看 v.isConnected（main 原本的寫法），舊頁的反駁動畫又會播完、把說明和動作列寫到新頁上。
// 用法：node source/run-tests.js test-canju-stale-anim-1218.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const C = require(path.join(ROOT, "xiangqi-lab", "site", "core.js"));
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07c-canju.js"), "utf8").replace(/\r\n/g, "\n");
const grab = (src, re, what) => { const m = re.exec(src); assert.ok(m, "找不到" + what + "（程式改了？）"); return m[0] };
const HEAD_RE = /const H0=location\.hash,[^;]*here=\(\)=>[^;]*;/;
const ANIM_RE = /function anim\(seq,start,cap,done,first,man\)\{[\s\S]*?\n    go\(\)\}/;
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* 一個容器 v，可以在上面開好幾次解題頁；每次開頁回傳那一頁的 anim／here。done 寫到 v 的說明、動作列（就是 wrong() 播完做的事） */
function mkView(src) {
  const HEAD = grab(src, HEAD_RE, "CanjuPlay 開頭的 here"), ANIM = grab(src, ANIM_RE, "anim");
  const v = { isConnected: true, note: "", acts: null, querySelector: () => null };
  const ctx = { console, setTimeout: (f, ms) => setTimeout(f, Math.min(ms || 0, 2)), location: { hash: "#/canju/lk146" }, XQCore: C, vibrate() { } };
  vm.createContext(ctx);
  ctx.v = v;
  const open = vm.runInContext(`(function(v){${HEAD}let tok=0;const $=q=>v.querySelector(q),C=XQCore,flip=false,bd={draw(){}},
    sq=u=>[C.parseSq(u.slice(0,2)),C.parseSq(u.slice(2,4))],ck=()=>-1;
    ${ANIM}
    return{anim,here,PG}})`, ctx);
  return { v, ctx, open };
}
/* 走錯 h2e2 後的反駁線：黑 h9g7、紅 b2c2、黑 i9h9、紅 h0g2 */
const LINE = ["h2e2", "h9g7", "b2c2", "i9h9", "h0g2"];
async function wrongThen(src, leave) {
  const { v, ctx, open } = mkView(src);
  const p1 = open(v), start = C.parseFen(C.START), seen = [];
  let fin1 = false;
  p1.anim(LINE, start, (tx, i) => seen.push(i), () => { fin1 = true; v.note = "對方的反駁：……\n這步不行"; v.acts = "↩ 退回重想（舊頁）" }, 1);
  let p2 = null;
  if (leave) { ctx.location.hash = "#/canju"; ctx.location.hash = "#/canju/lk146"; p2 = open(v); v.note = "新頁的題目說明"; v.acts = "💡 提示／👁 看答案" }   // 按返回、馬上點回同一題：同一個容器、同一個網址
  await sleep(80);
  return { fin1, steps: seen.length, note: v.note, acts: v.acts, oldHere: p1.here(), newHere: p2 ? p2.here() : null };
}

test("沒有離開：反駁動畫照常播完，說明、動作列換成「退回重想」", async () => {
  const r = await wrongThen(SRC, false);
  console.log("不離開：播了", r.steps, "步｜done＝", r.fin1, "｜動作列＝", r.acts);
  assert.equal(r.fin1, true); assert.equal(r.steps, LINE.length); assert.equal(r.acts, "↩ 退回重想（舊頁）");
});

test("反駁還在播時返回、馬上點回同一題：舊頁的動畫停下，不再改新頁的說明和動作列", async () => {
  const r = await wrongThen(SRC, true);
  console.log("離開又點回：舊頁播了", r.steps, "步｜舊頁 done＝", r.fin1, "｜新頁說明＝", JSON.stringify(r.note), "｜動作列＝", r.acts, "｜舊頁 here()＝", r.oldHere, "新頁 here()＝", r.newHere);
  assert.equal(r.oldHere, false, "舊頁要知道自己不在了");
  assert.equal(r.newHere, true, "新頁照常");
  assert.equal(r.fin1, false, "舊頁的 done 不能跑");
  assert.ok(r.steps < LINE.length, "舊頁的動畫要停");
  assert.equal(r.note, "新頁的題目說明"); assert.equal(r.acts, "💡 提示／👁 看答案");
});

test("新開的那一頁自己的動畫照常播完", async () => {
  const { v, ctx, open } = mkView(SRC);
  open(v); ctx.location.hash = "#/canju/lk146"; const p2 = open(v);
  let fin = false; p2.anim(LINE, C.parseFen(C.START), null, () => { fin = true }, 1);
  await sleep(80); assert.equal(fin, true);
});

test("改壞驗證：anim 改回只看 v.isConnected（main 的寫法），舊頁播完又把「退回重想」寫到新頁上", async () => {
  const A = grab(SRC, ANIM_RE, "anim");
  const badA = A.split("!here()").join("!v.isConnected").replace("if(my===tok&&here())fin()", "if(my===tok)fin()");
  assert.notEqual(badA, A);
  const bad = SRC.replace(A, () => badA);
  console.log("改壞：anim 的 go／show 改回 my!==tok||!v.isConnected");
  const r = await wrongThen(bad, true);
  console.log("  改壞後離開又點回：舊頁播了", r.steps, "步｜舊頁 done＝", r.fin1, "｜新頁動作列＝", r.acts);
  assert.equal(r.fin1, true); assert.equal(r.acts, "↩ 退回重想（舊頁）");
});
