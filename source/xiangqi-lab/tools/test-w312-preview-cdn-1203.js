// W312（12/03）：PR 預覽站上，頁面用 XQ_CDN 直接組網址的圖、音樂改打預覽站自己（分支的真檔）；預覽站沒有的，由 00-util.js 兩段補救改向正式 CDN（XQ_CDN_LIVE）要。
//   正式站（github.io）、App 內建頁面：XQ_CDN 照舊是正式 CDN，跟以前一樣。
//   vm 跑 00-util.js 真的那幾行（XQ_CDN、xqNat、xqCdnRel、error 補救、fetch 補救），假的 location／元素／fetch；附改壞驗證。
// 用法：node --test xiangqi-lab/tools/test-w312-preview-cdn-1203.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const U = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "00-util.js"), "utf8");
const LIVE = "https://xiangqi-cdn.pages.dev/";
const pickFrom = (src) => (re) => { const l = src.split("\n").find((x) => re.test(x)); if (!l) throw new Error("找不到 " + re); return l };
const PARTS = [/^const XQ_CDN=/, /^function xqNat\(\)/, /^const xqCdnRel=/, /^addEventListener\("error"/, /^\{const f0=window\.fetch;/];

function run(href, src = U) {
  const pick = pickFrom(src), code = PARTS.map(pick).join("\n") + "\n;this.__cdn=XQ_CDN;";
  const u = new URL(href), handlers = {}, calls = [];
  const fetch = (i) => { const s = String(typeof i === "string" ? i : i.url); calls.push(s); return Promise.resolve({ ok: !s.includes("missing") || s.startsWith(LIVE), status: s.includes("missing") && !s.startsWith(LIVE) ? 404 : 200, url: s }) };
  const window = { fetch };
  const c = { location: { href, origin: u.origin, pathname: u.pathname, hostname: u.hostname }, navigator: { userAgent: "Mozilla/5.0" }, window, URL, decodeURI,
    addEventListener: (t, f) => { handlers[t] = f }, Promise, String, console };
  vm.createContext(c); vm.runInContext(code, c);
  return { cdn: c.__cdn, err: handlers.error, fetch: (x) => window.fetch(x), calls };
}
const el = (src) => ({ tagName: "IMG", dataset: {}, src, currentSrc: src, getAttribute: () => "" });

test("正式站、本機：XQ_CDN 照舊是正式 CDN", () => {
  assert.equal(run("https://raysonchen2023-cloud.github.io/xiangqi-lab/").cdn, LIVE);
  assert.equal(run("http://127.0.0.1:47822/index.html").cdn, LIVE);
  assert.equal(run("https://evil-xiangqi-pr-preview.pages.dev.example.com/").cdn, LIVE, "長得像但不是預覽網域");
  assert.equal(run("https://xiangqi-pr-preview.pages.dev.evil.com/").cdn, LIVE);
});

test("預覽站：XQ_CDN 是預覽站自己（分支網址、部署代號網址都算）", () => {
  assert.equal(run("https://w312-preview-cdn.xiangqi-pr-preview.pages.dev/").cdn, "https://w312-preview-cdn.xiangqi-pr-preview.pages.dev/");
  assert.equal(run("https://8758c891.xiangqi-pr-preview.pages.dev/index.html#/home").cdn, "https://8758c891.xiangqi-pr-preview.pages.dev/");
});

test("預覽站沒有的圖：載入失敗改向正式 CDN 要（不是又打預覽站自己）", () => {
  const P = "https://br.xiangqi-pr-preview.pages.dev/", r = run(P), t = el(P + "data/map/missing.webp");
  r.err({ target: t }); assert.equal(t.src, LIVE + "data/map/missing.webp"); assert.equal(t.dataset.cdnTry, "1");
});

test("預覽站 fetch 404：改向正式 CDN 要", async () => {
  const P = "https://br.xiangqi-pr-preview.pages.dev/", r = run(P);
  const x = await r.fetch(P + "data/bgm/missing.json");
  assert.equal(x.ok, true); assert.deepEqual(r.calls, [P + "data/bgm/missing.json", LIVE + "data/bgm/missing.json"]);
});

test("正式站的補救照舊：圖載入失敗、fetch 404 都改向正式 CDN", async () => {
  const G = "https://raysonchen2023-cloud.github.io/xiangqi-lab/", r = run(G), t = el(G + "data/a/missing.png");
  r.err({ target: t }); assert.equal(t.src, LIVE + "data/a/missing.png");
  await r.fetch(G + "data/b/missing.json"); assert.equal(r.calls[1], LIVE + "data/b/missing.json");
});

test("改壞驗證：補救還用 XQ_CDN、預覽也用正式 CDN、網域判斷放寬，都要被抓到", async () => {
  const P = "https://br.xiangqi-pr-preview.pages.dev/";
  const ok = async (src) => { try {
    if (run(P, src).cdn !== P || run("https://raysonchen2023-cloud.github.io/xiangqi-lab/", src).cdn !== LIVE || run("https://xiangqi-pr-preview.pages.dev.evil.com/", src).cdn !== LIVE) return false;
    const r = run(P, src), t = el(P + "data/m/missing.webp"); r.err({ target: t }); if (t.src !== LIVE + "data/m/missing.webp") return false;
    const f = run(P, src); await f.fetch(P + "data/m/missing.json"); return f.calls[1] === LIVE + "data/m/missing.json" } catch (e) { return false } };
  assert.equal(await ok(U), true, "對照組");
  const muts = [
    ['if(svg)t.setAttribute("href",XQ_CDN_LIVE+r);else t.src=XQ_CDN_LIVE+r', 'if(svg)t.setAttribute("href",XQ_CDN+r);else t.src=XQ_CDN+r'],
    ["if(r)return f0.call(window,XQ_CDN_LIVE+r,", "if(r)return f0.call(window,XQ_CDN+r,"],
    ["return new URL(\"./\",location.href).href}", "return\"https://xiangqi-cdn.pages.dev/\"}"],
    ["pages\\.dev$/.test(location.hostname)", "pages\\.dev/.test(location.hostname)"],
  ];
  for (const [a, b] of muts) { assert.equal(U.split(a).length, 2, "改壞位置找不到：" + a); assert.equal(await ok(U.replace(a, () => b)), false, "改壞了卻沒被抓到：" + a) }
});
