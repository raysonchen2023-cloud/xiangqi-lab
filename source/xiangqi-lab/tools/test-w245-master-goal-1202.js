/* W245（12/2）：開局門派課修完後，「挑戰掌門」要更顯眼（開發者 11/29 選「課修完才放大」）。
   22 課全過：掌門卡移到課程列表下方、加一句「課修完了：下一步挑戰掌門」、按鈕整列寬、字放大、主色底；還沒修完照舊。
   vm 跑真的 07z9-school.js oscHome（假的 view、存檔），版面尺寸照 CSS 實算。用法 node --test xiangqi-lab/tools/test-w245-master-goal-1202.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const F = path.join(__dirname, "../../xiangqi-db/m/07z9-school.js"), SRC = fs.readFileSync(F, "utf8").replace(/\r\n/g, "\n");
const C = "x_swordboy";
/* 過了幾課、英文與否 → 修行頁的 HTML */
function page(src, done, en, sid = "central") {
  const started = [], v = { innerHTML: "", querySelectorAll: () => [], querySelector: (s) => (v.innerHTML.includes(`id="${s.slice(1)}"`) ? {} : null) };
  const els = []; v.querySelectorAll = (s) => { if (s !== "[data-zm]") return []; els.length = 0; for (const m of v.innerHTML.matchAll(/data-zm="(\w+)"/g)) els.push({ dataset: { zm: m[1] } }); return els };
  const db = {}, c = { console, location: { hash: "" }, setTimeout: () => 0, document: { getElementById: () => ({}), addEventListener() {}, removeEventListener() {} }, PTY: { ORDER: [C], has: () => true }, ptyGet: () => ({ look: C }),
    WX_CHARS: { [C]: { n: "劍童", sx: "m" } }, store: { get: (k, d) => (k in db ? db[k] : d), set: (k, x) => { db[k] = x } }, esc: (x) => String(x), setTabs() {}, setTop() {}, navReplace() {}, vibrate() {}, toast() {},
    i18nLang: () => (en ? "en" : "zh"), i18nText: (x) => x, jStart: (id) => started.push(id), zzz: 0 };
  vm.createContext(c); vm.runInContext(src + "\n;this.T={OSC,oscHome,oscMasters,oscGet,oscSave,zmCardHTML}", c);
  const T = c.T, o = T.OSC.blank(); T.OSC.enroll(o, C, sid, 1); for (let n = 1; n <= done; n++) o.m[C].s[sid].l[T.OSC.lid(sid, n)] = { d: [], pr: [], p: 1, md: "solo" };
  db.osc = o; T.oscHome(v, C);
  return { h: v.innerHTML, T, v, els, started };
}
const GOAL = "課修完了：下一步挑戰掌門", GOALE = "All lessons done. Next: challenge the master";
const lastLesson = (h) => h.lastIndexOf('class="osc-l');
const card = (h) => h.indexOf('class="card osc-zm');
/* 22 課全過的頁面該有的樣子；壞的地方丟錯 */
function checkDone(src, en) {
  const { h } = page(src, 22, en), g = h.indexOf(en ? GOALE : GOAL), k = card(h), row = h.indexOf('id="oscSw"');
  assert.ok(g > lastLesson(h), "那一句在課程列表下面");
  assert.ok(k > g, "掌門卡接在那一句後面"); assert.ok(k < row, "掌門卡在「轉修其他派」那一列上面");
  assert.equal(h.split('class="card osc-zm').length, 2, "掌門卡只有一張"); assert.equal(h.split('id="oscZmAll"').length, 2, "其他九派的鈕只有一顆");
  assert.ok(h.includes('class="card osc-zm osc-zm-mine osc-zm-big"'), "放大的卡");
  assert.match(h, /<\/div><div class="osc-row"><button class="btn" data-zm="zm_central">🏯 [^<]+<\/button><\/div><\/div>/, "按鈕列搬到文字區外面（整列寬），主色底（不是 ghost）");
  return h;
}
test("22 課全過：掌門卡在課程列表下方、有「課修完了：下一步挑戰掌門」、按鈕放大", () => { checkDone(SRC, false) });
test("22 課全過・英文版：句子是英文，沒有中文", () => { const h = checkDone(SRC, true); assert.ok(!h.includes(GOAL)); assert.ok(!h.includes("課修完")) });
test("還沒修完（0、5、6、16、21 課）照舊：沒有那一句、卡沒放大、卡在「轉修其他派」下面", () => {
  for (const n of [0, 5, 6, 16, 21]) for (const en of [false, true]) {
    const { h } = page(SRC, n, en);
    assert.ok(!h.includes(en ? GOALE : GOAL), n + " 課"); assert.ok(!h.includes("osc-zm-big"), n + " 課");
    assert.ok(card(h) > h.indexOf('id="oscSw"'), n + " 課"); assert.equal(h.split('class="card osc-zm').length, 2); assert.ok(h.includes('id="oscGo"'));
    assert.match(h, /<div class="osc-row"><button class="btn" data-zm="zm_central">[^<]+<\/button><\/div><\/div><\/div>/, "按鈕列還在文字區裡");
  }
});
test("執黑的門派（屏風馬）修完也一樣", () => { const { h } = page(SRC, 22, false, "screen"); assert.ok(h.includes(GOAL)); assert.ok(h.includes("osc-zm-big")) });
test("報讀器名稱照舊：按鈕文字跟沒修完時一模一樣，圖照舊 alt 空白", () => {
  for (const en of [false, true]) {
    const name = (n) => page(SRC, n, en).h.match(/data-zm="zm_central"([^>]*)>([^<]+)</).slice(1);
    assert.deepEqual(name(22), name(3)); assert.equal(name(22)[0], "", "沒有另外加 aria-label");
  }
  assert.ok(page(SRC, 22, false).h.includes('alt=""'));
});
test("點放大的按鈕真的開掌門局", () => {
  const p = page(SRC, 22, false); assert.equal(p.els.length, 1); p.els[0].onclick(); assert.deepEqual(p.started, ["inn:zm_central"]);
});
test("十派掌門頁（#/school/masters）不放大", () => {
  const p = page(SRC, 22, false); p.T.oscMasters(p.v); assert.ok(!p.v.innerHTML.includes("osc-zm-big")); assert.equal(p.v.innerHTML.split('class="card osc-zm').length, 11);
});

/* 版面：照 CSS 實算。寬 W 的螢幕，內距 .pad 12＋.card 14＋框 2（.osc-zm-mine）。放大的按鈕那一列佔滿整列（flex-basis 100%＋換行），高 ≥ 48 */
function layout(src, W) {
  const wrap = /\.osc-zm-big\{flex-wrap:wrap\}/.test(src), full = /\.osc-zm-big>\.osc-row\{flex:1 0 100%/.test(src);
  const b = src.match(/\.osc-zm-big>\.osc-row \.btn\{font-size:(\d+)px;min-height:(\d+)px/);
  const inner = W - 24 - 28 - 4;
  return { inner, btnW: wrap && full ? inner : inner - 76 - 10, font: b ? +b[1] : 16, h: b ? +b[2] : 0, imgX: [0, 76], txX: [86, inner] };
}
test("375、412、820 寬（iPad 橫向 1180）：按鈕整列寬、字 18px、最長的英文掌門名一行放得下、按鈕跟圖文不在同一列", () => {
  const T = page(SRC, 22, true).T, longest = Math.max(...T.OSC.MST.map((m) => ("🏯 Challenge " + m.en).length));
  for (const W of [375, 412, 820, 1180]) {
    const L = layout(SRC, W); assert.equal(L.btnW, W - 56); assert.equal(L.font, 18); assert.ok(L.h >= 48);
    /* 粗體英文字平均約 0.62 字寬，按鈕左右內距 13 */
    assert.ok(longest * 0.62 * L.font + 26 <= L.btnW, `${W} 寬：${longest} 字`);
    assert.ok(L.txX[0] > L.imgX[1]);
  }
});
test("改壞驗證：不放大、那一句拿掉、卡重複、沒修完也放大、CSS 拿掉，都會被抓到", () => {
  const mut = (a, b) => { const s = SRC.replace(a, b); assert.notEqual(s, SRC, "改壞的字找不到：" + a); return s };
  assert.throws(() => checkDone(mut(GOAL, "x"), false));
  assert.throws(() => checkDone(mut(' osc-zm-big"', '"').replace('" osc-zm-big"', '""').replace(" osc-zm-big", ""), false));
  assert.throws(() => checkDone(mut('${nx?zmHomeHTML(c,sid):""}', "${zmHomeHTML(c,sid)}"), false), "卡出現兩次");
  const bad = mut('${nx?zmHomeHTML(c,sid):""}', "${zmHomeHTML(c,sid,true)}"); assert.ok(page(bad, 5, false).h.includes("osc-zm-big"));
  assert.notEqual(layout(mut(".osc-zm-big{flex-wrap:wrap}", ""), 375).btnW, 375 - 56);
});
