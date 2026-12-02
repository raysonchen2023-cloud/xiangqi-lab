/* W214 第一支、第二支（12/02）驛站附殘局的信（m/07yzl-letter.js）：開發者 12/02 選單選「信＝永久收藏，因果錄＝每日（建議）」。
   每朝一封信（第一支 3 封：漢、三國、宋；第二支加秦、唐，共 5 封），到那一朝的驛站就收到；信附一題照戰役棋理挑的殘局，不看答案解開才讀得到下半封，收進信匣。
   07yzl-letter.js 整支在 vm 裡跑；07d-garden.js 的 ERA_PRE_XQ 用真的那一行，題庫、戰役、標籤用真的 data/canju/*.json；
   存檔、吐司、驛站畫面（yzInn）、信箱（yzMail）、殘局頁外掛（cjXMode）用假的記下呼叫。
   殘局頁「看答案不呼叫 mark、解開或看答案都呼叫 fin」照 07c-canju.js finish 的寫法模擬（那兩行用原始碼比對確認還在，標〔混合〕）。
   朝代字型只收 fonts/charset.txt 的字（build-site.js 會查整份 m.html，註解也算），這一檔的字都要在裡面。
   最後一項是改壞驗證：把程式改壞幾種，同一套檢查都要抓得到。
   用法：node --test xiangqi-lab/tools/test-w214-letter-1202.js（或在倉庫根目錄 node source/run-tests.js test-w214-letter-1202.js） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07yzl-letter.js"), CHARSET = new Set([...rd("xiangqi-db/fonts/charset.txt")]), GARDEN = rd("xiangqi-db/m/07d-garden.js"), CANJU = rd("xiangqi-db/m/07c-canju.js"), HTML = rd("xiangqi-db/m.html");
const dataP = (f) => [path.join(ROOT, "xiangqi-lab", "site", "data", "canju", f), path.join(ROOT, "..", "data", "canju", f)].find((p) => fs.existsSync(p));
const readJ = (f) => { const p = dataP(f); return p ? JSON.parse(fs.readFileSync(p, "utf8")) : null };
const SET = readJ("canju-set.json"), BAT = readJ("battles.json"), TAGS = readJ("tags.json");
const COREP = [path.join(ROOT, "xiangqi-lab", "site", "core.js"), path.join(ROOT, "..", "core.js")].find((p) => fs.existsSync(p));
const CORE = COREP ? require(COREP) : null;
const PRE = (GARDEN.split("\n").find((l) => l.startsWith("const ERA_PRE_XQ=")) || "");
const J = (x) => JSON.parse(JSON.stringify(x));
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/;   /* 中日韓漢字（含相容區）；用跳脫碼寫，免得編輯器把相容字換成一般字、範圍跨到代理字元 */
const ERAS = { classic: "青石園", qin: "秦朝", han: "漢朝", sanguo: "三國", weijin: "魏晉", tang: "唐朝", wudai: "五代", song: "宋朝", ming: "明朝" };
const PRE_SONG = ["qin", "han", "sanguo", "tang"];   /* 宋以前、有信的朝代：要有「信裡的棋是今天的象棋」說明 */

function load(o = {}, src = SRC) {
  const mem = Object.assign({}, o.store || {}), calls = { toast: [], inn: [], mail: [], x0: [], timer: [] };
  const loc = { hash: "#/" };
  const c = {
    location: loc, Math, JSON, Date, Number, String, Object, Array,
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), closeSheet() {}, vibrate() {}, esc: (s) => String(s), setTimeout: (f, ms) => { calls.timer.push(ms); return 0 },
    i18nLang: () => (o.en ? "en" : "zh"), eraLabel: (k) => ERAS[k] || k, cjLv: () => "", cjSrc: () => "",
    yzInn: (v, k) => { calls.inn.push(k) }, yzMail: (k) => { calls.mail.push(k) },
    cjXMode: (id) => { calls.x0.push(id); return { orig: id } },
    JOURNEY_KEYS: ["m_xp"], JK: new Set(["m_xp"]),
  };
  vm.createContext(c);
  /* 檔裡的 const、let 不會掛在 vm 的全域上：跑完另外掛出來給測試讀 */
  vm.runInContext(PRE + "\n" + src + "\n;Object.assign(this,{ERA_PRE_XQ,YL_SRC,YL_ORDER,YL_LETTERS,ylXqNote,ylGot,ylDone,ylGotN});Object.defineProperty(this,\"ylPend\",{get:()=>ylPend});", c);
  return { c, mem, calls, loc };
}
/* 照 07c-canju.js finish：沒看答案才呼叫 XM.mark；解開或看答案都呼叫 XM.fin（有定義的話） */
function finishSim(XM, ans) { let xs = null; if (XM && !ans) xs = XM.mark({ perfect: true, hint: false }); if (XM && XM.fin) XM.fin({}); return xs }
const visit = (c, k) => c.yzInn(null, k);
const strip = (h) => String(h).replace(/<[^>]*>/g, "");

/* ---------- 各項檢查（改壞驗證會拿同一套再跑一次） ---------- */
function chkData(src = SRC) {
  const { c } = load({}, src), L = J(c.YL_LETTERS), SRCS = J(c.YL_SRC);
  assert.deepEqual(SRCS, ["史實", "演義／小說", "虛構"]);
  assert.deepEqual(J(c.YL_ORDER), ["qin", "han", "sanguo", "tang", "song"]);
  assert.ok(PRE, "07d-garden.js 找不到 ERA_PRE_XQ 那一行");
  for (const k of c.YL_ORDER) {
    const x = L[k];
    assert.ok(x, k + " 沒有信");
    for (const f of ["a", "b", "from", "ref", "battle", "lesson", "pz", "why", "enA", "enB", "refEn", "fromEn", "battleEn", "yearEn"]) assert.ok(typeof x[f] === "string" && x[f].trim(), k + " 的 " + f + " 是空的");
    assert.ok(SRCS.includes(x.src), k + " 的 src 不是三選一：" + x.src);
    const na = [...x.a].length, nb = [...x.b].length;
    assert.ok(na >= 80 && na <= 160 && nb >= 80 && nb <= 160, k + " 上下半封字數 " + na + "／" + nb + "（約 80～150）");
    assert.notEqual(x.a, x.b);
    assert.ok(!CJK.test(x.enA + x.enB + x.refEn + x.fromEn + x.battleEn + x.yearEn), k + " 英文摘要混到中文");
    /* 演義、虛構一定要標：根據那行寫明 */
    if (x.src === "虛構") assert.match(x.ref, /虛構/, k);
    if (x.src === "演義／小說") assert.match(x.ref, /演義/, k), assert.match(x.ref, /不是正史/, k);
    assert.match(x.ref, /《[^》]+》/, k + " 根據要寫書名");
  }
  /* 宋以前的朝代有「信裡的棋是今天的象棋」說明（照 ERA_PRE_XQ）；宋朝沒有 */
  for (const k of PRE_SONG) { const t = c.ylXqNote(k); assert.ok(t && t.includes(c.ERA_PRE_XQ[k]) && t.includes("今天的象棋"), k + " 沒有說明") }
  assert.equal(c.ylXqNote("song"), "");
}
function chkArrive(src = SRC) {
  const { c, mem, calls } = load({}, src);
  for (const k of ["classic", "weijin", "wudai", "ming"]) visit(c, k);
  assert.equal(Object.keys(c.ylAll()).length, 0, "沒到有信的朝代（秦、漢、三國、唐、宋）的驛站，卻收到信");
  assert.equal(calls.toast.length, 0);
  assert.deepEqual(J(calls.inn), ["classic", "weijin", "wudai", "ming"], "原本的 yzInn 照樣呼叫");
  visit(c, "han");
  assert.deepEqual(Object.keys(c.ylAll()), ["han"], "到了漢朝驛站只收到漢朝那一封");
  assert.equal(calls.toast.length, 1); assert.match(calls.toast[0], /漢朝/);
  const g = mem.ylLetter.han.g; assert.ok(g > 0); assert.equal(mem.ylLetter.han.s, 0);
  visit(c, "han"); visit(c, "han");
  assert.equal(Object.keys(c.ylAll()).length, 1, "再去不會多一封"); assert.equal(calls.toast.length, 1, "吐司只有第一次"); assert.equal(mem.ylLetter.han.g, g, "收到時間不會被蓋掉");
  visit(c, "sanguo"); assert.deepEqual(Object.keys(c.ylAll()).sort(), ["han", "sanguo"]); assert.equal(calls.toast.length, 2);
  /* 第二支的兩封：到秦、唐的驛站各收一封，再去不重複 */
  visit(c, "qin"); visit(c, "tang"); visit(c, "qin"); visit(c, "tang");
  assert.deepEqual(Object.keys(c.ylAll()).sort(), ["han", "qin", "sanguo", "tang"]); assert.equal(calls.toast.length, 4);
  assert.match(calls.toast[2], /秦朝/); assert.match(calls.toast[3], /唐朝/);
  visit(c, "song"); assert.equal(c.ylGotN(), 5, "五封都收得到");
}
function chkSolve(src = SRC) {
  const { c, mem, loc } = load({}, src);
  /* 還沒收到：殘局頁不能解、下半封讀不到 */
  const x0 = c.cjXMode("yl/han"); assert.ok(x0.err, "沒收到就能解");
  assert.equal(c.ylLetterHTML("han"), "");
  visit(c, "han");
  const L = c.YL_LETTERS.han, h0 = c.ylLetterHTML("han");
  assert.ok(h0.includes(L.a), "上半封要看得到"); assert.ok(!h0.includes(L.b), "沒解就讀到下半封"); assert.match(h0, /id="ylGo"/); assert.match(h0, /aria-label="解開附的殘局，讀下半封"/);
  const XM = c.cjXMode("yl/han");
  assert.ok(!XM.err); assert.equal(XM.id, L.pz); assert.equal(XM.rk, "cjRunYl"); assert.equal(XM.noXP, true, "不給修為"); assert.equal(XM.back(), "#/journey/inn");
  /* 看答案：不寫 s、下半封還讀不到、done 寫「看了答案」 */
  finishSim(XM, true);
  assert.equal(mem.ylLetter.han.s, 0, "看答案也寫了解開時間"); assert.ok(!c.ylLetterHTML("han").includes(L.b), "看答案就讀到下半封");
  assert.match(XM.done(null, true), /看了答案/); assert.equal(XM.nextL(), "回驛站");
  /* 再解一次、不看答案：寫 s，下半封讀得到，回驛站會自動打開這封 */
  const XM2 = c.cjXMode("yl/han"); assert.ok(!XM2.err, "看過答案以後還能再解");
  const xs = finishSim(XM2, false); assert.equal(xs.first, true);
  const s = mem.ylLetter.han.s; assert.ok(s > 0);
  const h1 = c.ylLetterHTML("han"); assert.ok(h1.includes(L.a) && h1.includes(L.b), "解開後上下半封都讀得到"); assert.ok(!/id="ylGo"/.test(h1));
  assert.equal(XM2.nextL(), "回驛站讀下半封"); assert.equal(XM2.next(), "#/journey/inn"); assert.equal(c.ylPend, "han");
  /* 再解一次不會改掉第一次的時間 */
  assert.equal(finishSim(c.cjXMode("yl/han"), false).first, false); assert.equal(mem.ylLetter.han.s, s);
  /* 別封沒有連帶解開 */
  visit(c, "song"); assert.ok(!c.ylDone("song")); assert.ok(!c.ylLetterHTML("song").includes(c.YL_LETTERS.song.b));
  /* 第二支的秦、唐：看答案不算，不看答案解開才讀得到下半封 */
  for (const k of ["qin", "tang"]) {
    const T = c.YL_LETTERS[k]; assert.ok(c.cjXMode("yl/" + k).err, k + " 沒收到就能解");
    visit(c, k); const X = c.cjXMode("yl/" + k); assert.equal(X.id, T.pz); assert.equal(X.noXP, true);
    finishSim(X, true); assert.ok(!c.ylDone(k) && !c.ylLetterHTML(k).includes(T.b), k + " 看答案就讀到下半封");
    finishSim(c.cjXMode("yl/" + k), false); assert.ok(c.ylDone(k) && c.ylLetterHTML(k).includes(T.b), k + " 解開了讀不到下半封");
  }
}
function chkOldSave(src = SRC) {
  for (const bad of [undefined, null, "壞掉", 7, [], { han: "x" }, { han: { g: "abc" } }, { han: { g: -5, s: 9 } }, { weijin: { g: 1 } }]) {
    const { c, mem } = load({ store: bad === undefined ? {} : { ylLetter: bad } }, src);
    assert.deepEqual(J(c.ylAll()), {}, "舊存檔 " + JSON.stringify(bad) + " 應該當作沒有信");
    assert.equal(c.ylGotN(), 0); assert.ok(c.cjXMode("yl/han").err);
    assert.doesNotThrow(() => c.ylSecHTML("han")); assert.doesNotThrow(() => c.ylRowsHTML());
    visit(c, "han"); assert.ok(mem.ylLetter.han.g > 0, "壞掉的舊存檔也收得到信"); assert.ok(!c.ylDone("han"));
  }
}

test("5 封信資料完整（秦、漢、三國、唐、宋）：上下半封都有、src 三選一、根據那行有書名、演義和虛構有標、英文摘要沒混中文；宋以前有「信裡的棋是今天的象棋」說明（真的 ERA_PRE_XQ）", () => chkData());

test("附的殘局（真的 canju-set.json、battles.json、tags.json）：題號找得到、紅先、照主變三步殺；那場戰役在那一朝、道理對得上、題目標籤符合 lessons 的那一組", (t) => {
  if (!SET || !BAT || !TAGS || !CORE) { const why = "找不到 " + [!SET && "data/canju/canju-set.json", !BAT && "data/canju/battles.json", !TAGS && "data/canju/tags.json", !CORE && "core.js"].filter(Boolean).join("、"); console.log("跳過：" + why); return t.skip(why) }
  const { c } = load(), byId = {}; for (const x of SET.items) byId[x.id] = x;
  const seen = new Set();
  for (const k of c.YL_ORDER) {
    const L = c.YL_LETTERS[k], P = byId[L.pz];
    assert.ok(P, k + " 的題號 " + L.pz + " 不在 canju-set.json");
    assert.ok(!seen.has(L.pz), "兩封信用了同一題"); seen.add(L.pz);
    assert.equal(P.side, "r"); assert.ok(Array.isArray(P.line) && P.line.length === 5, k + " 主變不是三步");
    let b = CORE.parseFen(String(P.fen).split(" ")[0]), sd = P.side;
    for (const u of P.line) { b = CORE.make(b, CORE.parseSq(u.slice(0, 2)), CORE.parseSq(u.slice(2, 4))); sd = CORE.opp(sd) }
    assert.ok(CORE.inCheck(b, sd) && !CORE.legal(b, sd).length, k + " 的 " + L.pz + " 主變走完沒有將死");
    const card = (BAT.eras[k] || []).find((b) => b.name === L.battle);
    assert.ok(card, k + " 找不到戰役 " + L.battle); assert.equal(card.lesson, L.lesson, k + " 道理對不上");
    const groups = BAT.lessons[L.lesson]; assert.ok(Array.isArray(groups), "lessons 沒有 " + L.lesson);
    assert.ok(groups.some((g) => JSON.stringify(g) === JSON.stringify(J(L.tags))), k + " 寫的標籤組不是 lessons 裡的一組");
    const tg = TAGS.tags[L.pz] || []; assert.ok(L.tags.every((x) => tg.includes(x)), k + " 的題目標籤 " + tg.join("/") + " 沒有 " + L.tags.join("+"));
    assert.ok(L.why.includes(P.src.title.replace(/-.*$/, "").slice(0, 4)), k + " 挑題理由要寫到古譜題名");
  }
});

test("收信：沒到那一朝的驛站收不到；到了收到一封、吐司一次；再去不會重複、收到時間不變", () => chkArrive());

test("〔混合〕解題：沒收到不能解；看答案不寫解開時間、下半封讀不到、可以再解；不看答案解開才寫、讀得到下半封、回驛站自動打開；不給修為（照 07c finish 的 mark／fin 寫法模擬，並確認 07c 那兩行還在）", () => {
  assert.ok(CANJU.includes("if(XM&&!R.ans)try{xs=XM.mark("), "07c-canju.js finish 看答案不呼叫 mark 的那一行不見了");
  assert.ok(CANJU.includes("if(XM&&XM.fin)try{XM.fin("), "07c-canju.js finish 呼叫 fin 的那一行不見了");
  assert.ok(CANJU.includes("!(XM&&XM.noXP)&&typeof addXP"), "07c-canju.js 的 noXP 判斷不見了");
  chkSolve();
});

test("讀過才算讀完（#401 預驗：驛站掉寶會把自動打開的信換掉）：解開後信匣寫「點這裡讀」；回驛站自動開信、沒讀過不清待開，下次進驛站再開；按收好才記讀過、改寫「讀完了」", () => {
  const { c, mem, calls } = load({ store: { ylLetter: { han: { g: 1000, s: 0 } } } });
  const XM = c.cjXMode("yl/han"); finishSim(XM, false); XM.next();
  assert.equal(c.ylPend, "han");
  const rows0 = strip(c.ylRowsHTML("han")); assert.ok(!rows0.includes("讀完了"), "解開還沒讀就寫讀完了"); assert.match(rows0, /點這裡讀/);
  visit(c, "han"); assert.equal(c.ylPend, "han", "第一次進驛站就清掉待開（被掉寶換掉就再也不會自己出來）");
  visit(c, "han"); assert.ok(calls.timer.filter((ms) => ms === 500).length >= 2, "下次進驛站要再自動開");
  c.ylRead("han"); assert.ok(mem.ylLetter.han.r > 0, "讀過沒記"); assert.match(strip(c.ylRowsHTML("han")), /讀完了/);
  const r = mem.ylLetter.han.r; c.ylRead("han"); assert.equal(mem.ylLetter.han.r, r, "讀過時間被改");
  /* 原始碼：收好、信匣兩顆鈕在解開後才記讀過、清待開 */
  assert.equal((SRC.match(/if\(ylDone\(k\)\)\{ylRead\(k\);if\(ylPend===k\)ylPend=""\}/g) || []).length, 2, "收好、信匣鈕沒接 ylRead");
});
test("舊存檔（沒有 ylLetter、或內容壞掉）不壞：當作一封都沒收到，照樣收得到信", () => chkOldSave());

test("接線：yzInn、yzMail、cjXMode 包一層會叫原本的；別的殘局前綴照舊交給原本的 cjXMode；存檔鍵 m_ylLetter、m_cjRunYl 補進 JOURNEY_KEYS／JK 各一次；m.html 排在 07m、07e、07q、07sfz 後面", () => {
  const { c, calls } = load();
  assert.deepEqual(J(c.cjXMode("r/han/1")), { orig: "r/han/1" }); assert.deepEqual(J(calls.x0), ["r/han/1"]);
  assert.ok(c.cjXMode("yl/han").err); assert.equal(calls.x0.length, 1, "yl/ 不應交給原本的");
  c.yzMail("han"); assert.deepEqual(J(calls.mail), ["han"]);
  assert.equal(c.yzInn.yl, 1); assert.equal(c.yzMail.yl, 1); assert.equal(c.cjXMode.yl, 1);
  const K = J(c.JOURNEY_KEYS); assert.equal(K.filter((x) => x === "m_ylLetter").length, 1); assert.equal(K.filter((x) => x === "m_cjRunYl").length, 1);
  assert.ok(c.JK.has("m_ylLetter") && c.JK.has("m_cjRunYl"));
  const at = (f) => HTML.indexOf("//#include m/" + f + "\n");
  assert.ok(at("07yzl-letter.js") > 0, "m.html 沒有 include");
  for (const f of ["07m-yizhan.js", "07e-garden2.js", "07q-buddy.js", "07sfz-secret2.js", "05b-save.js"]) assert.ok(at(f) > 0 && at(f) < at("07yzl-letter.js"), f + " 要排在前面");
});

test("字型：07yzl-letter.js 的漢字（信文、註解都算）都在朝代字型 fonts/charset.txt 裡（build-site.js 查整份 m.html）", () => {
  const miss = [...new Set([...SRC].filter((ch) => CJK.test(ch) && !CHARSET.has(ch)))];
  assert.deepEqual(miss, [], "朝代字型缺字：" + miss.join(""));
});

test("英文：信的內文是標「English summary」的摘要、按鈕和根據都是英文，畫面字不混中文", () => {
  const { c } = load({ en: true });
  for (const k of c.YL_ORDER) {
    visit(c, k); let h = c.ylLetterHTML(k);
    assert.match(h, /English summary/); assert.ok(!CJK.test(strip(h)), k + " 英文畫面混到中文：" + strip(h).match(CJK));
    finishSim(c.cjXMode("yl/" + k), false); h = c.ylLetterHTML(k);
    assert.ok(h.includes(c.YL_LETTERS[k].enB)); assert.ok(!CJK.test(strip(h)), k);
  }
  assert.ok(!CJK.test(strip(c.ylSecHTML("han") + c.ylRowsHTML())));
});

/* 改壞驗證：每一種都要先確認真的改到（印出改了什麼），再確認對應的檢查會失敗；原本的程式同一套檢查要過（對照組） */
test("改壞驗證：收信不檢查朝代、重複收信、看答案也算解開、下半封不檢查解開、沒收到也能解、舊存檔不防壞、宋以前少了說明、秦和唐那封少了根據，對應的檢查都要抓到", () => {
  const M = [
    ["收信不檢查朝代", "function ylInn(v,k){const got=ylArrive(k);", "function ylInn(v,k){YL_ORDER.forEach(ylArrive);const got=ylArrive(k);", chkArrive],
    ["重複收信", "if(A[k])return false;A[k]={g:Date.now(),s:0}", "A[k]={g:Date.now(),s:0}", chkArrive],
    ["看答案也算解開（fin 也寫 s）", "mark:()=>ylMark(k),", "mark:()=>ylMark(k),fin:()=>ylMark(k),", chkSolve],
    ["下半封不檢查解開", "const open=ylDone(k),", "const open=true,", chkSolve],
    ["沒收到也能解", "if(!ylGot(k))return{err:", "if(false)return{err:", chkSolve],
    ["舊存檔不防壞", "if(!o||typeof o!==\"object\"||Array.isArray(o))return R;", "", chkOldSave],
    ["宋以前少了說明", "const t=typeof ERA_PRE_XQ!==\"undefined\"&&ERA_PRE_XQ[k];", "const t=\"\";", chkData],
    ["秦那封少了根據", "ref:\"寄信的戍卒阿石是虛構的人物；大澤鄉起兵的經過照《史記．陳涉世家》。\",", "ref:\"\",", chkData],
    ["唐那封少了根據", "ref:\"寄信的步卒阿松是虛構的人物；雪夜入蔡州的經過照《資治通鑑》卷二百四十〈唐紀五十六〉。\",", "ref:\"\",", chkData],
  ];
  for (const fn of [chkData, chkArrive, chkSolve, chkOldSave]) assert.doesNotThrow(() => fn(SRC), "對照組（原本的程式）" + fn.name + " 要過");
  for (const [nm, a, b, fn] of M) {
    assert.equal(SRC.split(a).length, 2, nm + "：原始碼找不到要改的那一段（或不只一處）");
    const bad = SRC.replace(a, b); assert.notEqual(bad, SRC, nm + " 沒改到");
    console.log("改壞「" + nm + "」：" + a + " → " + (b || "（刪掉）"));
    assert.throws(() => fn(bad), nm + "：" + fn.name + " 沒抓到");
  }
});
