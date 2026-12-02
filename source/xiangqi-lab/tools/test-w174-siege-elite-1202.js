// W174 星門圍城強敵關第一支（12/2，開發者選單「先做強敵屬性，借將下一支」）：m/07bhg-elite.js。
// 不開瀏覽器：vm 照 App 的順序載 07bhg-gatesiege.js、07sg2-siege2.js、07bhg-elite.js，另外載一份不含 07bhg-elite.js 的當對照（＝main 的行為）。
//   ① 只有照解鎖順序（SG2G.ORD）第 5、10、15、20 關是強敵關；其他關的關卡資料、開局 FEN、SG2G.boot 開出來的 td（易中難三種）跟對照一字不差
//   ② 同一關算兩次一樣、重新載入也一樣；屬性照第幾關輪替（強將、伏兵、急援、鐵壁），強敵關跟對照只差那一個屬性
//   ③ 伏兵加子後的盤面用 core.js 另外驗：雙方將帥都在、加的子落在空格、在敵方半場、不佔星門與補給點、紅黑都沒被將、紅方有步、子數連援軍不超過標準
//   ④ 說明：選關卡片讀螢幕標籤（th）有「強敵關：○○」；開局吐司那句四種（伏兵三種棋子）英文都翻得出來
//   ⑤ 改壞驗證：五種改壞各自讓對應的檢查失敗
// 用法：node source/run-tests.js test-w174-siege-elite-1202.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = p => fs.readFileSync(path.join(ROOT, p), "utf8").replace(/\r\n/g, "\n");
const C = require(path.join(ROOT, "xiangqi-lab/site/core.js"));
const GS = rd("xiangqi-db/m/07bhg-gatesiege.js"), S2 = rd("xiangqi-db/m/07sg2-siege2.js"), EL = rd("xiangqi-db/m/07bhg-elite.js"), I18 = rd("xiangqi-db/m/07i18n.js"), HTML = rd("xiangqi-db/m.html");
const J = x => JSON.parse(JSON.stringify(x));

/* 載入：elite＝07bhg-elite.js 的原始碼（null＝不載，當對照）；i18n＝07i18n.js 的原始碼（只跑 #I18N-PURE 區段） */
function load(elite, i18n) {
  const ctx = { console, Math, JSON }; vm.createContext(ctx);
  vm.runInContext(GS + "\n;this.GSV=GSV;", ctx, { filename: "07bhg-gatesiege.js" });
  vm.runInContext(S2 + "\n;this.SG2G=SG2G;this.SG2=SG2;", ctx, { filename: "07sg2-siege2.js" });
  if (elite != null) vm.runInContext(elite + "\n;this.sgelOf=sgelOf;", ctx, { filename: "07bhg-elite.js" });
  let T = null;
  if (i18n != null) {
    const i = i18n.indexOf("#I18N-PURE-BEGIN"), j = i18n.indexOf("/* #I18N-PURE-END */"); const c2 = {}; vm.createContext(c2);
    vm.runInContext(i18n.slice(i18n.indexOf("\n", i) + 1, j) + ";this.i18nText=i18nText;", c2, { filename: "07i18n(純函式)" }); T = c2.i18nText;
  }
  return { G: ctx.GSV, SG: ctx.SG2G, sgelOf: ctx.sgelOf, T };
}
/* 開一盤：照 gsvStart 的做法（FEN → 盤面 → SG2G.boot）；隊伍、天賦固定成沒有，結果才可比 */
function open(K, n, diff) {
  const f = K.G.startFen(n, C), P = { board: C.parseFen(f), turn: "r", moves: [], human: "r", journey: "bh:gs" + n };
  P.td = K.SG.boot({ mode: K.SG.MODE, lv: n, diff, sq: null, tal: {} }, P, C); return { f, P, td: P.td };
}
const BASE = load(null, null);
const ELITE_POS = [5, 10, 15, 20], KINDS = ["elv", "add", "wv", "hp"];
const SAYS = ["強敵關：強將——敵方棋子等級 +3", "強敵關：伏兵——敵方開局多一隻車", "強敵關：伏兵——敵方開局多一隻馬", "強敵關：伏兵——敵方開局多一隻砲", "強敵關：急援——星門援軍每波提早 1 回合", "強敵關：鐵壁——敵方將帥體力 ×1.5"];
const CJK = /[㐀-鿿豈-﫿]/;

/* 全部檢查集中在這裡：正式測試逐項 assert，改壞驗證用同一份看哪一項失敗。回 {檢查名: 錯誤字串或 ""} */
function checks(elite, i18n) {
  const out = {}, run = (k, f) => { try { f(); out[k] = "" } catch (e) { out[k] = String(e && e.message || e).slice(0, 200) } };
  let K; try { K = load(elite, i18n) } catch (e) { return { load: String(e.message) } }
  const ORD = K.SG.ORD, elite5 = ORD.filter((n, i) => (i + 1) % 5 === 0);
  /* ① 強敵關的位置；非強敵關跟對照完全一樣 */
  run("位置", () => {
    const got = ORD.filter(n => K.sgelOf(n)); assert.deepEqual(J(got), J(elite5), "強敵關＝ORD 第 5、10、15、20 關");
    assert.deepEqual(J(ELITE_POS.map(p => ORD[p - 1])), J(got));
    for (const n of K.G.CHP[0].lv.concat([101, 102, 103, 999])) assert.equal(K.sgelOf(n), null, "序章、車輪戰、不存在的關不是強敵關：" + n);
  });
  run("非強敵關不變", () => {
    for (const n of K.G.LVN) {
      if (K.sgelOf(n)) continue;
      assert.deepEqual(J(K.G.LV[n]), J(BASE.G.LV[n]), "關卡資料 " + n);
      assert.deepEqual(J(K.G.lvOf(n)), J(BASE.G.lvOf(n)), "lvOf " + n);
      assert.equal(K.G.startFen(n, C), BASE.G.startFen(n, C), "開局 FEN " + n);
      for (const d of [1, 2, 3]) { const a = open(K, n, d), b = open(BASE, n, d); assert.equal(a.P.turn, "r"); assert.deepEqual(J(a.td), J(b.td), "td " + n + " 難度 " + d) }
    }
  });
  /* ② 固定、輪替、只差一個屬性 */
  run("固定輪替", () => {
    const K2 = load(elite, null);
    for (const n of ORD) assert.deepEqual(J(K.sgelOf(n)), J(K.sgelOf(n)), "同一關算兩次"), assert.deepEqual(J(K.sgelOf(n)), J(K2.sgelOf(n)), "重新載入一樣");
    assert.deepEqual(J(ELITE_POS.map(p => K.sgelOf(ORD[p - 1]).id)), KINDS, "第 5／10／15／20 關＝強將、伏兵、急援、鐵壁");
    for (const p of ELITE_POS) assert.equal(K.sgelOf(ORD[p - 1]).pos, p);
  });
  run("強敵關只差一個屬性", () => {
    for (const n of elite5) {
      const E = K.sgelOf(n), V = K.G.LV[n], V0 = BASE.G.LV[n];
      const keep = o => { const x = J(o); delete x.th; delete x.elv; delete x.sgel; return x };
      assert.deepEqual(keep(V), keep(V0), "關卡資料只多 th／elv／sgel：" + n); assert.equal(V.sgel, E.id);
      for (const d of [1, 2, 3]) {
        const a = open(K, n, d), b = open(BASE, n, d), A = a.td, B = b.td;
        assert.equal(A.sgel, E.id); assert.equal(A.diff, B.diff); assert.equal(A.depth, B.depth, "電腦想幾步不變"); assert.equal(a.P.turn, "r", "紅方先走不變");
        assert.equal(A.elv, E.id === "elv" ? B.elv + 3 : B.elv, "等級");
        const bk = A.s.b.indexOf("k"), bk0 = B.s.b.indexOf("k");
        assert.equal(A.s.x[bk], E.id === "hp" ? Math.round(B.s.x[bk0] * 1.5) : E.id === "elv" ? A.s.x[bk] : B.s.x[bk0], "敵將體力");
        if (E.id === "hp") assert.equal(A.s.h[bk], A.s.x[bk], "鐵壁開局滿血");
        if (E.id === "elv") assert.ok(A.s.x[bk] > B.s.x[bk0] && A.s.a[bk] >= B.s.a[bk0], "強將：數值真的變高");
        assert.deepEqual(J(A.waves.map(w => w.at)), J(B.waves.map(w => E.id === "wv" ? Math.max(1, w.at - 1) : w.at)), "援軍回合");
        assert.deepEqual(J(A.waves.map(w => [w.p, w.sq])), J(B.waves.map(w => [w.p, w.sq])), "援軍棋種、門格不變");
        const diffSq = []; for (let q = 0; q < 90; q++) if (A.s.b[q] !== B.s.b[q]) diffSq.push(q);
        assert.deepEqual(diffSq, E.id === "add" ? [E.add[1]] : [], "盤面只差伏兵那一格");
        const red = s => s.b.map((p, q) => p && p === p.toUpperCase() ? [p, s.h[q], s.a[q], s.d[q]] : null);
        assert.deepEqual(J(red(A.s)), J(red(B.s)), "紅方不變");
        assert.deepEqual(J(A.res), J(B.res)); assert.deepEqual(J(A.sp), J(B.sp)); assert.equal(A.r3, B.r3, "三星回合不變");
      }
    }
  });
  /* ③ 伏兵盤面合法（core.js 獨立驗） */
  run("伏兵盤面合法", () => {
    const adds = elite5.filter(n => K.sgelOf(n).id === "add"); assert.ok(adds.length >= 1, "至少一關是伏兵");
    for (const n of adds) {
      const E = K.sgelOf(n), f = K.G.startFen(n, C), b = C.parseFen(f), b0 = C.parseFen(BASE.G.startFen(n, C)), [p, q] = E.add, pl = K.G.plan(n);
      assert.equal(b0[q], null, "加在空格上（沒有疊子）"); assert.equal(b[q], p); assert.ok(/^[rnc]$/.test(p), "加的是車馬炮");
      assert.equal(b.filter(Boolean).length, b0.filter(Boolean).length + 1, "只多一子");
      assert.ok(Math.floor(q / 9) <= 4, "在敵方半場");
      assert.equal(b.filter(x => x === "K").length, 1); assert.equal(b.filter(x => x === "k").length, 1, "雙方將帥都在");
      assert.ok(!C.inCheck(b, "r"), "紅方開局沒被將"); assert.ok(!C.inCheck(b, "b"), "黑方開局沒被將");
      assert.ok(C.legal(b, "r").length > 0, "紅方有棋可走");
      const kq = b.indexOf("K"), kk = b.indexOf("k"); if (kq % 9 === kk % 9) { let blk = false; for (let i = kk + 9; i < kq; i += 9) if (b[i]) blk = true; assert.ok(blk, "將帥沒照面") }
      assert.ok(!pl.waves.some(w => w.sq === q) && !pl.dp.some(d => d.sq === q), "不佔星門、補給點");
      assert.ok(b.filter(x => x === p).length + pl.waves.filter(w => w.p === p).length <= 2, "子數連援軍不超過標準（援軍不會因為超過而消失）");
      for (const d of [1, 2, 3]) { const o = open(K, n, d); assert.deepEqual(J(o.td.s.b), J(o.P.board), "td 的盤面＝畫面（含 3D）讀的那一份"); assert.ok(o.td.s.h[q] > 0 && o.td.s.a[q] > 0, "加的子有數值") }
    }
  });
  /* ④ 說明文字與英文 */
  run("說明", () => {
    for (const n of elite5) {
      const E = K.sgelOf(n); assert.ok(SAYS.includes(E.say), "吐司那句是登記過的：" + E.say);
      assert.ok(K.G.LV[n].th.includes("強敵關：" + E.nm), "選關卡片讀螢幕標籤念得到：" + n);
      assert.ok(K.G.LV[n].th.startsWith(BASE.G.LV[n].th), "原本的主題還在");
    }
    if (K.T) for (const s of SAYS) for (const x of [s, "⚔ " + s]) { const e = K.T(x); assert.ok(e && !CJK.test(e), "英文：" + x + " → " + e) }
  });
  return out;
}

test("① 只有照解鎖順序第 5、10、15、20 關是強敵關（易 5、中 2、中 7、難 4）；序章、車輪戰不是", () => {
  const R = checks(EL, I18); assert.equal(R.位置, "");
  assert.deepEqual(ELITE_POS.map(p => BASE.SG.nameOf(BASE.SG.ORD[p - 1])), ["易 5", "中 2", "中 7", "難 4"]);
});
test("① 非強敵關跟沒有這支模組時一字不差：關卡資料、lvOf、開局 FEN、紅方先走、易中難三種 SG2G.boot 開出來的 td", () => {
  assert.equal(checks(EL, I18).非強敵關不變, "");
});
test("② 同一關算兩次一樣、重新載入一樣，屬性照第幾關輪替：強將、伏兵、急援、鐵壁", () => {
  assert.equal(checks(EL, I18).固定輪替, "");
});
test("② 強敵關跟對照只差那一個屬性：等級、伏兵那一格、援軍回合、敵將體力各自只在自己那一關變；紅方、先手、電腦步數、三星回合不變", () => {
  assert.equal(checks(EL, I18).強敵關只差一個屬性, "");
});
test("③ 伏兵加子後的盤面用 core.js 驗合法：將帥都在、沒疊子、敵方半場、不佔門格、沒被將、紅方有步、子數不超過標準", () => {
  assert.equal(checks(EL, I18).伏兵盤面合法, "");
});
test("④ 選關卡片讀螢幕標籤有「強敵關：○○」；開局吐司那句（含 ⚔）英文都翻得出來", () => {
  assert.equal(checks(EL, I18).說明, "");
});
test("④ 開局吐司：強敵關開局 1.6 秒跳「⚔ 強敵關：○○」並交給 axSay 念；已經離開這一盤就不跳；不是強敵關不排計時器", () => {
  function boot(n, still) {
    const ctx = { console, Math, JSON, window: {}, T: [], S: [], A: [] }; vm.createContext(ctx);
    ctx.setTimeout = (f, ms) => { ctx.T.push([f, ms]); return 1 }; ctx.toast = m => ctx.S.push(m); ctx.axSay = m => ctx.A.push(m);
    vm.runInContext(GS + "\n;this.GSV=GSV;", ctx); vm.runInContext(S2 + "\n;this.SG2G=SG2G;", ctx); vm.runInContext(EL, ctx);
    ctx.gsvStill = J => () => still && J === "bh:gs" + n;   /* 07bhg 的 gsvStill 要 store、location：這裡換成假的（還在不在這一盤） */
    const P = { board: C.parseFen(ctx.GSV.startFen(n, C)), turn: "r", moves: [], human: "r", journey: "bh:gs" + n };
    ctx.SG2G.boot({ mode: ctx.SG2G.MODE, lv: n, diff: 2, sq: null, tal: {} }, P, C);
    const t = ctx.T.slice(); for (const [f] of t) f(); return { t: t.map(x => x[1]), S: ctx.S, A: ctx.A };
  }
  const ORD = BASE.SG.ORD;
  for (const p of ELITE_POS) {
    const n = ORD[p - 1], say = load(EL, null).sgelOf(n).say, r = boot(n, true);
    assert.deepEqual(J(r.t), [1600], "排一個 1.6 秒的計時器：" + n); assert.deepEqual(J(r.S), ["⚔ " + say]); assert.deepEqual(J(r.A), ["⚔ " + say], "讀螢幕也念");
    const g = boot(n, false); assert.deepEqual(J(g.S), [], "離開這一盤就不跳"); assert.deepEqual(J(g.A), []);
  }
  for (const n of [ORD[3], ORD[5], 31]) { const r = boot(n, true); assert.deepEqual(J(r.t), [], "不是強敵關不排計時器：" + n); assert.deepEqual(J(r.S), []) }
});
test("〔原始碼〕接線：m.html 緊接在 07sg2-siege2.js 後面 include；檔案只用 LF、沒有控制字元與 // 註解；名稱都 sgel／SGEL 開頭、別的模組沒有", () => {
  assert.ok(HTML.includes("//#include m/07sg2-siege2.js\n//#include m/07bhg-elite.js\n"));
  assert.ok(HTML.indexOf("//#include m/07bhg-gatesiege.js") < HTML.indexOf("//#include m/07bhg-elite.js"));
  const raw = fs.readFileSync(path.join(ROOT, "xiangqi-db/m/07bhg-elite.js"), "utf8");
  assert.ok(!raw.includes("\r")); assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(raw)); assert.ok(!raw.includes("//"), "不准 // 註解");
  const names = [...raw.matchAll(/^(?:const|let|function)\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  for (const m of raw.matchAll(/^const\s+(\w+=[^;]+);/gm)) for (const p of m[1].split(/,(?=[A-Z_]+=)/)) names.push(p.split("=")[0]);
  assert.ok(names.includes("SGEL_HP"), "一行宣告好幾個的也要數到");
  for (const n of names) assert.ok(/^(sgel|SGEL_)/.test(n), "名稱要 sgel 開頭：" + n);
  const DIR = path.join(ROOT, "xiangqi-db", "m"), others = fs.readdirSync(DIR).filter(f => f.endsWith(".js") && f !== "07bhg-elite.js").map(f => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n");
  assert.ok(!/\b(sgel[A-Z]\w*|SGEL_\w+)\b/.test(others), "別的模組沒有 sgel 開頭的名稱");
});

/* 改壞驗證：每一種改壞先確認真的改到（印出改了什麼），再看對應的檢查失敗、其他檢查照常 */
test("⑤ 改壞驗證：每 4 關、照關號輪替、伏兵擺到紅方半場、急援套到每一個強敵關、少一句英文，各自被對應的檢查擋下", () => {
  const ok = checks(EL, I18); for (const k in ok) assert.equal(ok[k], "", "原本的程式要全過：" + k);
  const M = [
    ["每 4 關一個強敵關", "EL", "SGEL_EVERY=5", "SGEL_EVERY=4", ["位置"]],
    ["屬性照關號輪替（不照第幾關）", "EL", "SGEL_KINDS[(pos/SGEL_EVERY-1)%SGEL_KINDS.length]", "SGEL_KINDS[n%SGEL_KINDS.length]", ["固定輪替"]],
    ["伏兵座標上下顛倒（擺到紅方半場）", "EL", "const q=GSV.LSQ(lu,xi);", "const q=GSV.LSQ(lu,11-xi);", ["伏兵盤面合法"]],
    ["急援套到每一個強敵關", "EL", "if(E.id===\"wv\")for", "if(E.id)for", ["強敵關只差一個屬性"]],
    ["少一句英文", "I18", "\"強敵關：急援——星門援軍每波提早 1 回合\":", "\"強敵關：急援——星門援軍每波提早一回合\":", ["說明"]],
  ];
  for (const [nm, which, from, to, want] of M) {
    const src = which === "EL" ? EL : I18; assert.equal(src.split(from).length, 2, nm + "：要改的那段只出現一次");
    const bad = src.replace(from, to); assert.notEqual(bad, src, nm + "：真的改到");
    console.log("改壞：" + nm + "（" + from + " → " + to + "）");
    const R = which === "EL" ? checks(bad, I18) : checks(EL, bad);
    for (const k of want) { assert.ok(R[k], nm + "：要被「" + k + "」擋下"); console.log("  擋下：" + k + "：" + R[k].split("\n")[0]) }
  }
});
