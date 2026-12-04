/* W107-B（12/03）古戰場 iPad 直放改成上下排：開發者選「直放改成上下排」。
   起因：iPad 直放 820×1180 因為寬 ≥820 套右側抽屜，戰役資料只用到上半部，按鈕以下約半個畫面空白。
   修法：07g-battle.js btWide() 只看方向（橫式才用右側抽屜）；m.css 加「≥820 而且直式」把寬螢幕那一段排回手機那套上下排，寬 ≥600 的直式戰役圖放大。
   這支用假的 matchMedia（照查詢字串算 min/max-width、max-height、orientation，逗號＝或、and＝且）跑真的 btWide，
   再把 m.css 和 btCss 注入的樣式照來源順序疊起來，算各尺寸下抽屜 .bt2-sh 的 left、height，和戰役圖的 max-height。
   最後一項是改壞驗證：btWide 換回「≥820 或橫式」、拿掉 m.css 直式那一段，各自要紅（原版當對照組要綠）。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const G0 = rd("xiangqi-db/m/07g-battle.js"), C0 = rd("xiangqi-db/m.css");

/* 媒體查詢：逗號＝或，and＝且；只認這裡用得到的四種條件，認不得就丟錯（免得默默當成不符） */
function mq(q, w, h) {
  return q.split(",").some((part) => part.trim().split(/\s+and\s+/).every((c) => {
    let m;
    if ((m = /^\(min-width:([\d.]+)px\)$/.exec(c))) return w >= +m[1];
    if ((m = /^\(max-width:([\d.]+)px\)$/.exec(c))) return w <= +m[1];
    if ((m = /^\(max-height:([\d.]+)px\)$/.exec(c))) return h <= +m[1];
    if ((m = /^\(orientation:(landscape|portrait)\)$/.exec(c))) return m[1] === "landscape" ? w > h : w <= h;
    throw new Error("認不得的媒體條件：" + c);
  }));
}
function wideAt(G, w, h) {
  const src = G.match(/function btWide\(\)\{[^\n]*?\}catch\(e\)\{return false\}\}/)[0];
  return vm.runInNewContext(src + ";btWide()", { matchMedia: (q) => ({ matches: mq(q, w, h) }) });
}
/* 把一段 CSS 拆成 [媒體條件或 null, 選擇器, 宣告] 照順序的清單（只拆一層 @media） */
function rules(css) {
  css = css.replace(/\/\*[\s\S]*?\*\//g, "");
  const out = []; let i = 0;
  const block = (s, from) => { let d = 0; for (let j = from; j < s.length; j++) { if (s[j] === "{") d++; else if (s[j] === "}" && --d === 0) return j } throw new Error("大括號沒配好") };
  const flat = (s, media) => { for (const m of s.matchAll(/([^{}]+)\{([^{}]*)\}/g)) out.push([media, m[1].trim(), m[2]]) };
  while (i < css.length) {
    const a = css.indexOf("@media", i);
    if (a < 0) { flat(css.slice(i), null); break }
    flat(css.slice(i, a), null);
    const o = css.indexOf("{", a), e = block(css, o);
    flat(css.slice(o + 1, e), css.slice(a + 6, o).trim());
    i = e + 1;
  }
  return out;
}
function injected(G) {
  const land = vm.runInNewContext("(" + G.match(/const BTL_LAND_CSS=("[^\n]*");/)[1] + ")");
  const pre = G.match(/s\.textContent="(@media \(min-width:820px\)\{[^"]*\}\})"\+BTL_LAND_CSS/)[1];
  return pre + land;
}
/* 照來源順序（m.css 在前、btCss 注入的在後）找某個選擇器的某個屬性最後套到的值；選擇器要完全相同（逗號清單看成員） */
function prop(all, sel, name, w, h) {
  let v;
  for (const [media, s, body] of all) {
    if (!s.split(",").map((x) => x.trim()).includes(sel)) continue;
    if (media && !mq(media, w, h)) continue;
    const m = new RegExp("(?:^|;)\\s*" + name + ":([^;]+)").exec(body);
    if (m) v = m[1].trim();
  }
  return v;
}
function layout(G, C, w, h) {
  const all = rules(C).concat(rules(injected(G)));
  return { wide: wideAt(G, w, h), left: prop(all, ".bt2-sh", "left", w, h), height: prop(all, ".bt2-sh", "height", w, h), right: prop(all, ".bt2-map", "right", w, h),
    hd: prop(all, ".bt2-hd", "display", w, h), pic: prop(all, ".bt2-pic", "max-height", w, h) };
}
const SIDE = { wide: true, left: "auto", height: "auto", right: "min(420px,42%)", hd: "none" };
const STACK = { wide: false, left: "0", height: "60%", hd: "flex" };
const pick = (o, ks) => Object.fromEntries(ks.map((k) => [k, o[k]]));
const K = ["wide", "left", "height", "hd"];   /* 地圖 .bt2-map 的 right 另外看：手機是 inset:0（沒單寫 right），iPad 直放是排回的 right:0 */
const PORTRAIT_PAD = [[820, 1180], [768, 1024], [834, 1194], [1024, 1366]];
const LAND = [[1180, 820], [1366, 1024], [1024, 768], [844, 390], [812, 375], [667, 375]];
const PHONE = [[393, 852], [375, 667], [430, 932]];

function check(G, C) {
  for (const [w, h] of PORTRAIT_PAD) {
    const L = layout(G, C, w, h);
    assert.deepEqual(pick(L, K), STACK, `${w}×${h} 直放要上下排`);
    assert.equal(L.pic, "36vh", `${w}×${h} 戰役圖放大`);
    assert.ok(L.right === undefined || L.right === "0", `${w}×${h} 地圖撐滿寬（right=${L.right}）`);
  }
  for (const [w, h] of LAND) assert.deepEqual(pick(layout(G, C, w, h), ["wide", "left", "height"]), pick(SIDE, ["wide", "left", "height"]), `${w}×${h} 橫放照舊右側抽屜`);
  for (const [w, h] of PHONE) { const L = layout(G, C, w, h); assert.deepEqual(pick(L, K), STACK, `${w}×${h} 手機直式不變`); assert.equal(L.pic, "27vh", `${w}×${h} 手機圖大小不變`) }
}

test("iPad 直放（820×1180、768×1024 等）不套右側抽屜，抽屜從下面升起、橫向佔滿，戰役圖放大到 36vh", () => {
  for (const [w, h] of PORTRAIT_PAD) assert.equal(wideAt(G0, w, h), false, `${w}×${h}`);
  check(G0, C0);
});
test("橫放（1180×820、1366×1024、1024×768、橫式手機）照舊右側抽屜；手機直式不變", () => {
  for (const [w, h] of LAND) assert.equal(wideAt(G0, w, h), true, `${w}×${h}`);
  for (const [w, h] of PHONE) assert.equal(wideAt(G0, w, h), false, `${w}×${h}`);
  /* 橫放（≥820）的圖照舊不限高（m.css 寬螢幕那段 max-height:none；橫式手機由 BTL_LAND_CSS 給 40vh） */
  assert.equal(layout(G0, C0, 1180, 820).pic, "none");
  assert.equal(layout(G0, C0, 844, 390).pic, "40vh");
});
test("CSS 跟 btWide 判斷一致：每個尺寸「右側抽屜」⇔ btWide() 為真", () => {
  for (const [w, h] of [...PORTRAIT_PAD, ...LAND, ...PHONE, [900, 900], [1280, 800], [600, 960]]) {
    const L = layout(G0, C0, w, h);
    assert.equal(L.left === "auto", L.wide, `${w}×${h}：抽屜 left=${L.left}、btWide=${L.wide}`);
  }
});
test("改壞驗證：btWide 換回「≥820 或橫式」、拿掉 m.css 直式那段，都要紅；原版對照組要綠", () => {
  assert.doesNotThrow(() => check(G0, C0), "原版對照組要綠");
  const OLDW = 'function btWide(){try{return matchMedia("(min-width:820px),(orientation:landscape)").matches}catch(e){return false}}';
  const g1 = G0.replace(/function btWide\(\)\{[^\n]*?\}catch\(e\)\{return false\}\}/, OLDW);
  assert.notEqual(g1, G0); console.log("改壞 1：btWide →", g1.match(/function btWide\(\)\{[^\n]*?\}\}/)[0]);
  assert.throws(() => check(g1, C0), /直放要上下排/);
  const re = /@media \(min-width:820px\) and \(orientation:portrait\)\{[^\n]*\n[^\n]*\}\}\n/;
  assert.ok(re.test(C0), "找到 m.css 直式那段");
  const c2 = C0.replace(re, "");
  assert.notEqual(c2, C0); console.log("改壞 2：拿掉 m.css 直式那段，少了", C0.length - c2.length, "字");
  assert.throws(() => check(G0, c2), /直放要上下排/);
  const c3 = C0.replace(/@media \(min-width:600px\) and \(orientation:portrait\)\{\.bt2-pic\{max-height:36vh\}/, "@media (min-width:600px) and (orientation:portrait){.bt2-pic{max-height:27vh}");
  assert.notEqual(c3, C0); console.log("改壞 3：直式圖改回 27vh");
  assert.throws(() => check(G0, c3), /戰役圖放大/);
});
