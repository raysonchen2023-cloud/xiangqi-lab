/* W349（12/04）：客簿書頁的說明文字（「可邀請 0」底下「目前只有你在線上。請朋友打開象棋千秋…」）在手機上第四行被切掉。
   原因：07x3-rostermap.js 排頁時說明文字固定佔三列（每列 20px＝60px，行高 13×1.45＝18.85px，只排得下三行），書頁窄時這句要四、五行。
   改成 mfMsgRows 照書頁寬度和字數算列數。這支測試直接從程式取出 mfMsgRows、lay 實跑。 */
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07x3-rostermap.js"), "utf8");
function grab(head) { const i = SRC.indexOf(head); assert.ok(i >= 0, "找不到 " + head); const j = SRC.indexOf("\n  /*", i); return SRC.slice(i, j) }
const MSG = "目前只有你在線上。請朋友打開象棋千秋（按右上角 📤 分享），他們就會出現在這裡。";
const EN = "Only you are online. Ask friends to open Xiangqi Qianqiu (tap 📤 Share at the top right) and they'll show up here.";
function load(lang) {
  const doc = { documentElement: { lang } };
  return new Function("document", "I18N_EN", grab("const mfMsgRows=") + ";" + grab("const lay=") + ";return{mfMsgRows,lay}")(doc, { [MSG]: EN });
}
const LINE = 13 * 1.45;

test("截圖那支手機（書頁約 130px 寬）：列高夠放下整句，不再固定三列", () => {
  const { mfMsgRows } = load("zh-Hant"), w = 130, rh = 20, R = 12;
  const rows = mfMsgRows(MSG, w, rh, R);
  assert.ok(rows > 3, "這麼窄要超過三列，拿到 " + rows);
  let px = 0; for (const ch of MSG) px += ch.codePointAt(0) >= 0x2e80 ? 13 : 7.2;
  const lines = Math.ceil(px / (w - 14));
  assert.ok(rows * rh >= lines * LINE, `列高 ${rows * rh}px 要放得下 ${lines} 行（${(lines * LINE).toFixed(1)}px）`);
});

test("書頁寬時列數少一點，最少兩列；最多一整頁", () => {
  const { mfMsgRows } = load("zh-Hant");
  assert.ok(mfMsgRows(MSG, 400, 20, 12) < mfMsgRows(MSG, 130, 20, 12));
  assert.equal(mfMsgRows("連線中", 400, 20, 12), 2);
  assert.equal(mfMsgRows(MSG, 60, 20, 4), 4, "超過一頁就以一頁為限");
});

test("英文介面照英文長度算（英文比中文長，列數不少於中文）", () => {
  const zh = load("zh-Hant").mfMsgRows(MSG, 130, 20, 12), en = load("en").mfMsgRows(MSG, 130, 20, 12);
  assert.ok(en >= zh, `英文 ${en} 列、中文 ${zh} 列`);
});

test("排頁 lay 照每則說明自己的列數換頁；畫的時候帶 grid-row:span", () => {
  const { lay } = load("zh-Hant");
  const pages = lay([{ h: "可邀請 0" }, { m: MSG, r: 6 }], 1, 6);
  assert.equal(pages.length, 2, "標題一列＋說明六列放不進一頁六列，說明換到下一頁");
  assert.deepEqual(pages[1].map(e => e.r), [6]);
  assert.equal(lay([{ h: "可邀請 0" }, { m: MSG, r: 5 }], 1, 6).length, 1);
  assert.match(SRC, /class="mf-m" style="grid-row:span \$\{e\.r\|\|3\}"/);
  assert.match(SRC, /E\.forEach\(e=>\{if\(e\.m\)e\.r=mfMsgRows\(e\.m,mw,rh,R\)\}\);S\.pages=lay\(E,C,R\)/);
});
