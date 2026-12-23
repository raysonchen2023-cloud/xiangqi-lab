// 12/23 W520 棋社第一階段：帳號 Worker 的 /v1/club/*（tools/xq-account/club.js、migrations/0001_club.sql）。
// 不連網、不用 wrangler：D1 用 node 內建 sqlite 真的建表、真的跑每一句 SQL（batch＝一筆交易、外鍵開著、參數個數不對就丟錯，跟 D1 一樣），
// R2 用記憶體版，登入走真的 /v1/login（自己產 RSA 金鑰簽 id_token），掛盤簽名用跟 net.js 一樣的 ECDSA P-256。
// 用法：node --test xiangqi-lab/tools/test-club-api-1223.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const { pathToFileURL } = require("url"), { DatabaseSync } = require("node:sqlite");
const DIR = path.join(__dirname, "xq-account"), SITE = path.join(__dirname, "..", "site");
const rd = f => fs.readFileSync(path.join(DIR, f), "utf8");
const SCHEMA = fs.readdirSync(path.join(DIR, "migrations")).filter(f => f.endsWith(".sql")).sort().map(f => rd("migrations/" + f)).join("\n"), CLUB = rd("club.js");
const load = async (dir = DIR) => ({ w: await import(pathToFileURL(path.join(dir, "worker.js")).href), c: await import(pathToFileURL(path.join(dir, "club.js")).href) });
const b64u = b => Buffer.from(b).toString("base64url"), sha = s => crypto.createHash("sha256").update(s).digest("hex");
const T0 = Date.UTC(2026, 11, 23, 3, 0, 0), MIN = 60000, DAY = 864e5, PEPPER = "p".repeat(40);

/* D1 的樣子：prepare().bind().first()/all()/run()、batch() 一次一筆交易 */
function d1() {
  const db = new DatabaseSync(":memory:"); db.exec(SCHEMA);
  const S = { db, down: false, hang: false, log: [] };
  const stmt = (sql, v = []) => {
    const need = Math.max(0, ...[...sql.matchAll(/\?(\d+)/g)].map(m => +m[1]));
    const go = () => {
      if (S.down) throw new Error("D1_ERROR: down");
      if (v.length !== need) throw new Error("D1_ERROR: Wrong number of parameter bindings " + v.length + "/" + need + "：" + sql);
      for (const x of v) if (x === undefined) throw new Error("D1_TYPE_ERROR: undefined");
      S.log.push(sql); return db.prepare(sql).all(...v).map(r => ({ ...r }));
    };
    const wait = async f => { if (S.hang) await new Promise(() => {}); return f(); };
    return { go, bind: (...a) => stmt(sql, a), first: () => wait(() => go()[0] ?? null), all: () => wait(() => ({ results: go() })), run: () => wait(() => ({ results: go() })) };
  };
  S.prepare = sql => stmt(sql);
  S.batch = async list => { if (S.hang) await new Promise(() => {}); db.exec("BEGIN"); try { const r = list.map(s => ({ results: s.go() })); db.exec("COMMIT"); return r; } catch (e) { db.exec("ROLLBACK"); throw e; } };
  S.rows = (sql, ...v) => db.prepare(sql).all(...v).map(r => ({ ...r }));
  S.dump = () => S.rows("SELECT name FROM sqlite_master WHERE type='table' AND name LIKE 'club%'").map(t => t.name + JSON.stringify(S.rows("SELECT * FROM " + t.name))).join("\n");
  return S;
}
function memR2() {
  const m = new Map(); let n = 0;
  return { m,
    async get(k) { const v = m.get(k); return v ? { etag: v.etag, httpEtag: '"' + v.etag + '"', async json() { return JSON.parse(v.body); } } : null; },
    async put(k, body) { m.set(k, { body: String(body), etag: "e" + (++n) }); return { key: k }; },
    async delete(ks) { for (const k of [].concat(ks)) m.delete(k); },
    async list({ prefix }) { return { objects: [...m.keys()].filter(k => k.startsWith(prefix)).map(key => ({ key })) }; } };
}
const RSA = crypto.generateKeyPairSync("rsa", { modulusLength: 2048 }), NONCE = "0123456789abcdef0123456789abcdef";
function idToken(sub, t) {
  const h = b64u(JSON.stringify({ alg: "RS256", kid: "k1" })), p = b64u(JSON.stringify({ iss: "https://accounts.google.com", aud: "gweb", sub, iat: t / 1000, exp: t / 1000 + 600, nonce: sha(NONCE), email: "SECRET-MAIL-" + sub }));
  return h + "." + p + "." + b64u(crypto.sign("sha256", Buffer.from(h + "." + p), RSA.privateKey));
}
/* 一個測試世界：L＝載入的程式（正本或改壞的副本） */
async function world(L, over = {}) {
  L = L || await load(); L.w.__test.reset();
  let t = T0, ip = 0;
  const env = { SAVES: memR2(), CLUB_DB: d1(), CLUB_ON: "1", CLUB_WAIT_MS: 50, SESSION_SECRET: "s".repeat(40), UID_PEPPER: PEPPER, GOOGLE_AUDS: "gweb", ALLOW_ORIGINS: "https://localhost", NOW: () => t,
    FETCH: async () => new Response(JSON.stringify({ keys: [{ ...RSA.publicKey.export({ format: "jwk" }), kid: "k1" }] })), ...over };
  const W = { L, env, db: env.CLUB_DB, out: [], tick(ms) { t += ms; }, now: () => t,
    async call(who, method, p, body) {
      const init = { method, headers: { "CF-Connecting-IP": "9.9." + (ip >> 8) + "." + (ip++ & 255), ...(who ? { Authorization: "Bearer " + who.s } : {}) } };
      if (body !== undefined) init.body = JSON.stringify(body);
      const r = await L.w.default.fetch(new Request("https://x.example" + p, init), env), txt = await r.text();
      if (p !== "/v1/login") W.out.push(txt);
      return { status: r.status, j: JSON.parse(txt) };
    },
    async login(sub) { const r = await W.call(null, "POST", "/v1/login", { provider: "google", id_token: idToken(sub, t), nonce: NONCE, platform: "web" }); assert.equal(r.status, 200, JSON.stringify(r.j)); return { sub, s: r.j.session, uid: r.j.uid }; },
    async user(sub) { const u = await W.login(sub); assert.equal((await W.call(u, "PUT", "/v1/club/me", { rules: 1, kid: false })).status, 200); return u; },
    c: (u, method, p, body) => { L.w.__test.reset(); return W.call(u, method, "/v1/club/" + p, body); },   /* 每分鐘次數另外測，這裡先歸零 */
    async club(u, name = "zhulin") { const r = await W.c(u, "POST", "create", { name, seal: "yun", alias: "qike" }); assert.equal(r.status, 200, JSON.stringify(r.j)); return r.j.cid; },
    async invite(u, cid) { const r = await W.c(u, "POST", `c/${cid}/invite`); assert.equal(r.status, 200, JSON.stringify(r.j)); return r.j.code; },
    async join(u, code) { return W.c(u, "POST", "join", { code }); },
    async sweep() { await L.w.default.scheduled({}, env); } };
  return W;
}
const is = (r, status, error, why) => { assert.equal(r.status, status, (why || "") + " " + JSON.stringify(r.j)); if (error) assert.equal(r.j.error, error, why); return r.j; };
/* 直接塞滿：n 個別人的社員列（照真的欄位） */
const fill = (W, cid, n, tag = "f") => { for (let i = 0; i < n; i++) W.db.db.prepare("INSERT INTO club_member(cid,acct,mid,alias,n,at) VALUES(?,?,?,0,?,?)").run(cid, "fill:" + tag + i, (tag.toUpperCase() + "AAAAAAAAAAAA").slice(0, 9) + String(100 + i), 100 + i, T0); };
const heads = (W, cid) => W.db.rows("SELECT COUNT(*) AS n FROM club_member WHERE cid=?", cid)[0].n;
const newGid = (t, r = "0k3f9a2z") => r + t.toString(36), GID = newGid(T0);   /* net.js 的 newGid() 那種寫法 */
/* 手機的對局金鑰（net.js：raw 65 位元組 base64url 公鑰、r||s 簽名） */
function phone() {
  const k = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" }), j = k.publicKey.export({ format: "jwk" });
  const pk = b64u(Buffer.concat([Buffer.from([4]), Buffer.from(j.x, "base64url"), Buffer.from(j.y, "base64url")]));
  return { pk, sign: msg => b64u(crypto.sign("sha256", Buffer.from(msg), { key: k.privateKey, dsaEncoding: "ieee-p1363" })) };
}
const liveBody = (ph, W, cid, mid, o = {}) => { const x = { gid: GID, rid: "2026-12-23T03-00-00", seat: "r", ts: W.now(), ...o }; return { ...x, pk: ph.pk, sig: ph.sign(["xq-club-live1", cid, mid, x.gid, x.rid, x.seat, x.ts].join("|")) }; };

const jump = async (W, ms, ...us) => { W.tick(ms); for (const u of us) u.s = (await W.login(u.sub)).s; };   /* 跳很多天要重新登入（工作階段 30 天） */
const acctOf = (W, u) => W.L.c.acctKey(W.env, u.uid, JSON.parse(W.env.SAVES.m.get("a/" + u.uid + ".json").body).gen);

/* ---------- 開關與原功能 ---------- */
test("開關關著（沒設、0、有綁 D1 也一樣）：/v1/club/* 跟不存在一樣回 404，一句 SQL 都不跑；wrangler.toml 開關還是關、D1／每小時清理／次數限制都綁好", async () => {
  for (const over of [{ CLUB_ON: undefined }, { CLUB_ON: "0" }, { CLUB_ON: "true" }]) {
    const W = await world(null, over), u = await W.login("a");
    for (const p of ["meta", "me", "c/AAAAAAAAAA"]) assert.deepEqual((await W.c(u, "GET", p)), { status: 404, j: { error: "not_found" } });
    assert.equal(W.db.log.length, 0);
  }
  const toml = rd("wrangler.toml");
  /* 12/23 開發者授權「建 D1 並部署，開關先關」：開關要開發者再點頭才能改 "1"；綁定缺一段都不能部署（沒 D1 刪帳號清不到棋社、沒排程過期資料不會刪、沒次數限制只剩各執行個體自己數） */
  const need = [["開關只有一行、是關的", t => /^CLUB_ON = "0"$/m.test(t) && t.match(/^\s*CLUB_ON\s*=/gm).length === 1],
    ["D1", t => /^\[\[d1_databases\]\]\nbinding = "CLUB_DB"\ndatabase_name = "xq-club"\ndatabase_id = "160c8cf8-0a6e-4a5e-bb26-50288e59bd11"\nmigrations_dir = "migrations"$/m.test(t)],
    ["每小時清理", t => /^\[triggers\]\ncrons = \["17 \* \* \* \*"\]$/m.test(t)],
    ["次數限制", t => /^\[\[ratelimits\]\]\nname = "CLUB_RL"\nnamespace_id = "520"\nsimple = \{ limit = 60, period = 60 \}$/m.test(t)],
    ["變數都在 [vars]", t => { const at = {}; let table = ""; for (const l of t.split("\n")) { const h = /^\s*(\[\[?[^\]]+\]\]?)/.exec(l), k = /^\s*(\w+)\s*=/.exec(l); if (h) table = h[1]; else if (k) (at[k[1]] ||= []).push(table); } return ["CLUB_ON", "APPLE_AUDS", "GOOGLE_AUDS", "ALLOW_ORIGINS", "AUTH_RETURNS", "APPLE_BUNDLE_ID", "APPLE_SERVICES_ID", "APPLE_TEAM_ID"].every(k => String(at[k]) === "[vars]"); }]];   /* 掉到別的表＝登入、跨網域、導回網址全失效 */
  for (const [n, ok] of need) assert.ok(ok(toml), "wrangler.toml：" + n);
  /* 改壞驗證：每種都要被對應那條抓到 */
  for (const [n, a, b] of [["開關只有一行、是關的", 'CLUB_ON = "0"', 'CLUB_ON = "1"'], ["開關只有一行、是關的", 'CLUB_ON = "0"', 'CLUB_ON = "0"\nCLUB_ON = "1"'],
    ["D1", "[[d1_databases]]", "# [[d1_databases]]"], ["D1", 'database_id = "', 'database_id = "x'], ["D1", 'binding = "CLUB_DB"', 'binding = "xq_club"'],
    ["每小時清理", "[triggers]", "# [triggers]"], ["次數限制", "[[ratelimits]]", "# [[ratelimits]]"], ["次數限制", "limit = 60", "limit = 6000"],
    ["D1", "160c8cf8", "160c8cf9"], ["變數都在 [vars]", "\n[vars]\n", "\n"], ["變數都在 [vars]", "\n[vars]\n", "\n# [vars]\n"], ["變數都在 [vars]", "\nAPPLE_AUDS =", "\n[other]\nAPPLE_AUDS ="], ["變數都在 [vars]", "\nAUTH_RETURNS =", "\n[[other]]\nAUTH_RETURNS ="], ["變數都在 [vars]", "\nGOOGLE_AUDS =", "\n# GOOGLE_AUDS ="]]) {
    const bad = toml.replace(a, b); assert.notEqual(bad, toml, "改壞沒套上：" + b);
    assert.ok(!need.find(x => x[0] === n)[1](bad), "改壞沒抓到：" + b); console.log("wrangler.toml 改壞：" + JSON.stringify(a) + " → " + JSON.stringify(b) + "，「" + n + "」抓到");
  }
});

test("D1 沒綁、整個壞掉、卡住不回：登入、存檔、刪帳號照常成功，棋社回 503 club_down", async () => {
  for (const kind of ["none", "down", "hang"]) {
    const W = await world(null, kind === "none" ? { CLUB_DB: undefined } : {}), u = await W.login("a");
    if (kind !== "none") W.db[kind] = true;
    if (kind !== "hang") is(await W.c(u, "GET", "me"), 503, "club_down", kind);
    is(await W.call(u, "PUT", "/v1/save", { baseVersion: 0, summary: {}, data: "X" }), 200);
    assert.equal(is(await W.call(u, "GET", "/v1/save"), 200).data, "X");
    assert.deepEqual(is(await W.call(u, "DELETE", "/v1/account"), 200), { deleted: true, revoked: null }, kind);
    is(await W.call(u, "GET", "/v1/save"), 401);
    assert.equal([...W.env.SAVES.m.keys()].filter(k => !k.startsWith("cd/")).length, 0, "帳號和存檔都要刪掉");
    assert.equal(W.env.SAVES.m.size, kind === "none" ? 0 : 1, kind + "：沒綁 D1 不能多留東西；D1 壞掉要留一張待辦");
  }
});

/* ---------- 可重複跑的情境（正本要過、改壞的副本要不過） ---------- */
const SC = {
  async crossDevice(L) {   /* 14.2(a) */
    const W = await world(L), a = await W.user("amy"), cid = await W.club(a);
    W.tick(1000); const a2 = await W.login("amy"); assert.notEqual(a2.s, a.s);   /* 另一支手機登入同一個帳號：不同工作階段 */
    const me = is(await W.c(a2, "GET", "me"), 200);
    assert.deepEqual(me.clubs.map(c => [c.cid, c.role]), [[cid, "owner"]], "換手機要找得回社長身分");
    const b = await W.user("bob"), code = await W.invite(a2, cid); is(await W.join(b, code), 200);
    W.tick(1000); const b2 = await W.login("bob"), j = is(await W.join(b2, code), 200); assert.equal(j.already, true, "換手機再按加入＝同一筆社籍");
    assert.equal(heads(W, cid), 2);
  },
  async outsider(L) {   /* 非社員讀名單 */
    const W = await world(L), a = await W.user("amy"), x = await W.user("eve"), cid = await W.club(a);
    const j = is(await W.c(x, "GET", "c/" + cid), 403, "not_member"); assert.deepEqual(Object.keys(j), ["error"]);
    assert.deepEqual((await W.c(x, "GET", "c/AAAAAAAAAA")).j, j, "不存在的社跟沒加入的社回一樣的");
    is(await W.c(null, "GET", "c/" + cid), 401);
  },
  async kickRight(L) {   /* 一般社員踢人 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), c = await W.user("cat"), cid = await W.club(a), code = await W.invite(a, cid);
    is(await W.join(b, code), 200); const cm = is(await W.join(c, code), 200).mid;
    is(await W.c(b, "POST", `c/${cid}/kick`, { mid: cm }), 403, "not_owner"); assert.equal(heads(W, cid), 3, "資料不能變");
    is(await W.c(a, "POST", `c/${cid}/kick`, { mid: cm }), 200); assert.equal(heads(W, cid), 2);
    is(await W.join(c, code), 403, "removed", "被移除的人 30 天內不能拿同一組碼回來");
    W.tick(30 * DAY); const a2 = await W.login("amy"), c2 = await W.login("cat"); is(await W.join(c2, await W.invite(a2, cid)), 200);
  },
  async badCodes(L) {   /* 過期、撤銷的邀請碼 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), c1 = await W.invite(a, cid), c2 = await W.invite(a, cid);
    is(await W.join(b, c1), 404, "bad_code", "重新產生後舊的失效");
    is(await W.c(a, "DELETE", `c/${cid}/invite`), 200); is(await W.join(b, c2), 404, "bad_code", "撤銷");
    const c3 = await W.invite(a, cid); W.tick(7 * DAY); is(await W.join(b, c3), 410, "code_expired"); assert.equal(heads(W, cid), 1);
    assert.equal(is(await W.c(a, "GET", `c/${cid}/invite`), 200).code, null);
  },
  async cap(L) {   /* 重複加入搶超過 30 人 */
    const W = await world(L), a = await W.user("amy"), cid = await W.club(a), code = await W.invite(a, cid);
    fill(W, cid, 27);   /* 連社長 28 人，剩 2 個位子 */
    const us = []; for (let i = 0; i < 6; i++) us.push(await W.user("u" + i));
    const rs = await Promise.all(us.flatMap(u => [W.join(u, code), W.join(u, code)]));   /* 6 個人各送兩次，同時搶 */
    assert.equal(heads(W, cid), 30, "不能超過 30 人");
    assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_member WHERE cid=? AND acct NOT LIKE 'fill:%'", cid)[0].n, 3);
    assert.equal(rs.filter(r => r.status === 200 && !r.j.already).length, 2, "只有兩個人搶到");
    assert.ok(rs.filter(r => r.status !== 200).every(r => r.j.error === "club_full"), JSON.stringify(rs.map(r => r.j)));
  },
  async liveFake(L) {   /* 14.2(b) 冒充 */
    const W = await world(L), a = await W.user("amy"), e = await W.user("eve"), cid = await W.club(a), code = await W.invite(a, cid);
    const em = is(await W.join(e, code), 200).mid, am = is(await W.c(a, "GET", "c/" + cid), 200).mid, pa = phone(), pe = phone();
    is(await W.c(a, "PUT", `c/${cid}/live`, liveBody(pa, W, cid, am)), 200);
    /* eve 抄 amy 公開在對局狀態裡的公鑰和對局代號：沒有 amy 手機的私鑰，簽不出來 */
    const own = liveBody(pe, W, cid, em); is(await W.c(e, "PUT", `c/${cid}/live`, { ...own, pk: pa.pk }), 403, "bad_signature", "公鑰寫別人的");
    /* eve 撿到 amy 真的簽過的那一句，原樣送：句子裡是 amy 的 mid */
    is(await W.c(e, "PUT", `c/${cid}/live`, { ...liveBody(pa, W, cid, am), mid: am }), 403, "bad_signature", "拿別人的簽名重送，還自填別人的社員代號");
    is(await W.c(a, "PUT", `c/${cid}/live`, { ...liveBody(pa, W, cid, am), gid: newGid(T0, "zzzz") }), 403, "bad_signature", "簽完改對局代號");
    const L1 = is(await W.c(e, "GET", "c/" + cid), 200).live;
    assert.deepEqual(L1.map(x => [x.mid, x.pk, x.gid, x.seat]), [[am, pa.pk, GID, "r"]], "名單上只有本人掛的，附公鑰給 App 跟真的對局比對");
  },
  async purge(L) {   /* 14.2(c) 刪帳殘留 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), c = await W.user("cat"), cid = await W.club(a), code = await W.invite(a, cid);
    const bj = is(await W.join(b, code), 200); is(await W.join(c, code), 200); const own2 = await W.club(b, "songfeng"); is(await W.c(b, "POST", "official", {}), 200);
    is(await W.c(b, "POST", `c/${cid}/post`, { book: "juzhongmi", game: "jq001" }), 200); is(await W.c(b, "PUT", `c/${cid}/live`, liveBody(phone(), W, cid, bj.mid)), 200);
    is(await W.c(c, "POST", "block", { cid, mid: bj.mid }), 200); is(await W.c(b, "POST", "report", { kind: "club", cid, reason: "name" }), 200); is(await W.c(c, "POST", "report", { kind: "member", cid, ref: bj.mid, reason: "other" }), 200);
    is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: bj.mid }), 200);
    const key = await W.L.c.acctKey(W.env, b.uid, JSON.parse(W.env.SAVES.m.get("a/" + b.uid + ".json").body).gen);
    assert.ok(W.db.dump().includes(key), "對照：刪之前查得到");
    assert.deepEqual(is(await W.call(b, "DELETE", "/v1/account"), 200), { deleted: true, revoked: null });
    const left = W.db.dump().split("\n").filter(l => l.includes(key)); assert.deepEqual(left.map(l => l.split("[")[0]), ["club_gone"], "只剩 30 天後清掉的刪除記號：" + left);
    assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club WHERE cid=?", own2)[0].n, 0, "只剩自己的社要解散");
    is(await W.c(b, "GET", "me"), 401); const d = is(await W.c(a, "GET", "c/" + cid), 200); assert.equal(d.members.length, 2); assert.equal(d.posts.length + d.live.length, 0); assert.ok(!d.offer);
    const b2 = await W.user("bob"); assert.deepEqual(is(await W.c(b2, "GET", "me"), 200).clubs, [], "同一個人重新登入是全新的棋社身分");
  },
  async ownerGone(L) {   /* 14.2(c) 社長刪帳 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), c = await W.user("cat"), z = await W.user("zoe"), cid = await W.club(a), code = await W.invite(a, cid);
    is(await W.join(b, code), 200); is(await W.join(c, code), 200); is(await W.call(a, "DELETE", "/v1/account"), 200);
    const d = is(await W.c(b, "GET", "c/" + cid), 200); assert.equal(d.club.state, "orphan"); assert.equal(d.club.orphanUntil, T0 + 30 * DAY); assert.ok(d.members.every(m => !m.owner));
    is(await W.join(z, code), 404, "bad_code", "前社長的邀請碼作廢"); is(await W.c(z, "POST", `c/${cid}/claim`), 403, "not_member", "外人不能接"); is(await W.c(b, "POST", `c/${cid}/kick`, { mid: d.mid }), 403, "not_owner");
    is(await W.c(b, "POST", `c/${cid}/claim`), 200); is(await W.c(c, "POST", `c/${cid}/claim`), 409, "no_offer", "已經有人接了"); assert.equal(is(await W.c(b, "GET", "c/" + cid), 200).role, "owner");
    is(await W.call(b, "DELETE", "/v1/account"), 200); W.tick(29 * DAY); await W.sweep(); is(await W.c(c, "GET", "c/" + cid), 200); const c2 = await W.login("cat"); W.tick(DAY); await W.sweep(); is(await W.c(c2, "GET", "c/" + cid), 403, "not_member", "30 天沒人接就解散");
    assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club")[0].n, 0);
  },
  async kid(L) {   /* 兒童帳號 */
    const W = await world(L), a = await W.user("amy"), k = await W.user("kid"), cid = await W.club(a), code = await W.invite(a, cid), km = is(await W.join(k, code), 200).mid;
    is(await W.c(k, "PUT", `c/${cid}/live`, liveBody(phone(), W, cid, km)), 200); W.tick(11 * MIN);
    is(await W.c(k, "PUT", "me", { kid: true }), 200); assert.equal(is(await W.c(a, "GET", "c/" + cid), 200).live.length, 0, "正在掛的盤馬上拿掉");
    const T = W.L.c.LIMITS && [["GET", "c/" + cid], ["GET", "blocks"], ["POST", "create", { name: "meixi", seal: "ma" }], ["POST", "join", { code }], ["POST", "official", {}], ["POST", "peek", { code }], ["POST", `c/${cid}/leave`], ["PUT", `c/${cid}/live`, liveBody(phone(), W, cid, km)], ["POST", `c/${cid}/post`, { book: "canju", game: "zx001" }], ["POST", "report", { kind: "club", cid, reason: "name" }]];
    for (const [m, p, body] of T) is(await W.c(k, m, p, body), 403, "kid_mode", m + " " + p);
    assert.deepEqual(is(await W.c(k, "GET", "me"), 200), { rules: 1, agreed: true, kid: true, clubs: [], offers: [] }, "連自己有哪些社都不給");
    is(await W.c(k, "PUT", "me", { kid: false }), 403, "login_again", "拿著手機的小孩不能用舊工作階段解鎖"); W.tick(1000); const p = await W.login("kid"); is(await W.c(p, "PUT", "me", { kid: false }), 200); assert.equal(is(await W.c(p, "GET", "me"), 200).clubs.length, 1, "解除後社籍還在");
    /* 剛登入就鎖：同一個工作階段 5 分鐘內也不能解，要鎖上之後再登入一次 */
    W.tick(1000); const k2 = await W.login("kid"); W.tick(1000); is(await W.c(k2, "PUT", "me", { kid: true }), 200); W.tick(5 * MIN); is(await W.c(k2, "PUT", "me", { kid: false }), 403, "login_again", "鎖上之前就登入的不算"); is(await W.c(k2, "PUT", "me", { kid: false, rules: 1 }), 403, "login_again");
    const k3 = await W.login("kid"); is(await W.c(k3, "PUT", "me", { kid: true }), 200, null, "重複上鎖不延後時間"); is(await W.c(k3, "PUT", "me", { kid: false }), 200);
    /* 從沒開過棋社的帳號：鎖得住，而且不算同意規範 */
    const n = await W.login("new"); W.tick(1000); assert.deepEqual(is(await W.c(n, "PUT", "me", { kid: true }), 200), { agreed: false, kid: true }); is(await W.c(n, "PUT", "me", { rules: 1, kid: false }), 403, "login_again", "小孩不能自己同意"); is(await W.c(n, "POST", "official", {}), 403, "kid_mode");
    W.tick(1000); const n2 = await W.login("new"); assert.deepEqual(is(await W.c(n2, "PUT", "me", { kid: false }), 200), { agreed: false, kid: false }); is(await W.c(n2, "GET", "blocks"), 403, "rules_required", "解了鎖還是要同意規範"); is(await W.c(n2, "PUT", "me", { rules: 1, kid: false }), 200); is(await W.c(n2, "GET", "blocks"), 200);
  },
  async forgetR2(L) {   /* 刪帳號時 R2 待辦寫不進去 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a); is(await W.join(b, await W.invite(a, cid)), 200);
    const put = W.env.SAVES.put, key = await acctOf(W, b), badPut = async (k, ...r) => { if (k.startsWith("cd/")) throw new Error("r2"); return put(k, ...r); }, left = k => W.db.dump().split("\n").filter(l => l.includes(k)).map(l => l.split("[")[0]);
    W.env.SAVES.put = badPut; assert.deepEqual(is(await W.call(b, "DELETE", "/v1/account"), 200), { deleted: true, revoked: null }); assert.deepEqual(left(key), ["club_gone"], "待辦沒寫成也要直接清 D1");
    /* 第一次寫待辦失敗、D1 也壞：再補寫一次待辦，之後由排程清 */
    const c = await W.user("cat"), ck = await acctOf(W, c); is(await W.join(c, await W.invite(a, cid)), 200); let n = 0; W.env.SAVES.put = async (k, ...r) => { if (k.startsWith("cd/") && !n++) throw new Error("r2"); return put(k, ...r); };
    W.db.down = true; is(await W.call(c, "DELETE", "/v1/account"), 200); W.db.down = false; assert.equal(n, 2); await W.sweep(); assert.deepEqual(left(ck), ["club_gone"], "補寫的待辦要清得掉");
  },
  async text(L) {   /* 代號夾帶自由文字 */
    const W = await world(L), a = await W.user("amy"), cid = await W.club(a), mid = is(await W.c(a, "GET", "c/" + cid), 200).mid, ph = phone(), P = (book, game) => W.c(a, "POST", `c/${cid}/post`, { book, game }), V = o => W.c(a, "PUT", `c/${cid}/live`, liveBody(ph, W, cid, mid, o));
    for (const [k, g] of [["meihuapu", "LINE_1357924680_add-me"], ["meihuapu", "1357924680"], ["meihuapu", "mh1357924680"], ["meihuapu", "sq001"], ["canju", "zx001_addme"], ["gmgames", "gm1357924680"], ["gmgames", "gm1"], ["brilliant", "bx-t0912-34567-88"], ["constructor", "a"]]) is(await P(k, g), 400, "bad_request", k + "/" + g);
    is(await P("gmgames", "gm31531"), 200);
    for (const o of [{ gid: "LINE-1357924680" }, { gid: "line1357924680ab" }, { gid: "addme12309123456" }, { gid: "1357924680" }, { gid: "cup1357924680abc" }, { gid: GID.toUpperCase() }, { gid: GID + "x" }, { rid: "add.me:now" }, { rid: "0912-34-56T78-90-12" }, { rid: "2026-10-01T03-00-00" }, { rid: "R1" }]) is(await V(o), 400, "bad_request", JSON.stringify(o));
    for (const o of [{}, { gid: "cup0123456789ab" + T0.toString(36) }, { gid: newGid(T0, "") }]) is(await V(o), 200, null, JSON.stringify(o));
  },
  async types(L) {   /* 代號要是字串 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), code = await W.invite(a, cid), bm = is(await W.join(b, code), 200).mid, pid = is(await W.c(a, "POST", `c/${cid}/post`, { book: "canju", game: "zx001" }), 200).pid;
    for (const v of [[bm], {}, 3, true]) for (const [p, o] of [[`c/${cid}/kick`, { mid: v }], [`c/${cid}/transfer`, { mid: v }], [`c/${cid}/unpost`, { pid: v }], ["report", { kind: "member", cid, ref: v, reason: "other" }], ["report", { kind: "club", cid: [cid], reason: "other" }], ["report", { kind: ["club"], cid, reason: "other" }], ["block", { cid, mid: v }], ["block", { cid: [cid], mid: bm }], ["unblock", { bid: v }], [`c/${cid}/post`, { book: ["canju"], game: "zx002" }], [`c/${cid}/post`, { book: "canju", game: ["zx002"] }], ["join", { code: [code] }]]) is(await W.c(a, "POST", p, o), 400, "bad_request", p + JSON.stringify(o));
    is(await W.c(a, "POST", `c/${cid}/unpost`, { pid: [pid] }), 400); assert.equal(heads(W, cid), 2);
  },
  async frozen(L) {   /* 停權 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a); is(await W.join(b, await W.invite(a, cid)), 200); is(await W.c(b, "POST", `c/${cid}/post`, { book: "canju", game: "zx001" }), 200);
    const set = s => W.db.db.prepare("UPDATE club SET state=? WHERE cid=?").run(s, cid); set("frozen");
    for (const u of [a, b]) { const d = is(await W.c(u, "GET", "c/" + cid), 200); assert.equal(d.club.state, "frozen"); assert.equal(d.members.length + d.posts.length + d.live.length, 0, "停權中讀不到內容"); }
    is(await W.c(a, "POST", `c/${cid}/dissolve`), 409, "club_frozen"); is(await W.c(a, "POST", `c/${cid}/leave`), 409, "club_frozen"); assert.equal(heads(W, cid), 2);
    is(await W.call(a, "DELETE", "/v1/account"), 200); is(await W.c(b, "POST", `c/${cid}/claim`), 409, "club_frozen"); set("ok");
    assert.equal(is(await W.c(b, "GET", "c/" + cid), 200).club.state, "orphan", "社長不在，解除停權要回到等接任"); is(await W.c(b, "POST", `c/${cid}/claim`), 200); set("frozen"); set("ok"); assert.equal(is(await W.c(b, "GET", "c/" + cid), 200).club.state, "ok");
  },
  async again(L) {   /* 重送接任 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), bm = is(await W.join(b, await W.invite(a, cid)), 200).mid;
    is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: bm }), 200); is(await W.c(b, "POST", `c/${cid}/accept`), 200); const code = await W.invite(b, cid);
    assert.deepEqual(is(await W.c(b, "POST", `c/${cid}/accept`), 200), { owner: true }); is(await W.c(b, "POST", `c/${cid}/claim`), 200); assert.equal(is(await W.c(b, "GET", `c/${cid}/invite`), 200).code, code, "重送不能弄掉新邀請碼");
  },
  async reportRace(L) {   /* 檢舉寫入前對方剛好刪掉帳號 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), code = await W.invite(a, cid), bm = is(await W.join(b, code), 200).mid, bk = await acctOf(W, b), prep = W.db.prepare; let hit = 0;
    W.db.prepare = sql => { const st = prep(sql); if (!sql.startsWith("INSERT INTO club_report")) return st; const bind = st.bind; st.bind = (...v) => { const x = bind(...v), first = x.first; x.first = async () => { if (!hit++) assert.equal((await W.call(b, "DELETE", "/v1/account")).status, 200); return first(); }; return x; }; return st; };
    is(await W.c(a, "POST", "report", { kind: "member", cid, ref: bm, reason: "cheat" }), 404, "not_found"); W.db.prepare = prep; assert.equal(hit, 1); assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_report WHERE target=?", bk)[0].n, 0, "刪掉的人不能留在檢舉裡");
    const c = await W.user("cat"), cm = is(await W.join(c, code), 200).mid, ck = await acctOf(W, c); is(await W.c(a, "POST", "report", { kind: "member", cid, ref: cm, reason: "cheat" }), 200); assert.equal(W.db.rows("SELECT target FROM club_report")[0].target, ck, "對照：平常記的是當下的那個人");
  },
  async sweepBad(L) {   /* 排程 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a); is(await W.join(b, await W.invite(a, cid)), 200); W.db.down = true; is(await W.call(b, "DELETE", "/v1/account"), 200); W.db.down = false;
    await W.env.SAVES.put("cd/" + "0".repeat(64) + ".json", "{"); const good = [...W.env.SAVES.m.keys()].find(k => /^cd\/(?!0{64})/.test(k)), g = W.env.SAVES.m.get(good); W.env.SAVES.m.delete(good); W.env.SAVES.m.set(good, g);   /* 壞的排前面 */
    let e = null; try { await W.sweep(); } catch (x) { e = x; } assert.equal(e, null, "一筆壞待辦不能讓排程丟錯"); assert.equal(heads(W, cid), 1, "壞的那筆後面的要照清");
    /* R2 整個讀不到、某一張表清不動：其他過期清理照跑；當天有失敗就下個小時再跑 */
    W.db.db.prepare("INSERT INTO club_gone VALUES('x',0)").run(); W.db.db.prepare("INSERT INTO club_limit VALUES('y','post',0,1)").run(); W.db.db.prepare("DELETE FROM club_limit WHERE acct='#'").run(); W.env.SAVES.list = async () => { throw new Error("r2"); };
    const prep = W.db.prepare; W.db.prepare = sql => { if (sql.startsWith("DELETE FROM club_limit")) throw new Error("x"); return prep(sql); }; await W.sweep(); assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_gone WHERE acct='x'")[0].n, 0); W.db.prepare = prep; W.tick(60 * MIN); await W.sweep(); assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_limit WHERE acct='y'")[0].n, 0);
  },
  async blockMark(L) {   /* 封鎖標記只在按下的那一社，但效果每社都有 */
    const W = await world(L), o1 = await W.user("o1"), o2 = await W.user("o2"), s = await W.user("spy"), v = await W.user("vic"), A = await W.club(o1), B = await W.club(o2), ka = await W.invite(o1, A), kb = await W.invite(o2, B);
    is(await W.join(s, ka), 200); is(await W.join(s, kb), 200); const va = is(await W.join(v, ka), 200).mid, vb = is(await W.join(v, kb), 200).mid; is(await W.c(v, "POST", `c/${B}/post`, { book: "canju", game: "zx001" }), 200);
    const v0 = is(await W.c(s, "GET", "c/" + B), 200).v; is(await W.c(s, "POST", "block", { cid: A, mid: va }), 200); assert.equal(is(await W.c(s, "GET", "c/" + A), 200).members.find(m => m.mid === va).blocked, true);
    const d = is(await W.c(s, "GET", `c/${B}?v=${v0}`), 200); assert.ok(!d.same, "封鎖後舊版本要失效"); assert.ok(d.members.every(m => !m.blocked), "在另一社不能看出是同一個人"); assert.equal(d.posts.length, 0);
    const b2 = is(await W.c(s, "POST", "block", { cid: B, mid: vb }), 200).bid; const l = is(await W.c(s, "GET", "blocks"), 200).blocks; assert.equal(l.length, 2); assert.deepEqual(l.map(x => x.cid).sort(), [A, B].sort()); is(await W.c(s, "POST", "unblock", { bid: b2 }), 200);
  },
  async removed(L) {   /* 被踢後還能檢舉、封鎖 7 天 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), am = is(await W.c(a, "GET", "c/" + cid), 200).mid, bm = is(await W.join(b, await W.invite(a, cid)), 200).mid; is(await W.c(a, "POST", `c/${cid}/kick`, { mid: bm }), 200); is(await W.c(b, "GET", "c/" + cid), 403, "not_member");
    W.tick(6 * DAY); is(await W.c(b, "POST", "report", { kind: "member", cid, ref: am, reason: "harass" }), 200); is(await W.c(b, "POST", "block", { cid, mid: am }), 200); W.tick(DAY); is(await W.c(b, "POST", "report", { kind: "member", cid, ref: am, reason: "scam" }), 403, "not_member"); is(await W.c(b, "POST", "report", { kind: "club", cid, reason: "scam" }), 403, "not_member");
  },
  async official(L) {   /* 退出官方社的冷卻 */
    const W = await world(L), a = await W.user("amy"), o = is(await W.c(a, "POST", "official", {}), 200); is(await W.c(a, "POST", `c/${o.cid}/leave`), 200); assert.equal(is(await W.c(a, "POST", "official", {}), 409, "official_cooldown").until, T0 + DAY); W.tick(DAY); is(await W.c(a, "POST", "official", {}), 200);
  },
};
test("14.2(a) 同一帳號換手機：找得回社長、社員身分，再按加入不會多一筆", () => SC.crossDevice());
test("壞樣本：非社員、沒登入讀不到名單；不存在的社回一樣的錯誤", () => SC.outsider());
test("壞樣本：一般社員踢人被擋、資料不變；社長可以踢，被踢的 30 天內回不來", () => SC.kickRight());
test("壞樣本：重新產生、撤銷、過期的邀請碼都不能用", () => SC.badCodes());
test("壞樣本：剩 2 個位子、6 個人各連按兩次同時搶，最後剛好 30 人", () => SC.cap());
test("14.2(b) 壞樣本：抄別人的公鑰、重送別人的簽名、簽完改對局代號都掛不上去", () => SC.liveFake());
test("14.2(c) 刪帳號：每張表都找不到他，重新登入是全新身分", () => SC.purge());
test("14.2(c) 社長刪帳號：等接任、外人不能接、先接先當、30 天沒人接解散", () => SC.ownerGone());
test("壞樣本：兒童模式鎖上後每支端點都擋、掛盤馬上拿掉，要重新登入才能解", () => SC.kid());

test("壞樣本：刪帳號時 R2 待辦寫不進去，D1 照清；兩邊都壞就再補一張待辦", () => SC.forgetR2());
test("壞樣本：薦譜、掛盤代號夾帶電話、帳號、別本書的代號都收不進來", () => SC.text());
test("壞樣本：代號送陣列、物件、數字一律 400", () => SC.types());
test("停權：不能解散、讀不到內容；解除時社長不在就回到等接任", () => SC.frozen());
test("重送接任回 200，不弄掉新邀請碼", () => SC.again());
test("壞樣本：檢舉送到一半對方刪帳號，不留下他的識別", () => SC.reportRace());
test("排程：一筆壞待辦、R2 或某張表壞掉，其他的照清", () => SC.sweepBad());
test("封鎖：標記不跨社，效果跨社，版本號跟著變", () => SC.blockMark());
test("被移除的人 7 天內還能檢舉、封鎖那一社的人", () => SC.removed());
test("官方新手社退出後 1 天才能再進", () => SC.official());

/* ---------- 改壞驗證 ---------- */
test("改壞驗證：把每一道檢查各拿掉一個，對應的情境要抓得到（先跑沒改的對照組）", async () => {
  const M = [
    ["社籍跟工作階段綁而不是跟帳號綁", 'const me = await acctKey(env, a.uid, a.acct.gen);\n  if (limited', 'const me = await acctKey(env, a.uid, req.headers.get("Authorization"));\n  if (limited', "crossDevice"],
    ["內頁不看是不是社員", 'FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2", me, cid),', 'FROM club c JOIN club_member m ON m.cid=c.cid WHERE c.cid=?2 AND ?1<>\'\'", me, cid),', "outsider"],
    ["管理動作不看是不是社長", 'const OWNED = "c.cid=?2 AND c.owner=?1 AND', 'const OWNED = "c.cid=?2 AND', "kickRight"],
    ["踢人不記黑名單", "AND NOT EXISTS(SELECT 1 FROM club_ban x WHERE x.cid=c.cid AND x.acct=?1 AND x.until>?5)", "", "kickRight"],
    ["邀請碼不看過期", 'return c.exp <= t ? { res: no(410, "code_expired") } : { c, h };', 'return { c, h };', "badCodes"],
    ["撤銷沒有真的刪", "x.q(`DELETE FROM club_invite WHERE cid IN", "x.q(`DELETE FROM club_invite WHERE exp<0 AND cid IN", "badCodes"],
    ["加入不看人數", "AND ${PERSON} AND c.heads<${LIMITS.members} AND ${JOINED}", "AND ${PERSON} AND ${JOINED}", "cap"],
    ["掛盤不驗簽名", "if (!await sigOk(", "if (false && !await sigOk(", "liveFake"],
    ["相信請求自己填的社員代號", "liveMsg({ cid, mid: m.mid,", "liveMsg({ cid, mid: b.mid || m.mid,", "liveFake"],
    ["刪帳號沒清社員", 'q("DELETE FROM club_member WHERE acct=?1", me),', "", "purge"],
    ["刪帳號沒清封鎖名單裡的他", "WHERE acct=?1 OR target=?1\", me)", "WHERE acct=?1\", me)", "purge"],
    ["社長刪帳號沒進入等接任", "UPDATE club SET owner=NULL,orphan_at=?2,", "UPDATE club SET orphan_at=?2,", "ownerGone"],
    ["接任不看是不是社員", " AND EXISTS(SELECT 1 FROM club_member m WHERE m.cid=?2 AND m.acct=?1) RETURNING cid`, x.me, x.cid, cut)", " RETURNING cid`, x.me, x.cid, cut)", "ownerGone"],
    ["兒童模式鎖了還能用", 'if (person.kid) return no(403, "kid_mode");', "", "kid"],
    ["解除兒童模式不用重新登入", "person.kid && !b.kid && !fresh", "false", "kid"],
    ["解鎖只看 10 分鐘內登入，不看是不是鎖上之後才登入", "a.iat > person.kid_at && t - a.iat", "t - a.iat", "kid"],
    ["沒同意過規範的帳號鎖不住", 'if (!person && !b.kid && !agree)', "if (!person && !agree)", "kid"],
    ["只存了鎖就當成同意規範", "const rules = agree ? RULES : person", "const rules = agree || b.kid ? RULES : person", "kid"],
    ["R2 待辦寫不進去就不清 D1", "export async function clubPurge(env, p, t) {", "export async function clubPurge(env, p, t) { if (!p.kept) return false;", "forgetR2"],
    ["薦譜代號不照書名限制", "!str(GAME_IDS[b.book], b.game)", "!str(/^[A-Za-z0-9_-]{1,40}$/, b.game)", "text"],
    ["對局代號不核對格式", "if (!okGame(b.gid, b.rid, t) ||", "if (!b.gid || !b.rid ||", "text"],
    ["對局代號不核對時間", "const near = (x, t) => x > t - 7 * DAY && x < t + DAY;", "const near = () => true;", "text"],
    ["不先判字串（陣列轉成字串也收）", 'const str = (re, v) => typeof v === "string" && re.test(v);', "const str = (re, v) => re.test(v);", "types"],
    ["停權中可以解散", "c.kind='player' AND c.state<>'frozen' AND ${PERSON}`;\nconst COOL", "c.kind='player' AND ${PERSON}`;\nconst COOL", "frozen"],
    ["停權中照樣讀得到內容", 'if (r.state === "frozen") return ok(', 'if (false) return ok(', "frozen"],
    ["重送接任當成錯誤", "if (w.own === x.cid) return same(x, { owner: true });", "", "again"],
    ["先查好對象、寫入時不重取", ["z.acct IS ?1 AS mine,", "z.d,?1,z.acct FROM (${src}) z WHERE ${PERSON}"], ["z.acct IS ?1 AS mine,z.acct AS tg,", "z.d,?1,'${s.tg}' FROM (SELECT '${s.ref}' AS ref,1 AS no,'x' AS d,?2||?3||?4||?5) z WHERE ${PERSON}"], "reportRace"],
    ["排程一筆壞掉就整個停", "for (const o of l.objects) try { await sweepOne(env, o.key, t); } catch { /* 這一筆下一輪再試 */ }", "for (const o of l.objects) await sweepOne(env, o.key, t);", "sweepBad"],
    ["封鎖標記跟著人跨社", "b.acct === me && b.cid === cid", "b.acct === me", "blockMark"],
    ["版本號不含封鎖名單", "...rows(bl).map(b => b.bid).sort(), ", "", "blockMark"],
    ["被移除的人不能檢舉", "x.q(`INSERT INTO club_ban(cid,acct,until)", "x.q(`INSERT INTO club_ban(cid,acct,until) SELECT '','',0 WHERE 0 AND ?1=?2 AND ?3=?4 --", "removed"],
    ["官方社沒有冷卻", 'x.q(COOL("off") +', 'x.q(COOL("off0") +', "official"],
  ];
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "club-mut-"));
  try {
    const copy = async (i, src) => { const d = path.join(root, "m" + i); fs.mkdirSync(d); fs.writeFileSync(path.join(d, "worker.js"), rd("worker.js")); fs.writeFileSync(path.join(d, "club.js"), src); return load(d); };
    const L0 = await copy("0", CLUB);
    for (const s of new Set(M.map(m => m[3]))) await SC[s](L0);
    for (const [i, [name, from, to, s]] of M.entries()) {
      const fs1 = [].concat(from), ts = [].concat(to); let src = CLUB; fs1.forEach((f, k) => { assert.equal(src.split(f).length, 2, "改壞「" + name + "」要剛好對到一處：" + f); src = src.replace(f, () => ts[k]); });
      let caught = null; try { await SC[s](await copy(i + 1, src)); } catch (e) { caught = e; }
      assert.ok(caught && caught.code === "ERR_ASSERTION", "改壞「" + name + "」沒被 " + s + " 抓到：" + (caught && caught.stack));
      console.log("改壞 " + (i + 1) + "：" + name + "（" + fs1.at(-1).slice(0, 50).replace(/\n/g, " ") + " → " + (ts.at(-1).slice(0, 50).replace(/\n/g, " ") || "拿掉") + "）→ " + s + " 抓到：" + String(caught.message).split("\n")[0].slice(0, 90));
    }
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

/* ---------- 其他規則 ---------- */
test("規範：沒同意前什麼都不能做；建社只收詞庫裡的社名、社印、稱號，自由文字、官方名一律 400", async () => {
  const W = await world(), a = await W.login("amy");
  is(await W.c(a, "POST", "create", { name: "zhulin", seal: "yun" }), 403, "rules_required"); is(await W.c(a, "PUT", "me", { kid: false }), 403, "rules_required"); is(await W.c(a, "PUT", "me", { rules: 1 }), 400);
  is(await W.c(a, "PUT", "me", { rules: 1, kid: false }), 200);
  for (const b of [{ name: "天下第一", seal: "yun" }, { name: "official", seal: "yun" }, { name: "zhulin", seal: "x" }, { name: "zhulin", seal: "yun", alias: "加我LINE" }, { name: ["zhulin"], seal: "yun" }]) is(await W.c(a, "POST", "create", b), 400, "bad_request");
  const cid = await W.club(a), d = is(await W.c(a, "GET", "c/" + cid), 200); assert.equal(d.club.no, 1001); assert.deepEqual([d.club.name, d.club.seal, d.members[0].alias, d.members[0].n], ["zhulin", "yun", "qike", 1]);
  const m = is(await W.c(null, "GET", "meta"), 200); assert.equal(m.names.length, 48); assert.equal(m.seals.length, 12);
  for (const k of ["names", "seals", "aliases", "notes"]) { assert.equal(new Set(m[k].map(x => x.code)).size, m[k].length, k + " 代碼不能重複"); assert.ok(m[k].every(x => x.code && x.zh && x.en), k); }
  assert.equal(new Set(m.names.map(x => x.zh)).size, 48);
  is(await W.c(a, "GET", "nope"), 404); is(await W.c(a, "GET", "constructor"), 404); is(await W.c(a, "POST", "me", {}), 405); is(await W.c(a, "GET", `c/${cid}/kick`), 405);
});

test("每人建 1 社、最多加入 3 社（同時送也一樣）；解散後 7 天才能再建；社號不重複發", async () => {
  const W = await world(), a = await W.user("amy"), rs = await Promise.all(["zhulin", "songfeng"].map(name => W.c(a, "POST", "create", { name, seal: "ma" })));
  assert.deepEqual(rs.map(r => r.status).sort(), [200, 409]); assert.equal(rs.find(r => r.status === 409).j.error, "own_limit");
  const codes = []; for (let i = 0; i < 3; i++) { const o = await W.user("o" + i); codes.push(await W.invite(o, await W.club(o))); }
  const js = await Promise.all(codes.map(c => W.join(a, c))); assert.deepEqual(js.map(r => r.j.error || "ok").sort(), ["join_limit", "ok", "ok"]);
  is(await W.c(a, "POST", "official", {}), 200, null, "官方新手社不占名額");
  const cid = rs.find(r => r.status === 200).j.cid; is(await W.c(a, "POST", `c/${cid}/leave`), 200); is(await W.c(a, "POST", "create", { name: "meixi", seal: "ma" }), 409, "create_cooldown", "一人社退出＝解散，也算冷卻");
  W.tick(7 * DAY); assert.ok(is(await W.c(a, "POST", "create", { name: "meixi", seal: "ma" }), 200).no > 1004);
});

test("退出、移交：社長不能直接走；對方同意才換人，前社長的權限和邀請碼馬上沒了；解散後全部不見", async () => {
  const W = await world(), a = await W.user("amy"), b = await W.user("bob"), c = await W.user("cat"), cid = await W.club(a), code = await W.invite(a, cid), bm = is(await W.join(b, code), 200).mid; is(await W.join(c, code), 200);
  is(await W.c(a, "POST", `c/${cid}/leave`), 409, "owner_must_transfer"); is(await W.c(b, "POST", `c/${cid}/accept`), 409, "no_offer"); is(await W.c(b, "POST", `c/${cid}/transfer`, { mid: bm }), 403, "not_owner"); is(await W.c(b, "GET", `c/${cid}/invite`), 403, "not_owner"); is(await W.c(b, "POST", `c/${cid}/dissolve`), 403, "not_owner");
  is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: bm }), 200); assert.equal(is(await W.c(b, "GET", "me"), 200).offers.length, 1); assert.ok(!is(await W.c(c, "GET", "c/" + cid), 200).offer, "旁人看不到移交中"); is(await W.c(c, "POST", `c/${cid}/accept`), 409, "no_offer");
  is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: null }), 200); is(await W.c(b, "POST", `c/${cid}/accept`), 409, "no_offer", "社長收回了"); is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: bm }), 200); is(await W.c(b, "POST", `c/${cid}/accept`), 200);
  is(await W.c(a, "POST", `c/${cid}/kick`, { mid: bm }), 403, "not_owner"); is(await W.join(await W.user("dan"), code), 404, "bad_code"); is(await W.c(a, "POST", `c/${cid}/leave`), 200); is(await W.c(a, "GET", "c/" + cid), 403, "not_member");
  const c2 = await W.invite(b, cid); is(await W.c(b, "POST", `c/${cid}/dissolve`), 200); is(await W.c(c, "GET", "c/" + cid), 403, "not_member"); is(await W.join(c, c2), 404, "bad_code");
  for (const t of ["club", "club_member", "club_invite", "club_offer", "club_post"]) assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM " + t)[0].n, 0, t);
});

test("官方新手社：直接加入、一人一間、滿 30 人自動開下一間、有空位先補小號的；沒有社長，誰都不能管", async () => {
  const W = await world(), a = await W.user("amy"), r1 = is(await W.c(a, "POST", "official", {}), 200); assert.equal(r1.seq, 1);
  assert.equal(is(await W.c(a, "POST", "official", {}), 200).already, true); fill(W, r1.cid, 28, "g");
  const us = []; for (let i = 0; i < 4; i++) us.push(await W.user("n" + i)); const rs = await Promise.all(us.map(u => W.c(u, "POST", "official", {}))); assert.deepEqual(rs.map(r => r.j.seq).sort(), [1, 2, 2, 2]); assert.equal(heads(W, r1.cid), 30);
  is(await W.c(a, "POST", `c/${r1.cid}/leave`), 200); W.tick(DAY); assert.equal(is(await W.c(a, "POST", "official", {}), 200).seq, 1);
  for (const [m, p, b] of [["POST", "invite"], ["POST", "kick", { mid: "AAAAAAAAAAAA" }], ["POST", "dissolve"]]) is(await W.c(a, m, `c/${r1.cid}/${p}`, b), 403, "not_owner"); is(await W.c(a, "POST", `c/${r1.cid}/claim`), 409);
});

test("薦譜：只收官方棋譜代號與固定評語、同盤 7 天不重複、每人每天 3 盤（撤下也算）、每社留最新 30 筆；本人和社長能撤", async () => {
  const W = await world(), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), code = await W.invite(a, cid); is(await W.join(b, code), 200); const P = (u, book, game, note) => W.c(u, "POST", `c/${cid}/post`, { book, game, ...(note ? { note } : {}) });
  for (const x of [["pvp", "g1"], ["juzhongmi", "../x"], ["juzhongmi", "加我"], ["juzhongmi", ""], ["juzhongmi", "jq001", "自己寫"]]) is(await P(a, ...x), 400, "bad_request");
  const p1 = is(await P(a, "juzhongmi", "jq001", "mate"), 200).pid; is(await P(b, "juzhongmi", "jq001"), 409, "already_posted"); is(await P(a, "juzhongmi", "jq002"), 200); is(await P(a, "juzhongmi", "jq003"), 200);
  const p4 = is(await P(b, "juzhongmi", "jq004"), 200).pid; is(await W.c(b, "POST", `c/${cid}/unpost`, { pid: p1 }), 403, "not_owner"); is(await W.c(a, "POST", `c/${cid}/unpost`, { pid: p4 }), 200); is(await W.c(a, "POST", `c/${cid}/unpost`, { pid: p1 }), 200); is(await P(a, "juzhongmi", "jq009"), 429, "post_limit", "撤下不退名額"); is(await P(await W.user("eve"), "juzhongmi", "jq010"), 403, "not_member");
  W.tick(DAY); for (let i = 0; i < 33; i++) { W.tick(8 * 3600e3 + 1); is(await P(a, "canju", "zx" + (100 + i)), 200, null, "第 " + i); a.s = (await W.login("amy")).s; } const ps = is(await W.c(a, "GET", "c/" + cid), 200).posts; assert.equal(ps.length, 30); assert.equal(ps[0].game, "zx132"); assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_post")[0].n, 30);
  let n = 0; for (const { key } of JSON.parse(fs.readFileSync(path.join(SITE, "data", "books.json"), "utf8"))) { assert.ok(W.L.c.BOOKS.includes(key), key); const f = path.join(SITE, "data", key + ".json"); if (fs.existsSync(f)) for (const it of JSON.parse(fs.readFileSync(f, "utf8")).items) { assert.match(String(it.id), W.L.c.GAME_IDS[key], key + " " + it.id); n++; } } assert.ok(n > 4000, "真的棋譜代號都收得進來：" + n);
});

test("掛盤：10 分鐘沒續就消失、過舊的簽名不收、可自己拿下；同一支手機換帳號，同一盤只掛在最後簽的人名下", async () => {
  const W = await world(), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), code = await W.invite(a, cid), bm = is(await W.join(b, code), 200).mid, am = is(await W.c(a, "GET", "c/" + cid), 200).mid, ph = phone(), p = `c/${cid}/live`, L = async () => is(await W.c(b, "GET", "c/" + cid), 200).live.map(x => x.mid);
  is(await W.c(a, "PUT", p, liveBody(ph, W, cid, am, { ts: W.now() - 6 * MIN })), 400, "stale"); for (const o of [{ gid: "a|b|c|d" }, { seat: "w" }]) is(await W.c(a, "PUT", p, liveBody(ph, W, cid, am, o)), 400, "bad_request");
  is(await W.c(a, "PUT", p, liveBody(ph, W, cid, am)), 200); is(await W.c(b, "PUT", p, liveBody(ph, W, cid, bm)), 200); assert.deepEqual(await L(), [bm]); is(await W.c(b, "DELETE", p), 200); assert.deepEqual(await L(), []);
  is(await W.c(a, "PUT", p, liveBody(ph, W, cid, am)), 200); W.tick(10 * MIN); assert.deepEqual(await L(), []); is(await W.c(await W.user("eve"), "PUT", p, liveBody(ph, W, cid, am)), 403, "not_member");
});

test("封鎖：雙方互相看不到薦譜和掛盤，被封鎖的人看不出來；解除後恢復。檢舉：同一件只收一次、只有邀請碼也能檢舉", async () => {
  const W = await world(), a = await W.user("amy"), b = await W.user("bob"), e = await W.user("eve"), cid = await W.club(a), code = await W.invite(a, cid), bm = is(await W.join(b, code), 200).mid;
  const pid = is(await W.c(b, "POST", `c/${cid}/post`, { book: "canju", game: "zx001" }), 200).pid; is(await W.c(a, "POST", `c/${cid}/post`, { book: "canju", game: "zx002" }), 200); is(await W.c(b, "PUT", `c/${cid}/live`, liveBody(phone(), W, cid, bm)), 200);
  const bid = is(await W.c(a, "POST", "block", { cid, mid: bm }), 200).bid; assert.equal(is(await W.c(a, "POST", "block", { cid, mid: bm }), 200).bid, bid); let d = is(await W.c(a, "GET", "c/" + cid), 200); assert.deepEqual([d.posts.map(x => x.game), d.live.length, d.members.find(m => m.mid === bm).blocked], [["zx002"], 0, true]);
  d = is(await W.c(b, "GET", "c/" + cid), 200); assert.deepEqual(d.posts.map(x => x.game), ["zx001"]); assert.ok(d.members.every(m => !("blocked" in m)), "不能讓他知道被誰封鎖"); is(await W.c(e, "POST", "block", { cid, mid: bm }), 403, "not_member");
  assert.equal(is(await W.c(a, "GET", "blocks"), 200).blocks[0].bid, bid); is(await W.c(b, "POST", "unblock", { bid }), 200); assert.equal(is(await W.c(a, "GET", "blocks"), 200).blocks.length, 1, "別人不能替我解除"); is(await W.c(a, "POST", "unblock", { bid }), 200); assert.equal(is(await W.c(a, "GET", "c/" + cid), 200).posts.length, 2);
  const r = is(await W.c(a, "POST", "report", { kind: "post", cid, ref: pid, reason: "other" }), 200); assert.match(r.rid, /^C[A-Z0-9]{9}$/); assert.deepEqual(is(await W.c(a, "POST", "report", { kind: "post", cid, ref: pid, reason: "other" }), 200), { ...r, already: true }); assert.notEqual(is(await W.c(a, "POST", "report", { kind: "post", cid, ref: pid, reason: "scam" }), 200).rid, r.rid, "不同理由可以再送"); is(await W.c(e, "POST", "report", { kind: "club", cid, reason: "name" }), 403, "not_member"); is(await W.c(e, "POST", "report", { kind: "club", code, reason: "name" }), 200); is(await W.c(a, "POST", "report", { kind: "club", cid, reason: "自己寫" }), 400); assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_report")[0].n, 3);
  await jump(W, 29 * DAY, a); assert.equal(is(await W.c(a, "POST", "report", { kind: "post", cid, ref: pid, reason: "other" }), 200).already, true); W.tick(DAY); assert.ok(!is(await W.c(a, "POST", "report", { kind: "post", cid, ref: pid, reason: "other" }), 200).already, "30 天後可以再檢舉");
});

test("限流：邀請碼 15 分鐘猜錯 10 次就停（對的碼也不收、同時送也一樣），別人不受影響；每分鐘寫入 20 次、請求 60 次", async () => {
  const W = await world(), a = await W.user("amy"), e = await W.user("eve"), cid = await W.club(a), code = await W.invite(a, cid), bad = i => "AAAAAAA" + "BCDEFGHJKM"[i % 10];
  is(await W.c(e, "POST", "peek", { code: code.toLowerCase().slice(0, 4) + "-" + code.slice(4) }), 200); const rs = await Promise.all(Array.from({ length: 14 }, (_, i) => W.join(e, bad(i)))); assert.equal(rs.filter(r => r.status === 404).length, 10); assert.equal(rs.filter(r => r.status === 429).length, 4);
  is(await W.join(e, code), 429, "too_many_codes"); is(await W.join(await W.user("bob"), code), 200); W.tick(15 * MIN); is(await W.join(e, code), 200);
  W.L.w.__test.reset(); let last; for (let i = 0; i < 21; i++) last = await W.call(a, "POST", "/v1/club/unblock", { bid: "AAAAAAAAAAAA" }); is(last, 429, "rate_limited"); W.L.w.__test.reset(); for (let i = 0; i < 61; i++) last = await W.call(a, "GET", "/v1/club/blocks"); is(last, 429, "rate_limited"); is(await W.call(a, "GET", "/v1/save"), 404, "no_save", "棋社次數不吃到存檔的額度");
});

test("刪帳號時 D1 壞掉：玩家照樣刪成功，權限當下就沒了；每小時補清一次就乾淨，不會誤清重新登入的新身分；刪除途中的加入寫不進去", async () => {
  const W = await world(), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), code = await W.invite(a, cid); is(await W.join(b, code), 200);
  W.db.down = true; is(await W.call(b, "DELETE", "/v1/account"), 200); W.db.down = false; is(await W.c(b, "GET", "c/" + cid), 401); const b2 = await W.user("bob"); is(await W.c(b2, "GET", "c/" + cid), 403, "not_member", "舊社籍還沒清，重新登入也接不回去"); is(await W.join(b2, code), 200); assert.equal(heads(W, cid), 3);
  await W.sweep(); assert.equal(heads(W, cid), 2, "舊的那筆清掉"); is(await W.c(b2, "GET", "c/" + cid), 200); assert.equal([...W.env.SAVES.m.keys()].filter(k => k.startsWith("cd/")).length, 0);
  /* 請求已經過了工作階段檢查，帳號才刪完：晚到的寫入 */
  const c = await W.user("cat"), key = await W.L.c.acctKey(W.env, c.uid, JSON.parse(W.env.SAVES.m.get("a/" + c.uid + ".json").body).gen), get = W.env.SAVES.get.bind(W.env.SAVES); const acct = await get("a/" + c.uid + ".json"); is(await W.call(c, "DELETE", "/v1/account"), 200);
  W.env.SAVES.get = async k => (k === "a/" + c.uid + ".json" ? acct : get(k)); is(await W.c(c, "PUT", "me", { rules: 1, kid: false }), 401); is(await W.join(c, code), 403, "rules_required"); W.env.SAVES.get = get; assert.deepEqual(W.db.dump().split("\n").filter(l => l.includes(key)).map(l => l.split("[")[0]), ["club_gone"]);
  /* 留了待辦、帳號卻沒刪成：不能清掉活著的帳號的棋社 */
  const g = JSON.parse(W.env.SAVES.m.get("a/" + a.uid + ".json").body).gen; await W.env.SAVES.put("cd/" + await W.L.c.acctKey(W.env, a.uid, g) + ".json", JSON.stringify({ uid: a.uid, gen: g, at: W.now() })); await W.sweep(); is(await W.c(a, "GET", "c/" + cid), 200); W.tick(31 * DAY); await W.sweep(); assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_gone")[0].n, 0, "刪除記號 30 天清掉");
});

test("回應不洩漏：跑完一輪，所有回應裡都沒有 uid、gen、棋社內部識別、Google sub、電子郵件；資料庫也不存 uid、sub、郵件、邀請碼明碼", async () => {
  const W = await world(), a = await W.user("amy-sub-777"), b = await W.user("bob-sub-888"), cid = await W.club(a), code = await W.invite(a, cid), bm = is(await W.join(b, code), 200).mid;
  is(await W.c(b, "PUT", `c/${cid}/live`, liveBody(phone(), W, cid, bm)), 200); is(await W.c(b, "POST", `c/${cid}/post`, { book: "canju", game: "zx001" }), 200); is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: bm }), 200); is(await W.c(a, "POST", "block", { cid, mid: bm }), 200); is(await W.c(a, "POST", "report", { kind: "member", cid, ref: bm, reason: "harass" }), 200);
  for (const u of [a, b]) for (const p of ["me", "c/" + cid, "blocks"]) is(await W.c(u, "GET", p), 200); assert.ok(W.out.length > 12); const all = W.out.join("\n"), dump = W.db.dump();
  for (const u of [a, b]) { const gen = JSON.parse(W.env.SAVES.m.get("a/" + u.uid + ".json").body).gen, key = await W.L.c.acctKey(W.env, u.uid, gen); assert.ok(dump.includes(key), "對照：資料庫裡有這個識別"); for (const [n, s] of [["uid", u.uid], ["gen", gen], ["內部識別", key], ["sub", u.sub], ["郵件", "SECRET-MAIL"]]) assert.ok(!all.includes(s), "回應洩漏 " + n); for (const s of [u.uid, u.sub, "SECRET-MAIL", code]) assert.ok(!dump.includes(s), "資料庫存了不該存的"); }
});

test("版本號：沒變就只回 same＋掛盤、讀得少；加入、薦譜、撤下、踢人、換社長都會變", async () => {
  const W = await world(), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), code = await W.invite(a, cid); let v = is(await W.c(a, "GET", "c/" + cid), 200).v; assert.match(v, /^[0-9a-f]{16}$/);
  const quiet = async () => { const n = W.db.log.length, d = is(await W.c(a, "GET", `c/${cid}?v=${v}`), 200); assert.equal(d.same, true); assert.ok(!("members" in d) && !("posts" in d) && Array.isArray(d.live) && d.club.cid === cid); assert.ok(!W.db.log.slice(n).some(s => s.startsWith("SELECT mid,acct,alias")), "沒變就不讀名冊"); }, changed = async why => { const d = is(await W.c(a, "GET", `c/${cid}?v=${v}`), 200); assert.ok(!d.same && d.v !== v && d.members && d.posts, why); v = d.v; await quiet(); };
  await quiet(); const bm = is(await W.join(b, code), 200).mid; await changed("加入"); const pid = is(await W.c(b, "POST", `c/${cid}/post`, { book: "canju", game: "zx001" }), 200).pid; await changed("薦譜"); is(await W.c(b, "PUT", `c/${cid}/live`, liveBody(phone(), W, cid, bm)), 200); await quiet(); assert.equal(is(await W.c(a, "GET", `c/${cid}?v=${v}`), 200).live.length, 1, "掛盤每次都附");
  is(await W.c(b, "POST", `c/${cid}/unpost`, { pid }), 200); await changed("撤下"); is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: bm }), 200); assert.ok(is(await W.c(a, "GET", `c/${cid}?v=${v}`), 200).offer, "移交每次都附"); is(await W.c(b, "POST", `c/${cid}/accept`), 200); await changed("換社長"); is(await W.c(a, "GET", `c/${cid}?v=x`), 200);
  assert.equal(W.db.rows("SELECT heads FROM club WHERE cid=?", cid)[0].heads, heads(W, cid));
});

test("額度：meta 可以快取；重複動作和猜對邀請碼不寫資料庫；猜錯滿 10 次後只讀不寫；一天最多改 200 次；Cloudflare 次數限制有綁才用、壞了照常", async () => {
  const W = await world(), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), code = await W.invite(a, cid); const bm = is(await W.join(b, code), 200).mid, body = liveBody(phone(), W, cid, bm); is(await W.c(b, "PUT", `c/${cid}/live`, body), 200); is(await W.c(b, "POST", "official", {}), 200); is(await W.c(b, "POST", "block", { cid, mid: is(await W.c(a, "GET", "me"), 200).clubs[0].me.mid }), 200); is(await W.c(b, "POST", "report", { kind: "club", cid, reason: "name" }), 200);
  const r = await W.L.w.default.fetch(new Request("https://x.example/v1/club/meta"), W.env); assert.equal(r.headers.get("cache-control"), "public, max-age=300"); const m = await W.L.w.default.fetch(new Request("https://x.example/v1/club/me", { headers: { Authorization: "Bearer " + a.s } }), W.env); assert.equal(m.headers.get("cache-control"), "no-store");
  const before = W.db.dump(), am = is(await W.c(a, "GET", "me"), 200).clubs[0].me.mid;
  for (const [m2, p, x] of [["POST", "peek", { code }], ["POST", "join", { code }], ["POST", "official", {}], ["PUT", `c/${cid}/live`, body], ["POST", "block", { cid, mid: am }], ["POST", "report", { kind: "club", cid, reason: "name" }], ["PUT", "me", { kid: false }], ["PUT", "me", { rules: 1, kid: false }], ["POST", "unblock", { bid: "AAAAAAAAAAAA" }]]) { const n = W.db.log.length; is(await W.c(b, m2, p, x), 200, null, p); assert.ok(!W.db.log.slice(n).some(s => /^(INSERT|UPDATE|DELETE)/.test(s) && !(p === "unblock" && s.startsWith("DELETE"))), p + " 不該寫：" + W.db.log.slice(n)); }
  assert.equal(W.db.dump(), before, "重複動作不能改到任何一列");
  for (let i = 0; i < 11; i++) await W.c(b, "POST", "peek", { code: "AAAAAAA" + "BCDEFGHJKMN"[i] }); const n = W.db.log.length; is(await W.c(b, "POST", "peek", { code: "BBBBBBBB" }), 429, "too_many_codes"); assert.ok(!W.db.log.slice(n).some(s => /^(INSERT|UPDATE|DELETE)/.test(s)));
  W.db.db.prepare("UPDATE club_limit SET n=200 WHERE acct=? AND k='w'").run(await acctOf(W, a)); is(await W.c(a, "POST", `c/${cid}/invite`), 429, "daily_limit"); is(await W.c(a, "GET", "c/" + cid), 200); is(await W.c(a, "PUT", "me", { kid: true }), 200, null, "上鎖不能被次數擋住"); await jump(W, DAY, a); is(await W.c(a, "PUT", "me", { kid: false }), 200); is(await W.c(a, "POST", `c/${cid}/invite`), 200);
  W.env.CLUB_RL = { limit: async () => ({ success: false }) }; is(await W.c(b, "GET", "me"), 429, "rate_limited"); W.env.CLUB_RL = { limit: async () => { throw new Error("x"); } }; is(await W.c(b, "GET", "me"), 200);
});

test("對局代號：跟 net.js 現行版和三份舊版的產生方式一致，實際各產生 2,000 個都收得進來", async () => {
  const { c } = await load(), src = [path.join(__dirname, "..", "src", "net.js"), ...["net-pre-x11-1113.js", "net-x11-1113.js", "net-x2-1113.js"].map(f => path.join(__dirname, "fixtures", f))];
  for (const f of src) { const s = fs.readFileSync(f, "utf8"); assert.ok(s.includes("Math.random().toString(36).slice(2,10)+Date.now().toString(36)"), f + " 的 gid 產生方式變了，okGame 要跟著改"); assert.ok(s.includes('new Date().toISOString().replace(/[:.]/g,"-").slice(0,19)'), f + " 的 id 產生方式變了"); }
  const t = Date.now(), id = new Date(t).toISOString().replace(/[:.]/g, "-").slice(0, 19); for (let i = 0; i < 2000; i++) { const g = Math.random().toString(36).slice(2, 10) + Date.now().toString(36); assert.ok(c.okGame(g, id, Date.now()), g); assert.ok(c.okGame("cup" + crypto.randomBytes(6).toString("hex") + t.toString(36), id, t)); }
  assert.ok(c.okGame((0.5).toString(36).slice(2, 10) + t.toString(36), id, t), "亂數剛好很短");
});
