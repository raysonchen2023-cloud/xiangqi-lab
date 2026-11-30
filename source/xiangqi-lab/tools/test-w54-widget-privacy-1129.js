// W54（11/29 iMac Claude 1）：「今日茶單」桌面小工具（XQTodayWidget，App Extension）要有自己的隱私清單。
// Apple 要每個包（App 本體、每個擴充）各自帶 PrivacyInfo.xcprivacy；原本只有 App 本體有，小工具資料夾沒有，
// add-widget-target.rb 也不會把清單放進小工具包。小工具目前沒編進 App（REBUILD.md），這是之後加回時先備好。
// 這支檢查三件事：
//   ① native/ios-widget/PrivacyInfo.xcprivacy 存在、是合法 plist 結構：不追蹤、沒有追蹤網域、沒有收集的資料類型；
//   ② 小工具程式用到的 Required Reason API 都有在清單裡申報（目前一個都沒用；之後用了沒補就會紅）；
//   ③ add-widget-target.rb 會複製這份清單，並加進小工具 target 的 Copy Bundle Resources（不是主 App 的）。
// 用法 node --test xiangqi-lab/tools/test-w54-widget-privacy-1129.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path");
const WD = path.join(__dirname, "../../xiangqi-ios/native/ios-widget");
const rd = (f) => fs.readFileSync(path.join(WD, f), "utf8").replace(/\r\n/g, "\n");

/* 去掉註解後，取 <key>K</key> 後面緊接的值（<true/>、<false/>、<array>…</array>） */
function plistVal(xml, k) {
  const s = xml.replace(/<!--[\s\S]*?-->/g, "");
  const m = s.match(new RegExp("<key>" + k + "</key>\\s*(<true/>|<false/>|<array/>|<array>[\\s\\S]*?</array>)"));
  return m ? m[1] : null;
}
/* Swift 裡會用到的 Required Reason API → 清單裡要申報的類別 */
const RR = [
  [/\bUserDefaults\b|@AppStorage/, "NSPrivacyAccessedAPICategoryUserDefaults"],
  [/\b(creationDate|modificationDate|contentModificationDate|attributesOfItem|fileModificationDate)\b|\.(creationDateKey|contentModificationDateKey)\b/, "NSPrivacyAccessedAPICategoryFileTimestamp"],
  [/\bsystemUptime\b|\bmach_absolute_time\b/, "NSPrivacyAccessedAPICategorySystemBootTime"],
  [/\bvolumeAvailableCapacity\w*\b|\bstatfs\b|\bsystemFreeSize\b/, "NSPrivacyAccessedAPICategoryDiskSpace"],
  [/\bactiveInputModes\b/, "NSPrivacyAccessedAPICategoryActiveKeyboards"],
];

test("① 小工具有自己的隱私清單：不追蹤、不收資料", () => {
  assert.ok(fs.existsSync(path.join(WD, "PrivacyInfo.xcprivacy")), "native/ios-widget/PrivacyInfo.xcprivacy 不存在");
  const x = rd("PrivacyInfo.xcprivacy");
  assert.match(x, /^<\?xml[^]*<plist version="1.0">\s*<dict>[^]*<\/dict>\s*<\/plist>\s*$/, "不是 plist 結構");
  assert.equal(plistVal(x, "NSPrivacyTracking"), "<false/>", "NSPrivacyTracking 要是 false");
  assert.equal(plistVal(x, "NSPrivacyTrackingDomains"), "<array/>", "不該有追蹤網域");
  assert.equal(plistVal(x, "NSPrivacyCollectedDataTypes"), "<array/>", "小工具不收資料，收集的資料類型要是空的");
  assert.ok(plistVal(x, "NSPrivacyAccessedAPITypes") != null, "要有 NSPrivacyAccessedAPITypes（沒用到也寫空陣列）");
});

test("② 小工具用到的 Required Reason API 都有申報", () => {
  const sw = rd("XQTodayWidget.swift").replace(/\/\/[^\n]*/g, "").replace(/\/\*[\s\S]*?\*\//g, "");
  const api = plistVal(rd("PrivacyInfo.xcprivacy"), "NSPrivacyAccessedAPITypes") || "";
  const miss = RR.filter(([re, cat]) => re.test(sw) && !api.includes(cat)).map(([, cat]) => cat);
  assert.deepEqual(miss, [], "XQTodayWidget.swift 用到這些 API，隱私清單沒申報：" + miss.join("、"));
});

test("③ add-widget-target.rb 把清單複製過去，並放進小工具 target 的資源", () => {
  const rb = rd("add-widget-target.rb").replace(/^\s*#[^\n]*$/gm, "");
  const cp = rb.match(/%w\[([^\]]*)\]\.each do \|f\|\s*FileUtils\.cp/);
  assert.ok(cp && cp[1].split(/\s+/).includes("PrivacyInfo.xcprivacy"), "複製清單裡沒有 PrivacyInfo.xcprivacy");
  const m = rb.match(/(\w+)\s*=\s*wgroup\.files\.find \{ \|x\| x\.path == 'PrivacyInfo\.xcprivacy' \} \|\| wgroup\.new_reference\('PrivacyInfo\.xcprivacy'\)/);
  assert.ok(m, "沒在小工具群組（wgroup）裡加 PrivacyInfo.xcprivacy 的參照");
  assert.match(rb, new RegExp("\\bwidget\\.resources_build_phase\\.add_file_reference\\(" + m[1] + "\\b"), "沒加進小工具 target（widget）的 resources_build_phase");
});
