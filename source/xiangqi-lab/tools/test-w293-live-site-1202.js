"use strict";
/* W293（12/2 開發者選單選定，P1）：Android 小包的原生程式把「每次上網」名單（XQOfflineAssets.LIVE：fixes、banlist、daily-roster、preload、big-books）改向正式網站抓。
   以前 XQCdnFallback.serve() 先看安裝包、包裡有就交給 Capacitor，名單永遠停在建包那天；包裡沒有時又向 CDN 要，而 banlist、preload、big-books 刻意不放 CDN（tools/cdn-deploy.js），會 404。
   新變體 mini-26120301（從 mini-26112601 複製，資料夾名暫定）：LIVE 在 inPackage 之前判斷，向 SITE＝正式網站抓，抓到寫進 xq-cdn 快取再回應；抓不到用快取；都沒有回 null 交給安裝包那份。非 LIVE 的檔照舊。
   Java 在這裡沒辦法直接跑，所以：
   - 〔原始碼〕比對三件事（SITE 是正式站、LIVE 判斷在 inPackage 之前、LIVE 分支用 SITE 不用 CDN），外加 LF、一行程式後面不接 // 註解；
   - 〔混合〕照 Java 原始碼抽出判斷順序與網址常數，組成等價的路由函式，對 5 個 LIVE 檔、一般素材、包裡有的一般檔跑預期去向，並跟 XQOfflineAssets.java 的 LIVE 正則對照；
   - 〔混合〕變體設定檔：雜湊跟檔案一致、跟 mini-26112601 只差 XQCdnFallback.java；
   - 〔混合〕改壞驗證：LIVE 判斷移到 inPackage 之後、LIVE 改用 CDN、SITE 網址打錯，三種都要被抓到。 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const LAB = path.join(__dirname, ".."), AND = path.join(LAB, "..", "xiangqi-android");
const REL = ["android", "app", "src", "main", "java", "com", "raysonchen", "xiangqiqianqiu"];
const NEW = "mini-26120301", OLD = "mini-26112601";
/* 開發者電腦／公開倉庫的 source/ 底下，或 run-tests 暫存配置裡掛在 xiangqi-lab/site（＝倉庫根目錄）底下；都沒有就失敗（不略過） */
const VARS = [path.join(AND, "..", "xiangqi-android-variants"), path.join(LAB, "site", "source", "xiangqi-android-variants")].find((d) => fs.existsSync(path.join(d, NEW)));
const BASE_J = [path.join(AND, ...REL), path.join(LAB, "site", "source", "xiangqi-android", ...REL)].find((d) => fs.existsSync(path.join(d, "XQOfflineAssets.java")));
const SITE_URL = "https://raysonchen2023-cloud.github.io/xiangqi-lab";
const CDN_URL = "https://xiangqi-cdn.pages.dev";
const LIVE_FILES = ["fixes", "banlist", "daily-roster", "preload", "big-books"].map((n) => "/data/" + n + ".json");

const raw = (f) => fs.readFileSync(f, "utf8");
const javaOf = (v) => raw(path.join(VARS, v, ...REL, "XQCdnFallback.java"));

/* 抽出 Java 方法本體（從簽名到對應的右大括號；不處理字串裡的大括號，這支檔的字串裡沒有） */
function body(src, sig) {
  const i = src.indexOf(sig);
  if (i < 0) return null;
  let d = 0, j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) {
    if (src[k] === "{") d++;
    else if (src[k] === "}" && --d === 0) return src.slice(j, k + 1);
  }
  return null;
}
const constOf = (src, name) => (src.match(new RegExp("static final String " + name + " = \"([^\"]*)\";")) || [])[1];

/* 原始碼檢查：回傳問題清單（空＝過） */
function sourceProblems(src) {
  const P = [];
  if (src.includes("\r")) P.push("要 LF");
  if (constOf(src, "SITE") !== SITE_URL) P.push("常數 SITE 要是正式站 " + SITE_URL + "，現在是 " + constOf(src, "SITE"));
  if (constOf(src, "CDN") !== CDN_URL) P.push("CDN 常數不能動");
  const sv = body(src, "static WebResourceResponse serve(");
  if (!sv) { P.push("找不到 serve()"); return P; }
  const iLive = sv.indexOf("XQOfflineAssets.LIVE.matcher(p).matches()"), iPkg = sv.indexOf("inPackage(ctx.getAssets()");
  if (iLive < 0) P.push("serve() 沒判斷 LIVE");
  if (iPkg < 0) P.push("serve() 沒判斷 inPackage");
  if (iLive >= 0 && iPkg >= 0 && iLive > iPkg) P.push("LIVE 判斷要在 inPackage 之前");
  if (!/if \(XQOfflineAssets\.LIVE\.matcher\(p\)\.matches\(\)\) return serveLive\(p, f\);/.test(sv)) P.push("LIVE 要直接交給 serveLive");
  const iGuard = sv.indexOf('!p.startsWith("/data/") || p.contains("..") || p.endsWith("/")');
  if (iGuard < 0 || (iLive >= 0 && iGuard > iLive)) P.push("https／localhost／GET／data／.. 的檢查要照舊、在 LIVE 之前");
  const sl = body(src, "private static WebResourceResponse serveLive(");
  if (!sl) P.push("找不到 serveLive()");
  else {
    if (!/fetchTo\(SITE \+ p, out\)/.test(sl)) P.push("LIVE 分支要向 SITE + p 抓");
    if (/\bCDN\b/.test(sl) || /fetchParts/.test(sl)) P.push("LIVE 分支不能用 CDN");
    if (!/cachedOrNull\(p, f\)/.test(sl)) P.push("LIVE 抓不到要退回快取");
  }
  /* 一行程式後面不接 // 註解：先拿掉字串，再看非註解行裡有沒有 // */
  src.split("\n").forEach((ln, i) => {
    const t = ln.trim();
    if (t.startsWith("//") || t.startsWith("*") || t.startsWith("/*")) return;
    if (ln.replace(/"(?:[^"\\]|\\.)*"/g, '""').includes("//")) P.push("第 " + (i + 1) + " 行程式後面接了 // 註解");
  });
  if (/HttpURLConnection/.test(sl || "") || /setConnectTimeout/.test(sl || "")) P.push("LIVE 分支要用現有的 fetchTo（逾時照舊），不另開連線");
  return P;
}

/* 照 Java 原始碼組出等價的路由函式：判斷順序與網址常數都從原始碼抽，Java 改了這裡跟著變 */
function routerFrom(src) {
  const sv = body(src, "static WebResourceResponse serve("), sl = body(src, "private static WebResourceResponse serveLive(");
  /* LIVE 步驟只認「交給 serveLive」那一行（舊變體的 boolean live 只是跳過快取，不是獨立分支） */
  const iLive = sv.search(/XQOfflineAssets\.LIVE\.matcher\(p\)\.matches\(\)\) return serveLive\(/), iPkg = sv.indexOf("inPackage(ctx.getAssets()");
  const order = [[iLive, "live"], [iPkg, "pkg"]].filter((x) => x[0] >= 0).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const liveName = (sl && (sl.match(/fetchTo\((\w+) \+ p, out\)/) || [])[1]) || null;
  const restName = (sv.match(/fetchTo\((\w+) \+ p, out\)/) || [])[1] || null;
  const LIVE = liveRegex();
  /* req：{ scheme, host, method, path, inPkg, cached, net(url)→true/false } → 去向字串 */
  return function route(req) {
    const p = req.path;
    if (req.scheme !== "https" || req.host !== "localhost") return "null";
    if (req.method && req.method.toUpperCase() !== "GET") return "null";
    if (!p || !p.startsWith("/data/") || p.includes("..") || p.endsWith("/")) return "null";
    for (const step of order) {
      if (step === "live" && LIVE.test(p)) {
        const url = constOf(src, liveName) + p;
        if (req.net(url)) return "net:" + url;
        return req.cached ? "cache" : "null";
      }
      if (step === "pkg" && req.inPkg) return "null";
    }
    if (req.cached) return "cache";
    const url = constOf(src, restName) + p;
    if (req.net(url)) return "net:" + url;
    return "null";
  };
}

/* 從 XQOfflineAssets.java 讀 LIVE 正則（Java 字串裡的 \\ 還原成 \） */
function liveRegex() {
  const s = raw(path.join(BASE_J, "XQOfflineAssets.java"));
  const m = s.match(/static final Pattern LIVE = Pattern\.compile\("((?:[^"\\]|\\.)*)"\);/);
  assert.ok(m, "抓得到 XQOfflineAssets.LIVE");
  return new RegExp(JSON.parse('"' + m[1] + '"'));
}

/* 路由預期：回傳不符的案例（空＝過） */
function routeProblems(src) {
  const P = [], route = routerFrom(src);
  const req = (o) => Object.assign({ scheme: "https", host: "localhost", method: "GET", inPkg: false, cached: false, net: () => true }, o);
  const ex = (name, got, want) => { if (got !== want) P.push(name + "：預期 " + want + "，實際 " + got) };
  for (const f of LIVE_FILES) {
    ex(f + "（包裡有、有網路）", route(req({ path: f, inPkg: true })), "net:" + SITE_URL + f);
    ex(f + "（包裡沒有、有網路）", route(req({ path: f })), "net:" + SITE_URL + f);
    ex(f + "（沒網路、有快取）", route(req({ path: f, inPkg: true, cached: true, net: () => false })), "cache");
    ex(f + "（沒網路、沒快取）＝交給安裝包", route(req({ path: f, inPkg: true, net: () => false })), "null");
    ex(f + "（有快取也先上網）", route(req({ path: f, cached: true })), "net:" + SITE_URL + f);
  }
  /* 一般素材：照舊向 CDN、包裡有交給 Capacitor、快取優先 */
  ex("一般素材（包裡沒有）", route(req({ path: "/data/art/home/a.webp" })), "net:" + CDN_URL + "/data/art/home/a.webp");
  ex("一般素材（有快取）", route(req({ path: "/data/art/home/a.webp", cached: true })), "cache");
  ex("包裡有的一般檔", route(req({ path: "/data/books.json", inPkg: true })), "null");
  ex("長得像但不是 LIVE（子資料夾）", route(req({ path: "/data/sub/fixes.json", inPkg: true })), "null");
  ex("長得像但不是 LIVE（.bak）", route(req({ path: "/data/fixes.json.bak" })), "net:" + CDN_URL + "/data/fixes.json.bak");
  ex("不是 localhost", route(req({ path: "/data/fixes.json", host: "example.com" })), "null");
  ex("POST", route(req({ path: "/data/fixes.json", method: "POST" })), "null");
  ex("路徑有 ..", route(req({ path: "/data/../fixes.json" })), "null");
  ex("不是 data/", route(req({ path: "/engine/x.js" })), "null");
  return P;
}

const MUTANTS = {
  "LIVE 判斷移到 inPackage 之後": (s) => {
    const a = "        if (XQOfflineAssets.LIVE.matcher(p).matches()) return serveLive(p, f);\n";
    const b = "        if (inPackage(ctx.getAssets(), \"public\" + p)) return null;   /* 安裝包裡有：交給 Capacitor 本機伺服器 */\n";
    assert.ok(s.includes(a + b), "改壞前提：兩行相鄰");
    return s.replace(a + b, b + a);
  },
  "LIVE 改用 CDN": (s) => { assert.ok(s.includes("fetchTo(SITE + p, out)")); return s.replace("fetchTo(SITE + p, out)", "fetchTo(CDN + p, out)") },
  "SITE 網址打錯": (s) => { assert.ok(s.includes(SITE_URL)); return s.replace(SITE_URL, "https://raysonchen2023-cloud.github.io/xiangqi-labs") },
};

test("〔原始碼〕W293：新變體 XQCdnFallback.java 的 SITE 是正式站、LIVE 判斷在 inPackage 之前、LIVE 分支用 SITE 不用 CDN；LF、一行程式後面沒有 // 註解", () => {
  assert.ok(VARS, "找得到 " + NEW + " 變體");
  assert.deepEqual(sourceProblems(javaOf(NEW)), []);
});

test("〔混合〕W293：照 Java 判斷順序組出的路由——5 個 LIVE 檔一律先向正式站抓（包裡有也一樣）、抓不到用快取、再沒有交給安裝包；一般素材與包裡有的檔照舊；LIVE 正則跟 XQOfflineAssets.java 一致", () => {
  const re = liveRegex();
  for (const f of LIVE_FILES) assert.ok(re.test(f), f + " 要在 LIVE 裡");
  for (const f of ["/data/books.json", "/data/sub/fixes.json", "/data/fixes.json.bak", "/data/banlist.json.parts.json", "/data/fixes.jsonx"]) assert.ok(!re.test(f), f + " 不能算 LIVE");
  assert.deepEqual(routeProblems(javaOf(NEW)), []);
});

test("〔混合〕W293：舊變體 " + OLD + " 正是這個問題（對照組）——包裡有的 LIVE 名單不上網、包裡沒有時向 CDN 要；舊變體的雜湊沒被動到", () => {
  const old = javaOf(OLD), P = routeProblems(old);
  assert.ok(P.some((x) => /fixes\.json（包裡有、有網路）：預期 net:https:\/\/raysonchen2023/.test(x) && /實際 null/.test(x)), "舊版包裡有就不上網");
  assert.ok(P.some((x) => /banlist\.json（包裡沒有、有網路）/.test(x) && x.includes("實際 net:" + CDN_URL)), "舊版向 CDN 要");
  assert.ok(sourceProblems(old).length > 0);
  const VM = JSON.parse(raw(path.join(VARS, OLD, "VARIANT-MANIFEST.json")));
  for (const [k, h] of Object.entries(VM.native)) assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(VARS, OLD, k))).digest("hex"), h, OLD + " 的 " + k + " 不能動");
});

test("〔混合〕W293：新變體設定檔——name、雜湊跟檔案一致；建包當天才知道的欄位標待定；跟 " + OLD + " 只差 XQCdnFallback.java，web-overlay 逐位元相同", () => {
  const VM = JSON.parse(raw(path.join(VARS, NEW, "VARIANT-MANIFEST.json"))), VO = JSON.parse(raw(path.join(VARS, OLD, "VARIANT-MANIFEST.json")));
  assert.equal(VM.name, NEW);
  assert.equal(VM.schema, VO.schema);
  assert.ok(VM.androidNativeFixes.includes("live-lists-from-site"));
  for (const k of ["versionName", "versionCode", "siteVersion", "webCommit"]) assert.match(String(VM[k]), /^待定/, k + " 建包當天才填");
  assert.deepEqual(Object.keys(VM.native).sort(), Object.keys(VO.native).sort(), "原生覆蓋的檔一樣多");
  const sha = (v, k) => crypto.createHash("sha256").update(fs.readFileSync(path.join(VARS, v, k))).digest("hex");
  for (const [k, h] of Object.entries(VM.native)) {
    assert.equal(sha(NEW, k), h, "變體設定檔的雜湊 " + k);
    if (k.endsWith("/XQCdnFallback.java")) assert.notEqual(h, VO.native[k], "XQCdnFallback.java 要改過");
    else assert.equal(h, VO.native[k], k + " 跟 " + OLD + " 相同");
  }
  assert.equal(sha(NEW, "web-overlay/index.html.patch"), VM.web["index.html.patch"].sha256);
  assert.equal(sha(NEW, "web-overlay/xq-native-migration.html"), VM.web["xq-native-migration.html"]);
  assert.deepEqual(VM.webRemove, VO.webRemove);
  /* 變體資料夾裡的檔：跟舊變體同一份清單（沒多放 AndroidManifest 之類，也就沒加新權限） */
  const list = (v) => { const out = []; (function walk(d, r) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const x = r ? r + "/" + e.name : e.name; if (e.isDirectory()) walk(path.join(d, e.name), x); else out.push(x) } })(path.join(VARS, v), ""); return out.sort() };
  assert.deepEqual(list(NEW), list(OLD));
});

test("〔混合〕W293 改壞驗證：LIVE 判斷移到 inPackage 之後、LIVE 改用 CDN、SITE 網址打錯，原始碼檢查與路由都要紅", () => {
  const src = javaOf(NEW);
  for (const [name, mut] of Object.entries(MUTANTS)) {
    const bad = mut(src);
    assert.notEqual(bad, src, name + "：真的改到");
    assert.ok(sourceProblems(bad).length > 0, name + "：原始碼檢查要紅");
    assert.ok(routeProblems(bad).length > 0, name + "：路由要紅");
  }
});
