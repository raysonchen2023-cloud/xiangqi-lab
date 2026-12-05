package com.raysonchen.xiangqiqianqiu;

// 象棋千秋 Android 版的帳號登入（W261 Android，12/05）：Capacitor 自訂外掛，JS 名稱 XQAuth，介面跟 iOS 的 XQAuthPlugin.swift（#517）一樣。
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later
//
//   signInGoogle({ nonceHash })  → { idToken, code:"" }
//   signInApple({ nonceHash })   → { idToken, code }
//   失敗 reject，錯誤碼（PluginCall 的 code）只有三種：busy（上一次還沒結束）、canceled（玩家沒登入就回來）、failed（其他）。
//
// 做法：兩家都開系統瀏覽器走網頁登入（OpenID Connect，response_mode=form_post），登入完由帳號 Worker（xq-account，issue #310）的
//   /v1/apple/callback、/v1/google/callback 轉回 xqqianqiu://auth#provider=…&id_token=…&code=…&state=…，AndroidManifest 的 intent-filter 把它交回這個 Activity。
//   為什麼不用 Google 的 Credential Manager／Play services 登入：那是閉源的 Google 函式庫，加進來 foss.md「不含閉源相依」就不符合（W347 評分邀請同一個理由）。
//   Apple 在 Android 本來就沒有系統登入，只能走網頁（用 Services ID）。
//
// 安全：
//   ・nonceHash 由網頁端算好（SHA-256(原始 nonce) 的 hex），原始 nonce 不經過這裡，也不經過瀏覽器；Worker 驗 id_token 時要原始 nonce，
//     所以就算別的 App 也登記 xqqianqiu://auth、攔到這次的 id_token，拿去 /v1/login 也過不了。
//   ・state＝"android."＋這次產生的亂數，回來的 state 不一樣就丟掉（不是這一次發出去的登入）。
//   ・資料在 # 後面（Worker 用 303 轉址），不會進任何伺服器紀錄；這裡不存 token、不連網、不讀寫檔案，拿到什麼都原樣交給網頁端。
//
// 設定值：AUTH_URL（Worker 網址）、GOOGLE_CLIENT_ID（Google「網頁應用程式」OAuth 用戶端）是開發者帳號建好、Worker 部署後才有，空的時候
//   那一家直接 reject failed（網頁端 XQ_ACCT_URL 也還是空的，畫面上根本不會出現登入，所以玩家碰不到）。填好要跟 Worker 的 GOOGLE_AUDS、
//   Apple Services ID 的 Return URL、Google 用戶端的「已授權的重新導向 URI」一致。

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import android.os.Handler;
import android.os.Looper;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.security.SecureRandom;

@CapacitorPlugin(name = "XQAuth")
public class XQAuthPlugin extends Plugin {

    /** 帳號 Worker 的網址（不含結尾斜線），要跟 Apple Services ID 登記的 Return URL 同一個網域。 */
    static final String AUTH_URL = "https://xq-account.preview-w36.workers.dev";   // 12/05 07:4x 部署（#116 有紀錄）
    /** Apple Services ID（Worker wrangler.toml 的 APPLE_SERVICES_ID）。 */
    static final String APPLE_SERVICES_ID = "com.raysonchen.xiangqiqianqiu.signin";
    /** Google「網頁應用程式」OAuth 用戶端 ID（要放進 Worker 的 GOOGLE_AUDS）。 */
    static final String GOOGLE_CLIENT_ID = "179279074727-3ibkc07ivphim819oo1gsji4i848duta.apps.googleusercontent.com";   // 12/05 建（網頁應用程式，重新導向 URI＝AUTH_URL/v1/google/callback）

    static final String RETURN_SCHEME = "xqqianqiu", RETURN_HOST = "auth", STATE_KEY = "android";

    // @PluginMethod 在 Capacitor 的外掛執行緒跑，onNewIntent／onResume 在主執行緒跑：欄位加 volatile，兩邊看到的值一致
    private volatile PluginCall pending;
    private volatile String pendingProvider, pendingState;
    private volatile boolean leftApp;

    /** nonceHash 要是 64 碼 hex（SHA-256），跟 iOS 一樣。 */
    static boolean okNonce(String n) {
        return n != null && n.matches("[0-9a-f]{64}");
    }

    /** 這次登入的 state："android." 加 32 碼 hex 亂數（Worker 收 [A-Za-z0-9_-]{8,128}）。 */
    static String newState() {
        byte[] b = new byte[16];
        new SecureRandom().nextBytes(b);
        StringBuilder s = new StringBuilder(STATE_KEY + ".");
        for (byte x : b) s.append(String.format("%02x", x & 0xff));
        return s.toString();
    }

    /** 組登入網址；設定值不齊就回 null。 */
    static String authorizeUrl(String provider, String authUrl, String nonceHash, String state) {
        if (authUrl == null || authUrl.isEmpty()) return null;
        String cb = authUrl.replaceAll("/+$", "") + "/v1/" + provider + "/callback";
        Uri.Builder u;
        if ("apple".equals(provider)) {
            if (APPLE_SERVICES_ID.isEmpty()) return null;
            u = Uri.parse("https://appleid.apple.com/auth/authorize").buildUpon()
                .appendQueryParameter("client_id", APPLE_SERVICES_ID)
                .appendQueryParameter("response_type", "code id_token");   // 不帶 scope＝不要名字、不要 email（跟 iOS requestedScopes 空的一樣）
        } else if ("google".equals(provider)) {
            if (GOOGLE_CLIENT_ID.isEmpty()) return null;
            u = Uri.parse("https://accounts.google.com/o/oauth2/v2/auth").buildUpon()
                .appendQueryParameter("client_id", GOOGLE_CLIENT_ID)
                .appendQueryParameter("response_type", "id_token")
                .appendQueryParameter("scope", "openid")   // 只要 sub，不要 email、profile
                .appendQueryParameter("prompt", "select_account");
        } else return null;
        return u.appendQueryParameter("redirect_uri", cb)
            .appendQueryParameter("response_mode", "form_post")
            .appendQueryParameter("nonce", nonceHash)
            .appendQueryParameter("state", state)
            .build().toString();
    }

    /** 解析 xqqianqiu://auth#provider=…&id_token=…&code=…&state=…；不是這個網址回 null。 */
    static JSObject parseReturn(Uri data) {
        if (data == null || !RETURN_SCHEME.equals(data.getScheme()) || !RETURN_HOST.equals(data.getHost())) return null;
        String frag = data.getEncodedFragment();
        if (frag == null || frag.isEmpty()) return null;
        Uri q = Uri.parse("x://x?" + frag);   // 借 Uri 的查詢字串解析（會做 URL 解碼）
        JSObject r = new JSObject();
        r.put("provider", nz(q.getQueryParameter("provider")));
        r.put("idToken", nz(q.getQueryParameter("id_token")));
        r.put("code", nz(q.getQueryParameter("code")));
        r.put("state", nz(q.getQueryParameter("state")));
        return r;
    }

    private static String nz(String s) { return s == null ? "" : s; }

    @PluginMethod
    public void signInGoogle(PluginCall call) { start(call, "google"); }

    @PluginMethod
    public void signInApple(PluginCall call) { start(call, "apple"); }

    private void start(PluginCall call, String provider) {
        String nonce = call.getString("nonceHash");
        if (!okNonce(nonce)) { call.reject("nonceHash 要是 64 碼 hex", "failed"); return; }
        if (pending != null) { call.reject("busy", "busy"); return; }
        Activity a = getActivity();
        String state = newState();
        String url = authorizeUrl(provider, AUTH_URL, nonce, state);
        if (a == null || url == null) { call.reject("failed", "failed"); return; }
        call.setKeepAlive(true);
        pendingProvider = provider;   // 先放 provider、state，最後才放 pending：handleOnNewIntent 看到 pending 時兩個一定已經有值
        pendingState = state;
        leftApp = false;
        pending = call;
        try {
            a.startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)).addCategory(Intent.CATEGORY_BROWSABLE));
            leftApp = true;
        } catch (ActivityNotFoundException | SecurityException e) {
            done(null, "failed");
        }
    }

    /** 瀏覽器轉回 xqqianqiu://auth：singleTask 的 MainActivity 收到 onNewIntent，Capacitor 轉到這裡。 */
    @Override
    protected void handleOnNewIntent(Intent intent) {
        super.handleOnNewIntent(intent);
        JSObject r = intent == null ? null : parseReturn(intent.getData());
        if (r == null || pending == null) return;
        // state 不一樣＝不是這一次發出去的登入（例如上一次沒登完、瀏覽器分頁晚到）：不把這一次打成 failed。
        // 玩家既然已經回到 App，接著的 handleOnResume 會在 1.5 秒後把這一次當「取消」結束（不能一直掛著，不然下一次登入會一直是 busy）
        if (!pendingState.equals(r.getString("state"))) return;
        if (!pendingProvider.equals(r.getString("provider")) || r.getString("idToken", "").isEmpty()) {
            done(null, "failed");
            return;
        }
        JSObject out = new JSObject();
        out.put("idToken", r.getString("idToken"));
        out.put("code", r.getString("code", ""));
        done(out, null);
    }

    /** 玩家在瀏覽器沒登入就切回來：等一下，onNewIntent 沒帶結果回來就算取消（onNewIntent 會比 onResume 先到）。 */
    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        if (pending == null || !leftApp) return;
        final PluginCall c = pending;
        new Handler(Looper.getMainLooper()).postDelayed(() -> { if (pending == c) done(null, "canceled"); }, 1500);
    }

    private void done(JSObject ok, String err) {
        PluginCall c = pending;
        pending = null;
        pendingProvider = null;
        pendingState = null;
        leftApp = false;
        if (c == null) return;
        c.setKeepAlive(false);
        if (ok != null) c.resolve(ok);
        else c.reject(err, err);
        try { getBridge().releaseCall(c); } catch (RuntimeException e) { }
    }
}
