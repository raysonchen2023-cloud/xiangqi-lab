/* W261 Android（12/05）：帳號登入外掛 XQAuthPlugin（JS 名稱 XQAuth，介面同 iOS #517：signInGoogle／signInApple({nonceHash}) 回 {idToken,code}，
   失敗只 reject busy／canceled／failed）。兩家都開系統瀏覽器走網頁登入，由帳號 Worker 的 /v1/<家>/callback 轉回 xqqianqiu://auth#…。
   ① 共用 MainActivity 與離線變體 offline-26120901 都註冊 XQAuthPlugin；build-variant.js 的 nativeGapMissing 缺口 0、變體設定檔雜湊一致
   ② 外掛原始碼：兩個方法、錯誤碼只有三種、nonceHash 驗 64 碼 hex、state 帶 android. 鍵且回來要相符、Apple 不帶 scope、Google 只要 openid、都用 form_post
   ③ 建置設定沒加閉源相依（Credential Manager、Play services、googleid）：foss.md「不含閉源相依」
   ④ AndroidManifest：MainActivity（singleTask）有 VIEW＋BROWSABLE、xqqianqiu://auth 的 intent-filter
   ⑤ Worker：wrangler.toml 的 AUTH_RETURNS 有 android＝xqqianqiu://auth，實際打 /v1/apple/callback、/v1/google/callback 用 android. 的 state 會 303 轉回 App（資料在 # 後面）
   ⑥ 改壞驗證：變體拿掉註冊、AUTH_RETURNS 拿掉 android，都抓得到
   瀏覽器登入整趟（真的 Apple／Google 帳號）要等開發者建好 Services ID、OAuth 用戶端、Worker 部署後，在模擬器另外驗。
   用法 node --test xiangqi-lab/tools/test-w261-android-auth-1205.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), crypto = require("crypto");
const { pathToFileURL } = require("url");
const SRC = path.join(__dirname, "..", ".."), LAB = path.join(__dirname, "..");
const AND = path.join(SRC, "xiangqi-android");
const PKG = path.join("android", "app", "src", "main", "java", "com", "raysonchen", "xiangqiqianqiu");
const rd = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const NAME = "offline-26120901";
/* 變體資料夾：run-tests 的暫存副本不帶它，改從掛在 xiangqi-lab/site（＝倉庫根目錄）底下找（跟 test-w353-offline-variant-1205 同一套） */
const VDIR = [path.join(SRC, "xiangqi-android-variants"), path.join(LAB, "site", "source", "xiangqi-android-variants")].find((d) => fs.existsSync(path.join(d, NAME)));
const { nativeGapMissing, MAIN_ACT } = require(path.join(AND, "scripts", "build-variant.js"));
const BASE = rd(path.join(AND, "android", MAIN_ACT));
const AUTH = rd(path.join(AND, PKG, "XQAuthPlugin.java"));
const GRADLE = rd(path.join(AND, "android", "app", "build.gradle"));
const MANI = rd(path.join(AND, "android", "app", "src", "main", "AndroidManifest.xml"));
const TOML = rd(path.join(LAB, "tools", "xq-account", "wrangler.toml"));
const REG = "registerPlugin(XQAuthPlugin.class);";

test("① 共用 MainActivity 與離線變體都註冊 XQAuthPlugin，變體缺口 0、雜湊一致", () => {
  assert.ok(BASE.includes(REG), "共用 MainActivity 少了 " + REG);
  assert.ok(VDIR, "找不到變體 " + NAME);
  const V = path.join(VDIR, NAME), mine = rd(path.join(V, "android", MAIN_ACT));
  assert.ok(mine.includes(REG), "變體 MainActivity 少了 " + REG);
  assert.deepEqual(nativeGapMissing(BASE, mine), []);
  /* 要在 super.onCreate 之前註冊，Bridge 建立時才會載入 */
  for (const s of [BASE, mine]) assert.ok(s.indexOf(REG) < s.indexOf("super.onCreate(savedInstanceState);"), "registerPlugin 要在 super.onCreate 之前");
  const M = JSON.parse(fs.readFileSync(path.join(V, "VARIANT-MANIFEST.json"), "utf8"));
  assert.ok(M.androidNativeFixes.includes("auth-plugin"));
  for (const [f, h] of Object.entries(M.native)) assert.equal(crypto.createHash("sha256").update(fs.readFileSync(path.join(V, f))).digest("hex"), h, f + " 雜湊跟設定檔不同");
});

test("② 外掛：介面同 iOS、錯誤碼只有 busy／canceled／failed、state 與 nonce 都有核對、Apple 不要名字 email、Google 只要 openid", () => {
  assert.match(AUTH, /@CapacitorPlugin\(name = "XQAuth"\)/);
  for (const m of ["signInGoogle", "signInApple"]) assert.match(AUTH, new RegExp("@PluginMethod\\s+public void " + m + "\\(PluginCall call\\)"), "少了 " + m);
  const codes = [...AUTH.matchAll(/reject\([^;]*?,\s*"([a-z]+)"\)/g)].map((x) => x[1]);
  assert.ok(codes.length >= 3);
  assert.deepEqual([...new Set(codes)].filter((c) => !["busy", "canceled", "failed"].includes(c)), [], "錯誤碼只能是 busy／canceled／failed");
  assert.ok(AUTH.includes('done(null, "canceled")') && AUTH.includes('call.reject("busy", "busy")'));
  assert.ok(AUTH.includes('n.matches("[0-9a-f]{64}")'), "nonceHash 要驗 64 碼 hex");
  assert.ok(/STATE_KEY = "android"/.test(AUTH) && AUTH.includes("pendingState.equals(r.getString(\"state\"))"), "state 回來要跟發出去的一樣");
  assert.ok(AUTH.includes("pendingProvider.equals(r.getString(\"provider\"))"), "provider 回來要跟發出去的一樣");
  /* c96c3251 的兩個行為：state 不符直接 return（排在 provider 檢查、done(null, "failed") 之前，不把這一次打成 failed）；
     start() 先放 provider、state，最後才放 pending（handleOnNewIntent 看到 pending 時兩個一定有值） */
  const ni = AUTH.slice(AUTH.indexOf("protected void handleOnNewIntent"), AUTH.indexOf("protected void handleOnResume"));
  const stateIx = ni.indexOf('if (!pendingState.equals(r.getString("state"))) return;');
  assert.ok(stateIx > 0, "state 不符要直接 return");
  assert.ok(stateIx < ni.indexOf("pendingProvider.equals") && stateIx < ni.indexOf('done(null, "failed")'), "state 檢查要在 provider 檢查和 failed 之前");
  const st = AUTH.slice(AUTH.indexOf("private void start("), AUTH.indexOf("a.startActivity("));
  assert.ok(st.indexOf("pending = call;") > st.indexOf("pendingProvider = provider;") && st.indexOf("pending = call;") > st.indexOf("pendingState = state;"), "pending 要最後才放");
  assert.match(AUTH, /private volatile PluginCall pending;/, "跨執行緒的欄位要 volatile");
  /* 組網址：兩家都 form_post＋nonce＋state，回呼走 Worker 的 /v1/<家>/callback */
  for (const s of ['"response_mode", "form_post"', '"nonce", nonceHash', '"state", state', '"/v1/" + provider + "/callback"']) assert.ok(AUTH.includes(s), "少了 " + s);
  const apple = AUTH.slice(AUTH.indexOf('if ("apple".equals(provider))'), AUTH.indexOf('} else if ("google".equals(provider))'));
  assert.ok(apple.includes('"response_type", "code id_token"') && !/"scope"/.test(apple), "Apple 要 code＋id_token、不帶 scope");
  const google = AUTH.slice(AUTH.indexOf('} else if ("google".equals(provider))'), AUTH.indexOf("} else return null;"));
  assert.ok(google.includes('"scope", "openid"') && google.includes('"response_type", "id_token"') && !/email|profile"/.test(google.replace(/\/\/.*$/gm, "")), "Google 只要 openid");
  /* 外掛不連網、不存 token */
  assert.ok(!/HttpURLConnection|OkHttp|SharedPreferences|FileOutputStream/.test(AUTH), "外掛不連網、不存東西");
  assert.ok(!/\r/.test(AUTH));
});

test("③ 建置設定沒加閉源相依（foss.md）", () => {
  assert.ok(!/play-services|androidx\.credentials|googleid|com\.google\.android\.gms/.test(GRADLE), "build.gradle 加了閉源的 Google 登入函式庫");
  assert.ok(!/com\.google\.android\.gms|androidx\.credentials/.test(AUTH));
});

test("④ AndroidManifest：singleTask 的 MainActivity 收 xqqianqiu://auth", () => {
  const act = MANI.slice(MANI.indexOf('android:name=".MainActivity"'), MANI.indexOf("</activity>"));
  assert.match(MANI.slice(0, MANI.indexOf("</activity>")), /android:launchMode="singleTask"/);
  const f = act.slice(act.indexOf("android.intent.action.VIEW") - 80);
  for (const s of ['android.intent.action.VIEW', 'android.intent.category.DEFAULT', 'android.intent.category.BROWSABLE', 'android:scheme="xqqianqiu"', 'android:host="auth"']) assert.ok(f.includes(s), "intent-filter 少了 " + s);
});

/* ⑤ Worker：照 wrangler.toml 的 AUTH_RETURNS 實打回呼 */
function tomlReturns(t) { const m = t.match(/^AUTH_RETURNS = '(.*)'$/m); assert.ok(m, "wrangler.toml 找不到 AUTH_RETURNS"); return m[1]; }
async function cb(returns, provider, state) {
  const W = await import(pathToFileURL(path.join(LAB, "tools", "xq-account", "worker.js")).href);
  const body = new URLSearchParams({ id_token: "IDT", code: "CODE", state }).toString();
  const req = new Request("https://xq-account.example/v1/" + provider + "/callback", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body });
  const env = { AUTH_RETURNS: returns, ALLOW_ORIGINS: "", SAVES: {}, SESSION_SECRET: "s".repeat(40), UID_PEPPER: "p".repeat(40) };   /* Worker 沒設這兩個密鑰一律回 503，測試給假的 */
  const r = await (W.handle || W.default.fetch)(req, env);
  return { status: r.status, loc: r.headers.get("location") };
}
test("⑤ Worker：android. 的 state 轉回 xqqianqiu://auth#…（Apple、Google 都一樣）", async () => {
  const R = tomlReturns(TOML);
  assert.equal(JSON.parse(R).android, "xqqianqiu://auth");
  /* 外掛的 Google 用戶端 ID 要在 Worker 的 GOOGLE_AUDS 裡，不然 id_token 的 aud 對不上、登入一律 401 */
  const gid = (AUTH.match(/GOOGLE_CLIENT_ID = "([^"]*)"/) || [])[1];
  const auds = ((TOML.match(/^GOOGLE_AUDS = "(.*)"$/m) || [])[1] || "").split(",").map((x) => x.trim());
  assert.ok(gid, "外掛的 GOOGLE_CLIENT_ID 是空的（12/05 起已建好用戶端，不該再空）");
  assert.ok(auds.includes(gid), "外掛的 GOOGLE_CLIENT_ID 不在 wrangler.toml 的 GOOGLE_AUDS");
  for (const p of ["apple", "google"]) {
    const r = await cb(R, p, "android.0123456789abcdef0123456789abcdef");
    assert.equal(r.status, 303, p);
    assert.ok(r.loc.startsWith("xqqianqiu://auth#"), r.loc);
    const q = new URLSearchParams(r.loc.slice(r.loc.indexOf("#") + 1));
    assert.equal(q.get("provider"), p);
    assert.equal(q.get("id_token"), "IDT");
    assert.equal(q.get("state"), "android.0123456789abcdef0123456789abcdef");
  }
});

test("⑥ 改壞驗證：變體拿掉註冊、AUTH_RETURNS 拿掉 android，都抓得到", async () => {
  const mine = rd(path.join(VDIR, NAME, "android", MAIN_ACT));
  const bad = mine.replace(/^\s*registerPlugin\(XQAuthPlugin\.class\);.*\n/m, "");
  assert.notEqual(bad, mine, "突變沒套上");
  assert.deepEqual(nativeGapMissing(BASE, bad), [REG.replace(/;$/, "")]);
  const R = JSON.parse(tomlReturns(TOML));
  delete R.android;
  assert.equal((await cb(JSON.stringify(R), "apple", "android.0123456789abcdef0123456789abcdef")).status, 400, "沒登記 android 的鍵要擋");
});
