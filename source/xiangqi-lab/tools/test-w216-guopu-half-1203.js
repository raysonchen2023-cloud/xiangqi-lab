/* W216（12/03）古譜補半頁：《適情雅趣》第 165 局〈遇水疊橋〉（開發者 11/30 選單選第 165 局；12/3 選單選「兵六進一也讓玩家走（紅 4 步）」）。
   m/07z8b-guopu.js：前半照古譜播 8 步，後半最後 4 步紅方著法（兵六進一 → 俥四平六 → 俥八進一 → 俥八平七）遮起來讓玩家補，玩家每一步用規則引擎（XQCore）窮舉核對；
   撕頁處第一步即時窮舉太慢，App 查 GPB.FIRST 表，這裡用 gpbOk 對全部候選完整窮舉一次，核對那張表（約 15 秒）。
   行為：07z8b-guopu.js 整支在 vm 跑（XQCore 用網站的 core.js、局面用網站的 data/shiqingyaqu.json），呼叫 gpbSplit／gpbOk／gpbReply／gpbChip；
   入口、路由與「第一步查表」的接線用原始碼比對（標〔原始碼〕）；最後一項是改壞驗證。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const SITE = path.join(__dirname, "..", "site");
const SRC = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "07z8b-guopu.js"), "utf8");
const SHELL = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "02-shell.js"), "utf8");
const DB = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m", "10-db.js"), "utf8");
const MHTML = fs.readFileSync(path.join(ROOT, "xiangqi-db", "m.html"), "utf8");
const C = require(path.join(SITE, "core.js"));
const BOOK = JSON.parse(fs.readFileSync(path.join(SITE, "data", "shiqingyaqu.json"), "utf8"));
const IT = BOOK.items.find((x) => x.id === "sq165");
const N = 4, RED = ["兵六進一", "俥四平六", "俥八進一", "俥八平七"];

function load(src, en) {
  const c = { XQCore: C, tmxEn: () => !!en, tmxW: (cn) => "W:" + cn,
    document: { createElement: (t) => ({ tag: t, style: {}, className: "", textContent: "", onclick: null }) } };
  vm.createContext(c);
  vm.runInContext(src + ";this.split0=gpbSplit;this.ok=gpbOk;this.reply=gpbReply;this.chip=gpbChip;this.first=gpbFirst;this.GPB0=GPB;", c);
  /* vm 裡的陣列跟這邊不是同一個 Array，比對前轉一手 */
  c.split = (it, n) => JSON.parse(JSON.stringify(c.split0(it, n)));
  c.GPB = JSON.parse(JSON.stringify(c.GPB0));
  return c;
}
/* 照古譜走完後半：每一步紅方都要判過，黑方照古譜應 */
function playBook(g) {
  const P = g.split(IT, N); let b = P.mid.slice(), r = N; const res = [];
  for (let k = 0; k < N; k++) {
    const m = P.hidden[2 * k]; res.push(g.ok(b, P.me, m.f, m.t, r)); b = C.make(b, m.f, m.t); r--;
    if (k < N - 1) { const bk = P.hidden[2 * k + 1], rp = g.reply(b, P.me, r, bk); res.push(!!rp && rp.f === bk.f && rp.t === bk.t); b = C.make(b, rp.f, rp.t); }
  }
  return { res, b, P };
}
/* 撕頁處所有合法紅著，完整窮舉判過的有哪些（同一輪共用局面快取） */
function passFirst(g) {
  const P = g.split(IT, N), M = new Map();
  return C.legal(P.mid, P.me).filter(([f, t]) => g.ok(P.mid, P.me, f, t, N, M)).map(([f, t]) => C.notate(P.mid, f, t)).sort();
}
let FULL = null;
const full = () => FULL || (FULL = passFirst(load(SRC)));

test("第 165 局資料在倉庫裡，遮起來的確實是最後 4 步紅方著法（兵六進一 → 俥四平六 → 俥八進一 → 俥八平七），中間夾黑方 3 步應著（含黑馬吃兵）", () => {
  assert.ok(IT, "data/shiqingyaqu.json 有 sq165");
  assert.equal(IT.no, 165); assert.equal(IT.title, "遇水疊橋");
  const g = load(SRC), P = g.split(IT, g.GPB.N);
  assert.equal(g.GPB.N, 4); assert.equal(g.GPB.C, "shiqingyaqu"); assert.equal(g.GPB.ID, "sq165");
  assert.equal(IT.lines[0].moves.length, 15, "古譜共 15 步");
  assert.equal(P.shown.length, 8, "前半播 8 步");
  assert.equal(P.hidden.length, 7, "後半遮 7 步（紅 4、黑 3）");
  assert.equal(P.me, "r", "補的是紅方");
  assert.deepEqual(P.hidden.filter((m) => m.s === "r").map((m) => m.cn), RED);
  assert.deepEqual(P.hidden.filter((m) => m.s === "b").map((m) => m.cn), ["馬6進4", "車4退6", "象1退3"]);
  assert.equal(P.hidden[1].t, P.hidden[0].t, "黑馬吃的就是剛進的兵（遮在後半裡）");
  assert.deepEqual(P.shown.slice(-2).map((m) => m.cn), ["兵六進一", "車4進2"], "前半最後是第一次兵六進一、黑車吃炮");
  /* 前半＋後半接起來＝原譜 */
  assert.deepEqual(P.shown.concat(P.hidden).map((m) => [m.f, m.t]), IT.lines[0].moves);
  let b = IT.board.slice(); for (const [f, t] of IT.lines[0].moves.slice(0, 8)) b = C.make(b, f, t);
  assert.deepEqual(P.mid, b, "撕頁處＝走完前 8 步的局面");
  assert.equal(C.legal(P.end, "b").length, 0, "古譜走完黑方沒有合法著法（將死）");
  assert.ok(C.inCheck(P.end, "b"));
  assert.ok(C.inCheck(C.make(P.mid, P.hidden[0].f, P.hidden[0].t), "b"), "兵六進一是將軍（兵進到將的正前方，黑馬只好吃兵）");
});

test("古譜解法每一步都判過，黑方照古譜應；最後將死", () => {
  const g = load(SRC), { res, b } = playBook(g);
  assert.deepEqual(res, [true, true, true, true, true, true, true]);
  assert.equal(C.legal(b, "b").length, 0);
});

test("撕頁處完整窮舉：成立的第一步是兵六進一、俥四平六兩種，App 用的 GPB.FIRST 表跟窮舉結果一致", () => {
  const g = load(SRC), P = g.split(IT, N);
  assert.deepEqual(full(), ["俥四平六", "兵六進一"].sort(), "窮舉：4 步內必殺的第一步只有這兩種");
  const tab = g.GPB.FIRST.map(([f, t]) => C.notate(P.mid, f, t)).sort();
  assert.deepEqual(tab, full(), "表＝窮舉結果");
  for (const [f, t] of C.legal(P.mid, "r")) assert.equal(g.first(f, t), full().includes(C.notate(P.mid, f, t)), C.notate(P.mid, f, t));
});

test("明顯錯的著法判不過：撕頁處太早雙車錯、不將軍的閒著、不合法的著法、第二步亂走都不過", () => {
  const g = load(SRC), P = g.split(IT, N), F = full();
  const find = (b, cn) => C.legal(b, "r").find(([f, t]) => C.notate(b, f, t) === cn);
  const early = find(P.mid, "俥八平七"); assert.ok(early, "俥八平七在撕頁處是合法著法"); assert.ok(!F.includes("俥八平七"), "太早雙車錯不成立");
  assert.equal(g.first(early[0], early[1]), false);
  assert.equal(C.legal(P.mid, "r").filter(([f]) => P.mid[f] === "K").length, 0, "帥在撕頁處沒有合法著法");
  const quiet = C.legal(P.mid, "r").filter(([f, t]) => !C.inCheck(C.make(P.mid, f, t), "b")).map(([f, t]) => C.notate(P.mid, f, t));
  assert.ok(quiet.length > 5, "有不少閒著");
  assert.ok(!quiet.includes("兵六進一"), "兵六進一是將軍，不在閒著裡");
  assert.deepEqual(quiet.filter((x) => F.includes(x)), [], "閒著一個都不成立");
  /* 不合法：從空格走 */
  const empty = P.mid.findIndex((x) => !x); assert.equal(g.ok(P.mid, "r", empty, empty + 1, N), false);
  /* 第一步兵六進一、黑馬吃兵之後：古譜的俥四平六過、其他大多不過；沒有剩下的步數不算 */
  let b = C.make(P.mid, P.hidden[0].f, P.hidden[0].t); b = C.make(b, P.hidden[1].f, P.hidden[1].t);
  assert.equal(g.ok(b, "r", P.hidden[2].f, P.hidden[2].t, 3), true);
  const bad2 = C.legal(b, "r").filter(([f, t]) => !(f === P.hidden[2].f && t === P.hidden[2].t) && !g.ok(b, "r", f, t, 3));
  assert.ok(bad2.length > 5, "第二步其他著法大多不成立");
  assert.equal(g.ok(b, "r", P.hidden[2].f, P.hidden[2].t, 0), false, "沒有剩下的步數就不算");
});

test("玩家走出古譜以外（第一步走俥四平六）：黑方挑最頑強的合法應著，紅方照樣能在剩下 3 步內殺", () => {
  const g = load(SRC), P = g.split(IT, N);
  const m = C.legal(P.mid, "r").find(([f, t]) => C.notate(P.mid, f, t) === "俥四平六");
  const b1 = C.make(P.mid, m[0], m[1]);
  const rp = g.reply(b1, "r", 3, null);
  assert.ok(rp && C.legal(b1, "b").some(([f, t]) => f === rp.f && t === rp.t), "應著合法");
  const b2 = C.make(b1, rp.f, rp.t);
  assert.ok(C.legal(b2, "r").some(([f, t]) => g.ok(b2, "r", f, t, 3)), "紅方還有成立的著法");
  /* 古譜應著不合法時不照抄 */
  const rp2 = g.reply(b1, "r", 3, { f: 0, t: 1 });
  assert.ok(!(rp2.f === 0 && rp2.t === 1));
});

test("入口晶片只在第 165 局出現；英文模式給英文", () => {
  const zh = load(SRC, false), en = load(SRC, true);
  assert.equal(zh.chip("shiqingyaqu", "sq045"), null, "同名第 45 局沒有");
  assert.equal(zh.chip("juzhongmi", "sq165"), null);
  const a = zh.chip("shiqingyaqu", "sq165"); assert.ok(a); assert.match(a.textContent, /補半頁/);
  const b = en.chip("shiqingyaqu", "sq165"); assert.ok(b); assert.ok(!/[㐀-鿿]/.test(b.textContent), "英文模式晶片沒有中文"); assert.match(b.textContent, /Fill the missing half/);
});

test("〔原始碼〕路由 #/lab/guopu 接到 GpbPage、棋譜庫檢視頁呼叫 gpbChip、m.html 引入新檔；第一步查表、之後即時窮舉；開場說明不再寫送掉兵", () => {
  assert.match(SHELL, /p\[1\]==="guopu"&&typeof GpbPage==="function"\)return screen=GpbPage\(v\)/);
  assert.match(DB, /typeof gpbChip==="function"\)\{const gb=gpbChip\(c,id\);if\(gb\)ab\.append\(gb\)\}/);
  assert.match(MHTML, /\/\/#include m\/07z8b-guopu\.js\n/);
  assert.match(SRC, /GPB=\{C:"shiqingyaqu",ID:"sq165",N:4,ROUTE:"#\/lab\/guopu",FIRST:/);
  assert.match(SRC, /const okm=k===0\?\(C\.legal\(b,P\.me\)\.some\(\(\[x,y\]\)=>x===f&&y===t\)&&gpbFirst\(f,t\)\):gpbOk\(b,P\.me,f,t,r\);/);
  assert.ok(SRC.includes("紅方先後送掉炮、相、炮：黑車被引到紅方這邊。"));
  assert.ok(SRC.includes("Red has given away a cannon, a minister and another cannon: the black chariot is lured to Red's side."));
  assert.ok(!/送掉炮、相、炮、兵/.test(SRC) && !/and a pawn/.test(SRC), "兵還沒送，不能寫送掉兵");
  assert.ok(!/comments/.test(SRC), "不用書上的評註（W290）");
  assert.ok(!/\r/.test(SRC), "LF 換行");
});

test("改壞驗證：遮錯步數、判定一律放行、窮舉只看一層、應著不照古譜、查表少一種，上面的測試會紅", () => {
  /* ① 遮 9 步（2n+1 而不是 2n−1）：遮起來的變成最後 5 步紅著 */
  const bad1 = SRC.replace("h=mv.length-(2*n-1)", "h=mv.length-(2*n+1)");
  assert.notEqual(bad1, SRC, "改壞①有套上");
  assert.notDeepEqual(load(bad1).split(IT, N).hidden.filter((m) => m.s === "r").map((m) => m.cn), RED);
  /* ② 判定一律放行：明顯錯的著法也過 */
  const bad2 = SRC.replace("const nb=C.make(b,f,t),R=C.legal(nb,o);if(!R.length)return true;", "return true;");
  assert.notEqual(bad2, SRC, "改壞②有套上");
  assert.notDeepEqual(passFirst(load(bad2)), full(), "改壞後成立的第一步不只兩種");
  /* ③ 窮舉只看一層（n>1 那段拿掉）：古譜第一步就判不過 */
  const bad3 = SRC.replace("M=M||new Map();return n>1&&R.every(([x,y])=>gpbWin(C.make(nb,x,y),s,n-1,M))}", "return false}");
  assert.notEqual(bad3, SRC, "改壞③有套上");
  assert.notDeepEqual(playBook(load(bad3)).res, [true, true, true, true, true, true, true]);
  /* ④ 不照古譜應：黑方應著跟古譜不同 */
  const bad4 = SRC.replace("if(book&&R.some(([f,t])=>f===book.f&&t===book.t))return{f:book.f,t:book.t};", "");
  assert.notEqual(bad4, SRC, "改壞④有套上");
  assert.notDeepEqual(playBook(load(bad4)).res, [true, true, true, true, true, true, true]);
  /* ⑤ 查表少了兵六進一：表跟窮舉對不上 */
  const bad5 = SRC.replace("FIRST:[[21,12],[14,12]]", "FIRST:[[14,12]]");
  assert.notEqual(bad5, SRC, "改壞⑤有套上");
  const g5 = load(bad5), P5 = g5.split(IT, N);
  assert.notDeepEqual(g5.GPB.FIRST.map(([f, t]) => C.notate(P5.mid, f, t)).sort(), full());
  assert.equal(g5.first(P5.hidden[0].f, P5.hidden[0].t), false, "古譜的兵六進一會被判錯");
});
