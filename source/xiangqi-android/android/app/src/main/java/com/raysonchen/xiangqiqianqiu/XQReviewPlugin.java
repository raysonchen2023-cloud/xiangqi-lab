package com.raysonchen.xiangqiqianqiu;

// 象棋千秋 Android 版的評分邀請（W347，12/04）。
// Copyright (c) 2026 陳泓昇 (Chen Hung-Sheng)．SPDX-License-Identifier: GPL-3.0-or-later
//
// 為什麼不用 Google 的 Play In-App Review：那是閉源的 Google 函式庫，加進來 foss.md「不含閉源相依」就不符合，
// F-Droid 路線也要另做變體。開發者 12/04 選單選「自己的小視窗＋開商店頁」：跳我們自己的小視窗，玩家按「去評分」才開 Google Play 商店頁。
// 介面跟 iOS 的 XQReview 外掛一樣（網頁 07rv-review.js 用 XQNative.plug("XQReview").requestReview() 叫）：
//   requestReview({ lang })   lang：zh 或 en；沒給就照手機語言。回 { ok:true, action }，action＝rate（開了商店頁）／later／dismiss。
//                             同一時間已經有一個小視窗開著就不再開，回 { ok:true, action:"busy" }；沒有畫面可以顯示就 reject。
// 什麼時候叫、多久叫一次由網頁層管（贏棋、解完每日題後才叫，對局中不叫，自己限頻）。這裡只負責顯示和開商店頁。
// 文字不寫「給五星」、不給獎勵（Google Play 政策不准誘導評分）。

import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.Uri;
import com.getcapacitor.JSObject;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.util.Locale;

@CapacitorPlugin(name = "XQReview")
public class XQReviewPlugin extends Plugin {

    static final String[] ZH = { "喜歡象棋千秋嗎？", "玩得開心的話，到 Google Play 留個評分，能讓更多人找到這款遊戲。", "去評分", "下次再說" };
    static final String[] EN = { "Enjoying Xiangqi Qianqiu?", "If you're having fun, a rating on Google Play helps more players find the game.", "Rate it", "Not now" };

    private AlertDialog open;

    /** lang 有給就照它（en 開頭＝英文），沒給照手機語言。 */
    static boolean isEnglish(String lang) {
        String l = lang != null && !lang.isEmpty() ? lang : Locale.getDefault().getLanguage();
        return l.toLowerCase(Locale.ROOT).startsWith("en");
    }

    /** 先開 Play 商店 App（market://），沒有商店 App 就開網頁版商店。 */
    static Intent[] storeIntents(String pkg) {
        Intent market = new Intent(Intent.ACTION_VIEW, Uri.parse("market://details?id=" + pkg));
        Intent web = new Intent(Intent.ACTION_VIEW, Uri.parse("https://play.google.com/store/apps/details?id=" + pkg));
        return new Intent[] { market, web };
    }

    private void openStore(Activity a) {
        for (Intent i : storeIntents(a.getPackageName())) {
            try {
                a.startActivity(i);
                return;
            } catch (ActivityNotFoundException e) {
                // 換下一個
            }
        }
    }

    private static void done(PluginCall call, String action) {
        JSObject r = new JSObject();
        r.put("ok", true);
        r.put("action", action);
        call.resolve(r);
    }

    @PluginMethod
    public void requestReview(final PluginCall call) {
        final Activity a = getActivity();
        if (a == null || a.isFinishing()) {
            call.reject("沒有畫面可以顯示評分邀請");
            return;
        }
        final String[] t = isEnglish(call.getString("lang", "")) ? EN : ZH;
        a.runOnUiThread(() -> {
            if (open != null && open.isShowing()) { done(call, "busy"); return; }
            final String[] act = { "dismiss" };
            try {
                open = new AlertDialog.Builder(a)
                    .setTitle(t[0])
                    .setMessage(t[1])
                    .setPositiveButton(t[2], (d, w) -> { act[0] = "rate"; openStore(a); })
                    .setNegativeButton(t[3], (d, w) -> act[0] = "later")
                    .setOnDismissListener(d -> { open = null; done(call, act[0]); })
                    .create();
                open.show();
            } catch (RuntimeException e) {
                open = null;
                call.reject("評分邀請顯示失敗", e);
            }
        });
    }

    @Override
    protected void handleOnDestroy() {
        try { if (open != null) open.dismiss(); } catch (RuntimeException e) { }
        open = null;
    }
}
