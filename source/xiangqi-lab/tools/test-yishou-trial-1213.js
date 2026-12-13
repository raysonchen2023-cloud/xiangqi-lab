/* 一手千秋・三戰試玩（12/13，Astra 交接 ASTRA-300.2；開發者選單選「接，先做三場 2D 試玩」）：07g3-yishou.js 的判斷純函式＋入口接線。
   ① 長坂：窮舉全部走法，只有「北驛→橋心→南驛→橋心」「南驛→橋心→北驛→橋心」兩條過關，先到哪一驛決定 cross。
   ② 赤壁：窮舉三道令的順序，承接北／南兩種車轍各有解，且魯肅摺的那一岸決定 harbor；接應只能當第三令、摺北摺南只能擇一。
   ③ 定軍山：照 Astra 原型「首三段難度每種初局各有一解，後兩段各容許兩種正確落點」；軍師提示的方位一定在解裡；harbor 會改變解。
   ④ 入口：m.html 載入 07g3、BattleGo 把 #/battle/yishou/<n> 轉給 YishouGo、三國戰役清單有入口；試玩不寫 battleSeal、修為（battleMark、xpAdd 都沒出現）。
   ⑤ 改壞驗證：拿掉長坂「第一步不能留在中間」、赤壁「摺岸只能一次」、定軍山「月盤跟著轉」各一處，都要抓得到。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = path.join(__dirname, "..", "..", "xiangqi-db");
const SRC = fs.readFileSync(path.join(M, "m", "07g3-yishou.js"), "utf8");
const load = (src) => { const c = {}; vm.runInNewContext(src + ";this.F={ysBridgeCan,ysBridgeOk,ysBridgeCross,ysCoastDist,ysCoastCan,ysCoastOk,ysCoastHarbor,ysPeak,ysPeakAt,ysPeakOk,ysPeakSolutions}", c); return c.F };

function problems(F) {
  const bad = [];
  /* ① 長坂：窮舉 */
  const wins = [];
  const walk = (r) => { if (r.length === 5) { if (F.ysBridgeOk(r)) wins.push(r.join("")); return } for (let y = 0; y < 3; y++) if (F.ysBridgeCan(r, y)) walk([...r, y]) };
  walk([1]);
  if (wins.sort().join(",") !== "10121,12101") bad.push("長坂：只能有北→中→南→中、南→中→北→中兩條過關，實得 " + wins.join(","));
  if (F.ysBridgeCross([1, 0, 1, 2, 1]) !== 0 || F.ysBridgeCross([1, 2, 1, 0, 1]) !== 1) bad.push("長坂：先到北驛 cross＝0、先到南驛＝1");
  if (F.ysBridgeCan([1], 3) || F.ysBridgeCan([1, 0], 2)) bad.push("長坂：不能出界、不能一步跨兩列");
  /* ② 赤壁：窮舉三道令 */
  for (const cross of [null, 0, 1]) {
    const ok = [];
    const go = (o) => { if (o.length === 3) { if (F.ysCoastOk(cross, o)) ok.push(o.join("")); return } for (let k = 0; k < 4; k++) if (F.ysCoastCan(o, k)) go([...o, k]) };
    go([]);
    const want = cross === 1 ? ["013", "103"] : ["023", "203"];
    if (ok.sort().join(",") !== want.join(",")) bad.push(`赤壁 cross=${cross}：解要是 ${want}，實得 ${ok}`);
    for (const s of ok) { const h = F.ysCoastHarbor(cross, s.split("").map(Number)); if (h !== (s.includes("1") ? 0 : 1)) bad.push(`赤壁：${s} 的 harbor 錯`) }
  }
  if (F.ysCoastCan([0, 1], 2) || F.ysCoastCan([0], 3) || F.ysCoastCan([1, 0, 3], 2)) bad.push("赤壁：摺北摺南只能擇一、接應只能當第三令、三令用完不能再下");
  /* ③ 定軍山 */
  for (let l = 0; l < 5; l++) for (const h of [null, 0, 1]) {
    const S = F.ysPeakSolutions(l, h), p = F.ysPeak(l, h);
    if (S.length !== (l < 3 ? 1 : 2)) bad.push(`定軍山 難度 ${l} 水痕 ${h}：解要有 ${l < 3 ? 1 : 2} 個，實得 ${S.length}`);
    if (!S.some(([a]) => a === p.key)) bad.push(`定軍山 難度 ${l}：軍師提示的方位不在解裡`);
    for (const [a, s, m] of S) if (!F.ysPeakOk(p, a, s, m)) bad.push(`定軍山 難度 ${l}：列出的解判不過`);
    for (let a = 0; a < 8; a++) for (const s of [-1, 1]) for (const m of p.dm ? [-1, 1] : [0]) if (F.ysPeakOk(p, a, s, m) && !S.some((x) => x[0] === a && x[1] === s && x[2] === m)) bad.push(`定軍山 難度 ${l}：有解沒列出`);
    if (F.ysPeakOk(p, -1, 1, 1) || F.ysPeakOk(p, p.key, 0, 0)) bad.push(`定軍山 難度 ${l}：沒選落點、沒轉盤不能過`);
  }
  for (let l = 0; l < 5; l++) if (JSON.stringify(F.ysPeakSolutions(l, 0)) === JSON.stringify(F.ysPeakSolutions(l, 1))) bad.push(`定軍山 難度 ${l}：赤壁水痕要改變解（不然三戰沒有相連）`);
  return bad;
}

test("一手千秋：長坂、赤壁、定軍山的判斷（窮舉）", () => { assert.deepEqual(problems(load(SRC)), []) });

test("一手千秋：入口接線，試玩不寫戰役進度、修為", () => {
  const html = fs.readFileSync(path.join(M, "m.html"), "utf8"), bt = fs.readFileSync(path.join(M, "m", "07g-battle.js"), "utf8");
  assert.ok(html.indexOf("//#include m/07g3-yishou.js") > html.indexOf("//#include m/07g-battle.js"), "m.html 要在 07g-battle 之後載入 07g3-yishou.js");
  assert.ok(bt.includes('function BattleGo(v,k,i){i=+i|0;if(k==="yishou"&&typeof YishouGo==="function")return YishouGo(v,i);'), "BattleGo 一進來就把 yishou 轉給 YishouGo（在朝代鎖、讀資料之前）");
  assert.ok(/k==="sanguo"&&typeof YishouGo==="function"\?`<a class="bt2-li bt2-ys" href="#\/battle\/yishou\/0"/.test(bt), "三國戰役清單要有入口");
  for (const w of ["battleMark", "battleSeals", "xpAdd", "localStorage", "store.set"]) assert.ok(!SRC.includes(w), "試玩不能寫進度：07g3 出現 " + w);
  assert.ok(SRC.includes('sessionStorage.setItem("ysTrial"'), "紀錄只放 sessionStorage");
});

test("改壞驗證：三處規則各拿掉一個要抓得到", () => {
  const cuts = [
    ["長坂第一步不能留在中間", "&&route[1]!==1}", "}"],
    ["赤壁摺岸只能一次", "if((k===1||k===2)&&orders.some(n=>n===1||n===2))return false;", ""],
    ["定軍山月盤跟著轉", "origM:ysMod(key-dy*dm-dx*couple)", "origM:ysMod(key-dy*dm)"],
  ];
  for (const [nm, a, b] of cuts) {
    assert.equal(SRC.split(a).length, 2, nm + "：改前的寫法要剛好出現一次");
    const P = problems(load(SRC.replace(a, b)));
    assert.ok(P.length > 0, nm + "：改壞了卻沒抓到");
  }
  assert.deepEqual(problems(load(SRC)), [], "對照組：原版照樣全過");
});
