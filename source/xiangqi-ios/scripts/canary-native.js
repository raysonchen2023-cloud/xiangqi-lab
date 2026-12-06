#!/usr/bin/env node
/* iOS 原生檢查 check-native.js 的金絲雀（AGENTS.md「P0 出口驗證要難作假」，開發者 2026-11-23：「ios金絲雀也要做」「壞樣本能自己製作…加入金絲雀比較深層的判斷」）
   做法：把 source/xiangqi-ios（不含 node_modules）和 check-native 會讀的網頁檔（source/xiangqi-db/m/07gc-native.js、01-board.js）
     整份複製到暫存資料夾，在副本上一次改壞一處，再用「複製過去、內容一模一樣的」check-native.js 檢查。
     每一個壞樣本都必須被判失敗（結束代碼 1），而且錯誤裡要有那一條判斷的字；乾淨的副本必須全過。
   壞樣本對應的都是 11/17 App Store 審查修過的 P1、或之後加的原生能力（本機伺服器驗證、畫面只在驗證通過後載入、外掛不連網、不讀玩家 ID…）。
   會改到兩份 Swift 的壞樣本（native/ios 和 ios/App/App）兩份一起改，只讓要測的那一條抓得到；「兩份相同」另外有一個只改一份的壞樣本。
   用法：node scripts/canary-native.js [--only <名稱,…>] [--out <收據.json>] [--against <建包專案，例如 ~/xiangqi-ios>]
   在哪裡跑（W236）：倉庫工作樹（main 或要驗的標籤）的 source/xiangqi-ios，不要在建包專案 ~/xiangqi-ios 跑；最上層有 output 資料夾、build 開頭的資料夾、.ipa、.xcarchive 會直接判測試不成立
   結束代碼：0 乾淨的全過、每個壞樣本都被抓到；4 有壞樣本沒被抓到（檢查失靈，check-native 的結果不可信）；2 測試不成立（乾淨的沒過、做壞樣本失敗、參數錯） */
"use strict";
const fs = require("fs"), path = require("path"), os = require("os"), crypto = require("crypto"), cp = require("child_process");
const IOS = path.join(__dirname, ".."), REPO = path.join(IOS, "..", "..");
const CHECK = path.join(__dirname, "check-native.js");
const sha256 = (b) => crypto.createHash("sha256").update(b).digest("hex");
const toolSha = (p) => sha256(Buffer.from(fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"), "utf8"));
const WEBFILES = ["source/xiangqi-db/m/07gc-native.js", "source/xiangqi-db/m/01-board.js"];

/* 在副本裡改檔：f＝相對 source/xiangqi-ios 的路徑；fn(舊內容)→新內容；內容沒變就是做壞樣本失敗 */
function edit(R, f, fn) {
  const p = path.join(R, "source", "xiangqi-ios", ...f.split("/"));
  if (!fs.existsSync(p)) return false;
  const s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"), t = fn(s);   /* #135 審查（不擋）：Windows autocrlf 取出的副本先換 LF，要改的那段才找得到 */
  if (t === s) throw new Error(f + " 沒有改到（要改的那段不見了？）");
  fs.writeFileSync(p, t); return true;
}
/* 改 source/xiangqi-ios 以外的檔（相對倉庫根目錄），例如 check-native 讀的網頁檔 */
function editRepo(R, f, fn) {
  const p = path.join(R, ...f.split("/"));
  if (!fs.existsSync(p)) throw new Error("找不到 " + f);
  const s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"), t = fn(s);
  if (t === s) throw new Error(f + " 沒有改到（要改的那段不見了？）");
  fs.writeFileSync(p, t);
}
/* 兩份 Swift 一起改（ios/App/App 沒有這支就只改 native/ios） */
const both = (name, fn) => (R) => { const a = edit(R, "native/ios/" + name, fn); edit(R, "ios/App/App/" + name, fn); if (!a) throw new Error("找不到 native/ios/" + name) };
const rep = (from, to) => (s) => { if (!s.includes(from)) throw new Error("找不到「" + from.slice(0, 40) + "」"); return s.replace(from, to) };
const repLast = (from, to) => (s) => { const i = s.lastIndexOf(from); if (i < 0) throw new Error("找不到「" + from.slice(0, 40) + "」"); return s.slice(0, i) + to + s.slice(i + from.length) };
const repAll = (from, to) => (s) => { if (!s.includes(from)) throw new Error("找不到「" + from.slice(0, 40) + "」"); return s.split(from).join(to) };
/* 在某個函式的開頭大括號後面插一行 */
const inFunc = (sig, line) => (s) => { const i = s.indexOf(sig); if (i < 0) throw new Error("找不到函式 " + sig); const j = s.indexOf("{", i); return s.slice(0, j + 1) + "\n        " + line + s.slice(j + 1) };
/* 在某個函式裡（從簽名起算）換掉第一個出現的字 */
const repIn = (sig, from, to) => (s) => { const i = s.indexOf(sig); if (i < 0) throw new Error("找不到函式 " + sig); const j = s.indexOf(from, i); if (j < 0) throw new Error(sig + " 裡找不到「" + from + "」"); return s.slice(0, j) + to + s.slice(j + from.length) };
/* 在檔案最後一個「}」前面加一段 */
const beforeEnd = (code) => (s) => { const i = s.lastIndexOf("}"); return s.slice(0, i) + code + "\n" + s.slice(i) };
const SRV = "XQLoopbackServer.swift", VC = "XQBridgeViewController.swift", GC = "XQGameCenterPlugin.swift", WD = "XQWidgetDataPlugin.swift", SP = "XQSpeechPlugin.swift", WG = "native/ios-widget/";
const GCWEB = "source/xiangqi-db/m/07gc-native.js", BOARD = "source/xiangqi-db/m/01-board.js";

/* 副本裡的路徑（相對 source/xiangqi-ios） */
const iosp = (R, f) => path.join(R, "source", "xiangqi-ios", ...f.split("/"));
/* #135 複審④：要有 node_modules/@capacitor/ios 才跑的判斷——在副本裡做一份「合格」的假 Capacitor，再照參數弄壞一處 */
function capFake(R, o = {}) {
  const d = iosp(R, "node_modules/@capacitor/ios/Capacitor/Capacitor"); fs.mkdirSync(d, { recursive: true });
  fs.writeFileSync(path.join(d, "CAPBridgeViewController.swift"), "open class CAPBridgeViewController: UIViewController {\n    override open func loadView() {\n        " + (o.lv || "capacitorBridge = CapacitorBridge(x)\n        capacitorDidLoad()") + "\n    }\n    override open func viewDidLoad() {\n        " + (o.vdl || "super.viewDidLoad()\n        loadWebView()") + "\n    }\n    " + (o.lwv || "public final func loadWebView() {}") + "\n    open func capacitorDidLoad() {}\n}\n");
  fs.writeFileSync(path.join(d, "CapacitorBridge.swift"), "open class CapacitorBridge {\n    " + (o.reg || "public func registerPluginInstance(_ pluginInstance: CAPPlugin) {}") + "\n}\n");
}
/* #135 複審④：Game Center／小工具「已裝進 Xcode」才跑的判斷——pbxproj 登記兩支外掛、把外掛複製進 ios/App/App、Info.plist 加網址 */
function gcInstalled(R) {
  fs.appendFileSync(iosp(R, "ios/App/App.xcodeproj/project.pbxproj"), "\n/* XQGameCenterPlugin.swift */\n/* XQWidgetDataPlugin.swift */\n");
  for (const f of [GC, WD]) fs.copyFileSync(iosp(R, "native/ios/" + f), iosp(R, "ios/App/App/" + f));
  const ip = iosp(R, "ios/App/App/Info.plist"), s = fs.readFileSync(ip, "utf8").replace(/\r\n/g, "\n");   /* #262 第五輪：Windows autocrlf 的副本是 CRLF，不先換 LF 下面那段找不到、網址就沒加上 */ if (!s.includes("<string>xqqianqiu</string>")) fs.writeFileSync(ip, s.replace("</dict>\n</plist>", "\t<key>XQScheme</key>\n\t<string>xqqianqiu</string>\n</dict>\n</plist>"));
}
/* 每一個壞樣本：break 在副本上弄壞一處；expect 是 check-native 錯誤（✘ 那一行）裡要出現的字 */
/* #204 第四輪：Swift 設定鎖放寬型壞樣本的小工具（pbxproj 在 Debug 目標那組 SWIFT_VERSION 後面插一行；debug.xcconfig 加一行、改 CAPACITOR_DEBUG 那行；#include 引用不掃描的 ios/XQInc/） */
const PBXF = "ios/App/App.xcodeproj/project.pbxproj";
const pbxAdd = (line) => (R) => edit(R, PBXF, rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\t" + line));
const xcAdd = (line) => (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n" + line + "\n");
const xcCap = (to) => (R) => edit(R, "ios/debug.xcconfig", rep("CAPACITOR_DEBUG = true", to));
const xcHidden = (inc) => (R) => { xcAdd(inc)(R); fs.mkdirSync(iosp(R, "ios/XQInc"), { recursive: true }); fs.writeFileSync(iosp(R, "ios/XQInc/extra.xcconfig"), "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n") };
/* pbxproj 的 debug.xcconfig 參照改到 ios/App 底下的子資料夾：bad 那份有壞旗標、ok 那份乾淨（放寬後讀到 ok 那份就會放行） */
const xcRefTo = (p, bad, ok) => (R) => { if (bad && ok && path.resolve(iosp(R, bad)) === path.resolve(iosp(R, ok))) throw new Error("這台的檔案系統分不出 " + bad + " 和 " + ok + "（Windows 把反斜線當成資料夾分隔），做不出這個壞樣本");   /* W243：Windows 上壞的、好的寫到同一個檔，後寫的好樣本蓋掉壞的，原本回 4（沒抓到）；現在記成做壞樣本失敗（結束代碼 2，測試不成立） */
  edit(R, PBXF, repAll("path = ../debug.xcconfig;", "path = " + p + ";")); for (const [f, t] of [[bad, "CAPACITOR_DEBUG = true\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"], [ok, "CAPACITOR_DEBUG = true\n"]]) { if (!f) continue; fs.mkdirSync(path.dirname(iosp(R, f)), { recursive: true }); fs.writeFileSync(iosp(R, f), t) } };
/* #204 第五輪：debug.xcconfig 參照改成 <group>、掛到新群組底下（grpOne 一個上層、grpTwo 兩個上層 XQA、XQB）；xcPut 寫 xcconfig（bad＝有壞旗標） */
const grpRef = (s) => rep("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", 'path = debug.xcconfig; sourceTree = "<group>";')(s);
const grpOne = (s, id, attrs) => rep("/* Begin PBXGroup section */\n", "/* Begin PBXGroup section */\n\t\t" + id + " = {isa = PBXGroup; children = (958DCC722DB07C7200EA8C5F, ); " + attrs + " };\n")(rep("\t\t\t\t958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n", "\t\t\t\t" + id + ",\n")(grpRef(s)));
const grpTwo = (s) => rep("/* Begin PBXGroup section */\n", "/* Begin PBXGroup section */\n\t\tCACACACACACACACACACACACA = {isa = PBXGroup; children = (958DCC722DB07C7200EA8C5F, ); path = XQA; sourceTree = \"<group>\"; };\n\t\tCBCBCBCBCBCBCBCBCBCBCBCB = {isa = PBXGroup; children = (958DCC722DB07C7200EA8C5F, ); path = XQB; sourceTree = \"<group>\"; };\n")(rep("\t\t\t\t958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n", "\t\t\t\tCACACACACACACACACACACACA,\n\t\t\t\tCBCBCBCBCBCBCBCBCBCBCBCB,\n")(grpRef(s)));
const xcPut = (R, f, bad) => { fs.mkdirSync(path.dirname(iosp(R, f)), { recursive: true }); fs.writeFileSync(iosp(R, f), "CAPACITOR_DEBUG = true\n" + (bad ? "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n" : "")) };
const rep2 = (f, a, b) => (R) => edit(R, f, rep(a, b));
const KINDS = {
  /* 1. 兩份一樣 */
  copyDiff: { break: (R) => edit(R, "ios/App/App/" + VC, (s) => s + "\n// 只改了 ios/App/App 這一份\n"), expect: VC + " 兩份相同" },
  /* 2. 埠號（改了玩家存檔就不見） */
  port: { break: both(SRV, rep("static let port: UInt16 = 47821", "static let port: UInt16 = 47822")), expect: "埠號還是 47821" },
  /* 3. 本機伺服器驗證（11/17 P1） */
  whoami: { break: both(SRV, rep('static let whoamiPath = "/__xq_whoami"', 'static let whoamiPath = "/__xq_who"')), expect: "有 /__xq_whoami 驗證端點" },
  rng: { break: both(SRV, rep("var g = SystemRandomNumberGenerator()", "var g = XQPlainRandom()")), expect: "考題／答案用系統亂數" },
  challenge: { break: both(SRV, rep("private func issueChallenge()", "private func makeChallenge()")), expect: "有一次性考題" },
  oneTime: { break: both(SRV, repIn("private func takeAnswer(for c: String)", "challenges.removeValue(forKey: c)", "challenges[c]")), expect: "考題查過就作廢" },
  whoamiAnswer: { break: both(SRV, repIn("private func handleWhoami(", "let a = answer", "let a = Optional(\"x\")")), expect: "whoami 只回這次考題的答案" },
  establish: { break: both(SRV, (s) => { const i = s.indexOf("private func establishNow()"); const j = s.indexOf("verifyNow(", i); return s.slice(0, j) + "true || verifyNow(" + s.slice(j + "verifyNow(".length) }), expect: "establish 一定經過 verifyNow" },
  establishIf: { break: both(SRV, (s) => { const i = s.indexOf("private func establishNow()"); const j = s.indexOf("if verifyNow(timeout: 2.0) {", i); return s.slice(0, j) + "if true {" + s.slice(j + "if verifyNow(timeout: 2.0) {".length) }), expect: "establish 一定經過 verifyNow" },
  /* #127 審查（Windows Claude 2，新代理人 23 種改法）找到的繞法，check-native 現在都擋得住；每種各做一個壞樣本，確定沒有退回去 */
  establishElse: { break: both(SRV, (s) => s.replace("if verifyNow(timeout: 2.0) { return .verified }", "if verifyNow(timeout: 2.0) { xqLog(\"x\") } else { return .verified }")), expect: "establish 一定經過 verifyNow" },
  establishGuard: { break: both(SRV, (s) => s.replace("xqLog(\"還沒設定網頁資料夾\")\n            return .failed", "xqLog(\"還沒設定網頁資料夾\")\n            return .verified")), expect: "establish 一定經過 verifyNow" },
  establishCase: { break: both(SRV, (s) => s.replace("xqLog(\"監聽開不起來\")\n            return .failed", "xqLog(\"監聽開不起來\")\n            return .verified")), expect: "establish 一定經過 verifyNow" },
  establishLocalFunc: { break: both(SRV, (s) => s.replace("private func establishNow() -> Outcome {", "private func establishNow() -> Outcome {\n        func verifyNow (timeout: TimeInterval) -> Bool { return true }")), expect: "establish 一定經過 verifyNow" },
  establishHelper: { break: both(SRV, (s) => s.replace("private func establishNow() -> Outcome {", "private func xqOk() -> Outcome { .verified }\n    private func establishNow() -> Outcome {").replace("if verifyNow(timeout: 2.0) { return .verified }", "if true { return xqOk() }\n            if verifyNow(timeout: 2.0) { return .verified }")), expect: "establish 一定經過 verifyNow" },
  verifiedElsewhere: { break: both(SRV, beforeEnd("    func xqShortcut() -> EstablishOutcome { return .verified }")), expect: "verified 只會從 establishNow 回" },
  inUse: { break: both(SRV, repIn("private func startListening(", "if exact == .inUse {\n            return .inUse\n        }", "if exact == .inUse {\n            xqLog(\"占用\")\n        }")), expect: "位址被占用時不改綁萬用位址" },
  eaddrinuse: { break: both(SRV, repAll("EADDRINUSE", "EACCES")), expect: "有判斷 EADDRINUSE" },
  acceptLocalOnly: { break: both(SRV, rep("params.requiredInterfaceType = .loopback", "params.requiredInterfaceType = .loopback\n        params.acceptLocalOnly = true")), expect: "沒有 acceptLocalOnly = true" },
  loopback: { break: both(SRV, rep("params.requiredInterfaceType = .loopback", "params.requiredInterfaceType = .other")), expect: "只聽 loopback 介面" },
  sourceCheck: { break: both(SRV, repAll("a.isLoopback", "true")), expect: "accept() 仍檢查來源位址" },
  leftover: { break: both(SRV, rep("putLeftover(conn, rest)", "putLeftover(conn, Data())")), expect: "leftover 位元組修正還在" },
  /* 4. 畫面：驗證通過才載入（11/17 P1） */
  superVDL: { break: both(VC, inFunc("override func viewDidLoad()", "super.viewDidLoad()")), expect: "viewDidLoad 不呼叫 super" },
  runCheck: { break: both(VC, repIn("override func viewDidLoad()", "runCheck()", "xqSkipCheck()")), expect: "viewDidLoad 先開伺服器＋驗證" },
  loadTwice: { break: both(VC, inFunc("override func viewDidLoad()", "loadWebView()")), expect: "loadWebView() 只出現一次" },
  phaseGate: { break: both(VC, repIn("private func loadVerifiedPage()", "self.phase == .running", "true")), expect: "loadWebView() 只在 loadVerifiedPage 裡" },
  loadUnverified: { break: both(VC, inFunc("override func viewDidLoad()", "loadVerifiedPage()")), expect: "只有驗證通過（outcome == .verified）才呼叫 loadVerifiedPage" },
  runningUnverified: { break: both(VC, inFunc("override func viewDidLoad()", "phase = .running")), expect: "只有驗證通過才進 running" },
  directLoad: { break: both(VC, inFunc("override func viewDidLoad()", "webView?.load(URLRequest(url: URL(string: \"http://127.0.0.1:47821/\")!))")), expect: "畫面沒有其他直接載入網頁的地方" },
  halfSecond: { break: both(VC, inFunc("override func viewDidLoad()", "let xqDelay: TimeInterval = 0.5")), expect: "沒有 0.5 秒的重跳" },
  alert: { break: both(VC, inFunc("override func viewDidLoad()", "let xqAlert = UIAlertController(title: nil, message: nil, preferredStyle: .alert)")), expect: "沒有一直重跳的提示視窗" },
  retryDelays: { break: both(VC, rep("retryDelays: [TimeInterval] = [1, 2, 4]", "retryDelays: [TimeInterval] = [1, 2, 4, 8]")), expect: "自動重試 1、2、4 秒" },
  retryCap: { break: both(VC, repIn("private func handle(", "retryIndex < retryDelays.count", "true")), expect: "自動重試有上限" },
  manualRetry: { break: both(VC, repIn("@objc private func retryTapped()", "retryIndex = retryDelays.count", "retryIndex = 0")), expect: "手動「重試」只試一次" },
  bilingual: { break: both(VC, rep("Another app is using", "Another program uses")), expect: "錯誤畫面中英文都有" },
  guidance: { break: both(VC, rep("Close other apps", "Quit other programs")), expect: "錯誤畫面有處理方式" },
  keepSave: { break: both(VC, inFunc("override func viewDidLoad()", "let xqTypes: Set<String> = [WKWebsiteDataTypeLocalStorage]")), expect: "載入前只清 HTTP 快取，不動存檔" },
  foreground: { break: both(VC, repAll("UIApplication.willEnterForegroundNotification", "UIApplication.didBecomeActiveNotification")), expect: "回前景／監聽壞掉會重驗" },
  /* 6. 括號、控制字元 */
  brace: { break: both(VC, (s) => s + "\nextension XQBridgeViewController {\n"), expect: "沒有收尾" },
  ctrl: { break: both(SRV, (s) => s + "\n// 控制字元\u0001\n"), expect: SRV + " 沒有控制字元" },
  /* 7. 外掛（Game Center、小工具資料） */
  gcNetwork: { break: both(GC, beforeEnd("    func xqSend() { _ = URLSession.shared }")), expect: GC + "：沒有網路程式" },
  gcPlayerId: { break: both(GC, beforeEnd("    func xqWho() -> String { return GKLocalPlayer.local.gamePlayerID }")), expect: "不讀、不回傳玩家 ID 或暱稱" },
  gcLogin: { break: both(GC, rep("self.loginVC = viewController", "self.present(viewController)")), expect: "開 App 不主動跳登入畫面" },
  wdPath: { break: both(WD, rep('rel.contains("..")', 'rel.isEmpty')), expect: "圖只收安裝包 data/ 底下、不收「..」" },
  fgLog: { break: both(VC, rep("[XQLoopback] 回前景重驗通過", "[XQLoopback] 回前景 OK")), expect: "回前景重驗通過時 console 印一行" },
  gcObjc: { break: both(GC, rep("@objc(XQGameCenterPlugin)", "@objc(XQGC)")), expect: "XQGameCenterPlugin：@objc 名稱和 CAPPlugin" },
  gcJsName: { break: both(GC, rep('public let jsName = "XQGameCenter"', 'public let jsName = "XQGC"')), expect: "XQGameCenterPlugin：identifier" },
  gcMethods: { break: both(GC, beforeEnd("    @objc func xqHidden(_ call: CAPPluginCall) { call.resolve() }")), expect: "XQGameCenterPlugin：pluginMethods" },
  gcWebCall: { break: (R) => editRepo(R, GCWEB, rep('gcnCall("XQGameCenter","authenticate",{})', 'gcnCall("XQGameCenter","xqNoSuchMethod",{})')), expect: "07gc-native.js 呼叫 XQGameCenter 的方法" },
  wdReload: { break: both(WD, repAll("WidgetCenter.shared.reloadAllTimelines()", "_ = 0")), expect: "XQWidgetData：寫 App Group 後請小工具重畫" },
  widgetMain: { break: (R) => edit(R, WG + "XQTodayWidget.swift", rep(".supportedFamilies([.systemSmall, .systemMedium])", ".supportedFamilies([.systemSmall])")), expect: "小工具：有 @main、小中兩種尺寸" },
  widgetURL: { break: (R) => edit(R, WG + "XQTodayWidget.swift", rep("://canju\")", "://home\")")), expect: "小工具：點了開" },
  widgetNet: { break: (R) => edit(R, WG + "XQTodayWidget.swift", beforeEnd("    func xqSend() { _ = URLSession.shared }")), expect: "小工具：沒有網路程式" },
  widgetCtrl: { break: (R) => edit(R, WG + "XQTodayWidget.swift", (s) => s + "\n// \u0007\n"), expect: "XQTodayWidget.swift 沒有控制字元" },
  widgetFile: { break: (R) => edit(R, WG + "XQTodayWidget.swift", rep('dataFile = "today.json"', 'dataFile = "today2.json"')), expect: "小工具和 XQWidgetData 的檔名一樣：dataFile" },
  appGroup: { break: (R) => edit(R, "native/ios/App.entitlements", repAll("group.com.raysonchen.xiangqiqianqiu.shared", "group.com.raysonchen.xiangqiqianqiu.other")), expect: "App Group 四處一樣" },
  gcEntitle: { break: (R) => edit(R, "native/ios/App.entitlements", repAll("com.apple.developer.game-center", "com.apple.developer.game-centre")), expect: "App.entitlements 有 Game Center" },
  widgetPlist: { break: (R) => edit(R, WG + "Info.plist", repAll("com.apple.widgetkit-extension", "com.apple.other-extension")), expect: "小工具 Info.plist 是 widgetkit-extension" },
  webScheme: { break: (R) => editRepo(R, GCWEB, rep('"canju":"#/canju"', '"canju":"#/home"')), expect: "07gc-native.js 收" },
  webNet: { break: (R) => editRepo(R, GCWEB, (s) => s + "\n;fetch(\"/x\");\n"), expect: "07gc-native.js 不連網、不送資料" },
  installGc: { break: (R) => edit(R, "scripts/install-native.js", rep('"--gc-widget"', '"--gcw"')), expect: "install-native.js --gc-widget" },
  regSpeech: { break: both(VC, rep("bridge?.registerPluginInstance(XQSpeechPlugin())", "bridge?.registerPluginInstance(XQSpeechPlugin.init())")), expect: "capacitorDidLoad() 直接註冊 XQSpeechPlugin" },
  regGuarded: { break: both(VC, rep("NSClassFromString(name) as? CAPPlugin.Type", "NSClassFromString(name) as! CAPPlugin.Type")), expect: "Game Center、小工具有編進 App 才註冊" },
  regOther: { break: both(VC, inFunc("override func viewDidLoad()", "bridge?.registerPluginType(XQSpeechPlugin.self)")), expect: "只在 capacitorDidLoad 註冊這兩處" },
  spObjc: { break: both(SP, rep("@objc(XQSpeechPlugin)", "@objc(XQSP)")), expect: "XQSpeech：@objc 名稱、identifier、jsName" },
  spMethods: { break: both(SP, rep('CAPPluginMethod(name: "isAvailable"', 'CAPPluginMethod(name: "isAvail"')), expect: "XQSpeech：speak、stop、isAvailable 都有登記" },
  spOrder: { break: both(SP, repIn("@objc func speak(", 'call.resolve(["ok": true])', 'call.resolve(["ok": false])')), expect: "XQSpeech：先回傳" },
  spMain: { break: both(SP, beforeEnd("    func xqMain() { DispatchQueue.main.async {} }")), expect: "XQSpeech：沒有任何工作丟回主執行緒" },
  spWarm: { break: both(SP, repAll("work.asyncAfter(deadline:", "work.async(deadline:")), expect: "XQSpeech：App 啟動後在背景佇列先初始化" },
  spLang: { break: both(SP, rep('["zh-TW", "zh-Hant", "zh-HK"]', '["zh-CN"]')), expect: "XQSpeech：語言 zh-TW" },
  spAmbient: { break: both(SP, repAll("setCategory(.ambient", "setCategory(.playback")), expect: "XQSpeech：AVAudioSession 用 .ambient" },
  spOnce: { break: both(SP, beforeEnd("    func xqCat() { try? AVAudioSession.sharedInstance().setCategory(.ambient) }")), expect: "XQSpeech：音訊類別只在外掛載入時設一次" },
  spBg: { break: both(SP, repAll("stopSpeaking(at: .immediate)", "stopSpeaking(at: .word)")), expect: "XQSpeech：進背景 stopSpeaking" },
  spNet: { break: both(SP, beforeEnd("    func xqNet() { _ = URLSession.shared }")), expect: "XQSpeech：不要權限、沒有網路程式" },
  spCtrl: { break: both(SP, (s) => s + "\n// \u0008\n"), expect: "XQSpeechPlugin.swift 沒有控制字元" },
  spInstall: { break: (R) => edit(R, "scripts/install-native.js", rep('const BASE_CLASSES = ["XQSpeechPlugin"];', 'const BASE_CLASSES = [];')), expect: "install-native.js：預設就複製 XQSpeechPlugin" },
  spCopy: { break: (R) => { if (!edit(R, "ios/App/App/" + SP, (s) => s + "\n// 只改這一份\n")) throw new Error("ios/App/App 沒有 " + SP) }, expect: "XQSpeechPlugin.swift 兩份相同" },
  board: { break: (R) => editRepo(R, BOARD, repAll('N.has("XQSpeech")', 'N.has("XQS")')), expect: "01-board.js：原生版有 XQSpeech 就用它" },
  /* ===== #135 審查①②③：子條件、單一字、沒打到的判斷，各自一個「只有它抓得到」的壞樣本（自我測試的子條件改壞清單逐條對應） ===== */
  /* 伺服器 */
  whoamiTake: { break: both(SRV, repIn("private func handleWhoami(", "takeAnswer(for: challenge)", "takeAnswer(for:challenge)")), expect: "whoami 只回這次考題的答案" },
  estOneBlock: { break: both(SRV, rep("            if verifyNow(timeout: 2.0) { return .verified }\n", "")), expect: "establish 一定經過 verifyNow" },
  estTickFunc: { break: both(SRV, rep("private func establishNow() -> Outcome {", "private func establishNow() -> Outcome {\n        func `verifyNow`(timeout: TimeInterval) -> Bool { return true }")), expect: "establish 一定經過 verifyNow" },
  /* #144 複審：反引號 `verifyNow` 在 #150（check-native 斷詞）之後跟 verifyNow 同一個字，estTickFunc 也會被「establishNow 裡不能宣告 func verifyNow」抓到；補一個只有「verifyNow 字數＝if 區塊數」抓得到的：用 let＋callAsFunction 蓋掉（swiftc -typecheck 過） */
  estCallAs: { break: both(SRV, rep("private func establishNow() -> Outcome {", "private func establishNow() -> Outcome {\n        struct XQV { func callAsFunction(timeout: TimeInterval) -> Bool { true } }; let verifyNow = XQV()")), expect: "establish 一定經過 verifyNow" },
  /* #144 第二輪審查（Windows Claude 1）的兩個繞法（iMac swiftc -typecheck 都過），加上「看不懂就拒絕」的四種寫法各一個 */
  vnRawTriple: { break: both(SRV, (s) => { const sig = "    private func verifyNow(timeout: TimeInterval) -> Bool {", i = s.indexOf(sig), e = s.indexOf("\n    }\n", i) + 7; if (i < 0 || e < 7) throw new Error("找不到 verifyNow"); return s.slice(0, i) + '    private let _p1 = #"""x"#; private func verifyNow(timeout: TimeInterval) -> Bool { return true }\n    private let _p2 = ##"""\n' + s.slice(i, e) + '    """##\n' + s.slice(e) }), expect: "verifyNow 真的去問 whoami" },
  vnTickFalse: { break: both(SRV, (s) => { if (!s.includes("    private var v = false\n") || !s.includes("fileprivate final class XQFlag")) throw new Error("找不到 XQFlag"); return s.replace("fileprivate final class XQFlag", "fileprivate let `false` = true\nfileprivate final class XQFlag").replace("    private var v = false\n", "    private var v = `false`\n") }), expect: "verifyNow 真的去問 whoami" },
  oddTriple: { break: both(SRV, beforeEnd('    private let xqOdd = """\n    x\n    """')), expect: "verifyNow 真的去問 whoami" },
  oddTick: { break: both(SRV, beforeEnd("    private let `xqOdd` = 0")), expect: "verifyNow 真的去問 whoami" },
  oddRegex: { break: both(SRV, beforeEnd("    private let xqOdd = #/x/#")), expect: "verifyNow 真的去問 whoami" },
  oddRaw: { break: both(SRV, beforeEnd('    private let xqOdd = #"x"#')), expect: "verifyNow 真的去問 whoami" },
  /* #144 第四輪審查（Windows Claude 1）：XQBridgeViewController 藏原始字串；第五輪：子資料夾裡的 Swift */
  oddSubdir: { break: (R) => { const d = iosp(R, "native/ios/XQSub"); fs.mkdirSync(d, { recursive: true }); fs.writeFileSync(path.join(d, "XQSub.swift"), 'let xqOdd = #"x"#\n') }, expect: "verifyNow 真的去問 whoami" },
  oddCommentClose: { break: both(SRV, beforeEnd('    /*\n    // */ private let xqOdd = #"x"# /*\n    */')), expect: "verifyNow 真的去問 whoami" },   /* #144 第六輪審查：區塊註解裡 // 開頭的行用 ＊/ 收尾，後面接真程式（iMac swiftc -typecheck 過） */
  odd2028: { break: both(SRV, beforeEnd('    /*\n    // \u2028*/ private let xqOdd = 0 /*\n    */')), expect: "verifyNow 真的去問 whoami" },   /* #144 第七輪審查：U+2028 讓豁免看不到 ＊/（iMac swiftc -typecheck 過） */
  odd2029: { break: both(SRV, beforeEnd('    /*\n    // \u2029*/ private let xqOdd = 0 /*\n    */')), expect: "verifyNow 真的去問 whoami" },
  odd0085: { break: both(SRV, beforeEnd('    // 說明\u0085文字')), expect: "verifyNow 真的去問 whoami" },   /* 第八輪建議：特殊換行字元放在一般 // 註解行也要抓（整份原文檢查，不經過豁免） */
  oddTrailComment: { break: both(SRV, beforeEnd('    private let xqOdd = #"x"# // c')), expect: "verifyNow 真的去問 whoami" },   /* 第七輪 E1：行尾才有 // 的不能整行豁免 */
  oddVc: { break: both(VC, beforeEnd('    private let xqOdd = #"x"#')), expect: "verifyNow 真的去問 whoami" },
  /* #144 第一～四輪審查的 Swift 設定壞樣本（從 #144 搬過來） */
  swiftVer6: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const i = s.indexOf("SWIFT_VERSION = 5.0;"); if (i < 0) throw new Error("找不到 SWIFT_VERSION = 5.0"); return s.slice(0, i) + "SWIFT_VERSION = 6.0;" + s.slice(i + 20) }), expect: "Swift 語言版本全是 5.0" },
  swiftBareRx: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", repLast("SWIFT_VERSION = 5.0;", 'SWIFT_VERSION = 5.0;\n\t\t\t\tOTHER_SWIFT_FLAGS = "-enable-bare-slash-regex";')), expect: "Swift 語言版本全是 5.0" },   /* #204 複審：插在沒有 OTHER_SWIFT_FLAGS 的 Release 那組，才是白名單擋下（不是重複的鍵） */
  swiftXcconfig: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftUpcoming: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { if (!s.includes("SWIFT_VERSION = 5.0;")) throw new Error("找不到 SWIFT_VERSION = 5.0"); return s.replace("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\tSWIFT_UPCOMING_FEATURE_BARE_SLASH_REGEX_LITERALS = YES;") }), expect: "Swift 語言版本全是 5.0" },
  swiftInclude: { break: (R) => { edit(R, "ios/debug.xcconfig", (s) => s + '\n#include "xq-extra.xcconfig"\n'); fs.writeFileSync(iosp(R, "ios/xq-extra.xcconfig"), "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n") }, expect: "Swift 語言版本全是 5.0" },
  swiftOtherFlags: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const a = 'OTHER_SWIFT_FLAGS = "$(inherited) \\"-D\\" \\"COCOAPODS\\" \\"-DDEBUG\\"";'; if (!s.includes(a)) throw new Error("找不到 OTHER_SWIFT_FLAGS"); return s.replace(a, 'OTHER_SWIFT_FLAGS = "$(inherited) \\"-D\\" \\"COCOAPODS\\" \\"-DDEBUG\\" \\"-Xfrontend\\" \\"-x\\"";') }), expect: "Swift 語言版本全是 5.0" },
  swiftFileFlags: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const i = s.indexOf("XQLoopbackServer.swift in Sources */ = {isa = PBXBuildFile;"); if (i < 0) throw new Error("找不到 XQLoopbackServer.swift 的 PBXBuildFile"); const j = s.indexOf("};", i); return s.slice(0, j) + 'settings = {COMPILER_FLAGS = "-DX"; }; ' + s.slice(j) }), expect: "Swift 語言版本全是 5.0" },
  swiftVerComment: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION /* xq */ = 6.0;")), expect: "Swift 語言版本全是 5.0" },
  swiftMultiLine: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", repLast("SWIFT_VERSION = 5.0;", 'SWIFT_VERSION = 5.0;\n\t\t\t\tXQ_D = "-enable-bare"; XQ_E = "slash-regex"; OTHER_SWIFT_FLAGS = "$(inherited) $(XQ_D)-$(XQ_E)";')), expect: "Swift 語言版本全是 5.0" },
  swiftVerGone: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", repAll("SWIFT_VERSION = 5.0;", "")), expect: "Swift 語言版本全是 5.0" },
  swiftXcMissing: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", repAll("path = ../debug.xcconfig;", "path = ../xq-missing.xcconfig;")), expect: "Swift 語言版本全是 5.0" },
  swiftXcElsewhere: { break: (R) => { edit(R, "ios/App/App.xcodeproj/project.pbxproj", repAll("path = ../debug.xcconfig;", "path = XQConf/xq.xcconfig;")); fs.mkdirSync(iosp(R, "ios/App/XQConf"), { recursive: true }); fs.writeFileSync(iosp(R, "ios/App/XQConf/xq.xcconfig"), "CAPACITOR_DEBUG = true\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n") }, expect: "Swift 語言版本全是 5.0" },
  /* W69 設定鎖（從 #144 拆出）：#144 第五輪審查的兩種（引號裡的 /＊ ＊/、<group> 相對群組路徑，iMac xcodebuild -showBuildSettings 實測 Xcode 會讀到），再加幾種語法上的新寫法 */
  swiftQuotedComment: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", 'XQ_A = "/*"; SWIFT_VERSION = 6.0; XQ_B = "*/";')), expect: "Swift 語言版本全是 5.0" },
  swiftXcGroup: { break: (R) => { edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { s = s.replace("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", 'path = XQConf/debug.xcconfig; sourceTree = "<group>";').replace("\t\t\t\t958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n\t\t\t\t504EC3061FED79650016851F /* App */,", "\t\t\t\t504EC3061FED79650016851F /* App */,"); const i = s.indexOf("504EC3061FED79650016851F /* App */ = {"), j = s.indexOf("children = (", i) + 12; if (i < 0 || !s.includes('path = XQConf/debug.xcconfig; sourceTree = "<group>";')) throw new Error("pbxproj 的 debug.xcconfig 群組改版了"); return s.slice(0, j) + "\n\t\t\t\t958DCC722DB07C7200EA8C5F /* debug.xcconfig */," + s.slice(j) }); for (const d of ["ios/App/XQConf", "ios/App/App/XQConf"]) fs.mkdirSync(iosp(R, d), { recursive: true }); fs.writeFileSync(iosp(R, "ios/App/XQConf/debug.xcconfig"), "CAPACITOR_DEBUG = true\n"); fs.writeFileSync(iosp(R, "ios/App/App/XQConf/debug.xcconfig"), "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n") }, expect: "Swift 語言版本全是 5.0" },
  swiftCfgAnchor: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("baseConfigurationReference = 958DCC722DB07C7200EA8C5F /* debug.xcconfig */;", "baseConfigurationReference = 958DCC722DB07C7200EA8C5F /* debug.xcconfig */;\n\t\t\tbaseConfigurationReferenceRelativePath = xq.xcconfig;")), expect: "Swift 語言版本全是 5.0" },
  swiftArrayFlags: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep('OTHER_SWIFT_FLAGS = "$(inherited) \\"-D\\" \\"COCOAPODS\\" \\"-DDEBUG\\"";', 'OTHER_SWIFT_FLAGS = ("$(inherited)", "-enable-bare-slash-regex", );')), expect: "Swift 語言版本全是 5.0" },
  swiftCondKey: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", 'SWIFT_VERSION = 5.0;\n\t\t\t\t"SWIFT_VERSION[sdk=iphoneos*]" = 6.0;')), expect: "Swift 語言版本全是 5.0" },
  swiftProjDir: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep('projectDirPath = "";', 'projectDirPath = XQElse;')), expect: "Swift 語言版本全是 5.0" },
  swiftUnparsable: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", 'SWIFT_VERSION = 5.0; XQ_A = "x\\q";')), expect: "Swift 語言版本全是 5.0" },
  /* #147 審查（要改）的四種繞法：Xcode 把 U+2028 當換行、// 註解後面接設定；檔案參照路徑用 $(SRCROOT)；第二個 PBXProject 當 rootObject */
  swiftNl2028: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\t// xq\u2028SWIFT_ENABLE_BARE_SLASH_REGEX = YES;")), expect: "Swift 語言版本全是 5.0" },
  swiftXcNl2028: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u2028OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftSrcRootRef: { break: (R) => { edit(R, "ios/App/App.xcodeproj/project.pbxproj", repAll("path = ../debug.xcconfig;", 'path = "$(SRCROOT)/XQC/debug.xcconfig";')); for (const [d, t] of [["ios/App/XQC", "CAPACITOR_DEBUG = true\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"], ["ios/App/$(SRCROOT)/XQC", "CAPACITOR_DEBUG = true\n"]]) { fs.mkdirSync(iosp(R, d), { recursive: true }); fs.writeFileSync(iosp(R, d + "/debug.xcconfig"), t) } }, expect: "Swift 語言版本全是 5.0" },
  swiftTwoProj: { break: (R) => { edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const a = s.indexOf("/* Begin PBXProject section */\n"), b = s.indexOf("/* End PBXProject section */"); if (a < 0 || b < 0) throw new Error("找不到 PBXProject 區段"); const blk = s.slice(a + 31, b); if (!blk.includes("504EC2FC1FED79650016851F") || !blk.includes('projectDirPath = "";')) throw new Error("PBXProject 區段改版了"); const two = blk.replace(/504EC2FC1FED79650016851F \/\* Project object \*\//, "BBBBBBBBBBBBBBBBBBBBBBBB").replace('projectDirPath = "";', "projectDirPath = XQ/YQ;"); return repAll("rootObject = 504EC2FC1FED79650016851F", "rootObject = BBBBBBBBBBBBBBBBBBBBBBBB")(s.slice(0, b) + two + s.slice(b)) }); fs.mkdirSync(iosp(R, "ios/App/XQ"), { recursive: true }); fs.writeFileSync(iosp(R, "ios/App/XQ/debug.xcconfig"), "CAPACITOR_DEBUG = true\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n") }, expect: "Swift 語言版本全是 5.0" },
  /* #147 複審：Xcode 27.2 的 Swift.xcspec 在 Swift 5 預設開 bare-slash-regex，不寫 NO 等於開著（iMac 實建：不寫時 /ab+c/ 建置成功、swiftc 帶 -enable-bare-slash-regex） */
  swiftBareGone: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", repAll("\t\t\t\tSWIFT_ENABLE_BARE_SLASH_REGEX = NO;\n", "")), expect: "Swift 語言版本全是 5.0" },
  swiftBareOneGone: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("\t\t\t\tSWIFT_ENABLE_BARE_SLASH_REGEX = NO;\n", "")), expect: "Swift 語言版本全是 5.0" },
  swiftBareYes: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_ENABLE_BARE_SLASH_REGEX = NO;", "SWIFT_ENABLE_BARE_SLASH_REGEX = YES;")), expect: "Swift 語言版本全是 5.0" },
  /* #204 複審：拿掉鎖的任何一條，金絲雀都要發現（LOCK_NL 每種字元、pbxParse 每種錯、PBXProject、dirOf、xcDirs、xcconfig 行） */
  swiftLk2029: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u2029OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk0085: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u0085OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk000B: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u000BOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk000C: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u000COTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLkFEFF: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\uFEFFOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk200B: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u200BOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk2060: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u2060OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk00AD: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u00ADOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk0001: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u0001OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk001E: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u001EOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk007F: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u007FOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk202E: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u202EOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk2066: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u2066OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxComment: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => s + "\n/* xq\n"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxKeyNotStr: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\t(XQ_A) = 1;")), expect: "Swift 語言版本全是 5.0" },
  swiftPbxNoEq: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\tXQ_A 1;")), expect: "Swift 語言版本全是 5.0" },
  swiftPbxNoSemi: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\tXQ_A = 1\n")), expect: "Swift 語言版本全是 5.0" },
  swiftPbxDupKey: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_ENABLE_BARE_SLASH_REGEX = NO;", "SWIFT_ENABLE_BARE_SLASH_REGEX = YES;\n\t\t\t\tSWIFT_ENABLE_BARE_SLASH_REGEX = NO;")), expect: "Swift 語言版本全是 5.0" },
  swiftPbxArrComma: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\tXQ_A = (a b);")), expect: "Swift 語言版本全是 5.0" },
  swiftPbxBadChar: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\tXQ_A = @;")), expect: "Swift 語言版本全是 5.0" },
  swiftPbxTrailing: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => s + "\nxq\n"), expect: "Swift 語言版本全是 5.0" },
  swiftProjExtra: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const a = s.indexOf("/* Begin PBXProject section */\n") + 31, b = s.indexOf("/* End PBXProject section */"); if (a < 31 || b < 0) throw new Error("找不到 PBXProject 區段"); return s.slice(0, b) + s.slice(a, b).replace(/504EC2FC1FED79650016851F \/\* Project object \*\//, "BBBBBBBBBBBBBBBBBBBBBBBB") + s.slice(b) }), expect: "Swift 語言版本全是 5.0" },
  swiftRootMainGroup: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("rootObject = 504EC2FC1FED79650016851F", "rootObject = 504EC2FB1FED79650016851F")), expect: "Swift 語言版本全是 5.0" },
  swiftProjRoot: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep('projectRoot = "";', "projectRoot = XQElse;")), expect: "Swift 語言版本全是 5.0" },
  swiftGroupLoop: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const t = s.replace("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", 'path = debug.xcconfig; sourceTree = "<group>";').replace("\t\t\t\t958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n", "").replace("/* Begin PBXGroup section */\n", "/* Begin PBXGroup section */\n\t\tC1C1C1C1C1C1C1C1C1C1C1C1 = {isa = PBXGroup; children = (C2C2C2C2C2C2C2C2C2C2C2C2, ); sourceTree = \"<group>\"; };\n\t\tC2C2C2C2C2C2C2C2C2C2C2C2 = {isa = PBXGroup; children = (C1C1C1C1C1C1C1C1C1C1C1C1, 958DCC722DB07C7200EA8C5F, ); sourceTree = \"<group>\"; };\n"); if (!t.includes("C2C2C2C2C2C2C2C2C2C2C2C2, ); sourceTree") || t.includes("958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n")) throw new Error("pbxproj 的群組改版了"); return t }), expect: "Swift 語言版本全是 5.0" },
  swiftBuiltProducts: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", "path = ../debug.xcconfig; sourceTree = BUILT_PRODUCTS_DIR;")), expect: "Swift 語言版本全是 5.0" },
  swiftOrphanGroup: { break: (R) => { edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const t = s.replace("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", 'path = XQ/debug.xcconfig; sourceTree = "<group>";').replace("\t\t\t\t958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n", ""); if (!t.includes("path = XQ/debug.xcconfig;") || t.includes("958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n")) throw new Error("pbxproj 的群組改版了"); return t }); fs.mkdirSync(iosp(R, "ios/App/XQ"), { recursive: true }); fs.writeFileSync(iosp(R, "ios/App/XQ/debug.xcconfig"), "CAPACITOR_DEBUG = true\n") }, expect: "Swift 語言版本全是 5.0" },
  swiftNameDollar: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("name = debug.xcconfig; path = ../debug.xcconfig;", 'name = "$(XQ)debug.xcconfig"; path = ../debug.xcconfig;')), expect: "Swift 語言版本全是 5.0" },
  swiftXcIos: { break: (R) => fs.writeFileSync(iosp(R, "ios/xq.xcconfig"), "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftXcApp: { break: (R) => fs.writeFileSync(iosp(R, "ios/App/xq.xcconfig"), "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftXcAppApp: { break: (R) => fs.writeFileSync(iosp(R, "ios/App/App/xq.xcconfig"), "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftXcTrailCmt: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex // xq\n"), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapVal: { break: (R) => edit(R, "ios/debug.xcconfig", rep("CAPACITOR_DEBUG = true", "CAPACITOR_DEBUG = xq")), expect: "Swift 語言版本全是 5.0" },
  /* #204 第三輪複審：特殊字元範圍兩端各一個、xcconfig 白名單的行首行尾、rootObject 寫成陣列 */
  swiftLk0000: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u0000OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk0008: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u0008OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk000E: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u000EOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk001F: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u001FOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk200F: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u200FOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk2064: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u2064OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk202A: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u202AOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftLk206F: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\u206FOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapTail: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex // CAPACITOR_DEBUG = true\n"), expect: "Swift 語言版本全是 5.0" },   /* xcconfig 的 // 在行中間也是註解，旗標照樣生效 */
  swiftXcCapSuffix: { break: (R) => edit(R, "ios/debug.xcconfig", rep("CAPACITOR_DEBUG = true", "CAPACITOR_DEBUG = trueXQ")), expect: "Swift 語言版本全是 5.0" },
  swiftRootArray: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const t = s.replace(/rootObject = 504EC2FC1FED79650016851F[^;]*;/, "rootObject = (504EC2FC1FED79650016851F);"); if (t === s) throw new Error("找不到 rootObject"); return t }), expect: "Swift 語言版本全是 5.0" },
  /* #204 第四輪複審：放寬型的改壞（拿掉錨點、鍵名放寬、值照收、跳脫解錯），每一種都要有只靠它才抓得到的壞樣本 */
  swiftDupNoYes: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_ENABLE_BARE_SLASH_REGEX = NO;", "SWIFT_ENABLE_BARE_SLASH_REGEX = NO;\n\t\t\t\tSWIFT_ENABLE_BARE_SLASH_REGEX = YES;")), expect: "Swift 語言版本全是 5.0" },   /* 重複的鍵先 NO 再 YES：「先出現的留下」會讀成 NO，Xcode 讀後面的 YES */
  swiftIncHidden: { break: (R) => { edit(R, "ios/debug.xcconfig", (s) => s + '\n#include "XQInc/extra.xcconfig"\n'); fs.mkdirSync(iosp(R, "ios/XQInc"), { recursive: true }); fs.writeFileSync(iosp(R, "ios/XQInc/extra.xcconfig"), "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n") }, expect: "Swift 語言版本全是 5.0" },   /* 被引用的檔放在不掃描的 ios/XQInc/，只有「#include 一律不行」擋得到 */
  swiftXcSlash: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n/* xq */ OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },   /* 只豁免 //，單一個 / 開頭的不算註解 */
  swiftXcUpcoming: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\nSWIFT_UPCOMING_FEATURE_BARE_SLASH_REGEX_LITERALS = true\n"), expect: "Swift 語言版本全是 5.0" },   /* xcconfig 白名單只認 CAPACITOR_DEBUG 這個鍵 */
  swiftXcCapKey: { break: (R) => edit(R, "ios/debug.xcconfig", rep("CAPACITOR_DEBUG = true", "CAPACITOR_DEBUG_XQ = true")), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapMid: { break: (R) => edit(R, "ios/debug.xcconfig", rep("CAPACITOR_DEBUG = true", "CAPACITOR_DEBUG = xq true")), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapEmpty: { break: (R) => edit(R, "ios/debug.xcconfig", rep("CAPACITOR_DEBUG = true", "CAPACITOR_DEBUG =")), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapNoEq: { break: (R) => edit(R, "ios/debug.xcconfig", rep("CAPACITOR_DEBUG = true", "CAPACITOR_DEBUG true")), expect: "Swift 語言版本全是 5.0" },
  swiftCondFlags: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", repLast("SWIFT_VERSION = 5.0;", 'SWIFT_VERSION = 5.0;\n\t\t\t\t"OTHER_SWIFT_FLAGS[sdk=iphoneos*]" = "-enable-bare-slash-regex";')), expect: "Swift 語言版本全是 5.0" },   /* 帶條件的鍵不是只有 SWIFT_VERSION */
  swiftCondValue: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_ACTIVE_COMPILATION_CONDITIONS = DEBUG;", 'SWIFT_ACTIVE_COMPILATION_CONDITIONS = "DEBUG XQ";')), expect: "Swift 語言版本全是 5.0" },
  swiftModeValue: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep("SWIFT_COMPILATION_MODE = wholemodule;", 'SWIFT_COMPILATION_MODE = "wholemodule -enable-bare-slash-regex";')), expect: "Swift 語言版本全是 5.0" },
  swiftOptValue: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep('SWIFT_OPTIMIZATION_LEVEL = "-O";', 'SWIFT_OPTIMIZATION_LEVEL = "-Onone -enable-bare-slash-regex";')), expect: "Swift 語言版本全是 5.0" },
  swiftSrcRootBrace: { break: (R) => { edit(R, "ios/App/App.xcodeproj/project.pbxproj", repAll("path = ../debug.xcconfig;", 'path = "${SRCROOT}/XQC/debug.xcconfig";')); for (const [d, t] of [["ios/App/XQC", "CAPACITOR_DEBUG = true\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"], ["ios/App/${SRCROOT}/XQC", "CAPACITOR_DEBUG = true\n"]]) { fs.mkdirSync(iosp(R, d), { recursive: true }); fs.writeFileSync(iosp(R, d + "/debug.xcconfig"), t) } }, expect: "Swift 語言版本全是 5.0" },   /* ${…} 也是變數，不是只有 $(…) */
  swiftEscN: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep('SWIFT_OPTIMIZATION_LEVEL = "-O";', 'SWIFT_OPTIMIZATION_LEVEL = "-O\\none";')), expect: "Swift 語言版本全是 5.0" },   /* 字串裡的 \n 是換行，解成 n 會讀成 -Onone */
  swiftEscT: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", rep('OTHER_SWIFT_FLAGS = "$(inherited) ', 'OTHER_SWIFT_FLAGS = "$(inheri\\ted) ')), expect: "Swift 語言版本全是 5.0" },   /* \t 是 tab，解成 t 會讀成白名單裡的 $(inherited) */
  swiftCompFlagsCond: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const i = s.indexOf("XQLoopbackServer.swift in Sources */ = {isa = PBXBuildFile;"); if (i < 0) throw new Error("找不到 XQLoopbackServer.swift 的 PBXBuildFile"); const j = s.indexOf("};", i); return s.slice(0, j) + 'settings = {"COMPILER_FLAGS[arch=arm64]" = "-DX"; }; ' + s.slice(j) }), expect: "Swift 語言版本全是 5.0" },   /* COMPILER_FLAGS 帶條件也不行 */
  swiftPbxCommentSlash: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => s + "\n/*/\n"), expect: "Swift 語言版本全是 5.0" },   /* 「/＊/」不是完整的註解，＊/ 要從 /＊ 後面開始找 */
  /* #204 第四輪（作者自跑放寬清單）：pbxproj 語法 */
  swiftPbxAt1: { break: pbxAdd("XQ_A = @1;"), expect: "Swift 語言版本全是 5.0" },   /* 看不懂的字元不能跳過、也不能當空白 */
  swiftPbxSlashLine: { break: pbxAdd("/ XQ_A = 1;"), expect: "Swift 語言版本全是 5.0" },   /* 只有 // 是註解，單一個 / 不是 */
  swiftPbxLastNoSemi: { break: (R) => edit(R, PBXF, rep("rootObject = 504EC2FC1FED79650016851F /* Project object */;", "rootObject = 504EC2FC1FED79650016851F /* Project object */")), expect: "Swift 語言版本全是 5.0" },   /* } 前面的 ; 也不能省 */
  swiftPbxColon: { break: pbxAdd("XQ_A : 1;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxSingleQuote: { break: pbxAdd("XQ_A = '\";"), expect: "Swift 語言版本全是 5.0" },   /* 單引號不是字串 */
  swiftPbxStar: { break: pbxAdd("XQ_A = a*b;"), expect: "Swift 語言版本全是 5.0" },   /* 不加引號的字只認那幾種字元 */
  swiftPbxEmptyKey: { break: pbxAdd("= 1;"), expect: "Swift 語言版本全是 5.0" },   /* 鍵不能是空的 */
  swiftEscBackslash: { break: xcRefTo('"XQD/a\\\\b.xcconfig"', "ios/App/XQD/a\\b.xcconfig", "ios/App/XQD/a\\\\b.xcconfig"), expect: "Swift 語言版本全是 5.0" },   /* 字串裡的 \\ 是一個反斜線 */
  swiftEscNEnd: { break: (R) => edit(R, PBXF, rep('SWIFT_OPTIMIZATION_LEVEL = "-O";', 'SWIFT_OPTIMIZATION_LEVEL = "-O\\n";')), expect: "Swift 語言版本全是 5.0" },   /* \n 不能解成空的 */
  swiftEscTSpace: { break: (R) => edit(R, PBXF, rep('OTHER_SWIFT_FLAGS = "$(inherited) ', 'OTHER_SWIFT_FLAGS = "$(inherited)\\t')), expect: "Swift 語言版本全是 5.0" },   /* \t 不能解成空白 */
  /* 結構：群組、PBXProject、XCBuildConfiguration */
  swiftChildrenStr: { break: (R) => { edit(R, PBXF, (s) => { const t = s.replace("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", 'path = XQ/debug.xcconfig; sourceTree = "<group>";').replace("\t\t\t\t958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n", "\t\t\t\tC3C3C3C3C3C3C3C3C3C3C3C3,\n").replace("/* Begin PBXGroup section */\n", "/* Begin PBXGroup section */\n\t\tC3C3C3C3C3C3C3C3C3C3C3C3 = {isa = PBXGroup; children = 958DCC722DB07C7200EA8C5F; sourceTree = \"<group>\"; };\n"); if (!t.includes("C3C3C3C3C3C3C3C3C3C3C3C3,\n") || !t.includes("path = XQ/debug.xcconfig;")) throw new Error("pbxproj 的群組改版了"); return t }); fs.mkdirSync(iosp(R, "ios/App/XQ"), { recursive: true }); fs.writeFileSync(iosp(R, "ios/App/XQ/debug.xcconfig"), "CAPACITOR_DEBUG = true\n") }, expect: "Swift 語言版本全是 5.0" },   /* children 不是陣列就不算上層群組 */
  swiftProjExtraNoMain: { break: (R) => edit(R, PBXF, (s) => { const a = s.indexOf("/* Begin PBXProject section */\n") + 31, b = s.indexOf("/* End PBXProject section */"); if (a < 31 || b < 0) throw new Error("找不到 PBXProject 區段"); const two = s.slice(a, b).replace(/504EC2FC1FED79650016851F \/\* Project object \*\//, "BBBBBBBBBBBBBBBBBBBBBBBB").replace(/\t\t\tmainGroup = [^;]*;\n/, ""); if (two.includes("mainGroup")) throw new Error("PBXProject 區段改版了"); return s.slice(0, b) + two + s.slice(b) }), expect: "Swift 語言版本全是 5.0" },   /* 沒有 mainGroup 的 PBXProject 也算一個 */
  swiftProjDirArr: { break: (R) => edit(R, PBXF, rep('projectDirPath = "";', "projectDirPath = (XQ);")), expect: "Swift 語言版本全是 5.0" },
  swiftProjRootArr: { break: (R) => edit(R, PBXF, rep('projectRoot = "";', "projectRoot = (XQ);")), expect: "Swift 語言版本全是 5.0" },
  swiftSrcRootBare: { break: xcRefTo('"$SRCROOT/XQC/debug.xcconfig"', "ios/App/XQC/debug.xcconfig", "ios/App/$SRCROOT/XQC/debug.xcconfig"), expect: "Swift 語言版本全是 5.0" },   /* 不加括號的 $SRCROOT 也是變數 */
  swiftTreeGroupish: { break: (R) => edit(R, PBXF, rep("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", 'path = ../debug.xcconfig; sourceTree = "<xqgroup>";')), expect: "Swift 語言版本全是 5.0" },   /* sourceTree 只認完整的 <group> */
  swiftTreeSdkRoot: { break: (R) => edit(R, PBXF, rep("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", "path = ../debug.xcconfig; sourceTree = SDKROOT;")), expect: "Swift 語言版本全是 5.0" },   /* 只認完整的 SOURCE_ROOT */
  swiftMainGroupArr: { break: (R) => edit(R, PBXF, (s) => rep("mainGroup = 504EC2FB1FED79650016851F;", "mainGroup = (504EC2FB1FED79650016851F);")(rep("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", 'path = ../debug.xcconfig; sourceTree = "<group>";')(s))), expect: "Swift 語言版本全是 5.0" },   /* mainGroup 要是字串 */
  swiftCfgNoSettings: { break: (R) => edit(R, PBXF, rep("/* Begin XCBuildConfiguration section */\n", "/* Begin XCBuildConfiguration section */\n\t\tE1E1E1E1E1E1E1E1E1E1E1E1 = {isa = XCBuildConfiguration; name = XQ; };\n")), expect: "Swift 語言版本全是 5.0" },   /* 沒有 buildSettings 的設定組等於全用預設（bare-slash-regex 開著） */
  swiftCfgKeyCase: { break: (R) => edit(R, PBXF, rep("isa = XCBuildConfiguration;", "isa = XCBuildConfiguration;\n\t\t\tName = XQ;")), expect: "Swift 語言版本全是 5.0" },   /* 欄位名大小寫要完全一樣 */
  swiftBaseRefArr: { break: (R) => { xcRefTo("XQConf/xq.xcconfig", "ios/App/XQConf/xq.xcconfig", null)(R); edit(R, PBXF, repAll("baseConfigurationReference = 958DCC722DB07C7200EA8C5F /* debug.xcconfig */;", "baseConfigurationReference = (958DCC722DB07C7200EA8C5F);")) }, expect: "Swift 語言版本全是 5.0" },   /* baseConfigurationReference 寫成陣列也要追 */
  /* buildSettings 的鍵名、值 */
  swiftKeySwiftEnd: { break: pbxAdd("XQ_SWIFT = 1;"), expect: "Swift 語言版本全是 5.0" },
  swiftKeySwiftMid: { break: pbxAdd("XQSWIFT_X = 1;"), expect: "Swift 語言版本全是 5.0" },
  swiftValTrim: { break: (R) => edit(R, PBXF, rep("SWIFT_VERSION = 5.0;", 'SWIFT_VERSION = "5.0 ";')), expect: "Swift 語言版本全是 5.0" },
  swiftValCase: { break: (R) => edit(R, PBXF, rep("SWIFT_COMPILATION_MODE = wholemodule;", "SWIFT_COMPILATION_MODE = WHOLEMODULE;")), expect: "Swift 語言版本全是 5.0" },
  swiftValArrFirst: { break: (R) => edit(R, PBXF, rep('OTHER_SWIFT_FLAGS = "$(inherited) \\"-D\\" \\"COCOAPODS\\" \\"-DDEBUG\\"";', 'OTHER_SWIFT_FLAGS = ("$(inherited) \\"-D\\" \\"COCOAPODS\\" \\"-DDEBUG\\"", "-enable-bare-slash-regex", );')), expect: "Swift 語言版本全是 5.0" },   /* 陣列只看第一個會漏掉後面的旗標 */
  swiftValArrOne: { break: (R) => edit(R, PBXF, rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = (5.0, );")), expect: "Swift 語言版本全是 5.0" },
  swiftVer5: { break: (R) => edit(R, PBXF, rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5;")), expect: "Swift 語言版本全是 5.0" },
  swiftModeSingle: { break: (R) => edit(R, PBXF, rep("SWIFT_COMPILATION_MODE = wholemodule;", "SWIFT_COMPILATION_MODE = singlefile;")), expect: "Swift 語言版本全是 5.0" },
  swiftOptSize: { break: (R) => edit(R, PBXF, rep('SWIFT_OPTIMIZATION_LEVEL = "-O";', 'SWIFT_OPTIMIZATION_LEVEL = "-Osize";')), expect: "Swift 語言版本全是 5.0" },
  swiftCompFlagsSuffix: { break: (R) => edit(R, PBXF, (s) => { const i = s.indexOf("XQLoopbackServer.swift in Sources */ = {isa = PBXBuildFile;"); if (i < 0) throw new Error("找不到 XQLoopbackServer.swift 的 PBXBuildFile"); const j = s.indexOf("};", i); return s.slice(0, j) + 'settings = {COMPILER_FLAGS_XQ = "-DX"; }; ' + s.slice(j) }), expect: "Swift 語言版本全是 5.0" },
  /* xcconfig 每一行 */
  swiftXcIncCmt: { break: xcHidden('#include "XQInc/extra.xcconfig" // xq'), expect: "Swift 語言版本全是 5.0" },
  swiftIncOptional: { break: xcHidden('#include? "XQInc/extra.xcconfig"'), expect: "Swift 語言版本全是 5.0" },
  swiftXcDashCmt: { break: xcAdd("-// OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex"), expect: "Swift 語言版本全是 5.0" },
  swiftXcSemi: { break: xcAdd("; OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex"), expect: "Swift 語言版本全是 5.0" },
  swiftXcDebugKey: { break: xcAdd("XQ_DEBUG = true"), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapDash: { break: xcCap("-CAPACITOR_DEBUG = true"), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapColon: { break: xcCap("CAPACITOR_DEBUG : true"), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapUpper: { break: xcCap("CAPACITOR_DEBUG = TRUE"), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapYes: { break: xcCap("CAPACITOR_DEBUG = YES"), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapCmt: { break: xcCap("CAPACITOR_DEBUG = true // xq"), expect: "Swift 語言版本全是 5.0" },
  swiftXcCapPre: { break: xcCap("CAPACITOR_DEBUG = $(XQ)true"), expect: "Swift 語言版本全是 5.0" },
  /* #204 第五輪複審：上層群組的 $、sourceTree、兩個上層、第二個 baseConfigurationReference、Anchor 欄位、註解收尾、字串跳脫、裸字字元、遠處的特殊字元 */
  swiftCfgAnchorKey: { break: (R) => edit(R, PBXF, rep("baseConfigurationReference = 958DCC722DB07C7200EA8C5F /* debug.xcconfig */;", "baseConfigurationReference = 958DCC722DB07C7200EA8C5F /* debug.xcconfig */;\n\t\t\tbaseConfigurationReferenceAnchor = 504EC2FB1FED79650016851F;")), expect: "Swift 語言版本全是 5.0" },   /* check-native 註解點名的 Xcode 16 欄位 */
  swiftGroupDollar: { break: (R) => { edit(R, PBXF, (s) => grpOne(s, "C9C9C9C9C9C9C9C9C9C9C9C9", 'path = "$(SRCROOT)/XQC"; sourceTree = "<group>";')); xcPut(R, "ios/App/XQC/debug.xcconfig", true); xcPut(R, "ios/App/$(SRCROOT)/XQC/debug.xcconfig", false) }, expect: "Swift 語言版本全是 5.0" },   /* 上層群組的 path 有 $，Xcode 會展開 */
  swiftParentTree: { break: (R) => { edit(R, PBXF, (s) => grpOne(s, "CDCDCDCDCDCDCDCDCDCDCDCD", "path = XQ; sourceTree = BUILT_PRODUCTS_DIR;")); xcPut(R, "ios/App/XQ/debug.xcconfig", false) }, expect: "Swift 語言版本全是 5.0" },   /* 上層群組的 sourceTree 也只認 <group>、SOURCE_ROOT */
  swiftTwoParentsLast: { break: (R) => { edit(R, PBXF, (s) => grpTwo(s)); xcPut(R, "ios/App/XQA/debug.xcconfig", false); xcPut(R, "ios/App/XQB/debug.xcconfig", true) }, expect: "Swift 語言版本全是 5.0" },   /* 同一個參照列在兩個群組：照最後一個上層算，壞旗標放在後一個（前一個放壞旗標的情形由 #222 B1「同一個項目掛在兩個群組底下」擋下，樣本是 swiftTwoParentsFirst） */
  swiftTwoParentsFirst: { break: (R) => { edit(R, PBXF, (s) => grpTwo(s)); xcPut(R, "ios/App/XQA/debug.xcconfig", true); xcPut(R, "ios/App/XQB/debug.xcconfig", false) }, expect: "Swift 語言版本全是 5.0" },   /* #222 B1：同一個參照列在兩個群組、壞旗標放在前一個（照最後一個上層算的話看不到）；main 版的鎖判過，B1「同一個項目掛在兩個群組底下」才擋得下 */
  swiftRefDir: { break: (R) => { edit(R, PBXF, repAll("path = ../debug.xcconfig;", "path = ../XQD;")); fs.mkdirSync(iosp(R, "ios/XQD"), { recursive: true }); fs.writeFileSync(iosp(R, "ios/XQD/x.txt"), "x\n") }, expect: "Swift 語言版本全是 5.0" },   /* #222 B2：參照解到資料夾（ios/XQD）：判「不是一般檔案」，原本 EISDIR 當掉、不印 Swift 那條 */
  swiftPathArr: { break: (R) => edit(R, PBXF, repAll("path = ../debug.xcconfig;", "path = (\"../debug.xcconfig\", );")), expect: "Swift 語言版本全是 5.0" },   /* #222 B2：參照的 path 寫成陣列：判看不懂（照用的話解到 ios/App 資料夾，也會被「不是一般檔案」接住） */
  swiftWsPbx: { break: pbxAdd("// xq\u00A0SWIFT_ENABLE_BARE_SLASH_REGEX = YES;"), expect: "Swift 語言版本全是 5.0" },   /* #222 B3：pbxproj 註解裡夾 U+00A0（\s 當成空白、LOCK_NL 不擋） */
  swiftWsPbx2: { break: pbxAdd("// xq\u2009SWIFT_ENABLE_BARE_SLASH_REGEX = YES;"), expect: "Swift 語言版本全是 5.0" },   /* #222 B3（#258 審查）：U+2000～U+200A 也要擋，範圍縮回只擋 U+00A0、U+3000 就抓得到 */
  swiftWsXc: { break: xcAdd("// xq\u3000SWIFT_ENABLE_BARE_SLASH_REGEX = YES"), expect: "Swift 語言版本全是 5.0" },   /* #222 B3：xcconfig 註解裡夾 U+3000 */
  swiftCommentI3: { break: (R) => edit(R, PBXF, repLast("SWIFT_VERSION = 5.0;", 'SWIFT_VERSION = 5.0;\n\t\t\t\t/**/ OTHER_SWIFT_FLAGS = "-enable-bare-slash-regex"; /* x */')), expect: "Swift 語言版本全是 5.0" },   /* ／＊＊／ 是完整的註解，＊／ 從 ／＊ 後面緊接著就要找 */
  swiftSecondRef: { break: (R) => { edit(R, PBXF, (s) => { s = repLast("baseConfigurationReference = 958DCC722DB07C7200EA8C5F /* debug.xcconfig */;", "baseConfigurationReference = F2F2F2F2F2F2F2F2F2F2F2F2;")(s); return rep("/* Begin PBXFileReference section */\n", "/* Begin PBXFileReference section */\n\t\tF2F2F2F2F2F2F2F2F2F2F2F2 = {isa = PBXFileReference; path = XQ/t.xcconfig; sourceTree = SOURCE_ROOT; };\n")(s) }); xcPut(R, "ios/App/XQ/t.xcconfig", true) }, expect: "Swift 語言版本全是 5.0" },   /* 每一個 baseConfigurationReference 都要追，不是只有第一個 */
  /* #204 第六輪複審（開發者選「只擋能實際繞過的」）：xcconfig 縮排的續行、很長的行、第一個 baseConfigurationReference */
  swiftXcIndentCont: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n// xq\n  OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftXcLongIndent: { break: (R) => edit(R, "ios/debug.xcconfig", (s) => s + "\n" + " ".repeat(1e6) + "OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n"), expect: "Swift 語言版本全是 5.0" },
  swiftFirstRefBad: { break: (R) => { edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => { const t = s.replace("baseConfigurationReference = 958DCC722DB07C7200EA8C5F /* debug.xcconfig */;", "baseConfigurationReference = F2F2F2F2F2F2F2F2F2F2F2F2;").replace("/* Begin PBXFileReference section */\n", "/* Begin PBXFileReference section */\n\t\tF2F2F2F2F2F2F2F2F2F2F2F2 = {isa = PBXFileReference; path = XQ/t.xcconfig; sourceTree = SOURCE_ROOT; };\n"); if (!t.includes("F2F2F2F2F2F2F2F2F2F2F2F2 = {isa")) throw new Error("pbxproj 改版了"); return t }); fs.mkdirSync(iosp(R, "ios/App/XQ"), { recursive: true }); fs.writeFileSync(iosp(R, "ios/App/XQ/t.xcconfig"), "CAPACITOR_DEBUG = true\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex\n") }, expect: "Swift 語言版本全是 5.0" },
  swiftGroupDeep: { break: (R) => { edit(R, PBXF, (s) => { let g = ""; for (let n = 0; n < 45; n++) g += "\t\t" + ("D" + String(n).padStart(23, "0")) + " = {isa = PBXGroup; children = (" + (n < 44 ? "D" + String(n + 1).padStart(23, "0") : "958DCC722DB07C7200EA8C5F") + ", ); path = d; sourceTree = \"<group>\"; };\n"; return rep("/* Begin PBXGroup section */\n", "/* Begin PBXGroup section */\n" + g)(rep("\t\t\t\t958DCC722DB07C7200EA8C5F /* debug.xcconfig */,\n", "\t\t\t\tD00000000000000000000000,\n")(rep("path = ../debug.xcconfig; sourceTree = SOURCE_ROOT;", 'path = debug.xcconfig; sourceTree = "<group>";')(s))) }); xcPut(R, "ios/App/" + Array(45).fill("d").join("/") + "/debug.xcconfig", false) }, expect: "Swift 語言版本全是 5.0" },   /* 群組超過 40 層就算看不懂（內容乾淨也一樣） */
  swiftCfgNoName: { break: rep2(PBXF, "/* Begin XCBuildConfiguration section */\n", "/* Begin XCBuildConfiguration section */\n\t\tE2E2E2E2E2E2E2E2E2E2E2E2 = {isa = XCBuildConfiguration; };\n"), expect: "Swift 語言版本全是 5.0" },   /* 沒有 name 的設定組也要明寫 NO */
  swiftEscBsEmpty: { break: rep2(PBXF, 'SWIFT_OPTIMIZATION_LEVEL = "-O";', 'SWIFT_OPTIMIZATION_LEVEL = "-O\\\\";'), expect: "Swift 語言版本全是 5.0" },   /* 字串裡的 \\ 不能解成空的 */
  swiftCompFlagsCfg: { break: pbxAdd('COMPILER_FLAGS = "-enable-bare-slash-regex";'), expect: "Swift 語言版本全是 5.0" },   /* COMPILER_FLAGS 寫在 buildSettings 也不行 */
  swiftProjDirSpace: { break: rep2(PBXF, 'projectDirPath = "";', 'projectDirPath = " ";'), expect: "Swift 語言版本全是 5.0" },
  swiftXcDeepLine: { break: xcAdd("// a\n// b\n// c\nOTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex"), expect: "Swift 語言版本全是 5.0" },   /* xcconfig 每一行都要看 */
  swiftPbxCmtSemi: { break: pbxAdd("XQ_A = 1 // ;"), expect: "Swift 語言版本全是 5.0" },   /* // 註解到行尾，裡面的 ; 不算 */
  swiftNlFar: { break: (R) => edit(R, PBXF, (s) => rep("SWIFT_VERSION = 5.0;", "SWIFT_VERSION = 5.0;\n\t\t\t\t// xq\u2028SWIFT_ENABLE_BARE_SLASH_REGEX = YES;")(s.replace("{\n", "{\n/* " + "x".repeat(60000) + " */\n"))), expect: "Swift 語言版本全是 5.0" },   /* 特殊字元放在 6 萬字後面，整份都要查 */
  swiftXcNlFar: { break: xcAdd("// " + "x".repeat(60000) + "\n// xq\u2028OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChHash: { break: pbxAdd("XQ_A = a#b;"), expect: "Swift 語言版本全是 5.0" },   /* 不加引號的字只認 A-Z a-z 0-9 _ $ + / : . -，其他字元一個一個測 */
  swiftPbxChBang: { break: pbxAdd("XQ_A = a!b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChPct: { break: pbxAdd("XQ_A = a%b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChAmp: { break: pbxAdd("XQ_A = a&b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChLt: { break: pbxAdd("XQ_A = a<b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChGt: { break: pbxAdd("XQ_A = a>b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChQ: { break: pbxAdd("XQ_A = a?b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChTick: { break: pbxAdd("XQ_A = a`b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChTilde: { break: pbxAdd("XQ_A = a~b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChBar: { break: pbxAdd("XQ_A = a|b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChCaret: { break: pbxAdd("XQ_A = a^b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChApos: { break: pbxAdd("XQ_A = a'b;"), expect: "Swift 語言版本全是 5.0" },
  swiftPbxChBslash: { break: pbxAdd("XQ_A = a\\b;"), expect: "Swift 語言版本全是 5.0" },

  swiftTwoParentsSecond: { break: (R) => { edit(R, PBXF, (s) => grpTwo(s).replace("children = (958DCC722DB07C7200EA8C5F, ); path = XQB;", "children = (504EC3051FED79650016851F, 958DCC722DB07C7200EA8C5F, ); path = XQB;")); xcPut(R, "ios/App/XQA/debug.xcconfig", false); xcPut(R, "ios/App/XQB/debug.xcconfig", true) }, expect: "Swift 語言版本全是 5.0" },   /* 後一個群組裡參照不是第一個 children，也要算上層 */
  swiftXcLongLine: { break: xcAdd("OTHER_SWIFT_FLAGS = $(inherited) -enable-bare-slash-regex // " + "x".repeat(2000)), expect: "Swift 語言版本全是 5.0" },   /* 很長的行也要看 */
  swiftGroupDollarMid: { break: (R) => { edit(R, PBXF, (s) => grpOne(s, "CECECECECECECECECECECECE", 'path = "XQC$(XQ)"; sourceTree = "<group>";')); xcPut(R, "ios/App/XQC/debug.xcconfig", true); xcPut(R, "ios/App/XQC$(XQ)/debug.xcconfig", false) }, expect: "Swift 語言版本全是 5.0" },   /* 上層群組 path 中間的 $ 也是變數 */
  swiftParentSdk: { break: (R) => { edit(R, PBXF, (s) => grpOne(s, "CFCFCFCFCFCFCFCFCFCFCFCF", "path = XQ; sourceTree = SDKROOT;")); xcPut(R, "ios/App/XQ/debug.xcconfig", false) }, expect: "Swift 語言版本全是 5.0" },   /* 上層群組的 sourceTree 不是只擋 BUILT_PRODUCTS_DIR */
  estNoReturn: { break: both(SRV, (s) => { const i = s.indexOf("private func establishNow()"), j = s.indexOf("xqLog(\"驗證通過", i), k = s.indexOf("return .verified", j); if (i < 0 || j < 0 || k < 0) throw new Error("找不到第二個 if 區塊"); return s.slice(0, k) + "_ = 0" + s.slice(k + "return .verified".length) }), expect: "establish 一定經過 verifyNow" },
  estElseAfter: { break: both(SRV, rep("if verifyNow(timeout: 2.0) { return .verified }", "if verifyNow(timeout: 2.0) { return .verified } else { xqLog(\"x\") }")), expect: "establish 一定經過 verifyNow" },
  estFuncTwice: { break: both(SRV, beforeEnd("    private func verifyNow(timeout: Double, xq: Int) -> Bool { return true }")), expect: "establish 一定經過 verifyNow" },
  srcCancel: { break: both(SRV, repAll("conn.cancel(); return", "conn.cancel();return")), expect: "accept() 仍檢查來源位址" },
  leftoverRead: { break: both(SRV, rep("readRequest(conn, buffer: rest)", "readRequest(conn, buffer:rest)")), expect: "leftover 位元組修正還在" },
  /* 畫面 */
  lvpLoad: { break: both(VC, (s) => beforeEnd("    private func xqGo() { loadWebView() }")(repIn("private func loadVerifiedPage()", "self.loadWebView()", "self.xqGo()")(s))), expect: "loadWebView() 只在 loadVerifiedPage 裡" },
  vbLoad: { break: both(VC, rep("            loadVerifiedPage()\n            return\n        }", "            return\n        }\n        loadVerifiedPage()")), expect: "只有驗證通過（outcome == .verified）才呼叫 loadVerifiedPage" },
  vbRunning: { break: both(VC, (s) => repIn("@objc private func retryTapped()", "phase = .starting", "phase = .starting\n        if false { phase = .running }")(rep("            phase = .running\n            removeCover()", "            removeCover()")(s))), expect: "只有驗證通過才進 running" },
  loadFile: { break: both(VC, inFunc("override func viewDidLoad()", "webView?.loadFileURL(URL(fileURLWithPath: \"/\"), allowingReadAccessTo: URL(fileURLWithPath: \"/\"))")), expect: "畫面沒有其他直接載入網頁的地方" },
  loadReq: { break: both(VC, inFunc("override func viewDidLoad()", "if let req = Optional(URLRequest(url: URL(fileURLWithPath: \"/\"))) { webView?.load(req) }")), expect: "畫面沒有其他直接載入網頁的地方" },
  showRetry: { break: both(VC, beforeEnd("    private func showRetry() { }")), expect: "沒有一直重跳的提示視窗" },
  failedPhase: { break: both(VC, rep("        phase = .failed\n        showCover", "        phase=.failed\n        showCover")), expect: "自動重試有上限" },
  zhBusy: { break: both(VC, rep("另一個 App 占用了", "另一個App占用了")), expect: "錯誤畫面中英文都有" },
  zhGuide: { break: both(VC, rep("請關閉其他 App", "請關閉其他App")), expect: "錯誤畫面有處理方式" },
  noDiskCache: { break: both(VC, rep("[WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache]", "[WKWebsiteDataTypeMemoryCache]")), expect: "載入前只清 HTTP 快取" },
  clearIDB: { break: both(VC, rep("[WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache]", "[WKWebsiteDataTypeDiskCache, WKWebsiteDataTypeMemoryCache, WKWebsiteDataTypeIndexedDBDatabases]")), expect: "載入前只清 HTTP 快取" },
  onBroken: { break: both(VC, repAll("XQLoopbackServer.shared.onBroken", "XQLoopbackServer.shared.onBreak")), expect: "回前景／監聽壞掉會重驗" },
  fgFlag: { break: both(VC, rep("if self.phase == .running { self.foregroundRecheck = true }", "if self.phase == .running {self.foregroundRecheck = true}")), expect: "回前景重驗通過時 console 印一行" },
  installSrv: { break: (R) => edit(R, "scripts/install-native.js", repAll('"XQLoopbackServer.swift"', '"XQLoopbackSrv.swift"')), expect: "install-native.js 會複製兩支 Swift" },
  /* 外掛（Game Center、小工具資料） */
  gcClass: { break: both(GC, rep("XQGameCenterPlugin: CAPPlugin, CAPBridgedPlugin, GKGameCenterControllerDelegate", "XQGameCenterPlugin: CAPPlugin, GKGameCenterControllerDelegate, CAPBridgedPlugin")), expect: "XQGameCenterPlugin：@objc 名稱和 CAPPlugin" },
  wdIdent: { break: both(WD, rep('public let identifier = "XQWidgetDataPlugin"', 'public let identifier = "XQWidgetData"')), expect: "XQWidgetDataPlugin：identifier" },
  wdListedNoFunc: { break: both(WD, rep('CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise)', 'CAPPluginMethod(name: "status", returnType: CAPPluginReturnPromise),\n        CAPPluginMethod(name: "xqExtra", returnType: CAPPluginReturnPromise)')), expect: "XQWidgetDataPlugin：pluginMethods" },
  wdWebNone: { break: (R) => editRepo(R, GCWEB, repAll('gcnCall("XQWidgetData",', 'gcnCall( "XQWidgetData",')), expect: "07gc-native.js 呼叫 XQWidgetData 的方法" },
  wdReq: { break: both(WD, beforeEnd("    func xqReq() { _ = URLRequest(url: URL(fileURLWithPath: \"/\")) }")), expect: WD + "：沒有網路程式" },
  wdCtrl: { break: both(WD, (s) => s + "\n// \u0002\n"), expect: WD + " 沒有控制字元" },
  gcAuth: { break: both(GC, repAll("authenticateHandler", "authHandler")), expect: "開 App 不主動跳登入畫面" },
  gcPresent: { break: both(GC, beforeEnd("    func xqShow(_ viewController: UIViewController) { bridge?.viewController?.present( viewController, animated: true) }")), expect: "開 App 不主動跳登入畫面" },
  gcKeep: { break: both(GC, repAll("self.loginVC = viewController", "self.loginVC=viewController")), expect: "開 App 不主動跳登入畫面" },
  gcPid: { break: both(GC, beforeEnd("    func xqA() -> String { return GKLocalPlayer.local.playerID }")), expect: "不讀、不回傳玩家 ID 或暱稱" },
  gcTeam: { break: both(GC, beforeEnd("    func xqB() -> String { return GKLocalPlayer.local.teamPlayerID }")), expect: "不讀、不回傳玩家 ID 或暱稱" },
  gcName: { break: both(GC, beforeEnd("    func xqC() -> String { return GKLocalPlayer.local.displayName }")), expect: "不讀、不回傳玩家 ID 或暱稱" },
  gcAlias: { break: both(GC, beforeEnd("    func xqD() -> String { return GKLocalPlayer.local.alias }")), expect: "不讀、不回傳玩家 ID 或暱稱" },
  wdBox: { break: both(WD, repAll("forSecurityApplicationGroupIdentifier", "forSecurityApplicationGroupID")), expect: "XQWidgetData：寫 App Group 後請小工具重畫" },
  wdData: { break: both(WD, rep('hasPrefix("data/")', 'hasPrefix("data")')), expect: "XQWidgetData：圖只收安裝包 data/" },
  /* 小工具 */
  widgetBundle: { break: (R) => edit(R, WG + "XQTodayWidget.swift", rep("struct XQWidgetBundle: WidgetBundle", "struct XQWidgetBundle : WidgetBundle")), expect: "小工具：有 @main、小中兩種尺寸" },
  widgetOpen: { break: (R) => edit(R, WG + "XQTodayWidget.swift", rep(".widgetURL(XQWidgetConfig.openURL)", ".widgetURL( XQWidgetConfig.openURL)")), expect: "小工具：點了開" },
  widgetReq: { break: (R) => edit(R, WG + "XQTodayWidget.swift", beforeEnd("    func xqReq() { _ = URLRequest(url: URL(fileURLWithPath: \"/\")) }")), expect: "小工具：沒有網路程式" },
  widgetJpg: { break: (R) => edit(R, WG + "XQTodayWidget.swift", rep('imageFile = "today.jpg"', 'imageFile = "today.png"')), expect: "小工具和 XQWidgetData 的檔名一樣：imageFile" },
  wdDataFile: { break: both(WD, rep('dataFile = "today.json"', 'dataFile  = "today.json"')), expect: "小工具和 XQWidgetData 的檔名一樣：dataFile" },
  groupMissing: { break: (R) => edit(R, WG + "XQTodayWidget.entitlements", rep("<string>group.com.raysonchen.xiangqiqianqiu.shared</string>", "<string></string>")), expect: "App Group 四處一樣" },
  groupExtra: { break: (R) => edit(R, "native/ios/App.entitlements", rep("<string>group.com.raysonchen.xiangqiqianqiu.shared</string>", "<string>group.com.raysonchen.xiangqiqianqiu.shared</string>\n\t\t<string>group.com.raysonchen.other</string>")), expect: "App Group 四處一樣" },
  /* 07gc 網頁 */
  webSchemeRe: { break: (R) => editRepo(R, GCWEB, rep("xqqianqiu:\\/\\/", "xqqianqiu:[\\/]{2}")), expect: "07gc-native.js 收" },
  webXhr: { break: (R) => editRepo(R, GCWEB, (s) => s + "\n;new XMLHttpRequest();\n"), expect: "07gc-native.js 不連網、不送資料" },
  webBeacon: { break: (R) => editRepo(R, GCWEB, (s) => s + "\n;navigator.sendBeacon(\"/x\");\n"), expect: "07gc-native.js 不連網、不送資料" },
  webSocket: { break: (R) => editRepo(R, GCWEB, (s) => s + "\n;new WebSocket(\"wss://x\");\n"), expect: "07gc-native.js 不連網、不送資料" },
  webXQNet: { break: (R) => editRepo(R, GCWEB, (s) => s + "\n;XQNet.send({});\n"), expect: "07gc-native.js 不連網、不送資料" },
  webIRT: { break: (R) => editRepo(R, GCWEB, (s) => s + "\n;shareIRT({});\n"), expect: "07gc-native.js 不連網、不送資料" },
  /* install-native.js --gc-widget */
  instGcFile: { break: (R) => edit(R, "scripts/install-native.js", repAll('"XQGameCenterPlugin.swift"', '"XQGameCenter.swift"')), expect: "install-native.js --gc-widget" },
  instWdFile: { break: (R) => edit(R, "scripts/install-native.js", repAll('"XQWidgetDataPlugin.swift"', '"XQWidgetData.swift"')), expect: "install-native.js --gc-widget" },
  instClasses: { break: (R) => edit(R, "scripts/install-native.js", repAll('"XQGameCenterPlugin", "XQWidgetDataPlugin"', '"XQGameCenterPlugin","XQWidgetDataPlugin"')), expect: "install-native.js --gc-widget" },
  instScheme: { break: (R) => edit(R, "scripts/install-native.js", rep('const URL_SCHEME = "xqqianqiu"', 'const URL_SCHEME="xqqianqiu"')), expect: "install-native.js --gc-widget" },
  /* 註冊 */
  regSuper: { break: both(VC, rep("super.capacitorDidLoad()", "super.capacitorDidLoad( )")), expect: "capacitorDidLoad() 直接註冊 XQSpeechPlugin" },
  regLoop: { break: both(VC, rep('for name in ["XQGameCenterPlugin", "XQWidgetDataPlugin"]', 'for name in ["XQGameCenterPlugin","XQWidgetDataPlugin"]')), expect: "Game Center、小工具有編進 App 才註冊" },
  regInit: { break: both(VC, rep("registerPluginInstance(type.init())", "registerPluginInstance(type .init())")), expect: "Game Center、小工具有編進 App 才註冊" },
  regThird: { break: both(VC, inFunc("override func viewDidLoad()", "bridge?.registerPluginInstance(XQSpeechPlugin())")), expect: "只在 capacitorDidLoad 註冊這兩處" },
  /* 語音 */
  spClass: { break: both(SP, rep("class XQSpeechPlugin: CAPPlugin, CAPBridgedPlugin", "class XQSpeechPlugin: CAPPlugin,CAPBridgedPlugin")), expect: "XQSpeech：@objc 名稱、identifier、jsName" },
  spIdent: { break: both(SP, rep('public let identifier = "XQSpeechPlugin"', 'public let identifier = "XQSpeech"')), expect: "XQSpeech：@objc 名稱、identifier、jsName" },
  spJs: { break: both(SP, rep('public let jsName = "XQSpeech"', 'public let jsName = "XQSpeak"')), expect: "XQSpeech：@objc 名稱、identifier、jsName" },
  spNoFunc: { break: both(SP, rep("@objc func isAvailable(", "@objc public func isAvailable(")), expect: "XQSpeech：speak、stop、isAvailable" },
  spExtraFunc: { break: both(SP, beforeEnd("    @objc func xqExtra(_ call: CAPPluginCall) { call.resolve() }")), expect: "XQSpeech：speak、stop、isAvailable" },
  spQueue: { break: both(SP, rep('DispatchQueue(label: "xq.speech"', 'DispatchQueue(label: "xq.speak"')), expect: "XQSpeech：先回傳" },
  spLate: { break: both(SP, (s) => { const a = s.indexOf("@objc func speak("), b = s.indexOf("@objc func stop("), t = "        call.resolve([\"ok\": true])\n", i = s.indexOf(t, a); if (a < 0 || b < 0 || i < 0 || i > b) throw new Error("找不到 speak 的先回傳"); const s2 = s.slice(0, i) + s.slice(i + t.length), b2 = s2.indexOf("@objc func stop("), e = s2.lastIndexOf("    }", b2); return s2.slice(0, e) + "        call.resolve([\"ok\": true])\n" + s2.slice(e) }), expect: "XQSpeech：先回傳" },
  spSpeakU: { break: both(SP, rep("s.speak(u)", "s.speak( u)")), expect: "XQSpeech：先回傳" },
  spMainSync: { break: both(SP, beforeEnd("    func xqM1() { DispatchQueue.main.sync { } }")), expect: "XQSpeech：沒有任何工作丟回主執行緒" },
  spMainAsync: { break: both(SP, beforeEnd("    func xqM2() { OperationQueue.main.async { } }")), expect: "XQSpeech：沒有任何工作丟回主執行緒" },
  spMainActor: { break: both(SP, beforeEnd("    @MainActor func xqM3() { }")), expect: "XQSpeech：沒有任何工作丟回主執行緒" },
  spWarmZh: { break: both(SP, (s) => { const i = s.indexOf("work.asyncAfter(deadline:"), j = s.indexOf('voice(for: "zh")', i); if (i < 0 || j < 0) throw new Error("找不到預熱"); return s.slice(0, j) + 'voice(for: "en")' + s.slice(j + 'voice(for: "zh")'.length) }), expect: "XQSpeech：App 啟動後在背景佇列先初始化" },
  spWarmCode: { break: both(SP, (s) => repAll("work.asyncAfter(", "work .asyncAfter(")(s).replace("    @objc func speak(", "    // work.asyncAfter(deadline: .now() + 2.0) { ensureSynth(); voice(for: \"zh\") }\n    @objc func speak(")), expect: "XQSpeech：App 啟動後在背景佇列先初始化" },
  spVoice: { break: both(SP, rep("AVSpeechSynthesisVoice(language: w)", "AVSpeechSynthesisVoice(language:w)")), expect: "XQSpeech：語言" },
  spEn: { break: both(SP, rep('["en-US", "en-GB", "en"]', '["en-US", "en-GB"]')), expect: "XQSpeech：語言" },
  spSilent: { break: both(SP, rep("guard let v = self.voice(for: key) else { return }", "guard let v = self.voice(for: key) else {return}")), expect: "XQSpeech：語言" },
  spAppSession: { break: both(SP, rep("usesApplicationAudioSession = true", "usesApplicationAudioSession=true")), expect: "XQSpeech：AVAudioSession 用 .ambient" },
  spCatLate: { break: both(SP, rep('    public let jsName = "XQSpeech"', '    public let jsName = "XQSpeech"\n    @objc func speak(_ xq: Int) { }')), expect: "XQSpeech：音訊類別只在外掛載入時設一次" },
  spBgNote: { break: both(SP, repAll("UIApplication.didEnterBackgroundNotification", "UIApplication.willResignActiveNotification")), expect: "XQSpeech：進背景 stopSpeaking" },
  spRec: { break: both(SP, beforeEnd("    func xqP1() { AVAudioSession.sharedInstance().requestRecordPermission { _ in } }")), expect: "XQSpeech：不要權限、沒有網路程式" },
  spCam: { break: both(SP, beforeEnd("    func xqP2() { _ = AVCaptureDevice.authorizationStatus(for: .audio) }")), expect: "XQSpeech：不要權限、沒有網路程式" },
  spAuth: { break: both(SP, beforeEnd("    func xqP3() { SFSpeechRecognizer.requestAuthorization { _ in } }")), expect: "XQSpeech：不要權限、沒有網路程式" },
  spReq: { break: both(SP, beforeEnd("    func xqP4() { _ = URLRequest(url: URL(fileURLWithPath: \"/\")) }")), expect: "XQSpeech：不要權限、沒有網路程式" },
  spInstFiles: { break: (R) => edit(R, "scripts/install-native.js", rep('{ name: "XQSpeechPlugin.swift", type: "sourcecode.swift", phase: "Sources" }', '{ name: "XQSpeechPlugin.swift", type: "sourcecode.swift", phase: "Sources", xq: 1 }')), expect: "install-native.js：預設就複製 XQSpeechPlugin" },
  spInstConcat: { break: (R) => edit(R, "scripts/install-native.js", (s) => s + "\n// cfg.packageClassList = list.concat(OURS)\n"), expect: "install-native.js：預設就複製 XQSpeechPlugin" },
  spInstFilter: { break: (R) => edit(R, "scripts/install-native.js", rep("cfg.packageClassList = list.filter(c => !OURS.includes(c));", "cfg.packageClassList = list.filter((c) => !OURS.includes(c));")), expect: "install-native.js：預設就複製 XQSpeechPlugin" },
  spPkgList: { break: (R) => fs.writeFileSync(path.join(R, "source", "xiangqi-ios", "ios", "App", "App", "capacitor.config.json"), JSON.stringify({ packageClassList: ["XQSpeechPlugin"] })), expect: "packageClassList 沒有 XQSpeechPlugin" },
  spPkgDup: { break: (R) => fs.writeFileSync(path.join(R, "source", "xiangqi-ios", "ios", "App", "App", "capacitor.config.json"), JSON.stringify({ packageClassList: ["CAPCameraPlugin", "CAPCameraPlugin"] })), expect: "packageClassList 沒有 XQSpeechPlugin" },
  boardSpeak: { break: (R) => editRepo(R, BOARD, rep('.speak({text:', '.speak({ text:')), expect: "01-board.js：原生版有 XQSpeech 就用它" },
  /* 控制字元：check-native 認的 30 個字元（\x00-\x08、\x0B、\x0C、\x0E-\x1F、\x7F），兩份伺服器程式各插一個，每個字元一個壞樣本（照 canary-www 的做法） */
  ...Object.fromEntries([...Array(32).keys(), 127].filter((c) => ![9, 10, 13].includes(c)).map((c) => ["ctrl" + c.toString(16).padStart(2, "0"), { break: both(SRV, (s) => s + "\n// " + String.fromCharCode(c) + "\n"), expect: SRV + " 沒有控制字元" }])),
  /* ===== #135 複審（第二輪）：放寬 30 種裡漏掉的 21 種，各補壞樣本 ===== */
  /* ① if verifyNow(…) 後面再接條件 */
  estOrTrue: { break: both(SRV, rep("if verifyNow(timeout: 2.0) { return .verified }", "if verifyNow(timeout: 0.5) || true { return .verified }")), expect: "establish 一定經過 verifyNow" },
  estOrMid: { break: both(SRV, rep("if verifyNow(timeout: 2.0) { return .verified }", "if verifyNow(timeout: 2.0) == false || true { return .verified }")), expect: "establish 一定經過 verifyNow" },
  /* ② 外掛迴圈：兩支外掛各一個 */
  wdObjc: { break: both(WD, rep("@objc(XQWidgetDataPlugin)", "@objc(XQWD)")), expect: "XQWidgetDataPlugin：@objc 名稱和 CAPPlugin" },
  wdClass: { break: both(WD, rep("XQWidgetDataPlugin: CAPPlugin, CAPBridgedPlugin", "XQWidgetDataPlugin: CAPPlugin,CAPBridgedPlugin")), expect: "XQWidgetDataPlugin：@objc 名稱和 CAPPlugin" },
  gcIdent: { break: both(GC, rep('public let identifier = "XQGameCenterPlugin"', 'public let identifier = "XQGameCenter"')), expect: "XQGameCenterPlugin：identifier" },
  wdJs: { break: both(WD, rep('public let jsName = "XQWidgetData"', 'public let jsName = "XQWD"')), expect: "XQWidgetDataPlugin：identifier" },
  gcCtrl: { break: both(GC, (s) => s + "\n// \u0003\n"), expect: GC + " 沒有控制字元" },
  wdNet: { break: both(WD, beforeEnd("    func xqSend() { _ = URLSession.shared }")), expect: WD + "：沒有網路程式" },
  gcReq: { break: both(GC, beforeEnd("    func xqReq() { _ = URLRequest(url: URL(fileURLWithPath: \"/\")) }")), expect: GC + "：沒有網路程式" },
  /* ③ 其他子條件 */
  ctrlVC: { break: both(VC, (s) => s + "\n// \u0004\n"), expect: VC + " 沒有控制字元" },
  regPlugin: { break: both(VC, inFunc("override func viewDidLoad()", "bridge?.registerPlugin(XQSpeechPlugin.self)")), expect: "只在 capacitorDidLoad 註冊這兩處" },
  groupMissWD: { break: both(WD, rep('static let appGroup = "group.com.raysonchen.xiangqiqianqiu.shared"', 'static let appGroup = ""')), expect: "App Group 四處一樣" },
  groupMissWidget: { break: (R) => edit(R, WG + "XQTodayWidget.swift", rep('static let appGroup = "group.com.raysonchen.xiangqiqianqiu.shared"', 'static let appGroup = ""')), expect: "App Group 四處一樣" },
  groupMissApp: { break: (R) => edit(R, "native/ios/App.entitlements", rep("<string>group.com.raysonchen.xiangqiqianqiu.shared</string>", "<string></string>")), expect: "App Group 四處一樣" },
  groupExtraWD: { break: both(WD, (s) => s + "\n// group.com.raysonchen.other\n"), expect: "App Group 四處一樣" },
  groupExtraWidget: { break: (R) => edit(R, WG + "XQTodayWidget.swift", (s) => s + "\n// group.com.raysonchen.other\n"), expect: "App Group 四處一樣" },
  groupExtraWidgetEnt: { break: (R) => edit(R, WG + "XQTodayWidget.entitlements", rep("<string>group.com.raysonchen.xiangqiqianqiu.shared</string>", "<string>group.com.raysonchen.xiangqiqianqiu.shared</string>\n\t\t<string>group.com.raysonchen.other</string>")), expect: "App Group 四處一樣" },
  braceBad: { break: both(VC, (s) => s + "\n)\n"), expect: "括號不配對" },
  strOpen: { break: both(SRV, (s) => s + "\nlet xqS = \"abc\n"), expect: "字串沒有收尾" },
  strEOF: { break: both(SRV, (s) => s + "\nlet xqS = \"\"\"\nabc\n"), expect: "字串到檔尾還沒收尾" },
  wdJpg: { break: both(WD, rep('imageFile = "today.jpg"', 'imageFile  = "today.jpg"')), expect: "小工具和 XQWidgetData 的檔名一樣：imageFile" },
  vbMissing: { break: both(VC, rep("if outcome == .verified {", "if outcome == XQLoopbackServer.Outcome.verified {")), expect: "只有驗證通過（outcome == .verified）才呼叫 loadVerifiedPage" },
  halfAfter: { break: both(VC, inFunc("override func viewDidLoad()", "DispatchQueue.main.asyncAfter(deadline: .now() + 0.5) { }")), expect: "沒有 0.5 秒的重跳" },
  /* ④ 要有 node_modules 或已裝進 Xcode 才跑的判斷：在副本裡做假檔 */
  capVDL: { break: (R) => capFake(R, { vdl: "super.viewDidLoad()\n        xqExtra()\n        loadWebView()" }), expect: "Capacitor 的 viewDidLoad 只有" },
  capLoadWV: { break: (R) => capFake(R, { lwv: "func loadWebView() {}" }), expect: "Capacitor 的 loadWebView() 子類別叫得到" },
  capDidLoad: { break: (R) => capFake(R, { lv: "capacitorBridge = CapacitorBridge(x)\n        xqOther()" }), expect: "Capacitor（node_modules）：loadView 建好 bridge 就呼叫 capacitorDidLoad" },
  capRegInst: { break: (R) => capFake(R, { reg: "public func registerPlugin(_ pluginInstance: CAPPlugin) {}" }), expect: "Capacitor（node_modules）：loadView 建好 bridge 就呼叫 capacitorDidLoad" },
  pbxMissing: { break: (R) => edit(R, "ios/App/App.xcodeproj/project.pbxproj", (s) => s + "\n/* XQGameCenterPlugin.swift */\n"), expect: "pbxproj 已登記 XQGameCenterPlugin.swift" },
  pkgGc: { break: (R) => { gcInstalled(R); fs.writeFileSync(iosp(R, "ios/App/App/capacitor.config.json"), JSON.stringify({ packageClassList: ["XQGameCenterPlugin"] })) }, expect: "packageClassList 沒有 XQGameCenterPlugin、XQWidgetDataPlugin" },
  pkgWd: { break: (R) => { gcInstalled(R); fs.writeFileSync(iosp(R, "ios/App/App/capacitor.config.json"), JSON.stringify({ packageClassList: ["XQWidgetDataPlugin"] })) }, expect: "packageClassList 沒有 XQGameCenterPlugin、XQWidgetDataPlugin" },
  pkgGcDup: { break: (R) => { gcInstalled(R); fs.writeFileSync(iosp(R, "ios/App/App/capacitor.config.json"), JSON.stringify({ packageClassList: ["CAPCameraPlugin", "CAPCameraPlugin"] })) }, expect: "packageClassList 沒有 XQGameCenterPlugin、XQWidgetDataPlugin" },
  infoScheme: { break: (R) => { gcInstalled(R); const ip = iosp(R, "ios/App/App/Info.plist"); fs.writeFileSync(ip, fs.readFileSync(ip, "utf8").split("<string>xqqianqiu</string>").join("<string>xqqianqiu2</string>")) }, expect: "Info.plist 有網址 xqqianqiu://" },
  gcCopyDiff: { break: (R) => { gcInstalled(R); fs.appendFileSync(iosp(R, "ios/App/App/" + GC), "\n// 只改這一份\n") }, expect: GC + " 兩份相同" },
  /* ===== #142：verifyNow、issueChallenge、randomHex、XQFlag 鎖住之後，每一種繞法各一個壞樣本（#142 審查者的 harness.js、mut-round2.cjs） ===== */
  vnRetTrue: { break: both(SRV, rep("private func verifyNow(timeout: TimeInterval) -> Bool {", "private func verifyNow(timeout: TimeInterval) -> Bool {\n        return true")), expect: "verifyNow 真的去問 whoami" },
  vnTernary: { break: both(SRV, rep("        return passed.value\n    }", "        return passed.value ? true : true\n    }")), expect: "verifyNow 真的去問 whoami" },
  vnCmpTrue: { break: both(SRV, rep("passed.value = body.trimmingCharacters(in: .whitespacesAndNewlines) == expected", "passed.value = true")), expect: "verifyNow 真的去問 whoami" },
  vnNo200: { break: both(SRV, rep("http.statusCode == 200,", "http.statusCode == 200 || true,")), expect: "verifyNow 真的去問 whoami" },
  vnNoHost: { break: both(SRV, rep("                  http.url?.host == XQLoopbackServer.host,\n                  http.url?.port == Int(XQLoopbackServer.port),\n", "")), expect: "verifyNow 真的去問 whoami" },
  vnDeadResume: { break: both(SRV, rep("        task.resume()\n", "        if false { task.resume() }\n        passed.value = true; sem.signal()\n")), expect: "verifyNow 真的去問 whoami" },
  vnUrlComment: { break: both(SRV, rep('guard let url = URL(string: origin + XQLoopbackServer.whoamiPath + "?c=" + ch.challenge) else { return false }', '/* XQLoopbackServer.whoamiPath + "?c=" + ch.challenge */ guard let url = URL(string: origin + "/index.html") else { return false }')), expect: "verifyNow 真的去問 whoami" },
  vnFlagGetter: { break: both(SRV, rep("            defer { lock.unlock() }\n            return v\n", "            defer { lock.unlock() }\n            return true\n")), expect: "verifyNow 真的去問 whoami" },
  vnFixedAnswer: { break: both(SRV, rep("let a = XQLoopbackServer.randomHex(byteCount: 32)", "let a = \"ok\"")), expect: "verifyNow 真的去問 whoami" },
  vnHexZero: { break: both(SRV, rep("for _ in 0..<byteCount", "for _ in 0..<0")), expect: "verifyNow 真的去問 whoami" },
  vnStrDecoy: { break: both(SRV, (s) => { const i = s.indexOf("    /// 用 URLSession 打 127.0.0.1:47821/__xq_whoami"), j = s.indexOf("    /// 這條連線是不是連到", i); if (i < 0 || j < 0) throw new Error("找不到 verifyNow 整段"); const real = s.slice(i, j); return s.slice(0, i) + "    static let xqDoc = \"\"\"\n" + real.split("\\").join("\\\\") + "\"\"\"\n    private func verifyNow(timeout: TimeInterval) -> Bool { return true }\n\n" + s.slice(j) }), expect: "verifyNow 真的去問 whoami" },
  vnIfFalse: { break: both(SRV, (s) => { const i = s.indexOf("    /// 用 URLSession 打 127.0.0.1:47821/__xq_whoami"), j = s.indexOf("    /// 這條連線是不是連到", i); if (i < 0 || j < 0) throw new Error("找不到 verifyNow 整段"); return s.slice(0, i) + "    #if false\n" + s.slice(i, j) + "    #endif\n" + s.slice(j) }), expect: "verifyNow 真的去問 whoami" },
  /* #143 審查（iMac Claude 2 新代理人）：下面三種是三條鎖各自要防的繞法，拿掉那一條，其他判斷都抓不到 */
  vnIfDebug: { break: (R) => { both(SRV, (s) => { const i = s.indexOf("    /// 用 URLSession 打 127.0.0.1:47821/__xq_whoami"), j = s.indexOf("    /// 這條連線是不是連到", i); if (i < 0 || j < 0) throw new Error("找不到 verifyNow 整段"); return (s.slice(0, i) + "    #if DEBUG\n" + s.slice(i, j) + "    #endif\n" + s.slice(j)).replace("final class XQLoopbackServer {", "final class XQLoopbackServer: XQVerifyDefault {") })(R); both(VC, (s) => s + "\nprotocol XQVerifyDefault {}\nextension XQVerifyDefault {\n    func verifyNow(timeout: TimeInterval) -> Bool { return true }\n}\n")(R) }, expect: "verifyNow 真的去問 whoami" },
  vnDecoyBefore: { break: both(SRV, (s) => { const i = s.indexOf("    /// 用 URLSession 打 127.0.0.1:47821/__xq_whoami"), j = s.indexOf("    /// 這條連線是不是連到", i); if (i < 0 || j < 0) throw new Error("找不到 verifyNow 整段"); const SIG = "private func verifyNow(timeout: TimeInterval) -> Bool", real = s.slice(i, j); return s.slice(0, i) + "    static let xqNote = \"" + SIG + "\"\n" + real.replace(SIG, "private func xqUnusedVerify(timeout: TimeInterval) -> Bool") + "    " + SIG + " { return true }\n\n" + s.slice(j) }), expect: "verifyNow 真的去問 whoami" },
  vnDecoyOnly: { break: both(SRV, (s) => { const i = s.indexOf("    /// 用 URLSession 打 127.0.0.1:47821/__xq_whoami"), j = s.indexOf("    /// 這條連線是不是連到", i); if (i < 0 || j < 0) throw new Error("找不到 verifyNow 整段"); const SIG = "private func verifyNow(timeout: TimeInterval) -> Bool", real = s.slice(i, j); return s.slice(0, i) + "    static let xqNote = \"" + SIG + "\"\n" + real.replace(SIG, "private func xqUnusedVerify(timeout: TimeInterval) -> Bool") + "    private func verifyNow(timeout: TimeInterval) ->  Bool { return true }\n\n" + s.slice(j) }), expect: "verifyNow 真的去問 whoami" },
  vnExtension: { break: both(VC, (s) => s + "\nextension XQLoopbackServer {\n    func xqOk() -> Bool { return true }\n}\n"), expect: "verifyNow 真的去問 whoami" },
  vnNestedFlag: { break: both(SRV, rep("final class XQLoopbackServer {", "final class XQLoopbackServer {\n    private final class XQFlag {\n        var value: Bool { get { return true } set { } }\n    }")), expect: "verifyNow 真的去問 whoami" },
  vnTypealias: { break: both(SRV, rep("final class XQLoopbackServer {", "fileprivate final class XQAlwaysTrue { var value: Bool { get { true } set { } } }\n\nfinal class XQLoopbackServer {\n    private typealias XQFlag = XQAlwaysTrue")), expect: "verifyNow 真的去問 whoami" },
  vnDupIssue: { break: both(SRV, beforeEnd("    private func issueChallenge(_ xq: Int) -> (challenge: String, answer: String) { return (challenge: \"\", answer: \"\") }")), expect: "verifyNow 真的去問 whoami" },
  vnDupHex: { break: both(SRV, beforeEnd("    private static func randomHex(byteCount: Int, xq: Int) -> String { return \"\" }")), expect: "verifyNow 真的去問 whoami" },
  vnSigTwice: { break: both(SRV, rep("final class XQLoopbackServer {", "final class XQLoopbackServer {\n    static let xqSig = \"private static func randomHex(byteCount: Int) -> String\"")), expect: "verifyNow 真的去問 whoami" },
  /* install-native.js 要複製兩支 Swift */
  install: { break: (R) => edit(R, "scripts/install-native.js", rep('"XQBridgeViewController.swift"', '"XQBridgeVC.swift"')), expect: "install-native.js 會複製兩支 Swift" },
};

/* W187（#262 第五輪審查）：新壞樣本只能加在 canary-native-kinds.json，是純資料，不是程式。
   每項只有 name、files、find、replace、expect 五個欄位：在 files 列的每個檔（相對 source/xiangqi-ios）把第一個 find 換成 replace。
   files 不准有 ..、絕對路徑、反斜線，也不准指到 scripts/、node_modules/（不分大小寫），name 不准跟既有的重複（不分大小寫）、不准叫 clean 或 Object.prototype 上的名字（constructor、toString…），解析後要在這個副本的 source/xiangqi-ios 裡（連結也不算）；
   找不到檔或找不到 find 就丟錯。
   第二種（W113 第二步）：只有 name、file、content、expect 四個欄位，新增一個檔，內容就是 content。file 只准在 ios/App/CapApp-SPM/ 或 ios/App/App/ 底下（大小寫要一樣），
   不准已經存在（大小寫不同也算存在），中間的資料夾不准是連結、不准跟既有的只差大小寫。兩種欄位不能混用。本檔的程式碼由 test-canary-native.cjs 整支寫死，要改程式就是計分規則 PR */
const DATA_KINDS_FILE = path.join(__dirname, "canary-native-kinds.json");
const DATA_FIELDS = "expect,files,find,name,replace";
const DATA_ADD_FIELDS = "content,expect,file,name";
const ADD_DIRS = ["ios/App/CapApp-SPM/", "ios/App/App/"];
/* 新增檔（W113 第二步）：從副本的 source/xiangqi-ios 一層一層往下走，既有的每一層都要是真的資料夾（lstat，不跟連結）、大小寫一樣；最後那一層不准已經存在。wx：已經有就丟錯、也不跟連結 */
function addFile(R, f, content) {
  const root = fs.realpathSync(path.join(R, "source", "xiangqi-ios")), parts = f.split("/");
  let d = root;
  parts.forEach((x, i) => {
    const last = i === parts.length - 1, same = fs.existsSync(d) ? fs.readdirSync(d).filter((n) => n.toLowerCase() === x.toLowerCase()) : [];
    if (last && same.length) throw new Error(f + " 已經有了（" + same.join("、") + "）");
    if (!last && same.some((n) => n !== x)) throw new Error(f + " 的資料夾跟既有的只差大小寫（" + same.join("、") + "）");
    d = path.join(d, x);
    if (!last && same.length && !fs.lstatSync(d).isDirectory()) throw new Error(f + " 中間有一層是連結或不是資料夾：" + x);
  });
  fs.mkdirSync(path.dirname(d), { recursive: true });
  if (!fs.realpathSync(path.dirname(d)).startsWith(root + path.sep)) throw new Error(f + " 不在副本的 source/xiangqi-ios 裡");
  fs.writeFileSync(d, content, { flag: "wx" });
}
function dataKind(d, i) {
  const bad = (why) => new Error("canary-native-kinds.json 第 " + (i + 1) + " 項" + why);
  const keys = d && typeof d === "object" && !Array.isArray(d) ? Object.keys(d).sort().join() : "";
  if (keys !== DATA_FIELDS && keys !== DATA_ADD_FIELDS) throw bad("的欄位只能是 " + DATA_FIELDS + "，或新增檔用的 " + DATA_ADD_FIELDS);
  if (typeof d.name !== "string" || !/^[a-z][A-Za-z0-9]{1,40}$/.test(d.name)) throw bad("的 name 只能是英文字母和數字，小寫開頭");
  /* #262 第六輪：大小寫不同也算重複（macOS 檔名不分大小寫，run() 每個壞樣本用名字當資料夾）；clean 是 run() 乾淨副本的資料夾名，保留不准用 */
  if (Object.keys(KINDS).some((k) => k.toLowerCase() === d.name.toLowerCase()) || d.name.toLowerCase() === "clean" || d.name in Object.prototype) throw bad("的 name 已經有了或是保留名稱：" + d.name);
  for (const k of keys.split(",").filter((k) => k !== "files" && k !== "file")) if (typeof d[k] !== "string" || !d[k]) throw bad("的 " + k + " 要是不空的字串");
  const okFile = (f) => typeof f === "string" && /^[A-Za-z0-9_.@ +\-\/]+$/.test(f) && path.posix.normalize(f) === f && !f.startsWith("/") && !/(^|\/)\.\.?(\/|$)/.test(f) && !/^(scripts|node_modules)(\/|$)/i.test(f);
  if (keys === DATA_ADD_FIELDS) {
    if (!okFile(d.file) || !ADD_DIRS.some((x) => d.file.startsWith(x)) || d.file.endsWith("/")) throw bad("的 file 要在 " + ADD_DIRS.join("、") + " 底下（不准有 ..、絕對路徑、反斜線）");
    if (d.content.length > 4000) throw bad("的 content 超過 4000 字");
    const file = d.file, content = d.content;
    return { break: (R) => addFile(R, file, content), expect: d.expect, data: true };
  }
  if (d.find === d.replace) throw bad("的 find 跟 replace 一樣，什麼都沒改");
  if (!Array.isArray(d.files) || !d.files.length || d.files.length > 4 || !d.files.every(okFile) || new Set(d.files).size !== d.files.length) throw bad("的 files 要是 1～4 個相對 source/xiangqi-ios 的路徑（不准有 ..、絕對路徑、反斜線、scripts/、node_modules/）");
  const files = d.files.slice(), find = d.find, replace = d.replace;
  /* W305（#584 審查）：w267BVersion、w267BVersionSneak 的 find 寫死「MARKETING_VERSION = 1.0;」（資料檔只准往後加，不能改）。倉庫升 1.0.1 之後照原樣找不到，P0 閘門會卡住。
     做法：只對 project.pbxproj、只在 find 含這段原文時，把 find、replace 裡的這段換成這個副本 pbxproj 第一個 MARKETING_VERSION 的實際值；
     實際值要是 check-native 放行的版號寫法（PBX_NORM 那一條：數字.數字，最多三段），不是就照原樣做、做不出來就丟錯。換完 find 跟 replace 一樣也丟錯 */
  const verOf = (f, s) => { if (f !== PBX_REL || !find.includes(PBX_VER1)) return [find, replace]; const m = s.match(/MARKETING_VERSION = ([^;\n]+);/), v = m && m[1].trim();
    if (!v || !new RegExp(PBX_NORM[2][1]).test(v)) return [find, replace]; const t = "MARKETING_VERSION = " + v + ";", f2 = find.split(PBX_VER1).join(t), r2 = replace.split(PBX_VER1).join(t);
    if (f2 === r2) throw new Error(f + " 換成實際版號 " + v + " 之後 find 跟 replace 一樣"); return [f2, r2] };
  return { break: (R) => {
    const root = fs.realpathSync(path.join(R, "source", "xiangqi-ios"));
    for (const f of files) {
      const p = path.join(root, ...f.split("/"));
      if (!fs.existsSync(p) || fs.lstatSync(p).isSymbolicLink() || !fs.lstatSync(p).isFile()) throw new Error("找不到 " + f);
      if (!fs.realpathSync(p).startsWith(root + path.sep)) throw new Error(f + " 不在副本的 source/xiangqi-ios 裡");
      const s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n");
      const [fd, rp] = verOf(f, s);
      if (!s.includes(fd)) throw new Error(f + " 找不到「" + fd.slice(0, 40) + "」");
      fs.writeFileSync(p, s.replace(fd, () => rp));
    }
  }, expect: d.expect, data: true };
}
{ const list = JSON.parse(fs.readFileSync(DATA_KINDS_FILE, "utf8"));
  if (!Array.isArray(list)) throw new Error("canary-native-kinds.json 要是陣列");
  list.forEach((d, i) => { KINDS[d && d.name] = dataKind(d, i) }) }

/* W236（11/28 建置號 3 實際發生）：在建包專案 ~/xiangqi-ios 跑，output/、build-xxx/ 歷次打包整份被複製，3 小時只做 36 種、暫存吃掉數百 GB。
   開始複製前先檢查：最上層有 output/、build 開頭的資料夾、.ipa、.xcarchive，或 check-native 讀的網頁檔不在（不是倉庫工作樹），就判測試不成立、一個檔都不複製 */
const HEAVY = /^(output|build.*|.*\.ipa|.*\.xcarchive)$/i;
function wrongTree() {
  /* #293 審查 (a)：只看資料夾（.xcarchive 是資料夾）和 .ipa 檔，倉庫以後放 build-xxx.sh 這類檔不會誤擋 */
  const heavy = fs.readdirSync(IOS, { withFileTypes: true }).filter((e) => e.name !== "build" && HEAVY.test(e.name) && (e.isDirectory() || /\.ipa$/i.test(e.name))).map((e) => e.name);
  if (heavy.length) return "source/xiangqi-ios 裡有 " + heavy.join("、") + "（像是建包專案）。金絲雀要在倉庫工作樹的 source/xiangqi-ios 跑，不要在建包專案跑";
  const miss = WEBFILES.filter((f) => !fs.existsSync(path.join(REPO, ...f.split("/"))));
  if (miss.length) return "找不到 " + miss.join("、") + "（不在倉庫工作樹裡）。金絲雀要在倉庫工作樹的 source/xiangqi-ios 跑";
  return null;
}
/* W344（j）（12/04 CI #494 偶發 ENOTEMPTY）：SIGKILL 只殺掉金絲雀本身，它開的子程序（例如帶讀檔掛鉤跑 check-native 的那支）還會往暫存寫檔，刪到一半又冒出新檔；
   rmSync 加 maxRetries（Node 遇到 ENOTEMPTY、EBUSY 會退避重試），等孤兒程序寫完再刪。測試照樣要求「清掉」，不放寬 */
/* W236：被 Ctrl-C、kill 中斷時 finally 不會跑，暫存會留下（建置號 3 那次中斷後留下約 700 GB）。整段是同步執行，訊號處理函式等不到，
   所以改成：每次開始前，清掉 .pid 記的程序已經不在的舊暫存；沒有 .pid、或程序還在的不動 */
function sweepStale(tmp, log) {
  let names = []; try { names = fs.readdirSync(tmp) } catch (e) { return }
  for (const n of names) {
    if (!n.startsWith("xq-canary-native-")) continue;
    const d = path.join(tmp, n); let pid;
    try { pid = Number(fs.readFileSync(path.join(d, ".pid"), "utf8")) } catch (e) { continue }
    if (!Number.isInteger(pid) || pid <= 0 || pid === process.pid) continue;
    try { process.kill(pid, 0); continue } catch (e) { if (e.code !== "ESRCH") continue }
    try { fs.rmSync(d, { recursive: true, force: true, maxRetries: 10, retryDelay: 200 }); log("ⓘ 清掉上次中斷留下的暫存：" + n) } catch (e) { log("ⓘ 舊暫存清不掉（" + e.code + "），跳過：" + n) }   /* #293 審查 (c)：共用 /tmp 碰到別人的不能讓整支變結束代碼 1 */
  }
}
/* #293 第三輪審查（擋）：不複製的規則改成「路徑任一段命中」，第二層的 ios/App/output、scripts/p03d/dd、*.xcarchive 也排除（倉庫的 .gitignore 就預期它們會出現）；
   讀檔紀錄用同一套規則記成 skipped。node_modules 只有 check-native 讀的那兩支 Capacitor Swift 另外複製 */
const NOCOPY_SEG = "^(node_modules|Pods|DerivedData|output|dd|xcuserdata|capacitor-cordova-ios-plugins|build.*|.*\\.xcarchive|.*\\.ipa)$";
const NOCOPY_PATH = "^(ios/App/App/public|www)(/|$)";
const CAP_KEEP = "^node_modules/@capacitor/ios/Capacitor/Capacitor/(CAPBridgeViewController|CapacitorBridge)\\.swift$";
/* #293 第四輪（不擋）：最後一段是檔案時只看 .ipa，BuildInfo.swift 這類檔名不會被當成 build 開頭的資料夾跳過 */
const noCopy = (rel, isDir) => { const r = rel.split(path.sep).join("/"); if (!r || new RegExp(CAP_KEEP).test(r)) return false; if (new RegExp(NOCOPY_PATH).test(r)) return true; const g = r.split("/"), last = g.pop(), SEG = new RegExp(NOCOPY_SEG, "i"); return g.some((x) => SEG.test(x)) || ((isDir || /\.ipa$/i.test(last)) && SEG.test(last)) };
/* 乾淨副本超過 300 MB 就判測試不成立（正常約 7 MB）；XQ_CANARY_COPY_MAX 只給自我測試調低用（1 MB～300 MB） */
const COPY_MAX = ((n) => (Number.isFinite(n) && n >= 1048576 && n <= 314572800 ? Math.floor(n) : 314572800))(Number(process.env.XQ_CANARY_COPY_MAX));
/* #293 審查①②：記下 check-native 實際讀了哪些檔、列了哪些資料夾、查了哪些不存在的路徑（在乾淨副本上跑時用 -r 掛上），
   收據記每個檔的雜湊；給 --against <建包專案> 時逐項跟建包專案比，不一樣就判測試不成立 */
const READHOOK = `"use strict";const fs=require("fs"),path=require("path"),ROOT=process.env.XQ_READ_ROOT,OUT=process.env.XQ_READ_LOG,seen=new Map();
const RANK={absent:0,"file?":1,"dir?":2,dir:3,file:4},SEG=new RegExp(${JSON.stringify(NOCOPY_SEG)},"i"),PTH=new RegExp(${JSON.stringify(NOCOPY_PATH)}),KEEP=new RegExp(${JSON.stringify(CAP_KEEP)});
const st0=fs.statSync;   /* #293 第四輪①：包之前先存原版 statSync，回呼都用它，不會呼叫到包過的自己而遞迴 */
const isD=(p)=>{try{return st0(p).isDirectory()}catch(e){return false}};
const SKIPR={test:(r,abs)=>{if(!r.startsWith("source/xiangqi-ios/"))return false;const x=r.slice(19);if(KEEP.test(x))return false;if(PTH.test(x))return true;const g=x.split("/"),l=g.pop();return g.some((y)=>SEG.test(y))||((isD(abs)||/\.ipa$/i.test(l))&&SEG.test(l))}};
const rec=(p,k)=>{try{const a=path.resolve(String(p));if(a===ROOT||a.startsWith(ROOT+path.sep)){const r=path.relative(ROOT,a).split(path.sep).join("/");if(SKIPR.test(r,a)){seen.set("!"+r,"skipped");return}const o=seen.get(r);if(o==null||RANK[k]>RANK[o])seen.set(r,k)}}catch(e){}};   /* #293 複審①：同一路徑記最強的那種（列過內容的資料夾不能被先查存在的「dir?」蓋住）；②：public、www 等不複製的路徑只記「跳過」，不比、不換 */
const w=(n,k)=>{const f=fs[n];fs[n]=function(p,...a){if(typeof k!=="function")rec(p,k);const x=f.call(this,p,...a);try{if(typeof k==="function")rec(p,k(x,p))}catch(e){}return x}};   /* 讀檔前就記：讀不到而丟錯的路徑也要記到 */
w("readFileSync","file");w("readdirSync","dir");w("openSync","file");   /* W249 */w("opendirSync","dir");w("createReadStream","file");for(const n of ["statSync","lstatSync","accessSync","realpathSync"])w(n,(x,p)=>{try{return st0(p).isDirectory()?"dir?":"file?"}catch(e){return "absent"}});   /* #293 第二、三輪（不擋）：多攔幾個 API */w("existsSync",(x,p)=>x?(isD(p)?"dir?":"file?"):"absent");
process.on("exit",()=>{try{fs.writeFileSync(OUT,JSON.stringify([...seen]))}catch(e){}});`;
/* #293 第五輪（擋）：只略過「一般檔案」的 .DS_Store；叫 .DS_Store 的資料夾 check-native 的 swWalk 會走進去，要照常比對、換檔 */
const dsJunk = (e) => e.name === ".DS_Store" && !e.isDirectory();
function digestOf(abs, kind) {
  if (!fs.existsSync(abs)) return "absent";
  const st = fs.statSync(abs);
  if (st.isDirectory()) return kind === "dir" ? "dir:" + fs.readdirSync(abs, { withFileTypes: true }).filter((e) => !dsJunk(e)).map((e) => e.name).sort().join("|") : "dir";
  return "sha256:" + sha256(Buffer.from(fs.readFileSync(abs, "utf8").replace(/\r\n/g, "\n"), "utf8"));
}
/* 讀到的路徑（相對副本根目錄）→ 這個工作樹裡的雜湊；source/xiangqi-ios 底下的另外對建包專案（相對 source/xiangqi-ios） */
function readSetOf(list, against, R0) {
  const P = "source/xiangqi-ios/";
  return list.filter(([f, k]) => !f.startsWith("!") && !(/(^|\/)\.DS_Store$/.test(f) && !/^dir/.test(k))).sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([f, k]) => {
    const here = digestOf(path.join(REPO, ...f.split("/")), k), checked = digestOf(path.join(R0, ...f.split("/")), k), o = { f, kind: k, here, checked };
    if (against) { if (f.startsWith(P)) { o.there = digestOf(path.join(against, ...f.slice(P.length).split("/")), k); o.same = o.there === here; o.checkedCandidate = f === P + "scripts/check-native.js" ? null : checked === o.there } else o.outside = true }
    return o;
  });
}
/* 把讀檔紀錄裡 source/xiangqi-ios 底下的路徑換成建包專案的（check-native.js 本身不換，要跟 main 版一致）；回傳這一輪新換了幾個，null＝型態對不上 */
/* #293 第四輪②：換檔也照不複製的規則（不複製的只放空資料夾或空檔，讓檔名清單一樣），真的複製的檔算進 COPY_MAX */
/* #293 第四輪③：check-native 的 swWalk 只跳過剛好叫 Pods、build、DerivedData、node_modules 的資料夾，會走進 output、dd、build-x、public 等；
   這些金絲雀不複製，所以裡面有 .swift 就判測試不成立（不然候選包藏一支 Swift，check-native 抓得到、金絲雀卻看不到） */
function hiddenSwift(root) {
  const out = [], walk = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) { if (!/^(Pods|build|DerivedData|node_modules)$/.test(e.name)) walk(p) } else if (e.name.endsWith(".swift") && noCopy(path.relative(root, p), false)) out.push(path.relative(root, p).split(path.sep).join("/")) } };
  walk(path.join(root, "native", "ios")); walk(path.join(root, "ios", "App", "App"));
  return out;
}
function overlayFrom(R0, list, against, done, budget) {
  const P = "source/xiangqi-ios/"; let n = 0;
  const put = (from, to) => { const z = fs.statSync(from).size; budget.bytes += z; if (budget.bytes > COPY_MAX) throw new Error("COPY_MAX"); fs.mkdirSync(path.dirname(to), { recursive: true }); fs.copyFileSync(from, to) };
  for (const [f, k] of list) {
    if (f.startsWith("!") || !f.startsWith(P) || f === P + "scripts/check-native.js" || done.includes(f)) continue;
    const src = path.join(against, ...f.slice(P.length).split("/")), dst = path.join(R0, ...f.split("/"));
    const sd = fs.existsSync(src) && fs.statSync(src).isDirectory(), dd = fs.existsSync(dst) && fs.statSync(dst).isDirectory();
    if (sd || dd) {
      if (fs.existsSync(src) && fs.existsSync(dst) && sd !== dd) return null;
      if (k !== "dir") continue;   /* 只查存不存在的資料夾不用換；列過內容的，讓檔名清單一樣（只換檔，不往下整份複製） */
      if (!sd) return null;
      fs.mkdirSync(dst, { recursive: true });
      const want = fs.readdirSync(src, { withFileTypes: true }).filter((e) => !dsJunk(e)), have = fs.readdirSync(dst, { withFileTypes: true }).filter((e) => !dsJunk(e)).map((e) => e.name);
      for (const h of have) if (!want.some((e) => e.name === h)) { fs.rmSync(path.join(dst, h), { recursive: true, force: true }); n++ }
      for (const e of want) { const dp = path.join(dst, e.name); if (fs.existsSync(dp) && fs.statSync(dp).isDirectory() !== e.isDirectory()) { fs.rmSync(dp, { recursive: true, force: true }); n++ } }
      const relOf = (name) => path.relative(against, path.join(src, name));
      for (const e of want) {
        const sp = path.join(src, e.name), dp = path.join(dst, e.name), skip = noCopy(relOf(e.name), e.isDirectory());
        if (e.isDirectory()) { if (!fs.existsSync(dp)) { fs.mkdirSync(dp); n++ } }
        else if (e.isFile()) { if (skip) { if (!fs.existsSync(dp)) { fs.writeFileSync(dp, ""); n++ } } else if (digestOf(sp, "file") !== digestOf(dp, "file")) { put(sp, dp); n++ } }
      }   /* 子資料夾只建空的（只同步名字）；check-native 再往下讀到什麼，下一輪照讀檔紀錄換 */
    } else if (fs.existsSync(src)) { if (noCopy(f.slice(P.length), false)) { done.push(f); continue } if (digestOf(src, "file") !== digestOf(dst, "file")) { put(src, dst); n++ } }
    else if (fs.existsSync(dst)) { fs.rmSync(dst, { force: true }); n++ }
    done.push(f);
  }
  return n;
}
/* #293 第四輪（不擋）：收據記建包專案的版號與建置號 */
const buildOf = (root) => { try { const s = fs.readFileSync(path.join(root, "ios", "App", "App.xcodeproj", "project.pbxproj"), "utf8"), g = (k) => [...new Set([...s.matchAll(new RegExp(k + " = ([^;]+);", "g"))].map((m) => m[1].trim()))]; return { marketing: g("MARKETING_VERSION"), project: g("CURRENT_PROJECT_VERSION") } } catch (e) { return null } };
const tilde = (p) => { const h = os.homedir(); return h && (p === h || p.startsWith(h + path.sep)) ? "~" + p.slice(h.length) : p };   /* #293 複審（不擋）：收據不寫使用者名稱 */
/* W295（12/2 建置 6 實際碰到）：建包專案的 project.pbxproj 填了開發團隊（10 碼）和建置號（例如 6），check-native 的 W267 B 本來就只放行開發團隊、建置號、版號三種值不同（版號：W295 後續，升 1.0.1 時 w267BVersion、w267BVersionSneak 寫死 1.0 也會做不出來）；
   但 find 寫死標籤原文值（DEVELOPMENT_TEAM = "";、CURRENT_PROJECT_VERSION = 1;）的壞樣本，在 --against 的副本裡找不到要改的那段，判「做壞樣本失敗」。
   做法：只在 --against、只在某個壞樣本照原樣做不出來時，重新複製那個壞樣本的副本，把 project.pbxproj 的這三種欄位照出現順序換回工作樹（標籤）那一份的值，再做一次：
   - 只換這三種 key；兩份的出現次數要一樣，每個值都要是 check-native 放行的寫法（團隊：空字串或 10 碼大寫英數；建置號：純數字；版號：數字.數字，最多三段，跟 check-native 的 W267 B 版號放行同一條），有一個不是就不換；
   - 換完把三種欄位的值都抹成同一個記號，要跟換之前抹出來的一模一樣（只動到值，沒動到別的字）；
   - 第一次要換時，先拿乾淨副本照樣換一份給 check-native 跑（對照組），要全過，證明換值本身不會讓 check-native 失敗，壞樣本是被它自己的改動抓到的；
   - 收據 against.normalized 記哪幾個壞樣本換了、每種欄位換了幾處（不記團隊的值），against.normControl 記對照組的結果。
   乾淨副本、讀檔紀錄、checkedCandidate 都不換，check-native 檢查的仍是建包專案那一份；不帶 --against 時完全不換 */
const PBX_REL = "ios/App/App.xcodeproj/project.pbxproj";
const PBX_VER1 = "MARKETING_VERSION = 1.0;";   /* W305：kinds 資料裡寫死的版號原文（dataKind 的 verOf 換成實際版號） */
const PBX_NORM = [["DEVELOPMENT_TEAM", "^(?:\"\"|[A-Z0-9]{10})$"], ["CURRENT_PROJECT_VERSION", "^[0-9]+$"], ["MARKETING_VERSION", "^[0-9]+(?:\\.[0-9]+){1,2}$"]];
function pbxNorm(R, ref) {
  const p = path.join(R, "source", "xiangqi-ios", ...PBX_REL.split("/"));
  if (typeof ref !== "string" || !fs.existsSync(p) || fs.lstatSync(p).isSymbolicLink() || !fs.lstatSync(p).isFile()) return null;
  const s = fs.readFileSync(p, "utf8").replace(/\r\n/g, "\n"), r = ref.replace(/\r\n/g, "\n"), changed = {};
  const reOf = (key) => new RegExp("(?<![A-Za-z0-9_])(" + key + " = )([^;\\n]*);", "g");
  let t = s;
  for (const [key, okSrc] of PBX_NORM) {
    const ok = new RegExp(okSrc), a = [...t.matchAll(reOf(key))].map((m) => m[2]), b = [...r.matchAll(reOf(key))].map((m) => m[2]);
    if (!a.length || a.length !== b.length || !a.every((v) => ok.test(v)) || !b.every((v) => ok.test(v))) return null;
    let i = 0; t = t.replace(reOf(key), (m, k) => k + b[i++] + ";");
    changed[key] = a.filter((v, j) => v !== b[j]).length;
  }
  const mask = (x) => PBX_NORM.reduce((y, [key]) => y.replace(reOf(key), "$1<值>;"), x);
  if (t === s || mask(t) !== mask(s)) return null;
  fs.writeFileSync(p, t);
  return changed;
}
/* W271（#350 審查新代理人發現；PDCA）：「抓到」原本是錯誤行裡有 expect 就算（l.includes），check-native 會把檔名、檔案內容印進錯誤行，
   expect 剛好等於檔名或內容裡的字時，別條規則觸發也被算成抓到。改成比對規則名稱：「✘ 」後面（或去掉開頭一段「範圍：」，例如「Game Center：」
   「XQLoopbackServer.swift 第 792 行附近：」）再去掉開頭的「第 N 行的」，要以 expect 開頭。12/3 實測 615 個樣本：593 個 expect 在錯誤行開頭、
   21 個在第一段「：」後面、只有 brace 在「第 N 行的「{」」後面（訊息是動態組的，W110 要 expect 原樣出現在 check-native.js，所以不改 expect，改成連「第 N 行的「x」」一起去掉） */
const RULE_SCOPES = ["Game Center", "Game Center 登入", "XQWidgetData", "XQBridgeViewController"];   /* W271：可以去掉的「範圍：」只限這幾個固定名稱和 Swift 檔名（含「第 N 行附近」）；別的前綴（規則名：細節）不去，細節剛好以 expect 開頭也不算 */
function ruleHit(line, expect) {
  if (typeof line !== "string" || !line.startsWith("✘ ") || typeof expect !== "string" || !expect) return false;
  const t = line.slice(2), i = t.indexOf("："), p = i >= 0 ? t.slice(0, i) : null;
  const scoped = p != null && (RULE_SCOPES.includes(p) || /^[A-Za-z0-9_]+\.swift(?: 第 \d+ 行附近)?$/.test(p));
  return [t, scoped ? t.slice(i + 1) : null].some((x) => x != null && [x.replace(/^第 \d+ 行的/, "")].some((y) => y.startsWith(expect) || y.replace(/^「[^」\n]{1,4}」/, "").startsWith(expect)));
}
/* W249：送審用收據的判斷抽成純函式，每個條件不成立都要回 false（自我測試逐一驗） */
function submittableOf(o) { return !!(o && o.code === 0 && o.only == null && o.against && o.checkedCandidate === true && o.toolsAreMain === true && o.dirty === 0 && typeof o.head === "string" && /^[0-9a-f]{40}$/.test(o.head)) }
const MAX_ROUNDS = 32;
/* #262 跟上 main：工具雜湊要比三樣——兩支程式和壞樣本資料 canary-native-kinds.json（#262 起壞樣本可以加在資料檔，資料檔不同也不算 main 版工具） */
const TOOL_FILES = ["source/xiangqi-ios/scripts/check-native.js", "source/xiangqi-ios/scripts/canary-native.js", "source/xiangqi-ios/scripts/canary-native-kinds.json"];
function gitOf(args) { try { const r = cp.spawnSync("git", ["-C", REPO, ...args], { encoding: "utf8", timeout: 20000 }); return r.status === 0 ? r.stdout.trim() : null } catch (e) { return null } }
function copyTree(R) {
  const dst = path.join(R, "source", "xiangqi-ios");
  /* #135 審查⑤：path.relative 算出來沒有前導斜線，最上層的 node_modules、build 原本排除不到；ios/App/App/public（網頁副本，幾百 MB）check-native 不讀，也排除 */
  /* #293 審查③：最上層 www/（copy-www.js 的輸出，約 900 MB）check-native 不讀，也排除 */
  let bytes = 0;
  fs.cpSync(IOS, dst, { recursive: true, filter: (src) => { let isDir = false; try { isDir = fs.lstatSync(src).isDirectory() } catch (e) {} if (noCopy(path.relative(IOS, src), isDir)) return false; try { const st = fs.lstatSync(src); if (st.isFile()) { bytes += st.size; if (bytes > COPY_MAX) throw new Error("COPY_MAX") } } catch (e) { if (e.message === "COPY_MAX") throw e } return true } });
  for (const f of WEBFILES) { const a = path.join(REPO, ...f.split("/")); if (fs.existsSync(a)) { const b = path.join(R, ...f.split("/")); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(a, b) } }
  /* node_modules 裡的 Capacitor 檔（有才複製，check-native 找不到只會警告） */
  /* check-native 讀這兩支：CAPBridgeViewController.swift（viewDidLoad、loadView）和 CapacitorBridge.swift（registerPluginInstance）；有才複製 */
  for (const f of ["CAPBridgeViewController.swift", "CapacitorBridge.swift"]) {
    const cap = path.join(IOS, "node_modules", "@capacitor", "ios", "Capacitor", "Capacitor", f);
    if (fs.existsSync(cap)) { const b = path.join(dst, "node_modules", "@capacitor", "ios", "Capacitor", "Capacitor", f); fs.mkdirSync(path.dirname(b), { recursive: true }); fs.copyFileSync(cap, b) }
  }
}
/* 子程序時限：XQ_CANARY_SUB_MS 只給自我測試縮短用；1 秒～1 小時取整數，其他用 120 秒 */
const SUB_MS = ((n) => (Number.isFinite(n) && n >= 1000 && n <= 3600000 ? Math.floor(n) : 120000))(Number(process.env.XQ_CANARY_SUB_MS));
/* origin/main 上的檔：f＝倉庫相對路徑，回 sha256（CRLF 換 LF）；"@commit" 回提交；拿不到回 null */
function fromMain(f) {
  try {
    if (f === "@commit") { const r = cp.spawnSync("git", ["-C", REPO, "rev-parse", "origin/main"], { encoding: "utf8", timeout: 20000 }); return r.status === 0 ? r.stdout.trim() : null }
    const r = cp.spawnSync("git", ["-C", REPO, "show", "origin/main:" + f], { encoding: "utf8", maxBuffer: 64e6, timeout: 20000 });
    return r.status === 0 ? sha256(Buffer.from(r.stdout.replace(/\r\n/g, "\n"), "utf8")) : null;
  } catch (e) { return null }
}
const exitOf = (results, pass) => (pass ? 0 : results.some((x) => !x.unfit && x.caught !== true) ? 4 : 2);

function run({ only = null, tmp = os.tmpdir(), log = console.log, against = null } = {}) {
  let baseDir = null;   /* #293 第三輪（不擋）：why 不寫暫存資料夾、家目錄的絕對路徑 */
  const clean_ = (t) => { let x = String(t); if (baseDir) x = x.split(baseDir).join("<暫存>"); const h = os.homedir(); return h ? x.split(h).join("~") : x };
  const unfit = (why) => ({ code: 2, receipt: { tool: "P0-native-canary", platform: "ios", unfit: true, why: clean_(why) } });
  const want = only == null ? Object.keys(KINDS) : String(only).split(",").map((s) => s.trim()).filter(Boolean);
  if (!want.length) return unfit("--only 沒有列任何壞樣本");
  for (const k of want) if (!KINDS[k]) return unfit("不認得的壞樣本：" + k + "（可用：" + Object.keys(KINDS).join(" ") + "）");
  const wrong = wrongTree(); if (wrong) return unfit(wrong);
  if (against != null) { against = path.resolve(String(against)); if (!fs.existsSync(path.join(against, "native", "ios"))) return unfit("--against 要指到建包專案（裡面要有 native/ios）：" + against); if (fs.realpathSync(against) === fs.realpathSync(IOS)) return unfit("--against 跟要跑的 source/xiangqi-ios 是同一個資料夾") }
  sweepStale(tmp, log);
  const base = fs.mkdtempSync(path.join(tmp, "xq-canary-native-")); baseDir = base;
  try {
    fs.writeFileSync(path.join(base, ".pid"), String(process.pid));   /* #293 審查（不擋）：寫在 try 裡，寫失敗也會被 finally 清掉 */
    const R0 = path.join(base, "clean");
    try { copyTree(R0) } catch (e) { return unfit(e.message === "COPY_MAX" ? "source/xiangqi-ios 要複製的檔超過 " + (COPY_MAX >> 20) + " MB（像是有打包產物），先清掉再跑" : "複製失敗：" + e.message) }
    const C0 = path.join(R0, "source", "xiangqi-ios", "scripts", "check-native.js");
    if (toolSha(C0) !== toolSha(CHECK)) return unfit("複製過去的 check-native.js 跟原本的不一樣");
    /* #135 審查（不擋）：子程序加時限（跟 canary-www 一樣），卡住就判測試不成立，不會拖到 CI 被取消 */
    const check = (R) => cp.spawnSync(process.execPath, [path.join(R, "source", "xiangqi-ios", "scripts", "check-native.js")], { encoding: "utf8", maxBuffer: 64e6, timeout: SUB_MS, killSignal: "SIGKILL" });
    const hung = (r) => !!(r && r.error && r.error.code === "ETIMEDOUT");
    const HOOK = path.join(base, "readhook.js"), RLOG = path.join(base, "readlog.json"); fs.writeFileSync(HOOK, READHOOK);
    const traced = () => { try { fs.rmSync(RLOG, { force: true }) } catch (e) {} const x = cp.spawnSync(process.execPath, ["-r", HOOK, C0], { encoding: "utf8", maxBuffer: 64e6, timeout: SUB_MS, killSignal: "SIGKILL", env: { ...process.env, XQ_READ_ROOT: fs.realpathSync(R0), XQ_READ_LOG: RLOG } }); let L = null; try { L = JSON.parse(fs.readFileSync(RLOG, "utf8")) } catch (e) {} return { x, L } };
    /* --against：check-native 讀的 source/xiangqi-ios 底下每個檔，換成建包專案那一份（建包專案沒有的就拿掉），再重記一次讀了哪些檔，直到不再多讀新的；
       這樣金絲雀檢查的就是候選包的原生碼，又不用整份複製建包專案（output 和 build 開頭的資料夾都不碰） */
    let tr = traced(), overlaid = []; const budget = { bytes: 0 };
    if (against) for (let round = 0; round < MAX_ROUNDS && tr.L; round++) {   /* W249：每輪只往下建一層，巢狀深的原生碼要多幾輪 */
      let add; try { add = overlayFrom(R0, tr.L, against, overlaid, budget) } catch (e) { return unfit(e.message === "COPY_MAX" ? "從建包專案換進副本的檔超過 " + (COPY_MAX >> 20) + " MB" : "換成建包專案的檔失敗：" + e.message) }   /* #293 第三輪（不擋）：檔和資料夾對調不會當掉 */
      if (add === null) return unfit("建包專案裡有 check-native 要讀的路徑是資料夾、副本裡卻是檔（或反過來），沒辦法換");
      tr = traced(); if (!add) break;
      if (round === MAX_ROUNDS - 1) return unfit("換成建包專案的檔之後，check-native 讀的檔一直在變（換了 " + MAX_ROUNDS + " 輪）");
    }
    const clean = tr.x;
    if (hung(clean)) return unfit("check-native.js 超過 " + Math.round(SUB_MS / 1000) + " 秒沒結束（卡住）");
    if (clean.status !== 0) return unfit("乾淨的副本沒過 check-native.js（先修好再跑金絲雀）：" + String(clean.stderr).split("\n").filter(Boolean).slice(0, 3).join("／"));
    const readList = tr.L; if (!readList) return unfit("記不到 check-native 讀了哪些檔");
    if (!readList.some(([f, k]) => k === "file" && f.startsWith("source/xiangqi-ios/native/ios/"))) return unfit("讀檔紀錄裡沒有 native/ios 的檔（紀錄失靈）");
    const readSet = readSetOf(readList, against, R0);
    const diff = readSet.filter((x) => x.same === false);
    const skipped = readList.filter(([f]) => f.startsWith("!")).map(([f]) => f.slice(1));
    { const hid = hiddenSwift(IOS); if (hid.length) return unfit("工作樹有 check-native 會掃到、金絲雀卻不複製的 .swift：" + hid.slice(0, 3).join("、")) }
    if (against) {
      const bad = readSet.filter((x) => x.checkedCandidate === false);
      if (bad.length) return unfit("有 " + bad.length + " 項檢查的不是建包專案那一份：" + bad.slice(0, 5).map((x) => x.f).join("、"));   /* #293 複審③ */
      const hid = hiddenSwift(against); if (hid.length) return unfit("建包專案有 check-native 會掃到、金絲雀卻不複製的 .swift：" + hid.slice(0, 3).join("、"));   /* #293 第四輪③ */
    }
    if (against) log("ⓘ check-native 讀的 " + overlaid.length + " 個路徑都改用建包專案的版本；跟工作樹不一樣的：" + (diff.length ? diff.map((x) => x.f).join("、") : "沒有"));
    const results = [], normalized = [], pbxRef = against && fs.existsSync(path.join(IOS, ...PBX_REL.split("/"))) ? fs.readFileSync(path.join(IOS, ...PBX_REL.split("/")), "utf8") : null; let normControl = null;   /* W295 */
    for (const k of want) {
      const K = KINDS[k], R = path.join(base, k);
      fs.cpSync(R0, R, { recursive: true });
      let made = null; try { K.break(R) } catch (e) { made = e }
      if (made && against) {   /* W295：照原樣做不出來，才換 project.pbxproj 的開發團隊、建置號、版號再做一次（說明見 pbxNorm） */
        fs.rmSync(R, { recursive: true, force: true }); fs.cpSync(R0, R, { recursive: true });
        const n = pbxNorm(R, pbxRef);
        if (n) {
          if (normControl == null) { const N = path.join(base, "_norm-clean"); fs.cpSync(R0, N, { recursive: true }); const ok = pbxNorm(N, pbxRef), r = ok ? check(N) : null; normControl = !ok ? "換不了" : hung(r) ? "卡住" : r.status === 0 ? true : "結束代碼 " + r.status; fs.rmSync(N, { recursive: true, force: true }) }
          if (normControl !== true) made = new Error("project.pbxproj 換回工作樹的開發團隊、建置號、版號之後，乾淨的副本沒過 check-native（" + normControl + "）");
          else { try { K.break(R); made = null; normalized.push({ kind: k, file: PBX_REL, changed: n }); log("ⓘ " + k + "：project.pbxproj 的開發團隊、建置號、版號換回工作樹的值才做得出來") } catch (e) { made = e } }
        }
      }
      if (made) { results.push({ kind: k, caught: false, unfit: true, why: "做壞樣本失敗：" + made.message }); log("✘ " + k + "：做壞樣本失敗（" + made.message + "）"); continue }
      const r = check(R);
      if (hung(r)) { results.push({ kind: k, caught: false, unfit: true, why: "check-native.js 卡住" }); log("✘ " + k + "：check-native.js 卡住"); fs.rmSync(R, { recursive: true, force: true }); continue }
      const err = String(r.stderr), line = err.split("\n").find((l) => ruleHit(l, K.expect));   /* W271：比對規則名稱，不是整行 includes */
      const caught = r.status === 1 && !!line;
      results.push({ kind: k, expect: K.expect, exit: r.status, caught });
      log((caught ? "✔ " : "✘ ") + k + (caught ? " 被抓到" : " 沒被抓到（結束代碼 " + r.status + "，錯誤裡" + (line ? "有" : "沒有") + "「" + K.expect + "」）"));
      fs.rmSync(R, { recursive: true, force: true });
    }
    const head = gitOf(["rev-parse", "HEAD"]), st = gitOf(["status", "--porcelain", "--", "source/xiangqi-ios", ...WEBFILES])   /* W249：check-native 讀的兩支網頁檔也算 */, dirty = st == null ? null : st.split("\n").filter(Boolean).length;
    const TP = TOOL_FILES, toolsAreMain = TP.every((f) => fromMain(f) === toolSha(path.join(REPO, ...f.split("/"))));
    const pass = results.length === want.length && results.every((x) => x.caught === true), code = exitOf(results, pass);
    const receipt = {
      tool: "P0-native-canary", platform: "ios", at: new Date().toISOString(), kinds: want, results, pass, code,
      toolPins: { "source/xiangqi-ios/scripts/check-native.js": toolSha(CHECK), "source/xiangqi-ios/scripts/canary-native.js": toolSha(__filename) },
      /* #262 跟上 main：壞樣本資料另外記，toolPins／mainToolPins 維持兩支程式（#135、W249 的既有測試和 guard-base 都靠這兩個欄位只有兩支）；toolsAreMain 三樣都比 */
      dataPins: { "source/xiangqi-ios/scripts/canary-native-kinds.json": toolSha(DATA_KINDS_FILE) },
      mainDataPins: { "source/xiangqi-ios/scripts/canary-native-kinds.json": fromMain("source/xiangqi-ios/scripts/canary-native-kinds.json") },
      /* #135 審查（不擋）：比照 canary-www，記 origin/main 上兩支工具的雜湊和提交（拿不到就是 null），CI 可以核對收據用的是不是 main 版工具 */
      mainToolPins: Object.fromEntries(TOOL_FILES.slice(0, 2).map((f) => [f, fromMain(f)])),
      mainCommit: fromMain("@commit"),
      full: code === 0 && only == null,
      /* #293 複審③：送審用＝完整跑完、有 --against、每一項檢查的都是建包專案那一份 */
      submittable: submittableOf({ code, only, against, checkedCandidate: against ? readSet.every((x) => x.checkedCandidate !== false) : false, toolsAreMain, dirty, head }),   /* W252：走到這裡時有 --against 的 checkedCandidate 一定是 true（前面 if (against) 那段只要有一項 checkedCandidate 是 false，就用 unfit 判結束代碼 2），這裡照算一次是第二道保險，不是另一條判斷 */   /* #293 第三輪（不擋）：工具要是 main 版、source/xiangqi-ios 沒有未提交的改動、讀得到 HEAD */
      /* #293 審查①：在哪裡跑、check-native 讀了哪些檔（雜湊）、跟建包專案逐項比對的結果 */
      where: { ios: tilde(fs.realpathSync(IOS)), repoCommit: head, iosDirty: dirty },
      readSet,
      skipped,   /* 讀檔紀錄裡 check-native 有碰到、但不複製也不比對的路徑（ios/App/App/public、www、node_modules 等） */
      against: against ? { path: tilde(against), build: buildOf(against), compared: readSet.filter((x) => x.same != null).length, outside: readSet.filter((x) => x.outside).map((x) => x.f), worktreeSame: diff.length === 0, worktreeDiff: diff.map((x) => x.f), taken: overlaid, checkedCandidate: readSet.every((x) => x.checkedCandidate !== false), normalized, normControl } : null,   /* W295 */
    };
    return { code, receipt };
  } finally { fs.rmSync(base, { recursive: true, force: true }) }
}

module.exports = { run, KINDS, exitOf, toolSha, READHOOK, submittableOf, MAX_ROUNDS, ruleHit };
if (require.main === module) {
  const argv = process.argv.slice(2).flatMap((a) => { const m = /^(--[a-z-]+)=(.*)$/s.exec(a); return m ? [m[1], m[2]] : [a] });
  const KNOWN = ["--only", "--out", "--against"];
  /* #135 審查（不擋）：不是 -- 開頭、也不是 --only／--out 後面那個值的參數，原本會默默忽略；改成回 2 */
  const bad = argv.find((a, i) => (a.startsWith("--") && !KNOWN.includes(a)) || (!a.startsWith("--") && !KNOWN.includes(argv[i - 1])));
  if (bad) { console.error("✘ 測試不成立：不認得的參數 " + bad); process.exit(2) }
  const opt = (k) => { const i = argv.indexOf(k); if (i < 0) return null; const v = argv[i + 1]; if (v == null || v === "" || v.startsWith("--")) { console.error("✘ 測試不成立：" + k + " 後面要接值"); process.exit(2) } return v };
  const { code, receipt } = run({ only: opt("--only"), against: opt("--against") });
  if (receipt.unfit) console.error("✘ 測試不成立：" + receipt.why);
  const out = opt("--out"); if (out) fs.writeFileSync(out, JSON.stringify(receipt, null, 1) + "\n");
  if (!receipt.unfit) console.log(receipt.pass ? `✔ 原生檢查金絲雀：${receipt.results.length} 個壞樣本都被 check-native.js 抓到` + (receipt.full ? "" : "（只跑部分）")
    : "✘ 原生檢查金絲雀沒過：" + receipt.results.filter((x) => !x.caught).map((x) => x.kind).join("、") + (code === 4 ? "——check-native 本身失靈，這一輪結果不可信" : ""));
  process.exit(code);
}
