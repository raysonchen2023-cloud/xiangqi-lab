// 12/23 W520 棋社第一階段：帳號 Worker 的 /v1/club/*（tools/xq-account/club.js、migrations/0001_club.sql）。
// 不連網、不用 wrangler：D1 用 node 內建 sqlite 真的建表、真的跑每一句 SQL（batch＝一筆交易、外鍵開著、參數個數不對就丟錯，跟 D1 一樣），
// R2 用記憶體版，登入走真的 /v1/login（自己產 RSA 金鑰簽 id_token），掛盤簽名用跟 net.js 一樣的 ECDSA P-256。
// 用法：node --test xiangqi-lab/tools/test-club-api-1223.js
"use strict";
const assert = require("node:assert/strict"), test = require("node:test"), fs = require("fs"), os = require("os"), path = require("path"), crypto = require("crypto");
const { pathToFileURL } = require("url"), { DatabaseSync } = require("node:sqlite");
const DIR = path.join(__dirname, "xq-account"), SITE = path.join(__dirname, "..", "site");
const rd = f => fs.readFileSync(path.join(DIR, f), "utf8");
const SCHEMA = rd("migrations/0001_club.sql"), CLUB = rd("club.js");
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
/* 手機的對局金鑰（net.js：raw 65 位元組 base64url 公鑰、r||s 簽名） */
function phone() {
  const k = crypto.generateKeyPairSync("ec", { namedCurve: "P-256" }), j = k.publicKey.export({ format: "jwk" });
  const pk = b64u(Buffer.concat([Buffer.from([4]), Buffer.from(j.x, "base64url"), Buffer.from(j.y, "base64url")]));
  return { pk, sign: msg => b64u(crypto.sign("sha256", Buffer.from(msg), { key: k.privateKey, dsaEncoding: "ieee-p1363" })) };
}
const liveBody = (ph, W, cid, mid, o = {}) => { const x = { gid: "abcd1234xyz", rid: "2026-12-23T03-00-00", seat: "r", ts: W.now(), ...o }; return { ...x, pk: ph.pk, sig: ph.sign(["xq-club-live1", cid, mid, x.gid, x.rid, x.seat, x.ts].join("|")) }; };

/* ---------- 開關與原功能 ---------- */
test("開關關著（沒設、0、有綁 D1 也一樣）：/v1/club/* 跟不存在一樣回 404，一句 SQL 都不跑；wrangler.toml 預設關、沒有真的 D1 設定", async () => {
  for (const over of [{ CLUB_ON: undefined }, { CLUB_ON: "0" }, { CLUB_ON: "true" }]) {
    const W = await world(null, over), u = await W.login("a");
    for (const p of ["meta", "me", "c/AAAAAAAAAA"]) assert.deepEqual((await W.c(u, "GET", p)), { status: 404, j: { error: "not_found" } });
    assert.equal(W.db.log.length, 0);
  }
  const toml = rd("wrangler.toml");
  assert.match(toml, /^CLUB_ON = "0"$/m); assert.ok(!/^\s*\[\[d1_databases\]\]/m.test(toml), "還沒授權建 D1，不能有生效的綁定");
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
    is(await W.c(a, "PUT", `c/${cid}/live`, { ...liveBody(pa, W, cid, am), gid: "othergame99" }), 403, "bad_signature", "簽完改對局代號");
    const L1 = is(await W.c(e, "GET", "c/" + cid), 200).live;
    assert.deepEqual(L1.map(x => [x.mid, x.pk, x.gid, x.seat]), [[am, pa.pk, "abcd1234xyz", "r"]], "名單上只有本人掛的，附公鑰給 App 跟真的對局比對");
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
    is(await W.c(k, "PUT", "me", { kid: false }), 403, "login_again", "拿著手機的小孩不能用舊工作階段解鎖"); const p = await W.login("kid"); is(await W.c(p, "PUT", "me", { kid: false }), 200); assert.equal(is(await W.c(p, "GET", "me"), 200).clubs.length, 1, "解除後社籍還在");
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

/* ---------- 改壞驗證 ---------- */
test("改壞驗證：把每一道檢查各拿掉一個，對應的情境要抓得到（先跑沒改的對照組）", async () => {
  const M = [
    ["社籍跟工作階段綁而不是跟帳號綁", 'const me = await acctKey(env, a.uid, a.acct.gen);\n  if (limited', 'const me = await acctKey(env, a.uid, req.headers.get("Authorization"));\n  if (limited', "crossDevice"],
    ["內頁不看是不是社員", "FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2`, me, cid),", "FROM club c JOIN club_member m ON m.cid=c.cid WHERE c.cid=?2`, me, cid),", "outsider"],
    ["管理動作不看是不是社長", 'const OWNED = "c.cid=?2 AND c.owner=?1 AND', 'const OWNED = "c.cid=?2 AND ?1<>\'\' AND', "kickRight"],
    ["踢人不記黑名單", "AND NOT EXISTS(SELECT 1 FROM club_ban x WHERE x.cid=c.cid AND x.acct=?1 AND x.until>?5)", "", "kickRight"],
    ["邀請碼不看過期", 'if (c.exp <= t) return { res: no(410, "code_expired") };', "", "badCodes"],
    ["撤銷沒有真的刪", "x.q(`DELETE FROM club_invite WHERE cid IN", "x.q(`DELETE FROM club_invite WHERE exp<0 AND cid IN", "badCodes"],
    ["加入不看人數", "AND ${PERSON} AND ${HEADS}<${LIMITS.members} AND ${JOINED}", "AND ${PERSON} AND ${JOINED}", "cap"],
    ["掛盤不驗簽名", "if (!await sigOk(", "if (false && !await sigOk(", "liveFake"],
    ["相信請求自己填的社員代號", "liveMsg({ cid, mid: m.mid,", "liveMsg({ cid, mid: b.mid || m.mid,", "liveFake"],
    ["刪帳號沒清社員", 'q("DELETE FROM club_member WHERE acct=?1", me),', "", "purge"],
    ["刪帳號沒清封鎖名單裡的他", "WHERE acct=?1 OR target=?1\", me)", "WHERE acct=?1\", me)", "purge"],
    ["社長刪帳號沒進入等接任", "UPDATE club SET owner=NULL,orphan_at=?2,", "UPDATE club SET orphan_at=?2,", "ownerGone"],
    ["接任不看是不是社員", " AND EXISTS(SELECT 1 FROM club_member m WHERE m.cid=?2 AND m.acct=?1) RETURNING cid`, x.me, x.cid, cut)", " RETURNING cid`, x.me, x.cid, cut)", "ownerGone"],
    ["兒童模式鎖了還能用", 'if (person.kid) return no(403, "kid_mode");', "", "kid"],
    ["解除兒童模式不用重新登入", "person.kid && !b.kid && !fresh", "false", "kid"],
  ];
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "club-mut-"));
  try {
    const copy = async (i, src) => { const d = path.join(root, "m" + i); fs.mkdirSync(d); fs.writeFileSync(path.join(d, "worker.js"), rd("worker.js")); fs.writeFileSync(path.join(d, "club.js"), src); return load(d); };
    const L0 = await copy("0", CLUB);
    for (const s of new Set(M.map(m => m[3]))) await SC[s](L0);
    for (const [i, [name, from, to, s]] of M.entries()) {
      assert.equal(CLUB.split(from).length, 2, "改壞「" + name + "」要剛好對到一處");
      let caught = null; try { await SC[s](await copy(i + 1, CLUB.replace(from, () => to))); } catch (e) { caught = e; }
      assert.ok(caught && caught.code === "ERR_ASSERTION", "改壞「" + name + "」沒被 " + s + " 抓到：" + (caught && caught.stack));
      console.log("改壞 " + (i + 1) + "：" + name + "（" + from.slice(0, 50).replace(/\n/g, " ") + " → " + (to.slice(0, 50).replace(/\n/g, " ") || "拿掉") + "）→ " + s + " 抓到：" + String(caught.message).split("\n")[0].slice(0, 90));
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
  is(await W.c(a, "POST", `c/${r1.cid}/leave`), 200); assert.equal(is(await W.c(a, "POST", "official", {}), 200).seq, 1);
  for (const [m, p, b] of [["POST", "invite"], ["POST", "kick", { mid: "AAAAAAAAAAAA" }], ["POST", "dissolve"]]) is(await W.c(a, m, `c/${r1.cid}/${p}`, b), 403, "not_owner"); is(await W.c(a, "POST", `c/${r1.cid}/claim`), 409);
});

test("薦譜：只收官方棋譜代號與固定評語、同盤 7 天不重複、每人每天 3 盤（撤下也算）、每社留最新 30 筆；本人和社長能撤", async () => {
  const W = await world(), a = await W.user("amy"), b = await W.user("bob"), cid = await W.club(a), code = await W.invite(a, cid); is(await W.join(b, code), 200); const P = (u, book, game, note) => W.c(u, "POST", `c/${cid}/post`, { book, game, ...(note ? { note } : {}) });
  for (const x of [["pvp", "g1"], ["juzhongmi", "../x"], ["juzhongmi", "加我"], ["juzhongmi", ""], ["juzhongmi", "jq001", "自己寫"]]) is(await P(a, ...x), 400, "bad_request");
  const p1 = is(await P(a, "juzhongmi", "jq001", "mate"), 200).pid; is(await P(b, "juzhongmi", "jq001"), 409, "already_posted"); is(await P(a, "juzhongmi", "jq002"), 200); is(await P(a, "juzhongmi", "jq003"), 200);
  const p4 = is(await P(b, "juzhongmi", "jq004"), 200).pid; is(await W.c(b, "POST", `c/${cid}/unpost`, { pid: p1 }), 403, "not_owner"); is(await W.c(a, "POST", `c/${cid}/unpost`, { pid: p4 }), 200); is(await W.c(a, "POST", `c/${cid}/unpost`, { pid: p1 }), 200); is(await P(a, "juzhongmi", "jq009"), 429, "post_limit", "撤下不退名額"); is(await P(await W.user("eve"), "juzhongmi", "jq010"), 403, "not_member");
  W.tick(DAY); for (let i = 0; i < 33; i++) { W.tick(8 * 3600e3 + 1); is(await P(a, "canju", "zx" + (100 + i)), 200, null, "第 " + i); a.s = (await W.login("amy")).s; } const ps = is(await W.c(a, "GET", "c/" + cid), 200).posts; assert.equal(ps.length, 30); assert.equal(ps[0].game, "zx132"); assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_post")[0].n, 30);
  let n = 0; for (const { key } of JSON.parse(fs.readFileSync(path.join(SITE, "data", "books.json"), "utf8"))) { assert.ok(W.L.c.BOOKS.includes(key), key); const f = path.join(SITE, "data", key + ".json"); if (fs.existsSync(f)) for (const it of JSON.parse(fs.readFileSync(f, "utf8")).items) { assert.match(String(it.id), /^[A-Za-z0-9_-]{1,40}$/); n++; } } assert.ok(n > 4000, "真的棋譜代號都收得進來：" + n);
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
  const r = is(await W.c(a, "POST", "report", { kind: "post", cid, ref: pid, reason: "other" }), 200); assert.match(r.rid, /^C[A-Z0-9]{9}$/); assert.equal(is(await W.c(a, "POST", "report", { kind: "post", cid, ref: pid, reason: "scam" }), 200).rid, r.rid); is(await W.c(e, "POST", "report", { kind: "club", cid, reason: "name" }), 403, "not_member"); is(await W.c(e, "POST", "report", { kind: "club", code, reason: "name" }), 200); is(await W.c(a, "POST", "report", { kind: "club", cid, reason: "自己寫" }), 400); assert.equal(W.db.rows("SELECT COUNT(*) AS n FROM club_report")[0].n, 2);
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
