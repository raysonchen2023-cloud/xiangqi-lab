// W358①（12/07）：P0-3D check-3d.js 黑洞背面十字鍵改照格線位置找（PAD_GRID、padKeys），不看 aria-label
//   起因：W345 起英文模式把「往上（對方陣地）」等 aria-label 翻成英文，工具用中文字找會全部找不到，英文玩家的黑洞背面沒有自動檢查涵蓋（12/07 W357 診斷時發現）。
//   這裡只驗「怎麼找」：不開模擬器、不連網。用假鍵模擬頁面，另外讀 App 的 park3d.js 確認十字鍵實際的格線位置跟 PAD_GRID 一致。
// 用法：node --test xiangqi-lab/tools/test-w358-pad-grid-1207.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const SRC = path.join(__dirname, "..", "..");
const F = path.join(SRC, "xiangqi-android", "scripts", "check-3d.js");
const { PAD_GRID, padKeys, padMissing } = require(F);
const Module = require("module");

/* 假鍵：只做 padKeys 會用到的 style.gridColumnStart／gridRowStart、classList.contains、querySelectorAll */
function btn(text, label, col, row, cls) {
  return { textContent: text, label, style: { gridColumnStart: col, gridRowStart: row }, classList: { contains: (c) => c === cls } };
}
function pad(list) { return { querySelectorAll: (q) => { assert.equal(q, "button"); return list } } }
const ZH = [btn("▲", "往上（對方陣地）", "2", "1"), btn("◀", "往左", "1", "2"), btn("落子", "落子", "2", "2", "pad-go"), btn("▶", "往右", "3", "2"), btn("▼", "往下（自己陣地）", "2", "3")];
const EN = [btn("▲", "Up (opponent's side)", "2", "1"), btn("◀", "Left", "1", "2"), btn("Place", "Place", "2", "2", "pad-go"), btn("▶", "Right", "3", "2"), btn("▼", "Down (your side)", "2", "3")];
const texts = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, v && v.textContent]));
const WANT = { up: "▲", lf: "◀", rt: "▶", dn: "▼" };

/* W358③：在記憶體裡把 check-3d.js 原始碼改壞一處再編譯（不寫檔），拿來跑同一組判斷。改壞位置要剛好一處，對不上就判紅（工具改了寫法，這裡要跟著改） */
function loadMutant(from, to) {
  const src = fs.readFileSync(F, "utf8");
  assert.equal(src.split(from).length, 2, "改壞位置要剛好一處：" + from);
  const m = new Module(F, module);
  m.filename = F;
  m.paths = Module._nodeModulePaths(path.dirname(F));
  m._compile(src.replace(from, to), F);
  return m.exports;
}
/* 對一份 check-3d 匯出跑三個判斷，回傳沒過的項目 */
function verdicts(X) {
  const bad = [];
  try { assert.deepEqual(texts(X.padKeys(pad(EN), X.PAD_GRID)), WANT) } catch (e) { bad.push("英文找鍵") }
  try { assert.equal(X.padKeys(pad([...EN, btn("▲", "x", "2", "1")]), X.PAD_GRID).up, null) } catch (e) { bad.push("重複不亂猜") }
  try { assert.throws(() => X.padMissing({ up: 1, dn: 1, lf: 1, rt: null }), /十字鍵找不到 rt/); X.padMissing({ up: 1, dn: 1, lf: 1, rt: 1 }) } catch (e) { bad.push("缺鍵報錯") }
  return bad;
}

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

test("padMissing：四顆都在不丟錯；缺任何一顆就丟錯並列出缺哪幾顆", () => {
  const p = { x: 1, y: 2 };
  assert.doesNotThrow(() => padMissing({ up: p, dn: p, lf: p, rt: p, go: p }));
  assert.throws(() => padMissing({ up: p, dn: null, lf: p, rt: p }), /十字鍵找不到 dn（W358/);
  assert.throws(() => padMissing({ up: null, dn: p, lf: null, rt: p }), /十字鍵找不到 up、lf/);
  assert.throws(() => padMissing({}), /十字鍵找不到 up、dn、lf、rt/);
});

test("改壞驗證（真的改壞 check-3d.js 本身）：正本三個判斷都過；三種改壞各自被抓到", () => {
  assert.deepEqual(verdicts(require(F)), [], "正本應該全過");
  const cases = [
    { why: "找鍵改成欄列對調", from: "String(b.style.gridColumnStart) === c && String(b.style.gridRowStart) === r", to: "String(b.style.gridColumnStart) === r && String(b.style.gridRowStart) === c", want: "英文找鍵" },
    { why: "同一格多顆時拿第一顆亂猜", from: "o[k] = g.length === 1 ? g[0] : null;", to: "o[k] = g[0] || null;", want: "重複不亂猜" },
    { why: "缺鍵判斷關掉", from: "if (lack.length) throw", to: "if (false && lack.length) throw", want: "缺鍵報錯" },
  ];
  for (const c of cases) {
    const bad = verdicts(loadMutant(c.from, c.to));
    assert.ok(bad.includes(c.want), c.why + "：應該抓到「" + c.want + "」，實際沒過的是 " + JSON.stringify(bad));
  }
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
  assert.equal(s.split("      padMissing(G);").length, 2, "黑洞背面那段要呼叫一次 padMissing(G)，不能只定義不用");
  /* W358⑥（#602 審查）：呼叫處連同前後一行整段比，前一行另起 if (false) 之類的寫法對不上；而且要排在按十字鍵（adb tap）之前 */
  const CALL = '      if (!G || !G.go) throw Error("選子後沒出現十字鍵");\n      padMissing(G);\n      const plan = padPresses(';
  assert.equal(s.split(CALL).length, 2, "padMissing(G) 要緊接在「選子後沒出現十字鍵」那行之後、算按法之前，中間不能插別的");
  const TAP = "for (const { key, n } of plan) for (let i = 0; i < n; i++) { const q = toDevice(G[key], pts.dpr, off); adb(\"shell\", \"input\", \"tap\"";
  assert.equal(s.split(TAP).length, 2, "按十字鍵那行要剛好一處（工具改了寫法，這裡要跟著改）");
  /* 多一層保險：CALL 第三行定義的 plan 是 TAP 那行要用的，真正擋住「呼叫移到按鍵之後」的是上面整段比對；這行單獨不會紅（#607 審查不擋第 3 點） */
  assert.ok(s.indexOf(CALL) < s.indexOf(TAP), "padMissing(G) 要排在按十字鍵之前");
  /* W365②（#607 審查不擋第 1、2 點）：註解裡塞一份假的呼叫段落、遮蔽 padMissing、把 G 的四顆鍵補成假值，都要對不上 */
  assert.equal((s.match(/(?<!function\s+)padMissing\s*\(\s*G\s*\)/g) || []).length, 1, "padMissing(G) 呼叫整份只能出現一次（註解裡多一份假的呼叫段落也算）");
  const at = s.indexOf(CALL);
  assert.ok(s.lastIndexOf("/*", at) <= s.lastIndexOf("*/", at), "padMissing(G) 那段不能落在 /* */ 註解裡");
  assert.equal((s.match(/(?:function|const|let|var|class)\s+padMissing\b/g) || []).length, 1, "padMissing 只能定義一次，不能另外遮蔽成別的函式");
  assert.doesNotMatch(s, /\bpadMissing\s*=(?!=)/, "padMissing 不能被重新指定");
  assert.doesNotMatch(s, /\bG\s*(?:\.\s*(?:up|dn|lf|rt|go)|\[[^\]]*\])\s*(?:=(?!=)|\|\|=|\?\?=)/, "不能在呼叫前後把 G 的鍵補成假值");
  assert.doesNotMatch(s, /Object\.assign\(\s*G\b/, "不能用 Object.assign 把 G 的鍵補成假值");
  /* padKeys 會整段注入頁面：不能有行尾 // 註解（會吃掉後面程式） */
  assert.doesNotMatch(String(padKeys), /\/\//);
});
