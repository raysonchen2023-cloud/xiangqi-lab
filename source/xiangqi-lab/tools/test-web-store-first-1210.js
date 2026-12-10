// 12/10 下載量 PDCA v3（開發者選單「全做：商店優先」）：網頁版把手機玩家先導去商店下載 App，「加到主畫面」退成次要。
// 驗：①07rv xqStorePlat／xqStoreUrl／xqStoreRowHTML／xqGetApp：照平台給商店、Google Play 帶 utm_medium＋pdca3、App Store 沒有 pt 就給正式網址、原生 App 一個字都不出
//     ②02-shell installGuide：手機網頁自動問（manual=false）先推商店、分享進來的歸因 shared、按「改用加到主畫面」才教步驟；手動按、桌面、原生照舊
//     ③接線：首頁大卡、重看每日成績、電腦對弈贏了的結算、XQ_SHARED 在拿掉網址參數之前記下、英文字典 ④改壞驗證（每一種都印出改了什麼，對照組要全過）
// 用 vm 跑 m/ 裡真的程式片段。
// 用法：node source/run-tests.js test-web-store-first-1210.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const RVS = M("07rv-review.js"), SH = M("02-shell.js"), HQ = M("03-home-quiz.js"), DQ = M("07dq-daily.js"), CG = M("08b-cpugame.js"), I18N = M("07i18n.js"), HM = M("07z-homemap.js");
const UA = {
  iphone: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1",
  ipadDesk: "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/18.0 Safari/605.1.15",
  android: "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0 Mobile Safari/537.36",
  desktop: "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0 Safari/537.36",
  line: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari Line/14.0.0",
};
const IOS = "https://apps.apple.com/tw/app/id6838687194", AND = "https://play.google.com/store/apps/details?id=com.raysonchen.xiangqiqianqiu";
const PT = "129859185", IOS_WEB = IOS + "?pt=" + PT + "&ct=web_cta_pdca3&mt=8", IOS_SHARE = IOS + "?pt=" + PT + "&ct=app_share&mt=8";   /* 12/10 從 App Store Connect 讀到的提供者代碼 */
const has = (h, s) => h.indexOf(s) >= 0;

/* 07rv：RV 常數＋檔尾新加的那一段 */
function cutRv(src) {
  const a = src.indexOf("const RV={"), b = src.indexOf("function rvPlat("), c = src.indexOf("const RV_PT=");
  assert.ok(a >= 0 && b > a && c > b, "07rv-review.js 找不到 RV 常數或 RV_PT 那段");
  return src.slice(a, b) + "\n" + src.slice(c);
}
function loadRv(src, ua, tp, nat, opt = {}) {
  const calls = { open: [], click: [], modal: [] };
  const doc = { body: { append() {} }, createElement: () => ({ click() { calls.click.push(this.href) }, remove() {} }) };
  const c = {
    navigator: { userAgent: ua, maxTouchPoints: tp }, xqNat: () => !!nat, document: doc,
    window: { open: (u, t) => { calls.open.push([u, t]); return opt.blocked ? null : {} } },
    modal: (h, b) => calls.modal.push([h, b]),
  };
  vm.createContext(c);
  vm.runInContext(cutRv(src) + ";this.RV=RV;this.RV_NAME=RV_NAME;this.xqStorePlat=xqStorePlat;this.xqStoreUrl=xqStoreUrl;this.xqStoreRowHTML=xqStoreRowHTML;this.xqGetApp=xqGetApp;", c);
  c.calls = calls; return c;
}

/* 02-shell：installGuide 本體 */
function cutGuide(src) {
  const a = src.indexOf("function installGuide("), b = src.indexOf("/* 意見回饋 581");
  assert.ok(a >= 0 && b > a, "02-shell.js 找不到 installGuide");
  return src.slice(a, b);
}
function loadGuide(src, ua, kind, o = {}) {
  const calls = { modal: [], get: [], set: [] };
  const c = {
    navigator: { userAgent: ua }, MY_KIND: kind, isStandalone: () => !!o.standalone, xqNat: () => !!o.nat, XQ_SHARED: !!o.shared,
    installEvt: null, APP_HOME: "https://xq.example/", store: { set: (k, v) => calls.set.push([k, v]) },
    modal: (h, b) => calls.modal.push([h, b]), a2hsSteps: () => "步驟", a2hsArrow() {}, toast() {}, location: {},
    RV_NAME: { ios: "App Store", and: "Google Play" },
    xqStorePlat: () => (/Android/.test(ua) ? "and" : /iPhone|iPad/.test(ua) ? "ios" : "both"),
    xqGetApp: (m) => calls.get.push(m),
  };
  if (o.noStore) { delete c.xqGetApp; delete c.xqStorePlat }
  vm.createContext(c); vm.runInContext(cutGuide(src) + ";this.installGuide=installGuide;", c);
  c.calls = calls; return c;
}
const isStoreAsk = (m) => !!m && has(m[0], "裝象棋千秋 App？");
const isA2hs = (m) => !!m && (has(m[0], "加到主畫面？") || has(m[0], "用手機的瀏覽器打開"));

/* ---------- ① 07rv 共用函式 ---------- */
function chkRv(src) {
  for (const [ua, tp] of [[UA.iphone, 5], [UA.ipadDesk, 5]]) {
    const c = loadRv(src, ua, tp), h = c.xqStoreRowHTML("home");
    assert.equal(c.xqStorePlat(), "ios", "iPhone／iPad 算 ios：" + ua.slice(13, 30));
    assert.ok(has(h, 'href="' + IOS_WEB + '"'), "iPhone／iPad 給 App Store，帶 pt＋ct");
    assert.ok(!has(h, "play.google.com"), "iPhone／iPad 不給 Google Play");
  }
  const a = loadRv(src, UA.android, 5), ha = a.xqStoreRowHTML("cpu_result");
  assert.equal(a.xqStorePlat(), "and");
  assert.ok(!has(ha, "apps.apple.com"), "Android 不給 App Store");
  const u = a.xqStoreUrl("and", "cpu_result");
  assert.ok(u.startsWith(AND + "&referrer="), "Google Play 網址接 referrer");
  assert.equal(decodeURIComponent(u.split("referrer=")[1]), "utm_source=web&utm_medium=cpu_result&utm_campaign=pdca3", "UTM 要帶這次的入口和 pdca3");
  assert.equal(decodeURIComponent(a.xqStoreUrl("and", "ho\"me<x>").split("referrer=")[1]), "utm_source=web&utm_medium=homex&utm_campaign=pdca3", "med 只留英數底線");
  for (const [ua, tp] of [[UA.desktop, 0], [UA.ipadDesk, 0]]) {
    const c = loadRv(src, ua, tp), h = c.xqStoreRowHTML("home");
    assert.equal(c.xqStorePlat(), "both", "桌面兩家都給：" + ua.slice(13, 30));
    assert.ok(has(h, "apps.apple.com") && has(h, "play.google.com"));
    assert.equal((h.match(/target="_blank" rel="noopener"/g) || []).length, 2, "兩顆都另開分頁、帶 noopener");
  }
  for (const ua of Object.values(UA)) {
    const n = loadRv(src, ua, 5, true);
    assert.equal(n.xqStoreRowHTML("home"), "", "原生 App 不出下載列");
    assert.equal(n.xqGetApp("home"), "", "原生 App 不開商店"); assert.equal(n.calls.open.length + n.calls.modal.length, 0);
  }
  /* 前往商店：手機直接開那一家；被擋彈出視窗就點暫時連結；桌面跳選單 */
  const g = loadRv(src, UA.iphone, 5); assert.equal(g.xqGetApp("home"), "ios"); assert.equal(g.calls.open[0].join(), IOS_WEB + ",_blank");
  const gb = loadRv(src, UA.android, 5, false, { blocked: true }); gb.xqGetApp("guide");
  assert.equal(gb.calls.click.length, 1, "彈出視窗被擋要改點連結"); assert.ok(gb.calls.click[0].startsWith(AND + "&referrer="));
  const gd = loadRv(src, UA.desktop, 0); assert.equal(gd.xqGetApp("home"), "both"); assert.equal(gd.calls.open.length, 0);
  assert.ok(has(gd.calls.modal[0][0], "apps.apple.com") && has(gd.calls.modal[0][0], "play.google.com"), "桌面的選單兩家都有");
  /* App Store 活動連結：有 pt 才加 */
  const setPt = (v) => { const o = 'const RV_PT="' + PT + '";'; assert.equal(src.split(o).length, 2, "RV_PT 要是後台讀到的那個代碼"); return src.replace(o, 'const RV_PT="' + v + '";') };
  const withPt = setPt("123456"), noPt = setPt("");
  for (const m of ["web_home", "app_share"]) assert.equal(loadRv(noPt, UA.iphone, 5).xqStoreUrl("ios", m), IOS, "沒有 pt 就給正式網址，不硬加 ct");
  assert.equal(loadRv(withPt, UA.iphone, 5).xqStoreUrl("ios", "web_home"), IOS + "?pt=123456&ct=web_cta_pdca3&mt=8", "網頁入口 ct＝web_cta_pdca3（v3）");
  assert.equal(loadRv(withPt, UA.iphone, 5).xqStoreUrl("ios", "app_share"), IOS + "?pt=123456&ct=app_share&mt=8", "分享 ct＝app_share（v3）");
}

/* ---------- ①b 網頁版分享（07rv rvShareUrl，12/10 開發者選單「手機給商店、電腦給網頁」） ---------- */
function loadShare(src, ua, tp, o = {}) {
  const c = { navigator: { userAgent: ua, maxTouchPoints: tp }, xqNat: () => !!o.nat, OFF: false, APP_HOME: "https://xq.example/m.html", document: {}, window: {} };
  if (o.cap) c.window.Capacitor = { getPlatform: () => o.cap };
  vm.createContext(c);
  const a = src.indexOf("const RV={"), b = src.indexOf("const rvAbort=");
  vm.runInContext(src.slice(a, b) + "\n" + src.slice(src.indexOf("const RV_PT=")) + ";this.rvShareUrl=rvShareUrl;", c);
  return c.rvShareUrl();
}
function chkShare(src) {
  const ref = (u) => decodeURIComponent(u.split("referrer=")[1] || "");
  const and = loadShare(src, UA.android, 5);
  assert.ok(and.startsWith(AND + "&referrer="), "Android 手機的網頁分享給 Google Play"); assert.equal(ref(and), "utm_source=web&utm_medium=app_share&utm_campaign=pdca3");
  assert.equal(loadShare(src, UA.iphone, 5), IOS_SHARE, "iPhone 手機的網頁分享給 App Store，ct＝app_share");
  assert.equal(loadShare(src, UA.ipadDesk, 5), IOS_SHARE, "iPad 桌面模式也算 iPhone 這邊");
  assert.equal(loadShare(src, UA.desktop, 0), "https://xq.example/m.html?openExternalBrowser=1", "電腦分享照舊給網頁，朋友點了就能下");
  assert.equal(loadShare(src, UA.android, 5, { cap: "android" }), AND, "原生 Android 照舊給 Google Play 正式網址");
  assert.equal(loadShare(src, UA.iphone, 5, { cap: "ios" }), IOS, "原生 iOS 照舊給 App Store");
  assert.equal(loadShare(src, UA.android, 5, { nat: true }), "https://xq.example/m.html?openExternalBrowser=1", "xqNat() 為真但沒 Capacitor 平台：不走商店分享");
}

/* ---------- ② 02-shell installGuide ---------- */
function chkGuide(src) {
  let g = loadGuide(src, UA.iphone, "iPhone"); g.installGuide(false);
  assert.ok(isStoreAsk(g.calls.modal[0]), "手機網頁自動問：先推商店");
  const btn = g.calls.modal[0][1];
  assert.equal(btn[0][0], "📲 App Store", "第一顆是去商店"); assert.ok(!btn[0][2], "去商店是主要按鈕");
  btn[0][1](); assert.equal(g.calls.get.join(), "guide", "自己打開網頁的歸因 guide");
  assert.equal(g.calls.set[0][0], "instAsk", "按了記下來，7 天內不再問");
  btn[1][1](); assert.ok(isA2hs(g.calls.modal[1]), "「改用加到主畫面」才教步驟"); assert.ok(btn[1][2], "加到主畫面是次要按鈕");
  btn[2][1](); assert.equal(JSON.stringify(g.calls.set.at(-1)), JSON.stringify(["instAsk", { no: true }]), "不用了＝不再問");   /* vm 裡做的物件原型不同，比 JSON */
  g = loadGuide(src, UA.android, "Android", { shared: true }); g.installGuide(false);
  assert.equal(g.calls.modal[0][1][0][0], "📲 Google Play"); g.calls.modal[0][1][0][1]();
  assert.equal(g.calls.get.join(), "shared", "朋友分享進來的歸因 shared");
  g = loadGuide(src, UA.line, "iPhone"); g.installGuide(false); assert.ok(isStoreAsk(g.calls.modal[0]), "LINE 裡也先推商店（商店頁 LINE 打得開）");
  g = loadGuide(src, UA.iphone, "iPhone"); g.installGuide(true); assert.ok(isA2hs(g.calls.modal[0]), "手動按「📲 加到主畫面」照舊教步驟");
  g = loadGuide(src, UA.desktop, "PC"); g.installGuide(false); assert.ok(!isStoreAsk(g.calls.modal[0]), "桌面不走這個（自動問本來就只問手機）");
  g = loadGuide(src, UA.iphone, "iPhone", { nat: true }); g.installGuide(false); assert.ok(!isStoreAsk(g.calls.modal[0]), "原生 App 不推商店");
  g = loadGuide(src, UA.iphone, "iPhone", { standalone: true }); g.installGuide(false); assert.equal(g.calls.modal.length, 0, "已經是獨立 App 什麼都不問");
  g = loadGuide(src, UA.iphone, "iPhone", { noStore: true }); g.installGuide(false); assert.ok(isA2hs(g.calls.modal[0]), "07rv 沒載到就照舊");
}

/* ---------- ③ 接線 ---------- */
function chkWire(sh, hq, dq, cg, i18n, hm = HM, rv = RVS) {
  const iDecl = sh.indexOf("const XQ_SHARED=/[?&]openExternalBrowser=1/.test(location.search);"), iStrip = sh.indexOf("if(/[?&]openExternalBrowser=1/.test(location.search))try{history.replaceState(");
  assert.ok(iDecl >= 0 && iStrip > iDecl, "XQ_SHARED 要在拿掉網址參數之前記下");
  assert.ok(has(hq, '<b>下載 App</b><small>免費・沒網路也能下・全螢幕</small>'), "首頁大卡改成下載 App");
  assert.ok(has(hq, 'h2.onclick=()=>{vibrate(5);if(typeof xqGetApp==="function")xqGetApp("web_home");else installGuide(true)}'), "首頁大卡去商店、歸因 web_home");
  assert.ok(has(hq, '<button class="lk" id="hInst"'), "小的「📲 加到主畫面」照舊");
  /* 景觀首頁（07z）：「📲 下載 App」排在「加到主畫面」前面，原生 App 不出 */
  assert.ok(has(hm, 'app=OFF&&!standalone&&!xqNat()&&typeof xqGetApp==="function";'), "景觀首頁的下載鈕只在網頁版");
  assert.ok(has(hm, `\${app?'<button class="hm-inst" id="hmApp" aria-label="下載 App">📲 下載 App</button>':""}\${inst?'<button class="hm-inst" id="hmInst"`), "下載鈕排在加到主畫面前面");
  assert.ok(has(hm, 'const ap=P.querySelector("#hmApp");if(ap)row.append(ap);const ib=P.querySelector("#hmInst");if(ib)row.append(ib);'), "兩顆都放進 hm-pills 那一列");
  assert.ok(has(hm, 'if(ap)ap.onclick=e=>{e.stopPropagation();vibrate(5);xqGetApp("web_home")}'), "景觀首頁下載鈕去商店、歸因 web_home");
  assert.ok(has(dq, '${dqSqHTML(r)}${dqBtnHTML()}${typeof xqStoreRowHTML==="function"?xqStoreRowHTML("daily_result","📲 下載 App，離線解題"):""}'), "重看每日成績有下載列、歸因 daily_result");
  assert.ok(has(cg, '+XPL+QKN+(win&&typeof xqStoreRowHTML==="function"?xqStoreRowHTML("cpu_result","🏆 贏了！裝 App，隨時離線下一盤"):"")+'), "電腦對弈贏了才給下載列、歸因 cpu_result");
  for (const [zh, en, at] of [["下載象棋千秋 App", "Get the Xiangqi Qianqiu app", rv], ["裝象棋千秋 App？", "Install the Xiangqi Qianqiu app?", sh], ["改用「加到主畫面」", "Add to Home Screen instead", sh],
    ["下載 App", "Get the app", hq], ["📲 下載 App，離線也能下", "📲 Get the app and play offline", rv], ["🏆 贏了！裝 App，隨時離線下一盤", "🏆 You won! Get the app to play offline anytime", cg],
    /* 12/10 審查 #655 P3①：其餘新句子的英文也守著 */
    ["免費、沒有廣告、離線也能下", "Free, no ads, plays offline", rv], ["免費・沒網路也能下・全螢幕", "Free・Plays offline・Full screen", hq],
    ["免費、沒有廣告。裝了以後全螢幕、沒網路也能下棋，場景、音樂都跟著裝好。", "Free with no ads. The app runs full screen and plays offline, with scenes and music included.", sh],
    ["朋友掃了會打開商店的下載頁。朋友的手機跟你不同的話，請他到商店搜尋「象棋千秋」。", "Scanning opens the app store download page. If your friend uses a different kind of phone, ask them to search for Xiangqi Qianqiu in their app store.", sh]])
  {
    assert.ok(has(i18n, `"${zh}":"${en}"`), "英文字典要有：" + zh);
    /* 審查 #656 P3：字典的中文鍵要跟畫面上整句一字不差（前後是標籤或引號），不然英文版會漏翻 */
    assert.ok(has(at, `>${zh}<`) || has(at, `"${zh}"`), "畫面上的句子要跟字典的中文鍵一樣：" + zh);
  }
}

test("① 07rv：照平台給商店、UTM、App Store 活動連結、原生不出", () => chkRv(RVS));
test("①b 網頁版分享：手機給自己這種手機的商店頁（app_share），電腦照舊給網頁", () => chkShare(RVS));
test("② 02-shell installGuide：手機網頁自動問先推商店，加到主畫面退成次要", () => chkGuide(SH));
test("③ 接線：首頁大卡、重看每日成績、對弈結算、XQ_SHARED、英文字典", () => chkWire(SH, HQ, DQ, CG, I18N));

test("④ 改壞驗證：每一種改壞，對應的檢查都要抓到；對照組全過", () => {
  assert.doesNotThrow(() => { chkRv(RVS); chkGuide(SH); chkWire(SH, HQ, DQ, CG, I18N); chkShare(RVS) }, "對照組（原本的程式）要全過");
  const bad = [
    ["07rv 拿掉原生判斷", () => chkRv(RVS.replace('function xqStoreRowHTML(med,lead){if(typeof xqNat==="function"&&xqNat())return"";', "function xqStoreRowHTML(med,lead){"))],
    ["07rv Android 判成 ios", () => chkRv(RVS.replace('if(/Android/i.test(ua))return"and";if(/iPhone', 'if(/Android/i.test(ua))return"ios";if(/iPhone'))],
    ["07rv 拿掉 pdca3", () => chkRv(RVS.replace('&utm_campaign=pdca3")}', '")}'))],
    ["07rv 提供者代碼被清空", () => chkRv(RVS.replace('const RV_PT="' + PT + '"', 'const RV_PT=""'))],
    ["07rv 提供者代碼打錯", () => chkRv(RVS.replace('const RV_PT="' + PT + '"', 'const RV_PT="129859186"'))],
    ["07rv 沒 pt 也硬加 ct", () => chkRv(RVS.replace('RV.IOS+(RV_PT?"?pt="+RV_PT+"&ct="', 'RV.IOS+(true?"?pt="+RV_PT+"&ct="'))],
    ["07rv 分享 ct 不分", () => chkRv(RVS.replace('(m==="app_share"?"app_share":"web_cta_pdca3")', '"web_cta_pdca3"'))],
    ["07rv 手機分享照舊給網頁", () => chkShare(RVS.replace('if(s!=="both")return xqStoreUrl(s,"app_share")', 'if(false)return xqStoreUrl(s,"app_share")'))],
    ["07rv 原生也走商店分享判斷", () => chkShare(RVS.replace('&&!(typeof xqNat==="function"&&xqNat())){const s=xqStorePlat()', '){const s=xqStorePlat()'))],
    ["07rv 擋彈窗後不補點", () => chkRv(RVS.replace("if(!w){const a=document.createElement", "if(false){const a=document.createElement"))],
    ["02-shell 手動也推商店", () => chkGuide(SH.replace("if(!manual&&typeof xqGetApp", "if(typeof xqGetApp"))],
    ["02-shell 不分 shared", () => chkGuide(SH.replace('xqGetApp(XQ_SHARED?"shared":"guide")', 'xqGetApp("guide")'))],
    ["02-shell 原生也推", () => chkGuide(SH.replace('typeof xqStorePlat==="function"&&!xqNat()', 'typeof xqStorePlat==="function"'))],
    ["08b 輸了也給", () => chkWire(SH, HQ, DQ, CG.replace('(win&&typeof xqStoreRowHTML', '(typeof xqStoreRowHTML'), I18N)],
    ["07z 原生也出下載鈕", () => chkWire(SH, HQ, DQ, CG, I18N, HM.replace("app=OFF&&!standalone&&!xqNat()&&", "app=OFF&&!standalone&&"))],
    ["07i18n 分享說明的英文變空的", () => chkWire(SH, HQ, DQ, CG, I18N.replace('"Scanning opens the app store download page. If your friend uses a different kind of phone, ask them to search for Xiangqi Qianqiu in their app store."', '""'))],
    ["02-shell 只改畫面上的分享說明，字典沒跟著改", () => chkWire(SH.replace(">朋友掃了會打開商店的下載頁。", ">朋友掃了就會打開商店的下載頁。"), HQ, DQ, CG, I18N)],
    ["02-shell 畫面上的句子後面多一個字", () => chkWire(SH.replace("請他到商店搜尋「象棋千秋」。</p>", "請他到商店搜尋「象棋千秋」。喔</p>"), HQ, DQ, CG, I18N)],
    ["07rv 只改畫面上的下載說明，字典沒跟著改", () => chkWire(SH, HQ, DQ, CG, I18N, HM, RVS.replace('"免費、沒有廣告、離線也能下"', '"免費、沒廣告、離線也能下"'))],
    ["07i18n 分享說明的中文鍵跟畫面不同", () => chkWire(SH, HQ, DQ, CG, I18N.replace('"朋友掃了會打開商店的下載頁。', '"朋友掃了會打開商店下載頁。'))],
    ["03 首頁大卡改回加到主畫面", () => chkWire(SH, HQ.replace('xqGetApp("web_home");else installGuide(true)', 'installGuide(true);else installGuide(true)'), DQ, CG, I18N)],
  ];
  for (const [name, run] of bad) {
    const src = run.toString(); assert.ok(src.length > 0);
    assert.throws(run, (e) => { console.log("  改壞「" + name + "」→ 抓到：" + String(e.message).split("\n")[0].slice(0, 80)); return true }, "改壞沒抓到：" + name);
  }
  /* 改壞要真的改到：每一種 replace 前後不一樣 */
  const pairs = [[RVS, 'function xqStoreRowHTML(med,lead){if(typeof xqNat==="function"&&xqNat())return"";'], [RVS, 'if(/Android/i.test(ua))return"and";if(/iPhone'], [RVS, '&utm_campaign=pdca3")}'],
    [RVS, 'const RV_PT="' + PT + '"'], [RVS, 'RV.IOS+(RV_PT?"?pt="+RV_PT+"&ct="'], [RVS, '(m==="app_share"?"app_share":"web_cta_pdca3")'], [RVS, 'if(s!=="both")return xqStoreUrl(s,"app_share")'], [RVS, '&&!(typeof xqNat==="function"&&xqNat())){const s=xqStorePlat()'], [RVS, "if(!w){const a=document.createElement"], [SH, "if(!manual&&typeof xqGetApp"], [SH, 'xqGetApp(XQ_SHARED?"shared":"guide")'],
    [SH, 'typeof xqStorePlat==="function"&&!xqNat()'], [CG, '(win&&typeof xqStoreRowHTML'], [HM, "app=OFF&&!standalone&&!xqNat()&&"], [I18N, '"朋友掃了會打開商店的下載頁。'],
    [I18N, '"Scanning opens the app store download page. If your friend uses a different kind of phone, ask them to search for Xiangqi Qianqiu in their app store."'], [SH, ">朋友掃了會打開商店的下載頁。"], [SH, "請他到商店搜尋「象棋千秋」。</p>"], [RVS, '"免費、沒有廣告、離線也能下"'], [HQ, 'xqGetApp("web_home");else installGuide(true)']];
  for (const [s, k] of pairs) assert.equal(s.split(k).length - 1, 1, "改壞的目標要剛好出現一次：" + k.slice(0, 50));
});
