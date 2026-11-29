// W160（P2，11/26 外部複審）數字文案：畫面上的數字要跟資料實際數量對得起來。
// ① 一盞茶殘局 621 題＝古譜 511＋大師實戰 110（不是「621 題古譜殘局」），讀懂地圖的題數、組成從 read-index.json 數，不寫死；
// ② store "cj".solved 也記星槎、珍品藏局等不在題庫裡的題：「已經親手讀懂」只數題庫裡的，不會出現「已解 622／621」；
// ③ 多步題 404 題＝將死 394＋困斃 10，困斃題的題目說明寫「困斃」不寫「將死」（英文跟著換）；
// ④ 挑戰電腦實際 18 級，離線版 README（build-site.js 產生）不再寫「八個難度」；
// ⑤ 棋力測驗題數：首頁、測驗頁、小幫手都寫「約 8～20 題」，跟自適應的結束條件一致；
// ⑥ 特級大師抽樣盤找不到關鍵手的盤數（約 27%）照實寫進說明。
// 用實際的 data/canju/canju-set.json、data/lines/read-index.json，vm 跑 04-stats.js、07c-canju.js、07i18n.js 的真函式。
// 用法：node --test xiangqi-lab/tools/test-w160-number-copy-1130.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const SRC = path.join(__dirname, "..", "..");
const rd = (...p) => fs.readFileSync(path.join(SRC, ...p), "utf8").replace(/\r\n/g, "\n");
const dataFile = (...p) => [path.join(__dirname, "..", "site", "data", ...p), path.join(SRC, "..", "data", ...p)].find((f) => fs.existsSync(f));
const cut = (s, a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); assert.ok(i >= 0 && j > i, "找不到 " + a); return s.slice(i, j) };

const CJF = dataFile("canju", "canju-set.json"), RIF = dataFile("lines", "read-index.json");
const CJ = CJF ? JSON.parse(fs.readFileSync(CJF, "utf8")).items : null, RI = RIF ? JSON.parse(fs.readFileSync(RIF, "utf8")) : null;

/* 04-stats.js：讀懂地圖那一段（RD_P～readMap 前）在 vm 跑，store 用假的 */
const ST = rd("xiangqi-db", "m", "04-stats.js");
function statsCtx(mem) {
  const c = vm.createContext({ Set, Map, Math, Object, JSON, isFinite, String, Number, Array,
    store: { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v } }, PHI: (x) => 1 / (1 + Math.exp(-1.702 * x)) });
  vm.runInContext(cut(ST, "let RD_P=null;", "async function readMap(") + "\nthis.readCalc=readCalc;this.rdCjMix=rdCjMix;this.rdNoKey=rdNoKey;this.rdIntroTx=rdIntroTx;", c);
  return c;
}

test("資料：一盞茶殘局 621 題＝古譜 511＋大師實戰 110；多步題 404＝將死 394＋困斃 10（從題庫實數）", () => {
  assert.ok(CJ && RI, "找不到 canju-set.json 或 read-index.json");
  const gm = CJ.filter((x) => x.src && x.src.book === "特級大師對局");
  assert.equal(CJ.length, 621); assert.equal(gm.length, 110); assert.equal(CJ.length - gm.length, 511);
  assert.ok(gm.every((x) => x.t === "大師收官" && /^gm/.test(x.id)), "大師實戰題都是「大師收官」、題號 gm 開頭");
  assert.ok(CJ.filter((x) => !gm.includes(x)).every((x) => !/^gm/.test(x.id)), "古譜題沒有 gm 開頭的題號");
  const multi = CJ.filter((x) => x.n > 1);
  assert.equal(multi.length, 404);
  assert.equal(multi.filter((x) => x.kill === "困斃").length, 10);
  assert.equal(multi.filter((x) => (x.th || []).includes("殺棋")).length, 394, "其餘 394 題主變走完是將死");
  assert.deepEqual(multi.filter((x) => x.kill === "困斃").map((x) => x.id).sort(), multi.filter((x) => (x.th || []).includes("困斃")).map((x) => x.id).sort(), "kill 欄位跟主題標籤（10_themes.js）兩套判斷一致");
  assert.deepEqual(new Set(RI.cj.items.map((x) => x[0])), new Set(CJ.map((x) => x.id)), "讀懂地圖的索引跟題庫同一批題");
});

test("〔混合〕讀懂地圖沒做測驗時的介紹：題數和組成照索引數出來（31,531／621＝古譜 511＋大師實戰 110／484），不寫死", () => {
  const c = statsCtx({}), tx = c.rdIntroTx(RI), gm = CJ.filter((x) => x.src.book === "特級大師對局").length;
  assert.equal(tx, `${RI.gm.N.toLocaleString()} 盤特級大師對局、${CJ.length} 題一盞茶殘局（古譜 ${CJ.length - gm}、大師實戰 ${gm}）、${RI.br.N} 手妙棋`);
  assert.match(tx, /621 題一盞茶殘局（古譜 511、大師實戰 110）/);
  assert.ok(!/621 題古譜殘局/.test(ST), "04-stats.js 不再寫死「621 題古譜殘局」");
  assert.ok(!/\d[\d,]* 盤特級大師對局、\d+ 題/.test(ST.replace(/\$\{[^}]*\}/g, "")), "介紹句裡沒有寫死的題數");
  /* 題庫換了題數，介紹跟著變 */
  const I2 = JSON.parse(JSON.stringify(RI)); I2.cj.items = I2.cj.items.slice(0, 600); I2.cj.N = 600;
  assert.match(c.rdIntroTx(I2), /600 題一盞茶殘局（古譜 \d+、大師實戰 \d+）/);
  assert.equal(c.rdIntroTx(null), "特級大師對局、一盞茶殘局（古譜和大師實戰）、妙棋精選", "索引讀不到時不寫數字");
  assert.match(ST, /row\("🍵","一盞茶殘局",I\.cj\.N,"題"/, "那一列叫一盞茶殘局，不叫古譜殘局");
});

test("已經親手讀懂只數題庫裡的題：解過 621 題＋星槎、珍品等題庫外的題，也不會變成 622／621", () => {
  const solved = {}; for (const x of CJ) solved[x.id] = { at: 1, p: 1, a: 0 };
  solved["xs-classic-R"] = { at: 1, p: 1, a: 0 }; solved["ep5-sq284-Bc0"] = { at: 1, p: 0, a: 0 }; solved["z-han-01"] = { at: 1, p: 0, a: 0 };
  const C = statsCtx({ cj: { r: 5, solved } }).readCalc(RI, 0, null);
  assert.equal(C.M.cj.size, CJ.length, "親手讀懂的題數不超過題庫");
  assert.ok(C.M.cj.size <= RI.cj.N);
  assert.equal(Math.round(C.cjPct(0) * 100), 100);
  /* 看答案的不算、題庫外的不算 */
  const s2 = { [CJ[0].id]: { at: 1, a: 0 }, [CJ[1].id]: { at: 1, a: 1 }, "xs-classic-N": { at: 1, a: 0 } };
  assert.equal(statsCtx({ cj: { r: 5, solved: s2 } }).readCalc(RI, 0, null).M.cj.size, 1);
});

test("〔混合〕特級大師抽樣盤找不到關鍵手的盤數照實寫（409／1,500，約 27%）", () => {
  const c = statsCtx({}), k = RI.gm.games.filter((g) => g[2] < 0).length;
  assert.equal(c.rdNoKey(RI), k); assert.equal(k, 409); assert.equal(Math.round(k * 100 / RI.gm.games.length), 27);
  assert.match(ST, /盤 Pikafish 找不到關鍵手，難度先用同一個預設值，約占 \$\{Math\.round\(k\*100\/Math\.max\(1,I\.gm\.games\.length\)\)\}%/);
});

test("多步題的題目說明：困斃題寫困斃、將死題寫將死，數量跟題庫一致；英文跟著換", () => {
  const S = rd("xiangqi-db", "m", "07c-canju.js"), c = vm.createContext({});
  vm.runInContext(cut(S, "function cjTask(P){", "const cjWhy=") + "\nthis.cjTask=cjTask;", c);
  const multi = CJ.filter((x) => x.n > 1 && x.t !== "古譜校錯"), T = multi.map((x) => [x, c.cjTask(x)]);
  assert.equal(T.filter(([, t]) => /困斃對方/.test(t)).length, 10);
  assert.equal(T.filter(([, t]) => /將死對方/.test(t)).length, multi.length - 10);
  for (const [x, t] of T) assert.equal(/困斃/.test(t), x.kill === "困斃", x.id + "：" + t);
  assert.equal(c.cjTask({ n: 3, kill: "困斃", t: "短殺" }), "3 步之內困斃對方：走到對方沒有棋可走（對方每步都會用最頑強的應法）");
  const L = rd("xiangqi-db", "m", "07i18n.js"), e = vm.createContext({});
  vm.runInContext(L.slice(L.indexOf("const I18N_CJK"), L.indexOf("/* #I18N-PURE-END")) + ";this.translate=i18nStoryText;", e);
  assert.equal(e.translate("3 步之內困斃對方：走到對方沒有棋可走（對方每步都會用最頑強的應法）", "en"), "Stalemate the opponent within 3 moves: leave them no legal move (in xiangqi this wins) (the opponent always plays the most stubborn defense)");
  assert.equal(e.translate("5 步之內將死對方（對方每步都會用最頑強的應法）", "en"), "Checkmate the opponent within 5 moves (the opponent always plays the most stubborn defense)");
});

test("〔混合〕挑戰電腦實際 18 級；離線版 README 照實寫，不再寫「八個難度」", () => {
  const Lc = rd("xiangqi-lab", "src", "local.js"), c = vm.createContext({});
  vm.runInContext(Lc.match(/const RANKS=\[[^\n]*?\]\];/)[0] + Lc.match(/const RLV=\[[\s\S]*?\}\];/)[0] + "\nthis.n=RLV.length+1;this.r=RANKS.length;", c);
  assert.equal(c.n, 18, "LEVELS＝RLV＋全力一級"); assert.equal(c.r + 1, 18, "17 個段位名＋專3・全力");
  const B = rd("xiangqi-lab", "tools", "build-site.js");
  assert.ok(!/八個難度/.test(B), "build-site.js 的 README 不寫八個難度");
  assert.match(B, new RegExp("挑戰 Pikafish（" + c.n + " 級，新手～專3・全力）"));
  assert.match(rd("xiangqi-db", "m", "07z5-cpuroom.js"), /十八級難度任你挑/);
});

test("〔原始碼〕棋力測驗題數：首頁、測驗頁、小幫手都寫「約 8～20 題」，跟結束條件一致", () => {
  const Q = rd("xiangqi-db", "m", "03-home-quiz.js"), A = rd("xiangqi-db", "m", "09-askbot.js");
  const m = Q.match(/const done=\(\)=>ans\.length>=(\d+)\|\|\(ans\.length>=(\d+)&&est\.se<=\.35\);/);
  assert.ok(m, "找不到測驗結束條件"); const hi = +m[1], lo = +m[2], say = `${lo}～${hi} 題`;
  assert.match(Q, new RegExp(`"約 ${say}・估出你的段位`), "首頁入口");
  assert.match(Q, new RegExp(`大約 ${say}就能估出你的段位`), "測驗頁說明");
  assert.match(A, new RegExp(`大約 ${say}就能估出段位`), "小幫手");
});
