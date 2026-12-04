/* W347／W348（12/04）：#475 加了商店頁連結（apps.apple.com、play.google.com），CI「完整驗證」的 test-foss-audit.js「真的 site/」那項紅：
   CI 會建出完整 m.html，稽核掃到兩個沒分類的網域；本機 run-tests 建的 site/ 沒有 m.html，所以本機一直是綠的，抓不到。
   這支直接掃 source/xiangqi-db/m/*.js 和 m.html（組成 m.html 的原始碼），每個寫死的網域都要在 foss-audit.js 的 HOSTS 分類過，本機就抓得到。 */
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const FA = require("./foss-audit.js");
const DB = path.join(__dirname, "..", "..", "xiangqi-db");
const files = [path.join(DB, "m.html"), ...fs.readdirSync(path.join(DB, "m")).filter(f => f.endsWith(".js")).map(f => path.join(DB, "m", f))];

/* build-site.js 組 site/m.html 時會拿掉 Google 字型那行 <link>（字型改放自己的檔）；這裡照同一條規則先拿掉，跟 CI 建出來的 site/ 一致 */
const BUILD = fs.readFileSync(path.join(__dirname, "build-site.js"), "utf8");
const FONT_RULE = 'html=html.replace(/<link rel="stylesheet" href="https:\\/\\/fonts\\.googleapis\\.com[^>]*>\\n?/,"");';
const asBuilt = (f, t) => path.basename(f) === "m.html" ? t.replace(/<link rel="stylesheet" href="https:\/\/fonts\.googleapis\.com[^>]*>\n?/, "") : t;

test("m.html 和 m/*.js 寫死的外部網域都在 foss-audit 的 HOSTS 分類過（不會在 CI 的完整 site/ 才紅）", () => {
  assert.ok(BUILD.includes(FONT_RULE), "build-site.js 拿掉 Google 字型那條規則還在（不在了這支要跟著改）");
  const miss = [];
  for (const f of files) for (const h of FA.hostsOf(asBuilt(f, fs.readFileSync(f, "utf8")))) if (FA.classifyHost(h).kind === "unknown") miss.push(path.basename(f) + "：" + h);
  assert.deepEqual(miss, []);
});

test("商店頁兩個網域分類成「玩家按了才開」的外連，不是會自動連線的網路服務", () => {
  for (const h of ["apps.apple.com", "play.google.com"]) assert.equal(FA.classifyHost(h).kind, "link", h);
  assert.equal(FA.classifyHost("evil-apps.apple.com.example").kind, "unknown", "要整個網域相符，不能只比對一段");
});

test("改壞驗證：拿掉商店頁那條分類，第一項要抓得到 07rv-review.js 的兩個網域", () => {
  const H = FA.HOSTS.filter(([re]) => !re.test("apps.apple.com") && !re.test("play.google.com"));
  const cls = h => { for (const [re, , kind] of H) if (re.test(h)) return kind; return "unknown" };
  const src = fs.readFileSync(path.join(DB, "m", "07rv-review.js"), "utf8");
  const miss = [...FA.hostsOf(src)].filter(h => cls(h) === "unknown").sort();
  assert.deepEqual(miss, ["apps.apple.com", "play.google.com"]);
});
