//
//  XQReviewPlugin.swift
//  象棋千秋：App 內評分邀請（Capacitor 自訂外掛，JS 名稱 XQReview）
//
//  W347（開發者 12/04 選單「兩個都加（推薦）」）。網頁端 xiangqi-db/m/07rv-review.js 在跟電腦贏棋、當天每日同題自己解出來之後，
//  照它自己的限頻（至少 3 次好結果、隔 60 天、一年最多 3 次）呼叫 XQNative.plug("XQReview").requestReview()。
//  這裡只請系統顯示評分視窗：要不要真的顯示、一年幾次，由系統決定（App Store 版一年最多 3 次；TestFlight 不會顯示；模擬器顯示的是假視窗）。
//  跟 Android（Play In-App Review）約好：系統沒顯示也回 {ok:true}，叫不到（沒有前景視窗）就 reject。
//
//  原則：不連網、不讀寫檔案、不送資料。評了幾顆星、寫了什麼，App 看不到。
//
//  註冊方式：XQBridgeViewController.swift 的 capacitorDidLoad() 用 NSClassFromString 找到就註冊（跟 Game Center、小工具同一個迴圈）；
//  scripts/install-native.js 預設就複製並登記進 Sources（免費帳號也能用）。
//

import Foundation
import UIKit
import StoreKit
import Capacitor

@objc(XQReviewPlugin)
public class XQReviewPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "XQReviewPlugin"
    public let jsName = "XQReview"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "requestReview", returnType: CAPPluginReturnPromise)
    ]

    @objc func requestReview(_ call: CAPPluginCall) {
        DispatchQueue.main.async {
            let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
            guard let scene = scenes.first(where: { $0.activationState == .foregroundActive }) else {
                call.reject("沒有前景視窗")
                return
            }
            if #available(iOS 16.0, *) {
                AppStore.requestReview(in: scene)
            } else {
                SKStoreReviewController.requestReview(in: scene)
            }
            call.resolve(["ok": true])
        }
    }
}
