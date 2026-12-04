/* W300（12/03）還沒收杜虎符的人，拿到別件秦朝珍品時，開箱卡「秦的珍品 n／N」的 N 少 1。
   原因：07v2-hufu.js 在呼叫 relicSightDrop、cjRelic、bdGift 的那一刻把 RELICS_P 暫換成「秦朝拿掉杜虎符」的副本，原函式第一個 await 拿到的 R 就少一件，分母照 R 算。
   修法（開發者選「三個原檔各自改」）：07v relicSightDrop、07c cjRelic、07q bdGift 的分母，在第一個 await 之後重讀一次 relicsData()（那時已換回完整清單）。
   載入方式照 test-w215-hufu-1202.js：07v2-hufu.js、07v-relicdrop.js、07c cjRelic、07q bdGift、07-legend relicsData 用真的程式，珍品資料用真的 relics.json；
   relicFx 改成記下 cnt。最後一項是改壞驗證：三處各自換回舊分母，對應檢查都要紅（原版當對照組）。 */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SITE = [path.join(__dirname, "..", "site"), path.join(__dirname, "..", "..", "..")].find((d) => fs.existsSync(path.join(d, "data", "relics", "relics.json")));
assert.ok(SITE, "找不到網站的 data/relics/relics.json");
const rdj = (p) => JSON.parse(fs.readFileSync(path.join(SITE, p), "utf8"));
const SRC = rd("xiangqi-db/m/07v2-hufu.js"), BTL = rd("xiangqi-db/m/07g-battle.js"), DROP = rd("xiangqi-db/m/07v-relicdrop.js"), LEG = rd("xiangqi-db/m/07-legend.js");
const CANJU = rd("xiangqi-db/m/07c-canju.js"), BUDDY = rd("xiangqi-db/m/07q-buddy.js"), HTML = rd("xiangqi-db/m.html");
const RELICS = rdj("data/relics/relics.json"), B1 = rdj("data/canju/battles.json"), B2 = rdj("data/canju/battles2.json");
const J = (x) => JSON.parse(JSON.stringify(x));
const between = (src, a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i + 1); assert.ok(i >= 0 && k > i, "找不到 " + a); return src.slice(i, k) };
const LEGR = between(LEG, "const relicEra=", "/* 意見回饋 644");   /* relicsData／RELICS_P／relicsMine／RELIC_RK／relicImg */
const MARK = between(BTL, "function battleMark(k,i,id,o)", "function battleDoneHTML(");   /* battleMark＋battleMarkId（真的） */
const QIN_ALL = RELICS.qin.map((x) => x.id);
const CJR = between(CANJU, "async function cjRelic(", "const cjAllRelics=");   /* 07c cjRelic（真的） */
const BDG = between(BUDDY, "async function bdGift(", "function bdMlXM(");   /* 07q bdGift（真的）；放在 07v2 後面載入，跟 m.html 一樣靠函式宣告提前 */
const BDFAKE = "const BD_ML={qin:{c:\"x\",gift:[\"qin\",\"qin_chariot\"]}},BD_KN={},BD_XP={gift:30};function bdSt(){return store.get(\"buddy\",null)||{ev:{},ml:{qin:{s:1}},kn:{}}}const bdSave=S=>store.set(\"buddy\",S);const bdGiftReady=M=>!!M&&!M.g;const bdCan=()=>true;const bdNk=()=>\"燕子\";const bdKnReady=()=>false;const bdSay=()=>\"\";\n";
const NOT_HUFU = (e) => e.filter((x) => x !== "qin_hufu");

function load(o = {}, src = SRC, drop = DROP, cjr = CJR, bdg = BDG) {
  const mem = Object.assign({}, J(o.store || {})), calls = { toast: [], modal: [], fx: [], cnt: [], xp: [], fetch: 0 };
  const M = Object.create(Math); M.random = o.rand || Math.random;
  const note = { btn: null, after: [] };
  const c = {
    Math, JSON, Date, Number, String, Object, Array, Promise, Set, console,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), modal: (h, b) => { calls.modal.push([h, b]); return {} }, setTimeout: (f) => { f(); return 0 }, stillHere: () => 0,
    esc: (s) => String(s), i18nLang: () => (o.en ? "en" : "zh"), eraLabel: (k) => ({ qin: "秦" }[k] || k), shipShort: (k) => k, localDay: () => "2026-12-02",
    vibrate() {}, sheet() {}, closeSheet() {}, addXP: (n, why, key) => calls.xp.push([n, key]),
    relicFx: async (e, it, o) => { calls.fx.push(it.id); calls.cnt.push(o && o.cnt) }, relicCjHTML: () => "",
    fetch: async () => { calls.fetch++; return { ok: true, json: async () => J(RELICS) } },
    document: { getElementById: () => ({}), createElement: () => ({ style: {}, setAttribute() {} }), head: { append() {} }, querySelector: (q) => (q.includes("qin|qin_hufu") ? note.btn : null) },
    JOURNEY_KEYS: ["m_xp", "m_relics"], JK: new Set(["m_xp", "m_relics"]),
  };
  c.Math = M;
  if (o.book) { note.btn = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v }, parentElement: { after: (p) => note.after.push(p) } } }
  vm.createContext(c);
  const pre = LEGR + "\nconst BTL_Y_ON=true;let BATTLE_CARDS=" + JSON.stringify(B2.eras) + ";const BTL_VN=[\"\",\"一\",\"二\",\"三\",\"四\",\"五\"];\n" +
    "const battleSealsId=()=>store.get(\"battleSeal\",{})||{};function battleSealSave(A){store.set(\"battleSeal\",A)}function battleLegacy(){return{}}\n" +
    MARK + "\nasync function relicBook(){return \"book\"}\n" + drop + "\n" + cjr + "\n";
  vm.runInContext(pre + src + "\n" + BDFAKE + bdg + "\n;this.__P=()=>RELICS_P;", c);
  const G = (n) => vm.runInContext(n, c);
  return { c, G, mem, calls, note };
}
const QN = RELICS.qin.length;
const nOf = (s) => { const m = /的珍品 (\d+)／(\d+)/.exec(String(s || "")); return m ? [Number(m[1]), Number(m[2])] : null };
/* 舊分母（修前的寫法）：改壞驗證用 */
const OLD = {
  drop: [DROP, (s) => s.replace(/N=\(\(\(await relicsData\(\)\)\|\|\{\}\)\[e\]\|\|R\[e\]\|\|\[\]\)\.length,[^\n]*\n\s*/, "N=(R[e]||[]).length,")],
  cjr: [CJR, (s) => s.replace(/const N=\(\(\(await relicsData\(\)\)\|\|\{\}\)\[e\]\|\|L\)\.length;[^\n]*\n\s*/, "").replace("／${N}`});return{era:e,it}}", "／${L.length}`});return{era:e,it}}")],
  bdg: [BDG, (s) => s.replace(/let N=\(R\[pick\[0\]\]\|\|\[\]\)\.length;try\{[^}]*\}catch\(x\)\{\}[^\n]*/, "").replace("／${N}`}", "／${(R[pick[0]]||[]).length}`}")],
};

const CHK = {
  /* 1. 景點掉寶：還沒收杜虎符，撿到別件秦朝珍品，N＝秦朝全部件數（含杜虎符） */
  async drop(drop = DROP) {
    const E = load({ rand: () => 0.01 }, SRC, drop);
    let got = null;
    for (let i = 0; i < 200 && !got; i++) { E.mem.relics = {}; E.calls.cnt.length = 0; const r = await E.c.relicSightDrop("p", "qin", "車同軌"); if (r && E.calls.cnt[0]) got = E.calls.cnt[0] }
    assert.ok(got, "景點掉寶要開箱一次");
    const n = nOf(got); assert.ok(n, "開箱卡要寫「秦的珍品 n／N」：" + got);
    assert.equal(n[1], QN, `N 要等於秦朝全部 ${QN} 件（含還沒合符的杜虎符）：${got}`);
    assert.equal(n[0], 1, "n＝這次收到的第 1 件");
  },
  /* 2. 07c cjRelic（一盞茶連續 7 天）：同上 */
  async cjRelic(cjr = CJR) {
    const E = load({ rand: () => 0, store: { relics: {} } }, SRC, DROP, cjr);
    const r = await E.c.cjRelic("qin");
    assert.ok(r && r.era === "qin" && r.it.id !== "qin_hufu");
    const n = nOf(E.calls.cnt[0]); assert.ok(n, "開箱卡要寫 n／N：" + E.calls.cnt[0]);
    assert.equal(n[1], QN, `N 要等於秦朝全部 ${QN} 件：${E.calls.cnt[0]}`);
  },
  /* 3. 07q bdGift（飛書回禮）：同上 */
  async bdGift(bdg = BDG) {
    const E = load({ rand: () => 0, store: { relics: {} } }, SRC, DROP, CJR, bdg);
    const r = await E.c.bdGift("qin");
    assert.ok(r && r.it && r.it.id !== "qin_hufu");
    const n = nOf(E.calls.cnt[0]); assert.ok(n, "開箱卡要寫 n／N：" + E.calls.cnt[0]);
    assert.equal(n[1], QN, `N 要等於秦朝全部 ${QN} 件：${E.calls.cnt[0]}`);
  },
  /* 4. 已經收了杜虎符的人照舊（N 一直都是全部件數），而且三處跑完 RELICS_P 都換回完整那一份 */
  async owned() {
    const own = { qin: ["qin_hufu"] };
    const E = load({ rand: () => 0, store: { relics: own } });
    await E.c.cjRelic("qin");
    assert.equal(nOf(E.calls.cnt[0])[1], QN);
    assert.ok((await E.c.__P()).qin.some((x) => x.id === "qin_hufu"), "跑完要換回原本的資料");
  },
};

test("景點掉寶（07v relicSightDrop）：還沒收杜虎符時，秦朝珍品開箱卡的 N 不少 1", () => CHK.drop());
test("一盞茶連續 7 天（07c cjRelic）：還沒收杜虎符時，N 不少 1", () => CHK.cjRelic());
test("飛書回禮（07q bdGift）：還沒收杜虎符時，N 不少 1", () => CHK.bdGift());
test("已經收了杜虎符的人照舊；跑完換回完整資料", () => CHK.owned());
test("改壞驗證：三處各自換回舊分母，對應的檢查都會紅（原版當對照組要全過）", async () => {
  for (const [k, [src, bad]] of Object.entries(OLD)) {
    const b = bad(src);
    assert.notEqual(b, src, k + "：改壞有套上");
    const fn = k === "drop" ? () => CHK.drop(b) : k === "cjr" ? () => CHK.cjRelic(b) : () => CHK.bdGift(b);
    await assert.rejects(fn, /N 要等於秦朝全部/, k + "：換回舊分母，檢查要抓到 N 少 1");
  }
  await CHK.drop(); await CHK.cjRelic(); await CHK.bdGift();
});
