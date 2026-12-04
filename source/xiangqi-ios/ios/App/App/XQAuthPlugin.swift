//
//  XQAuthPlugin.swift
//  象棋千秋：用 Apple 帳號綁定雲端存檔（Capacitor 自訂外掛，JS 名稱 XQAuth）
//
//  W261 第 3 期。帳號後端是 Worker xq-account（API v1 見公開倉庫 issue #310），網頁端拿到 id_token 後自己呼叫 /v1/login。
//  這支只負責「叫出系統的登入畫面、把結果交回網頁端」：
//    signInApple：系統內建的「使用 Apple 登入」（ASAuthorizationAppleIDProvider）。不要名字、不要 email（requestedScopes 空的）。
//                 nonceHash 由網頁端算好（SHA-256(原始 nonce) 的 hex），原始 nonce 不經過這裡。回傳 idToken、code（給 Worker 換 refresh token，刪帳號時撤銷用）。
//    Google 登入在 iPhone 這一期先不做（要用系統網頁登入視窗，等於放寬「外掛不連網」W113 的規則，另開一期再決定）。
//
//  原則：App 自己不連網（連線是系統的 Apple 登入畫面做的）、不讀寫檔案、不存 token；拿到什麼都原樣交給網頁端。
//
//  註冊方式：XQBridgeViewController.swift 的 capacitorDidLoad() 用 NSClassFromString 找到就註冊（跟評分邀請同一個迴圈）；
//  scripts/install-native.js 預設就複製並登記進 Sources。要開 Sign in with Apple 能力（App.entitlements 的 com.apple.developer.applesignin），
//  免費 Personal Team 沒有這個能力，所以 signInApple 只在正式簽章的包能用。
//

import Foundation
import UIKit
import AuthenticationServices
import Capacitor

@objc(XQAuthPlugin)
public class XQAuthPlugin: CAPPlugin, CAPBridgedPlugin, ASAuthorizationControllerDelegate, ASAuthorizationControllerPresentationContextProviding {
    public let identifier = "XQAuthPlugin"
    public let jsName = "XQAuth"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "signInApple", returnType: CAPPluginReturnPromise)
    ]

    private var appleCall: CAPPluginCall?
    private var appleController: ASAuthorizationController?

    @objc func signInApple(_ call: CAPPluginCall) {
        guard let nonce = call.getString("nonceHash"), nonce.count == 64, nonce.allSatisfy({ $0.isHexDigit }) else {
            call.reject("nonceHash 要是 64 碼 hex")
            return
        }
        DispatchQueue.main.async {
            if self.appleCall != nil {
                call.reject("busy", "busy")
                return
            }
            let request = ASAuthorizationAppleIDProvider().createRequest()
            request.requestedScopes = []
            request.nonce = nonce
            let controller = ASAuthorizationController(authorizationRequests: [request])
            controller.delegate = self
            controller.presentationContextProvider = self
            self.appleCall = call
            self.appleController = controller
            controller.performRequests()
        }
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithAuthorization authorization: ASAuthorization) {
        guard let call = appleCall else { return }
        appleCall = nil
        appleController = nil
        guard let credential = authorization.credential as? ASAuthorizationAppleIDCredential,
              let tokenData = credential.identityToken,
              let idToken = String(data: tokenData, encoding: .utf8) else {
            call.reject("failed", "failed")
            return
        }
        let code = credential.authorizationCode.flatMap { String(data: $0, encoding: .utf8) } ?? ""
        call.resolve(["idToken": idToken, "code": code])
    }

    public func authorizationController(controller: ASAuthorizationController, didCompleteWithError error: Error) {
        guard let call = appleCall else { return }
        appleCall = nil
        appleController = nil
        let canceled = (error as? ASAuthorizationError)?.code == .canceled
        call.reject(canceled ? "canceled" : "failed", canceled ? "canceled" : "failed")
    }

    public func presentationAnchor(for controller: ASAuthorizationController) -> ASPresentationAnchor {
        return foregroundWindow()
    }

    private func foregroundWindow() -> UIWindow {
        let scenes = UIApplication.shared.connectedScenes.compactMap { $0 as? UIWindowScene }
        let scene = scenes.first(where: { $0.activationState == .foregroundActive }) ?? scenes.first
        if let window = scene?.windows.first(where: { $0.isKeyWindow }) ?? scene?.windows.first {
            return window
        }
        return UIWindow()
    }
}
