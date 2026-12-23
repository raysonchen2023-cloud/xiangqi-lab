// 12/23 W520 棋社檢舉管理：/v1/club/admin/*（xq-account/club.js 檔尾、migrations/0002_club_admin.sql）和本機工具 club-admin.js。
// 測試環境跟 test-club-api2-1223.js 一樣（node 內建 sqlite 真跑 SQL、記憶體版 R2、真的登入流程）；密鑰都是假的，不讀 ~/.cloudflare，工具只連本機測試伺服器。
// 用法：node --test xiangqi-lab/tools/test-club-admin-1223.js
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

const http = require("http"), { spawn } = require("child_process"), TOOL = path.join(__dirname, "club-admin.js");
const KEY = "test-only-club-admin-key-" + "x".repeat(20);
let ipn = 0;
/* 管理端點：每次換一個位址，次數限制另外測 */
async function adm(W, method, p, body, { key = KEY, ip = "7.7." + (ipn >> 8) + "." + (ipn++ & 255), head = {} } = {}) {
  const r = await W.L.w.default.fetch(new Request("https://x.example/v1/club/admin/" + p, { method, headers: { "CF-Connecting-IP": ip, ...(key === null ? {} : { "X-Club-Admin": key }), ...head }, ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }) }), W.env), txt = await r.text();
  W.adm.push(txt); return { status: r.status, j: JSON.parse(txt), h: r.headers };
}
const aw = async (L, over) => { const W = await world(L, { CLUB_ADMIN_KEY: KEY, ...over }); W.adm = []; W.act = (n, b, o) => adm(W, "POST", n, { by: "ray", ...b }, o); W.see = (p, o) => adm(W, "GET", p, undefined, o); return W; };
/* 一間社：甲是社長，乙有一則薦譜和掛盤，丙檢舉乙 */
async function scene(L, over) {
  const W = await aw(L, over), a = await W.user("amy"), b = await W.user("bob"), c = await W.user("cat"), cid = await W.club(a), code = await W.invite(a, cid);
  const bm = is(await W.join(b, code), 200).mid, cm = is(await W.join(c, code), 200).mid, am = W.db.rows("SELECT mid FROM club_member WHERE cid=? ORDER BY n", cid)[0].mid;
  const pid = is(await W.c(b, "POST", `c/${cid}/post`, { book: "canju", game: "zx001" }), 200).pid || W.db.rows("SELECT pid FROM club_post")[0].pid;
  is(await W.c(b, "PUT", `c/${cid}/live`, liveBody(phone(), W, cid, bm)), 200);
  const rid = is(await W.c(c, "POST", "report", { kind: "post", cid, ref: pid, reason: "harass" }), 200).rid;
  return { W, a, b, c, cid, code, am, bm, cm, pid, rid, no: 1001, A: await acctOf(W, a), B: await acctOf(W, b), C: await acctOf(W, c) };
}
const one = (W, sql, ...v) => W.db.rows(sql, ...v)[0], logs = W => one(W, "SELECT COUNT(*) AS n FROM club_log").n;

const SC = {
  async auth(L) {   /* 密鑰錯、沒帶、沒設、太短；次數 */
    const s = await scene(L), { W } = s, ip = "1.2.3.4";
    for (const on of ["1", "0"]) { W.env.CLUB_ON = on; is(await W.see("reports", { key: null }), 404, "not_found", "沒帶標頭"); }
    for (const k of [KEY + "x", KEY.slice(0, -1), KEY.toUpperCase(), "x"]) is(await W.see("reports", { key: k }), 401, "bad_key", "壞密鑰 " + k.length);
    for (const k of [undefined, "", "short", "x".repeat(31)]) { W.env.CLUB_ADMIN_KEY = k; const n = W.db.log.length; for (const p of ["reports", "log"]) is(await W.see(p, { key: k || KEY }), 404, "not_found", "沒設密鑰"); is(await W.act("freeze", { no: s.no }), 404, "not_found"); assert.equal(W.db.log.length, n, "一句 SQL 都不能跑"); }
    W.env.CLUB_ADMIN_KEY = KEY; assert.equal(one(W, "SELECT state FROM club").state, "ok");
    for (let i = 0; i < 5; i++) is(await W.see("reports", { key: "wrong", ip }), 401, "bad_key"); is(await W.see("reports", { ip }), 429, "rate_limited", "錯 5 次之後，對的也不收");
    is(await W.see("reports"), 200, null, "別的位址不受影響"); W.L.w.__test.reset(); W.tick(14 * MIN); is(await W.see("reports", { ip }), 429); W.tick(MIN); is(await W.see("reports", { ip }), 200, null, "15 分鐘後恢復");
    for (let i = 0; i < 5; i++) await W.see("reports", { key: "wrong", ip: "2001:db8:1:2:" + i + "::1" }); is(await W.see("reports", { ip: "2001:db8:1:2:ffff::9" }), 429, "rate_limited", "IPv6 同一戶換位址");
    for (const [i, n] of ["2001:db8::1:0:0:1", "2001:DB8:0:0:2::", "2001:0db8:0000:0000:3::4", "2001:db8::4:5:6:7", "2001:db8::9"].entries()) is(await W.see("reports", { key: "wrong", ip: n }), 401, "bad_key", "縮寫 " + i); is(await W.see("reports", { ip: "2001:db8::abcd:1:2:3" }), 429, "rate_limited", "縮寫的 IPv6 也要認出同一戶"); is(await W.see("reports", { ip: "2001:db8:0:1::1" }), 200, null, "隔壁戶不受影響");
    for (const n of ["::ffff:203.0.113.7", "::FFFF:cb00:7107", "203.0.113.7", "0:0:0:0:0:ffff:203.0.113.7", "::ffff:203.0.113.7"]) is(await W.see("reports", { key: "wrong", ip: n }), 401, "bad_key", n); is(await W.see("reports", { ip: "203.0.113.7" }), 429, "rate_limited", "IPv4 對映位址就是那個 IPv4"); is(await W.see("reports", { ip: "::ffff:203.0.113.8" }), 200, null, "別的 IPv4 不能被連累");
    assert.deepEqual(["2001:db8::", "::1", "::", "fe80::1", "1:2:3::", "1:2:3:4:5:6:7::", "::2:3:4:5:6:7:8", "1:2:3:4:5:6:1.2.3.4", "2001:db8::ffff:1.2.3.4", "1.2.3.4", null].map(W.L.c.ipKey), ["2001:db8:0:0", "0:0:0:0", "0:0:0:0", "fe80:0:0:0", "1:2:3:0", "1:2:3:4", "0:2:3:4", "1:2:3:4", "2001:db8:0:0", "1.2.3.4", "?"]);
    const all = await Promise.all(Array.from({ length: 12 }, () => W.see("reports", { key: "wrong", ip: "5.5.5.5" }))); assert.equal(all.filter(r => r.status === 401).length, 5, "同時送很多個也只給 5 次");
    W.L.w.__test.reset(); let n = 0; for (let i = 0; i < 61; i++) n += (await W.see("bans", { ip: "6.6.6.6" })).status === 200; assert.equal(n, 60, "每分鐘 60 次");
    const o = await W.see("reports", { head: { Origin: "https://localhost" } }); assert.ok(!/x-club-admin/i.test(o.h.get("Access-Control-Allow-Headers") || ""));
    const pre = await W.L.w.default.fetch(new Request("https://x.example/v1/club/admin/reports", { method: "OPTIONS", headers: { Origin: "https://localhost" } }), W.env); assert.ok(!/x-club-admin/i.test(pre.headers.get("Access-Control-Allow-Headers") || ""), "網頁不能帶這個標頭");
  },
  async off(L) {   /* 棋社關著也能處理；D1 沒綁或壞掉回 503，登入照常 */
    const s = await scene(L), { W } = s; W.env.CLUB_ON = "0"; assert.equal(is(await W.see("reports"), 200).reports.length, 1); is(await W.act("freeze", { no: s.no }), 200); is(await W.c(s.a, "GET", "me"), 404, "not_found");
    W.db.down = true; is(await W.see("reports"), 503, "club_down"); W.db.down = false; W.env.CLUB_DB = undefined; is(await W.see("reports"), 503, "club_down"); await W.login("zoe");
  },
  async list(L) {   /* 檢舉清單：現況、累計、翻頁、結案後不見、重開 */
    const s = await scene(L), { W } = s; is(await W.c(s.c, "POST", "report", { kind: "member", cid: s.cid, ref: s.bm, reason: "scam" }), 200); is(await W.c(s.a, "POST", "report", { kind: "member", cid: s.cid, ref: s.bm, reason: "cheat" }), 200); is(await W.c(s.c, "POST", "report", { kind: "live", cid: s.cid, ref: s.bm, reason: "cheat" }), 200); is(await W.c(s.b, "POST", "report", { kind: "club", cid: s.cid, reason: "name" }), 200);
    const by = k => is0.reports.filter(r => r.kind === k); let is0 = is(await W.see("reports"), 200); assert.equal(is0.reports.length, 5); assert.equal(is0.next, null);
    const p = by("post")[0]; assert.equal(p.rid, s.rid); assert.deepEqual([p.no, p.reason, p.detail.book, p.detail.game, p.now.post, p.now.member.mid, p.now.member.owner, p.now.club.state, p.now.club.count, p.now.banned], [1001, "harass", "canju", "zx001", true, s.bm, false, "ok", 3, null]);
    assert.deepEqual(p.times, { item: 1, person: 4, reporters: 2 }); assert.deepEqual(by("member")[0].times, { item: 2, person: 4, reporters: 2 }); assert.equal(by("live")[0].now.live, W.now() + 10 * MIN); assert.deepEqual([by("club")[0].detail.name, by("club")[0].now.member.owner], ["zhulin", true]);
    const p0 = W.db.rows("SELECT * FROM club_post"), up = is(await W.act("unpost", { no: s.no, pid: s.pid }), 200); is(await W.act("undo", { id: up.id }), 200); assert.deepEqual(W.db.rows("SELECT * FROM club_post"), p0, "撤掉的薦譜能原樣復原"); is(await W.act("unpost", { no: s.no, pid: s.pid }), 200); is0 = is(await W.see("reports"), 200); assert.equal(by("post")[0].now.post, false);
    const done = () => one(W, "SELECT done FROM club_report WHERE rid=?", s.rid).done, j = is(await W.act("close", { rid: s.rid, result: "reject" }), 200).id; assert.equal(done(), 2, "不成立要跟處理了分得開"); is(await W.act("undo", { id: j }), 200); assert.equal(done(), 0);
    const g = is(await W.act("close", { rid: s.rid, result: "done" }), 200).id; assert.equal(done(), 1); is0 = is(await W.see("reports"), 200); assert.equal(by("post").length, 0); assert.equal(by("member")[0].times.person, 4, "已結案的也算累計"); is(await W.act("close", { rid: s.rid, result: "reject" }), 409, "nothing_to_do"); is(await W.act("undo", { id: g }), 200); is0 = is(await W.see("reports"), 200); assert.equal(by("post").length, 1);
    W.db.db.prepare("DELETE FROM club").run(); is0 = is(await W.see("reports"), 200); assert.deepEqual([is0.reports.length, is0.reports[0].now.club, is0.reports[0].now.member], [5, null, null], "社解散了，檢舉還要看得到");
    for (let i = 0; i < 60; i++) W.db.db.prepare("INSERT INTO club_report(rid,at,no,kind,ref,reason,detail) VALUES(?,?,1,'club','X','name','zhulin')").run("CZZZZZZZ" + (10 + i), T0 - ((i + 1) >> 1)); const p1 = is(await W.see("reports"), 200), p2 = is(await W.see("reports?after=" + p1.next), 200); assert.deepEqual([p1.reports.length, p2.reports.length, p2.next, new Set([...p1.reports, ...p2.reports].map(r => r.rid)).size], [50, 15, null, 65], "翻頁不漏不重複");
  },
  async freeze(L) {
    const s = await scene(L), { W } = s, g = is(await W.act("freeze", { no: s.no, rid: s.rid }), 200); is(await W.c(s.b, "POST", `c/${s.cid}/post`, { book: "canju", game: "zx002" }), 409, "club_frozen"); is(await W.act("freeze", { no: s.no }), 409, "nothing_to_do"); assert.equal(logs(W), 1, "沒動到東西不留紀錄");
    is(await W.act("undo", { id: g.id }), 200); is(await W.c(s.b, "GET", `c/${s.cid}`), 200); assert.equal(one(W, "SELECT state FROM club").state, "ok"); is(await W.act("undo", { id: g.id }), 409, "cannot_undo", "不能復原兩次");
    is(await W.act("freeze", { no: s.no }), 200); is(await W.call(s.a, "DELETE", "/v1/account"), 200); is(await W.act("thaw", { no: s.no }), 200); assert.equal(one(W, "SELECT state FROM club").state, "orphan", "社長刪帳號了，恢復後等人接任");
    const l = is(await W.see("log"), 200).log; assert.deepEqual(l.map(e => [e.act, e.by]), [["thaw", "ray"], ["freeze", "ray"], ["undo", "ray"], ["freeze", "ray"]]); assert.deepEqual([l[3].rid, l[3].undone, l[2].undo, l[3].no], [s.rid, true, g.id, 1001]);
  },
  async remove(L) {   /* 移出：名單、薦譜、掛盤都不見，30 天不能回來；復原接回同一個人 */
    const s = await scene(L), { W } = s, before = W.db.rows("SELECT * FROM club_member WHERE cid=? AND acct=?", s.cid, s.B), post = W.db.rows("SELECT * FROM club_post");
    const g = is(await W.act("remove", { no: s.no, mid: s.bm }), 200); assert.deepEqual([g.acct, g.effect.posts, g.effect.owner], [s.B, 1, 0]); assert.equal(heads(W, s.cid), 2); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_post").n + one(W, "SELECT COUNT(*) AS n FROM club_live").n, 0); is(await W.join(s.b, s.code), 403, "removed"); assert.equal(one(W, "SELECT until FROM club_ban").until, W.now() + 30 * DAY);
    is(await W.act("undo", { id: g.id }), 200); assert.deepEqual(W.db.rows("SELECT * FROM club_member WHERE cid=? AND acct=?", s.cid, s.B), before); assert.deepEqual(W.db.rows("SELECT * FROM club_post"), post); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_ban").n, 0); assert.equal(one(W, "SELECT heads FROM club").heads, 3);
    /* 位子滿了不能硬塞回去 */
    const g2 = is(await W.act("remove", { no: s.no, mid: s.bm }), 200); fill(W, s.cid, 28); is(await W.act("undo", { id: g2.id }), 409, "cannot_undo", "滿 30 人"); assert.equal(heads(W, s.cid), 30);
  },
  async cap3(L) {   /* 移出後他又加入 3 社：復原會變 4 社，不行；退掉一社就可以 */
    const s = await scene(L), { W } = s, g = is(await W.act("remove", { no: s.no, mid: s.bm }), 200), cids = [];
    for (const [i, n] of ["songfeng", "tingyu", "linjiang"].entries()) { const o = await W.user("own" + i), cid = await W.club(o, n); is(await W.join(s.b, await W.invite(o, cid)), 200); cids.push(cid); }
    is(await W.act("undo", { id: g.id }), 409, "cannot_undo", "已經 3 社"); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_member WHERE acct=?", s.B).n, 3); is(await W.c(s.b, "POST", `c/${cids[0]}/leave`), 200); is(await W.act("undo", { id: g.id }), 200); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_member WHERE acct=?", s.B).n, 3);
  },
  async atomic(L) {   /* 紀錄和動作是同一筆交易：動作做到一半失敗，紀錄也不能留、什麼都不能變 */
    const s = await scene(L), { W } = s, stop = async (table, op, name, b) => { const d0 = W.db.dump(); W.db.db.exec(`CREATE TRIGGER zz BEFORE ${op} ON ${table} BEGIN SELECT RAISE(ABORT,'stop'); END`); is(await W.act(name, b), 503, "club_down", name); W.db.db.exec("DROP TRIGGER zz"); assert.equal(W.db.dump(), d0, name + "：失敗不能留下紀錄或做一半"); };
    const R = { no: s.no, mid: s.bm }, BAN = { acct: s.B, days: 3 };
    for (const [t, op, n, b] of [["club", "UPDATE", "freeze", { no: s.no }], ["club_member", "DELETE", "remove", R], ["club_post", "DELETE", "unpost", { no: s.no, pid: s.pid }], ["club_live", "DELETE", "ban", BAN], ["club_report", "UPDATE", "close", { rid: s.rid, result: "done" }]]) await stop(t, op, n, b);
    const g = is(await W.act("remove", R), 200); await stop("club_post", "INSERT", "undo", { id: g.id }); is(await W.act("undo", { id: g.id }), 200, null, "失敗過還是能再復原");
  },
  async removeOwner(L) {   /* 社長被移出：等社員接任；復原還他社長，已經有人接就只接回社員；只剩一人不做 */
    const s = await scene(L), { W } = s, g = is(await W.act("remove", { no: s.no, mid: s.am }), 200); assert.equal(g.effect.owner, 1); assert.deepEqual(one(W, "SELECT owner,state,orphan_at FROM club"), { owner: null, state: "orphan", orphan_at: W.now() }); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_invite").n, 0);
    is(await W.act("undo", { id: g.id }), 200); assert.deepEqual(one(W, "SELECT owner,state,orphan_at FROM club"), { owner: s.A, state: "ok", orphan_at: null });
    const g2 = is(await W.act("remove", { no: s.no, mid: s.am }), 200); W.db.db.prepare("UPDATE club SET owner=?,state='ok',orphan_at=NULL").run(s.B); is(await W.act("undo", { id: g2.id }), 200); assert.equal(one(W, "SELECT owner FROM club").owner, s.B, "不能搶回來");
    const d = await W.user("dan"); await W.club(d, "songfeng"); is(await W.act("remove", { no: 1002, mid: one(W, "SELECT mid FROM club_member m JOIN club c ON c.cid=m.cid WHERE c.no=2").mid }), 409, "last_member"); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club").n, 2);
  },
  async official(L) {   /* 官方社移出：不會再被排回同一間 */
    const W = await aw(L), a = await W.user("amy"), b = await W.user("bob"), o = is(await W.c(a, "POST", "official", {}), 200); is(await W.c(b, "POST", "official", {}), 200); is(await W.act("remove", { no: 1001, mid: o.mid || one(W, "SELECT mid FROM club_member WHERE n=1").mid }), 200);
    const n = is(await W.c(a, "POST", "official", {}), 200); assert.notEqual(n.cid, o.cid, "被移出的那一間 30 天內不能再進去");
  },
  async ban(L) {   /* 停用帳號：所有端點都擋、掛盤馬上拿下、到期自己恢復 */
    const s = await scene(L), { W } = s, g = is(await W.act("ban", { rid: s.rid, days: 7 }), 200), until = W.now() + 7 * DAY; assert.deepEqual([g.acct, g.effect.until], [s.B, until], "給檢舉代號＝被檢舉的人"); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_live").n, 0);
    for (const [m, p, b] of [["GET", `c/${s.cid}`], ["POST", "create", { name: "zhulin", seal: "yun", alias: "qike" }], ["POST", "join", { code: s.code }], ["POST", "official", {}], ["POST", `c/${s.cid}/post`, { book: "canju", game: "zx003" }], ["PUT", `c/${s.cid}/live`, liveBody(phone(), W, s.cid, s.bm)], ["POST", "report", { kind: "club", cid: s.cid, reason: "name" }], ["POST", `c/${s.cid}/leave`]]) assert.deepEqual(is(await W.c(s.b, m, p, b), 403, "club_banned", p), { error: "club_banned", until });
    assert.deepEqual(is(await W.c(s.b, "GET", "me"), 200), { rules: 1, agreed: true, kid: false, banned: { until }, clubs: [], offers: [] }); is(await W.c(s.b, "GET", "meta"), 200); is(await W.c(s.b, "PUT", "me", { kid: true }), 200, null, "停用中還是要能鎖兒童模式"); is(await W.c(s.b, "POST", "create", {}), 403, "kid_mode"); W.db.db.prepare("UPDATE club_person SET kid=0").run();
    is(await W.call(s.b, "PUT", "/v1/save", { baseVersion: 0, summary: {}, data: "X" }), 200, null, "登入、存檔不受影響"); is(await W.c(s.c, "GET", `c/${s.cid}`), 200, null, "別人不受影響"); assert.deepEqual(is(await W.see("bans"), 200).bans.map(x => [x.acct, x.until]), [[s.B, until]]);
    /* 再停用一次、復原＝回到前一次的期限 */
    const g2 = is(await W.act("ban", { acct: s.B, days: 30 }), 200); assert.equal(g2.effect.prev, until); is(await W.act("undo", { id: g.id }), 409, "cannot_undo", "後面還有動作"); is(await W.act("undo", { id: g2.id }), 200); assert.equal(one(W, "SELECT until FROM club_banned").until, until);
    const u = is(await W.act("unban", { acct: s.B }), 200); is(await W.c(s.b, "GET", `c/${s.cid}`), 200); is(await W.c(s.b, "PUT", `c/${s.cid}/live`, liveBody(phone(), W, s.cid, s.bm)), 200); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_live").n, 1); is(await W.act("undo", { id: u.id }), 200); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_live").n, 0, "恢復停用要把解除期間掛的盤拿下"); is(await W.c(s.b, "GET", `c/${s.cid}`), 403, "club_banned"); W.tick(7 * DAY - 1); s.b.s = (await W.login("bob")).s; is(await W.c(s.b, "GET", `c/${s.cid}`), 403, "club_banned"); W.tick(1); is(await W.c(s.b, "GET", `c/${s.cid}`), 200, null, "到期自己恢復"); is(await W.c(s.b, "POST", `c/${s.cid}/post`, { book: "canju", game: "zx004" }), 200, null, "寫入也恢復"); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_banned").n, 0);
    is(await W.act("ban", { acct: "0".repeat(64), days: 1 }), 409, "nothing_to_do", "沒有這個人");
  },
  async race(L) {   /* 他進門時還沒停用、寫入前一刻被停用：寫入要落空 */
    const s = await scene(L), { W } = s, tries = [["POST", `c/${s.cid}/post`, { book: "canju", game: "zx005" }], ["POST", "official", {}], ["POST", "create", { name: "songfeng", seal: "yun", alias: "qike" }]];
    for (const [m, p, body] of tries) {
      const batch = W.db.batch, prep = W.db.prepare; let gate = 0;
      W.db.prepare = sql => { const st = prep(sql); if (!/FROM club_person/.test(sql) || !/AS ban/.test(sql)) return st; return { ...st, bind: (...v) => { const x = st.bind(...v); return { ...x, first: async () => { const r = await x.first(); if (!gate++) W.db.db.prepare("INSERT INTO club_banned VALUES(?,?,?)").run(s.B, W.now() + DAY, W.now()); return r; } }; } }; };
      const n = () => JSON.stringify([W.db.rows("SELECT * FROM club_post"), W.db.rows("SELECT cid,acct FROM club_member"), W.db.rows("SELECT cid,owner FROM club")]), b0 = n(); const r = await W.c(s.b, m, p, body);
      W.db.prepare = prep; W.db.batch = batch; assert.equal(gate > 0, true, "閘門有用到"); assert.notEqual(r.status, 200, p + " 不能成功"); assert.equal(n(), b0, p + " 停用後不能寫進去"); W.db.db.prepare("DELETE FROM club_banned").run();
    }
    /* 兩個管理動作同時：只有一個算數、紀錄只有一筆 */
    const r1 = await Promise.all([W.act("remove", { no: s.no, mid: s.bm }), W.act("remove", { no: s.no, mid: s.bm })]); assert.deepEqual(r1.map(r => r.status).sort(), [200, 409]); assert.equal(logs(W), 1);
    const g = r1.find(r => r.status === 200).j.id, r2 = await Promise.all([W.act("undo", { id: g }), W.act("undo", { id: g })]); assert.deepEqual(r2.map(r => r.status).sort(), [200, 409]); assert.equal(heads(W, s.cid), 3);
  },
  async erase(L) {   /* 刪帳號：停用列、紀錄裡的身分和內容都清掉，之後不能復原；新身分不帶舊停用（已知限制） */
    const s = await scene(L), { W } = s, u = is(await W.act("unpost", { no: s.no, pid: s.pid }), 200), r = is(await W.act("remove", { no: s.no, mid: s.bm }), 200); is(await W.act("ban", { acct: s.B, days: 9 }), 200); is(await W.act("freeze", { no: s.no }), 200);
    is(await W.call(s.b, "DELETE", "/v1/account"), 200); const d = W.db.dump().split("\n").filter(l => !l.startsWith("club_gone[")).join("\n"); assert.ok(!d.includes(s.B), "除了 30 天的刪除記號，不能還有他的雜湊"); assert.ok(!W.db.rows("SELECT * FROM club_log").some(l => JSON.stringify(l).includes(s.bm)), "社員代號也不能留在紀錄裡"); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_banned").n, 0); assert.equal(logs(W), 4, "做過什麼要留著");
    for (const id of [u.id, r.id]) is(await W.act("undo", { id }), 409, "cannot_undo"); assert.equal(is(await W.see("log"), 200).log.length, 4); is(await W.act("ban", { acct: s.B, days: 1 }), 409, "nothing_to_do", "刪掉的帳號不能再寫回來"); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_banned").n, 0);
    for (const last of ["ban", "unban"]) { const z = await scene(L); let g = is(await z.W.act("ban", { acct: z.B, days: 9 }), 200); if (last === "unban") g = is(await z.W.act("unban", { acct: z.B }), 200); is(await z.W.call(z.b, "DELETE", "/v1/account"), 200); is(await z.W.act("undo", { id: g.id }), 409, "cannot_undo", "刪帳後不能復原 " + last); assert.equal(one(z.W, "SELECT COUNT(*) AS n FROM club_banned").n, 0); }
  },
  async sweep(L) {
    const s = await scene(L), { W } = s; is(await W.act("ban", { acct: s.B, days: 1 }), 200); W.tick(2 * DAY); await W.sweep(); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_banned").n, 0); assert.equal(logs(W), 1); W.tick(179 * DAY); await W.sweep(); assert.equal(logs(W), 0, "紀錄 180 天後清掉");
  },
  async bad(L) {   /* 壞樣本：格式不對一律 400，不動資料；預覽不改東西 */
    const s = await scene(L), { W } = s, d0 = W.db.dump();
    for (const [n, b] of [["freeze", {}], ["freeze", { no: "1001" }], ["freeze", { no: 1000 }], ["freeze", { no: 1001.5 }], ["freeze", { no: [1001] }], ["remove", { no: 1001, mid: ["A"] }], ["remove", { no: 1001, mid: "' OR 1=1 --" }], ["unpost", { no: 1001 }], ["ban", { acct: s.B }], ["ban", { acct: s.B, days: 0 }], ["ban", { acct: s.B, days: 366 }], ["ban", { acct: s.B, days: "7" }], ["ban", { days: 7 }], ["ban", { acct: s.B.toUpperCase(), days: 7 }], ["unban", {}], ["close", { rid: s.rid }], ["close", { rid: s.rid, result: "ok" }], ["undo", { id: 1 }], ["freeze", { no: 1001, by: "a b" }], ["freeze", { no: 1001, by: "x" }], ["freeze", { no: 1001, by: undefined }], ["freeze", { no: 1001, dry: 1 }], ["freeze", { no: 1001, rid: "x" }]]) is(await W.act(n, b), 400, "bad_request", n + JSON.stringify(b));
    is(await adm(W, "POST", "freeze", "{"), 400); is(await adm(W, "POST", "freeze", "x".repeat(5000)), 413); is(await W.see("freeze"), 405); is(await adm(W, "POST", "reports", {}), 405); is(await adm(W, "DELETE", "freeze"), 405); for (const p of ["nope", "constructor", "__proto__", "undo/x", ""]) is(await W.see(p), 404); is(await W.see("club?no=1"), 400); is(await W.see("club?no=1999"), 404); is(await W.see("reports?after=x"), 400); is(await W.see("log?before=x"), 400); is(await W.act("undo", { id: "G" + "A".repeat(9) }), 404); is(await W.act("freeze", { no: 1999 }), 409, "nothing_to_do");
    for (const [n, b] of [["freeze", { no: 1001 }], ["remove", { no: 1001, mid: s.bm }], ["ban", { acct: s.B, days: 3 }], ["unpost", { no: 1001, pid: s.pid }], ["close", { rid: s.rid, result: "done" }]]) assert.equal(is(await W.act(n, { ...b, dry: true }), 200).dry, true); assert.equal(W.db.dump(), d0, "預覽和壞樣本什麼都不能改");
    is(await W.see("club?no=1001"), 200); is(await W.see("log"), 200); const all = W.adm.join(""); for (const u of [s.a, s.b, s.c]) assert.ok(!all.includes(u.uid) && !all.includes(u.s), "不能有 uid、工作階段"); assert.ok(!/SECRET-MAIL|google|gweb/i.test(all) && !all.includes(KEY));
  },
};
for (const [k, name] of Object.entries({ auth: "驗權：密鑰錯、沒設、太短、錯太多次（含 IPv6、同時送）、網頁帶不進來", off: "棋社關著也能處理檢舉；D1 壞掉只回 503", list: "檢舉清單：現況、累計、翻頁、結案與重開", freeze: "停權、恢復、復原、紀錄", remove: "移出社員：30 天不能回來、復原接回原樣、滿了不硬塞", cap3: "復原移出時他已經加入 3 社", atomic: "動作做到一半失敗：紀錄一起取消，資料原封不動", removeOwner: "移出社長、只剩一人", official: "官方社移出後不排回同一間", ban: "停用帳號：擋下所有端點、到期恢復、復原回前一次期限", race: "競態：寫入前一刻被停用、兩個管理動作同時、同時復原", erase: "刪帳號：停用列和紀錄裡的身分都清掉", sweep: "排程：過期停用、180 天紀錄", bad: "壞樣本、預覽不改資料、不回傳個資" })) test(name, () => SC[k]());

test("本機工具：沒加 --yes 只預覽；密鑰不印出；壞密鑰、不安全網址、沒有密鑰都停下來", async () => {
  const u = /XQ_ACCT_URL="([^"]+)"/.exec(fs.readFileSync(path.join(__dirname, "..", "..", "xiangqi-db", "m", "07m6-acct.js"), "utf8"))[1]; assert.ok(fs.readFileSync(TOOL, "utf8").includes(`|| "${u}")`), "預設網址要跟 App 用的一樣，不然密鑰會送到別的地方");
  const s = await scene(), { W } = s, home = fs.mkdtempSync(path.join(os.tmpdir(), "club-tool-"));
  const srv = http.createServer(async (q, r) => { let b = ""; for await (const c of q) b += c; const x = await W.L.w.default.fetch(new Request("https://x.example" + q.url, { method: q.method, headers: { "CF-Connecting-IP": "8.8." + (ipn >> 8) + "." + (ipn++ & 255), ...(q.headers["x-club-admin"] ? { "X-Club-Admin": q.headers["x-club-admin"] } : {}) }, ...(b ? { body: b } : {}) }), W.env); r.writeHead(x.status); r.end(await x.text()); });
  await new Promise(r => srv.listen(0, "127.0.0.1", r));
  const run = (args, env = {}) => new Promise(done => { const p = spawn(process.execPath, [TOOL, ...args], { env: { PATH: process.env.PATH, HOME: home, USERPROFILE: home, CLUB_ADMIN_URL: "http://127.0.0.1:" + srv.address().port, CLUB_ADMIN_KEY: KEY, ...env } }); let o = ""; p.stdout.on("data", d => o += d); p.stderr.on("data", d => o += d); p.on("close", code => done({ code, o })); });
  try {
    let r = await run(["reports"]); assert.equal(r.code, 0, r.o); assert.ok(r.o.includes(s.rid) && r.o.includes(s.pid) && r.o.includes(s.B)); const d0 = W.db.dump(), all = [r.o];
    for (const a of [["freeze", "1001"], ["remove", "1001", s.bm], ["ban", s.rid, "7"], ["unpost", "1001", s.pid], ["close", s.rid, "done"]]) { r = await run(a); assert.equal(r.code, 0, r.o); assert.match(r.o, /會動到/); assert.match(r.o, /--yes/); all.push(r.o); } assert.equal(W.db.dump(), d0, "沒加 --yes 什麼都不能改");
    r = await run(["ban", s.rid, "7", "--yes", "--by", "ray"]); assert.equal(r.code, 0, r.o); assert.match(r.o, /會動到[\s\S]*做好了/); assert.equal(one(W, "SELECT acct FROM club_banned").acct, s.B); const id = /G[A-Z0-9]{9}/.exec(r.o)[0]; for (const a of [["bans"], ["log"], ["club", "1001"]]) { r = await run(a); assert.equal(r.code, 0, r.o); all.push(r.o); } r = await run(["undo", id, "--yes"]); assert.equal(r.code, 0, r.o); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club_banned").n, 0);
    const bad = "wrong-key-" + "z".repeat(30); r = await run(["reports"], { CLUB_ADMIN_KEY: bad }); assert.equal(r.code, 1); assert.match(r.o, /密鑰不對/); assert.ok(!r.o.includes(bad)); all.push(r.o);
    r = await run(["reports"], { CLUB_ADMIN_KEY: "" }); assert.equal(r.code, 1); assert.match(r.o, /找不到密鑰/); fs.mkdirSync(path.join(home, ".cloudflare")); fs.writeFileSync(path.join(home, ".cloudflare", "club-admin.key"), KEY + "\n"); for (const m of [0o644, 0o640, 0o604, 0o620]) if (process.platform !== "win32") { fs.chmodSync(path.join(home, ".cloudflare", "club-admin.key"), m); r = await run(["reports"], { CLUB_ADMIN_KEY: "" }); assert.equal(r.code, 1, m.toString(8)); assert.match(r.o, /chmod 600/); all.push(r.o); } fs.chmodSync(path.join(home, ".cloudflare", "club-admin.key"), 0o600); r = await run(["reports"], { CLUB_ADMIN_KEY: "" }); assert.equal(r.code, 0, r.o); all.push(r.o);
    r = await run(["reports"], { CLUB_ADMIN_URL: "http://example.com" }); assert.equal(r.code, 1); assert.match(r.o, /https/); for (const a of [["nope"], ["freeze"], ["freeze", "1"], ["ban", s.B, "x"], ["constructor"], ["freeze", "1001", "--force"]]) assert.equal((await run(a)).code, 1, a.join(" "));
    assert.ok(!all.join("").includes(KEY), "密鑰不能印出來");
  } finally { srv.close(); fs.rmSync(home, { recursive: true, force: true }); }
});

test("改壞驗證：把每一道檢查各拿掉一個，對應的情境要抓得到（先跑沒改的對照組）", async () => {
  const M = [
    ["密鑰太短也收", "key.length < 32 ||", "", "auth"],
    ["密鑰只比一部分", "for (let i = 0; i < 32; i++) d |=", "for (let i = 0; i < 0; i++) d |=", "auth"],
    ["錯太多次不擋", "w.n >= BAD_MAX || ", "", "auth"],
    ["比對完才記錯誤次數", ["  w.n++;   /* 先記一次、對了再退：同時送很多個也算得到 */\n", 'return no(401, "bad_key");\n  w.n--;'], ["", '{ w.n++; return no(401, "bad_key"); }'], "auth"],
    ["IPv6 每個位址各算各的", "g.slice(0, 4).map(", "g.map(", "auth"],
    ["管理端點沒有每分鐘上限", ' || limited("adm:" + ip, 60, env)', "", "auth"],
    ["累計漏算已結案", "FROM club_report i WHERE i.target=r.target) AS t2", "FROM club_report i WHERE i.target=r.target AND i.done=0) AS t2", "list"],
    ["翻頁漏掉同一毫秒的", "(r.at>?1 OR (r.at=?1 AND r.rid>?2))", "(r.at>?1 OR (r.at>?1 AND r.rid>?2))", "list"],
    ["停權不看現在狀態", " AND c.state<>'frozen'`, inNo(b.no)]", "`, inNo(b.no)]", "freeze"],
    ["復原不看後面有沒有別的動作", " AND NOT EXISTS(SELECT 1 FROM club_log n WHERE n.subj=l.subj AND n.seq>l.seq)", "", "ban"],
    ["移出沒寫 30 天黑名單", "SELECT cid,acct,?2 FROM club_log WHERE id=?1 ON CONFLICT(cid,acct)", "SELECT cid,acct,?2 FROM club_log WHERE id=?1 AND 0 ON CONFLICT(cid,acct)", "remove"],
    ["復原移出不看人數", "c.cid=l.cid AND c.heads<${LIMITS.members} AND", "c.cid=l.cid AND", "remove"],
    ["復原移出沒接回薦譜", "json_each(l.data,'$.posts') e WHERE l.id=?1", "json_each(l.data,'$.posts') e WHERE l.id=?1 AND 0", "remove"],
    ["復原時搶回別人的社長", "kind='player' AND owner IS NULL AND ${LOG", "kind='player' AND ${LOG", "removeOwner"],
    ["只剩一人也移出", "AND (c.heads>1 OR c.kind='official')", "", "removeOwner"],
    ["官方社又排回同一間", "x.cid=c.cid AND x.acct=?1 AND x.until>?4", "x.cid=c.cid AND x.acct=?1 AND x.until>?4 AND 0", "official"],
    ["停用只擋進門、寫入不擋", " AND NOT EXISTS(SELECT 1 FROM club_banned z WHERE z.acct=?1)", "", "race"],
    ["停用只擋寫入、進門不擋", '      if (person.ban) return no(403, "club_banned", { until: person.ban });\n', "", "ban"],
    ["停用沒拿下掛盤", "ON CONFLICT(acct) DO UPDATE SET until=excluded.until,at=excluded.at`, t],\n      [`DELETE FROM club_live WHERE acct=${LOG(\"acct\")}`]", "ON CONFLICT(acct) DO UPDATE SET until=excluded.until,at=excluded.at`, t]", "ban"],
    ["停用期滿沒恢復", "person.ban && person.ban <= t", "person.ban && 0", "ban"],
    ["刪帳號沒清停用", '    q("DELETE FROM club_banned WHERE acct=?1", me),\n', "", "erase"],
    ["刪帳號後紀錄還認得出人", "UPDATE club_log SET acct=NULL,subj='gone',data=NULL WHERE acct=?1", "UPDATE club_log SET acct=NULL WHERE acct=?1", "erase"],
    ["紀錄不會過期", '["DELETE FROM club_log WHERE at<=?1", t - REPORT_DAYS * DAY]', '["DELETE FROM club_log WHERE at<=?1", 0]', "sweep"],
    ["預覽也真的做", "if (b.dry) {", "if (b.dry && 0) {", "bad"],
    ["IPv6 縮寫沒展開", 'b ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a', "[...a, ...(b || [])]", "auth"],
    ["IPv4 對映位址全算同一個", "g.length === 8 && g[5] === 0xffff &&", "g.length === 9 && g[5] === 0xffff &&", "auth"],
    ["紀錄和動作拆成兩筆交易", "b.by, name, b.rid || null, undo),\n", "b.by, name, b.rid || null, undo),\n  ]); await DB.batch([\n", "atomic"],
    ["復原移出不看 3 社上限", "WHERE j.acct=l.acct AND k.kind=c.kind)<CASE", "WHERE j.acct=l.acct AND k.kind=c.kind)<9+CASE", "cap3"],
    ["不成立存成處理了", 'b.result === "done" ? 1 : 2]', "1]", "list"],
    ["恢復停用時沒拿下掛盤", "ON CONFLICT(acct) DO UPDATE SET until=excluded.until`, t], [`DELETE FROM club_live WHERE acct=${LOG(\"acct\")}`]", "ON CONFLICT(acct) DO UPDATE SET until=excluded.until`, t]", "ban"],
    /* 沒列「拿掉 l.data IS NOT NULL」：結果不會變。data 只有刪帳號會清成 NULL，同一句也把 acct 清成 NULL；移出、撤薦譜、停用、解除停用的復原條件都要 l.acct 對得上，
       停權、恢復、結案的紀錄沒有 acct，刪帳號動不到。所以那一句只是多一道保險；erase 情境驗的是「刪帳後四種動作都不能復原」 */
    ["停用天數不限", "v >= 1 && v <= 365", "v >= 1", "bad"],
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
