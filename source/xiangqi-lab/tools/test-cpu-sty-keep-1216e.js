// 12/16 W485（玩法盤查 PA028，P2）選了棋風（含大師棋風）開局，中途關掉 App 再開、或去別種對局再回來，棋風就不見了；結算視窗「再來一局」也不帶棋風。
//   原因：local.js 存檔（playOut）、收起來（stashOut）共用的 keepStart 沒有 sty 欄；08b 結算視窗「再來一局／挑戰下一級」「再挑戰一盤」的 /play/new 沒帶 sty。
//   修法：keepStart 加 sty（只收 2～8 個小寫英數字）；08b 加 cgStyArg(st)，兩個按鈕的 /play/new 帶上這盤的棋風（笑面掌櫃不帶）。
// 驗法：真的 local.js 在 vm 跑（引擎假的、永遠在想）：開局帶 sty → 走一步 → 用同一份 localStorage 重開 → 看 state.sty；同一次開啟去擂台再回來也看。
//   結算視窗按鈕的參數直接從 08b 原始碼抽出來算，送進真的 /play/new 看新局的 sty。
//   改壞驗證：同一套流程換成「keepStart 拿掉 sty」「按鈕拿掉 cgStyArg」的原始碼要判失敗，並印出改了什麼；沒改的對照組要過。
// 用法：node source/run-tests.js test-cpu-sty-keep-1216e.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "../..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const CORE = rd("xiangqi-lab/site/core.js"), LOCAL = rd("xiangqi-lab/src/local.js"), S08 = rd("xiangqi-db/m/08b-cpugame.js"), S73 = rd("xiangqi-db/m/07m3-opptalk.js");
function fakeIDB() { const data = new Map(); return { open() { const r = {}; setImmediate(() => { r.result = { transaction() { const t = {}, st = { get(k) { const q = { result: data.get(k) }; setImmediate(() => q.onsuccess && q.onsuccess()); return q }, put(v, k) { data.set(k, JSON.parse(JSON.stringify(v))); setImmediate(() => t.oncomplete && t.oncomplete()); return {} }, delete(k) { data.delete(k); setImmediate(() => t.oncomplete && t.oncomplete()); return {} } }; t.objectStore = () => st; return t }, createObjectStore() {}, objectStoreNames: { contains: () => true } }; r.onsuccess && r.onsuccess() }); return r } } }
/* 對局伺服器：真的 local.js；引擎永遠在想（不回著法），大師開局庫下載不到；m＝localStorage 內容（重開 App 就拿同一份再開一次） */
function server(localSrc, init) {
  const m = new Map(init || [["xq_lvFine", "1"]]);
  const ls = { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), key: i => [...m.keys()][i] ?? null, get length() { return m.size } };
  const ctx = { console: { log() {}, warn() {}, error() {} }, URL, URLSearchParams, setImmediate, Date, Math, JSON,
    setTimeout: (fn, ms) => { if ((+ms || 0) >= 10000) return 0; const t = setTimeout(fn, 1); if (t.unref) t.unref(); return t }, clearTimeout, setInterval: () => 0, clearInterval() {},
    localStorage: ls, sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, indexedDB: fakeIDB(), location: { href: "http://localhost/", hash: "", pathname: "/", search: "" }, history: { replaceState() {} }, navigator: { onLine: true, userAgent: "node" },
    Event: class { constructor(t) { this.type = t } }, CustomEvent: class { constructor(t, d) { this.type = t; this.detail = d && d.detail } }, addEventListener() {}, removeEventListener() {}, dispatchEvent: () => true,
    document: { hidden: false, addEventListener() {} }, atob: s => Buffer.from(s, "base64").toString("binary"),
    fetch: async () => ({ ok: false, status: 404, json: async () => { throw new Error("404") }, text: async () => "" }),
    XQEngine: { ready: true, search: () => new Promise(() => {}), abort() {} } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(CORE, ctx); vm.runInContext(localSrc, ctx);
  return { m, api: async (u, b) => JSON.parse(JSON.stringify(await ctx.XQ.api(u, b))) };
}
function grab(src, re, what) { const m = re.exec(src); assert.ok(m, "找不到" + what + "（程式改了？）"); return m }
/* 08b 結算視窗兩個按鈕送的 /play/new 參數（原文）；cgStyArg、zgArg、zgIs 也照原文 */
const ARGS = s08 => ({
  again: grab(s08, /api\("\/play\/new",(\{human:st\.human,lx:up\?[^\n]*?\})\)\s+\/\* 掌櫃真功夫/, "08b 再來一局／挑戰下一級的 /play/new")[1],
  ranked: grab(s08, /cgT\("res\.rankedAgain"[^\n]*?api\("\/play\/new",(\{[^\n]*?\})\)\.then\(render\)/, "08b 晉級賽再挑戰一盤的 /play/new")[1],
  sty: (/function cgStyArg\(s\)\{[^\n]*\}\n/.exec(s08) || [""])[0] });
const ZG = grab(S73, /const zgIs=[^\n]*\n/, "07m3 zgIs")[0] + grab(S73, /const zgArg=[^\n]*\n/, "07m3 zgArg")[0];
function page(s08) { const A = ARGS(s08), g = { Math, JSON }; vm.createContext(g);
  vm.runInContext(ZG + A.sty + "\nconst FH=()=>false;this.again=(st,up)=>(" + A.again + ");this.ranked=st=>(" + A.ranked + ");", g); return g }
const J = x => JSON.parse(JSON.stringify(x));

/* 整套情境：回傳每一步看到的 sty（沒帶就是 null），斷言由呼叫的人做 */
async function scenario(localSrc, s08, sty) {
  const out = {}, A = server(localSrc), mv = { f: 70, t: 67 };   /* h2 → e2（炮二平五） */
  let s = await A.api("/play/new", { human: "r", lx: 12, sty }); out.open = s.sty;
  s = await A.api("/play/move", mv); out.moved = s.moves.length;
  const saved = JSON.parse(A.m.get("xq_play")); out.saved = saved.sty || null;
  const B = server(localSrc, [...A.m]); const s2 = await B.api("/play/state"); out.reopenSame = s2.id === s.id; out.reopen = s2.sty;
  await B.api("/play/open", { kind: "arena", arena: "classic", level: 3 }); const s3 = await B.api("/play/open", { kind: "cpu" }); out.backSame = s3.id === s.id; out.back = s3.sty;
  const fin = await B.api("/play/resign", {}); out.finSty = fin.sty;
  const g = page(s08);
  const n1 = await B.api("/play/new", J(g.again(fin, false))); out.again = n1.sty; out.againLv = n1.level;
  const R = server(localSrc, [["xq_lvFine", "1"], ["xq_cpuRate", JSON.stringify({ pts: 950, w: 0, l: 0, d: 0, hist: [] })]]); let r = await R.api("/play/new", { human: "r", ranked: true, sty }); out.rOpen = r.sty; r = await R.api("/play/resign", {});
  const r2 = await R.api("/play/new", J(g.ranked(r))); out.rAgain = r2.sty; out.rRanked = r2.ranked;
  return out }

test("選了棋風開局：存檔帶 sty，重開 App、去擂台再回來都還是同一種；結算視窗再來一局、晉級賽再挑戰一盤也沿用", async () => {
  for (const sty of ["atk", "m03"]) {
    const o = await scenario(LOCAL, S08, sty);
    assert.equal(o.open, sty, "重現條件：第 12 級選 " + sty + " 開局有效");
    assert.equal(o.moved, 1); assert.equal(o.saved, sty, "存檔 xq_play 有 sty");
    assert.ok(o.reopenSame); assert.equal(o.reopen, sty, "重開 App 後棋風還在");
    assert.ok(o.backSame); assert.equal(o.back, sty, "去擂台再回來棋風還在");
    assert.equal(o.finSty, sty); assert.equal(o.again, sty, "再來一局沿用棋風"); assert.equal(o.againLv, 12);
    assert.equal(o.rOpen, sty, "重現條件：晉級賽（段位分 950＝業8，對手第 12 級）帶 " + sty + " 有效"); assert.equal(o.rAgain, sty, "晉級賽再挑戰一盤沿用棋風"); assert.equal(o.rRanked, true);
  }
});

test("對照：沒選棋風照舊是 null；笑面掌櫃不帶棋風；存檔裡亂寫的 sty 不收", async () => {
  const o = await scenario(LOCAL, S08, undefined);
  for (const k of ["open", "saved", "reopen", "back", "again", "rOpen", "rAgain"]) assert.equal(o[k] ?? null, null, k);
  const g = page(S08);
  assert.deepEqual(J(g.again({ human: "r", level: 12, opp: "zhanggui", sty: "atk", ranked: false }, false)).sty, undefined, "笑面掌櫃那盤再來一局不帶 sty");
  const A = server(LOCAL); await A.api("/play/new", { human: "r", lx: 12 }); await A.api("/play/move", { f: 70, t: 67 });
  const raw = JSON.parse(A.m.get("xq_play")); raw.sty = "<x>"; raw.seq += 1; A.m.set("xq_play", JSON.stringify(raw));
  const B = server(LOCAL, [...A.m]); await B.api("/play/state"); await B.api("/play/open", { kind: "arena", arena: "classic", level: 3 });
  const st2 = JSON.parse(B.m.get("xq_play2")); assert.equal(st2.cpu.sty, undefined, "收起來時不帶格式不對的 sty");
});

test("改壞驗證：keepStart 拿掉 sty、按鈕拿掉 cgStyArg，同一套情境要判失敗；沒改的對照組要過", async () => {
  const KS = ',...(G&&typeof G.sty==="string"&&/^[a-z0-9]{2,8}$/.test(G.sty)?{sty:G.sty}:{})});';
  assert.equal(LOCAL.split(KS).length, 2, "local.js keepStart 的 sty 那一段要剛好一處");
  const badLocal = LOCAL.replace(KS, "});");
  assert.equal(S08.split("...cgStyArg(st)").length, 3, "08b 兩個按鈕都帶 cgStyArg");
  const bad08 = S08.split(",...cgStyArg(st)").join("");
  const muts = [["local.js keepStart 拿掉 sty", badLocal, S08, ["saved", "reopen", "back"]], ["08b 兩個按鈕拿掉 ...cgStyArg(st)", LOCAL, bad08, ["again", "rAgain"]]];
  for (const [what, L, B, keys] of muts) {
    const o = await scenario(L, B, "atk"), wrong = keys.filter(k => o[k] !== "atk");
    console.log(`  改壞：${what} → 跑出 ${keys.map(k => k + "=" + o[k]).join("、")}`);
    assert.deepEqual(wrong, keys, what + " 應該讓 " + keys.join("、") + " 全部丟掉棋風");
  }
  const ok = await scenario(LOCAL, S08, "atk");
  console.log(`  對照（沒改）→ ${["saved", "reopen", "back", "again", "rAgain"].map(k => k + "=" + ok[k]).join("、")}`);
  for (const k of ["saved", "reopen", "back", "again", "rAgain"]) assert.equal(ok[k], "atk", "對照組 " + k);
});
