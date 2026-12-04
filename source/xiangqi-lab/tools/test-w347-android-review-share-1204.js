"use strict";
/* W347／W348（12/04，P2）Android 原生：評分邀請與系統分享表。
   開發者 12/04 選單選「自己的小視窗＋開商店頁」：不加 Google 閉源的 Play In-App Review 函式庫（foss.md「不含閉源相依」要維持符合），
   XQReviewPlugin 跳自己的小視窗，玩家按「去評分」才開 Google Play 商店頁。XQSharePlugin 用系統 ACTION_SEND 分享表，
   MainActivity.NATIVE_BRIDGE_JS 加 XQNative.share 轉過去，沒選 App 就關掉＝AbortError（網頁 07rv-review.js 的 xqShareApp 看到就停）。
   這支檢查：NATIVE_BRIDGE_JS 用 vm 實跑（行為）；兩個外掛、MainActivity 註冊、建置設定沒加閉源相依（原始碼）。
   實機（模擬器）叫得出小視窗、分享表、連結打得開，另外在 PR 留截圖。 */
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path"), vm = require("vm");
const LAB = path.join(__dirname, ".."), AND = path.join(LAB, "..", "xiangqi-android");
const J = path.join(AND, "android", "app", "src", "main", "java", "com", "raysonchen", "xiangqiqianqiu");
const rd = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const MA = rd(path.join(J, "MainActivity.java")), RV = rd(path.join(J, "XQReviewPlugin.java")), SH = rd(path.join(J, "XQSharePlugin.java"));
const GRADLE = rd(path.join(AND, "android", "app", "build.gradle"));

/* 把 Java 裡 NATIVE_BRIDGE_JS 的字串常數（"…" + "…" 接起來）還原成 JS */
function bridgeJs() {
  const m = MA.match(/static final String NATIVE_BRIDGE_JS =([\s\S]*?);\n/);
  assert.ok(m, "抓得到 NATIVE_BRIDGE_JS");
  return [...m[1].matchAll(/"((?:[^"\\]|\\.)*)"/g)].map((x) => JSON.parse('"' + x[1] + '"')).join("");
}
/* share：外掛 share 的行為（"ok"／"cancel"／"err"／沒給＝沒有 XQShare） */
function load(share, pre) {
  const calls = [];
  const Plugins = { XQSpeech: { speak() {} } };
  if (share) Plugins.XQShare = { share(o) { calls.push(o); return share === "ok" ? Promise.resolve({ ok: true, app: "com.example.chat" }) : Promise.reject(share === "cancel" ? Object.assign(new Error("Share canceled"), { code: "CANCELED" }) : new Error("boom")) } };
  const ctx = { Capacitor: { Plugins, isPluginAvailable: (n) => !!Plugins[n] }, Promise, Error };
  ctx.window = ctx;
  if (pre) ctx.XQNative = pre;
  vm.createContext(ctx);
  vm.runInContext(bridgeJs(), ctx);
  return { N: ctx.XQNative, calls };
}

test("〔行為〕NATIVE_BRIDGE_JS 的 XQNative.share：轉給 XQShare 外掛；沒選 App＝AbortError；別的錯照丟；沒有外掛就 reject；has／plug 照舊", async () => {
  let E = load("ok");
  const d = { title: "象棋千秋", text: "一起來下象棋：", url: "https://play.google.com/store/apps/details?id=com.raysonchen.xiangqiqianqiu" };
  assert.deepEqual(await E.N.share(d), { ok: true, app: "com.example.chat" });
  assert.deepEqual(E.calls[0], d, "title、text、url 原封不動交給外掛");
  E = load("cancel");
  await assert.rejects(E.N.share(d), (e) => e.name === "AbortError", "沒選 App 就關掉：name 是 AbortError（網頁看到就停、不退回複製連結）");
  E = load("err");
  await assert.rejects(E.N.share(d), (e) => e.name !== "AbortError" && /boom/.test(e.message), "別的錯不能被當成取消");
  E = load(null);
  await assert.rejects(E.N.share(d), /XQShare/, "沒有 XQShare 外掛（舊版原生殼）就 reject，網頁退回 navigator.share／複製");
  E = load("ok");
  assert.equal(E.N.has("XQSpeech"), true); assert.equal(E.N.has("XQShare"), true); assert.equal(E.N.has("XQReview"), false);
  assert.equal(typeof E.N.plug("XQSpeech").speak, "function");
  const pre = { mine: 1 };
  assert.equal(load("ok", pre).N, pre, "頁面上已經有 XQNative 就不蓋掉（onPageFinished 會再補注入一次）");
});

test("〔原始碼〕MainActivity：XQReview、XQShare 都在 super.onCreate 之前註冊", () => {
  const oc = MA.slice(MA.indexOf("public void onCreate("));
  const s = oc.indexOf("super.onCreate(");
  for (const p of ["XQSpeechPlugin", "XQReviewPlugin", "XQSharePlugin"]) {
    const i = oc.indexOf("registerPlugin(" + p + ".class);");
    assert.ok(i > 0 && i < s, p + " 要在 super.onCreate 之前註冊，Bridge 建立時才會載入");
  }
});

test("〔原始碼〕XQReviewPlugin：名稱 XQReview、方法 requestReview；自己的小視窗中英兩套、不誘導評分；先開 market:// 再退回網頁版商店；不用 Google 閉源函式庫", () => {
  assert.match(RV, /@CapacitorPlugin\(name = "XQReview"\)/);
  assert.match(RV, /@PluginMethod\s+public void requestReview\(final PluginCall call\)/);
  assert.match(RV, /Uri\.parse\("market:\/\/details\?id=" \+ pkg\)/);
  assert.match(RV, /Uri\.parse\("https:\/\/play\.google\.com\/store\/apps\/details\?id=" \+ pkg\)/);
  assert.ok(RV.indexOf("market://") < RV.indexOf("https://play.google.com"), "先商店 App，沒有才開網頁");
  assert.match(RV, /storeIntents\(a\.getPackageName\(\)\)/, "套件名稱照 App 自己的，不寫死");
  assert.match(RV, /catch \(ActivityNotFoundException e\)/, "沒有商店 App 不能閃退");
  const zh = RV.match(/static final String\[\] ZH = \{([^}]*)\}/)[1], en = RV.match(/static final String\[\] EN = \{([^}]*)\}/)[1];
  assert.equal((zh.match(/"/g) || []).length, 8, "中文四句：標題、內文、去評分、下次再說"); assert.equal((en.match(/"/g) || []).length, 8, "英文四句");
  assert.ok(!/五星|5 ?星|five|5 ?star|獎勵|reward|coin|金幣/i.test(zh + en), "不寫給五星、不給獎勵（Google Play 政策）");
  assert.match(RV, /if \(open != null && open\.isShowing\(\)\) \{ done\(call, "busy"\); return; \}/, "已經開著就不再疊一個");
  assert.match(RV, /call\.reject\("沒有畫面可以顯示評分邀請"\)/, "叫不到就 reject（跟 iOS 約好的介面）");
  assert.match(RV, /setOnDismissListener\(d -> \{ open = null; done\(call, act\[0\]\); \}\)/, "不管按哪顆、還是點外面關掉，都要回 {ok:true}，網頁才不會卡住");
  for (const s of [RV, SH, GRADLE]) assert.ok(!/com\.google\.android\.play|play-services|com\.google\.android\.gms|firebase/i.test(s), "不能加 Google Play／GMS 閉源函式庫（foss.md「不含閉源相依」）");
});

test("〔原始碼〕XQSharePlugin：名稱 XQShare；ACTION_SEND 純文字、系統分享表帶 IntentSender 回報選了哪個 App；只收本 App 的廣播；關掉沒選＝CANCELED", () => {
  assert.match(SH, /@CapacitorPlugin\(name = "XQShare"\)/);
  assert.match(SH, /new Intent\(Intent\.ACTION_SEND\)/);
  assert.match(SH, /send\.setType\("text\/plain"\)/);
  assert.match(SH, /Intent\.createChooser\(send, title, pi\.getIntentSender\(\)\)/);
  assert.match(SH, /new Intent\(ACTION_CHOSEN\)\.setPackage\(a\.getPackageName\(\)\)/, "回報廣播指定只給自己");
  assert.match(SH, /ContextCompat\.RECEIVER_NOT_EXPORTED/, "收廣播不開放給別的 App");
  assert.match(SH, /PendingIntent\.FLAG_MUTABLE/, "Android 12 起要 FLAG_MUTABLE，系統才能把選到的 App 填進來");
  assert.match(SH, /call\.reject\("Share canceled", "CANCELED"\)/);
  assert.match(SH, /postDelayed\([\s\S]*?, 400\);/, "廣播偶爾比回呼晚到：等一下再判斷取消，不誤報");
  assert.match(SH, /startActivityForResult\(call, Intent\.createChooser/);
  assert.match(SH, /@ActivityCallback\s+private void shareDone\(PluginCall call, ActivityResult result\)/);
  /* body()：text、url 接起來（有的 App 只收 EXTRA_TEXT） */
  const m = SH.match(/static String body\(String text, String url\) \{([\s\S]*?)\n    \}/);
  assert.ok(m, "抓得到 body()");
  const js = "(function(text,url){" + m[1].replace(/String /g, "var ").replace(/\.isEmpty\(\)/g, ".length===0").replace(/\.trim\(\)/g, ".trim()").replace(/\.contains\(/g, ".includes(") + "})";
  const body = vm.runInNewContext(js);
  assert.equal(body("一起來下象棋：", "https://x"), "一起來下象棋： https://x");
  assert.equal(body("", "https://x"), "https://x");
  assert.equal(body("看 https://x", "https://x"), "看 https://x", "text 已經有連結就不重複");
  assert.equal(body(null, null), "");
});

test("〔原始碼〕三個檔 LF、沒有控制字元", () => {
  for (const [n, f] of [["MainActivity", "MainActivity.java"], ["XQReviewPlugin", "XQReviewPlugin.java"], ["XQSharePlugin", "XQSharePlugin.java"]]) {
    const raw = fs.readFileSync(path.join(J, f), "utf8");
    assert.ok(!raw.includes("\r"), n + "：LF");
    assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(raw.replace(/[\t\n]/g, "")), n + "：沒有控制字元");
  }
});
