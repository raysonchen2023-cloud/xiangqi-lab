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
    .replace("[lo,hi]=DIFF[BTL_PK_DN-1].band;", "[lo,hi]=diffOf().band;")
    .replace("shipReserved(D,BTL_PK_DN)", "shipReserved(D)")
    .replace(/FB\[e\]=\(\(typeof shipBuild[^;]*;\s*\/\*[^*]*\*\//, "FB[e]=(shipPuzzles(e)||[]).slice();");   /* #426 修正前的兩處（排除星槎題、後備題）也換回照目前難度 */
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
  /* W213：古戰場特製局（btsp-，07g-battle.js 的 BTSP，不在題庫）只准出現在秦第 1 場（qin_1 桂陵之戰），其餘照舊要在入局範圍 */
  const sp = [...now.qin, ...now.han].filter((id) => /^btsp-/.test(id || ""));
  assert.deepEqual(sp, now.qin[0] === "btsp-guiling" ? ["btsp-guiling"] : [], "特製局只能在秦第 1 場：" + sp.join("、"));
  for (const id of [...now.qin, ...now.han].filter((id) => id && !/^btsp-/.test(id))) { const d = D.byId[id].d; assert.ok(d >= lo && d <= hi, id + " 難度 " + d + " 不在入局範圍 " + lo + "～" + hi) }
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

/* ===== 12/03 #426 預驗（Windows Claude 2）抓到：排除的星槎題 shipReserved、後備題 shipPuzzles 照目前難度算，五檔還是會換題（12 朝只有 4 朝一樣）。
   修法：07f shipBuild／shipReserved 可指定難度（另存 SHIP_BANK_X，不蓋掉星槎本身用的 SHIP_BANK），07g battlePicks 兩處都傳 BTL_PK_DN。
   本機組站實跑（127.0.0.1、真的題庫）：難度 1～5 各跑 12 朝 battlePicks，12 朝 223 場全同；排除清單換回照目前難度的對照組 0 朝相同。 ===== */
const SHIPF = M2("07f-ship.js"), SB = cut2(SHIPF, "const shipKey=", "function shipBank(") + cut2(SHIPF, "function shipReserved(", "\n");
function M2(n) { return fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", n), "utf8").replace(/\r\n/g, "\n") }
function cut2(src, a, b) { const i = src.indexOf(a), j = src.indexOf(b, i + 1); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) }
/* 合成：只有船艙一站（classic），題目難度 0～7 各 2 題、第一步都是俥 */
function shipWorld(src) {
  const items = []; for (let d = 0; d <= 7; d++) for (let j = 0; j < 2; j++) items.push({ id: "s" + d + "_" + j, d, fen: "9/9/9/9/9/9/9/9/9/R8 w", side: "r", line: ["a0a1"] });
  const D = { items, byId: Object.fromEntries(items.map((P) => [P.id, P])) }, c = { Math, JSON, Object, Array, Set, String, Number, store: { v: 4, get(k, dflt) { return k === "diff" ? this.v : dflt } } };
  vm.createContext(c);
  vm.runInContext(DIFFSRC + "\nconst diffNow=()=>store.v,diffOf=()=>DIFF[diffNow()-1];let SHIP_BANK=null;const SHIP_ROUTE=[\"classic\"],SHIP_PLAN={},SHIP_LESSON={},SHIP_STOP={},WX_CHARS={},SHIP_PER=2,SHIP_PC={\"俥\":\"R\"};const shipPiece=()=>\"俥\",shipPlanIds=()=>null,cjReserved=()=>[];\n" + src + "\n;this.__bank=()=>SHIP_BANK;this.__x=()=>SHIP_BANK_X;", c);
  return { c, D };
}
test("〔#426 預驗〕shipBuild 指定難度：等於那個難度原本挑的題，而且不蓋掉目前難度星槎用的快取", () => {
  const W = shipWorld(SB);
  W.c.store.v = 4; const cur4 = JSON.parse(JSON.stringify(W.c.shipBuild(W.D).stops));
  const at2 = JSON.parse(JSON.stringify(W.c.shipBuild(W.D, 2).stops));
  assert.equal(W.c.__bank().key, "4|俥", "星槎自己的快取還是目前難度那份");
  assert.ok(W.c.__x()["2|俥"], "入局那份另存");
  assert.notDeepEqual(at2, cur4, "合成題庫故意讓兩檔挑到不同題");
  const V = shipWorld(SB); V.c.store.v = 2; assert.deepEqual(JSON.parse(JSON.stringify(V.c.shipBuild(V.D).stops)), at2, "指定 2＝難度 2 原本挑的題");
  assert.deepEqual(JSON.parse(JSON.stringify(W.c.shipReserved(W.D, 2))), JSON.parse(JSON.stringify(V.c.shipReserved(V.D))), "shipReserved 也照指定難度");
  W.c.store.v = 2; assert.equal(W.c.shipBuild(W.D, 2), W.c.__bank(), "指定的正好是目前難度：照舊用、寫回 SHIP_BANK");
});
test("〔原始碼〕battlePicks 排除星槎題、後備題都固定照入局（BTL_PK_DN）", () => {
  assert.ok(SRC.includes('shipReserved(D,BTL_PK_DN)'), "排除清單照入局");
  assert.ok(/FB\[e\]=\(\(typeof shipBuild==="function"\?\(\(\)=>\{try\{return shipBuild\(D,BTL_PK_DN\)\.stops\[e\]/.test(SRC), "後備題照入局");
  assert.ok(!/shipReserved\(D\)\)|shipPuzzles\(e\)/.test(PICK(SRC)), "battlePicks 裡不能再用目前難度那份");
});
test("改壞驗證（#426）：shipBuild 不理指定難度，入局那份就跟著目前難度變；原版當對照組要綠", () => {
  const bad = SB.replace("const cur=dn0==null||+dn0===diffNow(),", "const cur=true,");
  assert.notEqual(bad, SB, "改壞有套上"); console.log("改壞：shipBuild 一律當目前難度（不理 dn0）；對照組＝原版");
  const W = shipWorld(bad); W.c.store.v = 4; const a = JSON.stringify(W.c.shipBuild(W.D, 2).stops);
  const V = shipWorld(bad); V.c.store.v = 2; const b = JSON.stringify(V.c.shipBuild(V.D, 2).stops);
  assert.notEqual(a, b, "改壞後同樣指定 2，目前難度不同就挑到不同題");
  const G = shipWorld(SB); G.c.store.v = 4; const H = shipWorld(SB); H.c.store.v = 2;
  assert.equal(JSON.stringify(G.c.shipBuild(G.D, 2).stops), JSON.stringify(H.c.shipBuild(H.D, 2).stops));
});
