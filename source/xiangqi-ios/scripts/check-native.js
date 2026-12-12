#!/usr/bin/env node
/* 原生碼原始碼比對檢查（Windows 上就能跑，不用編譯 Swift）。
   11/17 App Store 審查（iMac 測試員）兩個 P1 修完後加的，防止之後改回去：
     1. native/ios/ 和 ios/App/App/ 的 XQLoopbackServer.swift、XQBridgeViewController.swift 兩份要一模一樣
     2. 埠號還是 47821（改了玩家存檔就不見）
     3. 有 /__xq_whoami 一次性考題驗證；位址被占用時不改綁萬用位址；不再設 acceptLocalOnly
     4. 畫面：驗證通過才 loadWebView()；viewDidLoad 不呼叫 super（Capacitor 的 super 會直接載入）；
        沒有 0.5 秒的無限重跳、沒有 UIAlertController；自動重試 1、2、4 秒；錯誤畫面中英都有
     5. node_modules 裡 Capacitor 的 viewDidLoad 還是只有 super.viewDidLoad()＋loadWebView()（不然第 4 點的假設就不成立）
     6. 兩支 Swift 的括號配對（跳過字串、註解、字串內插），抓明顯的打字錯誤
   用法：node scripts/check-native.js */
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const HERE = path.join(__dirname, "..");
const SRC = path.join(HERE, "native", "ios");
const APP = path.join(HERE, "ios", "App", "App");
const bad = [], warn = [], ok = [];
const rd = p => fs.readFileSync(p, "utf8").replace(/\r\n?/g, "\n");
const sha = s => crypto.createHash("sha256").update(s).digest("hex");
function check(cond, msg) { (cond ? ok : bad).push(msg); }

/* Swift 粗略斷詞：回傳「只剩程式碼」的文字（註解、字串內容換成空白，字串內插的程式碼保留），並檢查括號配對。
   keep＝true（#143 審查：#142 自己寫的 stripComments 不認得 #"…"#、""" 多行字串，會被騙）：去掉註解但字串內容照留、不回報錯誤——給鎖住四段的雜湊用，跟斷詞走同一套字串規則 */
function swiftCode(src, name, keep) {
  const SWIFT_KW = new Set("true false nil self Self super return if else guard switch case default for while repeat in do try catch throw throws rethrows func class struct enum protocol extension let var init deinit subscript typealias import static private fileprivate internal public open final lazy weak unowned inout as is some any where defer break continue fallthrough await async".split(" "));
  let i = 0, out = "";
  const stack = [], pairs = { ")": "(", "]": "[", "}": "{" };
  const line = () => src.slice(0, i).split("\n").length;
  function err(m) { if (!keep) bad.push(name + " 第 " + line() + " 行附近：" + m); }
  function code(stopAtParen) {
    let depth = 0;
    while (i < src.length) {
      const c = src[i], n = src[i + 1];
      if (c === "/" && n === "/") { while (i < src.length && src[i] !== "\n") i++; continue; }
      if (c === "/" && n === "*") {
        let d = 0;
        while (i < src.length) {
          if (src[i] === "/" && src[i + 1] === "*") { d++; i += 2; continue; }
          if (src[i] === "*" && src[i + 1] === "/") { d--; i += 2; if (d === 0) break; continue; }
          i++;
        }
        out += " ";
        continue;
      }
      /* #144 複審：反引號識別字（SE-0451 原始識別字，Swift 5 模式也收）裡可以放 "、//、/*、#endif，不能當字串、註解、條件編譯。
         吃到同一行的下一個反引號；`名字` 跟 名字 是同一個識別字，所以一般名字拿掉反引號照原樣輸出，其他內容換成 _rawid_（兩種模式都一樣，雜湊、計數才看得到同一份） */
      if (c === "`") {
        const e = src.indexOf("`", i + 1), nl = src.indexOf("\n", i + 1);
        if (e < 0 || (nl >= 0 && nl < e)) { err("反引號識別字沒有在同一行收尾"); i++; continue; }
        const id = src.slice(i + 1, e);
        out += /^[A-Za-z_$][A-Za-z0-9_$]*$/.test(id) && !SWIFT_KW.has(id) ? id : "_rawid_";   /* #144 第二輪審查：`false` 是一般識別字，還原成 false 會跟關鍵字混在一起 */
        i = e + 1; continue;
      }
      /* #144 審查：原本只往後看 8 個字元，9 個以上 # 的原始字串認不到；改成不設上限。擴充正規式 #/…/#（Swift 5.7 起，# 數要配對）也要認，裡面的引號、// 不是字串、不是註解 */
      if (c === "#") { const m = /#+(["/])/y; m.lastIndex = i; const h = m.exec(src); if (h && h[1] === "/") { regex(h[0].length - 1); continue; } if (h) { str(); continue; } }
      if (c === "\"") { str(); continue; }
      if (stopAtParen && c === "(") depth++;
      if (stopAtParen && c === ")") { if (depth === 0) { i++; out += ")"; return; } depth--; }
      if ("([{".includes(c)) stack.push([c, line()]);
      if (")]}".includes(c)) {
        const t = stack.pop();
        if (!t || t[0] !== pairs[c]) { err("括號不配對：多了或錯了「" + c + "」"); return; }
      }
      out += c; i++;
    }
    if (stopAtParen) err("字串內插 \\( 沒有收尾");
  }
  function regex(hashes) {   /* #/…/#、##/…/##：到「/」加同樣多的 # 才收；反斜線跳脫下一個字元；keep 模式照留，否則換成 "" */
    const open = src.slice(i, i + hashes + 1), close = "/" + "#".repeat(hashes);
    i += hashes + 1;
    let body = "";
    while (i < src.length) {
      if (src.startsWith(close, i)) { i += close.length; out += keep ? open + body + close : "\"\""; return; }
      if (src[i] === "\\") { body += src.slice(i, i + 2); i += 2; continue; }
      body += src[i]; i++;
    }
    err("正規式到檔尾還沒收尾");
  }
  function str() {
    let hashes = 0;
    while (src[i] === "#") { hashes++; i++; }
    const multi = src.startsWith("\"\"\"", i);
    const close = (multi ? "\"\"\"" : "\"") + "#".repeat(hashes);
    const open = src.slice(i - hashes, i + (multi ? 3 : 1));
    i += multi ? 3 : 1;
    out += keep ? open : "\"";
    const esc = "\\" + "#".repeat(hashes);
    while (i < src.length) {
      if (src.startsWith(close, i)) { i += close.length; out += keep ? close : "\""; return; }
      if (!multi && src[i] === "\n") { err("字串沒有收尾"); return; }
      if (src.startsWith(esc, i)) {
        /* #150 審查（iMac Claude 2，新代理人）：一般字串裡的「\＋換行」以前當成續行、一路吞到下一個引號；Swift 在不成立的 #if compiler() 分支裡整段略過，
           兩邊對字串邊界的認定就不同，能把真程式藏進「字串」。單行字串本來就不能這樣寫，看不懂就拒絕 */
        if (!multi && src[i + esc.length] === "\n") { err("字串裡有「\\＋換行」（看不懂就拒絕）"); return; }
        if (keep) out += esc;
        i += esc.length;
        if (src[i] === "(") { i++; out += "("; code(true); continue; }
        if (keep) out += src[i] || "";
        i++; continue;
      }
      if (keep) out += src[i];
      i++;
    }
    err("字串到檔尾還沒收尾");
  }
  code(false);
  if (!keep) for (const [c, l] of stack) bad.push(name + "：第 " + l + " 行的「" + c + "」沒有收尾");
  return out;
}

/* 取出 code 裡「func 名稱(…) {…}」的函式本體 */
function body(code, sig) {
  const at = code.indexOf(sig);
  if (at < 0) return null;
  const open = code.indexOf("{", at);
  let d = 0;
  for (let j = open; j < code.length; j++) {
    if (code[j] === "{") d++;
    else if (code[j] === "}") { d--; if (d === 0) return code.slice(open + 1, j); }
  }
  return null;
}
const count = (s, sub) => s.split(sub).length - 1;

/* 1. 兩份一樣 */
const files = {};
for (const f of ["XQLoopbackServer.swift", "XQBridgeViewController.swift"]) {
  const a = path.join(SRC, f), b = path.join(APP, f);
  if (!fs.existsSync(a)) { bad.push("找不到 " + a); continue; }
  const sa = rd(a);
  files[f] = sa;
  if (!fs.existsSync(b)) warn.push("ios/App/App/ 還沒有 " + f + "（先跑 node scripts/install-native.js）");
  else check(rd(b) === sa, f + " 兩份相同（sha256 " + sha(sa).slice(0, 12) + "…）");
}
const srv = files["XQLoopbackServer.swift"] || "", vc = files["XQBridgeViewController.swift"] || "";
const srvCode = swiftCode(srv, "XQLoopbackServer.swift"), vcCode = swiftCode(vc, "XQBridgeViewController.swift");

/* 2. 埠號 */
check(/static let port: UInt16 = 47821\b/.test(srvCode), "埠號還是 47821");

/* 3. 伺服器驗證 */
check(srv.includes("static let whoamiPath = \"/__xq_whoami\""), "有 /__xq_whoami 驗證端點");
check(srvCode.includes("SystemRandomNumberGenerator"), "考題／答案用系統亂數");
check(/func issueChallenge\(\)/.test(srvCode) && /func takeAnswer\(for c: String\)/.test(srvCode), "有一次性考題（issueChallenge／takeAnswer）");
const tk = body(srvCode, "func takeAnswer(for c: String)") || "";
check(tk.includes("challenges.removeValue(forKey: c)"), "考題查過就作廢（一次性）");
const hw = body(srvCode, "private func handleWhoami(") || "";
check(hw.includes("takeAnswer(for: challenge)") && hw.includes("let a = answer"), "whoami 只回這次考題的答案");
const est = body(srvCode, "private func establishNow()") || "";
/* 11/23 iOS 金絲雀：只數 verifyNow( 的次數，寫成「true || verifyNow(…)」就繞過了。
   #127 審查（Windows Claude 2，新代理人 23 種改法）：只數次數也擋不住「return .verified 搬到 if 外面、else、guard、case」和「在 establishNow 裡另宣告一個 verifyNow 蓋掉」。改成比對結構：
   ① verifyNow 這個字（\b 邊界，中間夾空白、註解都算）只能以「if verifyNow(timeout: 秒) {」出現，至少 2 次；
   ② 每個這種 if 區塊裡都要有 return .verified，區塊後面不能接 else；
   ③ 把這些 if 區塊整段拿掉後，establishNow 剩下的文字不能再有 .verified；
   ④ establishNow 裡不能宣告 func verifyNow，整份伺服器程式也只能有一個 func verifyNow */
const vBlocks = [], vIfRe = /\bif\s+verifyNow\(timeout:\s*[\d.]+\)\s*\{/g;
for (let m; (m = vIfRe.exec(est));) {
  const open = m.index + m[0].length - 1; let d = 0, close = -1;
  for (let j = open; j < est.length; j++) { if (est[j] === "{") d++; else if (est[j] === "}") { d--; if (d === 0) { close = j; break } } }
  vBlocks.push({ start: m.index, end: close < 0 ? est.length : close + 1, inner: close < 0 ? "" : est.slice(open + 1, close) });
}
const vRest = vBlocks.reduceRight((t, b) => t.slice(0, b.start) + " " + t.slice(b.end), est);
const vTok = (est.match(/\bverifyNow\b/g) || []).length;
check(vBlocks.length >= 2 && vTok === vBlocks.length
  && vBlocks.every((b) => /\breturn\s+\.verified\b/.test(b.inner) && !/^\s*else\b/.test(est.slice(b.end)))
  && !/\.verified\b/.test(srvCode.replace(est, vRest))   /* #127 複審：不只 establishNow 剩下的部分，整份伺服器程式在合格的 if 區塊以外都不能出現 .verified（擋「private func ok() -> Outcome { .verified }」再 return ok()、Outcome.verified、static let） */
  && !/\bfunc\s+verifyNow\b/.test(est) && (srvCode.match(/\bfunc\s+verifyNow\b/g) || []).length === 1,
  "establish 一定經過 verifyNow 才回 verified");
check(!/return \.verified/.test(srvCode.replace(est, "")), "verified 只會從 establishNow 回");
/* #127、#135、#142 審查（Windows Claude 2）：establish 只確認「一定經過 verifyNow」，verifyNow 本體寫成 return true 也會過；
   #142 第一版用「必要字串＋return 開頭的字」拼湊，三元式、死碼、網址放註解、拿掉 host／port 都繞得過。改成**鎖住驗證用到的四段程式**：
   verifyNow、issueChallenge、randomHex（考題和答案的亂數來源）、XQFlag（裝結果的旗標），各自去掉註解、壓掉所有空白後比 sha256 前 16 碼。
   任何改動都會紅；真的要改這四段，要在計分規則 PR 裡一起更新下面的雜湊（審查者看得到改了什麼） */
const srvNC = swiftCode(srv, "XQLoopbackServer.swift", true), pinOf = (sig) => { const b = body(srvNC, sig); return b == null ? null : sha(b.replace(/\s+/g, "")).slice(0, 16) };
const PINS = {
  "private func verifyNow(timeout: TimeInterval) -> Bool": "941fa6c241a05fb2",
  "private func issueChallenge() -> (challenge: String, answer: String)": "8425608f62ee03b5",
  "private static func randomHex(byteCount: Int) -> String": "34264236ae65312e",
  "fileprivate final class XQFlag: @unchecked Sendable": "55977411f211d262",
};
/* #142 複審（Windows Claude 2，新代理人）：鎖住的那份要是「真的」那份，旁邊也不能另放一份同名的。
   ① 四段的簽章在去註解的原文、swiftCode 斷詞後的程式碼裡都要剛好一處（字串、原始字串裡放一份假的就不只一處）；
   ② 鎖住的段落不能在 #if 裡（前面的 #if 和 #endif 要配平）；
   ③ native/ios、ios/App/App 所有 Swift 都不能有 extension XQLoopbackServer；四個名字只能宣告一次，XQFlag 整個專案只能宣告一次（巢狀、typealias 都算） */
const nameOf = (sig) => sig.replace(/^(private |fileprivate )*(static )?(final )?(func |class )/, "").split("(")[0].split(":")[0];
const pinBad = [];
for (const [sig, h] of Object.entries(PINS)) {
  const n = nameOf(sig), at = srvCode.indexOf(sig), pre = at < 0 ? "" : srvCode.slice(0, at);
  if (count(srvNC, sig) !== 1 || count(srvCode, sig) !== 1) { pinBad.push(n + "（簽章要剛好一處）"); continue }
  if ((pre.match(/#if\b/g) || []).length !== (pre.match(/#endif\b/g) || []).length) { pinBad.push(n + "（不能放在 #if 裡）"); continue }
  if (pinOf(sig) !== h) pinBad.push(n + "（內容改過了）");
}
const swiftAll = [SRC, APP].flatMap((d) => fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".swift")).map((f) => ({ f: path.relative(HERE, path.join(d, f)), c: swiftCode(rd(path.join(d, f)), f) })) : []);
const extAt = swiftDeep().filter((x) => /\bextension\s+XQLoopbackServer\b/.test(x.c.replace(/\bextension\s+XQLoopbackServer\s*\{\s*\}/g, ""))).map((x) => x.f);   /* W112 #312 第四輪審查：只看第一層時，深層檔（例如 native/ios-widget）可以用 extension 的成員型別 XQFlag 蓋掉檔案層那個，verifyNow 就恆真；改成往下掃到底 */
if (extAt.length) pinBad.push("extension XQLoopbackServer（" + extAt.join("、") + "）");
/* W112 #312 第五輪審查（iMac Claude 2，新代理人）：extension 的型別路徑或 where 子句裡有 XQLoopbackServer 也算（帶模組名的 App.XQLoopbackServer.Outcome、
   extension Equatable where Self == XQLoopbackServer.Outcome 都能換掉 Outcome 的 ==）；只有「extension XQLoopbackServer {}」空的放行 */
const extHdr = swiftDeep().flatMap((x) => { const r = []; for (const m of x.c.matchAll(/\bextension\b([^{]*)\{/g)) { if (!/XQLoopbackServer/.test(m[1])) continue; if (m[1].trim() === "XQLoopbackServer") continue;   /* 單純的 extension XQLoopbackServer 交給上面的 extAt（只放行空的），這裡只管型別路徑、where */ r.push(x.f) } return r });
if (extHdr.length) pinBad.push("extension 的型別或 where 提到 XQLoopbackServer（" + [...new Set(extHdr)].join("、") + "）");
/* W112 #312 第五輪：① Swift 一律不准用 @_ 開頭的非公開屬性（@_implements 可以把 == 換成恆真，現在專案裡 0 處）；
   ② Outcome 鎖住：宣告只能是「enum Outcome {」（不能加 Int 之類的原始型別，Outcome(rawValue: 0) 就不用寫 .verified）、本體雜湊鎖住，
      專案裡不准自己宣告 init(rawValue:)；establish(completion:) 本體也鎖住。其餘繞法（typealias 再 extension 等）統一放 W263 改白名單或語法樹 */
/* W112 #312 第六輪審查（iMac Claude 2，新代理人，swiftc 實測）：typealias XQO = XQLoopbackServer.Outcome 再寫 extension XQO: Strideable，
   協定的預設 == 讓每個 case 都相等，不必自訂 == 也不必提 XQLoopbackServer。typealias 的右邊一律不准提到 XQLoopbackServer（現在專案裡 0 處）。
   根本解（handle 改 if case .verified／switch，不再靠 ==）要動到既有壞樣本 vbMissing 寫死的原文，照 guard-base 拆成依序合併的 PR，放 W263 */
const taBad = swiftDeep().filter((x) => /\btypealias\s+\w+\s*(<[^>]*>)?\s*=[^\n;]*\bXQLoopbackServer\b/.test(x.c)).map((x) => x.f);
check(taBad.length === 0, "typealias 不准指到 XQLoopbackServer 或它裡面的型別（W112 第六輪：換個名字再 extension 加協定，用預設 == 換掉 Outcome 的比較）" + (taBad.length ? "：" + taBad.join("、") : ""));
/* W112 #312 第七輪審查（iMac Claude 2，新代理人）：typealias 換行寫、巢狀泛型 <T: Sequence<Int>> 都躲得過單行正規式。不再補正規式，改數次數：
   去掉註解後，「XQLoopbackServer.Outcome」（點前後可以有空白、換行）只准出現在兩份畫面檔各 3 次（handle 的參數、case error、texts(for:)），其他 Swift 一律 0 次。
   要命名 Outcome 只能經過這個寫法（extension 本身、typealias XQLoopbackServer 再接 .Outcome 都另外有檢查），所以換行、巢狀、串接都躲不掉 */
const OC_WANT = { "native/ios/XQBridgeViewController.swift": 3, "ios/App/App/XQBridgeViewController.swift": 3 };
const ocCount = swiftDeep().map((x) => ({ f: x.f, n: (x.c.match(/\bXQLoopbackServer\s*\.\s*Outcome\b/g) || []).length })).filter((x) => x.n !== (OC_WANT[x.f] || 0));
const ocMissing = Object.keys(OC_WANT).filter((k) => !swiftDeep().some((x) => x.f === k));
check(ocCount.length === 0 && ocMissing.length === 0, "XQLoopbackServer.Outcome 只出現在兩份畫面檔各 3 次（W112 第七輪：換個名字再加協定，用預設 == 換掉比較）" + (ocCount.length || ocMissing.length ? "：" + ocCount.map((x) => x.f + " " + x.n + " 次").concat(ocMissing.map((k) => k + " 找不到")).join("、") : ""));
const atU = swiftDeep().filter((x) => /@\s*_[A-Za-z]/.test(x.c)).map((x) => x.f);   /* 第六輪：「@ _implements」（@ 後面空白）Swift 5 只出警告照樣編得過 */
check(atU.length === 0, "Swift 不准用 @_ 開頭的非公開屬性（@_implements 等可以換掉 ==；W112 第五輪）" + (atU.length ? "：" + atU.join("、") : ""));
const OC_PIN = "b5cb19c8435d1144", EST_PIN = "7cfdb2b86ec02fc6", EST_SIG = "func establish(completion: @escaping (Outcome) -> Void)";
const ocHdr = srvCode.match(/\benum\s+Outcome\b[^{]*\{/g) || [], rawInit = swiftDeep().filter((x) => /\binit\b[^(]*\(\s*rawValue\b/.test(x.c)).map((x) => x.f);
check(ocHdr.length === 1 && /^enum\s+Outcome\s*\{$/.test(ocHdr[0]) && count(srvNC, "enum Outcome") === 1 && pinOf("enum Outcome") === OC_PIN
  && count(srvNC, EST_SIG) === 1 && count(srvCode, EST_SIG) === 1 && pinOf(EST_SIG) === EST_PIN && rawInit.length === 0,
  "Outcome 是鎖住的四種、沒有原始型別和 init(rawValue:)，establish 本體跟鎖住的一樣（W112 第五輪）" + (rawInit.length ? "：init(rawValue:) 在 " + rawInit.join("、") : ""));
/* #144 第二輪審查（Windows Claude 1，新代理人）：斷詞跟 Swift 對字串邊界的認定只要差一點（例如同一行收尾的 #"""x"#、反引號 `false`）就能騙過鎖。
   這些寫法專案現在都用不到，所以「看不懂就拒絕」：多行字串 """、反引號、#/ 正規式、原始字串開頭（前面不是引號的 #"；"#" 這種字元常值不算，
   引號緊接原始字串如 "x"#"y"# 本身編不過）一律算錯。
   #144 第四輪審查：只套 XQLoopbackServer 不夠（XQBridgeViewController 也能藏 extension、第二個 XQFlag），改成 native/ios、ios/App/App 底下每一份 Swift（含子資料夾）。
   整行都是 // 註解、而且不含 ＊/ 的行略過（多行字串、正規式的開頭會在別的行先被擋下，所以這種行不會落在字串裡；含 ＊/ 的可能是區塊註解的結尾，後面接真程式） */
{
  const swWalk = (d) => !fs.existsSync(d) ? [] : fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? (/^(Pods|build|DerivedData|node_modules)$/.test(e.name) ? [] : swWalk(path.join(d, e.name))) : e.name.endsWith(".swift") ? [path.join(d, e.name)] : []);
  const ODD = [[/"""/, "多行字串 \"\"\""], [/`/, "反引號"], [/#+\//, "#/ 正規式"], [/(^|[^"])#+"/m, "原始字串 #\"…\"#"], [/\\\n/, "行尾反斜線（字串續行）"]];
  /* #150 審查：條件編譯只放行專案用到的兩種條件（#if DEBUG、#if targetEnvironment(simulator)）。compiler()／swift() 這類版本條件不成立時，Swift 整段略過、不斷詞，
     斷詞卻照讀，能藏程式；其他條件（自訂旗標、os()、canImport()…）專案用不到，一樣看不懂就拒絕。#elseif 也算 */
  const IF_OK = /^!?\s*(DEBUG|targetEnvironment\(\s*simulator\s*\))$/;
  /* #150 第三輪複審：U+FEFF 這類看不見的格式字元，pinOf 的 \s 會把它去掉，Swift 卻把它當識別字的一部分（pass<FEFF>ed 跟 passed 是兩個名字，雜湊卻一樣）；
     零寬字元、軟連字號同理。跟特殊換行字元一起，整份原文直接拒絕（不改雜湊算法，PINS 不用重算） */
  const ODD_NL = /[\u2028\u2029\u0085\u000B\u000C\uFEFF\u200B-\u200F\u2060-\u2064\u00AD\u0000-\u0008\u000E-\u001F\u007F\u202A-\u202E\u2066-\u206F]/;   /* 第五輪：雙向控制字元（U+202A～202E、U+2066～206F）也一律不行 */   /* 第四輪複審順手建議：NUL 和其他 C0 控制字元（tab、換行、CR 以外）也一律不行；單獨的 CR 已被 rd() 換成換行 */   /* 第七輪審查：U+2028 這類字元 JS 跟 Swift 對「一行」的認定不同，一律不行；第八輪建議：整份原文直接檢查，不經過豁免（單獨的 \r 已被 rd() 換成換行，不用列） */
  /* W112 #312 第四輪審查：原本只掃 native/ios、ios/App/App，深層檔（例如 ios/App/XQTodayWidget/）用 #if compiler(<1) 加 \('/*') 就能把後面的 == 藏起來。
     改成：先照原本那行收 native/ios、ios/App/App（子條件改壞清單逐字鎖著這行），再把整個 ios/、native/ 往下掃到底、前面沒收到的補進來（跟 swiftDeep 同範圍） */
  const oddFiles = [];
  for (const f of [...swWalk(SRC), ...swWalk(APP)]) oddFiles.push(f);
  const oddFirst = new Set([...swWalk(SRC), ...swWalk(APP)]);
  for (const f of [...swWalk(path.join(HERE, "ios")), ...swWalk(path.join(HERE, "native"))]) if (!oddFirst.has(f) && !path.relative(HERE, f).split(path.sep).includes(".build")) oddFiles.push(f);   /* 第十三輪：跟 swiftDeep 一樣略過 .build（例如 CapApp-SPM/.build）；swWalk 那行被子條件改壞清單逐字鎖著，所以寫在這裡 */
  for (const f of oddFiles) {
    const raw = rd(f), code = raw.split("\n").filter((l) => !(/^\s*\/\//.test(l) && !l.includes("*/"))).join("\n");   /* #144 第六輪審查：在 /＊ … ＊/ 裡、以 // 開頭又含 ＊/ 的行，＊/ 後面是真程式，不能豁免；第七輪：用 includes 不用正規式的「.」（「.」不比對 U+2028／U+2029） */
    const odd = ODD.filter(([re]) => re.test(code)).map(([, n]) => n);
    /* #150 複審（iMac Claude 2，新代理人）：上一版只在行首找 #if、條件裡從 ／＊ 砍到行尾，兩種都繞得過（「#if DEBUG ／＊ x ＊／ && compiler(>=99)」、行中間的「／＊ ＊／ #if compiler(>=99)」）。
       改成：原文任何位置的 #if／#elseif 都抓，條件裡有 ／＊ 一律拒絕；斷詞後的程式碼（註解、字串都拿掉了）再找一次 #if，條件要在白名單裡 */
    for (const m of code.matchAll(/#(?:if|elseif)\b([^\n]*)/g)) { if (m[1].includes("/*")) { odd.push("條件編譯的條件裡有區塊註解"); break } const cond = m[1].replace(/\/\/.*$/, "").trim(); if (!IF_OK.test(cond)) { odd.push("條件編譯 #if " + cond); break } }
    const n0 = bad.length, tok = swiftCode(raw, path.basename(f)), tokErr = bad.slice(n0); bad.length = n0;   /* 只拿斷詞結果，第一層的錯誤由 swiftAll 那邊回報，這裡不重複 */
    if (tokErr.length && path.dirname(f) !== SRC && path.dirname(f) !== APP) odd.push("斷詞出錯（" + tokErr[0].replace(/^[^：]*：?/, "").slice(0, 40) + "）");   /* W112 #312 第四輪審查：深層檔沒有別處回報斷詞錯誤（swiftDeep 用 keep 模式不回報），看不懂就整份判失敗 */
    for (const m of tok.matchAll(/#(?:if|elseif)\b([^\n]*)/g)) { const cond = m[1].trim(); if (!IF_OK.test(cond)) { odd.push("條件編譯 #if " + cond + "（斷詞後）"); break } }
    /* #150 複審：Swift 沒有字元常值，單引號不會出現在程式碼裡；但在不成立的 #if 分支裡，Swift 把字串內插裡的 ' 當成成對的引號，斷詞卻當普通字元，兩邊對字串邊界的認定不同。斷詞後還看得到 ' 就拒絕 */
    if (tok.includes("'")) odd.push("單引號（斷詞後的程式碼裡）");
    /* #150 第五輪複審：U+3164（諺文填充字）、U+034F、U+FE00 這類看不見的字元，Swift 會收進識別字（「private func ㅤtakeAnswer」跟 takeAnswer 是兩個名字），
       依名字計數、body() 都會被替身騙過。專案的 Swift 斷詞後（字串、註解都拿掉）全是 ASCII，所以出現任何非 ASCII 字元就拒絕 */
    { const m = /[^\x00-\x7F]/.exec(tok); if (m) odd.push("斷詞後的程式碼有非 ASCII 字元（U+" + m[0].codePointAt(0).toString(16).toUpperCase().padStart(4, "0") + "）") }
    if (ODD_NL.test(raw)) odd.push("特殊換行或看不見的字元");
    if (odd.length) pinBad.push(path.relative(HERE, f) + " 不能有 " + odd.join("、") + "（斷詞可能跟 Swift 認定不同）");
  }
}
/* W69 設定鎖（從 #144 拆出來；#144 第三～五輪審查）：swiftCode 不認不加 # 的斜線正規式 /…/。
   #147 複審：Xcode 27.2 的 Swift.xcspec 寫 SWIFT_ENABLE_BARE_SLASH_REGEX 在 Swift 4／4.2／5 預設 YES（建置會帶 -enable-bare-slash-regex），不寫等於開著；
   所以每個 XCBuildConfiguration 都要明寫 SWIFT_ENABLE_BARE_SLASH_REGEX = NO。開著時（不寫、OTHER_SWIFT_FLAGS、SWIFT_UPCOMING_FEATURE_…、xcconfig）/…/ 就合法，/"/ 配 /*" 能讓斷詞和 Swift 對字串邊界錯開。所以鎖住 Swift 編譯設定。
   第五輪審查：用文字比對會被「引號裡的 /＊ ＊/」「<group> 相對路徑」騙過（iMac 用 xcodebuild -showBuildSettings 實測過：Xcode 照語法讀，<group> 照群組階層算路徑）。
   所以照 pbxproj（OpenStep plist）的語法真正解析，看不懂就算錯：
   ① 每個 XCBuildConfiguration 只能有 isa、buildSettings、name、baseConfigurationReference 四個欄位（Xcode 16 的 baseConfigurationReferenceAnchor 這類新寫法一律不行）
   ② buildSettings 裡名字有 SWIFT 的設定只能是 SW_OK 的值（值寫死，陣列、$(變數) 拼不出別的旗標）；SWIFT_VERSION 至少一處；任何地方都不能有 COMPILER_FLAGS
   ③ baseConfigurationReference 照 sourceTree 和群組階層算出真正的路徑（只認 <group>、SOURCE_ROOT）；PBXProject 的 projectDirPath、projectRoot 要是空的
   ④ 算出來的、以及 ios/、ios/App/、ios/App/App/ 底下的 .xcconfig，每一行只能是空白、// 註解或 CAPACITOR_DEBUG = true／false；#include 一律不行；引用的檔要存在
   #222 B4 設計上的限制（鎖管不到，要靠建置流程自己顧）：
   ・建置機的環境變數、命令列傳給 xcodebuild 的設定，經 $(inherited) 繼承進來，這裡看不到；
   ・名字不含 SWIFT 的設定（例如 TOOLCHAINS、DEVELOPER_DIR）能換掉整套編譯器，不在白名單檢查的範圍；
   ・所以建包時不能另外帶 -xcconfig、環境變數或命令列設定，照 REBUILD.md 的指令建 */
/* #147 審查①②：Xcode 把 U+2028、U+2029 當換行，pbxproj、xcconfig 的 // 註解後面接它再寫設定，解析器當成同一行註解、Xcode 卻讀得到。
   特殊換行、CR 和看不見的字元（跟 Swift 那段的 ODD_NL 同一組，另加 \r），pbxproj 和每一份 xcconfig 出現就拒絕。
   #222 B3：U+00A0、U+1680、U+2000～U+200A、U+202F、U+205F、U+3000 會被 \s 當成空白（pbxParse 的 ws、xcconfig 那行的 \s*），Xcode 不一定這樣讀，也拒絕（另用 LOCK_WS，LOCK_NL 原文不動，金絲雀改壞清單照舊對得上） */
const LOCK_NL = /[\r\u2028\u2029\u0085\u000B\u000C\uFEFF\u200B-\u200F\u2060-\u2064\u00AD\u0000-\u0008\u000E-\u001F\u007F\u202A-\u202E\u2066-\u206F]/;
const LOCK_WS = /[\u00A0\u1680\u2000-\u200A\u202F\u205F\u3000]/;   /* #222 B3：會被 \s 當成空白、LOCK_NL 又沒擋的全部字元（#258 審查：U+1680、U+2000～U+200A、U+202F、U+205F 也要）；跟 LOCK_NL 不重疊，W110 改壞清單照舊各測各的 */
function pbxParse(src) {
  let i = 0;
  const fail = (m) => { throw new Error(m + "（第 " + src.slice(0, i).split("\n").length + " 行）") };
  const ws = () => { for (;;) {
    while (i < src.length && /\s/.test(src[i])) i++;
    if (src.startsWith("//", i)) { while (i < src.length && src[i] !== "\n") i++; continue }
    if (src.startsWith("/*", i)) { const e = src.indexOf("*/", i + 2); if (e < 0) fail("註解沒有收尾"); i = e + 2; continue }
    return } };
  const val = () => {
    ws(); const c = src[i];
    if (c === "{") { i++; const o = Object.create(null);
      for (;;) { ws(); if (src[i] === "}") { i++; return o }
        const k = val(); if (typeof k !== "string") fail("鍵不是字串"); ws(); if (src[i] !== "=") fail("少了 ="); i++;
        const v = val(); ws(); if (src[i] !== ";") fail("少了 ;"); i++;
        if (k in o) fail("重複的鍵 " + k); o[k] = v } }
    if (c === "(") { i++; const a = [];
      for (;;) { ws(); if (src[i] === ")") { i++; return a } a.push(val()); ws(); if (src[i] === ",") { i++; continue } if (src[i] === ")") { i++; return a } fail("陣列少了 ,") } }
    if (c === "\"") { i++; let s = "";
      for (;;) { if (i >= src.length) fail("字串沒有收尾"); const d = src[i++];
        if (d === "\"") return s;
        if (d === "\\") { const e = src[i++]; if (e === "n") s += "\n"; else if (e === "t") s += "\t"; else if (e === "\"" || e === "\\") s += e; else fail("看不懂的跳脫 \\" + e); continue }
        s += d } }
    const m = /[A-Za-z0-9_$+/:.-]+/y; m.lastIndex = i; const r = m.exec(src); if (!r) fail("看不懂的字元 " + JSON.stringify(src.slice(i, i + 8))); i = m.lastIndex; return r[0] };
  const root = val(); ws(); if (i !== src.length) fail("結尾多了東西"); return root;
}
{
  const pbxSV = path.join(HERE, "ios", "App", "App.xcodeproj", "project.pbxproj"), projDir = path.join(HERE, "ios", "App");
  const swBad = [], xcRefs = [];
  let P = null, svN = 0;
  if (!fs.existsSync(pbxSV)) swBad.push("找不到 pbxproj");
  else { const raw = rd(pbxSV); if (LOCK_NL.test(raw)) swBad.push("pbxproj 有特殊換行或看不見的字元（Xcode 把 U+2028／U+2029 當換行，// 註解後面的設定斷詞看不到）");
    if (LOCK_WS.test(raw)) swBad.push("pbxproj 有特殊空白（U+00A0、U+3000 這類）");
    try { P = pbxParse(raw) } catch (e) { swBad.push("pbxproj 看不懂：" + e.message) } }   /* 看不懂時 P 是 null、svN 是 0，下面的 check 也一定紅（雙保險；這行只是讓訊息好讀） */
  if (P) {
    const O = P.objects || {}, parent = {};
    /* #222 B1：同一個項目掛在兩個群組底下（或同一群組掛兩次），這裡只記得最後一個上層、Xcode 卻打不開專案，兩邊判斷不一致，直接判錯 */
    for (const [id, o] of Object.entries(O)) if (Array.isArray(o.children)) for (const c of o.children) parent[c] = id;
    { const seen = new Set(); for (const g of Object.values(O)) if (Array.isArray(g.children)) for (const c of g.children) { if (seen.has(c)) swBad.push("同一個項目 " + c + " 掛在兩個群組底下"); seen.add(c) } }
    /* #147 審查④：只取第一個 PBXProject 會被「第二個 PBXProject 當 rootObject」騙過（PROJECT_DIR、SRCROOT 都換掉）。改成照 rootObject 取，而且整份只能有一個 PBXProject */
    const projN = Object.values(O).filter((o) => o.isa === "PBXProject").length, proj = (typeof P.rootObject === "string" && O[P.rootObject] && O[P.rootObject].isa === "PBXProject") ? O[P.rootObject] : {};
    if (projN !== 1 || proj.isa !== "PBXProject") swBad.push("PBXProject 要剛好一個，而且就是 rootObject（現在 " + projN + " 個）");
    if ((proj.projectDirPath || "") !== "" || (proj.projectRoot || "") !== "") swBad.push("PBXProject 的 projectDirPath／projectRoot 不是空的");
    /* #147 審查③：檔案參照、群組的 path／name 裡有 $（例如 $(SRCROOT)），Xcode 會展開、這裡不會，兩邊讀到不同的檔，一律看不懂 */
    /* #222 B2：path 有寫但不是字串（陣列、字典），原本會被當成空路徑、解到資料夾，讀檔時 EISDIR 當掉；改成看不懂 */
    const dirOf = (id, depth) => { const o = O[id]; if (!o || depth > 40) return null; if (o.path != null && typeof o.path !== "string") return null; if (/\$/.test(String(o.path || "") + String(o.name || ""))) return null;
      let base;
      if (o.sourceTree === "<group>") base = parent[id] ? dirOf(parent[id], depth + 1) : (id === proj.mainGroup ? projDir : null);
      else if (o.sourceTree === "SOURCE_ROOT") base = projDir;
      else return null;
      return base == null ? null : path.resolve(base, typeof o.path === "string" ? o.path : "") };
    const SW_OK = { SWIFT_VERSION: ["5.0"], SWIFT_ACTIVE_COMPILATION_CONDITIONS: ["", "DEBUG"], SWIFT_COMPILATION_MODE: ["wholemodule"], SWIFT_OPTIMIZATION_LEVEL: ["-O", "-Onone"],
      OTHER_SWIFT_FLAGS: ["$(inherited) \"-D\" \"COCOAPODS\" \"-DDEBUG\""], SWIFT_ENABLE_BARE_SLASH_REGEX: ["NO"] };
    const CFG_KEYS = new Set(["isa", "buildSettings", "name", "baseConfigurationReference"]);
    for (const [id, o] of Object.entries(O)) {
      if (o.isa !== "XCBuildConfiguration") continue;
      for (const k of Object.keys(o)) if (!CFG_KEYS.has(k)) swBad.push("XCBuildConfiguration 不認得的欄位 " + k);
      for (const [k, v] of Object.entries(o.buildSettings || {})) {
        if (k === "SWIFT_VERSION") svN++;
        if (/SWIFT/.test(k) && !(SW_OK[k] || []).includes(v)) swBad.push(k + " = " + JSON.stringify(v));   /* 編譯設定名都是大寫；陣列、帶 [sdk=…] 條件的都不在白名單 */
      }
      /* #147 複審：Xcode 預設開著 bare-slash-regex，每一組設定都要明寫 NO 才關得掉 */
      if ((o.buildSettings || {}).SWIFT_ENABLE_BARE_SLASH_REGEX !== "NO") swBad.push("XCBuildConfiguration " + (o.name || id) + " 沒有明寫 SWIFT_ENABLE_BARE_SLASH_REGEX = NO（Xcode 預設 YES）");
      if (o.baseConfigurationReference != null) { const p = dirOf(o.baseConfigurationReference, 0); if (p) xcRefs.push(p); else swBad.push("baseConfigurationReference 的路徑看不懂（只認 <group>、SOURCE_ROOT）") }
    }
    if (/COMPILER_FLAGS/.test(JSON.stringify(O))) swBad.push("COMPILER_FLAGS");
  }
  const xcDirs = [path.join(HERE, "ios"), projDir, APP];
  const xcFiles = [...new Set([...xcRefs, ...xcDirs.flatMap((d) => fs.existsSync(d) ? fs.readdirSync(d).filter((f) => f.endsWith(".xcconfig")).map((f) => path.join(d, f)) : [])])];
  for (const f of xcFiles) {
    if (!fs.existsSync(f)) { swBad.push("找不到 " + path.relative(HERE, f)); continue }
    if (!fs.statSync(f).isFile()) { swBad.push(path.relative(HERE, f) + " 不是一般檔案"); continue }   /* #222 B2 雙保險：參照解到資料夾也不當掉 */
    const xraw = rd(f); if (LOCK_NL.test(xraw)) swBad.push(path.relative(HERE, f) + " 有特殊換行或看不見的字元");
    if (LOCK_WS.test(xraw)) swBad.push(path.relative(HERE, f) + " 有特殊空白（U+00A0、U+3000 這類）");
    for (const l of xraw.split("\n")) if (l.trim() && !/^\s*\/\//.test(l) && !/^\s*CAPACITOR_DEBUG\s*=\s*(true|false)\s*$/.test(l)) swBad.push(path.relative(HERE, f) + "：" + l.trim());
  }
  check(svN > 0 && swBad.length === 0,
    "Swift 語言版本全是 5.0、沒開 bare-slash-regex（swiftCode 不認 /…/ 正規式；升 Swift 6 前要先補斷詞）" + (swBad.length ? "：不在白名單的設定 " + swBad.slice(0, 5).join("、") : "") + (svN ? "" : "：pbxproj 沒有 SWIFT_VERSION"));
}
for (const [n, re] of [["verifyNow", /\bfunc\s+verifyNow\b/g], ["issueChallenge", /\bfunc\s+issueChallenge\b/g], ["randomHex", /\bfunc\s+randomHex\b/g]]) if ((srvCode.match(re) || []).length !== 1) pinBad.push(n + "（宣告不只一次）");
const flagDecl = swiftAll.filter((x) => x.f.startsWith("native")).reduce((t, x) => t + (x.c.match(/\b(class|struct|enum|actor|protocol|typealias)\s+XQFlag\b/g) || []).length, 0);
if (flagDecl !== 1) pinBad.push("XQFlag（整個專案要剛好宣告一次，現在 " + flagDecl + " 次）");
/* W112 #312 第四輪審查：上面只數 native/ios 第一層，深層檔（native/ios-widget、ios/App/XQTodayWidget/…）的 extension 成員型別、typealias XQFlag 數不到。
   另外往下掃到底：上面數過的 native/ios 第一層、以及跟它逐字一樣的 ios/App/App/XQLoopbackServer.swift 以外，任何檔都不准宣告 XQFlag（含 associatedtype） */
const flagN = (x) => (x.c.match(/\b(class|struct|enum|actor|protocol|typealias|associatedtype)\s+XQFlag\b/g) || []).length;
const flagDeep = swiftDeep().filter((x) => !/^native\/ios\/[^/]+$/.test(x.f) && x.f !== "ios/App/App/XQLoopbackServer.swift" && flagN(x) > 0).map((x) => x.f);
if (flagDeep.length) pinBad.push("XQFlag（XQLoopbackServer.swift 以外不准宣告：" + flagDeep.join("、") + "）");
check(pinBad.length === 0, "verifyNow 真的去問 whoami、比對這題的答案才回通過（verifyNow、issueChallenge、randomHex、XQFlag 跟鎖住的版本一樣）" + (pinBad.length ? "：" + pinBad.join("、") + "。如果是刻意改這四段，要在計分規則 PR 裡一起更新 check-native.js 的 PINS" : ""));
const sl = body(srvCode, "private func startListening(") || "";
check(/if exact == \.inUse \{\s*return \.inUse\s*\}/.test(sl), "位址被占用時不改綁萬用位址");
check(srvCode.includes("EADDRINUSE"), "有判斷 EADDRINUSE");
check(!/acceptLocalOnly\s*=\s*true/.test(srvCode), "沒有 acceptLocalOnly = true（11/16 模擬器會擋掉 127.0.0.1）");
check(/params\.requiredInterfaceType = \.loopback/.test(srvCode), "只聽 loopback 介面");
check(srvCode.includes("a.isLoopback") && srvCode.includes("conn.cancel(); return"), "accept() 仍檢查來源位址");
check(srvCode.includes("putLeftover(conn, rest)") && srvCode.includes("readRequest(conn, buffer: rest)"), "leftover 位元組修正還在");

/* 4. 畫面 */
const vdl = body(vcCode, "override func viewDidLoad()");
check(vdl !== null && !vdl.includes("super.viewDidLoad"), "viewDidLoad 不呼叫 super（不讓 Capacitor 直接載入）");
check(vdl !== null && vdl.includes("runCheck()"), "viewDidLoad 先開伺服器＋驗證");
check(count(vcCode, "loadWebView()") === 1, "loadWebView() 只出現一次");
const lvp = body(vcCode, "private func loadVerifiedPage()") || "";
check(lvp.includes("loadWebView()") && lvp.includes("self.phase == .running"), "loadWebView() 只在 loadVerifiedPage 裡、而且要 phase == .running");
const hd = body(vcCode, "private func handle(") || "";
const vb = body(hd, "if outcome == .verified") || "";
check(count(vcCode, "loadVerifiedPage()") === 2 && vb.includes("loadVerifiedPage()"), "只有驗證通過（outcome == .verified）才呼叫 loadVerifiedPage");
check(count(vcCode, "phase = .running") === 1 && vb.includes("phase = .running"), "只有驗證通過才進 running");
/* W112（#160，#150 複審找到，main 既有）：上面只看 handle 裡面，擋不住在 viewDidLoad（或 #if DEBUG／#else 的另一邊）直接叫 handle(.verified)，正式版等於不驗證就載網頁。
   改成在斷詞後的畫面程式碼裡把兩樣東西的位置寫死：
   ① verified 這個字只准出現在 handle 的 if outcome == .verified、錯誤畫面文字 switch 的 case .failed, .verified: 各一次（拿掉這兩處後不准再有，擋 handle(.verified)、XQLoopbackServer.Outcome.verified、先存進變數再傳）；
   ② handle 這個名字只准出現兩次：宣告 func handle( 和 runCheck 裡 establish 回呼的 self.handle(outcome)（擋另外呼叫、當參數傳出去）；
   ③ runCheck 的 establish 回呼參數叫 outcome，回呼裡面沒有再宣告、指定或用 case 重新綁定 outcome（擋把 outcome 換成別的值再傳） */
{
  const rc = body(vcCode, "private func runCheck()") || "";
  const vRest = vcCode.replace("if outcome == .verified", "").replace("case .failed, .verified:", "");
  const hN = (vcCode.match(/\bhandle\b/g) || []).length;
  const oDecl = /\b(?:let|var)\s+outcome\b|\boutcome\s*=(?!=)|\boutcome\s*:|\bcase\b/.test(rc.replace(/^[\s\S]*?\boutcome\s+in\b/, ""));   /* 只看 runCheck 回呼裡面：不准再宣告、指定 outcome，也不准用 case 重新綁定 */
  check(count(vcCode, "if outcome == .verified") === 1 && !/\bverified\b/.test(vRest), "畫面只在 handle 的 if outcome == .verified 判斷驗證結果，沒有別的地方寫 .verified（W112：擋直接 handle(.verified)）");
  check(hN === 2 && count(vcCode, "func handle(") === 1 && count(vcCode, "self.handle(outcome)") === 1 && /\bestablish\s*\{\s*\[weak self\]\s*outcome\s+in\b[\s\S]*self\.handle\(outcome\)/.test(rc) && !oDecl,
    "handle 只由 runCheck 收到 establish 的結果時呼叫一次（self.handle(outcome)），outcome 沒有被換掉（W112）");
}
/* W112 #312 第三輪：ios/、native/ 底下往下掃到底的全部 Swift（不含 node_modules、Pods、build、DerivedData），檢查碼（去掉註解、字串內容保留）；符號連結的 Swift 一律記成違規 */
var SWIFT_DEEP = null;   /* W112 #312 第四輪：前面的 extAt、ODD 也會叫 swiftDeep()，用 var 免得在這行之前叫到時出錯 */
function swiftDeep() {
  if (SWIFT_DEEP) return SWIFT_DEEP;
  const out = [];
  const walk = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name), rel = path.relative(HERE, q).split(path.sep).join("/");
    if (e.isSymbolicLink()) { let dir = false; try { dir = fs.statSync(q).isDirectory() } catch (x) { dir = true }   /* W113 第六輪：資料夾（或斷掉）的連結原本默默略過，裡面的 Swift 就看不到，也記成違規 */
      if (/\.swift$/i.test(e.name) || dir) out.push({ f: rel, c: "", link: true }); continue }
    if (e.isDirectory()) { if (!/^(node_modules|Pods|build|DerivedData|\.build)$/.test(e.name)) walk(q) } else if (/\.swift$/i.test(e.name)) out.push({ f: rel, c: swiftCode(rd(q), rel, true) }) } };
  walk(path.join(HERE, "ios")); walk(path.join(HERE, "native"));
  return (SWIFT_DEEP = out);
}
/* W347（12/04，App 內評分邀請；iMac Claude 2 建議分兩支計分規則 PR，第一支 #478 先容許，這是第二支：加檔、改成一定要有）：原生外掛 XQReviewPlugin.swift。
   兩份（native/ios、ios/App/App，檔名大小寫一字不差）都要在、相同、整份原文（含字串、註解）跟鎖住的一樣；程式碼另鎖 CODE_PINS，只有它可以 import StoreKit。
   畫面檔迴圈寫成舊陣列後接 + ["XQReviewPlugin"]（金絲雀拿舊寫法當比對字串的壞樣本照樣做得出來），只能一處；install-native.js 的 FILES 剛好一行登記它 */
const RVF = ["native/ios/XQReviewPlugin.swift", "ios/App/App/XQReviewPlugin.swift"], RV_PIN = "2ed02937381b661d";
const RV_HAS = RVF.filter((f) => swiftDeep().some((x) => x.f === f));
{
  const t = RV_HAS.map((f) => fs.lstatSync(path.join(HERE, f)).isSymbolicLink() ? "連結" : rd(path.join(HERE, f)));
  check(RV_HAS.length === 2 && t[0] === t[1] && sha(t[0]).slice(0, 16) === RV_PIN, "XQReviewPlugin.swift 兩份都在、相同、整份原文跟鎖住的一樣（W347）" + (RV_HAS.length === 2 ? "" : "：現在只有 " + (RV_HAS.join("、") || "0 份")));
}
const RV_OLD = 'for name in ["XQGameCenterPlugin", "XQWidgetDataPlugin"]', RV_NEW = 'for name in ["XQGameCenterPlugin", "XQWidgetDataPlugin"] + ["XQReviewPlugin"]';
/* 畫面檔迴圈要剛好一處新寫法，換回舊寫法再給下面原本的檢查看（沒有或不只一處就給空字串，一定紅） */
const rvLoop = (t) => { t = auLoop(t); return t.split(RV_NEW).length !== 2 ? "" : t.replace(RV_NEW, RV_OLD) };   /* W261：先拆掉 XQAuthPlugin 那段 */
const RV_ENTRY = '  { name: "XQReviewPlugin.swift", type: "sourcecode.swift", phase: "Sources" },\n';
/* install-native.js：FILES 要剛好一行登記它（BASE_CLASSES 不用列：那份只清 packageClassList 的舊登記），拿掉這行再給下面原本的檢查看 */
const rvInst = (t) => t.split(RV_ENTRY).length !== 2 ? "" : t.replace(RV_ENTRY, "");
/* W261 第 3 期（12/04，用 Apple 帳號綁定雲端存檔；照 W347 #478／#485 拆兩支計分規則 PR：第一支 #502 先容許，這是第二支：加檔、改成一定要有）：原生外掛 XQAuthPlugin.swift（只做「使用 Apple 登入」，AuthenticationServices；不放寬任何連網規則）。
   兩份（native/ios、ios/App/App）都要在、相同、整份原文跟 AU_PIN 一樣，程式碼另鎖 CODE_PINS，只有它可以 import AuthenticationServices；
   畫面檔迴圈要剛好一處「舊陣列後接 + ["XQAuthPlugin"] + ["XQReviewPlugin"]」（XQAuthPlugin 放前面，W347 已鎖的壞樣本比對的原文才會一直在），capacitorDidLoad 本體、畫面檔整份、project.pbxproj（主 App 掛 App/App.entitlements）都鎖加了它的值；
   install-native.js 的 FILES 登記與 4b（建 entitlements、掛 CODE_SIGN_ENTITLEMENTS）整段鎖雜湊；ios/App/App/App.entitlements 只能是鎖住的那份（只有 applesignin）或跟 native/ios/App.entitlements 一樣（--gc-widget 蓋過去），native 那份整份鎖 */
const AUF = ["native/ios/XQAuthPlugin.swift", "ios/App/App/XQAuthPlugin.swift"], AU_PIN = "d183b9c603125572";
const AU_HAS = AUF.filter((f) => swiftDeep().some((x) => x.f === f));
{
  const t = AU_HAS.map((f) => fs.lstatSync(path.join(HERE, f)).isSymbolicLink() ? "連結" : rd(path.join(HERE, f)));
  check(AU_HAS.length === 2 && t[0] === t[1] && sha(t[0]).slice(0, 16) === AU_PIN, "XQAuthPlugin.swift 兩份都在、相同、整份原文跟鎖住的一樣（W261）" + (AU_HAS.length === 2 ? "" : "：現在只有 " + (AU_HAS.join("、") || "0 份")));
}
const AU_NEW = RV_OLD + ' + ["XQAuthPlugin"] + ["XQReviewPlugin"]';   /* XQAuthPlugin 放在 XQReviewPlugin 前面：W347 已鎖的壞樣本比對「 + ["XQReviewPlugin"] {」，這段原文要一直在 */
/* 迴圈要剛好一處 AU_NEW，換回 W347 的寫法再給 rvLoop（沒有或不只一處就給空字串，一定紅） */
const auLoop = (t) => t.split(AU_NEW).length !== 2 ? "" : t.replace(AU_NEW, RV_NEW);
const AU_INST_PIN = "d8182e1820a5b8f7", AU_ENTRY_HEAD = "  /* 12/04 W261 第 3 期 用 Apple", AU_ENTRY_TAIL = '  { name: "XQAuthPlugin.swift", type: "sourcecode.swift", phase: "Sources" },\n', AU_4B = "/* ---------- 4b. 12/04 W261";
/* install-native.js：要剛好一段 FILES 登記（註解＋一行）和一段 4b，兩段合起來跟 AU_INST_PIN 一樣，拿掉再給原本的檢查看；拿掉後的其他地方不准再提到 XQAuthPlugin、CODE_SIGN_ENTITLEMENTS、applesignin */
const auInst = (t) => {
  if (t.split(AU_ENTRY_HEAD).length !== 2 || t.split(AU_ENTRY_TAIL).length !== 2 || t.split(AU_4B).length !== 2) return "";
  const i = t.indexOf(AU_ENTRY_HEAD), j = t.indexOf(AU_ENTRY_TAIL) + AU_ENTRY_TAIL.length, k = t.indexOf(AU_4B), l = t.indexOf("\n}\n\n", k);
  if (j <= i || l < 0 || sha(t.slice(i, j) + t.slice(k, l + 4)).slice(0, 16) !== AU_INST_PIN) return "";
  const u = t.slice(0, i) + t.slice(j, k) + t.slice(l + 4);
  return /XQAuthPlugin|CODE_SIGN_ENTITLEMENTS|applesignin/.test(u) ? "" : u;
};
/* W112 #312 第一輪審查（iMac Claude 2 另開的新代理人找到，三種都重現過）：上面兩條還擋不住
   ① for outcome in [壞值] { self.handle(outcome) }、② [壞值].forEach { outcome in self.handle(outcome) }（迴圈、閉包參數遮蔽 outcome）、
   ③ 畫面自己宣告 func establish，再用 unsafeBitCast(0) 當 .verified；另外 main 原本就有的 ④ phase  =  .running 加 let go = loadVerifiedPage; go()，不經過 handle 就載入。
   改成：runCheck 整段逐字（空白統一）寫死；handle 整段鎖雜湊（改 handle 就要一起改這裡，走計分規則 PR）；畫面檔不准自己宣告驗證函式、不准不安全轉型；
   loadVerifiedPage、loadWebView 只准直接呼叫、不准當成值，loadVerifiedPage() 只在 handle 裡呼叫一次 */
/* W112 #312 第八輪審查（Windows Claude 1 代審，新代理人；開發者選「這支一起修」）：同一個後果「不驗證就載入網頁」還有 4 種一行寫法躲得過，
   swiftc 實測過（迷你模型實跑＋iOS SDK 型別檢查＋macOS WKWebView 實跑）：
   ① 別的函式呼叫 super.viewDidLoad()（Capacitor 的 viewDidLoad 就是 super＋loadWebView）；② webView?.load(r) 參數不叫 req；
   ③ evaluateJavaScript("location.href=…") 叫 WebView 自己導覽到 47821；④ 別的 Swift 檔（例如 SceneDelegate）轉型後呼叫 loadWebView()（它是 public final）。
   改成「整個 Swift 範圍計次＋位置白名單」（swiftDeep：去掉註解、字串保留）：
   - super.viewDidLoad 全部 0 次；
   - loadWebView 只准在兩份畫面檔的 loadVerifiedPage 本體各 1 次，loadHTMLString 只准在 unloadPage 本體各 1 次，
     evaluateJavaScript 只准在 rememberLanguage 本體各 1 次，其他 Swift 一律 0 次；三個本體都鎖雜湊（第九輪起才真的連字串一起鎖，見下）；
   - 其他會載入網頁、執行 JS 的 API（callAsyncJavaScript、WKUserScript、addUserScript、loadSimulatedRequest、loadFileRequest、loadFileURL、loadData、setServerBasePath）全部 0 次；
   - 「load(」扣掉 func load( 宣告以後，只准是 XQTodayStore.load(at:)（桌面小工具讀資料，不是網頁） */
{
  const VCF = ["native/ios/XQBridgeViewController.swift", "ios/App/App/XQBridgeViewController.swift"];
  const deep = swiftDeep(), bad = [], cnt = (c, re) => (c.match(re) || []).length;
  const ALLOW = [
    { nm: "super.viewDidLoad", re: /\bsuper\s*\.\s*viewDidLoad\b/g, sig: null },
    { nm: "loadWebView", re: /\bloadWebView\b/g, sig: "private func loadVerifiedPage()" },
    { nm: "loadHTMLString", re: /\bloadHTMLString\b/g, sig: "private func unloadPage()" },
    { nm: "evaluateJavaScript", re: /\bevaluateJavaScript\b/g, sig: "private func rememberLanguage()" },
    { nm: "其他載入／JS API", re: /\b(callAsyncJavaScript|WKUserScript|addUserScript|loadSimulatedRequest|loadFileRequest|loadFileURL|loadData|setServerBasePath)\b/g, sig: null },
  ];
  for (const x of deep) {
    const vc = VCF.includes(x.f);
    for (const a of ALLOW) {
      const all = cnt(x.c, a.re), want = vc && a.sig ? 1 : 0;
      if (all !== want) { bad.push(x.f + "：" + a.nm + " " + all + " 次（要 " + want + "）"); continue }
      if (want) { const b = body(x.c, a.sig); if (b == null || count(x.c, a.sig) !== 1 || cnt(b, a.re) !== 1) bad.push(x.f + "：" + a.nm + " 不在 " + a.sig.replace("private func ", "") + " 裡") }
    }
    const calls = cnt(x.c, /(?<![A-Za-z0-9_])load\s*[?!]*\s*\(/g) - cnt(x.c, /\bfunc\s+load\s*\(/g), store = cnt(x.c, /\bXQTodayStore\s*\.\s*load\s*\(\s*at\s*:/g);
    /* W112 第十三輪審查：原本抓不到 load?(…)、load!(…)（AnyObject 的可選方法），texts 的 1 個 load 名額改掉英文字串就能拿來真的載入網頁。
       正規式認 ?、!；另外畫面檔用「字串已清空」的程式碼再數一次，load 必須 0 次，名額只能落在字串裡（字串內插 \(…) 裡的程式仍算程式，清空後看得到） */
    if (vc) { const n = cnt(swiftCode(rd(path.join(HERE, x.f)), path.basename(x.f)), /\bload\b/g); if (n) bad.push(x.f + "：程式碼裡有 load " + n + " 次（畫面檔只准出現在英文說明的字串裡）") }
    if (calls !== store) bad.push(x.f + "：load( 呼叫 " + calls + " 次，只准 XQTodayStore.load(at:)（" + store + " 次）");
  }
  for (const f of VCF) if (!deep.some((x) => x.f === f)) bad.push(f + " 找不到");
  /* 三個本體鎖雜湊：改了要在計分規則 PR 裡一起更新（JS 字串裡塞 location 也算改） */
  /* W112 #312 第九輪審查 ①：原本用 vcCode（字串內容已清空）算雜湊，JS 字串裡塞 meta refresh、location.href 都改不到雜湊——
     改用 swiftCode(vc, …, true)（保留字串內容）取本體再算，PINS 照新算法重算 */
  const vcKeep = swiftCode(vc, "XQBridgeViewController.swift", true);
  const BODY_PINS = { "private func loadVerifiedPage()": "a08fa4798b854480", "private func unloadPage()": "948fc8361403d6f7", "private func rememberLanguage()": "e611a12dd639227e" };
  const bpin = (sig) => { const b = body(vcKeep, sig); return b == null ? null : sha(b.replace(/\s+/g, "")).slice(0, 16) };
  for (const [sig, h] of Object.entries(BODY_PINS)) if (count(vcKeep, sig) !== 1 || bpin(sig) !== h) bad.push(sig.replace("private func ", "") + " 本體跟鎖住的不一樣（字串內容也算）");
  check(bad.length === 0, "網頁只從 loadVerifiedPage 載入：super.viewDidLoad、loadWebView、load(、loadHTMLString、evaluateJavaScript 照位置白名單（W112 第八輪）" + (bad.length ? "：" + bad.slice(0, 4).join("、") : ""));
}
/* W112 #312 第九輪審查（Windows Claude 1 代審，新代理人）：同一個後果還有 Capacitor bridge?.eval(js:)、triggerJSEvent／triggerWindowJSEvent／
   triggerDocumentJSEvent、evalWithPlugin（都呼叫 webView.evaluateJavaScript，Capacitor 8.6.2 原始碼）、方法參照（let f = wv.load; f(req)）、
   perform(Selector(("loadRequest:")))、goBack／goForward／go(to:)／reload。③④ 在 macOS 真 WKWebView 實跑過：從離線頁直接載入 47821 的真網頁；
   ⑤ 在那個模型裡上一頁清單是空的沒重現，但同一類照擋。開發者選「這支一起修，改白名單」：不再一條條列 API——
   「危險字」清單（會碰 WebView、Capacitor bridge、載入、執行 JS、ObjC 反射的字，連字串內容一起算，擋 NSClassFromString("WKWebView") 這種）：
   - 兩份畫面檔：每個危險字准在哪個函式本體、幾次，寫死（WD_VC）；檔裡總次數要等於白名單加起來，所以方法參照、別的函式、新寫法都過不了；
     capacitorDidLoad 本體也鎖雜湊（字串內容也算）；texts(for:) 只准那 1 個 load（英文說明的字串）；
   - 畫面檔以外：bridge 只准 XQWidgetDataPlugin 的 bridge?.config.appLocation、XQGameCenterPlugin 的 bridge?.viewController 各 1 次（外掛讀設定、找畫面，
     不碰網頁）；load 只准「func load(」宣告和「XQTodayStore.load(at:」；其他危險字一律 0 次 */
{
  const VCF = ["native/ios/XQBridgeViewController.swift", "ios/App/App/XQBridgeViewController.swift"];
  const DW = /\b(webView|WKWebView|WKUserScript|addUserScript|bridge|getWebView|load|loadWebView|loadHTMLString|loadFileURL|loadData|loadRequest|loadSimulatedRequest|loadFileRequest|evaluateJavaScript|callAsyncJavaScript|reload|reloadFromOrigin|goBack|goForward|go|eval|evalWithPlugin|triggerJSEvent|triggerWindowJSEvent|triggerDocumentJSEvent|perform|performSelector|Selector|selector|NSSelectorFromString|sendAction|sendActions|addTarget|action|NSInvocation|instanceMethod|NSExpression|NSPredicate|sel_registerName|sel_getUid|objc_getClass|objc_lookUpClass|class_copyMethodList|method_invoke|detachNewThreadSelector|dictionaryWithValues|setValuesForKeys|evaluate|expressionValue|filtered|NSComparisonPredicate|NSCompoundPredicate|NSClassFromString|objc_msgSend|class_getInstanceMethod|class_getMethodImplementation|method_getImplementation|dlsym|setServerBasePath)\b/g;
  const TX = "static func texts(for outcome: XQLoopbackServer.Outcome, english: Bool) -> (title: String, body: String)";
  const SC = "private func showCover(_ mode: XQStartupCoverView.Mode)";
  const WD_VC = {
    webView: { "private func loadVerifiedPage()": 1, "private func unloadPage()": 1, "private func rememberLanguage()": 1 },
    loadWebView: { "private func loadVerifiedPage()": 1 }, loadHTMLString: { "private func unloadPage()": 1 }, evaluateJavaScript: { "private func rememberLanguage()": 1 },
    bridge: { "override func capacitorDidLoad()": 2 }, NSClassFromString: { "override func capacitorDidLoad()": 2 },
    load: { [TX]: 1 },   /* 英文說明「will not load until」，在字串裡 */
    /* W112 第十輪（Windows Claude 1 審查）：用名字送訊息的 API（sendAction、Timer／addTarget 的 selector、target:action:）也能叫到 loadRequest:，
       一律算危險字；畫面檔只准重試鈕那一處 addTarget(self, action: #selector(retryTapped), for: .touchUpInside) */
    addTarget: { [SC]: 1 }, action: { [SC]: 1 }, selector: { [SC]: 1 },
  };
  /* W112 第十四輪審查：showCover 的 addTarget／action／selector 名額可以改成 addTarget(self.view, action: .init("g" + "oBack"))，按重試就回到沒驗證的頁面——本體也鎖雜湊（字串內容也算） */
  const PIN2 = { "override func capacitorDidLoad()": "83185b84a5ade953", [SC]: "9d6cbd79a2806796" };   /* W261：有 XQAuthPlugin 時迴圈多登記它 */
  const tally = (c) => { const m = {}; for (const k of c.matchAll(DW)) m[k[1]] = (m[k[1]] || 0) + 1; return m };
  const bad = [];
  for (const x of swiftDeep()) {
    const t = tally(x.c);
    if (VCF.includes(x.f)) {
      for (const w of new Set([...Object.keys(t), ...Object.keys(WD_VC)])) {
        const allow = WD_VC[w] || {}, want = Object.values(allow).reduce((a, b) => a + b, 0);
        if ((t[w] || 0) !== want) { bad.push(x.f + "：" + w + " " + (t[w] || 0) + " 次（白名單 " + want + "）"); continue }
        for (const [sig, nn] of Object.entries(allow)) { const b = body(x.c, sig); if (b == null || count(x.c, sig) !== 1 || (tally(b)[w] || 0) !== nn) bad.push(x.f + "：" + w + " 不在 " + sig.replace(/^(private |override |static )*func /, "").split("(")[0] + " 裡") }
      }
      for (const [sig, h] of Object.entries(PIN2)) { const b = body(x.c, sig); if (count(x.c, sig) !== 1 || b == null || sha(b.replace(/\s+/g, "")).slice(0, 16) !== h) bad.push(x.f + "：" + sig.replace(/^(override )?func /, "") + " 本體跟鎖住的不一樣") }
    } else {
      for (const [w, nn] of Object.entries(t)) {
        if (w === "bridge") {
          /* 兩支外掛平時在 native/ios，install-native --gc-widget 會複製一份到 ios/App/App；兩個位置都認 */
          const gm = /^(?:native\/ios|ios\/App\/App)\/(XQWidgetDataPlugin|XQGameCenterPlugin)\.swift$/.exec(x.f);
          const ok = gm && { XQWidgetDataPlugin: /\bbridge\?\.config\.appLocation\b/g, XQGameCenterPlugin: /\bbridge\?\.viewController\b/g }[gm[1]];
          if (!ok || nn !== 1 || (x.c.match(ok) || []).length !== 1) bad.push(x.f + "：bridge " + nn + " 次（外掛只准讀 bridge?.config.appLocation／bridge?.viewController 各 1 次）");
        } else if (w === "load") {
          const okN = (x.c.match(/\bfunc\s+load\s*\(/g) || []).length + (x.c.match(/\bXQTodayStore\s*\.\s*load\s*\(\s*at\s*:/g) || []).length;
          if (nn !== okN) bad.push(x.f + "：load " + nn + " 次，只准 func load( 宣告和 XQTodayStore.load(at:)（" + okN + " 次）");
        } else bad.push(x.f + "：" + w + " " + nn + " 次（畫面檔以外不准）");
      }
    }
  }
  /* W112 第十輪（Windows Claude 1 審查）：危險字是比對原文，Swift 字串裡的 Unicode 跳脫（"\u{6C}oadRequest:"、原始字串的 \#u{…}）會讓字躲掉；
     原生程式本來就沒用到，一律不准。KVC（value(forKey:)、setValue(_:forKey:)）可以用拼出來的字串拿到 webView，也不准 */
  for (const x of swiftDeep()) {
    /* W112 第十二輪：NSPredicate／NSExpression 可以用隱式成員 .init(format:) 不寫型別名稱，filter(using:) 就會執行裡面的 FUNCTION(…) */
    if (/\.\s*init\s*\(\s*format\s*:|\bfilter\s*\(\s*using\s*:/.test(x.c)) bad.push(x.f + "：不准用 .init(format:)、filter(using:)（會執行 NSPredicate／NSExpression）");
    if (/\\#*u\{/.test(x.c)) bad.push(x.f + "：字串不准用 \\u{…} 跳脫（會躲過危險字比對）");
    if (/\b(?:value|setValue|mutableArrayValue|mutableSetValue|mutableOrderedSetValue)\s*\(\s*(?:[^()]*,\s*)?forKey(?:Path)?\s*:|\bsetValue\s*\(/.test(x.c)) bad.push(x.f + "：不准用 KVC（value(forKey:)／setValue(…)）");
  }
  check(bad.length === 0, "碰 WebView／bridge／載入／執行 JS／ObjC 反射的字照白名單：畫面檔只在鎖住的本體、次數寫死，其他 Swift 不准（W112 第九輪）" + (bad.length ? "：" + bad.slice(0, 4).join("、") : ""));
}
{
  const n = (x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim();
  const RC_PIN = "if checking { return } checking = true XQLoopbackServer.shared.establish { [weak self] outcome in guard let self = self else { return } self.checking = false self.handle(outcome) }";
  const HD_PIN = "bebb855c07f2d9f4";
  const rcN = n(body(vcCode, "private func runCheck()")), hdN = n(body(vcCode, "private func handle(_ outcome: XQLoopbackServer.Outcome)"));
  check(count(vcCode, "private func runCheck()") === 1 && rcN === RC_PIN,
    "runCheck 整段就是：沒在檢查才呼叫 XQLoopbackServer.shared.establish，回呼把 outcome 原封不動交給 self.handle(outcome)（W112 審查：擋迴圈、閉包參數遮蔽、自訂 establish）");
  check(count(vcCode, "private func handle(_ outcome: XQLoopbackServer.Outcome)") === 1 && crypto.createHash("sha256").update(hdN).digest("hex").slice(0, 16) === HD_PIN,
    "handle 整段跟寫死的版本一樣（空白不算；W112 審查：改 handle 就要一起改這裡的雜湊）");
  const decl = (vcCode.match(/\bfunc\s+(?:establish|establishNow|verifyNow|takeAnswer|handleWhoami|issueChallenge)\b/g) || []).length;
  const unsafe = /\b(?:unsafeBitCast|unsafeDowncast|withUnsafe\w*|Unsafe\w*Pointer|UnsafeRaw\w*|Unmanaged)\b/.test(vcCode);
  check(!decl && !unsafe, "畫面檔沒有自己宣告 establish、verifyNow 這類驗證函式，也沒有 unsafeBitCast、withUnsafe…、Unmanaged（W112 審查）");
  const bare = (vcCode.replace(/\bfunc\s+loadVerifiedPage\b/g, "").match(/\b(?:loadVerifiedPage|loadWebView)\b(?!\s*\(\s*\))/g) || []).length;
  const lvp = (vcCode.replace(/\bfunc\s+loadVerifiedPage\s*\(\s*\)/g, "").match(/\bloadVerifiedPage\s*\(\s*\)/g) || []).length;
  check(!bare && lvp === 1 && /\bloadVerifiedPage\s*\(\s*\)/.test(hdN),
    "loadVerifiedPage、loadWebView 只准直接呼叫、不准當成值傳；loadVerifiedPage() 只在 handle 裡呼叫一次（W112 審查：擋 let go = loadVerifiedPage; go()）");
}
/* W112 #312 複審（iMac Claude 2 另開的新代理人找到，重現過）：上面還擋不住
   ① 任何一支原生 Swift 宣告全域 func ==（永遠回 true），handle 的 outcome == .verified 就失效；
   ② class 裡 private typealias XQLoopbackServer = 假伺服器，runCheck 字面一樣但叫到的是假的，假的再用 memcpy 改寫結果；
   ③ loadWebView () 括號前多空白，躲過上面 count(vcCode, "loadWebView()") 的逐字計次。
   改成：原生 Swift（native/ios、ios/App/App）都不准自訂 ==、!=、~= 或宣告新運算子；XQLoopbackServer 這個名字只准由 XQLoopbackServer.swift 的 final class 宣告一次，
   別處不准拿它當 typealias、型別、泛型參數、變數；不准 memcpy、memmove、withMemoryRebound 和上面列過的不安全轉型；loadWebView 的呼叫（括號前有沒有空白都算）只准一次、在 loadVerifiedPage 裡 */
{
  const n = (x) => String(x == null ? "" : x).replace(/\s+/g, " ").trim();
  const nat = swiftDeep();   /* 第三輪：ios/、native/ 底下往下掃到底的全部 Swift，不只兩個資料夾的第一層 */
  const opBad = nat.filter((x) => /\bfunc\s*(?:==|!=|~=|===|!==)\s*[(<]|\boperator\s+(?:==|!=|~=)|\b(?:infix|prefix|postfix)\s+operator\b/.test(x.c)).map((x) => x.f);
  check(opBad.length === 0, "原生程式沒有自訂 ==、!=、~= 或新運算子（W112 複審：自訂 == 會讓 outcome == .verified 失效）" + (opBad.length ? "：" + opBad.join("、") : ""));
  const nameDecl = nat.reduce((t, x) => t + (x.c.match(/\b(?:class|struct|enum|actor|protocol|typealias|associatedtype|let|var|func|case)\s+XQLoopbackServer\b|<\s*XQLoopbackServer\b/g) || []).length, 0);
  const realDecl = nat.filter((x) => /XQLoopbackServer\.swift$/.test(x.f)).every((x) => count(x.c, "final class XQLoopbackServer {") === 1);
  const srvFiles = nat.filter((x) => /XQLoopbackServer\.swift$/.test(x.f)).length;
  check(realDecl && nameDecl === srvFiles, "XQLoopbackServer 只由 XQLoopbackServer.swift 的 final class 宣告，別處沒有同名的 typealias、型別、參數或變數（W112 複審：擋換成假伺服器）");
  const mem = nat.filter((x) => /\b(?:memcpy|memmove|memset|withMemoryRebound|unsafeBitCast|unsafeDowncast|withUnsafe\w*|Unsafe\w*Pointer|UnsafeRaw\w*|Unmanaged)\b/.test(x.c)).map((x) => x.f);
  check(mem.length === 0, "原生程式沒有 memcpy、memmove、withMemoryRebound、unsafeBitCast 這類直接改記憶體或不安全轉型（W112 複審）" + (mem.length ? "：" + mem.join("、") : ""));
  const lwv = (vcCode.match(/\bloadWebView\s*\(/g) || []).length, lvpB = body(vcCode, "private func loadVerifiedPage()") || "";
  check(lwv === 1 && /\bloadWebView\s*\(\s*\)/.test(lvpB), "loadWebView 的呼叫（括號前有沒有空白都算）只有一次，就在 loadVerifiedPage 裡（W112 複審：擋 loadWebView () 躲逐字計次）");
  const runN = (vcCode.match(/\bphase\s*=\s*\.running\b/g) || []).length;
  check(runN === 1 && /\bphase = \.running\b/.test(n(body(vcCode, "private func handle(_ outcome: XQLoopbackServer.Outcome)"))), "phase 設成 .running（空白怎麼寫都算）只有一次，就在 handle 驗證通過那段（W112 複審 J：擋在別處自己設 running）");
}
/* W113（#164，#150 第三輪複審找到，main 既有）：外掛、小工具的「沒有網路程式」三條看的是字串清空後的程式碼，字串裡的網址看不到，也不擋 Data(contentsOf:) 這類
   不經過 URLSession 的連網方式。那三條的原文被金絲雀的子條件清單逐字鎖著，照留；這裡另加一條，看「去註解、字串保留」的內容，範圍是伺服器檔、兩份畫面檔（整份鎖）以外
   ios/、native/ 底下的每一份 Swift：
   ① import 只准這幾個框架（Network、WebKit、SafariServices、CloudKit… 要用就改這份清單，走計分規則 PR）；
   ② 會連網的型別、函式一律不准（字串裡的也算，擋用名字反射）；③ contentsOf 只准小工具讀 App Group 的那一處；④ URL 只准小工具的 openURL 那一處，
   不准別的 URL 建構；⑤ 字串裡的「://」只准 App 自己的網址格式；⑥ SPM 清單（Package.swift）的網址只准 Capacitor 官方套件 */
const bad0 = bad;   /* W113：區塊裡另有同名的 bad，swiftCode 的斷詞錯誤記在外層這一個 */
{
  const SKIP = ["native/ios/XQBridgeViewController.swift", "ios/App/App/XQBridgeViewController.swift", "native/ios/XQLoopbackServer.swift", "ios/App/App/XQLoopbackServer.swift"];
  const IMP_OK = ["Foundation", "UIKit", "SwiftUI", "WidgetKit", "AVFoundation", "GameKit", "Capacitor"];
  const PKG = "ios/App/CapApp-SPM/Package.swift", hits = {}, hit = (k, m) => { (hits[k] || (hits[k] = [])).push(m) };
  const NETW = /\b(?:NS)?URL(?:Session|Request|Connection|Protocol|Download|Cache|Components)\w*|\bMutableURLRequest\b|\bNS(?:Mutable)?URL\b|\bNW[A-Z]\w*|\bNetService\w*|\bCF(?:Stream|Socket|HTTP|ReadStream|WriteStream|Network|FTP|Host|NetService|URL)\w*|\b(?:NS)?(?:Input|Output)Stream\b|\bStream\b|\bgetStreams\w*|\bgetaddrinfo\b|\bgethostbyname\w*|\bsocket\b|\bsendto\b|\bsendmsg\b|\bcurl\w*|\bWK[A-Z]\w*|\bUIWebView\b|\bSFSafari\w*|\bASWebAuthentication\w*|\bJSContext\b|\bAV(?!Speech|AudioSession\b|Foundation\b)[A-Z]\w*|\bAsyncImage\b|\b(?:NS)?XMLParser\b|\bCK[A-Z]\w*|\bNSUbiquitous\w*|\bMC(?:Session|Nearby|Peer)\w*|\bWCSession\b|\bUIPasteboard\b|\bNSItemProvider\b|\bdlopen\b|\bposix_spawn\w*|\bCAPHttp\w*|\bHttpRequestHandler\w*|\bCapacitorHttp\w*|\bCapacitorUrlRequest\w*|\bNSDataAsset\b|\bMX[A-Z]\w*|\b(?:NS)?(?:Mutable)?AttributedString\b|\bNSDataDetector\b|\bNSTextCheckingResult\b|\bwebpageURL\b/;
  for (const x of swiftDeep()) {
    if (SKIP.includes(x.f) || x.link) continue;
    if (x.f === PKG) {
      /* 第二輪審查 A-5：原本只認有 :// 的網址，拆開拼、git@ 寫法都放行。改成每一行都要是 cap sync 產生的那幾種寫法（要加別的套件就改這份清單） */
      const PK_LINE = [/^let package = Package\($/, /^import PackageDescription$/, /^name: "CapApp-SPM",$/, /^platforms: \[\.iOS\(\.v\d+\)\],$/, /^(?:products|dependencies|targets): \[$/, /^\.(?:library|target)\($/, /^targets: \["CapApp-SPM"\]\)$/,
        /^\.package\(url: "https:\/\/github\.com\/ionic-team\/capacitor-swift-pm\.git", exact: "\d+\.\d+\.\d+"\),?$/, /^\.package\(name: "Capacitor\w*", path: "(?:\.\.\/){3}node_modules\/@capacitor\/[a-z-]+"\),?$/, /^\.product\(name: "\w+", package: "[\w-]+"\),?$/, /^[\])]+,?$/];
      for (const l of x.c.split("\n").map((y) => y.trim()).filter(Boolean)) if (!PK_LINE.some((re) => re.test(l))) hit("pkg", x.f + "：只准 cap sync 產生的寫法（" + l.slice(0, 50) + "）");
      continue;
    }
    for (const l of x.c.split("\n")) if (/\bimport\b/.test(l) && !new RegExp("^\\s*import (?:" + (RVF.includes(x.f) ? IMP_OK.concat("StoreKit") : AUF.includes(x.f) ? IMP_OK.concat("AuthenticationServices") : IMP_OK).join("|") + ")\\s*$").test(l)) hit("imp", x.f + "：import 只准 " + IMP_OK.join("、") + "（" + l.trim().slice(0, 40) + "）");
    const m = NETW.exec(x.c); if (m) hit("netw", x.f + "：不准用 " + m[0]);
    const wg = x.f === "native/ios-widget/XQTodayWidget.swift" || x.f === "ios/App/XQTodayWidget/XQTodayWidget.swift";
    const co = x.c.replace(wg ? "Data(contentsOf: box.appendingPathComponent(XQWidgetConfig.dataFile))" : "\u0000", "");
    if (/\bcontentsOf\b|\bcontentsOfURL\b|\bcontents\s*\(\s*of\b/.test(co)) hit("cof", x.f + "：contentsOf 只准小工具讀 App Group 那一處");
    /* 第二輪審查 A-2：typealias UU = URL、decode([URL].self)、Optional<URL>.self、Decodable 欄位都能不寫 URL( 就拿到 URL。改成 URL 這個字只准出現在白名單的那幾行；
       不准 typealias、type(of:)、.url(…)（UserDefaults.url(forKey:) 能從字串變 URL） */
    const ur = x.c.replace(wg ? "static let openURL = URL(string: \"xqqianqiu://canju\")" : "\u0000", "");
    const URL_OK = wg ? ["static let openURL = URL(string: \"xqqianqiu://canju\")", "static func container() -> URL? {"] : /\/XQWidgetDataPlugin\.swift$/.test(x.f) ? ["static func safeAsset(root: URL, rel: String) -> URL? {"] : [];
    const ul = x.c.split("\n").map((y) => y.trim()).filter((y) => /\bURL\b/.test(y)), seenU = new Set();
    for (const l of ul) { if (!URL_OK.includes(l) || seenU.has(l)) hit("urlw", x.f + "：URL 這個字只准在白名單的那幾行（" + l.slice(0, 40) + "）"); seenU.add(l) }
    if (/\btypealias\b|\btype\s*\(\s*of\b|\.\s*url\s*\(|\.\s*init\s*\(\s*(?:string|fileURLWithPath|filePath|dataRepresentation|resolvingBookmarkData)\s*:/.test(x.c)) hit("alias", x.f + "：不准 typealias、type(of:)、.url(…)、.init(string:…)");
    /* 第二輪審查 A-4：唯一准讀檔的那一處，來源也要鎖住：小工具的 XQWidgetConfig、XQTodayStore 兩個本體（連字串）鎖雜湊，而且不准另外宣告會蓋掉系統型別的名字 */
    if (wg) { const bp = (sig) => { const b = body(x.c, sig); return count(x.c, sig) === 1 && b != null ? sha(b.replace(/\s+/g, " ")).slice(0, 16) : "" };
      if (bp("enum XQWidgetConfig {") !== "500424a65b8cae89" || bp("enum XQTodayStore {") !== "e7722b2f5db92db3") hit("wpin", x.f + "：XQWidgetConfig、XQTodayStore 本體跟鎖住的不一樣（改了要在計分規則 PR 裡更新）") }
    if (/\b(?:struct|class|enum|protocol|actor|associatedtype|func|var|let)\s+(?:Data|FileManager|JSONDecoder|UIImage|String|URL|XQTodayStore\s*=|XQWidgetConfig\s*=)\b/.test(x.c)) hit("shadow", x.f + "：不准宣告跟系統型別同名的東西");
    if (/:\/\//.test(ur) || /"(?:https?|ftps?|wss?|data|tel|mailto|sms|itms\w*)\s*:/i.test(ur)) hit("surl", x.f + "：字串裡有網址");
    if (/\.\s*open\b|\bopenURL\s*\(|\\\s*\.\s*openURL\b|\bLink\s*\(|\bShareLink\b|\bUIActivityViewController\b/.test(x.c)) hit("open", x.f + "：不准開別的網址或分享");
  }
  /* 第三輪審查：泛型推論、不帶標籤的 Data.init、class_replaceMethod、.init(data:)、.open 方法參照…黑名單補不完。改成外掛、小工具、代理檔的程式碼整份鎖雜湊
     （去註解、字串內容清空、每行去頭尾空白、空行不算；內插裡的程式照算），同名的每一份（native/、ios/App/App、ios/App/XQTodayWidget）都比；
     要改這幾份，就在計分規則 PR 裡一起更新。pbxproj 只准登記已知檔名；CapApp-SPM 另外限定檔案（見下）；上面的黑名單照留，管還沒列進清單的新檔 */
  const CODE_PINS = { "XQSpeechPlugin.swift": "46c878a008eca7a4", "XQGameCenterPlugin.swift": "5f9186e6b21efc15", "XQWidgetDataPlugin.swift": "63d069aeb0c69b14", "XQTodayWidget.swift": "01baefbc7cd79054", "AppDelegate.swift": "57f55f9dbe91612c", "SceneDelegate.swift": "c406c06fe21ab38d", "CapApp-SPM.swift": "6a2389b9054a6089" };
  CODE_PINS["XQReviewPlugin.swift"] = "16b5ed60fcf3aa3a";   /* W347（兩份都要在、不准放別處，照下面 PLACE、找不到的規則） */
  CODE_PINS["XQAuthPlugin.swift"] = "3ef33219c5bbfd79";   /* W261（兩份都要在、不准放別處，照下面 PLACE、找不到的規則） */
  /* 第七輪審查：檔名要綁資料夾——XQBridgeViewController.swift 改從 XQTodayWidget 登記，就繞過畫面鎖和 CODE_PINS。已知檔名只准放在這幾個完整路徑，別處同名一律違規 */
  const PLACE = (bn) => bn === "CapApp-SPM.swift" ? ["ios/App/CapApp-SPM/Sources/CapApp-SPM/CapApp-SPM.swift"] : bn === "XQTodayWidget.swift" ? ["native/ios-widget/" + bn, "ios/App/XQTodayWidget/" + bn] : ["AppDelegate.swift", "SceneDelegate.swift"].includes(bn) ? ["ios/App/App/" + bn] : ["native/ios/" + bn, "ios/App/App/" + bn];
  for (const x of swiftDeep()) { const bn = path.basename(x.f); if ((bn in CODE_PINS || SKIP.some((y) => path.basename(y) === bn)) && !PLACE(bn).includes(x.f)) hit("place", x.f + "：這個檔名不准放在這裡") }
  /* 12/12 開發者「盤查簡體支援是否 100%」兩步換鎖的第 1 步：小工具在簡體模式要把固定字（今日茶單、打開 App…、連續 N 天）換成簡體，要改 XQTodayWidget.swift。
     check-native 在 guard-base 守門清單裡，同一支 PR 又改 Swift 又改鎖，換回 main 版就紅，所以先多認一個「下一版」的雜湊（只有這一個檔、只有這一個值）；
     第 2 步的 PR 改 Swift、把 CODE_PINS 換成這個值，並刪掉這一段。值是第 2 步 Swift 照下面同一套算法（去註解、字串清空、每行去空白）算出來的 */
  const CODE_PINS_NEXT = { "XQTodayWidget.swift": "4666023c3286d8c6" };
  const seenPin = new Set();
  for (const x of swiftDeep()) {
    const bn = path.basename(x.f); if (SKIP.includes(x.f) || x.link || !(bn in CODE_PINS)) continue;
    seenPin.add(bn); const n0 = bad0.length, c = swiftCode(rd(path.join(HERE, x.f)), bn); bad0.length = n0;
    const h0 = sha(c.split("\n").map((l) => l.trim().replace(/[ \t]+/g, " ")).filter(Boolean).join("\n")).slice(0, 16);
    const h = Object.prototype.hasOwnProperty.call(CODE_PINS_NEXT, bn) && h0 === CODE_PINS_NEXT[bn] ? CODE_PINS[bn] : h0;   /* 下一版雜湊視同現行鎖（第 2 步刪） */
    if (h !== CODE_PINS[bn]) hit("pins", x.f + "：程式碼跟鎖住的不一樣（改了要在計分規則 PR 裡更新 CODE_PINS）");
  }
  for (const bn of Object.keys(CODE_PINS)) if (!seenPin.has(bn)) hit("pins", bn + " 找不到");
  /* 第四輪審查：SwiftPM 會把 CapApp-SPM/Sources 底下所有程式檔編進 App（不經過 pbxproj），放一個新檔就能用 Capacitor 自帶的 HttpRequestHandler 連網，或用同名 @objc 類別冒充外掛。
     所以 CapApp-SPM 底下的程式檔只准這兩份（.build、.swiftpm 不算） */
  const SPM_OK = ["ios/App/CapApp-SPM/Package.swift", "ios/App/CapApp-SPM/Sources/CapApp-SPM/CapApp-SPM.swift"], SPM_CODE = /\.(?:swift|m|mm|c|cc|cpp|cxx|h|hpp|s|S|metal|modulemap|xcframework|a)$/i;
  const spmWalk = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name), rel = path.relative(HERE, q).split(path.sep).join("/");
    if (/^\.(?:build|swiftpm)$/.test(e.name)) continue; if (e.isSymbolicLink()) { hit("spm", rel + "：CapApp-SPM 不准放符號連結"); continue }
    if (e.isDirectory() && !/\.xcframework$/i.test(e.name)) { spmWalk(q); continue } if (SPM_CODE.test(e.name) && !SPM_OK.includes(rel)) hit("spm", rel + "：CapApp-SPM 只准 Package.swift 和 CapApp-SPM.swift 兩份程式檔") } };
  spmWalk(path.join(HERE, "ios", "App", "CapApp-SPM"));
  /* 第五、六輪審查：pbxproj 的群組 path 可以把「白名單檔名」的檔指到 ../../../src、build、node_modules，上面的掃描全看不到；用正規式讀，名字放一個 } 又騙得過。
     改用 pbxParse 讀成物件：群組只准不帶 path、或 path 是 App／XQTodayWidget，sourceTree 只准 <group>；projectDirPath 要空、不准同步資料夾群組；
     Sources 建置階段的每一個檔（Swift 或不是）都要是已知檔名、單純檔名、實際落在 ios/App/App 或 ios/App/XQTodayWidget；沒進 Sources 但看起來是 Swift 的參照也一樣查 */
  { const pf = path.join(HERE, "ios", "App", "App.xcodeproj", "project.pbxproj"); let P = null; try { P = pbxParse(rd(pf)) } catch (e) { hit("pbx", "project.pbxproj 看不懂：" + e.message) }
    if (P) {
      const SRC_OK = ["AppDelegate.swift", "SceneDelegate.swift", "XQBridgeViewController.swift", "XQLoopbackServer.swift", "XQSpeechPlugin.swift", "XQGameCenterPlugin.swift", "XQWidgetDataPlugin.swift", "XQTodayWidget.swift"];
      SRC_OK.push("XQReviewPlugin.swift");   /* W347 */
      SRC_OK.push("XQAuthPlugin.swift");   /* W261 */
      const O = P.objects || {}, GRP = ["PBXGroup", "PBXVariantGroup", "XCVersionGroup"], up = {}, str = (v) => typeof v === "string" ? v : "";
      for (const [id, o] of Object.entries(O)) if (o && Array.isArray(o.children)) for (const c of o.children) { if (c in up) hit("pbx", "project.pbxproj 的 " + c + " 掛在兩個群組底下"); up[c] = id }
      const proj = O[str(P.rootObject)] || {}; if (proj.isa !== "PBXProject" || str(proj.projectDirPath) !== "" || str(proj.projectRoot) !== "") hit("pbx", "project.pbxproj 的 projectDirPath、projectRoot 要空");
      for (const [id, o] of Object.entries(O)) { if (!o || typeof o.isa !== "string") { hit("pbx", "project.pbxproj 有沒有 isa 的物件 " + id); continue }
        if (/^PBXFileSystem/.test(o.isa)) hit("pbx", "project.pbxproj 不准用同步資料夾群組");
        if (GRP.includes(o.isa)) { if (str(o.sourceTree) !== "<group>") hit("pbx", "project.pbxproj 的群組 sourceTree 只准 <group>（" + id + "）"); if ("path" in o && !["App", "XQTodayWidget"].includes(o.path)) hit("pbx", "project.pbxproj 的群組不准有這個路徑（" + str(o.path).slice(0, 50) + "）") } }
      const dirOf = (id) => { const seg = []; let g = up[id], n = 0; while (g && n++ < 50) { const o = O[g] || {}; if ("path" in o) seg.unshift(str(o.path)); g = up[g] } return g ? "?" : seg.join("/") };
      const okFile = (id, why) => { const o = O[id]; if (!o || o.isa !== "PBXFileReference") { hit("pbx", "project.pbxproj " + why + "的檔不是一般檔案參照（" + id + "）"); return }
        const fp = str(o.path), d = dirOf(id); if (!SRC_OK.includes(fp) || str(o.sourceTree) !== "<group>" || ("name" in o && o.name !== fp) || "explicitFileType" in o || o.lastKnownFileType !== "sourcecode.swift" || d !== (fp === "XQTodayWidget.swift" ? "XQTodayWidget" : "App") || !(id in up))
          hit("pbx", "project.pbxproj " + why + "只准已知的 Swift 檔、放在 App 或 XQTodayWidget（" + d + "/" + fp.slice(0, 50) + "）"); };
      for (const o of Object.values(O)) if (o && o.isa === "PBXSourcesBuildPhase") { if (!Array.isArray(o.files)) { hit("pbx", "project.pbxproj 的 Sources 看不懂"); continue }
        for (const bf of o.files) { const b = O[bf]; if (!b || b.isa !== "PBXBuildFile" || typeof b.fileRef !== "string" || "productRef" in b) { hit("pbx", "project.pbxproj 的 Sources 有看不懂的項目（" + bf + "）"); continue } okFile(b.fileRef, "Sources ") } }
      for (const [id, o] of Object.entries(O)) if (o && o.isa === "PBXFileReference" && (/\.swift$/i.test(str(o.path)) || /\.swift$/i.test(str(o.name)) || /swift/i.test(str(o.lastKnownFileType) + str(o.explicitFileType)))) okFile(id, "Swift 參照 ");
    }
  }
  /* W113 拆訊息：規則一字不改，只把每條子規則分開回報，金絲雀的壞樣本才能對到自己那一條 */
  const W113_ITEMS = [["imp", "import 只准白名單的框架"], ["netw", "沒有連網的型別、函式（字串裡的也算）"], ["cof", "contentsOf 只准小工具讀 App Group 那一處"], ["urlw", "URL 這個字只准在白名單的那幾行"], ["alias", "不准 typealias、type(of:)、.url(…)、.init(string:…)"], ["wpin", "小工具 XQWidgetConfig、XQTodayStore 本體跟鎖住的一樣"], ["shadow", "不准宣告跟系統型別同名的東西"], ["surl", "字串裡沒有網址"], ["open", "不開別的網址、不分享"], ["place", "已知檔名只放在規定的路徑"], ["pins", "外掛、小工具、代理檔的程式碼整份跟鎖住的一樣"], ["spm", "CapApp-SPM 只有兩份程式檔"], ["pkg", "Package.swift 只有 cap sync 產生的寫法"], ["pbx", "project.pbxproj 的群組、Sources 只准已知的檔"]];
  for (const k of Object.keys(hits)) if (!W113_ITEMS.some((t) => t[0] === k)) hit("pbx", "沒有歸類的訊息 " + k);
  for (const [k, t] of W113_ITEMS) check(!hits[k], "外掛、小工具不連網：" + t + "（W113）" + (hits[k] ? "：" + hits[k].slice(0, 4).join("、") : ""));
}
/* W112 #312 第十五輪審查（Windows Claude 1，新代理人）：最近四輪的繞法都是把「准 N 次」的名額挪去同一份檔的別處用
   （texts 的 load、showCover 的 addTarget、case error 的 XQLoopbackServer.Outcome…）。名額只數次數先天擋不住挪位置，
   所以兩份畫面檔的程式碼整份鎖雜湊：去掉註解、字串內容清空（內插 \(…) 裡的程式仍算）、每行去頭尾空白、空行不算，程式碼改一個字都要在計分規則 PR 裡一起更新這個值。
   字串內容不鎖在這裡：既有測試會改畫面文字；影響載入的字串已經由 loadVerifiedPage、unloadPage、rememberLanguage、capacitorDidLoad、showCover 的本體鎖（連字串）和危險字清單管
   上面那些逐條檢查照留，用來說清楚改壞的是哪一種 */
{
  const VC_PIN = "7cf1d77e62b8422f", VCF = ["native/ios/XQBridgeViewController.swift", "ios/App/App/XQBridgeViewController.swift"];
  const vcNorm = (c) => c.split("\n").map((l) => l.trim().replace(/[ \t]+/g, " ")).filter(Boolean).join("\n");
  const vcBad = VCF.filter((f) => { const x = swiftDeep().find((y) => y.f === f); if (!x || x.link) return true; const n0 = bad.length, c = swiftCode(rd(path.join(HERE, f)), path.basename(f)); bad.length = n0; return sha(vcNorm(c)).slice(0, 16) !== VC_PIN });
  check(vcBad.length === 0, "兩份畫面檔的程式碼整份跟鎖住的一樣（註解、縮排、字串內容不算；W112 第十五輪：名額挪不動）" + (vcBad.length ? "：" + vcBad.join("、") + "。如果是刻意改畫面檔，要在計分規則 PR 裡一起更新 VC_PIN" : ""));
}
/* W114（#167，#150 第四輪複審）：issue 列的繞法 #312 之後，XQFlag 成員遮蔽（func／var XQFlag）、takeAnswer、handleWhoami、origin、verifySession 改壞仍放行；這支補這些。
   還沒擋的（在別的檔遮蔽系統型別、宣告運算子多載等）併 W267 宣告白名單。
   跟畫面檔一樣，兩份伺服器檔整份鎖雜湊：去註解、字串保留（路徑、網址都是字串）、每行去頭尾空白、空行不算（字串裡的空白照原樣算）。要改伺服器檔，就在計分規則 PR 裡一起更新 SRV_PIN。
   上面那些逐條檢查照留，用來說清楚改壞的是哪一種；另外 XQFlag 這個字只准出現在伺服器檔（擋檔案層的同名函式、變數） */
{
  const SRV_PIN = "f0f38920d3f78bec", SF = ["native/ios/XQLoopbackServer.swift", "ios/App/App/XQLoopbackServer.swift"];
  /* 埠號那一個數字不算進雜湊：埠號另有「埠號還是 47821」管，W221 的既有測試靠它驗原地金絲雀 */
  const norm = (c) => c.replace(/(static let port: UInt16 = )\d+/, "$1PORT").split("\n").map((l) => l.trim()).filter(Boolean).join("\n");
  /* #348 審查轉來：含換行的區塊註解會被當成一個空白，雜湊不變、Swift 卻當換行，所以伺服器檔原文不准有區塊註解（現在 0 處） */
  const sBad = SF.filter((f) => { const x = swiftDeep().find((y) => y.f === f); return !x || x.link || /\/\*/.test(rd(path.join(HERE, f))) || sha(norm(x.c)).slice(0, 16) !== SRV_PIN });
  check(sBad.length === 0, "兩份伺服器檔整份跟鎖住的一樣（註解、縮排不算；W114）" + (sBad.length ? "：" + sBad.join("、") + "。如果是刻意改伺服器檔，要在計分規則 PR 裡一起更新 SRV_PIN" : ""));
  const fl = swiftDeep().filter((x) => !SF.includes(x.f) && /\bXQFlag\b/.test(x.c)).map((x) => x.f);
  check(fl.length === 0, "XQFlag 這個字只出現在伺服器檔（W114）" + (fl.length ? "：" + fl.join("、") : ""));
}
/* W114 第二步（#348 審查轉來，swiftc 實測成立）：別的檔宣告 struct SystemRandomNumberGenerator 就蓋掉系統的，伺服器檔的考題亂數變固定值；頂層 func ..< 也會被選中。
   已知檔都整份鎖、pbxproj 和 CapApp-SPM 只准已知檔，所以只剩沒登記的新檔；這裡補一道：伺服器檔、畫面檔、已鎖的檔以外的任何 Swift，
   都不准宣告、typealias 伺服器檔用到的系統型別名，不准出現 extension，也不准宣告運算子。
   伺服器檔沒寫出名字、實際依賴的型別和協定也列進去（#349 審查③，swiftc 實測：extension FixedWidthInteger 改寫 random(in:using:) 讓考題亂數變固定值、extension IPv4Address 改寫 rawValue 讓本機位址判斷永遠成立）。
   這份是手列的，不保證列全；列不全的由下面 W267 A（沒鎖住的檔不准有任何程式）擋 */
{
  /* #349 審查①：豁免要看完整路徑，不能只看檔名（叫 Package.swift 的檔放在 ios/App/App 也免查） */
  const LOCKED = ["XQSpeechPlugin.swift", "XQGameCenterPlugin.swift", "XQWidgetDataPlugin.swift", "XQLoopbackServer.swift", "XQBridgeViewController.swift"].flatMap((n) => ["native/ios/" + n, "ios/App/App/" + n])
    .concat("native/ios-widget/XQTodayWidget.swift", "ios/App/XQTodayWidget/XQTodayWidget.swift", "ios/App/App/AppDelegate.swift", "ios/App/App/SceneDelegate.swift", "ios/App/CapApp-SPM/Sources/CapApp-SPM/CapApp-SPM.swift", "ios/App/CapApp-SPM/Package.swift");
  LOCKED.push(...RVF);   /* W347：整份由 CODE_PINS、RV_PIN 鎖 */
  LOCKED.push(...AUF);   /* W261：整份由 CODE_PINS、AU_PIN 鎖 */
  const own = new Set([...srvCode.matchAll(/\b(?:class|struct|enum|actor|protocol|typealias)\s+(\w+)/g)].map((m) => m[1]));
  const used = [...new Set(["Dictionary", "Array", "Set", "Optional", "Sequence", "Collection", "Comparable", "Equatable", "Hashable", "RandomNumberGenerator", "Int", "Bool", "Result", "Range", "ClosedRange", "String", "Character", "IPv4Address", "IPv6Address", "FixedWidthInteger", "BinaryInteger", "UnsignedInteger", "SignedInteger", "Numeric", "AdditiveArithmetic", "Strideable", "StringProtocol", "Substring", "DefaultStringInterpolation", "CharacterSet", "DispatchTime", "DispatchTimeoutResult", "POSIXErrorCode", "BidirectionalCollection", "RangeExpression", "LosslessStringConvertible", "CUnsignedChar", "CUnsignedShort", "uint8_t", "in_port_t", "UTF8", "CodeUnit", "IntegerLiteralType", "StringLiteralType", "BooleanLiteralType", "URLResponse", "RangeReplaceableCollection", "RandomAccessCollection", "MutableCollection", "DataProtocol", "ContiguousBytes", "Double", "DispatchQoS", "ArraySlice", "Slice", "IteratorProtocol", "CustomStringConvertible", "StringInterpolationProtocol", "ExpressibleByIntegerLiteral", "ExpressibleByStringLiteral", "ExpressibleByArrayLiteral", "ExpressibleByBooleanLiteral", "RawRepresentable", "NSObject", "NSObjectProtocol", "NSString"].concat(srvCode.match(/\b[A-Z][A-Za-z0-9]+\b/g) || []))].filter((n) => !own.has(n)), U = used.length ? "(?:" + used.join("|") + ")" : "(?!)";
  const declRe = new RegExp("\\b(?:class|struct|enum|actor|protocol|associatedtype|typealias|extension|func|var|let|case)\\s+(?:\\w+\\s*\\.\\s*)*" + U + "\\b"), opRe = /\bfunc\s*(?![\w`$(])[^\s\w]|\b(?:infix|prefix|postfix)\s+(?:func|operator)\b|\boperator\s+[^\s\w]/;
  /* #349 審查②：let／var 一次宣告多個名字（let a = 0, Date = 1）、tuple 解構（let (z, Date) = …，也可以接在逗號後面）。tuple 找到配對的括號，裡面出現任何一個名字就算 */
  const nameRe = new RegExp("\\b" + U + "\\b"), multiRe = new RegExp(",\\s*`?" + U + "`?\\s*(?::|=(?!=))");
  const tupleHit = (c) => { for (const m of c.matchAll(/(?:\b(?:let|var)|,)\s*\(/g)) { let k = m.index + m[0].length, d = 1; const a = k; for (; k < c.length && d; k++) d += c[k] === "(" ? 1 : c[k] === ")" ? -1 : 0; if (/^\s*(?::|=(?!=))/.test(c.slice(k)) && nameRe.test(c.slice(a, k))) return c.slice(m.index, k) } return null };
  /* #349 第二輪審查：系統的別名列不完（CUnsignedChar、UTF8.CodeUnit、Swift::UInt8、u_char…，swiftc 實測前三種都能讓亂數變固定值），
     試過「只准 extension 同一檔自己宣告的型別」，字串或正規式裡寫 struct u_char 就騙過，所以沒鎖住的檔一律不准出現 extension 這個字（現在沒有這種檔；要用就走計分規則 PR）。
     唯一放行 extension XQLoopbackServer {}：大括號裡是空的、沒有協定，什麼都加不進去；#293 的既有測試拿它當無害樣本 */
  const declHit = (c) => { const m = declRe.exec(c) || opRe.exec(c) || multiRe.exec(c) || /\bextension\b[^\n]{0,30}/.exec(c.replace(/\bextension\s+XQLoopbackServer\s*\{\s*\}/g, " ")); return m ? m[0] : tupleHit(c) };
  const bad2 = swiftDeep().filter((x) => !LOCKED.includes(x.f) && !x.link).map((x) => [x.f, declHit(x.c)]).filter((y) => y[1]).map((y) => y[0] + "：" + y[1].slice(0, 40));
  check(used.length > 10 && bad2.length === 0, "沒鎖住的 Swift 不准宣告伺服器檔用到的系統型別、不准 extension、不准宣告運算子（W114 第二步）" + (bad2.length ? "：" + bad2.slice(0, 3).join("、") : ""));
  /* W267 A（白名單根本解）：前面每輪都是再列一種壞寫法、每輪都找到新的（@c(swift_stdlib_random) 開 -O 能讓亂數全 0、小寫頂層函式、反射…）。
     改成沒鎖住的 Swift 檔看原文逐行：只准空行、整行 // 註解、空的 extension XQLoopbackServer {}（#293 既有測試的無害樣本），也就是什麼程式都不能有。
     看原文不看去註解的結果，註解騙法沒有用；不准控制字元（Tab 除外）、\u0085、\u2028、\u2029、BOM。要加新的 Swift 檔就登記到上面的 LOCKED 和雜湊鎖，走計分規則 PR。上面那條名單留著當第二層 */
  const plain = (f) => rd(path.join(HERE, f)).replace(/\r\n/g, "\n").split("\n").every((l) => !/[\u0000-\u0008\u000a-\u001f\u007f\u0085\u2028\u2029\ufeff]/.test(l) && /^[ \t]*(?:\/\/.*|extension XQLoopbackServer \{ ?\}[ \t]*)?$/.test(l));
  const bad3 = swiftDeep().filter((x) => !LOCKED.includes(x.f) && !x.link && !plain(x.f)).map((x) => x.f);
  check(bad3.length === 0, "沒鎖住的 Swift 檔不准有任何程式（W267 A）" + (bad3.length ? "：" + bad3.slice(0, 3).join("、") : ""));
}
/* W246／W114（12/2）：上面的 swiftDeep 會略過叫 node_modules、Pods、build、DerivedData、.build 的資料夾，放在裡面的 Swift 上面每一條都看不到
   （native/ios/build/X.swift、ios/App/App/DerivedData/X.swift 有程式也放行）。現在 Xcode 只編 pbxproj 登記的檔、pbxproj 整份鎖，放進去不會被編，
   但跟「多一支 Swift 就紅」不符。ios/、native/ 底下這幾種資料夾（含更深層）裡出現 .swift（副檔名不分大小寫）就紅；
   只放行 ios/App/CapApp-SPM/.build（SwiftPM 解析套件的暫存）。資料夾連結不跟進去，由上面的連結規則管 */
{
  const hid = [], walkH = (d, inSkip) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name), rel = path.relative(HERE, q).split(path.sep).join("/");
    if (rel === "ios/App/CapApp-SPM/.build") continue;
    const sk = inSkip || /^(node_modules|Pods|build|DerivedData|\.build)$/.test(e.name);
    if (e.isDirectory() && !e.isSymbolicLink()) walkH(q, sk); else if (sk && /\.swift$/i.test(e.name)) hid.push(rel) } };
  walkH(path.join(HERE, "ios"), false); walkH(path.join(HERE, "native"), false);
  check(hid.length === 0, "略過的資料夾（build、Pods、DerivedData、node_modules、.build）裡不准有 Swift（W246）" + (hid.length ? "：" + hid.slice(0, 3).join("、") : ""));
}
/* W267 B：project.pbxproj、Package.swift、Package.resolved 整份鎖。上面逐條查群組、Sources、Swift 設定的照留；這條管還沒想到的（建置腳本、建置規則、Frameworks、同步群組、遠端套件…）。
   project.pbxproj 只放行三種值：建置號（數字）、版號（1.0、1.0.1 這種）、專案層的開發團隊（空字串或 10 碼）；只接受兩份內容：現在這份、install-native.js --gc-widget 裝完那份（加的 id 是固定推出來的）。
   小工具目標（add-widget-target.rb，id 是亂數）真的要進倉庫時，走計分規則 PR 一起更新。換了專案檔、套件，走計分規則 PR 把下面印出來的雜湊填進去 */
{
  const PBX_FULL = ["21b87337cc1c4ef1", "4060d6a03742a408", "2523843fe8ed958a", "aba1a0b3beb7066c"], PKG_FULL = "a7ae546ecaf94a29", RES_FULL = "18ee47d01e7d5755", pj = path.join(HERE, "ios", "App", "App.xcodeproj"), pf = path.join(pj, "project.pbxproj"), kf = path.join(HERE, "ios", "App", "CapApp-SPM", "Package.swift"), rf = path.join(pj, "project.xcworkspace", "xcshareddata", "swiftpm", "Package.resolved");
  /* 12/12 兩步換鎖第 1 步：PBX_FULL 第 3、4 個值＝第 2 步加 zh-Hans.lproj/InfoPlist.strings（簡體權限說明：檔案參照、變體群組、knownRegions 各一行）後的整份雜湊：第 3 個是原樣、第 4 個是再跑 install-native --gc-widget 後（對應舊值 4060d6…）；第 2 步把舊的兩個值拿掉 */
  const pn = fs.existsSync(pf) ? rd(pf).replace(/(CURRENT_PROJECT_VERSION = )\d+;/g, "$1<建置號>;").replace(/(MARKETING_VERSION = )\d+(?:\.\d+){1,2};/g, "$1<版號>;").replace(/(DEVELOPMENT_TEAM = )(?:""|[A-Z0-9]{10});/g, "$1<團隊>;") : "";
  const h16 = (t) => sha(t).slice(0, 16), of = (f) => fs.existsSync(f) ? h16(rd(f)) : "檔案不在", ph = h16(pn), kh = of(kf), rh = of(rf);
  check(PBX_FULL.includes(ph), "project.pbxproj 整份跟鎖住的一樣（只放行建置號、版號、開發團隊；W267 B）" + (PBX_FULL.includes(ph) ? "" : "：現在是 " + ph + "，刻意改要更新 PBX_FULL"));
  check(kh === PKG_FULL, "Package.swift 整份跟鎖住的一樣（W267 B）" + (kh === PKG_FULL ? "" : "：現在是 " + kh + "，刻意改要更新 PKG_FULL"));
  check(rh === RES_FULL, "Package.resolved 整份跟鎖住的一樣（W267 B）" + (rh === RES_FULL ? "" : "：現在是 " + rh + "，刻意改要更新 RES_FULL"));
  /* scheme 可以在建置前後跑腳本（PreActions／PostActions），現在一個都沒有（Xcode 自動產生的不存檔），所以不准有；不跟連結走、連結本身也算；網頁副本 public、建置產物 build／DerivedData、node_modules（第三方套件自帶 scheme）不看，但專案、工作區、CapApp-SPM 裡面的照看（#356 複審）。
     送審金絲雀的 --against 略過 xcuserdata，所以送審前要在建包專案直接跑一次 check-native */
  const scm = [], sw = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const q = path.join(d, e.name), rel = path.relative(HERE, q).split(path.sep).join("/");
    if (/\.xcscheme$/i.test(e.name) || (/\.xcodeproj$|\.xcworkspace$|^xcschemes$|^xcshareddata$|^xcuserdata$/i.test(e.name) && e.isSymbolicLink())) scm.push(rel); else if (e.isDirectory() && rel !== "ios/App/App/public" && (!/^(node_modules|build|DerivedData)$/.test(e.name) || /\.(?:xcodeproj|xcworkspace)(?:\/|$)|^ios\/App\/CapApp-SPM(?:\/|$)/i.test(rel))) sw(q) } };
  sw(path.join(HERE, "ios")); sw(path.join(HERE, "native"));
  check(scm.length === 0, "ios/、native/ 沒有 .xcscheme（scheme 能在建置前後跑腳本；W267 B）" + (scm.length ? "：" + scm.slice(0, 3).join("、") : ""));
}
/* W267 C：App.xcodeproj、CapApp-SPM 裡只准現有這幾種檔（.swift 由上面 W267 A 管；點開頭的資料夾 A 不看，所以 C 不放行），多一個都不准，連結也不准。
   實測（Xcode 27.2）：project.xcworkspace/xcshareddata/swiftpm/configuration/mirrors.json 會讓套件改從別的來源抓，WorkspaceSettings.xcsettings 會改建置設定，兩個都在建置前看不出來；
   命令列解析套件、讀設定不會自己多產生檔。xcuserdata 只准 Xcode 開過專案會留下的三種（介面狀態、scheme 清單、中斷點） */
{
  const pj = path.join(HERE, "ios", "App", "App.xcodeproj"), kd = path.join(HERE, "ios", "App", "CapApp-SPM");
  const OK = [
    /^App\.xcodeproj\/project\.pbxproj$/, /^App\.xcodeproj\/project\.xcworkspace\/xcshareddata\/IDEWorkspaceChecks\.plist$/, /^App\.xcodeproj\/project\.xcworkspace\/xcshareddata\/swiftpm\/Package\.resolved$/,
    /^App\.xcodeproj\/project\.xcworkspace\/xcuserdata\/[^/]+\.xcuserdatad\/UserInterfaceState\.xcuserstate$/,
    /^(?:App\.xcodeproj|App\.xcodeproj\/project\.xcworkspace|CapApp-SPM\/\.swiftpm\/xcode|CapApp-SPM\/\.swiftpm\/xcode\/package\.xcworkspace)\/xcuserdata\/[^/]+\.xcuserdatad\/(?:xcschemes\/xcschememanagement\.plist|xcdebugger\/Breakpoints_v2\.xcbkptlist)$/,
    /^CapApp-SPM\/(?:\.gitignore|Package\.swift|README\.md)$/, /(?:^|\/)\.DS_Store$/
  ];
  const odd = [], wk = (d, rel) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const r = rel + "/" + e.name;
    if (e.isDirectory()) wk(path.join(d, e.name), r); else if (!e.isFile() || !(OK.some((x) => x.test(r)) || (/^CapApp-SPM\/Sources\//.test(r) && !/(?:^|\/)\./.test(r) && /\.swift$/i.test(r)))) odd.push(r) } };
  /* ios/、ios/App/ 這兩層也不准別的專案、工作區、套件設定（.swiftpm 的 mirrors.json、Podfile、第二個 .xcodeproj…），比對不分大小寫 */
  for (const [d, rel] of [[path.join(HERE, "ios"), "ios"], [path.join(HERE, "ios", "App"), "ios/App"]]) { if (!fs.existsSync(d)) continue;
    for (const e of fs.readdirSync(d)) if (!(rel === "ios/App" && e === "App.xcodeproj") && /\.(?:xcodeproj|xcworkspace|xcconfig|xcsettings)$|^\.swiftpm$|^Package(?:@.*)?\.swift$|^Package\.resolved$|^Podfile/i.test(e) && !(rel === "ios" && e === "debug.xcconfig")) odd.push(rel + "/" + e) }
  for (const [d, rel] of [[pj, "App.xcodeproj"], [kd, "CapApp-SPM"]]) { if (fs.lstatSync(d, { throwIfNoEntry: false })?.isSymbolicLink()) odd.push(rel); else wk(d, rel) }
  check(odd.length === 0, "App.xcodeproj、CapApp-SPM 裡只有現有那幾種檔（套件鏡像、工作區設定會換掉建出來的東西；W267 C）" + (odd.length ? "：" + odd.slice(0, 3).join("、") : ""));
}
/* W112 #312 第三輪複審（iMac Claude 2 另開的新代理人找到）：再補正規式擋不完，改成白名單——
   ① 用 tuple 宣告同名屬性 private let (xqPad, XQLoopbackServer) = (…)，上面「只准宣告一次」那條認不出；
   ② Swift 檔放在 ios/App/Eq.swift（或 native/ 底下別的地方）、用 pbxproj 登記，上面 swiftAll 只看兩個資料夾，看不到。
   改成：(a) source/xiangqi-ios 底下 ios/、native/ 的 .swift 檔（不含 node_modules、Pods、build）只准是下面這份清單；
         (b) pbxproj 裡每一個 Swift 檔的參照（檔名 .swift 或型別 sourcecode.swift）都只准是 App 群組裡的已知檔名，sourceTree 是 <group>、路徑不帶斜線；
         (c) 所有已知 Swift 檔裡，XQLoopbackServer 這個字每次出現，只准是三種寫法：XQLoopbackServer.swift 裡的 final class XQLoopbackServer {、同一檔的 = XQLoopbackServer()，
             或後面接 .shared、.Outcome、.port、.host、.whoamiPath、.randomHex。其他寫法（tuple、typealias、.self、參數、變數）一律不准。
   要加新的 Swift 檔或新寫法，就要改這份清單，走計分規則 PR */
{
  const found = swiftDeep().map((x) => x.f);   /* (a) 多出來的 Swift 檔不禁止，但只能是空的、只有註解、或空的 extension XQLoopbackServer {}（W267 A；例如 BuildInfo.swift），而且全部納入上面幾條和下面 (c) 的檢查 */
  const links = swiftDeep().filter((x) => x.link).map((x) => x.f);
  check(links.length === 0, "ios/、native/ 底下沒有符號連結的 Swift 檔（W112 第三輪：連結指到哪裡就檢查不到）" + (links.length ? "：" + links.join("、") : ""));
  const PBX_OK = ["AppDelegate.swift", "SceneDelegate.swift", "XQBridgeViewController.swift", "XQLoopbackServer.swift", "XQSpeechPlugin.swift", "XQGameCenterPlugin.swift", "XQWidgetDataPlugin.swift", "XQTodayWidget.swift"];
  PBX_OK.push("XQReviewPlugin.swift");   /* W347 */
  PBX_OK.push("XQAuthPlugin.swift");   /* W261 */
  const pbxQ = path.join(HERE, "ios", "App", "App.xcodeproj", "project.pbxproj"), pbxT = fs.existsSync(pbxQ) ? rd(pbxQ) : "";
  const refs = (pbxT.match(/=\s*\{\s*isa\s*=\s*PBXFileReference;[^}]*\}/g) || []).filter((r) => /\.swift\b|sourcecode\.swift/i.test(r));
  const refBad = refs.filter((r) => { const pth = (r.match(/\bpath\s*=\s*("?)([^";]+)\1\s*;/) || [])[2] || "", nm = (r.match(/\bname\s*=\s*("?)([^";]+)\1\s*;/) || [])[2];
    return !PBX_OK.includes(pth) || (nm != null && nm !== pth) || !/sourceTree\s*=\s*"<group>"\s*;/.test(r) || /explicitFileType/.test(r) });
  check(pbxT !== "" && refs.length > 0 && refBad.length === 0, "pbxproj 裡的 Swift 檔參照都是 App 群組裡的已知檔名（sourceTree 是 <group>、路徑不帶斜線；W112 第三輪：擋用 SOURCE_ROOT 登記別的檔）" + (refBad.length ? "：" + refBad.map((r) => r.replace(/\s+/g, " ").slice(0, 80)).join("｜") : ""));
  const nameBad = [];
  const SRV_OK = ["ios/App/App/XQLoopbackServer.swift", "native/ios/XQLoopbackServer.swift"];
  for (const x of swiftDeep()) {
    const f = x.f, code = x.c, isSrv = SRV_OK.includes(f);
    for (const m of code.matchAll(/\bXQLoopbackServer\b/g)) {
      const before = code.slice(Math.max(0, m.index - 12), m.index), after = code.slice(m.index + 16);
      const ok = (isSrv && /\bfinal\s+class\s+$/.test(before) && /^\s*\{/.test(after)) || (isSrv && /=\s*$/.test(before) && /^\s*\(\s*\)/.test(after)) ||
        /^\s*\.\s*(?:shared|Outcome|port|host|whoamiPath|randomHex)\b/.test(after) ||
        (/\bextension\s+$/.test(before) && /^\s*\{\s*\}/.test(after));   /* W112 #312 第四輪審查：拿掉 extension XQLoopbackServer { 的放行，只剩大括號裡什麼都沒有的 extension XQLoopbackServer {}（加不了任何成員；#293 第五輪的既有測試用這個寫法）（extension 的成員型別能遮蔽 XQFlag）；#293 第五輪那支既有測試只比對金絲雀和直接跑一致，不靠這個放行 */
      if (!ok) nameBad.push(f + "：…" + (before + "XQLoopbackServer" + after.slice(0, 16)).replace(/\s+/g, " ") + "…");
    }
  }
  /* 第十五輪盤點名額：伺服器檔的「= XQLoopbackServer()」原本沒數次數，只准 static let shared 那一處 */
  for (const x of swiftDeep()) if (SRV_OK.includes(x.f) && ((x.c.match(/\bXQLoopbackServer\s*\(\s*\)/g) || []).length !== 1 || !/\bstatic let shared = XQLoopbackServer\(\)/.test(x.c))) nameBad.push(x.f + "：XQLoopbackServer() 只准 static let shared 那一處");
  check(nameBad.length === 0, "XQLoopbackServer 這個字只出現在已知的寫法（宣告、= XQLoopbackServer()、空的 extension XQLoopbackServer {}、後面接 .shared／.Outcome／.port／.host／.whoamiPath／.randomHex；W112 第三輪：擋 tuple、typealias 遮蔽）" + (nameBad.length ? "：" + nameBad.slice(0, 3).join("｜") : ""));
}
check(!/\.load\(URLRequest|loadFileURL|\.load\(\s*req/.test(vcCode), "畫面沒有其他直接載入網頁的地方");
check(!/\b0\.5\b/.test(vcCode), "沒有 0.5 秒的重跳");
check(!vcCode.includes("UIAlertController") && !vcCode.includes("showRetry"), "沒有一直重跳的提示視窗（UIAlertController／showRetry）");
check(vcCode.includes("retryDelays: [TimeInterval] = [1, 2, 4]"), "自動重試 1、2、4 秒");
check(/retryIndex < retryDelays\.count/.test(hd) && /phase = \.failed/.test(hd), "自動重試有上限，用完才顯示錯誤畫面");
const rt = body(vcCode, "@objc private func retryTapped()") || "";
check(rt.includes("retryIndex = retryDelays.count"), "手動「重試」只試一次，不會自己連跳");
/* #150 第三輪複審：body() 只取第一處。用 #if DEBUG／#else 放兩份 establishNow（release 那份不經過 verifyNow），上面的檢查只看得到 DEBUG 那份。
   照 PINS 的做法：body() 拿來檢查的函式，簽章在斷詞後的程式碼裡都要剛好一處，而且不在 #if 裡（前面的 #if、#endif 要配平） */
{
  /* #150 第四輪複審：逐字簽章計數會被「真的那份多打一個空格、同檔另放一個替身寫一模一樣的簽章」騙過（計數數到替身、body() 也取到替身）。
     改成在斷詞後的程式碼裡依名字計數：func <名字> 剛好一處（多打空格、換行也數得到），位置也照名字找，前面的 #if、#endif 要配平 */
  const BODY_NAMES = [[srvCode, "takeAnswer"], [srvCode, "handleWhoami"], [srvCode, "establishNow"], [srvCode, "startListening"],
    [vcCode, "viewDidLoad"], [vcCode, "loadVerifiedPage"], [vcCode, "handle"], [vcCode, "retryTapped"]];
  const bodyBad = [];
  for (const [code, n] of BODY_NAMES) {
    const re = new RegExp("\\bfunc\\s+" + n + "\\b", "g"), hits = [...code.matchAll(re)];
    if (hits.length !== 1) { bodyBad.push(n + "（要剛好一處，現在 " + hits.length + " 處）"); continue }
    const pre = code.slice(0, hits[0].index);
    if ((pre.match(/#if\b/g) || []).length !== (pre.match(/#endif\b/g) || []).length) bodyBad.push(n + "（不能放在 #if 裡）");
  }
  check(bodyBad.length === 0, "檢查用到的函式（establishNow、handleWhoami、takeAnswer、startListening、viewDidLoad、loadVerifiedPage、handle、retryTapped）都剛好一處、不在 #if 裡" + (bodyBad.length ? "：" + bodyBad.join("、") : ""));
}
check(vc.includes("另一個 App 占用了") && vc.includes("Another app is using"), "錯誤畫面中英文都有");
check(vc.includes("請關閉其他 App") && vc.includes("Close other apps"), "錯誤畫面有處理方式");
check(vcCode.includes("WKWebsiteDataTypeDiskCache") && !/WKWebsiteDataType(LocalStorage|IndexedDBDatabases)/.test(vcCode), "載入前只清 HTTP 快取，不動存檔");
check(vcCode.includes("UIApplication.willEnterForegroundNotification") && vcCode.includes("onBroken"), "回前景／監聽壞掉會重驗");
check(vc.includes("NSLog(\"[XQLoopback] 回前景重驗通過") && /if self\.phase == \.running \{ self\.foregroundRecheck = true \}/.test(vc), "回前景重驗通過時 console 印一行（11/17 iMac 建議，方便確認）");

/* 5. Capacitor 假設 */
const capP = path.join(HERE, "node_modules", "@capacitor", "ios", "Capacitor", "Capacitor", "CAPBridgeViewController.swift");
if (!fs.existsSync(capP)) warn.push("找不到 " + capP + "，沒辦法確認 Capacitor 的 viewDidLoad");
else {
  const cap = swiftCode(rd(capP), "CAPBridgeViewController.swift");
  const b = (body(cap, "override open func viewDidLoad()") || "").replace(/\s+/g, "");
  check(b === "super.viewDidLoad()loadWebView()", "Capacitor 的 viewDidLoad 只有 super.viewDidLoad()＋loadWebView()（不呼叫 super 是安全的）");
  check(/public final func loadWebView\(\)/.test(cap), "Capacitor 的 loadWebView() 子類別叫得到");
}

/* install-native.js 會複製這兩支 */
const instRaw = rd(path.join(__dirname, "install-native.js")), inst = rvInst(auInst(instRaw));
check(auInst(instRaw) !== "", "install-native.js 剛好一段登記 XQAuthPlugin.swift、一段 4b 建 entitlements（兩段合起來跟鎖住的一樣），其他地方不提（W261）");
/* W261：主 App 的 entitlements。ios/App/App/App.entitlements 是鎖住的那份（只有 applesignin），或跟 native/ios/App.entitlements 一樣（--gc-widget 蓋過去）；native/ios/App.entitlements 整份鎖（原本的 Game Center、App Group 加 applesignin） */
{
  const ef = path.join(HERE, "ios", "App", "App", "App.entitlements"), nf = path.join(HERE, "native", "ios", "App.entitlements");
  const e = fs.existsSync(ef) && !fs.lstatSync(ef).isSymbolicLink() ? rd(ef) : null, n = fs.existsSync(nf) ? rd(nf) : "";
  /* native 那份也整份鎖（原本的 Game Center、App Group 加 applesignin）：不然兩份一起偷加別的能力，e === n 就放行 */
  check(e != null && (sha(e).slice(0, 16) === "b2cff52cf90d8cc5" || e === n) && sha(n).slice(0, 16) === "7441b9a9a1086276", "主 App 的 entitlements 掛 Sign in with Apple：App.entitlements 是鎖住的那份或跟 native 那份一樣，native 那份整份跟鎖住的一樣（W261）");
}
check(inst !== "", "install-native.js 的 FILES 剛好一行複製、登記 XQReviewPlugin.swift（W347）");
check(inst.includes("\"XQLoopbackServer.swift\"") && inst.includes("\"XQBridgeViewController.swift\""), "install-native.js 會複製兩支 Swift");

/* 控制字元 */
for (const [f, s] of Object.entries(files)) {
  const m = s.match(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/);
  check(!m, f + " 沒有控制字元");
}

/* 7. 11/17 Game Center、今日茶單小工具（native/ios/XQGameCenterPlugin.swift、XQWidgetDataPlugin.swift、native/ios-widget/）
   11/18 起外掛由 XQBridgeViewController.swift 的 capacitorDidLoad() 註冊（NSClassFromString 找得到才註冊；npx cap sync 重寫 packageClassList 也不影響），install-native.js --gc-widget 只複製檔案 */
{
  const WSRC = path.join(HERE, "native", "ios-widget");
  const PLUG = [
    { file: "XQGameCenterPlugin.swift", cls: "XQGameCenterPlugin", js: "XQGameCenter" },
    { file: "XQWidgetDataPlugin.swift", cls: "XQWidgetDataPlugin", js: "XQWidgetData" },
  ];
  const GROUP = "group.com.raysonchen.xiangqiqianqiu.shared", SCHEME = "xqqianqiu";
  const WEB = path.join(HERE, "..", "xiangqi-db", "m", "07gc-native.js");
  const web = fs.existsSync(WEB) ? rd(WEB) : null;
  if (!web) warn.push("找不到 " + WEB + "，沒辦法比對網頁端呼叫的方法名稱");
  const pbxP = path.join(HERE, "ios", "App", "App.xcodeproj", "project.pbxproj");
  const installed = fs.existsSync(pbxP) && rd(pbxP).includes("/* XQGameCenterPlugin.swift */");
  const srcs = {};
  for (const p of PLUG) {
    const a = path.join(SRC, p.file);
    if (!fs.existsSync(a)) { bad.push("找不到 " + a); continue; }
    const s = rd(a), c = swiftCode(s, p.file);
    srcs[p.file] = s;
    const b = path.join(APP, p.file);
    if (fs.existsSync(b)) check(rd(b) === s, p.file + " 兩份相同（sha256 " + sha(s).slice(0, 12) + "…）");
    else if (installed) bad.push("pbxproj 已登記 " + p.file + "，但 ios/App/App/ 沒有這個檔（再跑 node scripts/install-native.js）");
    else warn.push("ios/App/App/ 還沒有 " + p.file + "（等付費開發者帳號通過後跑 node scripts/install-native.js --gc-widget）");
    check(s.includes("@objc(" + p.cls + ")") && c.includes("class " + p.cls + ": CAPPlugin, CAPBridgedPlugin"), p.cls + "：@objc 名稱和 CAPPlugin＋CAPBridgedPlugin 對得上（XQBridgeViewController 用 NSClassFromString 找）");
    check(s.includes("public let identifier = \"" + p.cls + "\"") && s.includes("public let jsName = \"" + p.js + "\""), p.cls + "：identifier＝" + p.cls + "、jsName＝" + p.js);
    const listed = [...s.matchAll(/CAPPluginMethod\(name: "(\w+)", returnType: CAPPluginReturnPromise\)/g)].map(m => m[1]);
    const funcs = [...c.matchAll(/@objc func (\w+)\(_ call: CAPPluginCall\)/g)].map(m => m[1]);
    check(listed.length > 0 && listed.every(n => funcs.includes(n)) && funcs.every(n => listed.includes(n)), p.cls + "：pluginMethods（" + listed.join("、") + "）每個都有 @objc func，沒有漏登記的");
    if (web) {
      const used = [...web.matchAll(new RegExp("gcnCall\\(\"" + p.js + "\",\"(\\w+)\"", "g"))].map(m => m[1]);
      check(used.length > 0 && used.every(n => listed.includes(n)), "07gc-native.js 呼叫 " + p.js + " 的方法（" + [...new Set(used)].join("、") + "）外掛都有");
    }
    check(!/URLSession|URLRequest|https?:\/\//.test(c), p.file + "：沒有網路程式（不送資料）");
    check(!/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(s), p.file + " 沒有控制字元");
  }
  const gc = srcs["XQGameCenterPlugin.swift"] || "";
  check(/authenticateHandler/.test(gc) && !/present\(\s*viewController/.test(gc) && /self\.loginVC = viewController/.test(gc), "Game Center 登入：開 App 不主動跳登入畫面（先收著，玩家按 showDashboard 才顯示）");
  check(!/playerID|gamePlayerID|teamPlayerID|displayName|alias/.test(swiftCode(gc, "XQGameCenterPlugin.swift")), "Game Center：不讀、不回傳玩家 ID 或暱稱");
  const wd = srcs["XQWidgetDataPlugin.swift"] || "";
  check(wd.includes("WidgetCenter.shared.reloadAllTimelines()") && wd.includes("forSecurityApplicationGroupIdentifier"), "XQWidgetData：寫 App Group 後請小工具重畫");
  check(wd.includes("rel.contains(\"..\")") && wd.includes("hasPrefix(\"data/\")"), "XQWidgetData：圖只收安裝包 data/ 底下、不收「..」");
  /* 小工具 */
  const wf = path.join(WSRC, "XQTodayWidget.swift");
  if (!fs.existsSync(wf)) bad.push("找不到 " + wf);
  else {
    const w = rd(wf), wc = swiftCode(w, "XQTodayWidget.swift");
    check(/@main\s+struct XQWidgetBundle: WidgetBundle/.test(wc) && wc.includes(".supportedFamilies([.systemSmall, .systemMedium])"), "小工具：有 @main、小中兩種尺寸");
    check(w.includes("static let openURL = URL(string: \"" + SCHEME + "://canju\")") && wc.includes(".widgetURL(XQWidgetConfig.openURL)"), "小工具：點了開 " + SCHEME + "://canju");
    check(!/URLSession|URLRequest|https?:\/\//.test(wc), "小工具：沒有網路程式");
    check(!/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(w), "XQTodayWidget.swift 沒有控制字元");
    for (const k of ["dataFile = \"today.json\"", "imageFile = \"today.jpg\""]) check(w.includes(k) && wd.includes(k), "小工具和 XQWidgetData 的檔名一樣：" + k);
    const groups = [wd, w, rd(path.join(SRC, "App.entitlements")), rd(path.join(WSRC, "XQTodayWidget.entitlements"))];
    check(groups.every(s => s.includes(GROUP)) && groups.every(s => (s.match(/group\.com\.[\w.]+/g) || []).every(g => g === GROUP)), "App Group 四處一樣：" + GROUP);
    check(rd(path.join(SRC, "App.entitlements")).includes("com.apple.developer.game-center"), "App.entitlements 有 Game Center");
    check(rd(path.join(WSRC, "Info.plist")).includes("com.apple.widgetkit-extension"), "小工具 Info.plist 是 widgetkit-extension");
  }
  if (web) check(web.includes("xqqianqiu:\\/\\/") && web.includes("\"canju\":\"#/canju\""), "07gc-native.js 收 " + SCHEME + "://canju → #/canju");
  if (web) check(!/\bfetch\(|XMLHttpRequest|sendBeacon|WebSocket|XQNet\b|shareIRT/.test(web), "07gc-native.js 不連網、不送資料");
  /* install-native.js */
  check(inst.includes("\"--gc-widget\"") && inst.includes("\"XQGameCenterPlugin.swift\"") && inst.includes("\"XQWidgetDataPlugin.swift\"")
    && inst.includes("\"XQGameCenterPlugin\", \"XQWidgetDataPlugin\"") && inst.includes("const URL_SCHEME = \"" + SCHEME + "\""), "install-native.js --gc-widget：複製兩支外掛、加網址 " + SCHEME);
  /* 已經裝了：packageClassList 不再列這兩支（改由 XQBridgeViewController 註冊，列了會註冊兩次）、也沒有重複的 */
  const cfgP = path.join(APP, "capacitor.config.json");
  if (installed) {
    let list = [];
    try { list = JSON.parse(rd(cfgP)).packageClassList || []; } catch (e) {}
    check(PLUG.every(p => !list.includes(p.cls)) && new Set(list).size === list.length, "packageClassList 沒有 XQGameCenterPlugin、XQWidgetDataPlugin（改由 XQBridgeViewController 註冊），也沒有重複的");
    check(rd(path.join(APP, "Info.plist")).includes("<string>" + SCHEME + "</string>"), "Info.plist 有網址 " + SCHEME + "://");
  } else warn.push("Game Center／小工具外掛還沒裝進 Xcode 專案（等付費開發者帳號通過，見 notes/gamecenter-setup.md、notes/widget-setup.md）");
  /* 11/18 iMac 套用 1041：cap sync 會重寫 packageClassList → 外掛改在 XQBridgeViewController 的 capacitorDidLoad() 註冊 */
  {
    const dl = vcCode.indexOf("override func capacitorDidLoad()"), body = dl < 0 ? "" : vcCode.slice(dl, vcCode.indexOf("\n    }", dl));
    const raw = rvLoop(vc.slice(vc.indexOf("override func capacitorDidLoad()"), vc.indexOf("\n    }", vc.indexOf("override func capacitorDidLoad()"))));   /* 原文（swiftCode 會把字串內容換成空白） */
    check(dl >= 0 && /super\.capacitorDidLoad\(\)/.test(body) && /bridge\?\.registerPluginInstance\(XQSpeechPlugin\(\)\)/.test(body), "XQBridgeViewController：capacitorDidLoad() 直接註冊 XQSpeechPlugin（registerPluginInstance，cap sync 不影響）");
    check(raw.includes("for name in [\"XQGameCenterPlugin\", \"XQWidgetDataPlugin\"]") && /NSClassFromString\(name\) as\? CAPPlugin\.Type/.test(body) && /registerPluginInstance\(type\.init\(\)\)/.test(body), "XQBridgeViewController：Game Center、小工具有編進 App 才註冊（NSClassFromString）");
    check((vcCode.match(/registerPluginInstance\(/g) || []).length === 2 && !/registerPluginType|registerPlugin\(/.test(vcCode), "XQBridgeViewController：只在 capacitorDidLoad 註冊這兩處，沒有別的註冊方式");
    const CAPD = path.join(HERE, "node_modules", "@capacitor", "ios", "Capacitor", "Capacitor"), CAPVC = path.join(CAPD, "CAPBridgeViewController.swift"), CAPBR = path.join(CAPD, "CapacitorBridge.swift");
    const cv = fs.existsSync(CAPVC) ? rd(CAPVC) : "";
    if (cv) check(/capacitorBridge = CapacitorBridge\([\s\S]{0,400}\)\s*capacitorDidLoad\(\)/.test(cv.slice(cv.indexOf("func loadView()"))) && /public func registerPluginInstance\(_ pluginInstance: CAPPlugin\)/.test(rd(CAPBR)), "Capacitor（node_modules）：loadView 建好 bridge 就呼叫 capacitorDidLoad、有 registerPluginInstance（viewDidLoad 沒叫 super 也照樣會註冊）");
    else warn.push("找不到 node_modules 的 CAPBridgeViewController.swift，沒辦法確認 capacitorDidLoad 的呼叫點");
  }
}

/* 8. 11/18 語音報棋外掛 XQSpeech（native/ios/XQSpeechPlugin.swift）：AVSpeechSynthesizer 在自己的序列佇列朗讀，不碰主執行緒（11/17 主執行緒卡 60 秒的那次）；
   預設就裝（install-native.js 的 FILES、BASE_CLASSES），不需要付費帳號、不需要權限 */
{
  const f = path.join(SRC, "XQSpeechPlugin.swift");
  if (!fs.existsSync(f)) bad.push("找不到 " + f);
  else {
    const s = rd(f), c = swiftCode(s, "XQSpeechPlugin.swift");
    check(s.includes("@objc(XQSpeechPlugin)") && c.includes("class XQSpeechPlugin: CAPPlugin, CAPBridgedPlugin") && s.includes("public let identifier = \"XQSpeechPlugin\"") && s.includes("public let jsName = \"XQSpeech\""), "XQSpeech：@objc 名稱、identifier、jsName 對得上");
    const listed = [...s.matchAll(/CAPPluginMethod\(name: "(\w+)", returnType: CAPPluginReturnPromise\)/g)].map(m => m[1]);
    const funcs = [...c.matchAll(/@objc func (\w+)\(_ call: CAPPluginCall\)/g)].map(m => m[1]);
    check(["speak", "stop", "isAvailable"].every(n => listed.includes(n) && funcs.includes(n)) && funcs.every(n => listed.includes(n)), "XQSpeech：speak、stop、isAvailable 都有登記也都有 @objc func");
    const sp = s.slice(s.indexOf("@objc func speak("), s.indexOf("@objc func stop("));   /* 用原文（swiftCode 會把字串內容換成空白，["ok": true] 就認不出來） */
    check(/private let work = DispatchQueue\(label: "xq\.speech"/.test(s) && sp.indexOf("call.resolve([\"ok\": true])") >= 0 && sp.indexOf("call.resolve([\"ok\": true])") < sp.indexOf("work.async") && /work\.async[\s\S]*s\.speak\(u\)/.test(sp), "XQSpeech：先回傳，朗讀放在自己的序列佇列（work.async 裡才 speak）");
    check(!/DispatchQueue\.main|\.main\.async|MainActor/.test(c), "XQSpeech：沒有任何工作丟回主執行緒");
    check(/work\.asyncAfter\(deadline: \.now\(\) \+ [\d.]+\)[\s\S]{0,200}ensureSynth\(\)[\s\S]{0,80}voice\(for: "zh"\)/.test(s) && /work\.asyncAfter/.test(c), "XQSpeech：App 啟動後在背景佇列先初始化（建立朗讀器、取語音），不等第一次吃子");
    check(/AVSpeechSynthesisVoice\(language: w\)/.test(c) && s.includes("[\"zh-TW\", \"zh-Hant\", \"zh-HK\"]") && s.includes("[\"en-US\", \"en-GB\", \"en\"]") && /guard let v = self\.voice\(for: key\) else \{ return \}/.test(c), "XQSpeech：語言 zh-TW → zh-Hant → zh-HK、en-US → en-GB → en；找不到語音就不出聲");
    check(/setCategory\(\.ambient/.test(c) && /usesApplicationAudioSession = true/.test(c), "XQSpeech：AVAudioSession 用 .ambient（跟靜音開關、跟別的 App 的音樂混音），usesApplicationAudioSession＝true");
    check((c.match(/setCategory\(/g) || []).length === 1 && c.indexOf("setCategory(") < c.indexOf("@objc func speak("), "XQSpeech：音訊類別只在外掛載入時設一次（朗讀前不重設，不改配樂播放時的設定）");
    check(/UIApplication\.didEnterBackgroundNotification/.test(c) && /stopSpeaking\(at: \.immediate\)/.test(c.slice(c.indexOf("private func stopAll()"))), "XQSpeech：進背景 stopSpeaking(at: .immediate)，清掉排隊的（回前景不補念）");
    check(!/requestRecordPermission|AVCaptureDevice|requestAuthorization|URLSession|URLRequest|https?:\/\//.test(c), "XQSpeech：不要權限、沒有網路程式（朗讀在手機上處理）");
    check(!/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/.test(s), "XQSpeechPlugin.swift 沒有控制字元");
    check(inst.includes("{ name: \"XQSpeechPlugin.swift\", type: \"sourcecode.swift\", phase: \"Sources\" }") && inst.includes("const BASE_CLASSES = [\"XQSpeechPlugin\"];") && !/packageClassList = list.concat/.test(inst) && inst.includes("cfg.packageClassList = list.filter(c => !OURS.includes(c));"), "install-native.js：預設就複製 XQSpeechPlugin；packageClassList 不再加、舊版加的會清掉（註冊改在 XQBridgeViewController）");
    const pbxP = path.join(HERE, "ios", "App", "App.xcodeproj", "project.pbxproj"), b = path.join(APP, "XQSpeechPlugin.swift");
    if (fs.existsSync(pbxP) && rd(pbxP).includes("/* XQSpeechPlugin.swift */")) {
      check(fs.existsSync(b) && rd(b) === s, "XQSpeechPlugin.swift 兩份相同");
      let list = []; try { list = JSON.parse(rd(path.join(APP, "capacitor.config.json"))).packageClassList || []; } catch (e) {}
      check(!list.includes("XQSpeechPlugin") && new Set(list).size === list.length, "packageClassList 沒有 XQSpeechPlugin（改由 XQBridgeViewController 註冊，免得兩次）、沒有重複的");
    } else warn.push("XQSpeechPlugin 還沒裝進 Xcode 專案（跑 node scripts/install-native.js）");
    const B1 = path.join(HERE, "..", "xiangqi-db", "m", "01-board.js");
    if (fs.existsSync(B1)) { const w = rd(B1); check(w.includes("N.has(\"XQSpeech\")") && /plug\("XQSpeech"\)[\s\S]{0,80}\.speak\(\{text:/.test(w), "01-board.js：原生版有 XQSpeech 就用它（沒有才退回 speechSynthesis）"); }
  }
}

for (const m of ok) console.log("✔ " + m);
for (const m of warn) console.log("⚠ " + m);
for (const m of bad) console.error("✘ " + m);
console.log(bad.length ? `\n${bad.length} 項沒過` : `\n全部 ${ok.length} 項通過`);
process.exit(bad.length ? 1 : 0);
