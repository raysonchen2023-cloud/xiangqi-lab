/* W349（12/04）：客簿書頁的說明文字（「可邀請 0」底下「目前只有你在線上。請朋友打開象棋千秋…」）在手機上第四行被切掉。
   原因：07x3-rostermap.js 排頁時說明文字固定佔三列（每列 20px＝60px，行高 13×1.45＝18.85px，只排得下三行），書頁窄時這句要四、五行。
   第一版：mfMsgRows 照書頁寬度和字數算列數。
   12/04 14:2x iMac Claude 2 預驗沒過：手機書頁本身只有 2～3 列（375 寬 66×60px、402 寬 73×65px），算出的列數被一頁上限壓回，文字照樣被切掉。
   第二版：mfMsgRows 回傳真正需要的列數；paint 把列數限在一頁內，放不下的標 cut，畫成截斷（-webkit-line-clamp）＋右下角記號，點一下或按 Enter 開小視窗看全文。
   這支測試直接從程式取出 mfMsgRows、lay 實跑，畫面部分看原始碼。 */
"use strict";
const test = require("node:test"), assert = require("node:assert"), fs = require("fs"), path = require("path");
const SRC = fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07x3-rostermap.js"), "utf8");
const MSG = "目前只有你在線上。請朋友打開象棋千秋（按右上角 📤 分享），他們就會出現在這裡。";
const EN = "Only you are online. Ask friends to open Xiangqi Qianqiu (tap 📤 Share at the top right) and they'll show up here.";
function load(lang, src) {
  const S0 = src || SRC, doc = { documentElement: { lang } };
  const grab = h => { const i = S0.indexOf(h); assert.ok(i >= 0, "找不到 " + h); return S0.slice(i, S0.indexOf("\n  /*", i)) };
  return new Function("document", "I18N_EN", grab("const mfMsgRows=") + ";" + grab("const lay=") + ";return{mfMsgRows,lay}")(doc, { [MSG]: EN });
}
const LINE = 13 * 1.45;
const has = (s, frag, why) => assert.ok(s.includes(frag), why + "：找不到 " + frag);

test("書頁約 130px 寬：列高夠放下整句，不再固定三列", () => {
  const { mfMsgRows } = load("zh-Hant"), w = 130, rh = 20, R = 12;
  const rows = mfMsgRows(MSG, w, rh, R);
  assert.ok(rows > 3, "這麼窄要超過三列，拿到 " + rows);
  let px = 0; for (const ch of MSG) px += ch.codePointAt(0) >= 0x2e80 ? 13 : 7.2;
  const lines = Math.ceil(px / (w - 14));
  assert.ok(rows * rh >= lines * LINE, `列高 ${rows * rh}px 要放得下 ${lines} 行（${(lines * LINE).toFixed(1)}px）`);
});

test("書頁寬時列數少一點，最少兩列；回傳真正需要的列數（一頁的上限交給 paint）", () => {
  const { mfMsgRows } = load("zh-Hant");
  assert.ok(mfMsgRows(MSG, 400, 20, 12) < mfMsgRows(MSG, 130, 20, 12));
  assert.equal(mfMsgRows("連線中", 400, 20, 12), 2);
  assert.ok(mfMsgRows(MSG, 60, 20, 4) > 4, "放不下一頁時要回報真正需要的列數，paint 才知道要截斷");
});

test("英文介面照英文長度算（英文比中文長，列數不少於中文）", () => {
  const zh = load("zh-Hant").mfMsgRows(MSG, 130, 20, 12), en = load("en").mfMsgRows(MSG, 130, 20, 12);
  assert.ok(en >= zh, `英文 ${en} 列、中文 ${zh} 列`);
});

test("排頁 lay 照每則說明自己的列數換頁；paint 把列數限在一頁內、超過的標 cut", () => {
  const { lay } = load("zh-Hant");
  const pages = lay([{ h: "可邀請 0" }, { m: MSG, r: 6 }], 1, 6);
  assert.equal(pages.length, 2, "標題一列＋說明六列放不進一頁六列，說明換到下一頁");
  assert.deepEqual(pages[1].map(e => e.r), [6]);
  assert.equal(lay([{ h: "可邀請 0" }, { m: MSG, r: 5 }], 1, 6).length, 1);
  has(SRC, 'class="mf-m" style="grid-row:span ${e.r||3}"', "放得下的照原樣畫");
  has(SRC, "E.forEach(e=>{if(e.m){const need=mfMsgRows(e.m,mw,rh,R);e.r=Math.min(R,need);e.cut=need>R}});S.pages=lay(E,C,R)", "paint 限一頁、標 cut");
});

test("預驗量到的手機書頁（66×60px、73×65px）：放不下就截斷，點一下或按 Enter 看全文", () => {
  const { mfMsgRows } = load("zh-Hant");
  for (const [w, h] of [[66, 60], [73, 65]]) {
    const rh = 20, R = Math.max(2, Math.floor((h - 6) / rh)), need = mfMsgRows(MSG, w, rh, R);
    assert.ok(need > R, `書頁 ${w}×${h} 只有 ${R} 列，這句要 ${need} 列，必須標成截斷`);
  }
  has(SRC, 'e.cut?`<div class="mf-m cut" role="button" tabindex="0" data-k="${sp+i}:${j}" aria-label="${esc(e.m)}" style="grid-row:span ${e.r};-webkit-line-clamp:${Math.max(1,Math.floor(e.r*rh/(13*1.45)))}">', "截斷的格子可點、可用鍵盤、讀全文、行數照列高");
  has(SRC, ".mf-m.cut{display:-webkit-box;-webkit-box-orient:vertical;cursor:pointer", "截斷樣式");
  has(SRC, 'g.querySelectorAll(".mf-m.cut").forEach(d=>{const go=ev=>', "綁點擊");
  has(SRC, 'modal(`<p class="mf-full">${esc(e.m)}</p>`,[["知道了"]])', "小視窗顯示全文（有跳脫）");
  has(SRC, 'd.onclick=go;d.onkeydown=ev=>{if(ev.key==="Enter"||ev.key===" ")go(ev)}', "滑鼠和鍵盤都能開");
});

test("改壞驗證：mfMsgRows 換回第一版（壓到一頁）就抓得到", () => {
  const NEW = "return Math.max(2,Math.ceil(lines*13*1.45/rh))};";
  has(SRC, NEW, "現行版");
  const OLD = SRC.replace(NEW, "return Math.max(2,Math.min(R,Math.ceil(lines*13*1.45/rh)))};");
  const { mfMsgRows } = load("zh-Hant", OLD);
  assert.equal(mfMsgRows(MSG, 66, 20, 2), 2, "第一版會壓回 2 列，截斷就不會出現");
});
