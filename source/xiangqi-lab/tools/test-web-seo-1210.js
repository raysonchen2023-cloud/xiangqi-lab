// 12/10 下載量 PDCA v4：搜尋結果和分享連結（LINE、FB、Discord）看得到標題、說明和預覽圖；README 的數字和商店連結照現況。
// 驗：①組出來的頁面 head 裡每個標籤剛好一份、網址是正式站 ②預覽圖真的在倉庫裡，尺寸跟寫的一樣 ③build-site.js 產生的 README 級數、課數、商店連結跟程式一致 ④改壞驗證
// 用法：node source/run-tests.js test-web-seo-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", ".."), SITE = path.join(ROOT, "xiangqi-lab", "site");
const rd = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/\r\n/g, "\n");
const HTML = require(path.join(ROOT, "xiangqi-db", "tools", "mhtml.js")).assemble().replace(/\r\n/g, "\n");
const BUILD = rd(ROOT, "xiangqi-lab", "tools", "build-site.js"), RV = rd(ROOT, "xiangqi-db", "m", "07rv-review.js"), LOCAL = rd(ROOT, "xiangqi-lab", "src", "local.js");
const APP = BUILD.match(/const APP_URL="([^"]+)"/)[1];
const swap = (S, a, b) => { assert.ok(S.includes(a), "改壞驗證換不到：" + a.slice(0, 60)); return S.replace(a, () => b) };

/* 只看 <head>，照瀏覽器和爬蟲的讀法把註解拿掉 */
function head(html) {
  const h = html.slice(html.indexOf("<head>"), html.indexOf("</head>")).replace(/<!--[\s\S]*?-->/g, ""), m = {};
  for (const t of h.matchAll(/<meta\s+(?:name|property)="([^"]+)"\s+content="([^"]*)"\s*>/g)) (m[t[1]] = m[t[1]] || []).push(t[2]);
  return { title: [...h.matchAll(/<title>([^<]*)<\/title>/g)].map(x => x[1]), m };
}
const one = (H, k) => { assert.equal((H.m[k] || []).length, 1, k + " 要剛好一份"); assert.ok(H.m[k][0].trim(), k + " 不能空白"); return H.m[k][0] };
function chkHead(html) {
  const H = head(html); assert.equal(H.title.length, 1, "title 要剛好一份");
  assert.match(H.title[0], /^象棋千秋｜.*中國象棋/, "標題開頭是遊戲名，並有「中國象棋」");
  assert.equal(one(H, "og:title"), H.title[0]); assert.equal(one(H, "og:description"), one(H, "description"));
  assert.equal(one(H, "og:url"), APP); assert.equal(one(H, "og:type"), "website"); assert.equal(one(H, "twitter:card"), "summary_large_image");
  assert.equal(one(H, "apple-mobile-web-app-title"), "象棋千秋", "加到主畫面的名稱照舊");
  const im = one(H, "og:image"); assert.ok(im.startsWith(APP), "預覽圖要用正式站的完整網址");
  const b = fs.readFileSync(path.join(SITE, im.slice(APP.length)));
  assert.equal(b.toString("latin1", 1, 4), "PNG");
  assert.deepEqual([b.readUInt32BE(16), b.readUInt32BE(20)], [+one(H, "og:image:width"), +one(H, "og:image:height")], "寫的尺寸要跟圖一樣");
  const n = levels(); for (const s of [H.title[0], one(H, "description")]) assert.equal(+(s.match(/(\d+) ?級/) || [])[1], n, "級數要跟程式一樣");
}
function levels() { const c = vm.createContext({}); vm.runInContext(LOCAL.match(/const RLV=\[[\s\S]*?\}\];/)[0] + "\nthis.n=RLV.length+1;", c); return c.n }
function lessons() { const d = path.join(SITE, "data", "opening-school"), L = fs.readdirSync(d).filter(f => f.endsWith(".json")); return [L.length, L.reduce((a, f) => a + JSON.parse(rd(d, f)).lessons.length, 0)] }
function chkReadme(s) {
  assert.ok(!s.includes("八個難度")); assert.ok(s.includes(`挑戰 Pikafish（${levels()} 級，`), "級數照程式");
  const [k, n] = lessons(); assert.equal(k, 10); assert.ok(s.includes(`十個開局門派 ${n} 課`), "課數照資料檔");
  const ios = RV.match(/IOS:"([^"]+)"/)[1], and = RV.match(/AND:"([^"]+)"/)[1];
  assert.ok(s.includes(`](${ios}?pt=129859185&ct=github_readme&mt=8)`), "App Store 連結跟程式用的一樣，並帶來源");
  const g = (s.match(/\]\((https:\/\/play\.google\.com[^)]+)\)/) || [])[1]; assert.ok(g && g.startsWith(and + "&"), "Google Play 連結跟程式用的一樣");
  assert.equal(new URL(g).searchParams.get("referrer"), "utm_source=github&utm_medium=readme&utm_campaign=pdca4");
}
const gen = s => { const a = s.indexOf('path.join(SITE,"README.md"),`'), b = s.indexOf("## 著作權與授權", a); assert.ok(a > 0 && b > a, "找不到產生 README 的段落"); return s.slice(a, b) };
const README = gen(BUILD);

test("〔混合〕網頁標題、說明、分享預覽：各一份、互相一致、圖真的在而且尺寸對", () => chkHead(HTML));
test("〔混合〕README：級數、課數、商店連結跟程式與資料一致（查 build-site.js 產生的；根目錄那份兩道發布守門都不收，不在這裡查）", () => { chkReadme(README) });
test("〔行為〕改壞驗證：每一種都要抓到", () => {
  const bad = [
    ["標題改回只有遊戲名", () => chkHead(swap(HTML, "<title>象棋千秋｜", "<title>象棋千秋</title><title>"))],
    ["拿掉說明", () => chkHead(swap(HTML, '<meta name="description"', '<meta name="desc"'))],
    ["標籤被包進註解", () => chkHead(swap(HTML, '<meta property="og:type" content="website">', '<!--<meta property="og:type" content="website">-->'))],
    ["預覽圖用相對路徑", () => chkHead(swap(HTML, 'property="og:image" content="' + APP, 'property="og:image" content="'))],
    ["預覽圖不存在", () => chkHead(swap(HTML, "featureGraphic.png", "featureGraphicX.png"))],
    ["尺寸寫錯", () => chkHead(swap(HTML, 'og:image:height" content="500"', 'og:image:height" content="630"'))],
    ["標題級數寫錯", () => chkHead(HTML.split("18級").join("8級"))],
    ["README 寫回八個難度", () => chkReadme(swap(README, "18 級，新手～專3・全力", "八個難度"))],
    ["README 課數寫錯", () => chkReadme(swap(README, "220 課", "200 課"))],
    ["README 商店連結少了來源", () => chkReadme(swap(README, "utm_campaign%3Dpdca4", ""))],
    ["README App Store 連結少了來源", () => chkReadme(swap(README, "&ct=github_readme", ""))],
    ["README App Store 連結寫錯", () => chkReadme(swap(README, "id6838687194", "id1"))],
  ];
  for (const [n, f] of bad) { let e = null; try { f() } catch (x) { e = x } assert.ok(e, "沒抓到：" + n); assert.ok(!/換不到/.test(e.message), e.message); console.log(`  改壞「${n}」→ 抓到：${String(e.message).split("\n")[0].slice(0, 70)}`) }
});
