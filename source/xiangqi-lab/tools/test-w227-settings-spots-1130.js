// 11/30 W227（P3）：設定房間（07s2「天字客房」）「🖌 字體」「🔪 本命棋子」兩個入口太近、點不準（W141 換手機驗收時發現）。
// 直式圖（SM_SPOTS，768×1376）照寬度擺；iPad 橫向用橫式圖（SM_L1610.S，2560×1600，07fl 用 cover 填滿，最小就是照寬度擺）。
// 原本橫式座標 68,30.4／73.7,32.8 在 1180 寬只差 67×18px，兩個標籤本身疊在一起；改成字體在筆筒筆尖上方、本命棋子在刻刀匣右半邊。
// 檢查：iPhone 402×874、iPad 820×1180 直、1180×820 橫三種尺寸下
//   ① 兩點中心至少 48px、兩個 44px 點選範圍（07z spotHit：每邊至少撐 4px、不到 44 撐到 44）互不重疊；
//   ② 所有入口的標籤本身兩兩不疊，交給真的 07z r07Solve 排點選範圍，沒有「標籤相疊／點選範圍相疊／不足 44」；
//   ③ 兩點還在圖上那兩樣東西附近（從橫式圖量的筆筒、刻刀匣位置，獨立寫死）。
// 用法：node --test xiangqi-lab/tools/test-w227-settings-spots-1130.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = f => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", f), "utf8").replace(/\r\n/g, "\n");
const S2 = M("07s2-setmap.js"), Z = M("07z-homemap.js");
const between = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "切不到：" + a + " … " + b); return s.slice(i, j) };
const r07Solve = new Function(between(Z, "/*R07SOLVE{*/", "/*}R07SOLVE*/") + ";return r07Solve")();

/* 直式入口表：[id, 左%, 上%, 大字, …]；橫式入口：id → [左%, 上%] */
const SPOTS = vm.runInNewContext("(" + S2.match(/const SM_SPOTS=(\[[\s\S]*?\]\]);/)[1].replace(/\/\*[\s\S]*?\*\//g, "") + ")");
const LS = vm.runInNewContext("(" + between(S2, "const SM_L1610=", "exit:").match(/S:(\{"smFan"[^}]*\})/)[1] + ")");

/* 標籤外框寬高：.set-page .shp-spot 字 13px、左右 padding 9、上下 3、框線 1.5（跟 test-r18-1117 同一套估法） */
const tw = (t, f) => [...t].reduce((a, c) => a + (/[㐀-鿿＀-￯]/.test(c) ? f : /\p{Extended_Pictographic}/u.test(c) ? f * 1.25 : /\s/.test(c) ? f * .3 : f * .6), 0);
const LW = t => tw(t, 13) + 9 * 2 + 3, LH = 13 * 1.2 + 3 * 2 + 3;
/* 07z spotHit：::before 每邊 min(-4px, (100%-44px)/2) → 點選範圍＝每邊撐 max(4, (44-邊長)/2) */
const hit = (cx, cy, w, h) => { const ex = Math.max(4, (44 - w) / 2), ey = Math.max(4, (44 - h) / 2); return { l: cx - w / 2 - ex, r: cx + w / 2 + ex, t: cy - h / 2 - ey, b: cy + h / 2 + ey } };
const ov = (a, b) => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0;

/* 三種尺寸：直式圖照可用寬擺（iPhone 402、iPad 直向 820）；橫式圖 cover 填滿 1180 寬，高 1180×1600/2560 是最小的情況 */
const SIZES = [
  { nm: "iPhone 402×874（直式圖）", W: 402, H: 402 * 1376 / 768, pos: id => SPOTS.find(z => z[0] === id).slice(1, 3) },
  { nm: "iPad 820×1180 直（直式圖）", W: 820, H: 820 * 1376 / 768, pos: id => SPOTS.find(z => z[0] === id).slice(1, 3) },
  { nm: "iPad 1180×820 橫（橫式圖）", W: 1180, H: 1180 * 1600 / 2560, pos: id => LS[id] }];
const layout = S => SPOTS.map(([id, , , t]) => { const p = S.pos(id); assert.ok(p, S.nm + " 缺座標：" + id); const cx = p[0] / 100 * S.W, cy = p[1] / 100 * S.H, w = LW(t), h = LH;
  return { id, t, cx, cy, w, h, x: cx - w / 2, y: cy - h / 2, hit: hit(cx, cy, w, h) } });

test("〔混合〕入口表：直式 16 個、橫式每個都有座標，字體、本命棋子都在", () => {
  assert.equal(SPOTS.length, 16);
  for (const [id] of SPOTS) assert.ok(Array.isArray(LS[id]) && LS[id].length === 2, "橫式缺：" + id);
  assert.ok(SPOTS.find(z => z[0] === "smBrush")[3].includes("字體"));
  assert.ok(SPOTS.find(z => z[0] === "smKnife")[3].includes("本命棋子"));
});

for (const S of SIZES) test(`〔混合〕${S.nm}：字體、本命棋子中心至少 48px，44px 點選範圍不疊`, () => {
  const L = layout(S), a = L.find(q => q.id === "smBrush"), k = L.find(q => q.id === "smKnife");
  const d = Math.hypot(a.cx - k.cx, a.cy - k.cy);
  assert.ok(d >= 48, `中心距 ${d.toFixed(1)}px（dx ${(k.cx - a.cx).toFixed(1)}、dy ${(k.cy - a.cy).toFixed(1)}）`);
  assert.ok(a.hit.r - a.hit.l >= 44 && a.hit.b - a.hit.t >= 44 && k.hit.r - k.hit.l >= 44 && k.hit.b - k.hit.t >= 44);
  assert.ok(!ov(a.hit, k.hit), "字體、本命棋子的 44px 點選範圍疊在一起");
});

for (const S of SIZES) test(`〔混合〕${S.nm}：所有入口的標籤兩兩不疊，真的 r07Solve 排完沒有相疊、都撐到 44`, () => {
  const L = layout(S);
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const p = L[i], q = L[j], P = { l: p.x, r: p.x + p.w, t: p.y, b: p.y + p.h }, Q = { l: q.x, r: q.x + q.w, t: q.y, b: q.y + q.h };
    assert.ok(!ov(P, Q), `標籤本身疊到：${p.t} × ${q.t}`);
  }
  const R = r07Solve(L.map(q => ({ x: q.x, y: q.y, w: q.w, h: q.h })), { b: { l: 0, t: 0, r: S.W, b: S.H } });
  assert.deepEqual(R.iss.map(z => z.t + ":" + [z.i, z.j].filter(v => v != null).map(v => L[v].t).join("×")), []);
  /* 獨立重算：r07Solve 排完的點選範圍兩兩不疊（不靠它自己的報告） */
  for (let i = 0; i < R.H.length; i++) for (let j = i + 1; j < R.H.length; j++) {
    const p = R.H[i], q = R.H[j];
    assert.ok(!(Math.min(p.r, q.r) - Math.max(p.l, q.l) > .5 && Math.min(p.b, q.b) - Math.max(p.t, q.t) > .5), `點選範圍疊到：${L[i].t} × ${L[j].t}`);
  }
});

test("〔混合〕橫式圖：字體、本命棋子還在書案那兩樣東西附近（筆筒、刻刀匣的位置從 set_day_classic_l1610 量，寫死）", () => {
  /* 2560×1600 像素：筆筒（含筆尖）x 1700～1780、y 435～575；刻刀匣（含掀開的蓋子）x 1765～1960、y 455～635；小鎖匣 x 1950～2105、y 530～670 */
  const px = id => [LS[id][0] / 100 * 2560, LS[id][1] / 100 * 1600];
  const [bx, by] = px("smBrush"), [kx, ky] = px("smKnife"), [lx, ly] = px("smLock");
  assert.ok(bx >= 1680 && bx <= 1800 && by >= 380 && by <= 575, `字體 ${bx}, ${by}：要在筆筒上或筆尖上方一個標籤高以內`);
  assert.ok(kx >= 1765 && kx <= 1960 && ky >= 455 && ky <= 635, `本命棋子 ${kx}, ${ky}：要在刻刀匣上`);
  assert.ok(lx >= 1950 && lx <= 2105 && ly >= 530 && ly <= 670, `小鎖匣 ${lx}, ${ly}：要在鎖匣上`);
});

for (const S of SIZES) test(`〔混合〕${S.nm}：本命棋子跟「隱私・家長」的 44px 點選範圍不疊（#306 網頁預驗：往右移後疊 52×10px）`, () => {
  const L = layout(S), k = L.find(q => q.id === "smKnife"), l = L.find(q => q.id === "smLock");
  assert.ok(k && l, "缺座標");
  assert.ok(!ov(hit(k.cx, k.cy, k.w, k.h), hit(l.cx, l.cy, l.w, l.h)), `本命棋子 ${Math.round(k.cx)},${Math.round(k.cy)} 跟隱私・家長 ${Math.round(l.cx)},${Math.round(l.cy)} 的點選範圍疊在一起`);
});
