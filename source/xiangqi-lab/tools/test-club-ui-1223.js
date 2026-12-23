// 12/23 W520 棋社第二階段：前端 m/07clb-club.js ＋ src/net.js 的 clubLive／clubSeen。
// 不開瀏覽器、不連網：棋社模組整支放進 vm 跑（畫面只收 innerHTML、計時器和 fetch 是假的）；net.js 用 net-harness 的假 MQTT 開真的簽名局。
// 每個情境先用正本跑要過，再把那一行改壞，同一個情境要紅；改壞時印出改了什麼。
// 用法：node --test xiangqi-lab/tools/test-club-ui-1223.js
"use strict";
const { assert, test, fs, path, vm, phone, world, startGame, move, NET_SRC, ROOT } = require("./net-harness.js");
const { webcrypto } = require("node:crypto");
const M = path.join(__dirname, "..", "..", "xiangqi-db", "m"), rd = f => fs.readFileSync(path.join(M, f), "utf8"), SRC = rd("07clb-club.js");
const CID = "AAAAAAAAA1", ME = "MEMBERSELF01", BOB = "MEMBERBOB001", PK = "K".repeat(87), LOSTID = "nosuchgame77";
const META = { rules: 1, names: [{ code: "zhulin", zh: "竹林棋社", en: "Bamboo Grove Club" }], seals: [{ code: "yun", zh: "雲", en: "Cloud" }], aliases: [{ code: "qike", zh: "棋客", en: "Player" }], notes: [{ code: "none", zh: "推薦這一盤", en: "A good one" }], books: ["juzhongmi"], official: { zh: "千秋雅集", en: "Qianqiu Gathering" } };
const CLUB = { cid: CID, no: 1028, kind: "player", name: "zhulin", seal: "yun", state: "ok", count: 2 };
const ROOM = (o = {}) => ({ club: CLUB, role: "member", mid: ME, members: [{ mid: ME, alias: "qike", n: 1, at: 1 }, { mid: BOB, alias: "qike", n: 77, at: 1, owner: true }], posts: [], live: [], ...o });
const LIVE = { mid: BOB, gid: "game1234", rid: "r1", seat: "r", pk: PK };

/* 一支手機：api(路徑, 方法) 回 [狀態, 本文] 或丟例外 */
function app(src, o = {}) {
  const W = { reqs: [], toasts: [], timers: [], now: 1e12, kid: false, seen: null, dbItem: null, acct: { session: "S" }, store: new Map(), doc: {}, aborted: 0, watched: [], modals: [],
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
    esc: s => String(s == null ? "" : s).replace(/[&<>"]/g, c => "&#" + c.charCodeAt(0) + ";"), setTop() { }, setTabs() { }, vibrate() { }, toast: t => W.toasts.push(t), sheet() { }, closeSheet() { }, modal: (h, b) => { W.modals.push(h); W.btns = b }, route() { W.routed = 1 }, lbsParentOffPage: () => { W.parent = 1; return {} },
    api: async p => { if (/items/.test(p)) return { items: [{ id: "jzm-1", title: "棄馬十三著" }] }; if (W.dbItem) return W.dbItem; throw new Error("找不到 " + p) }, Lobby: () => ({}),
    XQNet: { clubSeen: async l => typeof W.seen === "function" ? W.seen(l) : W.seen, playing: () => false, gid: () => "", game: () => W.game || null, on() { }, watch: g => W.watched.push(g) },
    netLeaveAsk: (k, go) => { W.leaveAsk = k; W.leaveGo = go; if (!W.game) go() }, netMyGame: g => !!W.game && W.game.gid === g,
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
  async metaOff(src) {   /* 功能沒開：沒有入口、沒有提示；整次開 App 只問一次，一天內重開 App 也不再問 */
    const off = () => [404, { error: "not_found" }], W = app(src, { api: off }); for (let i = 0; i < 5; i++) { await W.lobby(); W.now += 36e5 }
    assert.equal(W.door.length, 0, "不能有入口"); assert.deepEqual(W.toasts, []); assert.equal(W.gets("meta"), 1, "meta 每次開 App 最多問一次");
    const again = o => app(src, { api: off, store: new Map([...W.store].map(([k, v]) => [k, structuredClone(v)])), ...o });
    const R = again({ now: 1e12 + 20 * 36e5 }); await R.lobby(); R.run("clbGameBtn({isConnected:true},'r')"); await R.settle(); assert.deepEqual(R.reqs, [], "一天內重開 App，問過沒開就不再問");
    await R.open("#/club", []); assert.deepEqual(R.reqs, ["GET meta"], "玩家自己打開棋社頁要真的問"); assert.match(R.root.innerHTML, /棋社還沒開門/);
    const T = again({ now: 1e12 + 25 * 36e5, api: undefined }); T.api = app(src).api; await T.lobby(); assert.equal(T.gets("meta"), 1, "滿一天要再問"); assert.equal(T.door.length, 1, "開了就出現入口");
    const N = again({ now: 1e12 + 36e5 }); N.ctx.XQ_BUILD = "web-new"; await N.lobby(); assert.equal(N.gets("meta"), 1, "換了版本要再問");
    const B = again({ now: 1e12 - 36e5 }); await B.lobby(); assert.equal(B.gets("meta"), 1, "手機時間往回調，不能一直不問");
    const D = app(src, { api: () => null }); await D.lobby(); await D.lobby(); assert.equal(D.door.length, 0); assert.deepEqual(D.toasts, []); assert.equal(D.gets("meta"), 1);
    const D2 = app(src, { store: D.store }); await D2.lobby(); assert.equal(D2.door.length, 1, "連不上不算沒開，下次開 App 照常問");
    const G = app(src); await G.lobby(); await G.lobby(); assert.equal(G.door.length, 2, "功能開著，每次進大廳都有入口"); assert.equal(G.gets("meta"), 1);
  },
  async removed(src) {   /* 被移除：名單當場丟掉，畫面換成說明 */
    const W = app(src); await W.club(); assert.match(W.root.innerHTML, /棋客・77/);
    const ok = W.api; W.api = p => p.startsWith("c/" + CID) ? [403, { error: "not_member" }] : ok(p); W.now += 2e5; const t = W.poll()[0]; assert.ok(t); W.timers = W.timers.filter(x => x !== t); t.f(); await W.settle();
    assert.equal(W.run("CLB.c." + CID), undefined, "快取名單要清掉"); assert.ok(!/棋客・77/.test(W.root.innerHTML)); assert.match(W.root.innerHTML, /你已經不在這間棋社/); assert.equal(W.poll().length, 0);
    assert.ok(![...W.store.values()].some(v => JSON.stringify(v || "").includes(BOB)), "名單不能存進手機");
  },
  async codes(src) {   /* 找不到的代號：整列不畫，也不出現在任何地方 */
    const posts = [["juzhongmi", "jzm-1", "PIDPIDPID001"], ["juzhongmi", LOSTID, "PIDPIDPID002"], ["gmgames", LOSTID, "PIDPIDPID003"], ["badbook" + LOSTID, "x", "PIDPIDPID004"], ["juzhongmi", "<img src=x>", "PIDPIDPID005"]].map(x => ({ pid: x[2], mid: BOB, book: x[0], game: x[1], note: "nope" + LOSTID, at: 1 }));
    const W = app(src); const ok = W.api; W.api = p => p.startsWith("c/" + CID) ? [200, ROOM({ posts, live: [{ ...LIVE, gid: LOSTID, until: 9e15 }, { ...LIVE, mid: '"><b>' + LOSTID, until: 9e15 }] })] : ok(p);
    await W.club(); await W.settle(); assert.match(W.root.innerHTML, /橘中秘・棄馬十三著/); assert.ok(!W.root.innerHTML.includes(LOSTID), "代號不能進畫面、標題或屬性"); assert.ok(!W.root.innerHTML.includes("img src"));
    assert.equal(W.root.innerHTML.split('data-cl="post:').length - 1, 2, "找得到的一盤＋大師對局一盤");
    W.run("CLB_ACT.post('PIDPIDPID003',CLB.page,null)"); await W.settle(); assert.equal(W.toasts.length, 1); assert.ok(!W.toasts[0].includes(LOSTID), "錯誤訊息也不能帶代號"); assert.ok(!W.ctx.location.hash.includes(LOSTID)); assert.ok(!W.root.innerHTML.includes("PIDPIDPID003"));
    /* 顯示過、再按觀戰時對局已經找不到：提示和畫面也不能帶對局代號 */
    const V = app(src, { seen: l => ({ gid: l.gid, rid: l.rid, seat: l.seat, n: 3 }) }); const vk = V.api; V.api = p => p.startsWith("c/" + CID) ? [200, ROOM({ live: [{ ...LIVE, gid: LOSTID, rid: "r" + LOSTID, until: 9e15 }] })] : vk(p); await V.club(); assert.match(V.root.innerHTML, /在下/); assert.ok(!V.root.innerHTML.includes(LOSTID));
    V.seen = null; V.run(`CLB_ACT.watch("${BOB}",CLB.page,null)`); await V.settle(); assert.equal(V.toasts.length, 1); assert.ok(!V.toasts[0].includes(LOSTID)); assert.ok(!V.root.innerHTML.includes(LOSTID) && !/在下/.test(V.root.innerHTML)); assert.deepEqual(V.watched, []); assert.ok(!V.ctx.location.hash.includes(LOSTID));
    assert.ok(!W.run(`clbErr({st:400,j:{error:"${LOSTID}"}})`).includes(LOSTID));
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
  async lock(src) {   /* 沒開過棋社也鎖得住；功能沒開、還不知道有沒有開，就不送 */
    const W = app(src); await W.lobby(); W.run("clbKidLockSend()"); await W.settle(); assert.deepEqual(W.reqs, ["GET meta", "PUT me"], "問過、開著，要送");
    const S = app(src, { store: W.store }); S.run("clbKidLockSend()"); await S.settle(); assert.deepEqual(S.reqs, ["PUT me"], "以前問到是開的，這次還沒進大廳也要送");
    const N = app(src); N.run("clbKidLockSend()"); await N.settle(); assert.deepEqual(N.reqs, [], "從來沒問過 meta，一個請求都不送");
    const O = app(src, { api: () => [404, { error: "not_found" }] }); await O.lobby(); O.run("clbKidLockSend()"); await O.settle(); assert.deepEqual(O.reqs, ["GET meta"]);
  },
  async leaveAsk(src) {   /* 自己有一盤沒下完就按觀戰：走大廳同一個確認（會判離開、算輸），沒按確定不能走 */
    const see = l => ({ gid: l.gid, rid: l.rid, seat: l.seat, n: 3 }), W = app(src, { seen: see, game: { gid: "mygame99" } }); await W.club(); W.run(`CLB_ACT.watch("${BOB}",CLB.page,null)`); await W.settle();
    assert.equal(W.leaveAsk, "watch"); assert.deepEqual(W.watched, [], "還沒按確定，不能離開自己那盤"); W.leaveGo(); assert.deepEqual(W.watched, [LIVE.gid]); assert.equal(W.ctx.location.hash, "#/pvp");
    const M = app(src, { seen: see, game: { gid: LIVE.gid } }); await M.club(); M.run(`CLB_ACT.watch("${BOB}",CLB.page,null)`); await M.settle(); assert.equal(M.leaveAsk, undefined); assert.deepEqual(M.watched, [], "就是自己這盤：回去下，不能變成觀戰"); assert.equal(M.ctx.location.hash, "#/pvp");
  },
  async tell(src) {   /* 按「給社員看」會露出雙方名字：按之前、介紹、規範、加入前、自己的稱號卡都要說；不寫做不到的事 */
    const W = app(src, { game: { gid: "mygame99", id: "r1" } }); await W.lobby(); let el = null; W.ctx.document.createElement = () => el = { querySelectorAll: () => [], isConnected: true }; W.run("clbGameBtn({isConnected:true,append(){}},'r')"); await W.settle();
    assert.match(el.innerHTML, /社員會看到這盤雙方的名字/); assert.ok(el.innerHTML.indexOf("雙方的名字") < el.innerHTML.indexOf("data-sh=\"on:"), "要寫在按鈕前面");
    const I = app(src, { acct: null }); await I.open("#/club", []); assert.match(I.root.innerHTML, /會看到那一盤雙方在大廳的名字/); assert.ok(!/收藏/.test(I.root.innerHTML), "沒有收藏這個功能");
    const R = app(src); await R.open("#/club/rules", ["rules"]); assert.match(R.root.innerHTML, /可能因此知道哪個稱號是你/); assert.ok(!/棋社會被停用/.test(R.root.innerHTML)); assert.match(R.root.innerHTML, /帳號可能被停用棋社 1～365 天，對弈和存檔照常/, "後端做得到停用帳號，要先說");
    for (const w of [/使用次數/, /停用紀錄留到期滿（1～365 天）/, /管理紀錄留 180 天/, /檢舉紀錄留 180 天/, /稱號、編號和對局代號會留到期滿/, /最多 30 天），對局代號還對得到那盤雙方的名字/]) assert.match(R.root.innerHTML, w); assert.ok(!/拿掉你的身分|without your identity/.test(src), "檢舉紀錄不能說完全認不出來");
    assert.ok(!/認不出是同一個人|can't link them/.test(src));
  },
  async official(src) {   /* 官方社：平常離開要等 1 天；停權中離開不寫 */
    for (const [state, wait] of [["ok", true], ["frozen", false]]) { const W = app(src), k = W.api; W.api = p => p.startsWith("c/" + CID) ? [200, ROOM({ club: { ...CLUB, kind: "official", state } })] : k(p); await W.club(); W.run("CLB_ACT.leave('',CLB.page)"); assert.equal(/要等 1 天/.test(W.modals[0]), wait, state) }
  },
  async claim(src) {   /* 搶接任輸了：說有人先接了，重讀社頁，按鈕消失 */
    const W = app(src), k = W.api; let room = ROOM({ club: { ...CLUB, state: "orphan", orphanUntil: 2e12 }, offer: { mid: ME, exp: 2e12 } }); W.api = (p, m) => m === "POST" ? [409, { error: "no_offer" }] : p.startsWith("c/" + CID) ? [200, room] : k(p); await W.club();
    assert.match(W.root.innerHTML, /我來當社長/); assert.ok(!/data-cl="accept"/.test(W.root.innerHTML), "等接任時舊的移交接不了，不給按鈕"); assert.match(W.root.innerHTML, /data-cl="howpost"/, "等接任時一樣能推薦");
    room = ROOM(); W.run("clbOwn(CLB.page,'claim')"); await W.settle(); assert.deepEqual(W.toasts, ["已經有人先接任社長了"]); assert.ok(!/我來當社長/.test(W.root.innerHTML), "按鈕要消失");
  },
  async full(src) {   /* 按加入時剛好滿了：人數、按鈕跟著更新 */
    const W = app(src), k = W.api; W.api = p => p === "peek" ? [200, { ...CLUB, count: 29, full: false }] : p === "join" ? [409, { error: "club_full" }] : k(p); await W.open("#/club/join", ["join"]);
    W.run("CLB.page.code='abcd efgh';CLB_ACT.peek('',CLB.page,null)"); await W.settle(); assert.match(W.root.innerHTML, /29／30 人/); W.run("CLB_ACT.join('',CLB.page,null)"); await W.settle(); assert.match(W.root.innerHTML, /30／30 人/); assert.ok(!/data-cl="join"/.test(W.root.innerHTML)); assert.match(W.root.innerHTML, /data-cl="official"/, "說可以去千秋雅集，就要有按鈕");
  },
  async code(src) {   /* 邀請碼：全形轉半形；不收的字說是哪幾個，不送出去 */
    const W = app(src); await W.open("#/club/join", ["join"]); const c = x => JSON.parse(W.run(`JSON.stringify(clbCode(${JSON.stringify(x)}))`));
    assert.deepEqual(c("ａｂｃｄ－ＥＦＧ２"), { code: "ABCDEFG2", err: "" }); assert.deepEqual(c(" abcd—efgh "), { code: "ABCDEFGH", err: "" }); assert.match(c("ABCDEF0L").err, /不會有 0、L/); assert.match(c("ABCDEFG中").err, /只有英文字母和數字/); assert.match(c("ABC").err, /現在有 3 個/); assert.match(c("").err, /請先輸入/);
    const n = W.reqs.length; W.run("CLB.page.code='ABCDEF0L';CLB_ACT.peek('',CLB.page,null)"); await W.settle(); assert.equal(W.reqs.length, n, "一定錯的不送，免得扣掉猜錯次數"); assert.match(W.root.innerHTML, /role="alert">邀請碼不會有 0、L/); assert.match(W.root.innerHTML, /value="ABCDEF0L"/, "打過的字要留著");
    const abc = /const ABC = "([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, "xq-account", "club.js"), "utf8")); assert.ok(abc && W.run("CLB_ABC") === abc[1], "字集要跟後端一樣");
  },
  async note(src) {   /* 讀取失敗：離開再回來提示還在；滿 1 分鐘再打開就先讀一次；讀到了提示才消失 */
    const W = app(src); await W.club(); const k = W.api; W.api = p => p.startsWith("c/" + CID) ? [503, { error: "club_down" }] : k(p); const t = W.poll()[0]; W.timers = []; W.now = t.at; t.f(); await W.settle(); assert.match(W.root.innerHTML, /棋社暫時連不上/); assert.match(W.root.innerHTML, /data-cl="again"/);
    W.scr.stop(); const n = W.reqs.length; W.now += 5000; await W.club(); assert.match(W.root.innerHTML, /棋社暫時連不上/, "回來提示還在"); assert.equal(W.reqs.length, n, "剛失敗，不馬上又讀");
    W.scr.stop(); W.now += 60000; W.api = k; await W.club(); assert.equal(W.reqs.length, n + 1, "滿 1 分鐘，再打開先讀一次"); assert.ok(!/棋社暫時連不上/.test(W.root.innerHTML));
  },
  async banned(src) {   /* 帳號被停用棋社：整頁說明、清快取、不輪詢、不給「給社員看」；期滿問一次就恢復 */
    const until = 1e12 + 2 * 36e5, no = [403, { error: "club_banned", until }], held = [200, { rules: 1, agreed: true, kid: false, clubs: [], offers: [], banned: { until } }], txt = /這個帳號暫停使用棋社，到 2001\/9\/9 11:46 恢復。對弈、存檔和其他功能照常。/;
    const W = app(src, { game: { gid: "mygame99", id: "r1" } }), k = W.api; await W.club(); assert.match(W.root.innerHTML, /棋客・77/); assert.equal(W.run("clbTopBtn('r',()=>{}).length"), 1); W.store.set("clbLive", { cid: CID, mid: ME, gid: "mygame99", rid: "r1", at: 1 });
    W.api = p => p === "meta" ? k(p) : p === "me" ? held : no; const t = W.poll()[0]; W.timers = []; W.now = t.at; t.f(); await W.settle();
    assert.match(W.root.innerHTML, txt, "整頁說明，日期用臺灣時間"); assert.ok(!/棋客・77|客簿|書架|data-cl="(?:join|official|create|again|retry|leave)/.test(W.root.innerHTML)); assert.equal(W.run("Object.keys(CLB.c).length"), 0, "名單要清掉"); assert.ok(!W.store.get("clbLive"), "掛盤記錄要清掉"); assert.equal(W.run("clbTopBtn('r',()=>{}).length"), 0, "不顯示「給社員看」");
    const n = W.reqs.length; for (let i = 0; i < 6; i++) { W.now += 9e5; W.doc.pointerdown(); await W.settle() } assert.equal(W.reqs.length, n, "停用中不輪詢、不重試"); assert.ok(W.poll().length <= 1);
    W.api = k; W.now = until + 1000; const w = W.poll()[0]; assert.ok(w && w.at >= until, "期滿才問"); W.timers = []; w.f(); await W.settle(); assert.match(W.root.innerHTML, /棋客・77/, "期滿恢復"); assert.equal(W.gets("me"), 2); assert.equal(W.run("clbTopBtn('r',()=>{}).length"), 1);
    /* 一打開就是停用：每一頁都只有說明；手機時間快了也不會一直問；兒童鎖先顯示 */
    for (const [h, p] of [["#/club", []], ["#/club/new", ["new"]], ["#/club/join", ["join"]], ["#/club/rules", ["rules"]], ["#/club/" + CID, [CID]]]) { const O = app(src); O.api = p => p === "me" ? held : k(p); await O.open(h, p); assert.match(O.root.innerHTML, txt, h); assert.deepEqual(O.reqs, ["GET meta", "GET me"], h) }
    const H = app(src); await H.club(); H.scr.stop(); H.now += 2e5; H.api = p => p === "me" ? held : k(p); await H.open("#/club", []); assert.match(H.root.innerHTML, txt); assert.equal(H.run("Object.keys(CLB.c).length"), 0, "GET me 說停用，讀過的名單也要清掉");
    const F = app(src, { now: until + 9e6 }); F.api = p => p === "me" ? held : k(p); await F.open("#/club", []); assert.match(F.root.innerHTML, txt); assert.ok(F.poll()[0].ms >= 60000, "手機時間快了，最快 1 分鐘問一次");
    const Y = app(src); Y.api = p => p === "me" ? [200, { ...held[1], kid: true }] : k(p); await Y.open("#/club", []); assert.match(Y.root.innerHTML, /這個帳號鎖著棋社/, "兒童鎖先顯示");
    /* 做動作時才知道被停用；登出就忘掉 */
    const A = app(src); await A.open("#/club/join", ["join"]); A.api = p => p === "me" ? held : no; A.run("CLB_ACT.official('',CLB.page,null)"); await A.settle(); assert.match(A.root.innerHTML, txt); A.acct = { session: "T" }; A.run("clbSync()"); assert.equal(A.run("clbHeld()"), false, "換帳號不能沿用");
    assert.match(app(src).run('i18nLang=()=>"en",clbErr({st:403,j:{error:"club_banned",until:1e12+72e5}})'), /^Clubs are paused for this account until 2001-09-09 11:46 \(Taiwan time\)\. Playing, saves and everything else still work\.$/);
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

const names = { wrongKey: "公鑰或驗簽不符的掛盤完全不顯示", kid: "兒童模式：零請求、沒有入口、清名單", metaOff: "meta 404 或連不上：沒有入口、不報錯、每次開 App 只問一次", removed: "被移除：立即清掉快取名單", codes: "找不到的薦譜與掛盤代號不進畫面、不進錯誤訊息", same: "沒變時沿用手上的名單、連續 5 次改 120 秒", idle: "10 分鐘沒碰、正在下棋就停", frozen: "停權：清名單、說清楚", lock: "家長鎖：知道功能開著才送；沒開、從來沒問過都不送", banned: "帳號被停用棋社：整頁說明、不輪詢、期滿恢復", leaveAsk: "有一盤沒下完按觀戰：先問、說會算輸", tell: "給社員看會露出名字：每個地方都說清楚", official: "官方社停權離開不寫要等 1 天", claim: "搶接任輸了：說清楚、按鈕消失", full: "加入時剛好滿員：人數和按鈕更新", code: "邀請碼：全形轉半形、不收的字說明白", note: "讀取失敗的提示：回來還在、滿 1 分鐘重讀", words: "新錯誤的白話、功能剛關掉就收入口", poll: "社頁更新：看得見才讀、錯開、失敗拉長、離開就停", down: "503 顯示「棋社暫時連不上」，不影響登入" };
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
  ["lock", "沒開過棋社就不上鎖", 'clbOff()||!(CLB.meta||(store.get("clbOn",null)||{}).on))return;', "clbOff()||!CLB.me)return;"],
  ["lock", "沒問過也送", 'clbOff()||!(CLB.meta||(store.get("clbOn",null)||{}).on))return;', "clbOff()||CLB.metaSt===404)return;"],
  ["metaOff", "重開 App 又問", "if(!page&&!CLB.metaAsked&&clbOffToday())return Promise.resolve(null);", ""],
  ["metaOff", "記住沒開以後永遠不問", "return d>=0&&d<CLB_OFF_MS", "return true"],
  ["metaOff", "連不上也記成沒開", "CLB.metaSt=r.st;if(r.st===404)clbOnSet(false);", "CLB.metaSt=r.st;if(r.st!==200)clbOnSet(false);"],
  ["banned", "被停用沒清名單", 'if(!pub&&r.status===403&&j.error==="club_banned")clbHoldSet(j.until);', ""],
  ["banned", "GET me 的停用沒看", "if(r.st===200&&r.j.banned){", "if(0){"],
  ["banned", "停用畫成空的棋社首頁", "if(r.j.banned){clbHold(P);return false}", ""],
  ["banned", "停用中一直問", "Math.max(+CLB.me.banned.until+1000,CLB.meAt+CLB_POLL)", "CLB.meAt+CLB_POLL"],
  ["banned", "期滿不恢復", "if(w<864e5)P.tm=setTimeout(()=>{P.tm=0;clbHoldWait(P)},w)", ""],
  ["leaveAsk", "不問就離開自己那盤", 'netLeaveAsk("watch",go)', "go()"],
  ["leaveAsk", "把自己這盤變成觀戰", 'if(netMyGame(l.gid)){location.hash="#/pvp";return}', ""],
  ["tell", "按之前沒說會看到名字", "社員會看到這盤雙方的名字，也能觀戰。", "社員能觀戰。"],
  ["tell", "資料說明漏了停用與管理紀錄", "停用紀錄留到期滿（1～365 天）。管理紀錄留 180 天。", ""],
  ["official", "停權離開還寫等 1 天", '&&CLB.c[P.cid].d.club.state!=="frozen")?', ")?"],
  ["claim", "搶輸了不重讀", 'toast(k==="claim"?clbT("已經有人先接任社長了","Someone else has already become the owner"):clbErr(r));CLB.me=null;delete CLB.c[P.cid];if(P.alive)clbPull(P,true);return}', 'return clbSay(P,r)}'],
  ["claim", "接不了的移交還給按鈕", "${ok&&d.offer&&d.offer.mid===d.mid?", "${d.offer&&d.offer.mid===d.mid?"],
  ["full", "滿員不更新預覽", "{full:true,count:30});clbPaint(P)}", "{});}"],
  ["code", "全形不轉", '.normalize("NFKC")', ""],
  ["code", "一定錯的也送出去", "if(q.err){P.codeErr=q.err;return clbPaint(P)}", ""],
  ["note", "離開就忘了失敗", "q.note=clbErr(r);clbClub(P);clbNext(P)}", "q.note=clbErr(r);clbClub(P);q.note='';clbNext(P)}"],
  ["note", "回來要等滿 5 分鐘", "&&!(first&&o.fail&&Date.now()-o.at>=CLB_POLL)", ""],
  ["words", "關掉後入口還在", "CLB.meta=null;CLB.metaSt=404;clbOnSet(false);clbDoorOff()", ""],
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
test("觀戰：大廳名單、觀戰頁、棋社三處都先說會算輸；觀戰下完的視窗能回棋社", () => {
  for (const f of ["02-shell.js", "11-watch.js", "07clb-club.js"]) { assert.ok(rd(f).includes('netLeaveAsk("watch",'), f + " 要先問"); assert.ok(!/if\(XQNet\.playing\(\)[^;]*\)(?:confirmBox|clbAsk)\(/.test(rd(f)), f + " 有自己寫的離開確認"); assert.ok(!rd(f).includes("去觀戰會離開它"), f + " 還留著沒說會算輸的舊句子") }
  assert.match(rd("07i18n.js"), /"你有一盤進行中的對局，去觀戰會判你離開對局、算輸，確定？":"[^"]*you lose/); const s = rd("09b-preload.js"), i = s.indexOf('clbT("回棋社"'); assert.ok(i > 0 && s.lastIndexOf('seat==="w"){shownResult=st.id', i) > i - 1200, "回棋社要在觀戰下完的視窗裡"); assert.match(s.slice(i, i + 90), /XQNet\.leave\(\);goUp\(to\)/);
});
test("換手機的加密存檔：匯出時就不帶棋社的兩個鍵，新手機收到也丟；雲端存檔照 XF_DROP", () => {
  const S = rd("05b-save.js"), line = /const dump=XQSave\.dump\(\);.*XF4_USED.*$/m.exec(S)[0], all = { xq_me: "{}", m_clbLive: "x", m_clbOn: "x", m_acct: "x", m_keep: "1" };
  const out = l => JSON.parse(vm.runInNewContext("(()=>{const XF4_USED='u',XF4_ACKQ='q',XQSave={dump:()=>(" + JSON.stringify(all) + ")};" + l + "\nreturn JSON.stringify(dump)})()"));
  assert.deepEqual(out(line), { xq_me: "{}", m_keep: "1" });
  for (const k of ["m_clbLive", "m_clbOn"]) { const a = `delete dump.${k};`; assert.equal(line.split(a).length, 2); const b = line.replace(a, ""); assert.ok(k in out(b)); console.log(`改壞「匯出還帶 ${k}」：拿掉 ${a}　結果：紅，存檔裡有 ${k}`) }
  assert.deepEqual([...app(SRC).ctx.XF_DROP], ["m_clbLive", "m_clbOn"]); assert.match(rd("07m6-acct.js"), /XF_DROP\.forEach\(k=>\{delete d\[k\]\}\)/);
});
test("文字：畫面字級都不小於 12px；沒有聊天、自由輸入只有邀請碼一格", () => {
  for (const m of SRC.matchAll(/font(?:-size)?:[^;}"]*?([\d.]+)px/g)) assert.ok(+m[1] >= 12, m[0]);
  assert.equal((SRC.match(/<input/g) || []).length, 1); assert.ok(!/<textarea/.test(SRC));
});
