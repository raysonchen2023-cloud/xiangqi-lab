/* W216（12/03）古譜補半頁：《適情雅趣》第 165 局〈遇水疊橋〉（開發者 11/30 選單選第 165 局）。
   m/07z8b-guopu.js：前半照古譜播、後半最後 3 步紅方著法（俥四平六 → 俥八進一 → 俥八平七）遮起來讓玩家補，玩家每一步用規則引擎（XQCore）窮舉核對。
   行為：07z8b-guopu.js 整支在 vm 跑（XQCore 用網站的 core.js、局面用網站的 data/shiqingyaqu.json），呼叫 gpbSplit／gpbOk／gpbReply／gpbChip；
   入口與路由用原始碼比對（標〔原始碼〕）；最後一項是改壞驗證。 */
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

function load(src, en) {
  const c = { XQCore: C, tmxEn: () => !!en, tmxW: (cn) => "W:" + cn,
    document: { createElement: (t) => ({ tag: t, style: {}, className: "", textContent: "", onclick: null }) } };
  vm.createContext(c);
  vm.runInContext(src + ";this.split0=gpbSplit;this.ok=gpbOk;this.reply=gpbReply;this.chip=gpbChip;this.GPB=GPB;", c);
  /* vm 裡的陣列跟這邊不是同一個 Array，比對前轉一手 */
  c.split = (it, n) => JSON.parse(JSON.stringify(c.split0(it, n)));
  return c;
}
/* 照古譜走完後半：每一步紅方都要判過，黑方照古譜應 */
function playBook(g) {
  const P = g.split(IT, 3); let b = P.mid.slice(), r = 3; const res = [];
  for (let k = 0; k < 3; k++) {
    const m = P.hidden[2 * k]; res.push(g.ok(b, P.me, m.f, m.t, r)); b = C.make(b, m.f, m.t); r--;
    if (k < 2) { const bk = P.hidden[2 * k + 1], rp = g.reply(b, P.me, r, bk); res.push(rp && rp.f === bk.f && rp.t === bk.t); b = C.make(b, rp.f, rp.t); }
  }
  return { res, b, P };
}
/* 遮起來之前那一步（撕掉的地方）所有合法紅著裡，判過的有哪些 */
function passFirst(g) {
  const P = g.split(IT, 3);
  return C.legal(P.mid, P.me).filter(([f, t]) => g.ok(P.mid, P.me, f, t, 3)).map(([f, t]) => C.notate(P.mid, f, t));
}

test("第 165 局資料在倉庫裡，遮起來的確實是最後 3 步紅方著法（兵六進一、黑馬吃兵之後：俥四平六 → 俥八進一 → 俥八平七）", () => {
  assert.ok(IT, "data/shiqingyaqu.json 有 sq165");
  assert.equal(IT.no, 165); assert.equal(IT.title, "遇水疊橋");
  const g = load(SRC), P = g.split(IT, g.GPB.N);
  assert.equal(g.GPB.N, 3); assert.equal(g.GPB.C, "shiqingyaqu"); assert.equal(g.GPB.ID, "sq165");
  const all = IT.lines[0].moves.length;
  assert.equal(all, 15, "古譜共 15 步");
  assert.equal(P.shown.length, 10, "前半播 10 步");
  assert.equal(P.hidden.length, 5, "後半遮 5 步（紅 3、黑 2）");
  assert.equal(P.me, "r", "補的是紅方");
  assert.deepEqual(P.hidden.filter((m) => m.s === "r").map((m) => m.cn), ["俥四平六", "俥八進一", "俥八平七"]);
  assert.deepEqual(P.shown.slice(-2).map((m) => m.cn), ["兵六進一", "馬6進4"], "前半最後是兵六進一佈局、黑馬吃兵");
  assert.equal(P.shown[P.shown.length - 1].t, P.shown[P.shown.length - 2].t, "黑馬吃的就是剛進的兵");
  /* 前半＋後半接起來＝原譜 */
  const seq = P.shown.concat(P.hidden).map((m) => [m.f, m.t]);
  assert.deepEqual(seq, IT.lines[0].moves);
  let b = IT.board.slice(); for (const [f, t] of IT.lines[0].moves.slice(0, 10)) b = C.make(b, f, t);
  assert.deepEqual(P.mid, b, "撕掉的地方＝走完前 10 步的局面");
  assert.equal(C.legal(P.end, "b").length, 0, "古譜走完黑方沒有合法著法（將死）");
  assert.ok(C.inCheck(P.end, "b"));
});

test("古譜解法每一步都判過，黑方照古譜應；最後將死", () => {
  const g = load(SRC), { res, b } = playBook(g);
  assert.deepEqual(res, [true, true, true, true, true]);
  assert.equal(C.legal(b, "b").length, 0);
});

test("明顯錯的著法判不過：撕掉的地方只有古譜那一步成立（引擎窮舉）；走錯第二步、不將軍的閒著、不合法的著法都不過", () => {
  const g = load(SRC), P = g.split(IT, 3);
  assert.deepEqual(passFirst(g), ["俥四平六"], "第一步只有古譜的俥四平六成立");
  const find = (b, cn) => C.legal(b, "r").find(([f, t]) => C.notate(b, f, t) === cn);
  /* 直接雙車錯（俥八平七）太早：不成立 */
  const early = find(P.mid, "俥八平七"); assert.ok(early, "俥八平七在撕掉的地方是合法著法"); assert.equal(g.ok(P.mid, "r", early[0], early[1], 3), false);
  /* 不將軍的閒著（帥在這個局面沒有合法著法） */
  assert.equal(C.legal(P.mid, "r").filter(([f]) => P.mid[f] === "K").length, 0);
  const quiet = C.legal(P.mid, "r").filter(([f, t]) => !C.inCheck(C.make(P.mid, f, t), "b"));
  assert.ok(quiet.length > 5, "有不少閒著");
  for (const [f, t] of quiet) assert.equal(g.ok(P.mid, "r", f, t, 3), false, C.notate(P.mid, f, t) + " 不該判過");
  /* 不合法：從空格走、走到自己的子上 */
  const empty = P.mid.findIndex((x) => !x); assert.equal(g.ok(P.mid, "r", empty, empty + 1, 3), false);
  /* 第一步對了、第二步亂走（俥八平七吃象太早）不過；第二步的古譜著法過 */
  let b = C.make(P.mid, P.hidden[0].f, P.hidden[0].t); b = C.make(b, P.hidden[1].f, P.hidden[1].t);
  assert.equal(g.ok(b, "r", P.hidden[2].f, P.hidden[2].t, 2), true);
  const bad2 = C.legal(b, "r").filter(([f, t]) => !(f === P.hidden[2].f && t === P.hidden[2].t) && !g.ok(b, "r", f, t, 2));
  assert.ok(bad2.length > 5, "第二步其他著法大多不成立");
  assert.equal(g.ok(b, "r", P.hidden[2].f, P.hidden[2].t, 0), false, "沒有剩下的步數就不算");
});

test("玩家走出古譜以外（黑方不照古譜時）：黑方挑最頑強的合法應著，紅方照樣能在剩下步數內殺", () => {
  const g = load(SRC), P = g.split(IT, 3);
  const b1 = C.make(P.mid, P.hidden[0].f, P.hidden[0].t);
  const rp = g.reply(b1, "r", 2, null);
  assert.ok(rp && C.legal(b1, "b").some(([f, t]) => f === rp.f && t === rp.t), "應著合法");
  const b2 = C.make(b1, rp.f, rp.t);
  assert.ok(C.legal(b2, "r").some(([f, t]) => g.ok(b2, "r", f, t, 2)), "紅方還有成立的著法");
  /* 古譜應著不合法時不照抄 */
  const fake = { f: 0, t: 1 }, rp2 = g.reply(b1, "r", 2, fake);
  assert.ok(!(rp2.f === 0 && rp2.t === 1));
});

test("入口晶片只在第 165 局出現；英文模式給英文", () => {
  const zh = load(SRC, false), en = load(SRC, true);
  assert.equal(zh.chip("shiqingyaqu", "sq045"), null, "同名第 45 局沒有");
  assert.equal(zh.chip("juzhongmi", "sq165"), null);
  const a = zh.chip("shiqingyaqu", "sq165"); assert.ok(a); assert.match(a.textContent, /補半頁/);
  const b = en.chip("shiqingyaqu", "sq165"); assert.ok(b); assert.ok(!/[㐀-鿿]/.test(b.textContent), "英文模式晶片沒有中文"); assert.match(b.textContent, /Fill the missing half/);
});

test("〔原始碼〕路由 #/lab/guopu 接到 GpbPage、棋譜庫檢視頁呼叫 gpbChip、m.html 引入新檔；跟 W167 古譜顯靈分開", () => {
  assert.match(SHELL, /p\[1\]==="guopu"&&typeof GpbPage==="function"\)return screen=GpbPage\(v\)/);
  assert.match(DB, /typeof gpbChip==="function"\)\{const gb=gpbChip\(c,id\);if\(gb\)ab\.append\(gb\)\}/);
  assert.match(MHTML, /\/\/#include m\/07z8b-guopu\.js\n/);
  assert.match(SRC, /GPB=\{C:"shiqingyaqu",ID:"sq165",N:3,ROUTE:"#\/lab\/guopu"\}/);
  assert.ok(!/comments/.test(SRC), "不用書上的評註（W290）");
  assert.ok(!/\r/.test(SRC), "LF 換行");
});

test("改壞驗證：遮錯步數、判定一律放行、應著不照古譜，上面的測試會紅", () => {
  /* ① 遮 7 步（2n+1 而不是 2n−1）：遮起來的變成最後 4 步紅著 */
  const bad1 = SRC.replace("h=mv.length-(2*n-1)", "h=mv.length-(2*n+1)");
  assert.notEqual(bad1, SRC, "改壞①有套上");
  const P1 = load(bad1).split(IT, 3);
  assert.notDeepEqual(P1.hidden.filter((m) => m.s === "r").map((m) => m.cn), ["俥四平六", "俥八進一", "俥八平七"]);
  /* ② 判定一律放行：明顯錯的著法也過 */
  const bad2 = SRC.replace("const nb=C.make(b,f,t),R=C.legal(nb,o);if(!R.length)return true;", "return true;");
  assert.notEqual(bad2, SRC, "改壞②有套上");
  assert.ok(passFirst(load(bad2)).length > 1, "改壞後不只古譜那一步會過");
  /* ③ 窮舉只看一層（n>1 那段拿掉）：古譜第一步就判不過 */
  const bad3 = SRC.replace("return n>1&&R.every(([x,y])=>gpbWin(C.make(nb,x,y),s,n-1))}", "return false}");
  assert.notEqual(bad3, SRC, "改壞③有套上");
  assert.notDeepEqual(playBook(load(bad3)).res, [true, true, true, true, true]);
  /* ④ 不照古譜應：黑方應著跟古譜不同 */
  const bad4 = SRC.replace("if(book&&R.some(([f,t])=>f===book.f&&t===book.t))return{f:book.f,t:book.t};", "");
  assert.notEqual(bad4, SRC, "改壞④有套上");
  assert.notDeepEqual(playBook(load(bad4)).res, [true, true, true, true, true]);
});
