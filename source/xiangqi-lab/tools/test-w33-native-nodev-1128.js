// W33（P1，App Store 審查準則 2.3.1：不能有隱藏或沒寫明的功能）：原生 App（iOS、Android）裡打不開開發者模式，鎖住現況。
// 原生版判定：window.XQ_NATIVE 或 User-Agent 含 XQQianqiuApp/（00-util xqNat、05-settings setNat）。
// 12/02 第二步（網頁那一半；開發者 11/20 定案「網頁、Android、iOS 三版都移除」）：發布的三版（XQ_OFFLINE=true）一律不是開發者模式，只有本機開發伺服器 /m（OFF=false）是。
// ① DEVMODE／DEVUNLOCK／DEVTOOLS 在原生、手機網頁發布版一律 false，就算存檔被寫成 devMode、dvtUnlock、dvtTools 都是 true（vm 實跑 02-shell 的原文）；本機 /m 照舊是（對照組）。
// ② 設定頁沒有「開發者模式」開關；③ #/fbadmin（意見回饋管理）原生直接回首頁；④ 整個 m/ 沒有開發者登入（devLogin、DEV_HASH），也沒有地方把 devMode 設成 true。
// 用法 node --test xiangqi-lab/tools/test-w33-native-nodev-1128.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (p) => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const SHELL = M("02-shell.js"), SET = M("05-settings.js"), UTIL = M("00-util.js");
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j + b.length) };

function env({ nat = false, ua = "", off = true }) {
  const mem = { devMode: true, dvtUnlock: true, dvtTools: true };
  const c = vm.createContext({ window: { XQ_NATIVE: nat || undefined }, navigator: { userAgent: ua }, OFF: off,
    store: { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v } } });
  vm.runInContext(cut(UTIL, "function xqNat(){", "catch(e){return false}}") + "\n" + cut(SET, "function setNat(){", "catch(e){return false}}") + "\n" +
    cut(SHELL, "const DEVMODE=", ";") + "\n" + cut(SHELL, "const DEVUNLOCK=", ";") + "\n" + cut(SHELL, "const DEVTOOLS=", ";") + "\nthis.R={DEVMODE:DEVMODE(),DEVUNLOCK:DEVUNLOCK(),DEVTOOLS:DEVTOOLS()};", c);
  return c.R;
}

test("原生 App：存檔把 devMode、dvtUnlock、dvtTools 都寫成 true，開發者模式和小工具還是打不開（XQ_NATIVE、User-Agent 兩種判定都算）", () => {
  for (const e of [{ nat: true }, { ua: "Mozilla/5.0 XQQianqiuApp/20261127" }]) {
    const R = env(e);
    assert.deepEqual({ ...R }, { DEVMODE: false, DEVUNLOCK: false, DEVTOOLS: false }, JSON.stringify(e));
  }
});

test("手機網頁發布版（XQ_OFFLINE=true）：存檔把三個都寫成 true，開發者模式和小工具也打不開", () => {
  const R = env({});
  assert.deepEqual({ ...R }, { DEVMODE: false, DEVUNLOCK: false, DEVTOOLS: false });
});

test("對照組：本機開發伺服器 /m（OFF=false）照舊是開發者模式，測試台兩個開關照存檔（測試真的有跑到那段判斷）", () => {
  const R = env({ off: false });
  assert.deepEqual({ ...R }, { DEVMODE: true, DEVUNLOCK: true, DEVTOOLS: true });
});

test("設定頁沒有「開發者模式」開關；意見回饋管理、測試台入口只畫在本機 /m（!OFF 分支），發布版看不到", () => {
  assert.equal((SET.match(/<b>開發者模式<\/b>/g) || []).length, 0);
  assert.ok(!SET.includes('id="dm"'), "開關 #dm 拿掉了");
  assert.equal((SET.match(/data-sm-title="進階"/g) || []).length, 1, "進階段落只剩本機 /m 那一處");
  for (const id of ["cn", "rb"]) assert.ok(!SET.includes('id="' + id + '"'), "設定頁不畫 #" + id);
  const i = SET.indexOf("${!OFF?'<div class=\"sec-t\" id=\"devSec\""), j = SET.indexOf("</div>':\"\"}", i);
  assert.ok(i > 0 && j > i, "開發者段落用 !OFF 包住");
  for (const id of ["fa", "dvt"]) {
    const all = [...SET.matchAll(new RegExp('id="' + id + '"', "g"))].map((m) => m.index);
    assert.equal(all.length, 1, "#" + id + " 只畫一處"); assert.ok(all[0] > i && all[0] < j, "#" + id + " 在 !OFF 分支裡");
  }
  // 行為：把那段模板當成函式跑，本機 /m 有入口、發布版沒有
  const seg = SET.slice(i + 2, j + "</div>':\"\"".length);
  const run = (OFF) => new Function("OFF", "return (" + seg + ")")(OFF);
  assert.match(run(false), /id="dvt"/); assert.match(run(false), /id="fa"/);
  assert.equal(run(true), "");
});

test("DEVMODE 鎖死成 ()=>!OFF（不看存檔、網址參數或其他開關）", () => {
  assert.equal((SHELL.match(/const DEVMODE=/g) || []).length, 1);
  assert.match(SHELL, /\nconst DEVMODE=\(\)=>!OFF;\n/);
});

test("#/fbadmin（意見回饋管理）原生 App 直接回首頁", () => {
  assert.match(SHELL, /if\(p\[0\]==="fbadmin"\)\{if\(typeof xqNat==="function"&&xqNat\(\)\)\{navReplace\("#\/"\);return\}return screen=FbAdmin\(v\)\}/);
});

test("整個 m/ 沒有開發者登入（devLogin、DEV_HASH），也沒有地方把 devMode 設成 true", () => {
  const hits = [];
  for (const f of fs.readdirSync(path.join(__dirname, "../../xiangqi-db/m")).filter((f) => f.endsWith(".js"))) {
    const s = M(f);
    for (const re of [/store\.set\("devMode",\s*true\)/g, /\bdevLogin\b/g, /\bDEV_HASH\b/g, /\bdevHash\b/g]) for (const m of s.matchAll(re)) hits.push([f, m[0]]);
  }
  assert.deepEqual(hits, []);
});
