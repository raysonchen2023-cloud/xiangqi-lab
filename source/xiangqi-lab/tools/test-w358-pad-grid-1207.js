// W358①（12/07）：P0-3D check-3d.js 黑洞背面十字鍵改照格線位置找（PAD_GRID、padKeys），不看 aria-label
//   起因：W345 起英文模式把「往上（對方陣地）」等 aria-label 翻成英文，工具用中文字找會全部找不到，英文玩家的黑洞背面沒有自動檢查涵蓋（12/07 W357 診斷時發現）。
//   這裡只驗「怎麼找」：不開模擬器、不連網。用假鍵模擬頁面，另外讀 App 的 park3d.js 確認十字鍵實際的格線位置跟 PAD_GRID 一致。
// 用法：node --test xiangqi-lab/tools/test-w358-pad-grid-1207.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..");
const F = path.join(SRC, "xiangqi-android", "scripts", "check-3d.js");
const { PAD_GRID, padKeys } = require(F);

/* 假鍵：只做 padKeys 會用到的 style.gridColumnStart／gridRowStart、classList.contains、querySelectorAll */
function btn(text, label, col, row, cls) {
  return { textContent: text, label, style: { gridColumnStart: col, gridRowStart: row }, classList: { contains: (c) => c === cls } };
}
function pad(list) { return { querySelectorAll: (q) => { assert.equal(q, "button"); return list } } }
const ZH = [btn("▲", "往上（對方陣地）", "2", "1"), btn("◀", "往左", "1", "2"), btn("落子", "落子", "2", "2", "pad-go"), btn("▶", "往右", "3", "2"), btn("▼", "往下（自己陣地）", "2", "3")];
const EN = [btn("▲", "Up (opponent's side)", "2", "1"), btn("◀", "Left", "1", "2"), btn("Place", "Place", "2", "2", "pad-go"), btn("▶", "Right", "3", "2"), btn("▼", "Down (your side)", "2", "3")];
const texts = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && v.textContent]));
const WANT = { up: "▲", lf: "◀", rt: "▶", dn: "▼" };

test("中文、英文模式都找得到四顆鍵（只看格線位置，不看 aria-label）；落子鍵在 2／2 不會被當成方向鍵", () => {
  assert.deepEqual(texts(padKeys(pad(ZH), PAD_GRID)), WANT);
  assert.deepEqual(texts(padKeys(pad(EN), PAD_GRID)), WANT, "英文 aria-label 也要找得到");
});

test("同一格不是剛好一顆就當找不到（不亂猜）：缺鍵、重複都回 null", () => {
  const miss = padKeys(pad(EN.filter((b) => b.textContent !== "▶")), PAD_GRID);
  assert.equal(miss.rt, null);
  assert.equal(miss.up.textContent, "▲");
  const dup = padKeys(pad([...EN, btn("▲", "x", "2", "1")]), PAD_GRID);
  assert.equal(dup.up, null);
});

test("改壞驗證：照舊寫法用中文 aria-label 找，英文模式四顆都找不到——這正是 W358 要補的缺口", () => {
  const old = (bs) => { const f = (l) => bs.find((b) => b.label === l) || null; return { up: f("往上（對方陣地）"), dn: f("往下（自己陣地）"), lf: f("往左"), rt: f("往右") } };
  assert.deepEqual(texts(old(ZH)), { up: "▲", dn: "▼", lf: "◀", rt: "▶" });
  assert.deepEqual(texts(old(EN)), { up: null, dn: null, lf: null, rt: null });
});

test("〔原始碼〕PAD_GRID 跟 App 實際的十字鍵位置一致（讀 park3d.js padUI 的 B(...) 呼叫；網頁版與 src 兩份都看）", () => {
  const ARROW = { "▲": "up", "◀": "lf", "▶": "rt", "▼": "dn" };
  let seen = 0;
  for (const f of [path.join(SRC, "xiangqi-lab", "src", "park3d.js"), path.join(SRC, "..", "park3d.js")]) {
    if (!fs.existsSync(f)) continue;
    seen++;
    const s = fs.readFileSync(f, "utf8");
    const got = {};
    for (const m of s.matchAll(/B\("([▲◀▶▼])","[^"]*",-?\d,-?\d,"grid-column:(\d);grid-row:(\d)"\)/g)) got[ARROW[m[1]]] = [m[2], m[3]];
    assert.deepEqual(got, PAD_GRID, f + " 的十字鍵位置跟 PAD_GRID 不一致：App 改了版面，工具要跟著改");
    assert.match(s, /className="pad-go"[^;]*;[^]*?grid-column:2;grid-row:2/, "落子鍵仍在 2／2，padKeys 靠 .pad-go 排除它");
  }
  assert.ok(seen >= 1, "一份 park3d.js 都沒比對到，不能算通過");
});

test("〔原始碼〕check-3d.js 黑洞背面那段真的改用 padKeys、不再用中文 aria-label 找鍵，找不到任何一顆會明確報錯", () => {
  const s = fs.readFileSync(F, "utf8");
  assert.match(s, /const K=\(\$\{padKeys\}\)\(P,\$\{JSON\.stringify\(PAD_GRID\)\}\)/);
  assert.doesNotMatch(s, /getAttribute\('aria-label'\)===/);
  assert.match(s, /十字鍵找不到/);
  /* padKeys 會整段注入頁面：不能有行尾 // 註解（會吃掉後面程式） */
  assert.doesNotMatch(String(padKeys), /\/\//);
});
