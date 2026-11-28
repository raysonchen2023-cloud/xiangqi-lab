// W206（11/28 外部唯讀審核第 20 項）：一盞茶殘局的題數、題型、解過數。
// 以前：首頁讀懂地圖寫「621 題古譜殘局」（實際 511 題古譜＋110 題特級大師實戰）；404 題殺棋題一律寫「將死」（其中 10 題是困斃，例如《平車兵悶士》）；
// 解過數＝Object.keys(solved).length，星槎手擺題、看答案走完的題也算進去，會出現「題庫 621，你解過 622」、空存檔只看一題答案也變「解過 1 題」。
// 檢查（vm 載入整支 m/07c-canju.js 實跑，題庫用網站上真的 data/canju/canju-set.json、ship-set.json）：
//   題數、古譜／大師、將死／困斃照題庫實際算；困斃題的題目說明寫困斃；解過只算題庫裡不看答案解開的題、以題號去重、不超過題庫；
//   茶單頁（CanjuDaily）實際畫出來的「你解過 N 題」、各題型「解過 x／y」；讀懂地圖（04-stats rdCjFill）填的題數。
// 不開瀏覽器。用法 node --test xiangqi-lab/tools/test-canju-count-1128.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const M = p => fs.readFileSync(path.join(__dirname, "../../xiangqi-db/m", p), "utf8").replace(/\r\n/g, "\n");
const SITE = path.join(__dirname, "../site");
const CJ = M("07c-canju.js"), ST = M("04-stats.js");
const SET = JSON.parse(fs.readFileSync(path.join(SITE, "data/canju/canju-set.json"), "utf8"));
const SHIP = JSON.parse(fs.readFileSync(path.join(SITE, "data/canju/ship-set.json"), "utf8"));
const cut = (src, a, b) => { const i = src.indexOf(a), j = src.indexOf(b, i + a.length); assert.ok(i >= 0 && j > i, "找不到 " + a); return src.slice(i, j) };

/* 載入整支 07c-canju.js；store 是記憶體裡的假存檔，fetch 回真的題庫 */
function load(src = CJ, save = {}) {
  const mem = JSON.parse(JSON.stringify(save));
  const ctx = vm.createContext({
    store: { get: (k, d) => k in mem ? JSON.parse(JSON.stringify(mem[k])) : d, set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    fetch: u => Promise.resolve({ ok: true, json: () => Promise.resolve(JSON.parse(JSON.stringify(/ship-set/.test(u) ? SHIP : SET))) }),
    setTimeout: () => 0, console, Math, JSON, Date, Promise, Object, Array, String, Number, Set, Map, isFinite, encodeURIComponent, decodeURIComponent,
    esc: s => String(s == null ? "" : s), setTop: () => { }, setTabs: () => { }, toast: () => { }, location: { hash: "" },
    document: { getElementById: () => ({}), createElement: () => ({}), head: { appendChild: () => { } }, querySelector: () => null }
  });
  vm.runInContext(src, ctx, { filename: "07c-canju.js" });
  ctx.__mem = mem; return ctx;
}
const run = (C, js) => vm.runInContext(js, C);
const D0 = () => { const d = JSON.parse(JSON.stringify(SET)); d.byId = {}; for (const x of d.items) d.byId[x.id] = x; for (const x of SHIP.items) if (!d.byId[x.id]) d.byId[x.id] = x; return d };
/* 題庫實際的數字（跟程式分開算） */
const N = SET.items.length, GM = SET.items.filter(x => (x.src || {}).book === "特級大師對局").length;
const KILL = SET.items.filter(x => !x.task && x.t !== "古譜校錯" && x.n !== 1), STALE = KILL.filter(x => x.kill === "困斃" || (x.th || []).includes("困斃"));
const solvedAll = (ids, a = 0) => Object.fromEntries(ids.map(id => [id, { at: 1, p: 0, a }]));

/* 茶單頁實際畫一次，回傳 innerHTML */
async function daily(save) {
  const C = load(CJ, save), v = { className: "", innerHTML: "", isConnected: true, querySelector: () => null, querySelectorAll: () => [] };
  run(C, "CanjuDaily")(v); for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r));
  assert.match(v.innerHTML, /cj-wrap/, "茶單頁沒畫出來：" + v.innerHTML.slice(0, 200)); return v.innerHTML;
}
const solvedTxt = h => { const m = h.match(/你解過 (\d+) 題（看答案的不算）/); assert.ok(m, "找不到「你解過 N 題」"); return +m[1] };

test("題數照題庫實際算：總數、古譜／大師實戰、殺棋題分將死和困斃（加起來對得上）", () => {
  assert.ok(N > 500 && GM > 50 && STALE.length > 0, "題庫讀到了");
  const C = load(), o = JSON.parse(JSON.stringify(run(C, "cjSetCount")(D0())));
  assert.deepEqual(o, { n: N, gu: N - GM, gm: GM, mate: KILL.length - STALE.length, stale: STALE.length });
  assert.equal(o.gu + o.gm, o.n); assert.ok(o.mate + o.stale <= o.n);
  assert.equal(run(C, "cjCountTxt")(o), `${N} 題一盞茶殘局（${N - GM} 題古譜、${GM} 題大師實戰）`);
  /* 題庫換了數字跟著換，不是寫死：拿掉一題大師、一題困斃 */
  const d = D0(), gi = d.items.findIndex(x => (x.src || {}).book === "特級大師對局"); d.items.splice(gi, 1);
  d.items.splice(d.items.findIndex(x => x.kill === "困斃"), 1);
  assert.deepEqual(JSON.parse(JSON.stringify(run(C, "cjSetCount")(d))), { n: N - 2, gu: N - GM - 1, gm: GM - 1, mate: KILL.length - STALE.length, stale: STALE.length - 1 });
});

test("困斃題的題目說明寫困斃、不寫將死；將死題照舊；一步題、古譜校錯不受影響", () => {
  const C = load(), task = run(C, "cjTask"), d = D0();
  const pm = d.items.find(x => (x.src || {}).title === "平車兵悶士");
  assert.ok(pm && pm.kill === "困斃", "《平車兵悶士》是困斃題");
  assert.match(task(pm), /^\d+ 步之內困斃對方/); assert.doesNotMatch(task(pm), /將死對方/);
  for (const P of STALE) assert.match(task(d.byId[P.id]), /困斃對方/, P.id);
  const mate = KILL.filter(x => !STALE.includes(x));
  for (const P of mate) assert.equal(task(d.byId[P.id]), `${P.n} 步之內將死對方（對方每步都會用最頑強的應法）`, P.id);
  assert.equal(task(d.items.find(x => x.n === 1 && x.t === "一步定勝負")), "只有一步能保住勝勢，找出來");
  assert.equal(run(C, "cjGoal")({ t: "短殺", n: 3, stale: true }), "stale", "星槎手擺題的 stale 也算困斃");
});

test("解過只算題庫裡、不看答案解開的題：空存檔看一題答案＝0；星槎手擺題不算；同一題兩次只算一次", () => {
  const C = load(), cnt = run(C, "cjSolvedN"), d = D0(), id = d.items[0].id;
  assert.equal(cnt(d, { solved: { [id]: { at: 1, p: 0, a: 1 } } }), 0, "只看答案不算解過");
  assert.equal(cnt(d, { solved: { [id]: { at: 1, p: 1, a: 0 } } }), 1);
  assert.equal(cnt(d, { solved: { [SHIP.items[0].id]: { at: 1, p: 1, a: 0 } } }), 0, "星槎手擺題不在一盞茶題庫");
  assert.equal(cnt(d, { solved: { "zz-not-exist": { at: 1, p: 1, a: 0 } } }), 0, "題庫沒有的題號不算");
  /* finish 每次寫 S.solved[id]＝cjSolvedRec(舊紀錄,…)：解兩次還是同一筆 */
  const rec = run(C, "cjSolvedRec"), S = { solved: {} };
  S.solved[id] = rec(S.solved[id], true, false); S.solved[id] = rec(S.solved[id], false, false);
  assert.equal(cnt(d, S), 1, "同一題解兩次只算一次");
});

test("先不看答案解開、後來再看答案：還是算解過；只看過答案、後來自己解開：算解過", () => {
  const C = load(), rec = run(C, "cjSolvedRec"), ok = run(C, "cjSolvedOk");
  let o = rec(undefined, true, false); o = rec(o, false, true);
  assert.equal(o.a, 0); assert.equal(ok({ solved: { x: o } }, "x"), true);
  let q = rec(undefined, false, true); assert.equal(q.a, 1); assert.equal(ok({ solved: { x: q } }, "x"), false);
  q = rec(q, false, false); assert.equal(q.a, 0); assert.equal(ok({ solved: { x: q } }, "x"), true);
});

test("茶單頁實跑：解完整個題庫再解星槎第一題＝你解過 N 題（不超過題庫）；空存檔只看一題答案＝0 題", async () => {
  const all = SET.items.map(x => x.id), sv = solvedAll(all); sv[SHIP.items[0].id] = { at: 1, p: 1, a: 0 };
  const h = await daily({ cj: { r: 5, solved: sv, seen: [] } });
  assert.equal(solvedTxt(h), N, "解過數不能超過題庫");
  assert.ok(h.includes(`目前題庫 ${N} 題（古譜 ${N - GM} 題、大師實戰 ${GM} 題；殺棋題 ${KILL.length - STALE.length} 題要將死、${STALE.length} 題要困斃）`), "茶單頁說明的題數");
  for (const t of ["一步定勝負", "短殺", "中殺", "大師收官", "古譜校錯"]) { const k = SET.items.filter(x => x.t === t).length; assert.ok(h.includes(`<b>${t}</b><small>解過 ${k}／${k}</small>`), t) }
  const h2 = await daily({ cj: { r: 5, solved: { [all[0]]: { at: 1, p: 0, a: 1 } }, seen: [all[0]] } });
  assert.equal(solvedTxt(h2), 0, "只看答案不算");
  const t0 = SET.items[0].t, k0 = SET.items.filter(x => x.t === t0).length;
  assert.ok(h2.includes(`<b>${t0}</b><small>解過 0／${k0}</small>`), "題型的解過數也不算看答案");
});

test("〔混合〕讀懂地圖（04-stats rdCjFill）實跑填的是題庫實際的古譜／大師題數；原文不再寫死「621 題古譜殘局」；finish 用 cjSolvedRec 記解過", async () => {
  const C = load(CJ + "\n" + cut(ST, "function rdCjFill(el){", "\nconst readIdx="));
  const span = { textContent: "一盞茶殘局（古譜和大師實戰）", isConnected: true }, el = { querySelector: s => s === "#rdCjN" ? span : null };
  run(C, "rdCjFill")(el); for (let i = 0; i < 20; i++) await new Promise(r => setImmediate(r));
  assert.equal(span.textContent, `${N} 題一盞茶殘局（${N - GM} 題古譜、${GM} 題大師實戰）`);
  assert.doesNotMatch(ST, /\d+ 題古譜殘局/); assert.match(ST, /<span id="rdCjN">一盞茶殘局（古譜和大師實戰）<\/span>/);
  assert.match(CJ, /S\.solved\[id\]=cjSolvedRec\(S\.solved\[id\],perfect,R\.ans\);/);
});

test("英文介面：將死、困斃的題目說明、題數說明、茶單頁「你解過」那一段都翻得出英文，數字照帶", async () => {
  const SRC = M("07i18n.js"), i = SRC.indexOf("#I18N-PURE-BEGIN"), j = SRC.indexOf("/* #I18N-PURE-END */"); assert.ok(i > 0 && j > i);
  const X = vm.createContext({}); vm.runInContext(SRC.slice(SRC.indexOf("\n", i) + 1, j) + ";this.T=i18nText", X); const T = X.T;
  const C = load(), d = D0(), task = run(C, "cjTask"), pm = d.items.find(x => (x.src || {}).title === "平車兵悶士"), mt = d.byId[KILL.find(x => !STALE.includes(x)).id];
  assert.equal(T(task(pm)), `Stalemate within ${pm.n} moves: no checkmate needed, leave the opponent with no legal move (in xiangqi that loses; the opponent always plays the most stubborn defense)`);
  assert.equal(T(task(mt)), `Checkmate within ${mt.n} moves (the opponent always plays the most stubborn defense)`);
  assert.equal(T(run(C, "cjCountTxt")(run(C, "cjSetCount")(d))), `${N} Teatime endgames (${N - GM} from old manuals, ${GM} from grandmaster games)`);
  assert.equal(T("一盞茶殘局（古譜和大師實戰）"), "Teatime endgames (old manuals and grandmaster games)");
  const h = await daily({ cj: { r: 5, solved: {}, seen: [] } }), seg = h.split("<br>").find(s => s.startsWith("題目來自")).replace(/<\/p>[\s\S]*$/, "");
  const e = T(seg); assert.ok(e && !/[㐀-鿿]/.test(e), "翻不出來：" + seg);
  assert.match(e, new RegExp(`The set has ${N} puzzles \\(${N - GM} from old manuals, ${GM} from grandmaster games; among the mating puzzles, ${KILL.length - STALE.length} end in checkmate and ${STALE.length} in stalemate\\)\\. You have solved 0`));
});
