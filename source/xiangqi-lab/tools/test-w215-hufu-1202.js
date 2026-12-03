/* W215 第一支（12/2）杜虎符合符（m/07v2-hufu.js）：杜虎符分兩半，攻下長平之戰（qin_3）得左半、邯鄲之戰・竊符救趙（qin_9）得右半，兩半合起來才收進珍品冊。
   07v2-hufu.js 整支在 vm 裡跑；07g-battle.js 的 battleMark／battleMarkId、07v-relicdrop.js 整支、07-legend.js 的 relicsData／RELICS_P／relicsMine 用真的程式，
   珍品資料用真的 data/relics/relics.json、戰役卡用真的 data/canju/battles2.json；存檔、吐司、視窗、計時器用假的記下呼叫。畫面接線用原始碼比對（標〔原始碼〕）。
   最後一項是改壞驗證：把程式改壞幾種，對應的檢查都要抓得到（原版當對照組，要全過）。
   用法：node --test xiangqi-lab/tools/test-w215-hufu-1202.js */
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

function load(o = {}, src = SRC) {
  const mem = Object.assign({}, J(o.store || {})), calls = { toast: [], modal: [], fx: [], xp: [], fetch: 0 };
  const M = Object.create(Math); M.random = o.rand || Math.random;
  const note = { btn: null, after: [] };
  const c = {
    Math, JSON, Date, Number, String, Object, Array, Promise, Set, console,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), modal: (h, b) => { calls.modal.push([h, b]); return {} }, setTimeout: (f) => { f(); return 0 }, stillHere: () => 0,
    esc: (s) => String(s), i18nLang: () => (o.en ? "en" : "zh"), eraLabel: (k) => ({ qin: "秦" }[k] || k), shipShort: (k) => k, localDay: () => "2026-12-02",
    vibrate() {}, sheet() {}, closeSheet() {}, addXP: (n, why, key) => calls.xp.push([n, key]),
    relicFx: async (e, it) => { calls.fx.push(it.id) }, relicCjHTML: () => "",
    fetch: async () => { calls.fetch++; return { ok: true, json: async () => J(RELICS) } },
    document: { getElementById: () => ({}), createElement: () => ({ style: {}, setAttribute() {} }), head: { append() {} }, querySelector: (q) => (q.includes("qin|qin_hufu") ? note.btn : null) },
    JOURNEY_KEYS: ["m_xp", "m_relics"], JK: new Set(["m_xp", "m_relics"]),
  };
  c.Math = M;
  if (o.book) { note.btn = { attrs: {}, setAttribute(k, v) { this.attrs[k] = v }, parentElement: { after: (p) => note.after.push(p) } } }
  vm.createContext(c);
  const pre = LEGR + "\nconst BTL_Y_ON=true;let BATTLE_CARDS=" + JSON.stringify(B2.eras) + ";const BTL_VN=[\"\",\"一\",\"二\",\"三\",\"四\",\"五\"];\n" +
    "const battleSealsId=()=>store.get(\"battleSeal\",{})||{};function battleSealSave(A){store.set(\"battleSeal\",A)}function battleLegacy(){return{}}\n" +
    MARK + "\nasync function relicBook(){return \"book\"}\n" + DROP + "\n" + CJR + "\n";
  vm.runInContext(pre + src + "\n" + BDFAKE + BDG + "\n;this.__P=()=>RELICS_P;", c);
  const G = (n) => vm.runInContext(n, c);
  return { c, G, mem, calls, note };
}
const qinIx = (id) => B2.eras.qin.findIndex((x) => x.id === id);
/* 照 07c-canju.js finish 那一行：不看答案才叫 XM.mark；07g battleXM 的 mark＝battleMark(k,i,…) */
const finish = (E, id, ans) => { const XM = { mark: (o) => E.c.battleMark("qin", qinIx(id), "pk", o) }; let xs = null; if (XM && !ans) xs = XM.mark({ perfect: true, hint: false }); return xs };

/* ---------- 各項檢查（改壞驗證也用同一套） ---------- */
const CHK = {
  /* 1. 攻下左半那場得左半、右半那場得右半；別場不給 */
  halves(src) {
    const E = load({}, src);
    for (const id of B2.eras.qin.map((x) => x.id)) if (id !== "qin_3" && id !== "qin_9") E.c.battleMarkId("qin", id, "x", {});
    E.c.battleMarkId("han", "qin_3", "x", {});
    assert.deepEqual(J(E.mem.hfHalf || {}), {}, "別場、別朝不該給半符");
    assert.equal(E.calls.toast.length, 0, "別場不該跳吐司");
    E.c.battleMarkId("qin", "qin_3", "x", {});
    assert.ok(E.mem.hfHalf.L > 0 && !E.mem.hfHalf.R, "攻下長平之戰要得左半");
    assert.match(E.calls.toast[0], /左半/); assert.match(E.calls.toast[0], /邯鄲之戰/);
    E.c.battleMarkId("qin", "qin_3", "y", {});
    assert.equal(E.calls.toast.length, 1, "同一半再攻下一次不再跳吐司");
    const E2 = load({}, src); E2.c.battleMarkId("qin", "qin_9", "x", {});
    assert.ok(E2.mem.hfHalf.R > 0 && !E2.mem.hfHalf.L, "攻下邯鄲之戰要得右半"); assert.match(E2.calls.toast[0], /右半/);
    assert.ok(!(E2.mem.relics && (E2.mem.relics.qin || []).includes("qin_hufu")), "只有一半不該拿到杜虎符");
  },
  /* 1b. 看答案不給（照 07c finish：看答案不叫 mark）；不看答案就照常給 */
  answer(src) {
    const E = load({}, src);
    finish(E, "qin_3", true);
    assert.equal(E.mem.hfHalf, undefined, "看答案不該給半符");
    assert.equal(E.mem.battleSeal, undefined, "看答案也不算攻下（對照）");
    finish(E, "qin_3", false);
    assert.ok(E.mem.hfHalf && E.mem.hfHalf.L > 0, "不看答案解開要給左半");
  },
  /* 2. 兩半都有 → relics.qin 有 qin_hufu，只加一次；跳一張合符卡 */
  merge(src) {
    const E = load({ store: { relics: { qin: ["qin_bamboo"], han: ["han_flyinghorse"] } } }, src);
    E.c.battleMarkId("qin", "qin_9", "x", {}); E.c.battleMarkId("qin", "qin_3", "x", {});
    assert.deepEqual(J(E.mem.relics.qin), ["qin_bamboo", "qin_hufu"], "合符要加進 relics.qin");
    assert.deepEqual(J(E.mem.relics.han), ["han_flyinghorse"], "別朝收藏不動");
    assert.ok(E.mem.hfHalf.m > 0, "要記合符時間");
    assert.equal(E.calls.modal.length, 1, "合符要跳一張小卡");
    E.c.battleMarkId("qin", "qin_3", "z", {}); E.c.battleMarkId("qin", "qin_9", "z", {}); E.c.hfMerge();
    assert.equal(E.mem.relics.qin.filter((x) => x === "qin_hufu").length, 1, "杜虎符只能加一次");
    assert.ok(E.c.hfState().m, "合符後算已合");
  },
  /* 3. 舊存檔已有 qin_hufu：不收回、不跳卡、不跳吐司，hfHalf 視為已合 */
  legacy(src) {
    const E = load({ store: { relics: { qin: ["qin_hufu", "qin_bamboo"] } } }, src);
    assert.deepEqual(J(E.c.hfState()), { L: true, R: true, m: true }, "舊存檔已有杜虎符＝兩半都算有、已合");
    E.c.battleMarkId("qin", "qin_3", "x", {}); E.c.battleMarkId("qin", "qin_9", "x", {});
    assert.deepEqual(J(E.mem.relics.qin), ["qin_hufu", "qin_bamboo"], "舊存檔的杜虎符不收回、不重複加");
    assert.equal(E.calls.modal.length, 0, "舊存檔不跳合符卡");
    assert.equal(E.calls.toast.length, 0, "舊存檔不跳半符吐司");
    assert.equal(E.c.hfBookNote(), "", "珍品冊不顯示半符那一行");
  },
  /* 4. 景點掉寶：還沒收的人，烽火台緣分、指定稀有等級都抽不到杜虎符；跑完 RELICS_P 換回原本那一份 */
  drop(src) {
    const E = load({ rand: () => 0 }, src);   /* 亂數 0：一定抽中、一定先走緣分表（烽火台→杜虎符） */
    return (async () => {
      const r = await E.c.relicSightDrop("p", "qin", "烽火台");
      assert.equal(r, true); assert.equal(E.calls.fx.length, 1);
      assert.notEqual(E.calls.fx[0], "qin_hufu", "烽火台不該再掉杜虎符");
      assert.ok(!(E.mem.relics.qin || []).includes("qin_hufu"));
      const R = await E.c.__P(); assert.ok(R.qin.some((x) => x.id === "qin_hufu"), "跑完要換回原本的資料（珍品冊照樣列杜虎符）");
      /* 稀有等級只剩杜虎符沒收：開發者「必中・稀有」也只能算重複 */
      const rare = RELICS.qin.filter((x) => x.rarity === "rare" && x.id !== "qin_hufu").map((x) => x.id);
      const E2 = load({ store: { relics: { qin: rare }, relicDropForce: "rare" } }, src);
      E2.c.DEVTOOLS = () => true;
      for (let i = 0; i < 30; i++) await E2.c.relicSightDrop("y", "qin", "驛站" + i);
      assert.ok(E2.calls.fx.length === 30 && !E2.calls.fx.includes("qin_hufu"), "候選裡不該有杜虎符：" + E2.calls.fx.join(","));
      assert.ok(!(E2.mem.relics.qin || []).includes("qin_hufu"));
      /* 隨機跑 300 次（指定任意等級），秦朝其他 9 件都抽得到、杜虎符一次都沒有 */
      const E3 = load({ store: { relicDropForce: "any" } }, src); E3.c.DEVTOOLS = () => true;
      for (let i = 0; i < 300; i++) { E3.mem.relics = {}; await E3.c.relicSightDrop("p", "qin", "車同軌") }
      assert.ok(!E3.calls.fx.includes("qin_hufu"), "隨機抽到杜虎符了");
      assert.equal(new Set(E3.calls.fx).size, 9, "其他 9 件都要抽得到：" + [...new Set(E3.calls.fx)].join(","));
    })();
  },
  /* 4b. 已經收的人照舊：候選資料不換（全部收齊時，重複會抽到杜虎符） */
  dropOwned(src) {
    return (async () => {
      const E = load({ store: { relics: { qin: QIN_ALL.slice() }, relicDropForce: "rare" } }, src); E.c.DEVTOOLS = () => true;
      for (let i = 0; i < 80; i++) await E.c.relicSightDrop("p", "qin", "烽火台");
      assert.ok(E.calls.fx.includes("qin_hufu"), "已經收的人，重複照舊可能是杜虎符");
      assert.deepEqual(J(E.mem.relics.qin), QIN_ALL, "已經收的人收藏不變");
    })();
  },
  /* 6. 補發：舊存檔只有戰役印有 qin_3 → 補左半（不跳吐司、不跳卡）；兩場都有 → 合符、只加一次、只跳一次 */
  backfill(src) {
    return (async () => {
      const E = load({ store: { relics: { qin: ["qin_bamboo"] }, battleSeal: { qin: { qin_3: { at: 123, h: 0 } } } } }, src);
      await E.c.relicBook();
      assert.deepEqual(E.mem.hfHalf ? J(E.mem.hfHalf) : null, { L: 123 }, "只有長平之戰的印要補左半（時間照戰役印）");
      assert.equal(E.calls.modal.length + E.calls.toast.length, 0, "補一半不跳卡、不跳吐司");
      E.mem.battleSeal = { qin: { qin_3: { at: 123 }, qin_9: { at: 456 } } };
      await E.c.relicBook(); await E.c.relicBook(); E.c.hfSync(); E.c.battleMarkId("qin", "qin_5", "x", {});
      assert.deepEqual(J(E.mem.relics.qin), ["qin_bamboo", "qin_hufu"], "兩場都有要合符、只加一次");
      assert.equal(E.calls.modal.length, 1, "同一份存檔只跳一次合符卡");
      /* 只打過長平之戰的舊存檔，打下邯鄲之戰那一刻直接合符 */
      const E2 = load({ store: { battleSeal: { qin: { qin_3: { at: 9 } } } } }, src);
      E2.c.battleMarkId("qin", "qin_9", "x", {});
      assert.ok((E2.mem.relics.qin || []).includes("qin_hufu"), "打下另一場要直接合符"); assert.equal(E2.calls.modal.length, 1);
      assert.ok(!E2.calls.toast.some((t) => /再攻下/.test(t)), "不該再叫玩家去攻下已經打過的長平之戰");
      /* 舊存檔已經有杜虎符、兩場也都打過：不跳 */
      const E3 = load({ store: { relics: { qin: ["qin_hufu"] }, battleSeal: { qin: { qin_3: { at: 1 }, qin_9: { at: 2 } } } } }, src);
      await E3.c.relicBook(); E3.c.hfSync();
      assert.equal(E3.calls.modal.length, 0); assert.deepEqual(J(E3.mem.relics.qin), ["qin_hufu"]);
    })();
  },
  /* 7. 07c cjRelic：還沒收的人拿不到杜虎符；已經收的照舊 */
  cjRelic(src) {
    return (async () => {
      const E = load({ rand: () => 0, store: { relics: { qin: NOT_HUFU(QIN_ALL) } } }, src);
      const r = await E.c.cjRelic("qin", { quiet: 1 });
      assert.ok(r && r.it && r.it.id !== "qin_hufu", "cjRelic 給了杜虎符");
      assert.ok(!E.mem.relics.qin.includes("qin_hufu") && r.era !== "qin", "秦朝只剩杜虎符，應該改給別朝");
      assert.ok((await E.c.__P()).qin.some((x) => x.id === "qin_hufu"), "跑完要換回原本的資料");
      /* 已經收的人：全部收齊時指名藏局，杜虎符那一局照樣挑得到 */
      const all = {}; for (const e of Object.keys(RELICS)) if (Array.isArray(RELICS[e])) all[e] = RELICS[e].map((x) => x.id);
      const sol = {}; for (const x of RELICS.qin) if (x.id !== "qin_hufu") sol[x.id] = { at: 1 };
      const E2 = load({ rand: () => 0, store: { relics: all, relicSolved: sol } }, src);
      const r2 = await E2.c.cjRelic("qin", { quiet: 1 });
      assert.ok(r2 && r2.named && r2.it.id === "qin_hufu", "已經收的人不受影響：" + JSON.stringify(r2 && r2.it && r2.it.id));
    })();
  },
  /* 8. 07q bdGift：還沒收的人回禮拿不到杜虎符；已經收的照舊 */
  bdGift(src) {
    return (async () => {
      const E = load({ rand: () => 0, store: { relics: { qin: NOT_HUFU(QIN_ALL) } } }, src);
      const r = await E.c.bdGift("qin");
      assert.ok(r && !r.it, "秦朝只剩杜虎符時，回禮要改成修為：" + JSON.stringify(r && r.it && r.it.id));
      assert.ok(!E.mem.relics.qin.includes("qin_hufu"), "bdGift 給了杜虎符");
      const own = NOT_HUFU(QIN_ALL).filter((x) => x !== "qin_crossbow").concat("qin_hufu");
      const E2 = load({ rand: () => 0, store: { relics: { qin: own } } }, src);
      const r2 = await E2.c.bdGift("qin");
      assert.ok(r2 && r2.it && r2.it.id === "qin_crossbow", "已經收的人照舊拿別的");
    })();
  },
};

test("5. 兩場戰役 id 在 data/canju/battles.json eras.qin 找得到（年代：戰國晚期、秦國參戰）；執行時讀的 battles2.json 也有，名字對得上", () => {
  const E = load(), H = J(E.G("HF_HALF")), NM = J(E.G("HF_NM"));
  assert.deepEqual(H, { L: "qin_3", R: "qin_9" });
  for (const s of ["L", "R"]) {
    for (const [f, B] of [["battles.json", B1], ["battles2.json", B2]]) {
      const c = (B.eras.qin || []).find((x) => x.id === H[s]);
      assert.ok(c, f + " eras.qin 找不到 " + H[s]);
      assert.equal(c.name, NM[s][0], f + " " + H[s] + " 名字對不上");
      const y = /前\s*(\d+)/.exec(c.year || ""); assert.ok(y && +y[1] > 221 && +y[1] < 300, H[s] + " 年代不在戰國晚期：" + c.year);
    }
  }
});
test("1. 攻下左半那場得左半、右半那場得右半；別場、別朝不給（真的 battleMarkId）", () => CHK.halves());
test("1b. 看答案不給：照 07c-canju finish 只在不看答案時叫 XM.mark〔原始碼＋行為〕", () => {
  assert.ok(CANJU.includes("if(XM&&!R.ans)try{xs=XM.mark("), "〔原始碼〕07c finish 看答案不叫 mark");
  assert.ok(BTL.includes("mark:o=>battleMark(k,i,pk[i],o)"), "〔原始碼〕07g battleXM 的 mark 走 battleMark");
  CHK.answer();
});
test("2. 兩半都有 → relics.qin 有 qin_hufu，只加一次；跳一張合符小卡", () => CHK.merge());
test("3. 舊存檔已有 qin_hufu：不收回、不跳卡、hfHalf 視為已合", () => CHK.legacy());
test("4. 景點掉寶：還沒收的人候選裡沒有 qin_hufu（含烽火台緣分表），跑完換回原本資料", () => CHK.drop());
test("4b. 景點掉寶：已經收的人照舊", () => CHK.dropOwned());

test("6. 補發：照戰役印補半符；兩場都打過直接合符，只加一次、只跳一次；已有杜虎符不跳", () => CHK.backfill());
test("7. 07c cjRelic（一盞茶 7 天、古戰場集滿）：還沒收的人拿不到杜虎符，已經收的照舊", () => CHK.cjRelic());
test("8. 07q bdGift（驛站飛書回禮）：還沒收的人拿不到杜虎符，已經收的照舊", () => CHK.bdGift());

test("合符小卡：繁中、英文都有；只寫「戰國時代的秦國」不寫年份；竊符救趙寫清楚是魏國的兵符；按鈕有字（旁白名稱）", () => {
  for (const en of [false, true]) {
    const E = load({ en });
    E.c.battleMarkId("qin", "qin_3", "x", {}); E.c.battleMarkId("qin", "qin_9", "x", {});
    const [h, btns] = E.calls.modal[0];
    assert.ok(!/前\s*\d|\d{3,4}\s*年|BC|BCE/.test(h), "合符卡不寫確切年份");
    assert.ok(btns.length === 1 && String(btns[0][0]).trim().length > 0, "按鈕要有字");
    if (!en) {
      for (const s of ["戰國時代的秦國", "燔隧之事，雖毋會符，行殹", "虎符分兩半，國君和將領各拿一半，對得上才能出兵。", "那是魏國的兵符，不是這件杜虎符"]) assert.ok(h.includes(s), "缺：" + s);
    } else {
      assert.ok(!/[㐀-鿿]/.test(h.replace(/<[^>]*>/g, "")), "英文模式的小卡不該有中文：" + h.replace(/<[^>]*>/g, "").match(/[㐀-鿿].{0,10}/));
      assert.match(h, /Warring States/); assert.match(h, /not this Du Tiger Tally/);
      assert.ok(E.calls.toast.every((t) => !/[㐀-鿿]/.test(t)), "英文吐司不該有中文");
    }
  }
});

test("珍品冊：還沒合符時杜虎符那一格下面多一行半符現況，格子旁白也寫上；合了就不加", async () => {
  const E = load({ book: true }); E.c.battleMarkId("qin", "qin_3", "x", {});
  assert.equal(await E.c.relicBook(), "book", "包一層要把原本的回傳值傳回去");
  assert.equal(E.note.after.length, 1);
  assert.equal(E.note.after[0].textContent, "🐯 杜虎符：左半 ✔／右半 ？・攻下邯鄲之戰・竊符救趙得另一半");
  assert.equal(E.note.btn.attrs["aria-label"], E.note.after[0].textContent);
  const E0 = load({ book: true }); assert.equal(E0.c.hfBookNote(), "🐯 杜虎符：左半 ？／右半 ？・攻下長平之戰、邯鄲之戰・竊符救趙各得一半");
  const E2 = load({ book: true, store: { relics: { qin: ["qin_hufu"] } } }); await E2.c.relicBook();
  assert.equal(E2.note.after.length, 0, "已經有杜虎符不加那一行");
});

test("接線：只包一次、存檔鍵跟旅程走；m.html 載入順序在 07g、07v、07u、07-legend 之後〔原始碼＋行為〕", () => {
  const E = load(); assert.ok(E.G("JOURNEY_KEYS").includes("m_hfHalf") && E.G("JK").has("m_hfHalf"));
  const f = E.G("battleMarkId"), s = E.G("relicSightDrop"), b = E.G("relicBook"), cr = E.G("cjRelic"), bg = E.G("bdGift");
  assert.ok(f.hf && s.hf && b.hf && cr.hf && bg.hf, "五個都要包到（bdGift 在後面載入，靠函式宣告提前）");
  vm.runInContext("{\n" + SRC + "\n}", E.c);   /* 再載入一次（包在區塊裡，常數不衝突） */
  assert.equal(E.G("battleMarkId"), f, "battleMarkId 不能包兩次"); assert.equal(E.G("relicSightDrop"), s); assert.equal(E.G("relicBook"), b); assert.equal(E.G("cjRelic"), cr); assert.equal(E.G("bdGift"), bg);
  assert.equal(E.G("JOURNEY_KEYS").filter((k) => k === "m_hfHalf").length, 1, "存檔鍵只補一次");
  const at = (m) => { const i = HTML.indexOf("//#include m/" + m + "\n"); assert.ok(i >= 0, "m.html 沒有 " + m); return i };
  const me = at("07v2-hufu.js"); for (const m of ["07-legend.js", "07c-canju.js", "07g-battle.js", "07u-women.js", "07v-relicdrop.js"]) assert.ok(at(m) < me, m + " 要在 07v2-hufu.js 前面");
  const sc = (m) => HTML.lastIndexOf("<script>", at(m)); assert.equal(sc("07q-buddy.js"), sc("07v2-hufu.js"), "07q-buddy 跟 07v2 要在同一個 script，函式宣告才會提前");
  assert.equal(HTML.split("//#include m/07v2-hufu.js").length, 2, "只載入一次");
  assert.ok(!SRC.includes("\r") && !/\\/.test(SRC), "〔原始碼〕不能有 CRLF、反斜線");
  assert.ok(!SRC.includes("//"), "〔原始碼〕不用 // 註解（會吃掉同一行後面的程式）");
});

test("改壞驗證：每種改壞都要讓對應的檢查失敗；原版當對照組全過", async () => {
  const MUT = [
    ["別場也給半符", "cid===HF_HALF.L?\"L\":cid===HF_HALF.R?\"R\":\"\"", "cid===HF_HALF.R?\"R\":\"L\"", "halves"],
    ["合符加兩次", "if(!L.includes(HF_ID)){M[HF_ERA]=L.concat(HF_ID)", "{M[HF_ERA]=L.concat(HF_ID)", "merge"],
    ["合符時清掉原有收藏", "M[HF_ERA]=L.concat(HF_ID)", "M[HF_ERA]=[HF_ID]", "merge"],
    ["舊存檔的杜虎符不認得", "return Array.isArray(M[HF_ERA])&&M[HF_ERA].includes(HF_ID)}", "return false}", "legacy"],
    ["舊存檔照樣跳卡", "if(!s)return null;if(hfOwned())return null;", "if(!s)return null;", "legacy"],
    ["不補發", "function hfSync(){if(hfOwned())return null;", "function hfSync(){return null;", "backfill"],
    ["補發兩次", "function hfSync(){if(hfOwned())return null;", "function hfSync(){", "backfill"],
    ["cjRelic 沒擋", "cjRelic=function(){return hfNoHufuCall(cr0,this,arguments)}", "cjRelic=function(){return cr0.apply(this,arguments)}", "cjRelic"],
    ["bdGift 沒擋", "bdGift=function(){return hfNoHufuCall(bg0,this,arguments)}", "bdGift=function(){return bg0.apply(this,arguments)}", "bdGift"],
    ["景點掉寶沒拿掉杜虎符", "&&!hfOwned()){P0=relicsData();RELICS_P=", "&&false){P0=relicsData();RELICS_P=", "drop"],
  ];
  for (const k of Object.keys(CHK)) await CHK[k](SRC);   /* 對照組 */
  for (const [nm, a, b, k] of MUT) {
    assert.equal(SRC.split(a).length, 2, "改壞〈" + nm + "〉找不到要改的那一段（或不只一處）");
    const bad = SRC.replace(a, b); assert.notEqual(bad, SRC);
    let failed = false, why = "";
    try { await CHK[k](bad) } catch (e) { failed = true; why = String(e.message).split("\n")[0] }
    console.log("改壞〈" + nm + "〉→ 檢查 " + k + "：" + (failed ? "抓到（" + why + "）" : "沒抓到"));
    assert.ok(failed, "改壞〈" + nm + "〉沒被 " + k + " 抓到");
  }
});
