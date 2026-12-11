// 12/12 玩法盤查 G7（PA011 等）中文記譜三條修正的自動測試，不開瀏覽器：
//   ① P1：同一路兩個相（仕），標準寫法「相三進五」「仕四進五」「E3+5」「A4+5」「象7進5」匯入讀得到，「前相／後相」照樣認得
//   ② P2：兩條直線各有兩個以上兵（卒）時，core.notate 加路數（前兵六進一），兩步寫法不同；匯入讀得回來；不帶路數的「前兵進一」照舊報看不出是哪一步
//   ③ P3：同一路四個兵，標準的「前兵」「後兵」匯入讀得到，「一兵…四兵」照樣認得
//   ④ 內建七本書：主線、變著匯出中文記譜再匯入，全部讀得回來（資料本身有不合法步的 3 盤除外，另案）
//   ⑤ 改壞驗證：把這次的修正拿掉，①②③④ 要紅，並印出改到了什麼
// core 一律用 xiangqi-referee.js 現場組（照 build-site.js 的組法），不讀根目錄的 core.js：功能 PR 不更新根目錄網站檔，發布時才重建。
// 用法：node --test xiangqi-lab/tools/test-notation-samefile-1212.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const TOOLS = __dirname, LAB = path.join(TOOLS, ".."), ROOT = path.join(LAB, ".."), M = path.join(ROOT, "xiangqi-db", "m");
const rd = f => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const REF_PATH = path.join(ROOT, "xiangqi-referee.js");
const REF = rd(REF_PATH), COACH = rd(path.join(M, "10d-coach.js")), I18N = rd(path.join(M, "07i18n.js"));
const DATA = path.join(LAB, "site", "data");

/* 照 build-site.js 的組法組 core（取它「1. core.js」那一段跑，裁判程式的文字可以換成改壞的版本） */
const BS = rd(path.join(TOOLS, "build-site.js"));
const BS_CORE = BS.slice(0, BS.indexOf('if(process.argv.includes("--core-only"))')).replace(/^#!.*\n/, "");
assert.ok(BS_CORE.length > 1000 && BS_CORE.includes("const core="), "build-site.js 找不到組 core 的那一段");
function buildCore(refText) {
  const fsx = Object.assign({}, fs, { readFileSync: (p, ...a) => path.resolve(String(p)) === path.resolve(REF_PATH) ? refText : fs.readFileSync(p, ...a) });
  const req = n => n === "fs" ? fsx : require(n);
  const core = new Function("require", "__dirname", "process", BS_CORE + ";return core;")(req, TOOLS, { argv: [] });
  const ctx = { module: { exports: null } }; vm.createContext(ctx);
  vm.runInContext(core + ";module.exports=XQCore;", ctx, { filename: "core.js" });
  return ctx.module.exports;
}
function loadCoach(C, coachText) {
  const mem = {};
  const ctx = { console, TextEncoder, TextDecoder, btoa, atob, isFinite, Date, Math, JSON, encodeURIComponent, decodeURIComponent, URLSearchParams,
    store: { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v) } },
    esc: s => String(s == null ? "" : s), evt: () => "", myName: () => "小明", oppTw: s => String(s), PLAYER: { r: "紅方", b: "黑方" }, navigator: {} };
  ctx.window = ctx; ctx.XQCore = C; vm.createContext(ctx);
  vm.runInContext(coachText + ";this.X={pgnBuild,pgnTxt,pgnFromItem,pgnIParse,pgnRes};", ctx, { filename: "10d-coach.js" });
  return ctx.X;
}
function loadI18n(text) {
  const src = text.match(/^const I18N_PN=.*$/m)[0] + "\n" + text.match(/^const I18N_PL=.*$/m)[0] + "\n" + text.match(/^const I18N_NUM=.*$/m)[0] + "\n" +
    text.slice(text.indexOf("function i18nCnNum("), text.indexOf("function i18nWxf(")) + "\nthis.i18nMove=i18nMove;";
  const ctx = {}; vm.createContext(ctx); vm.runInContext(src, ctx); return ctx.i18nMove;
}

/* 每一組檢查：回 [ {名稱, 通過, 說明} ]，正式版要全過、改壞版要有紅的 */
const sq = (C, u) => [C.parseSq(u.slice(0, 2)), C.parseSq(u.slice(2, 4))];
const iccsOf = (C, G) => G.moves.map(m => C.iccs(m.f, m.t));
function checksP1(C, X) {
  const out = [], one = (name, txt, want) => { const G = X.pgnIParse(txt)[0], got = iccsOf(C, G);
    out.push({ name, ok: !G.err && got.join(" ") === want.join(" "), why: G.err ? G.err.msg : got.join(" ") }) };
  // 相三進五：三路上下各一個相（g0、g4），只有底相能進五
  one("中文 相三進五", "1. 相七進五 卒1進1 2. 相五進三 卒1進1 3. 相三進五 卒9進1", ["c0e2", "a6a5", "e2g4", "a5a4", "g0e2", "i6i5"]);
  one("WXF E3+5", "1. E7+5 P1+1 2. E5+3 P1+1 3. E3+5 P9+1", ["c0e2", "a6a5", "e2g4", "a5a4", "g0e2", "i6i5"]);
  one("中文 相三退五（上面那個相）", "1. 相七進五 卒1進1 2. 相五進三 卒1進1 3. 相三退五 卒9進1", ["c0e2", "a6a5", "e2g4", "a5a4", "g4e2", "i6i5"]);
  one("中文 仕四進五", "1. 仕六進五 卒1進1 2. 仕五進四 卒1進1 3. 仕四進五 卒9進1", ["d0e1", "a6a5", "e1f2", "a5a4", "f0e1", "i6i5"]);
  one("WXF A4+5", "1. A6+5 P1+1 2. A5+4 P1+1 3. A4+5 P9+1", ["d0e1", "a6a5", "e1f2", "a5a4", "f0e1", "i6i5"]);
  one("黑方 象7進5", "1. 兵一進一 象3進5 2. 兵一進一 象5進7 3. 兵九進一 象7進5", ["i3i4", "c9e7", "i4i5", "e7g5", "a3a4", "g9e7"]);
  one("照舊認得 後相進五", "1. 相七進五 卒1進1 2. 相五進三 卒1進1 3. 後相進五 卒9進1", ["c0e2", "a6a5", "e2g4", "a5a4", "g0e2", "i6i5"]);
  one("照舊認得 前相退五", "1. 相七進五 卒1進1 2. 相五進三 卒1進1 3. 前相退五 卒9進1", ["c0e2", "a6a5", "e2g4", "a5a4", "g4e2", "i6i5"]);
  return out;
}
const F2 = "3a1k3/3PP4/3PP4/9/9/9/9/3A5/3pAp1n1/2R1K4";   // 古典殘局譜 zx167 第 9 步前：六路、五路各兩個兵
function checksP2(C, X) {
  const out = [], b = C.parseFen(F2), nt = u => C.notate(b, ...sq(C, u));
  const us = ["d8d9", "e8e9", "d7c7", "e7f7"], cns = us.map(nt);
  out.push({ name: "四步寫法各不相同", ok: new Set(cns).size === 4, why: cns.join("、") });
  out.push({ name: "前兵帶路數（前兵六進一）", ok: cns[0] === "前兵六進一" && cns[1] === "前兵五進一", why: cns.slice(0, 2).join("、") });
  for (const [i, u] of us.entries()) {
    const G = X.pgnIParse("起始局面（FEN）：" + F2 + "（紅先）\n1. " + cns[i])[0];
    out.push({ name: "匯入「" + cns[i] + "」", ok: !G.err && iccsOf(C, G)[0] === u, why: G.err ? G.err.msg : iccsOf(C, G).join(" ") });
  }
  const G0 = X.pgnIParse("起始局面（FEN）：" + F2 + "（紅先）\n1. 前兵進一")[0];
  out.push({ name: "不帶路數的「前兵進一」照舊報看不出", ok: !!G0.err && /看不出是哪一步/.test(G0.err.msg), why: G0.err ? G0.err.msg : "竟然讀成 " + iccsOf(C, G0) });
  // 只有一條直線有兩個兵：照舊不加路數，不帶路數讀得到、帶路數也讀得到
  const f1 = "3a1k3/3P5/3P5/9/9/9/9/3A5/3pAp1n1/2R1K4", b1 = C.parseFen(f1), c1 = C.notate(b1, ...sq(C, "d8d9"));
  out.push({ name: "只有一路重兵照舊寫前兵進一", ok: c1 === "前兵進一", why: c1 });
  const G1 = X.pgnIParse("起始局面（FEN）：" + f1 + "（紅先）\n1. 前兵六進一")[0];
  out.push({ name: "只有一路重兵，帶路數也讀得到", ok: !G1.err && iccsOf(C, G1)[0] === "d8d9", why: G1.err ? G1.err.msg : iccsOf(C, G1).join(" ") });
  // 黑方：3 路、5 路各兩個卒
  const fb = "4k4/9/9/9/9/9/2p1p4/2p1p4/9/3K5", bb = C.parseFen(fb), cb = C.notate(bb, ...sq(C, "c2c1"));
  const Gb = X.pgnIParse("起始局面（FEN）：" + fb + "（黑先）\n1. …… " + cb)[0];
  out.push({ name: "黑方「" + cb + "」來回", ok: cb === "前卒3進1" && !Gb.err && iccsOf(C, Gb)[0] === "c2c1", why: cb + "／" + (Gb.err ? Gb.err.msg : iccsOf(C, Gb).join(" ")) });
  return out;
}
const F4 = "5k3/4P4/4P4/4P4/9/4P4/9/9/9/3K5";   // 同一路四個兵（e8、e7、e6、e4；最後面的 e4 前面空著才進得了）
function checksP3(C, X) {
  const out = [];
  for (const [t, u] of [["前兵平六", "e8d8"], ["後兵進一", "e4e5"], ["一兵平六", "e8d8"], ["二兵平六", "e7d7"], ["三兵平六", "e6d6"], ["四兵進一", "e4e5"]]) {
    const G = X.pgnIParse("起始局面（FEN）：" + F4 + "（紅先）\n1. " + t)[0];
    out.push({ name: "四兵同路 匯入「" + t + "」", ok: !G.err && iccsOf(C, G)[0] === u, why: G.err ? G.err.msg : iccsOf(C, G).join(" ") });
  }
  return out;
}
const BOOKS = ["shiqingyaqu", "juzhongmi", "meihuapu", "kaiju", "canju", "xuyinchuan", "brilliant"];
const KNOWN_BAD = new Set(["canju/lk082", "canju/lk175", "canju/lk176"]);   // 書上主線本身有不合法步（玩法盤查 G7 另一條），匯出就停在那一步，不屬這次
const cntAlt = a => { let k = 0; const w = ms => ms.forEach(m => (m.alts || []).forEach(x => { k++; w(x) })); w(a); return k };
function checksBooks(C, X, only) {
  const out = [];let games = 0, cnMoves = 0;
  for (const k of BOOKS) {
    const f = path.join(DATA, k + ".json"); if (!fs.existsSync(f)) { out.push({ name: "書 " + k, ok: false, why: "找不到 " + f }); continue }
    const d = JSON.parse(fs.readFileSync(f, "utf8"));
    for (const it0 of d.items) {
      if (only && !only.has(k + "/" + it0.id)) continue;
      if (KNOWN_BAD.has(k + "/" + it0.id)) continue;
      const it = C.fullItem(JSON.parse(JSON.stringify(it0))), g = X.pgnFromItem(it, { book: d.name });
      if (!g || !g.moves.length) continue;games++;cnMoves += g.moves.length;
      for (const [fmt, txt] of [["中文", X.pgnTxt(g, { cm: true })]]) {   // PGN（ICCS）不靠中文寫法，盤查時已全數讀得回來；這裡只跑中文記譜，省 CI 時間
        const G = X.pgnIParse(txt), R = G[0], tag = k + "/" + it.id + "（" + fmt + "）";
        let why = "";
        if (G.length !== 1) why = "匯入成 " + G.length + " 盤";
        else if (R.err) why = R.err.msg;
        else if (R.moves.length !== g.moves.length || R.moves.some((m, i) => m.f !== g.moves[i].f || m.t !== g.moves[i].t)) why = "主線不同";
        else if (cntAlt(R.moves) !== cntAlt(g.moves) || R.varBad) why = "變著 匯出 " + cntAlt(g.moves) + " 段、匯入 " + cntAlt(R.moves) + " 段、讀不回 " + R.varBad;
        if (why) out.push({ name: tag, ok: false, why });
      }
    }
  }
  out.push({ name: "七本書來回（" + games + " 盤、主線 " + cnMoves + " 步）", ok: only ? games >= 4 : games > 4000, why: games + " 盤" });
  return out;
}
const bad = rs => rs.filter(r => !r.ok);
const show = rs => bad(rs).slice(0, 8).map(r => "  ✘ " + r.name + "：" + r.why).join("\n");

const C = buildCore(REF), X = loadCoach(C, COACH);

test("① P1：同一路兩個相（仕），標準寫法「相三進五」「E3+5」「仕四進五」「象7進5」讀得到，前相／後相照樣認得", () => {
  const rs = checksP1(C, X); assert.equal(rs.length, 8);
  assert.deepEqual(bad(rs), [], show(rs));
});
test("② P2：兩路各有兩個兵，notate 加路數（前兵六進一）、四步寫法不同、匯入讀得回來；不帶路數照舊報看不出", () => {
  const rs = checksP2(C, X); assert.equal(rs.length, 10);
  assert.deepEqual(bad(rs), [], show(rs));
});
test("③ P3：同一路四個兵，「前兵」「後兵」與「一兵…四兵」都讀得到", () => {
  const rs = checksP3(C, X); assert.equal(rs.length, 6);
  assert.deepEqual(bad(rs), [], show(rs));
});
test("②′ 英文顯示：「前兵六進一」翻成 +P6+1（不會退回中文）", () => {
  const mv = loadI18n(I18N);
  assert.equal(mv("前兵六進一").wxf, "+P6+1");
  assert.match(mv("前兵六進一").say, /^Front Soldier on file 6 advances 1$/);
  assert.equal(mv("後卒3平4").wxf, "-P3.4");
  assert.equal(mv("炮二平五").wxf, "C2.5");
  assert.equal(mv("前炮進一").wxf, "+C+1");
});
test("④ 內建七本書：主線、變著匯出中文記譜再匯入，全部讀得回來", () => {
  const rs = checksBooks(C, X);
  assert.deepEqual(bad(rs), [], "讀不回來的 " + bad(rs).length + " 項：\n" + show(rs));
});

/* ---------- ⑤ 改壞驗證 ---------- */
function mutate(text, from, to, label) {
  assert.equal(text.split(from).length, 2, "改壞「" + label + "」：要換的那段應該剛好出現一次");
  const out = text.replace(from, () => to);
  console.log("  改壞「" + label + "」：\n    原本 " + JSON.stringify(from.slice(0, 120)) + "\n    改成 " + JSON.stringify(to.slice(0, 120)));
  return out;
}
const REF_OLD = () => mutate(REF, /head=pre\+name\+\(multi\?num\(file\(fc\)\):""\)/.exec(REF)[0], 'head=pre+name', "notate 不加路數");
const COACH_OLD = () => mutate(COACH, "&&pgnIKeys(C,b,f,to).has(k));", "&&pgnIKey(C.notate(b,f,to))===k);", "匯入只認 notate 的寫法");
const I18N_OLD = () => mutate(I18N, "if(!pre&&!fl)return null;", "if(!pre===!fl)return null;", "英文翻譯不認前後＋路數");
// 抽樣書：這些盤原本（盤查回報）中文記譜讀不回來
const SAMPLE = new Set(["shiqingyaqu/sq367", "canju/zx121", "canju/zx160", "canju/zx167", "canju/sq056", "canju/zx027", "canju/zx203", "shiqingyaqu/sq056", "shiqingyaqu/sq080"]);
test("⑤ 改壞驗證：拿掉這次的修正，①②②′③④ 都要紅", () => {
  // 對照組：正式版抽樣全過
  const okBooks = checksBooks(C, X, SAMPLE);
  assert.deepEqual(bad(okBooks), [], "對照組（正式版）抽樣書應該全過：\n" + show(okBooks));
  const Cold = buildCore(REF_OLD());
  assert.equal(Cold.notate(Cold.parseFen(F2), ...sq(Cold, "d8d9")), "前兵進一", "改壞的 core 確實回到不加路數");
  const Xold = loadCoach(Cold, COACH_OLD());
  const p1 = bad(checksP1(Cold, Xold)), p2 = bad(checksP2(Cold, Xold)), p3 = bad(checksP3(Cold, Xold)), bk = bad(checksBooks(Cold, Xold, SAMPLE));
  console.log("  改壞後紅的項目：P1 " + p1.length + "、P2 " + p2.length + "、P3 " + p3.length + "、抽樣書 " + bk.length);
  for (const r of [...p1, ...p2, ...p3, ...bk].slice(0, 12)) console.log("    ✘ " + r.name + "：" + r.why);
  assert.ok(p1.length >= 6, "P1 改壞後應該至少 6 項紅");
  assert.ok(p2.length >= 3, "P2 改壞後應該至少 3 項紅");
  assert.ok(p3.some(r => /前兵|後兵/.test(r.name)), "P3 改壞後「前兵／後兵」應該紅");
  assert.ok(bk.length >= 1, "抽樣書改壞後應該有讀不回來的");
  // 只拿掉匯入那一半（core 照新的）：P1、P3 要紅
  const Xhalf = loadCoach(C, COACH_OLD());
  assert.ok(bad(checksP1(C, Xhalf)).length >= 6 && bad(checksP3(C, Xhalf)).length >= 1, "只拿掉匯入修正，P1、P3 也要紅");
  // 只拿掉 notate 那一半：P2 寫法相同要紅
  const Xn = loadCoach(Cold, COACH);
  assert.ok(bad(checksP2(Cold, Xn)).some(r => r.name === "四步寫法各不相同"), "只拿掉 notate 修正，P2 要紅");
  // 英文翻譯：拿掉之後「前兵六進一」翻不出來（退回中文）
  assert.equal(loadI18n(I18N_OLD())("前兵六進一"), null, "拿掉英文修正，「前兵六進一」應該翻不出來");
  assert.notEqual(loadI18n(I18N)("前兵六進一"), null, "對照組：正式版翻得出來");
});
