// 12/23 W520 棋社第二階段：前端 m/07clb-club.js ＋ src/net.js 的 clubLive／clubSeen。
// 不開瀏覽器、不連網：棋社模組整支放進 vm 跑（畫面只收 innerHTML、計時器和 fetch 是假的）；net.js 用 net-harness 的假 MQTT 開真的簽名局。
// 每個情境先用正本跑要過，再把那一行改壞，同一個情境要紅；改壞時印出改了什麼。
// 用法：node --test xiangqi-lab/tools/test-club-ui-1223.js
"use strict";
const { assert, test, fs, path, vm, phone, world, startGame, move, NET_SRC, ROOT } = require("./net-harness.js");
const { webcrypto } = require("node:crypto");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = f => fs.readFileSync(path.join(M, f), "utf8"), SRC = rd("07clb-club.js");
const CID = "AAAAAAAAA1", ME = "MEMBERSELF01", BOB = "MEMBERBOB001", PK = "K".repeat(87), SECRET = "zz9secret9code";
const META = { rules: 1, names: [{ code: "zhulin", zh: "竹林棋社", en: "Bamboo Grove Club" }], seals: [{ code: "yun", zh: "雲", en: "Cloud" }], aliases: [{ code: "qike", zh: "棋客", en: "Player" }], notes: [{ code: "none", zh: "推薦這一盤", en: "A good one" }], books: ["juzhongmi"], official: { zh: "千秋雅集", en: "Qianqiu Gathering" } };
const CLUB = { cid: CID, no: 1028, kind: "player", name: "zhulin", seal: "yun", state: "ok", count: 2 };
const ROOM = (o = {}) => ({ club: CLUB, role: "member", mid: ME, members: [{ mid: ME, alias: "qike", n: 1, at: 1 }, { mid: BOB, alias: "qike", n: 77, at: 1, owner: true }], posts: [], live: [], ...o });
const LIVE = { mid: BOB, gid: "game1234", rid: "r1", seat: "r", pk: PK };

/* 一支手機：api(路徑, 方法) 回 [狀態, 本文] 或丟例外 */
function app(src, o = {}) {
  const W = { reqs: [], toasts: [], timers: [], now: 1e12, kid: false, seen: null, dbItem: null, acct: { session: "S" }, store: new Map(), doc: {}, aborted: 0, watched: [],
    api: p => p === "meta" ? [200, META] : p === "me" ? [200, { rules: 1, agreed: true, kid: false, clubs: [{ ...CLUB, role: "member", me: { mid: ME, alias: "qike", n: 1 } }], offers: [] }] : p.startsWith("c/" + CID) ? [200, ROOM({ live: [{ ...LIVE, until: 9e15 }] })] : [404, { error: "not_found" }], ...o };
  const el = () => { const e = { innerHTML: "", isConnected: true, dataset: {}, style: {}, kids: [], listeners: {}, classList: { add() { } }, append(...a) { e.kids.push(...a) }, prepend(...a) { e.kids.push(...a) }, before(...a) { W.door.push(...a) }, remove() { e.isConnected = false }, addEventListener(t, f) { e.listeners[t] = f }, contains: () => true, querySelector: () => null, querySelectorAll: () => [] }; return e };
  W.door = [];
  const lb = el(), root = el(); W.root = root;
  const page = () => { const v = el(); v.querySelector = s => s === ".clb" ? root : s === "#lb" ? lb : null; return v };
  const ctx = { console, URL, AbortController, Math, JSON, Date: class extends Date { constructor(...a) { a.length ? super(...a) : super(W.now) } static now() { return W.now } }, XF_DROP: [],
    setTimeout: (f, ms) => { const t = { f, ms, at: W.now + (ms || 0) }; W.timers.push(t); return t }, clearTimeout: t => { W.timers = W.timers.filter(x => x !== t) }, setInterval() { },
    location: { hash: "#/lobby" }, navigator: {}, XQ_ACCT_URL: "http://acct.test", i18nLang: () => "zh",
    document: { hidden: false, head: el(), createElement: el, getElementById: () => null, querySelectorAll: s => { W.swept = s; return [] }, addEventListener: (t, f) => { W.doc[t] = f }, removeEventListener: t => { delete W.doc[t] } }, addEventListener() { }, removeEventListener() { },
    store: { get: (k, d) => W.store.has(k) ? W.store.get(k) : d, set: (k, v) => { W.store.set(k, v); if (k === "acct" && !v) W.acct = null } },
    fmNetOff: () => W.kid, fmKid: () => W.kid, fmKidPurge() { }, acctLive: () => W.acct, acctLogout() { W.acct = null }, acctRepaint() { }, acctProviders: () => [], acctBtns: () => "", acctWire() { }, acctCss() { },
    esc: s => String(s == null ? "" : s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";"), setTop() { }, setTabs() { }, vibrate() { }, toast: t => W.toasts.push(t), sheet() { }, closeSheet() { }, modal() { }, route() { W.routed = 1 }, lbsParentOffPage: () => { W.parent = 1; return {} },
    api: async p => { if (/items/.test(p)) return { items: [{ id: "jzm-1", title: "棄馬十三著" }] }; if (W.dbItem) return W.dbItem; throw new Error("找不到 " + p) }, Lobby: () => ({}),
    XQNet: { clubSeen: async l => typeof W.seen === "function" ? W.seen(l) : W.seen, playing: () => false, gid: () => "", game: () => null, on() { }, watch: g => W.watched.push(g) },
    fetch: (u, q) => { const p = u.replace("http://acct.test/v1/club/", ""); W.reqs.push(q.method + " " + p); return new Promise((ok, no) => { if (q.signal) q.signal.addEventListener("abort", () => { W.aborted++; no(new Error("abort")) }); if (W.hang) return; Promise.resolve().then(() => { const r = W.api(p, q.method); if (!r) return no(new Error("網路")); ok({ status: r[0], json: async () => r[1] }) }) }) } };
  ctx.window = ctx; vm.createContext(ctx); vm.runInContext(src, ctx, { filename: "07clb-club.js" });
  W.ctx = ctx; W.run = s => vm.runInContext(s, ctx);
  W.settle = async () => { for (let i = 0; i < 60; i++) await new Promise(r => setImmediate(r)) };
  W.zero = async () => { const L = W.timers.filter(t => !t.ms); W.timers = W.timers.filter(t => t.ms); for (const t of L) t.f(); await W.settle() };   /* 跑掉「等一下就做」的 0 毫秒計時器 */
  W.lobby = async () => { ctx.location.hash = "#/lobby"; ctx.Lobby(page()); await W.settle() };
  W.open = async (h, p) => { ctx.location.hash = h; W.scr = ctx.ClubPage(page(), p); await W.settle(); await W.zero() };
  W.club = () => W.open("#/club/" + CID, [CID]);
  W.poll = () => W.timers.filter(t => t.ms >= 1000 && t.ms !== 8000 && t.ms !== 4000);   /* 排著的社頁更新（扣掉請求逾時） */
  W.gets = p => W.reqs.filter(x => x === "GET " + p).length;
  return W;
}

const SC = {
  async wrongKey(src) {   /* 有人拿自己的金鑰掛別人的盤：查驗不過，整列不出現 */
    const W = app(src); await W.club(); assert.ok(W.root.innerHTML.includes("竹林棋社・1028"), "社頁要畫得出來");
    assert.ok(!/在下|觀戰/.test(W.root.innerHTML), "驗不過的掛盤不能說誰在下、不能有觀戰鈕");
    const G = app(src, { seen: l => ({ gid: l.gid, rid: l.rid, seat: l.seat, n: 12 }) }); await G.club();
    assert.match(G.root.innerHTML, /棋客・77 在下/); assert.match(G.root.innerHTML, /執紅・第 12 步/);
    assert.ok(!G.root.innerHTML.includes(LIVE.gid) && !G.root.innerHTML.includes(PK), "對局代號、公鑰不進畫面");
  },
  async kid(src) {   /* 兒童模式：零請求、沒有入口、名單清掉、跑到一半的請求中止 */
    const K = app(src, { kid: true }); await K.lobby(); await K.club(); K.run("clbMeta();clbMe();clbApi('GET','me');clbGameBtn({isConnected:true},'r');clbTopBtn('r',()=>{})"); await K.settle();
    assert.deepEqual(K.reqs, [], "兒童模式開著，一個請求都不能送"); assert.equal(K.door.length, 0); assert.equal(K.parent, 1, "要出家長說明");
    const W = app(src); await W.club(); assert.ok(W.run("CLB.c." + CID)); const n = W.reqs.length;
    W.hang = 1; W.run("clbApi('GET','blocks')"); W.kid = true; W.ctx.fmKidPurge(); await W.settle();
    assert.equal(W.run("Object.keys(CLB.c).length"), 0, "名單快取要清掉"); assert.equal(W.run("CLB.me"), null); assert.equal(W.aborted, 1, "跑到一半的要中止");
    assert.equal(W.poll().length, 0, "不能再排更新"); assert.match(W.swept || "", /#clbDoor/, "大廳入口要拿掉"); await W.club(); assert.equal(W.reqs.length, n + 1);
  },
  async metaOff(src) {   /* 功能沒開：沒有入口、沒有提示；整次開 App 只問一次 */
    const W = app(src, { api: () => [404, { error: "not_found" }] }); for (let i = 0; i < 5; i++) { await W.lobby(); W.now += 36e5 }
    assert.equal(W.door.length, 0, "不能有入口"); assert.deepEqual(W.toasts, []); assert.equal(W.gets("meta"), 1, "meta 每次開 App 最多問一次");
    const D = app(src, { api: () => null }); await D.lobby(); await D.lobby(); assert.equal(D.door.length, 0); assert.deepEqual(D.toasts, []); assert.equal(D.gets("meta"), 1);
    const G = app(src); await G.lobby(); await G.lobby(); assert.equal(G.door.length, 2, "功能開著，每次進大廳都有入口"); assert.equal(G.gets("meta"), 1);
  },
  async removed(src) {   /* 被移除：名單當場丟掉，畫面換成說明 */
    const W = app(src); await W.club(); assert.match(W.root.innerHTML, /棋客・77/);
    const ok = W.api; W.api = p => p.startsWith("c/" + CID) ? [403, { error: "not_member" }] : ok(p); W.now += 2e5; const t = W.poll()[0]; assert.ok(t); W.timers = W.timers.filter(x => x !== t); t.f(); await W.settle();
    assert.equal(W.run("CLB.c." + CID), undefined, "快取名單要清掉"); assert.ok(!/棋客・77/.test(W.root.innerHTML)); assert.match(W.root.innerHTML, /你已經不在這間棋社/); assert.equal(W.poll().length, 0);
    assert.ok(![...W.store.values()].some(v => JSON.stringify(v || "").includes(BOB)), "名單不能存進手機");
  },
  async codes(src) {   /* 找不到的代號：整列不畫，也不出現在任何地方 */
    const posts = [["juzhongmi", "jzm-1", "PIDPIDPID001"], ["juzhongmi", SECRET, "PIDPIDPID002"], ["gmgames", SECRET, "PIDPIDPID003"], ["badbook" + SECRET, "x", "PIDPIDPID004"], ["juzhongmi", "<img src=x>", "PIDPIDPID005"]].map(x => ({ pid: x[2], mid: BOB, book: x[0], game: x[1], note: "nope" + SECRET, at: 1 }));
    const W = app(src); const ok = W.api; W.api = p => p.startsWith("c/" + CID) ? [200, ROOM({ posts, live: [{ ...LIVE, gid: SECRET, until: 9e15 }, { ...LIVE, mid: '"><b>' + SECRET, until: 9e15 }] })] : ok(p);
    await W.club(); await W.settle(); assert.match(W.root.innerHTML, /橘中秘・棄馬十三著/); assert.ok(!W.root.innerHTML.includes(SECRET), "代號不能進畫面、標題或屬性"); assert.ok(!W.root.innerHTML.includes("img src"));
    assert.equal(W.root.innerHTML.split('data-cl="post:').length - 1, 2, "找得到的一盤＋大師對局一盤");
    W.run("CLB_ACT.post('PIDPIDPID003',CLB.page,null)"); await W.settle(); assert.equal(W.toasts.length, 1); assert.ok(!W.toasts[0].includes(SECRET), "錯誤訊息也不能帶代號"); assert.ok(!W.ctx.location.hash.includes(SECRET)); assert.ok(!W.root.innerHTML.includes("PIDPIDPID003"));
    /* 顯示過、再按觀戰時對局已經找不到：提示和畫面也不能帶對局代號 */
    const V = app(src, { seen: l => ({ gid: l.gid, rid: l.rid, seat: l.seat, n: 3 }) }); const vk = V.api; V.api = p => p.startsWith("c/" + CID) ? [200, ROOM({ live: [{ ...LIVE, gid: SECRET, rid: "r" + SECRET, until: 9e15 }] })] : vk(p); await V.club(); assert.match(V.root.innerHTML, /在下/); assert.ok(!V.root.innerHTML.includes(SECRET));
    V.seen = null; V.run(`CLB_ACT.watch("${BOB}",CLB.page,null)`); await V.settle(); assert.equal(V.toasts.length, 1); assert.ok(!V.toasts[0].includes(SECRET)); assert.ok(!V.root.innerHTML.includes(SECRET) && !/在下/.test(V.root.innerHTML)); assert.deepEqual(V.watched, []); assert.ok(!V.ctx.location.hash.includes(SECRET));
    assert.ok(!W.run(`clbErr({st:400,j:{error:"${SECRET}"}})`).includes(SECRET));
  },
  async poll(src) {   /* 只在看得見時更新、60 秒以上加隨機錯開、失敗拉長、離開就停 */
    const W = app(src); await W.club(); const gap = () => { const t = W.poll(); assert.equal(t.length, 1, "只能排一個"); return t[0] }, step = async () => { const t = gap(); W.timers = W.timers.filter(x => x !== t); W.now = t.at; W.run("CLB.page.touch=Date.now()"); t.f(); await W.settle(); return gap().ms };
    assert.ok(gap().ms >= 60000 && gap().ms <= 75000, "" + gap().ms); const g = new Set(Array.from({ length: 20 }, () => W.run("clbGap(0,0)"))); assert.ok(g.size > 5, "要隨機錯開");
    const ok = W.api; W.api = p => p.startsWith("c/" + CID) ? null : ok(p); let last = 0; for (let i = 0; i < 6; i++) { const n = await step(); assert.ok(i > 3 || n > last * 1.3, "失敗要逐次拉長：" + last + "→" + n); assert.ok(n <= 915000); last = n }
    assert.ok(last >= 900000); assert.match(W.root.innerHTML, /竹林棋社/, "手上那份還看得到");
    W.ctx.document.hidden = true; W.doc.visibilitychange(); assert.equal(W.poll().length, 0, "進背景馬上停"); const n = W.reqs.length; W.run("clbPull(CLB.page)"); await W.settle(); assert.equal(W.reqs.length, n);
    W.ctx.document.hidden = false; W.doc.visibilitychange(); await W.settle(); assert.equal(W.reqs.length, n, "切回來還沒到時間，不能馬上又讀"); assert.equal(W.poll().length, 1);
    W.scr.stop(); assert.equal(W.poll().length, 0, "離開頁面就停"); assert.equal(W.doc.visibilitychange, undefined);
    for (const st of [429, 503]) { const B = app(src); await B.club(); const k = B.api; B.api = p => p.startsWith("c/" + CID) ? [st, { error: st === 429 ? "rate_limited" : "club_down" }] : k(p); const t = B.poll()[0]; B.timers = []; B.now = t.at; t.f(); await B.settle(); assert.ok(B.poll()[0].ms >= 300000, st + " 要等 5 分鐘"); if (st === 503) assert.match(B.root.innerHTML, /棋社暫時連不上/) }
  },
  async same(src) {   /* 帶 v；沒變時沿用手上的名單，連續 5 次改 120 秒；碰一下回到 60 秒 */
    const W = app(src); const ok = W.api; let room = ROOM({ v: "v1&" }); W.api = p => p.startsWith("c/" + CID) ? [200, room] : ok(p); await W.club(); assert.match(W.root.innerHTML, /棋客・77/);
    const step = async () => { const t = W.poll()[0]; assert.ok(t, "要排著"); W.timers = W.timers.filter(x => x !== t); W.now = t.at; W.run("CLB.page.touch=Date.now()"); t.f(); await W.settle(); return W.poll()[0].ms };
    room = { club: CLUB, role: "member", mid: ME, v: "v1&", live: [], same: true }; const ms = []; for (let i = 0; i < 6; i++) ms.push(await step());
    assert.equal(W.reqs[W.reqs.length - 1], "GET c/" + CID + "?v=v1%26", "要帶上次的 v"); assert.match(W.root.innerHTML, /棋客・77/, "沒變就沿用手上的名單"); assert.match(W.root.innerHTML, /2／30 人/);
    assert.ok(ms.slice(0, 4).every(x => x <= 75000), ms.join()); assert.ok(ms[4] >= 120000 && ms[5] >= 120000, ms.join()); W.doc.pointerdown(); await W.settle(); assert.ok(W.poll()[0].ms <= 75000, "碰了畫面回到 60 秒");
    room = ROOM({ v: "v2", members: [{ mid: ME, alias: "qike", n: 1, at: 1 }] }); await step(); assert.ok(!/棋客・77/.test(W.root.innerHTML), "有變就換新的");
  },
  async idle(src) {   /* 10 分鐘沒碰畫面、自己正在下棋：停；碰了再讀 */
    const W = app(src); await W.club(); let n = 0; for (; n < 40 && W.poll().length; n++) { const t = W.poll()[0]; W.timers = W.timers.filter(x => x !== t); W.now = t.at; t.f(); await W.settle() }
    assert.ok(n >= 5 && n <= 11, "10 分鐘左右要停，實際讀了 " + n + " 次"); W.now += 36e5; const k = W.reqs.length; W.doc.pointerdown(); await W.settle(); assert.equal(W.reqs.length, k + 1, "碰了畫面先讀一次"); assert.equal(W.poll().length, 1);
    const P = app(src); P.ctx.XQNet.playing = () => true; await P.club(); assert.equal(P.poll().length, 0, "正在下棋，不自己更新");
  },
  async frozen(src) {   /* 停權：名單馬上清掉，說清楚是停權，不是空的棋社 */
    const W = app(src); await W.club(); assert.match(W.root.innerHTML, /棋客・77/); const ok = W.api; W.api = p => p.startsWith("c/" + CID) ? [200, { club: { ...CLUB, state: "frozen" }, role: "member", mid: ME, members: [], posts: [], live: [] }] : ok(p);
    const t = W.poll()[0]; W.timers = []; W.now = t.at; t.f(); await W.settle(); assert.match(W.root.innerHTML, /這間棋社已停權/); assert.ok(!/棋客・77|書架還空著|客簿/.test(W.root.innerHTML)); assert.ok(!W.run("JSON.stringify(CLB.c)").includes(BOB), "快取也不能留名單");
    const F = app(src); await F.club(); F.api = () => [409, { error: "club_frozen" }]; F.run("clbC(CLB.page,'POST','unpost',{pid:'x'})"); await F.settle(); assert.equal(F.run("CLB.c." + CID), undefined, "動作被擋回停權，名單馬上丟掉");
  },
  async lock(src) {   /* 沒開過棋社也鎖得住；鎖只送一次，功能沒開就不送 */
    const W = app(src); W.run("clbKidLockSend()"); await W.settle(); assert.deepEqual(W.reqs, ["PUT me"]); const O = app(src, { api: () => [404, { error: "not_found" }] }); await O.lobby(); O.run("clbKidLockSend()"); await O.settle(); assert.deepEqual(O.reqs, ["GET meta"]);
  },
  async words(src) {   /* 新錯誤說白話；功能剛被關掉就收起入口 */
    const W = app(src), e = (c, x) => W.run(`clbErr({st:409,j:${JSON.stringify({ error: c, ...x })}})`); assert.match(e("official_cooldown", { until: 1e12 }), /剛離開千秋雅集，.*以後才能再進/); assert.match(e("daily_limit"), /今天改太多次了，明天再來/); assert.match(e("login_again"), /重新登入/);
    const G = app(src); await G.lobby(); G.api = () => [404, { error: "not_found" }]; await G.open("#/club", []); assert.match(G.root.innerHTML, /棋社還沒開門/); assert.match(G.swept || "", /#clbDoor/); const k = G.door.length; await G.lobby(); assert.equal(G.door.length, k, "關掉以後沒有入口");
    const C = app(src); await C.club(); assert.match(C.root.innerHTML, /棋客・77/); C.api = () => [404, { error: "not_found" }]; const t = C.poll()[0]; C.timers = []; C.now = t.at; t.f(); await C.settle();
    assert.match(C.root.innerHTML, /棋社還沒開門/); assert.ok(!/棋客・77/.test(C.root.innerHTML)); assert.equal(C.run("Object.keys(CLB.c).length+(CLB.me?1:0)"), 0, "社頁回 404 也要清快取"); assert.match(C.swept || "", /#clbSpot/); assert.equal(C.poll().length, 0);
  },
  async down(src) {   /* 503：說白話，登入留著 */
    const W = app(src, { api: p => p === "meta" ? [200, META] : [503, { error: "club_down" }] }); await W.club(); assert.match(W.root.innerHTML, /棋社暫時連不上/); assert.ok(W.acct, "登入不能被清掉"); assert.ok(!W.store.has("acct"));
    const E = app(src, { api: p => p === "meta" ? [200, META] : [401, { error: "unauthorized" }] }); await E.club(); assert.equal(E.acct, null, "401 照原本的流程登出"); assert.match(E.root.innerHTML, /登入過期/);
  }
};

const names = { wrongKey: "公鑰或驗簽不符的掛盤完全不顯示", kid: "兒童模式：零請求、沒有入口、清名單", metaOff: "meta 404 或連不上：沒有入口、不報錯、每次開 App 只問一次", removed: "被移除：立即清掉快取名單", codes: "找不到的薦譜與掛盤代號不進畫面、不進錯誤訊息", same: "沒變時沿用手上的名單、連續 5 次改 120 秒", idle: "10 分鐘沒碰、正在下棋就停", frozen: "停權：清名單、說清楚", lock: "家長鎖：沒開過棋社也送、功能沒開不送", words: "新錯誤的白話、功能剛關掉就收入口", poll: "社頁更新：看得見才讀、錯開、失敗拉長、離開就停", down: "503 顯示「棋社暫時連不上」，不影響登入" };
for (const k in SC) test(names[k], () => SC[k](SRC));

/* 改壞：[情境, 說明, 原文, 換成] */
const BAD = [
  ["wrongKey", "沒驗過的掛盤也顯示", "const was=!!(s&&s.x);", "x=x||{n:0};const was=!!(s&&s.x);"],
  ["kid", "請求出口不擋兒童模式", 'if(clbOff())return{st:0,j:{error:"kid_local"}};\n', "\n"],
  ["kid", "打開兒童模式沒清快取", "function clbKidOn(){clbClear();", "function clbKidOn(){"],
  ["metaOff", "功能關著也放入口", "!lb.isConnected||!CLB.meta||", "!lb.isConnected||"],
  ["metaOff", "每次進大廳都問 meta", "if(CLB.metaAsked&&!(again&&!CLB.meta))return Promise.resolve(CLB.meta);", ""],
  ["removed", "被移除沒清名單", 'if(m&&r.status===403&&j.error==="not_member")clbDrop(m[1],"removed");', ""],
  ["codes", "找不到就拿代號當局名", "L&&L.find(x=>x.id===p.game)||null", "L&&L.find(x=>x.id===p.game)||{title:p.game}"],
  ["codes", "錯誤訊息帶代號", 'toast(clbT("找不到這份棋譜，看看別的"', 'toast(clbT("找不到這份棋譜 "+p.game'],
  ["codes", "觀戰失敗的提示帶對局代號", 'toast(clbT("這盤已經收起來了，看看別的"', 'toast(clbT("這盤已經收起來了 "+l.gid'],
  ["poll", "失敗不拉長", "Math.pow(2,fail)", "1"],
  ["poll", "進背景不停", "if(document.hidden)clbStop(P);else if(", "if(!document.hidden&&"],
  ["poll", "503、429 不等 5 分鐘", "busy?CLB_BUSY:0", "0"],
  ["same", "沒變時把名單清空", "else if(j.same===true){d.members=q.d.members;d.posts=q.d.posts}", ""],
  ["same", "沒變也不放慢", "same>=5?CLB_SLOW:CLB_POLL", "CLB_POLL"],
  ["idle", "沒人碰也一直更新", "&&Date.now()-P.touch<CLB_IDLE", ""],
  ["idle", "下棋中也更新", "&&!clbBusyGame()", ""],
  ["frozen", "停權畫成空的棋社", 'if(o.d.club.state==="frozen")return clbFrozen(P);', ""],
  ["frozen", "被回停權還留著名單", 'if(m&&r.status===409&&j.error==="club_frozen")delete CLB.c[m[1]];', ""],
  ["lock", "沒開過棋社就不上鎖", "if(!a||CLB.metaSt===404||clbOff())return;", "if(!a||!CLB.me||clbOff())return;"],
  ["words", "關掉後入口還在", "CLB.meta=null;CLB.metaSt=404;clbDoorOff()", ""],
  ["down", "503 也當登入失效", "r.status===401){", "r.status>=401){"]
];
test("改壞驗證：每一種改壞，對應的情境都要紅", async () => {
  for (const [k, why, a, b] of BAD) {
    assert.equal(SRC.split(a).length, 2, why + "：原文要剛好一處：" + a); const s = SRC.replace(a, () => b); assert.notEqual(s, SRC);
    let red = ""; try { await SC[k](s) } catch (e) { red = e.message.split("\n")[0] || "紅" }
    console.log(`改壞「${why}」：${a.trim().slice(0, 60)} → ${b.trim().slice(0, 40) || "（刪掉）"}　結果：${red ? "紅，" + red.slice(0, 60) : "沒紅"}`); assert.ok(red, why + "：改壞了情境還是綠的");
  }
});

/* ---------- net.js：真的簽名局＋假 MQTT ---------- */
const u64 = b => Buffer.from(b).toString("base64url"), un = s => Buffer.from(s, "base64url");
async function netScene(src) {
  const w = world(), g = await startGame(w.S, w.B, { A: { src }, K: { src } }), V = phone(w.S, w.B, { id: "vvvv7777", name: "社員", src }); V.net.start(); await w.S.run(1500);
  move(g.red, "h2e2"); await w.S.run(1000);
  const wait = async p => { let d = 0, r; p.then(x => { r = x; d = 1 }, e => { r = e; d = 1 }); for (let i = 0; i < 80 && !d; i++) await w.S.run(200); assert.ok(d, "查驗沒有結束"); return r };
  const L = await wait(g.red.net.clubLive(CID, ME)); assert.ok(L, "下棋的人要簽得出來"); assert.deepEqual(Object.keys(L).sort(), ["gid", "pk", "rid", "seat", "sig", "ts"]); assert.equal(L.seat, "r"); assert.equal(L.gid, g.gid);
  const key = await webcrypto.subtle.importKey("raw", un(L.pk), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  assert.ok(await webcrypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, un(L.sig), Buffer.from(["xq-club-live1", CID, ME, L.gid, L.rid, L.seat, L.ts].join("|"))), "簽的要是後端驗的那一句");
  assert.equal(await wait(V.net.clubLive(CID, ME)), null, "沒在下的人簽不出來"); assert.equal(await wait(g.red.net.clubLive("a|b", ME)), null, "代號夾分隔符號不簽");
  const log = w.B.log.length, seen = await wait(V.net.clubSeen(L)); assert.ok(seen && seen.n === 1, "驗得過要回步數"); assert.equal(w.B.log.length, log, "看端不能送任何訊息"); assert.equal(V.net.game(), null, "不能進到那盤");
  /* 拿自己的金鑰掛別人的盤 */
  const mine = await webcrypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]), pk = u64(await webcrypto.subtle.exportKey("raw", mine.publicKey));
  assert.equal(await wait(V.net.clubSeen({ ...L, pk })), null, "公鑰不是那個座位的，不能算");
  assert.equal(await wait(V.net.clubSeen({ ...L, seat: "b" })), null, "座位不對"); assert.equal(await wait(V.net.clubSeen({ ...L, rid: "other" })), null, "上一盤的掛盤，再來一局後不算");
  /* 伺服器上的狀態被改過：原本的驗簽要擋 */
  const T = `${ROOT}/g/${g.gid}/s`, good = w.B.retained.get(T), x = JSON.parse(good); x.moves.push([[0, 0], [0, 1]]); w.B.retained.set(T, JSON.stringify(x)); assert.equal(await wait(V.net.clubSeen(L)), null, "驗簽不過不能算"); w.B.retained.set(T, good);
  g.black.net.update(n => { n.result = { t: "win", w: "r", why: "認輸" } }, { a: "resign" }); await w.S.run(3000);
  assert.equal(await wait(V.net.clubSeen(L)), null, "下完了不算"); assert.equal(await wait(g.red.net.clubLive(CID, ME)), null, "下完了不能再掛");
}
test("net.js：clubLive 只簽固定句子；clubSeen 要同一盤、座位公鑰相同、原本驗簽通過", () => netScene(NET_SRC));
test("改壞驗證 net.js：不比公鑰、不看驗簽，都要紅", async () => {
  for (const [why, a, b] of [["不比對座位公鑰", '(seat==="r"?x.red:x.black).pk===pk),out', "true),out"], ["不看驗簽結果", 'return v&&v.ok&&(v.mode==="signed"||v.mode==="cup")?out(x):null', "return out(x)"], ["下完還算在下", "x.id===rid&&!x.result&&", "x.id===rid&&"]]) {
    assert.equal(NET_SRC.split(a).length, 2, why + "：" + a); let red = ""; try { await netScene(NET_SRC.replace(a, () => b)) } catch (e) { red = e.message.split("\n")[0] || "紅" }
    console.log(`改壞「${why}」：${a.slice(0, 60)} → ${b}　結果：${red ? "紅，" + red.slice(0, 60) : "沒紅"}`); assert.ok(red, why);
  }
});

/* ---------- 接線與樣式 ---------- */
test("接線：模組在 lobbysafe 後面、路由、兒童模式的門、對局頁與棋譜頁按鈕都接上；家長鎖在模式生效前送", () => {
  assert.match(fs.readFileSync(path.join(M, "..", "m.html"), "utf8"), /\/\/#include m\/07x4-lobbysafe\.js\n\/\/#include m\/07clb-club\.js\n/);
  assert.match(rd("02-shell.js"), /p\[0\]==="club"&&typeof ClubPage/); assert.match(rd("07m5-family.js"), /a==="club"\|\|/); assert.match(rd("09b-preload.js"), /\.\.\.\(typeof clbTopBtn==="function"\?clbTopBtn\(seat,/); assert.match(rd("10-db.js"), /clbRecBtn\(b,c,id\)/);
  const f = rd("07m5-family.js"), i = f.indexOf("clbKidLockSend()"), j = f.indexOf("store.set(", i); assert.ok(i > 0 && j > i && j - i < 160, "先送家長鎖、再存兒童模式");
});
test("文字：畫面字級都不小於 12px；沒有聊天、自由輸入只有邀請碼一格", () => {
  for (const m of SRC.matchAll(/font(?:-size)?:[^;}"]*?([\d.]+)px/g)) assert.ok(+m[1] >= 12, m[0]);
  assert.equal((SRC.match(/<input/g) || []).length, 1); assert.ok(!/<textarea/.test(SRC));
});
