package com.raysonchen.xiangqiqianqiu;

// 象棋千秋 Android 版的系統分享表（W348，12/04）。
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later
//
// 為什麼：設定頁「分享給朋友」要叫出系統分享表、帶 Google Play 商店連結。Android 的 WebView 沒有 navigator.share，
// iOS 由 native-bridge.js 的 XQNative.share 走 @capacitor/share；Android 不另裝套件，用系統的 ACTION_SEND 自己接。
// 網頁呼叫 XQNative.share({ title, text, url })（MainActivity.NATIVE_BRIDGE_JS 轉到這裡的 share）：
//   選了 App ＝ resolve { ok:true, app:"<套件名>" }；沒選就關掉＝reject，code "CANCELED"（橋把它變成 name＝AbortError 的錯誤）。
// 怎麼知道有沒有選：系統分享表選了目標時，會把 EXTRA_CHOSEN_COMPONENT 送到我們給的 PendingIntent（只送回本 App 的廣播）；
// 分享表關掉回來時（onActivityResult）還沒收到就算取消。分享表大多回 RESULT_CANCELED，所以不看結果碼。

import android.app.Activity;
import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Build;
import android.os.Handler;
import android.os.Looper;
import androidx.activity.result.ActivityResult;
import androidx.core.content.ContextCompat;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.ActivityCallback;
import com.getcapacitor.annotation.CapacitorPlugin;

@CapacitorPlugin(name = "XQShare")
public class XQSharePlugin extends Plugin {

    static final String ACTION_CHOSEN = "com.raysonchen.xiangqiqianqiu.XQ_SHARE_CHOSEN";

    private volatile String chosen;
    private BroadcastReceiver receiver;

    @Override
    public void load() {
        receiver = new BroadcastReceiver() {
            @Override
            public void onReceive(Context c, Intent i) {
                ComponentName cn = i.getParcelableExtra(Intent.EXTRA_CHOSEN_COMPONENT);
                chosen = cn != null ? cn.getPackageName() : "";
            }
        };
        try {
            ContextCompat.registerReceiver(getContext(), receiver, new IntentFilter(ACTION_CHOSEN), ContextCompat.RECEIVER_NOT_EXPORTED);
        } catch (RuntimeException e) {
            receiver = null;   // 收不到就只能分辨「回來了」，回來一律算分享過（不誤報取消）
        }
    }

    /** 分享的文字：text 和 url 接在一起（有的 App 只收 EXTRA_TEXT）。 */
    static String body(String text, String url) {
        String t = text == null ? "" : text.trim(), u = url == null ? "" : url.trim();
        if (u.isEmpty()) return t;
        if (t.isEmpty()) return u;
        return t.contains(u) ? t : t + " " + u;
    }

    @PluginMethod
    public void share(PluginCall call) {
        Activity a = getActivity();
        String title = call.getString("title", "");
        String b = body(call.getString("text", ""), call.getString("url", ""));
        if (a == null || b.isEmpty()) { call.reject("沒有可以分享的內容"); return; }
        Intent send = new Intent(Intent.ACTION_SEND);
        send.setType("text/plain");
        send.putExtra(Intent.EXTRA_TEXT, b);
        if (title != null && !title.isEmpty()) send.putExtra(Intent.EXTRA_SUBJECT, title);
        Intent cb = new Intent(ACTION_CHOSEN).setPackage(a.getPackageName());
        int flags = PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0);
        PendingIntent pi = PendingIntent.getBroadcast(a, 0, cb, flags);
        chosen = null;
        try {
            startActivityForResult(call, Intent.createChooser(send, title, pi.getIntentSender()), "shareDone");
        } catch (RuntimeException e) {
            call.reject("叫不出分享表", e);
        }
    }

    @ActivityCallback
    private void shareDone(PluginCall call, ActivityResult result) {
        if (call == null) return;
        String app = chosen;
        if (app != null) chosen = null;
        if (app != null || receiver == null) { finish(call, app); return; }
        // 系統送「選了哪個 App」的廣播，偶爾比分享表關掉的回呼晚一點到：等 400 毫秒再看一次，還沒有才算取消
        new Handler(Looper.getMainLooper()).postDelayed(() -> {
            String late = chosen;
            chosen = null;
            if (late == null) call.reject("Share canceled", "CANCELED");
            else finish(call, late);
        }, 400);
    }

    private static void finish(PluginCall call, String app) {
        JSObject r = new JSObject();
        r.put("ok", true);
        r.put("app", app == null ? "" : app);
        call.resolve(r);
    }

    @Override
    protected void handleOnDestroy() {
        try { if (receiver != null) getContext().unregisterReceiver(receiver); } catch (RuntimeException e) { }
        receiver = null;
    }
}
