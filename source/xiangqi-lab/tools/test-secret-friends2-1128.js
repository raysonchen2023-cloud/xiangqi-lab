/* W96（11/28）秘境棋友吸引力第二、三組（m/07sfz-secret2.js）：常遇春【破陣先鋒】、張三丰【太極借力】、沈萬三【聚寶匯率】。
   開發者 11/24：「對玩家來說，找到秘境棋友有什麼好處。不就是個電腦玩家，一點吸引力都沒有」→ Gemini 文案 198；11/28 對剩下的文案選「照 Claude 推薦的做」。
   07sfz-secret2.js 整支在 vm 裡跑；07f-ship.js 的 undoFreeLeft／undoFreeUse、07z9b 的 jhCanalMated、07z9-school 的 OSC 用真的程式，
   題庫用真的 data/canju/canju-set.json、棋規用真的 core.js；存檔、修為、吐司、殘局頁外掛（cjXMode）用假的記下呼叫。畫面接線用原始碼比對（標〔原始碼〕）。
   最後一項是改壞驗證：把程式改壞幾種，同一套檢查都要抓得到。
   用法：node --test xiangqi-lab/tools/test-secret-friends2-1128.js */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07sfz-secret2.js"), JH = rd("xiangqi-db/m/07z9b-jianghu.js"), OS = rd("xiangqi-db/m/07z9-school.js"), SHIP = rd("xiangqi-db/m/07f-ship.js");
const LEG = rd("xiangqi-db/m/07-legend.js"), CG = rd("xiangqi-db/m/08b-cpugame.js"), HTML = rd("xiangqi-db/m.html");
const SETP = [path.join(ROOT, "xiangqi-lab", "site", "data", "canju", "canju-set.json"), path.join(ROOT, "..", "data", "canju", "canju-set.json")].find((p) => fs.existsSync(p));
const SET = SETP ? JSON.parse(fs.readFileSync(SETP, "utf8")) : null;
const COREP = [path.join(ROOT, "xiangqi-lab", "site", "core.js"), path.join(ROOT, "..", "core.js")].find((p) => fs.existsSync(p));
const CORE = COREP ? require(COREP) : null;
const J = (x) => JSON.parse(JSON.stringify(x));
const CJK = /[㐀-鿿豈-﫿]/;
const ymd = (d) => d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
const between = (src, a, b) => { const i = src.indexOf(a), k = src.indexOf(b, i + 1); assert.ok(i >= 0 && k > i, "找不到 " + a); return src.slice(i, k) };
const MATED = between(JH, "function jhCanalMated(", "function jhCanalPool(");
const UNDO = between(SHIP, "function undoFreeLeft(", "/* ---------- 航行難度");
const OSCSRC = OS.slice(OS.indexOf("const OSC=(()=>{"), OS.indexOf("/* ===== END osc-core"));
const ALL = { liuji: 1, zhangsanfeng: 1, shinaian: 1, shenwansan: 1, changyuchun: 1, wangmian: 1 };

function load(o = {}, src = SRC) {
  const mem = Object.assign({}, o.store || {}), calls = { xp: [], toast: [], x0: [], hash: [], listen: [], kb: [] };
  const loc = { _h: "#/", get hash() { return this._h }, set hash(v) { this._h = v; calls.hash.push(v) } };
  const c = {
    window: { XQCore: CORE }, location: loc, Math, JSON, Date, Number, String, Object, Array, Promise,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), closeSheet() {}, vibrate() {}, esc: (s) => String(s), setTimeout: () => 0,
    addXP: (n, why, key) => calls.xp.push([n, key]), cjDay: () => o.day || "2026-11-28", cjLv: () => "",
    cjData: async () => { if (!SET) throw new Error("no set"); return SET },
    cjXMode: (id) => { calls.x0.push(id); return { orig: id } }, Jianghu: () => ({}),
    jhKickHTML: (sid, cc) => "[kick:" + sid + "]", jhKickBind: (box, cc) => { calls.kb.push(box) },
    i18nLang: () => (o.en ? "en" : "zh"), diffOf: () => ({ undo: o.dUndo == null ? 0 : o.dUndo }),
    addEventListener: (t, f) => calls.listen.push([t, f]),
    SECRETS: Object.keys(ALL).map((id) => ({ id })), jSecrets: () => mem.secrets || {}, secretClues: () => mem.secretClue || {},
    clueText: (x) => "去「宋」的園子，點一下「茶杯」（" + x.id + "）",
    lingN: () => mem.lingN || 0, lingAdd: (d) => { mem.lingN = (mem.lingN || 0) + d }, undoLeft: () => Math.max(0, +mem.undoBonus || 0),
    JOURNEY_KEYS: ["xp", "secrets"], JK: new Set(["xp", "secrets"]),
  };
  vm.createContext(c);
  vm.runInContext(OSCSRC + ";this.OSC=OSC;\n" + (o.en ? "const jhSch=id=>({nm:'School '+id});\n" : "const jhSch=id=>OSC.SCH.find(s=>s.id===id);\n") + MATED + "\n" + UNDO + "\n" + src, c);
  const G = (n) => vm.runInContext(n, c);
  return { c, G, mem, calls, loc };
}
const day0 = "2026-11-28";

test("常遇春在哪一派：照日期決定（同一天每台裝置一樣）、十派之一、跟前一天一定不同派（跨月、跨年、閏年都算）；每 10 天一段，一段裡十派各一次", () => {
  const { c } = load(), ids = J(c.OSC.SCH.map((s) => s.id));
  assert.equal(ids.length, 10);
  let prev = null; const blk = {};
  for (let i = 0; i < 800; i++) {
    const d = new Date(2026, 10, 1 + i), day = ymd(d), s = c.sfzCySid(day), D = Math.round(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
    assert.ok(ids.includes(s), day + " " + s); assert.equal(c.sfzCySid(day), s, "同一天算兩次一樣");
    if (prev) assert.notEqual(s, prev, day + " 跟前一天同一派"); prev = s;
    (blk[Math.floor(D / 10)] = blk[Math.floor(D / 10)] || []).push(s);
  }
  for (const [k, L] of Object.entries(blk)) if (L.length === 10) assert.equal(new Set(L).size, 10, "第 " + k + " 段沒有十派各一次");
  assert.equal(load().c.sfzCySid(day0), c.sfzCySid(day0), "另一台裝置同一天一樣");
  assert.equal(c.sfzCySid("亂寫"), c.sfzCySid("1970-01-01"), "日子讀不懂也不會壞");
});

test("題目（真的 canju-set.json＋core.js）：只出《夢入神機》的二～三步殺（跟常遇春同屬明初）、照主變真的將死；同一天固定一題、換日會換", (t) => {
  if (!SET || !CORE) return t.skip("沒有題庫或 core.js");
  const { c } = load(), L = J(c.sfzCyPool(SET.items));
  assert.ok(L.length >= 15, "題數太少：" + L.length);
  /* 題庫裡別本（適情雅趣、橘中秘、爛柯神機…）也有二～三步殺，要真的被濾掉 */
  const other = SET.items.filter((x) => (x.n === 2 || x.n === 3) && Array.isArray(x.th) && x.th.includes("殺棋") && x.src && x.src.book && x.src.book !== "夢入神機" && x.src.era !== "現代");
  assert.ok(other.length >= 50, "題庫裡別本的殺棋題應該不少，才測得到有沒有濾掉：" + other.length);
  for (const x of L) {
    assert.ok(x.n === 2 || x.n === 3, x.id); assert.ok(x.th.includes("殺棋"), x.id); assert.equal((x.src || {}).book, "夢入神機", x.id + " 不是《夢入神機》");
    let b = CORE.parseFen(String(x.fen).split(" ")[0]), s = x.side;
    for (const u of x.line) { b = CORE.make(b, CORE.parseSq(u.slice(0, 2)), CORE.parseSq(u.slice(2, 4))); s = CORE.opp(s) }
    assert.ok(CORE.inCheck(b, s) && !CORE.legal(b, s).length, x.id + " 主變走完沒有將死");
  }
  assert.ok(L.every((x, i) => !i || L[i - 1].id < x.id), "照題號排好");
  const p = c.sfzCyPick(SET.items, day0).id; assert.equal(c.sfzCyPick(SET.items, day0).id, p);
  const days = ["2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02"].map((d) => c.sfzCyPick(SET.items, d).id);
  assert.ok(days.some((x) => x !== p), "換日要換題");
  assert.equal(c.sfzCyPick([], day0), null);
});

test("常遇春破陣流程：沒找到不出現；找到了只在今天那一派的山門小卡出現；接陣→進殘局頁 #/canju/cyc/<日>/<題號>；不看答案解開給修為（完美多 20）、一天只給一次；結束後收兵、隔天重來", async (t) => {
  if (!SET || !CORE) return t.skip("沒有題庫或 core.js");
  const N = load(); const sid = N.c.sfzCySid(day0);
  assert.equal(N.c.sfzCyHTML(sid), "", "沒找到常遇春不出現"); assert.match(N.c.sfzCyXM(day0, "x").err, /還沒遇到常遇春/); assert.equal(await N.c.sfzCyOpen(), null);
  const { c, mem, calls } = load({ store: { secrets: { changyuchun: 1 } } });
  const other = J(c.OSC.SCH.map((s) => s.id)).find((x) => x !== sid);
  assert.equal(c.sfzCyHTML(other), "", "別派的山門沒有"); assert.match(c.sfzCyHTML(sid), /id="sfzCyGo"/); assert.match(c.sfzCyHTML(sid), /兩三步就能破/);
  assert.doesNotMatch(c.sfzCyHTML(sid), /滾/, "口氣不罵人");
  /* 山門小卡：jhSheet 叫的 jhKickHTML 已經被包一層——常遇春那一段在踢館戰書前面；別派只有戰書；jhKickBind 照舊叫原本的，再綁接陣鈕 */
  assert.equal(c.jhKickHTML(sid, "c1"), c.sfzCyHTML(sid) + "[kick:" + sid + "]"); assert.equal(c.jhKickHTML(other, "c1"), "[kick:" + other + "]");
  assert.equal(N.c.jhKickHTML(sid, "c1"), "[kick:" + sid + "]", "沒找到常遇春：跟原本一樣");
  const btn = {}, box = { querySelector: (q) => (q === "#sfzCyGo" ? btn : null) }; c.jhKickBind(box, "c1"); assert.equal(calls.kb[0], box); assert.equal(typeof btn.onclick, "function");
  assert.equal(c.jhKickHTML.sfzCy, 1); assert.equal(c.jhKickBind.sfzCy, 1); assert.equal(c.cjXMode.sfzCy, 1); assert.equal(c.undoFreeLeft.sfz, 1); assert.equal(c.Jianghu.sfzCy, 1);
  const P = await c.sfzCyOpen(); assert.ok(P && P.id);
  assert.equal(calls.hash.at(-1), "#/canju/cyc/" + day0 + "/" + encodeURIComponent(P.id)); assert.equal(mem.sfzCy.p, P.id);
  const X = c.cjXMode("cyc/" + day0 + "/" + encodeURIComponent(P.id)); assert.equal(X.id, P.id); assert.equal(X.rk, "cjRunCyc"); assert.equal(X.back(), "#/jianghu"); assert.ok(!X.err);
  assert.match(c.cjXMode("cyc/2026-11-27/" + P.id).err, /已經收了/, "過了那一天"); assert.match(c.cjXMode("cyc/" + day0 + "/別題").err, /對不上/);
  assert.deepEqual(J(c.cjXMode("cy/horse/" + day0 + "/abc")), { orig: "cy/horse/" + day0 + "/abc" }, "別的外掛模式照舊交給原本的 cjXMode");
  const xs = X.mark({ perfect: true }); assert.equal(xs.xp, 80); X.fin(); assert.deepEqual(J(calls.xp), [[80, "cyc:" + day0]]);
  assert.match(X.done(xs, false), /修為 \+80/);
  assert.equal(X.mark({ perfect: true }).xp, 0, "同一天不再給"); assert.equal(calls.xp.length, 1);
  assert.equal(mem.sfzCy.w, 1); assert.equal(mem.sfzCy.n, 1); assert.ok(mem.sfzCy.t > 0);
  assert.match(c.cjXMode("cyc/" + day0 + "/" + P.id).err, /今天這一陣已經結束/, "一天一陣");
  assert.match(c.sfzCyHTML(sid), /今天這一陣你破了/); assert.doesNotMatch(c.sfzCyHTML(sid), /sfzCyGo/);
  calls.hash.length = 0; assert.equal(await c.sfzCyOpen(), null); assert.equal(calls.hash.length, 0, "收兵了不再開");
  /* 隔天：換一派、重新來，累計次數留著 */
  const T = load({ day: "2026-11-29", store: { secrets: { changyuchun: 1 }, sfzCy: mem.sfzCy } });
  assert.equal(T.c.sfzCyGet("2026-11-29").t, 0); assert.equal(T.c.sfzCyGet("2026-11-29").n, 1); assert.notEqual(T.c.sfzCySid("2026-11-29"), sid);
  assert.match(T.c.sfzCyHTML(T.c.sfzCySid("2026-11-29")), /sfzCyGo/);
  /* 看答案：沒有修為，照樣收兵 */
  const A = load({ store: { secrets: { changyuchun: 1 } } }); const PA = await A.c.sfzCyOpen(); const XA = A.c.sfzCyXM(day0, PA.id);
  assert.match(XA.ans, /明天換個山門/); XA.fin(); assert.equal(A.calls.xp.length, 0); assert.ok(A.mem.sfzCy.t > 0); assert.equal(A.mem.sfzCy.w, 0);
  assert.match(XA.done(null, true), /明天本將軍換個地方/);
  const NP = load({ store: { secrets: { changyuchun: 1 } } }); const P2 = await NP.c.sfzCyOpen(); assert.equal(NP.c.sfzCyXM(day0, P2.id).mark({ perfect: false }).xp, 60, "有走錯或用提示：只給基本的 60");
});

test("常遇春：驛站小卡寫今天在哪一派、可以走去十州棋館；收兵後改寫明天換地方", () => {
  const { c } = load({ store: { secrets: { changyuchun: 1 } } }), sid = c.sfzCySid(day0), nm = c.OSC.SCH.find((s) => s.id === sid).nm;
  const h = c.sfzInnHTML({ id: "changyuchun" }); assert.ok(h.includes("「" + nm + "」"), h); assert.match(h, /id="sfzToJh"/);
  const T = load({ store: { secrets: { changyuchun: 1 }, sfzCy: { d: day0, p: "x", t: 5, w: 0, n: 0 } } }); assert.match(T.c.sfzInnHTML({ id: "changyuchun" }), /收兵了/); assert.doesNotMatch(T.c.sfzInnHTML({ id: "changyuchun" }), /sfzToJh/);
  assert.equal(load().c.sfzInnHTML({ id: "changyuchun" }), "", "沒找到不顯示");
});

test("張三丰太極借力：找到後石桌往事、擂台每盤多一次免費悔棋（跟航行難度的免費次數疊加）；用到太極那一次才跳提示；晉級賽、練習、挑戰電腦不算；沒找到照舊", () => {
  const g = { id: "g1", journey: "p1" };
  const N = load({ dUndo: 0 }); assert.equal(N.c.undoFreeLeft(g), 0, "沒找到張三丰：照舊沒有免費悔棋");
  const { c, calls, mem } = load({ dUndo: 0, store: { secrets: { zhangsanfeng: 1 } } });
  assert.equal(c.undoFreeLeft(g), 1); c.undoFreeUse(g); assert.equal(c.undoFreeLeft(g), 0, "一盤只多一次");
  assert.equal(calls.toast.length, 1); assert.match(calls.toast[0], /太極借力/);
  assert.equal(c.undoFreeLeft({ id: "g2", arena: 1 }), 1, "擂台、新的一盤又有一次");
  for (const st of [{ id: "r", journey: 1, ranked: 1 }, { id: "p", journey: 1, practice: {} }, { id: "c", kind: "cpu" }, null]) assert.equal(c.undoFreeLeft(st), 0, JSON.stringify(st));
  assert.match(c.sfzUndoNote(g), /太極借力/); assert.equal(N.c.sfzUndoNote(g), "");
  const D = load({ dUndo: 2, store: { secrets: { zhangsanfeng: 1 } } });
  assert.equal(D.c.undoFreeLeft(g), 3); D.c.undoFreeUse(g); D.c.undoFreeUse(g); assert.equal(D.calls.toast.length, 0, "先用航行難度的兩次"); assert.equal(D.c.undoFreeLeft(g), 1);
  D.c.undoFreeUse(g); assert.equal(D.calls.toast.length, 1); assert.equal(D.c.undoFreeLeft(g), 0);
  const U = load({ dUndo: -1, store: { secrets: { zhangsanfeng: 1 } } }); assert.equal(U.c.undoFreeLeft(g), -1, "不限次數的難度照舊不限");
  assert.equal(mem.undoBonus, undefined, "太極不動悔棋符");
});

test("沈萬三聚寶匯率：找到後每次走進驛站可以換一次（比點將台划算）；將令不夠、這次換過、線索都給過了都換不了而且不扣", () => {
  assert.equal(load({ store: { lingN: 5 } }).c.sfzSwsTrade("hint"), null, "沒找到沈萬三");
  const { c, mem, calls } = load({ store: { secrets: { shenwansan: 1, liuji: 1 }, secretClue: { zhangsanfeng: 3 }, lingN: 5, undoBonus: 1 } });
  assert.deepEqual(J(c.SFZ_SWS || vm.runInContext("SFZ_SWS", c)).map((x) => [x.k, x.c, x.n]), [["hint", 1, 4], ["undo", 1, 3], ["clue", 2, 1]]);
  assert.match(c.sfzSwsHTML(), /data-sws="hint"/); assert.match(c.sfzSwsHTML(), /點將台 1 枚換 3 顆/);
  assert.equal(c.sfzSwsTrade("hint").k, "hint"); assert.equal(mem.lingN, 4); assert.equal(mem.hintBonus, 4);
  assert.equal(c.sfzSwsTrade("undo").why, "visit", "同一次進驛站只能換一次"); assert.equal(mem.lingN, 4); assert.match(c.sfzSwsHTML(), /這次已經換過了/);
  /* 走進驛站（hashchange：從別頁到 #/journey/inn）才算新的一次；在驛站裡換頁不算 */
  const hc = calls.listen.find((x) => x[0] === "hashchange")[1];
  hc({ oldURL: "x#/journey/inn", newURL: "x#/journey/inn" }); assert.equal(c.sfzSwsTrade("undo").why, "visit");
  hc({ oldURL: "x#/port", newURL: "x#/journey/inn" });
  assert.equal(c.sfzSwsTrade("undo").k, "undo"); assert.equal(mem.undoBonus, 4); assert.equal(mem.lingN, 3);
  c.sfzInnEnter(); const r = c.sfzSwsTrade("clue"); assert.equal(r.t.id, "shinaian", "跳過已經找到的劉伯溫、已經有線索的張三丰"); assert.equal(mem.lingN, 1); assert.ok(mem.secretClue.shinaian);
  c.sfzInnEnter(); assert.equal(c.sfzSwsTrade("clue").why, "ling"); assert.equal(mem.lingN, 1, "將令不夠不扣");
  const F = load({ store: { secrets: { shenwansan: 1 }, secretClue: { liuji: 1, zhangsanfeng: 1, shinaian: 1, changyuchun: 1, wangmian: 1 }, lingN: 9 } });
  assert.equal(F.c.sfzSwsTrade("clue").why, "clue"); assert.equal(F.mem.lingN, 9); assert.match(F.c.sfzSwsHTML(), /data-sws="clue" disabled/);
  assert.match(c.sfzInnHTML({ id: "shenwansan" }), /沈萬三的聚寶盆/); assert.equal(load().c.sfzInnHTML({ id: "shenwansan" }), "");
});

test("小傳與相遇卡的好處說明：三位各一句；張三丰、沈萬三的傳說寫成「相傳」，常遇春不再說「十步」", () => {
  const { c } = load();
  for (const id of ["changyuchun", "zhangsanfeng", "shenwansan"]) assert.match(c.sfzPerkHTML({ id }), /class="sfz-perk"/, id);
  assert.equal(c.sfzPerkHTML({ id: "liuji" }), ""); assert.equal(c.sfzPerkHTML(null), "");
  assert.match(c.sfzPerkHTML({ id: "zhangsanfeng" }), /相傳太極拳是他創的/); assert.match(c.sfzPerkHTML({ id: "shenwansan" }), /相傳他有個聚寶盆/);
  assert.doesNotMatch(SRC.replace(/\/\*[\s\S]*?\*\//g, ""), /十步|白嫖|跨越宋元明|滾/, "審稿要改掉的說法（註解不算）");
});

test("英文：選 English 時，三組的小卡、說明、殘局頁字、吐司都是英文（沒有中文字）", async (t) => {
  const { c, calls } = load({ en: true, dUndo: 0, store: { secrets: { changyuchun: 1, zhangsanfeng: 1, shenwansan: 1 }, lingN: 3 } });
  const sid = c.sfzCySid(day0);
  const outs = [c.sfzCyHTML(sid), c.sfzInnHTML({ id: "changyuchun" }), c.sfzInnHTML({ id: "shenwansan" }), c.sfzSwsHTML(), c.sfzUndoNote({ id: "g", journey: 1 })];
  for (const id of ["changyuchun", "zhangsanfeng", "shenwansan"]) outs.push(c.sfzPerkHTML({ id }));
  outs.push(c.sfzCyXM(day0, "zz").err, load({ en: true }).c.sfzCyXM(day0, "zz").err, c.sfzCyXM("2026-01-01", "zz").err);
  for (const s of outs) { assert.ok(s, "有字"); assert.ok(!CJK.test(s), "還有中文：" + s) }
  assert.match(c.sfzCyHTML(sid), /Chang Yuchun/); assert.match(c.sfzPerkHTML({ id: "zhangsanfeng" }), /Tai Chi/);
  c.undoFreeUse({ id: "g", journey: 1 }); c.sfzSwsTrade("hint"); c.sfzSwsBind({ querySelectorAll: () => [] });
  for (const s of calls.toast) assert.ok(!CJK.test(s), "吐司還有中文：" + s);
  if (SET && CORE) { const P = await c.sfzCyOpen(); const Y = c.sfzCyXM(day0, P.id); for (const s of [Y.top, Y.ans, Y.nextL(), Y.done({ xp: 60 }, false), Y.done(null, true)]) assert.ok(!CJK.test(s), s) }
});

test("存檔：sfzCy 補進 05b 的 JOURNEY_KEYS 與讀檔白名單 JK（不改 05b-save.js）；壞掉的存檔讀成乾淨的", () => {
  const { G, c } = load({ store: { sfzCy: { d: day0, p: 42, t: "x", w: 3, n: -1 } } });
  assert.ok(G("JOURNEY_KEYS.includes('m_sfzCy')")); assert.ok(G("JK.has('m_sfzCy')"));
  assert.deepEqual(J(c.sfzCyGet(day0)), { d: day0, p: "", t: 0, w: 1, n: 0 });
  assert.equal(G("JOURNEY_KEYS.filter(k=>k==='m_sfzCy').length"), 1);
  assert.ok(!rd("xiangqi-db/m/05b-save.js").includes("sfzCy"), "05b-save.js 沒動");
});

test("〔原始碼〕接線：m.html 在 07z9m-vault.js 後面 include；07-legend 小傳、相遇卡、驛站小卡，07z9b 山門小卡，08b 寶物袋說明都用 typeof 接；檔案只用 LF、沒有 // 註解、名稱都是 sfz 開頭而且不撞名", () => {
  assert.ok(HTML.includes("//#include m/07z9m-vault.js\n//#include m/07sfz-secret2.js\n"));
  for (const k of ["07e-garden2.js", "07f-ship.js", "07z9b-jianghu.js", "07-legend.js"]) assert.ok(HTML.indexOf("//#include m/" + k) < HTML.indexOf("//#include m/07sfz-secret2.js"), k + " 要在前面");
  assert.ok(LEG.includes('</details>${typeof sfzPerkHTML==="function"?sfzPerkHTML(x):""}</div>`}'), "小傳");
  assert.ok(LEG.includes('${esc(x.who)}</p>${typeof sfzPerkHTML==="function"?sfzPerkHTML(x):""}${secAllNote(AR)}'), "相遇卡");
  assert.ok(LEG.includes('${x.who&&typeof sfzInnHTML==="function"?sfzInnHTML(x):""}<button class="btn" id="ig"') && LEG.includes('if(x.who&&typeof sfzInnBind==="function")sfzInnBind(c,x);'), "驛站小卡");
  assert.ok(JH.includes('${typeof jhKickHTML==="function"?jhKickHTML(sid,c):""}') && JH.includes('if(typeof jhKickBind==="function")jhKickBind(b,c);'), "山門小卡用 typeof 叫 jhKickHTML／jhKickBind（這一檔包的就是這兩支）");
  assert.ok(!JH.includes("sfz"), "07z9b-jianghu.js 沒改");
  assert.ok(CG.includes('${fr?(typeof sfzUndoNote==="function"&&sfzUndoNote(st))||"這盤有免費悔棋（航行難度）":"退回你的上一步"}'), "寶物袋");
  assert.ok(!SRC.includes("\r")); assert.ok(!/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(SRC), "控制字元");
  assert.ok(!SRC.includes("//"), "不准 // 註解（整支檔連網址都沒有兩個斜線）");
  const names = [...SRC.matchAll(/^(?:const|let|function|async function)\s+([A-Za-z_$][\w$]*)/gm)].map((m) => m[1]);
  for (const m of SRC.matchAll(/^(?:const|let)\s+(\w+=[\w.]+(?:,\w+=[\w.]+)+);/gm)) for (const p of m[1].split(",")) names.push(p.split("=")[0]);   /* 一行宣告好幾個的（const SFZ_CY_XP=60,SFZ_CY_PERFECT=20） */
  assert.ok(names.includes("SFZ_CY_PERFECT") && names.includes("SFZ_SWS_AT"), "一行宣告好幾個的也要數到");
  for (const n of names) assert.ok(/^(sfz|SFZ_)/.test(n), "名稱要 sfz 開頭：" + n);
  const DIR = path.join(ROOT, "xiangqi-db", "m"), others = fs.readdirSync(DIR).filter((f) => f.endsWith(".js") && f !== "07sfz-secret2.js").map((f) => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n");
  assert.ok(!/\b(sfz[A-Z]\w*|SFZ_\w+)\s*(=|\()/.test(others.replace(/typeof sfz\w+|sfz\w+\(/g, "")), "別的模組沒有宣告 sfz 開頭的名稱");
});

/* 改壞驗證：同一套行為檢查（check）對原本的程式要全過，對每一種改壞的版本都要抓到 */
test("改壞驗證：前一天同派不挪、修為不去重、換貨不看次數、太極不看有沒有找到、不收兵還能再進，都抓得到", async (t) => {
  if (!SET || !CORE) return t.skip("沒有題庫或 core.js");
  async function check(src) {
    try {
      const A = load({}, src);
      for (let i = 1; i < 60; i++) if (A.c.sfzCySid(ymd(new Date(2026, 0, i + 1))) === A.c.sfzCySid(ymd(new Date(2026, 0, i)))) return "前一天同派";
      const B = load({ store: { secrets: { changyuchun: 1 } } }, src); const P = await B.c.sfzCyOpen(); const X = B.c.sfzCyXM(day0, P.id);
      X.mark({ perfect: true }); X.mark({ perfect: true }); X.fin(); if (B.calls.xp.length !== 1) return "修為不去重";
      if (!B.c.sfzCyXM(day0, P.id).err) return "收兵後還能進";
      const C = load({ store: { secrets: { shenwansan: 1 }, lingN: 5 } }, src); C.c.sfzSwsTrade("hint"); C.c.sfzSwsTrade("hint"); if (C.mem.lingN !== 4) return "換貨不看次數";
      const D = load({ dUndo: 0 }, src); if (D.c.undoFreeLeft({ id: "g", journey: 1 }) !== 0) return "太極不看找到沒";
      return "";
    } catch (e) { return "例外：" + e.message }
  }
  assert.equal(await check(SRC), "", "原本的程式要全過");
  const M = [
    ["(3*D+Math.floor(D/10))%10", "Math.floor(D/2)%10", "前一天同派"],
    ["const S=sfzCyGet(day);if(S.w)return{xp:0};", "const S=sfzCyGet(day);", "修為不去重"],
    ["if(SFZ_SWS_AT===SFZ_VISIT)return{why:\"visit\"};", "", "換貨不看次數"],
    ["if(!st||st.ranked||st.practice||!sfzFound(\"zhangsanfeng\"))return false;", "if(!st||st.ranked||st.practice)return false;", "太極不看找到沒"],
    ["if(S.t)return{err:", "if(0)return{err:", "收兵後還能進"],
  ];
  for (const [a, b, want] of M) { assert.ok(SRC.includes(a), "改壞的位置要找得到：" + a); assert.equal(await check(SRC.replace(a, b)), want, "改壞：" + want) }
});
