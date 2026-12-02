/* W159（12/03）古戰場「同一戰役換難度變質」：開發者選「題目固定，難度只調提示」。
   殘局仗每一場固定一題，一律照「入局」（第 2 檔、預設難度）的題目範圍挑；換難度不再換題（提示次數照舊由 07-legend hintInfo 照難度給）。
   用真的 07g-battle.js battlePicks（含 battleHash、battlePlanIds）跑合成題庫：五個難度挑到的題要一模一樣，而且等於修之前「入局」挑到的題（老玩家在入局看到的題不變）。
   最後一項是改壞驗證：換回照目前難度挑，檢查要紅（原版當對照組要綠）。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = (f) => fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", f), "utf8").replace(/\r\n/g, "\n");
const SRC = M("07g-battle.js"), MORE = M("07o-shipmore.js"), SAVE = M("05b-save.js");
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };
const PICK = (src) => cut(src, "function battlePlanIds(", "/* 守城、讓子在這個航行難度的設定");
const DIFFSRC = cut(SAVE, "const DIFF=[", "\nconst diffNow=") ;

/* 合成題庫：題目難度 0～7 各 3 題，標籤都是 "a"；兩朝各 4 場殘局仗＋1 場守城 */
const items = []; for (let d = 0; d <= 7; d++) for (let j = 0; j < 3; j++) items.push({ id: `p${d}_${j}`, d, tree: 1 });
const tags = Object.fromEntries(items.map((P) => [P.id, ["a"]]));
const card = (e, n) => ({ id: `${e}_${n}`, lesson: "L" });
const B = { lessons: { L: [["a"]] }, eras: { qin: [card("qin", 1), card("qin", 2), card("qin", 3), card("qin", 4), { id: "qin_5", lesson: "L", play: { t: "hold", pos: "x" } }], han: [card("han", 1), card("han", 2), card("han", 3), card("han", 4)] } };
const D = { items, byId: Object.fromEntries(items.map((P) => [P.id, P])) };

function load(src = SRC) {
  const x = vm.createContext({ console, Math, JSON, Promise, Object, Array, Set, String, Number, store: { get: (k, d) => d, set() {} }, DN: 2 });
  vm.runInContext(DIFFSRC + "\nconst diffNow=()=>DN,diffOf=()=>DIFF[diffNow()-1];\nlet BATTLE_PK={};const SHIP_PLAN={},SHIP_ROUTE=[\"qin\",\"han\"];\n" +
    "const battleData=async()=>(" + JSON.stringify({ B, T: { tags }, D }) + ");const shipBank=async()=>0;const shipPuzzles=()=>[];const shipReserved=()=>[];const cjReserved=()=>[];\n" +
    "const battleMode=c=>(c&&c.play&&c.play.t)||\"puzzle\";\n" + PICK(src) + "\n;this.__PK=()=>BATTLE_PK;", x);
  return x;
}
async function picksAt(src, dn) { const x = load(src); x.DN = dn; const out = {}; for (const e of ["qin", "han"]) out[e] = [...await vm.runInContext(`battlePicks(${JSON.stringify(e)})`, x)]; return out }

/* 修之前的寫法（照目前難度挑）：改壞驗證、跟「修前入局」比對用 */
const OLD = (s) => {
  const t = s.replace(/const BTL_PK_DN=2,battlePkKey=k=>k\+"\|"\+BTL_PK_DN;\n/, "")
    .replace('dn=BTL_PK_DN,key=battlePkKey(k);', 'dn=diffNow(),key=k+"|"+dn;')
    .replace("[lo,hi]=DIFF[BTL_PK_DN-1].band;", "[lo,hi]=diffOf().band;");
  return t;
};

test("五個難度挑到的殘局題一模一樣（同一場仗不再換題）", async () => {
  const base = await picksAt(SRC, 1);
  assert.ok(base.qin.slice(0, 4).every(Boolean) && base.han.every(Boolean), "每一場殘局仗都要配到題");
  assert.equal(base.qin[4], null, "守城那場不配題");
  for (let d = 2; d <= 5; d++) assert.deepEqual(await picksAt(SRC, d), base, "難度 " + d + " 跟聽書挑到的題要一樣");
});

test("固定的題＝修之前「入局」挑到的題（預設難度的玩家看到的題不變），而且在入局的題目範圍內", async () => {
  const now = await picksAt(SRC, 4), old2 = await picksAt(OLD(SRC), 2);
  assert.deepEqual(now, old2);
  const [lo, hi] = vm.runInContext("DIFF[1].band", load());
  for (const id of [...now.qin, ...now.han].filter(Boolean)) { const d = D.byId[id].d; assert.ok(d >= lo && d <= hi, id + " 難度 " + d + " 不在入局範圍 " + lo + "～" + hi) }
});

test("〔原始碼〕開題、軍師盤面、星槎加練避題都用同一個固定鍵；說明頁寫明題目固定、聽書少讓一檔", () => {
  assert.ok(/const pk=BATTLE_PK\[battlePkKey\(k\)\];/.test(SRC), "battleXM 要用固定鍵");
  assert.ok(/BATTLE_PK\[battlePkKey\(k\)\]\|\|\[\]\)\[i\]/.test(SRC), "battleCouncilPos 要用固定鍵");
  assert.ok(!/BATTLE_PK\[k\+"\|"\+diffNow\(\)\]/.test(SRC), "07g-battle.js 不能再用目前難度當鍵");
  assert.ok(/const dn="\|"\+\(typeof BTL_PK_DN==="number"\?BTL_PK_DN:diffNow\(\)\);/.test(MORE), "07o-shipmore 避開古戰場用過的題，要照固定鍵找");
  assert.ok(SRC.includes("殘局題每個難度都是同一題，🎚 難度只改每天送幾次提示") && SRC.includes("聽書難度少讓一檔"), "說明頁要寫明");
  assert.ok(!SRC.includes("題目和電腦強度照"), "舊說法「題目和電腦強度照難度」要拿掉");
});

test("改壞驗證：換回照目前難度挑，第一項要紅；原版當對照組要綠", async () => {
  const bad = OLD(SRC);
  assert.notEqual(bad, SRC, "改壞有套上");
  assert.ok(bad.includes("[lo,hi]=diffOf().band;") && bad.includes('dn=diffNow(),key=k+"|"+dn;') && !bad.includes("BTL_PK_DN"), "改壞要換回三處");
  console.log("改壞：拿掉 BTL_PK_DN、battlePicks 改回 dn=diffNow()、題目範圍改回 diffOf().band；對照組＝原版");
  const a = await picksAt(bad, 1), b = await picksAt(bad, 5);
  assert.notDeepEqual(a, b, "照目前難度挑時，聽書和千秋挑到的題要不同（合成題庫故意讓它不同）");
  assert.deepEqual(await picksAt(SRC, 1), await picksAt(SRC, 5));
});
