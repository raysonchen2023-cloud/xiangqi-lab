/* W179（12/03）說書人因果錄（m/07yzy-yinguo.js）：開發者 12/02 選單定「掛在今日推薦告示上、說書人一句話串三件事；每天從已開放的玩法挑 3 件；
   三件都完成送修為 20（一天一次）；不出圖、不寫史實」。
   07yzy-yinguo.js 整支在 vm 裡跑；存檔、時鐘（cjDay 凌晨 4 點換日）、遠端開關、各玩法的函式（cjState、dqRec、Quiz、Guess、tdHpStory）、addXP、吐司都用假的記下呼叫。
   檢查：每天挑 3 件、同一天固定、只挑已開放的；沒開放的（模組沒載、遠端開關關掉、石桌往事沒下一回）不會被挑到；三件都完成才送 20、一天只送一次；
   各玩法「完成」的保守定義（看答案、補玩、中途離開、昨天做的都不算）；英文畫面不混中文；接線（m.html 順序、包 TodayPage、JOURNEY_KEYS）。
   最後一項是改壞驗證：把程式改壞幾種，同一套檢查都要抓得到。
   用法：node --test xiangqi-lab/tools/test-w179-yinguo-1203.js（或在倉庫根目錄 node source/run-tests.js test-w179-yinguo-1203.js） */
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..", "..");
const rd = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const SRC = rd("xiangqi-db/m/07yzy-yinguo.js"), HTML = rd("xiangqi-db/m.html"), CHARSET = new Set([...rd("xiangqi-db/fonts/charset.txt")]);
const CJK = /[㐀-鿿豈-﫿]/;
const ALL = ["tea", "dq", "quiz", "guess", "story"];
const H = 36e5, T0 = +new Date(2026, 11, 3, 12);   /* 本地時間某一天中午（換日用 cjDay：減 4 小時取本地日期；用本地時間建構，CI 的 UTC 和臺灣都一樣） */
const pad = (n) => String(n).padStart(2, "0");
const dayOf = (t) => { const d = new Date(t - 4 * H); return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()) };
const strip = (h) => String(h).replace(/<[^>]*>/g, "");

/* o.open：哪些玩法的模組「有載到」；o.off：遠端開關關掉的代號；o.story：tdHpStory 回傳什麼 */
function load(o = {}, src = SRC) {
  const mem = Object.assign({}, o.store || {}), calls = { xp: [], toast: [], hash: [] };
  const clk = { now: o.now || T0 };
  const open = new Set(o.open || ALL), off = new Set(o.off || []);
  class FakeDate extends Date { constructor(...a) { if (a.length) super(...a); else super(clk.now) } static now() { return clk.now } }
  const cj = { day: "", list: [] };
  const c = {
    Math, JSON, Number, String, Object, Array, Set, Date: FakeDate,
    location: { hash: "#/" },
    store: { get: (k, d) => (k in mem ? JSON.parse(JSON.stringify(mem[k])) : d), set: (k, v) => { mem[k] = JSON.parse(JSON.stringify(v)) } },
    toast: (s) => calls.toast.push(s), vibrate() {}, setTimeout: (f) => { f(); return 0 },
    i18nLang: () => (o.en ? "en" : "zh"),
    cjDay: (t) => dayOf(t == null ? clk.now : t),
    xqFlag: (k) => !off.has(k),
    addXP: (n, why, key) => calls.xp.push([n, why, key]),
    JOURNEY_KEYS: ["m_xp"], JK: new Set(["m_xp"]),
    window: { addEventListener: (ev, f) => { if (ev === "hashchange") calls.hash.push(f) } },
  };
  if (open.has("tea")) { c.cjState = () => JSON.parse(JSON.stringify(cj)); c.cjCleared = (L) => !!L && L.length === 3 && L[0].st === "done" && L[1].st === "done" && (L[2].st === "done" || L[2].st === "skip") }
  if (open.has("dq")) { c.DQ = { EPOCH: "2026-11-13" }; c.dqToday = () => new Date(clk.now + 8 * H).toISOString().slice(0, 10); c.dqRec = (k) => ((mem.dqDaily || { d: {} }).d[k] || null) }
  if (open.has("quiz")) c.Quiz = function Quiz() {};
  if (open.has("guess")) c.Guess = function Guess() {};
  if (open.has("story")) c.tdHpStory = () => ("story" in o ? o.story : { go: "#/shelf/1/3" });
  vm.createContext(c);
  vm.runInContext(src + "\n;Object.assign(this,{YG_TASKS,YG_XP,YG_KEY,YG_SAY,ygPick,ygOpenIds,ygState,ygCheck,ygDone,ygLine,ygCardHTML,ygDay});", c);
  const k = c.dqToday ? c.dqToday() : "";
  return { c, mem, calls, clk, cj, dqK: () => c.dqToday(), k };
}
/* 把某一件設成「今天做完了」 */
function finish(E, id) {
  const { mem, clk, cj, c } = E, now = clk.now;
  if (id === "tea") { cj.day = c.ygDay(); cj.list = [{ st: "done" }, { st: "done" }, { st: "skip" }] }
  if (id === "dq") { const A = mem.dqDaily || { v: 1, d: {} }; A.d[E.dqK()] = { w: 1, a: 0, l: 0, at: now - 1000 }; mem.dqDaily = A }
  if (id === "quiz") mem.quizLog = (mem.quizLog || []).concat([{ at: now - 60000, part: 0, a: [[1, 1]] }]);
  if (id === "guess") mem.guessLog = (mem.guessLog || []).concat([{ at: now - 60000, part: 0, tr: 5, n: 15 }]);
  if (id === "story") mem.legRead = { 1: { 3: now - 1000 } };
}
const days = (n) => Array.from({ length: n }, (_, i) => T0 + i * 24 * H);

/* ---------- 各項檢查（改壞驗證會拿同一套再跑一次） ---------- */
function chkPick(src = SRC) {
  const seen = new Set(), combos = new Set();
  for (const t of days(60)) {
    const E = load({ now: t }, src), S = E.c.ygState(true);
    assert.ok(S, "五件都開放卻沒挑");
    const p = [...S.p];
    assert.equal(p.length, 3, "要挑 3 件：" + p);
    assert.equal(new Set(p).size, 3, "3 件不能重複：" + p);
    p.forEach((x) => { assert.ok(ALL.includes(x)); seen.add(x) });
    combos.add(p.join(","));
    /* 同一天固定：再讀一次、晚幾小時再讀都一樣 */
    assert.deepEqual([...E.c.ygState(true).p], p);
    E.clk.now += 5 * H; assert.deepEqual([...E.c.ygState(false).p], p, "同一天晚一點讀到的要一樣");
    /* 同一天的另一支手機（同樣開放的玩法）挑到同樣的 3 件 */
    assert.deepEqual([...load({ now: t }, src).c.ygState(true).p], p, "同一天、同樣開放，挑法要一樣");
  }
  assert.equal(seen.size, 5, "60 天裡每種玩法都該輪得到：" + [...seen]);
  assert.ok(combos.size >= 5, "60 天裡組合太少：" + combos.size);
  /* 換日：凌晨 4 點前算前一天 */
  const E = load({ now: T0 }, src), d0 = E.c.ygDay();
  E.clk.now = T0 + 24 * H; /* 隔天同一時刻；不寫死 UTC 時刻，CI 跑在 UTC、開發機在臺灣都成立 */
  assert.notEqual(E.c.ygDay(), d0);
  /* 邊界用本地時間建構，跟機器時區無關 */
  E.clk.now = +new Date(2026, 11, 4, 3, 59);
  assert.equal(E.c.ygDay(), "2026-12-03", "凌晨 3:59 還算前一天");
  E.clk.now = +new Date(2026, 11, 4, 4, 1);
  assert.equal(E.c.ygDay(), "2026-12-04", "凌晨 4:01 算新的一天");
}
function chkOpen(src = SRC) {
  for (const t of days(40)) {
    /* 沒載到的模組 */
    let E = load({ now: t, open: ["tea", "dq", "story", "guess"] }, src);
    assert.ok(!E.c.ygState(true).p.includes("quiz"), "棋力測驗沒載到卻被挑到");
    /* 遠端開關關掉的 */
    E = load({ now: t, off: ["yinguo-dq"] }, src);
    assert.ok(!E.c.ygState(true).p.includes("dq"), "每日同題被遠端關掉卻被挑到");
    /* 石桌往事沒有下一回可讀 */
    E = load({ now: t, story: null }, src);
    assert.ok(!E.c.ygState(true).p.includes("story"), "石桌往事沒下一回卻被挑到");
  }
  assert.deepEqual([...load({ story: null, off: ["yinguo-guess"] }, src).c.ygOpenIds()], ["tea", "dq", "quiz"]);
  /* 開放的不到 3 件：不出因果錄 */
  let E = load({ open: ["tea", "dq"] }, src);
  assert.equal(E.c.ygState(true), null); assert.equal(E.mem.ygChain, undefined);
  /* 整個功能被遠端關掉 */
  E = load({ off: ["yinguo"] }, src);
  assert.equal(E.c.ygState(true), null); assert.equal(E.c.ygCheck(true), null);
  /* 純函式 */
  assert.equal(E.c.ygPick("2026-12-03", ["tea", "dq"]), null);
  assert.deepEqual([...E.c.ygPick("2026-12-03", ["tea", "dq", "quiz"])].sort(), ["dq", "quiz", "tea"]);
  /* 同一天中途開放的玩法變了，也不換 */
  E = load({ open: ALL }, src); const p = [...E.c.ygState(true).p];
  const E2 = load({ open: ALL.filter((x) => x !== p[0]), store: E.mem }, src);   /* 拿掉挑到的第一件：重挑的話一定不一樣 */
  assert.deepEqual([...E2.c.ygState(true).p], p, "同一天中途換了開放的玩法，挑好的不能變");
  /* 存檔壞掉：重挑 */
  const E3 = load({ store: { ygChain: { d: E.c.ygDay(), p: ["tea", "nope", "dq"], g: 0 } } }, src);
  assert.ok(E3.c.ygState(true).p.every((x) => ALL.includes(x)));
}
function chkXP(src = SRC) {
  /* 少哪一件都不給：三件裡任兩件做完（其他沒挑到的也全做完）都不送 */
  for (const t of days(6)) for (let i = 0; i < 3; i++) {
    const E = load({ now: t }, src), p = [...E.c.ygState(true).p];
    ALL.filter((x) => x !== p[i]).forEach((x) => finish(E, x));
    assert.equal(E.c.ygCheck(false), null, "少了第 " + (i + 1) + " 件也送"); assert.equal(E.calls.xp.length, 0);
  }
  for (const t of days(10)) {
    const E = load({ now: t }, src), S = E.c.ygState(true), p = [...S.p];
    assert.equal(E.c.ygCheck(false), null, "一件都沒做不給");
    finish(E, p[0]); assert.equal(E.c.ygCheck(false), null, "只做一件不給");
    finish(E, p[1]); assert.equal(E.c.ygCheck(false), null, "只做兩件不給");
    /* 沒挑到的那兩件做完也不算 */
    ALL.filter((x) => !p.includes(x)).forEach((x) => finish(E, x)); assert.equal(E.c.ygCheck(false), null, "做的是沒挑到的玩法，不給");
    assert.equal(E.calls.xp.length, 0);
    finish(E, p[2]);
    assert.deepEqual(JSON.parse(JSON.stringify(E.c.ygCheck(false))), { xp: 20 });
    assert.equal(E.calls.xp.length, 1); assert.equal(E.calls.xp[0][0], 20); assert.equal(E.calls.xp[0][2], "yg:" + E.c.ygDay());
    assert.equal(E.calls.toast.length, 1);
    assert.ok(E.mem.ygChain.g > 0, "要記下領過");
    /* 一天一次：再檢查、再畫、換頁都不再給 */
    assert.equal(E.c.ygCheck(true), null); assert.equal(E.c.ygCheck(false), null);
    E.calls.hash.forEach((f) => f());
    assert.equal(E.calls.xp.length, 1, "同一天只送一次");
    /* 隔天：昨天做的不算，沒畫過小卡（沒挑）換頁不會自己挑、自己送 */
    E.clk.now += 24 * H;
    E.calls.hash.forEach((f) => f()); assert.equal(E.calls.xp.length, 1, "隔天沒看過小卡就送了");
    assert.equal(E.c.ygCheck(true), null, "隔天用昨天做的就送了"); assert.equal(E.calls.xp.length, 1);
  }
  /* 換頁的檢查只看今天已經挑好的那一串 */
  const E = load({}, src); ALL.forEach((x) => finish(E, x));
  E.calls.hash.forEach((f) => f()); assert.equal(E.calls.xp.length, 0, "沒看過小卡，換頁就送了"); assert.equal(E.mem.ygChain, undefined);
  E.c.ygState(true); E.calls.hash.forEach((f) => f()); assert.equal(E.calls.xp.length, 1, "看過小卡後換頁回來要送");
}
/* 各玩法「做完」的保守定義 */
function chkDone(src = SRC) {
  const E = load({}, src), D = (id) => E.c.ygDone(id), now = E.clk.now, y = now - 24 * H;
  for (const id of ALL) assert.equal(D(id), false, id + "：什麼都沒做就算完成");
  /* 今日茶單：只過兩題、昨天的茶單 */
  E.cj.day = E.c.ygDay(); E.cj.list = [{ st: "done" }, { st: "done" }, { st: "todo" }]; assert.equal(D("tea"), false, "茶單只過兩題");
  E.cj.day = dayOf(y); E.cj.list = [{ st: "done" }, { st: "done" }, { st: "done" }]; assert.equal(D("tea"), false, "昨天的茶單");
  E.cj.day = E.c.ygDay(); assert.equal(D("tea"), true);
  /* 每日同題：看答案、補玩、昨天解的 */
  const put = (r) => { E.mem.dqDaily = { v: 1, d: { [E.dqK()]: r } } };
  put({ w: 0, a: 1, l: 0, at: now }); assert.equal(D("dq"), false, "看答案");
  put({ w: 1, a: 0, l: 1, at: now }); assert.equal(D("dq"), false, "補玩");
  put({ w: 1, a: 0, l: 0, at: y }); assert.equal(D("dq"), false, "昨天解的");
  put({ w: 1, a: 0, l: 0, at: now }); assert.equal(D("dq"), true);
  /* 棋力測驗：中途離開、昨天的 */
  E.mem.quizLog = [{ at: now, part: 1, a: [[1, 1]] }, { at: y, part: 0, a: [[1, 1]] }]; assert.equal(D("quiz"), false, "測驗中途離開或昨天的");
  E.mem.quizLog.push({ at: now, part: 0, a: [[1, 1]] }); assert.equal(D("quiz"), true);
  /* 猜著法：中途離開、全看答案（tr 0）、昨天的 */
  E.mem.guessLog = [{ at: now, part: 1, tr: 5 }, { at: now, part: 0, tr: 0 }, { at: y, part: 0, tr: 5 }]; assert.equal(D("guess"), false, "猜著法中途、全看答案、昨天的");
  E.mem.guessLog.push({ at: now, part: 0, tr: 3 }); assert.equal(D("guess"), true);
  /* 石桌往事：昨天讀的 */
  E.mem.legRead = { 1: { 2: y } }; assert.equal(D("story"), false, "昨天讀的");
  E.mem.legRead = { 1: { 2: y }, 2: { 1: now } }; assert.equal(D("story"), true);
}
function chkEn(src = SRC) {
  const ids = [];
  for (let i = 0; i < ALL.length; i++) for (let j = 0; j < ALL.length; j++) for (let k = 0; k < ALL.length; k++) if (i !== j && j !== k && i !== k) ids.push([ALL[i], ALL[j], ALL[k]]);
  const E = load({ en: true }, src), Z = load({}, src);
  for (const p of ids) for (let s = 0; s < 6; s++) {
    const S = { d: "2026-12-0" + (s + 1), p, g: 0 };
    const en = E.c.ygLine(S), zh = Z.c.ygLine(S);
    assert.ok(!CJK.test(en), "英文那句混到中文：" + en);
    assert.ok(!/\{[abc]\}/.test(en + zh), "留下沒換掉的 {a}{b}{c}");
    for (const id of p) { const x = Z.c.YG_TASKS.find((t) => t.id === id); assert.ok(zh.includes(x.zh), "中文那句少了「" + x.zh + "」"); assert.ok(en.includes(E.c.YG_TASKS.find((t) => t.id === id).en)) }
    for (const g of [0, 1]) assert.ok(!CJK.test(strip(E.c.ygCardHTML(Object.assign({}, S, { g })))), "英文小卡混到中文");
  }
  /* 吐司也是英文 */
  E.c.ygState(true); E.c.ygState(true).p.forEach((x) => finish(E, x)); E.c.ygCheck(false);
  assert.equal(E.calls.toast.length, 1); assert.ok(!CJK.test(E.calls.toast[0]), E.calls.toast[0]);
  /* 中文小卡有三件的名稱、修為 20 */
  const S = Z.c.ygState(true), h = strip(Z.c.ygCardHTML(S));
  assert.match(h, /說書人因果錄/); assert.match(h, /修為 \+20/);
  for (const id of S.p) assert.ok(h.includes(Z.c.YG_TASKS.find((t) => t.id === id).nm));
}

test("每天挑 3 件：不重複、同一天固定（晚一點、另一支手機一樣）、60 天裡五種都輪得到、凌晨 4 點換日", () => chkPick());
test("只挑已開放的：模組沒載到、遠端開關關掉、石桌往事沒下一回都不會被挑到；不到 3 件不出；整個功能可遠端關掉；同一天中途換開放也不換", () => chkOpen());
test("三件都完成才送修為 20（key＝yg:日期）、一天只送一次；沒挑到的玩法做完不算；換頁只檢查看過的那一串；隔天昨天做的不算", () => chkXP());
test("完成的定義（保守）：茶單三題都過、每日同題沒看答案且當天解、測驗做完一整回、猜著法猜完一盤且真的猜過、今天讀了一回", () => chkDone());
test("英文：說書人那句、小卡、吐司都翻得出來，不混中文；中文那句串起挑到的三件、沒留下 {a}", () => chkEn());

test("〔混合〕接線：m.html 排在 07yzl、07y5、03、07c 後面（07dq 在後面也沒關係：每日同題的函式是用到時才查）；包一層 TodayPage 會叫原本的再接小卡；存檔鍵進 JOURNEY_KEYS", () => {
  const at = (f) => HTML.indexOf("//#include m/" + f + "\n");
  assert.ok(at("07yzy-yinguo.js") > 0, "m.html 沒有 include");
  for (const f of ["07yzl-letter.js", "07y5-todaymap.js", "03-home-quiz.js", "07c-canju.js", "07-legend.js", "00f-flags.js"]) assert.ok(at(f) > 0 && at(f) < at("07yzy-yinguo.js"), f + " 要排在前面");
  /* 包 TodayPage：假 DOM */
  const els = [];
  const mk = () => { const e = { children: [], attrs: {}, dataset: {}, className: "", innerHTML: "", setAttribute(k, v) { this.attrs[k] = v }, querySelectorAll: () => [], querySelector: () => null, append(x) { this.children.push(x) }, remove() {} }; els.push(e); return e };
  const doc = { getElementById: () => null, createElement: mk, head: { append() {} } };
  const mem = {}, orig = [];
  const c = {
    Math, JSON, Number, String, Object, Array, Set, Date, location: { hash: "#/today" },
    store: { get: (k, d) => (k in mem ? mem[k] : d), set: (k, v) => { mem[k] = v } }, toast() {}, setTimeout() {},
    document: doc, Quiz() {}, Guess() {}, tdHpStory: () => ({ go: "#/shelf/1/2" }), cjState: () => ({}), cjCleared: () => false,
    TodayPage: function (v) { orig.push(v); return { ok: 1 } },
    JOURNEY_KEYS: ["m_xp"], JK: new Set(["m_xp"]), window: { addEventListener() {} },
  };
  vm.createContext(c); vm.runInContext(SRC, c);
  const v = mk(), r = c.TodayPage(v);
  assert.equal(orig.length, 1, "原本的 TodayPage 要叫到"); assert.deepEqual(r, { ok: 1 });
  assert.equal(v.children.length, 1, "今日推薦頁下面要接一張小卡"); assert.equal(v.children[0].className, "yg-card");
  assert.match(strip(v.children[0].innerHTML), /說書人因果錄/);
  assert.ok(c.JOURNEY_KEYS.includes("m_ygChain") && c.JK.has("m_ygChain"), "ygChain 要跟旅程走");
});

test("〔原始碼〕07yzy-yinguo.js：沒有 CRLF、控制字元、行內 // 註解或字串裡的 //；漢字都在朝代字型 charset.txt；不改 07y5／02-shell（只包 TodayPage）", () => {
  assert.ok(!SRC.includes("\r"), "有 CRLF");
  assert.ok(![...SRC].some((ch) => ch.charCodeAt(0) < 32 && ch !== "\n"), "有控制字元");
  assert.ok(!SRC.includes("//"), "有 //（建置會當註解吃掉）");
  const miss = [...new Set([...SRC].filter((ch) => CJK.test(ch) && !CHARSET.has(ch)))];
  assert.deepEqual(miss, [], "朝代字型缺字：" + miss.join(""));
  assert.match(SRC, /if\(typeof TodayPage==="function"\)\{const f0=TodayPage;TodayPage=function/);
});

/* 改壞驗證：每一種都要先確認真的改到（印出改了什麼），再確認對應的檢查會失敗；原本的程式同一套檢查要過（對照組） */
test("改壞驗證：挑 2 件、不照日期挑、不看開放、不看遠端開關、同一天不固定、少一件也送、重複送、換頁沒挑也自己挑、看答案也算、補玩也算、測驗中途也算、昨天的茶單也算、英文漏翻，對應的檢查都要抓到", () => {
  const M = [
    ["挑 2 件", "const YG_ON=true,YG_XP=20,YG_KEY=\"ygChain\",YG_N=3;", "const YG_ON=true,YG_XP=20,YG_KEY=\"ygChain\",YG_N=2;", chkPick],
    ["不照日期挑（永遠同 3 件）", "L.map(id=>[ygHash(day+\"|\"+id),id])", "L.map(id=>[ygHash(\"x|\"+id),id])", chkPick],
    ["不看開放", "return ygFlag(\"yinguo-\"+x.id)&&!!x.open()", "return ygFlag(\"yinguo-\"+x.id)", chkOpen],
    ["不看遠端開關", "return ygFlag(\"yinguo-\"+x.id)&&!!x.open()", "return!!x.open()", chkOpen],
    ["同一天不固定（每次重挑）", "if(S&&S.d===d&&Array.isArray(S.p)", "if(false&&S&&S.d===d&&Array.isArray(S.p)", chkOpen],
    ["少一件也送", "if(!S.p.every(ygDone))return null;", "if(!S.p.slice(1).every(ygDone))return null;", chkXP],
    ["重複送", "if(!S||S.g)return null;", "if(!S)return null;", chkXP],
    ["換頁沒挑也自己挑", "setTimeout(()=>{try{ygCheck(false)}", "setTimeout(()=>{try{ygCheck(true)}", chkXP],
    ["每日同題看答案也算", "return!!(r&&r.w&&!r.a&&!r.l&&ygIsToday(r.at))", "return!!(r&&!r.l&&ygIsToday(r.at))", chkDone],
    ["每日同題補玩也算", "return!!(r&&r.w&&!r.a&&!r.l&&ygIsToday(r.at))", "return!!(r&&r.w&&!r.a&&ygIsToday(r.at))", chkDone],
    ["測驗中途也算", "e&&!e.part&&Array.isArray(e.a)", "e&&Array.isArray(e.a)", chkDone],
    ["昨天的茶單也算", "return S.day===ygDay()&&Array.isArray(S.list)", "return Array.isArray(S.list)", chkDone],
    ["英文漏翻", "return(en?t[1]:t[0])", "return(t[0])", chkEn],
  ];
  for (const fn of [chkPick, chkOpen, chkXP, chkDone, chkEn]) assert.doesNotThrow(() => fn(SRC), "對照組（原本的程式）" + fn.name + " 要過");
  for (const [nm, a, b, fn] of M) {
    assert.equal(SRC.split(a).length, 2, nm + "：原始碼找不到要改的那一段（或不只一處）");
    const bad = SRC.replace(a, b); assert.notEqual(bad, SRC, nm + " 沒改到");
    console.log("改壞「" + nm + "」：" + a + " → " + b);
    assert.throws(() => fn(bad), nm + "：" + fn.name + " 沒抓到");
  }
});
