// 12/23 W520 棋社後端複驗：每日 200 次用完時，退出、拿下掛盤、檢舉、封鎖、移除照常（另算每分鐘 30 次）；空的收回移交不計次；官方社被停權時退出不冷卻；千秋盃對局代號的格式。
// 測試環境跟 test-club-api-1223.js 一樣（node 內建 sqlite 真跑 SQL、記憶體版 R2、真的登入流程）；那支是既有測試不去改它，所以小工具這裡另放一份。
// 用法：node --test xiangqi-lab/tools/test-club-api2-1223.js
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

const one = (W, sql, ...v) => W.db.rows(sql, ...v)[0];

/* 可重複跑的情境（正本要過、改壞的副本要不過） */
const SC = {
  async safe(L) {   /* 每日 200 次用完：保護自己和棋社的動作照常，別的照擋；這幾個動作另有每分鐘 30 次 */
    const W = await world(L), a = await W.user("amy"), b = await W.user("bob"), c = await W.user("cat"), cid = await W.club(a), code = await W.invite(a, cid), bm = is(await W.join(b, code), 200).mid, cm = is(await W.join(c, code), 200).mid;
    const cap = async u => W.db.db.prepare("INSERT INTO club_limit VALUES(?,'w',?,200) ON CONFLICT(acct,k) DO UPDATE SET n=200").run(await acctOf(W, u), W.now()), used = async u => (W.db.rows("SELECT n FROM club_limit WHERE acct=? AND k='w'", await acctOf(W, u))[0] || { n: 0 }).n;
    is(await W.c(b, "PUT", `c/${cid}/live`, liveBody(phone(), W, cid, bm)), 200);
    /* 空的收回移交不算次數；真的收回才算 */
    const n0 = await used(a); assert.deepEqual(is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: null }), 200), { offer: null }); assert.equal(await used(a), n0, "空的收回移交不能算次數"); is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: bm }), 200); is(await W.c(a, "POST", `c/${cid}/transfer`, { mid: null }), 200); assert.equal(await used(a), n0 + 2); is(await W.c(b, "POST", `c/${cid}/transfer`, { mid: null }), 403, "not_owner");
    await cap(a); await cap(b);
    is(await W.c(b, "POST", `c/${cid}/post`, { book: "canju", game: "zx001" }), 429, "daily_limit"); is(await W.c(a, "POST", `c/${cid}/invite`), 429, "daily_limit"); is(await W.c(b, "PUT", `c/${cid}/live`, liveBody(phone(), W, cid, bm)), 429, "daily_limit");
    is(await W.c(b, "DELETE", `c/${cid}/live`), 200, null, "拿下掛盤不能被擋"); is(await W.c(b, "POST", "report", { kind: "member", cid, ref: cm, reason: "harass" }), 200, null, "檢舉不能被擋"); is(await W.c(b, "POST", "block", { cid, mid: cm }), 200, null, "封鎖不能被擋"); is(await W.c(a, "POST", `c/${cid}/kick`, { mid: cm }), 200, null, "移除不能被擋"); is(await W.c(b, "POST", `c/${cid}/leave`), 200, null, "退出不能被擋"); assert.deepEqual([await used(a), await used(b)], [200, 200], "這幾個不算次數");
    /* 一般寫入把每分鐘 20 次用完，還是拿得下掛盤；但 30 次就停 */
    W.L.w.__test.reset(); let r; for (let i = 0; i < 21; i++) r = await W.call(c, "POST", "/v1/club/unblock", { bid: "AAAAAAAAAAAA" }); is(r, 429, "rate_limited"); const rs = []; for (let i = 0; i < 31; i++) rs.push((await W.call(c, "DELETE", `/v1/club/c/${cid}/live`)).status); assert.deepEqual([rs.filter(x => x === 200).length, rs[30]], [30, 429], "另外算、每分鐘 30 次：" + rs);
  },
  async offFrozen(L) {   /* 官方社被停權 */
    const W = await world(L), a = await W.user("amy"), o = is(await W.c(a, "POST", "official", {}), 200); W.db.db.prepare("UPDATE club SET state='frozen' WHERE cid=?").run(o.cid); is(await W.c(a, "POST", `c/${o.cid}/leave`), 200); const n = is(await W.c(a, "POST", "official", {}), 200, null, "停權不是他要走的，不能罰他等一天"); assert.notEqual(n.cid, o.cid); assert.equal(n.seq, 2);
    is(await W.c(a, "POST", `c/${n.cid}/leave`), 200); is(await W.c(a, "POST", "official", {}), 409, "official_cooldown", "對照：正常的社退出還是要等");
  },
  async cup(L) {   /* 千秋盃代號：cup＋剛好 12 位 16 進位＋時間 */
    const W = await world(L), id = "2026-12-23T03-00-00", h = "0123456789ab", ok = g => W.L.c.okGame(g, id, T0); for (const d of [0, -6.9, 0.9]) assert.equal(ok("cup" + h + (T0 + d * DAY).toString(36)), true, d + " 天");
    for (const g of ["cup" + h.slice(1) + T0.toString(36), "cup" + h + "0" + T0.toString(36), "cup" + "g".repeat(12) + T0.toString(36), "CUP" + h + T0.toString(36), "cup" + h + (T0 - 7.1 * DAY).toString(36), "cup" + h + (T0 + 1.1 * DAY).toString(36)]) assert.equal(ok(g), false, g);
  },
  async idle(L) {   /* 棋社沒人在用：刪帳號 D1、R2 都不多留；開過又關掉的舊資料照清，過兩天後也不再留記號 */
    const W = await world(L, { CLUB_ON: "0" }), a = await W.login("amy"), empty = W.db.dump(); is(await W.call(a, "DELETE", "/v1/account"), 200); assert.equal(W.db.dump(), empty, "開關關著、沒用過棋社：D1 不能多一列"); assert.equal(W.env.SAVES.m.size, 0, "R2 不能多留");
    W.env.CLUB_ON = "1"; const b = await W.user("bob"), c = await W.user("cat"), cid = await W.club(b); is(await W.join(c, await W.invite(b, cid)), 200); W.env.CLUB_ON = "0"; const bk = await acctOf(W, b), ck = await acctOf(W, c), on = k => W.db.dump().split("\n").filter(l => l.includes(k)).map(l => l.split("[")[0]);
    is(await W.call(b, "DELETE", "/v1/account"), 200); assert.deepEqual(on(bk), ["club_gone"], "剛關上：照清，記號還要留"); assert.equal(one(W, "SELECT state FROM club").state, "orphan");
    await jump(W, 2 * DAY, c); is(await W.call(c, "DELETE", "/v1/account"), 200); assert.deepEqual(on(ck), [], "關了兩天：舊資料照清，不再留記號"); assert.equal(one(W, "SELECT COUNT(*) AS n FROM club").n, 0);
    W.env.CLUB_ON = "1"; const d = await W.user("dan"), dk = await acctOf(W, d); is(await W.call(d, "DELETE", "/v1/account"), 200); assert.deepEqual(on(dk), ["club_gone"], "又打開：記號要重新生效");
  },
  async cross(L) {   /* 換開關途中刪帳號：兩邊每一步讀寫的先後全部排過一遍，刪完都不能留下沒有主人的資料 */
    let count = 0, wrote = 0, refused = 0;
    for (const [on, off] of [["1", "0"], ["1", "1"]]) for (const kind of ["cold", "warm", "stale", "create"]) {
      const todo = [[]];
      while (todo.length) {
        const plan = todo.pop(), W = await world(L), u = await W.login("amy"), key = await acctOf(W, u);
        if (kind === "warm" || kind === "stale") await W.user("bob"); if (kind === "create") is(await W.c(u, "PUT", "me", { rules: 1, kid: false }), 200); if (kind === "stale") W.tick(3 * DAY);
        const S = { p: { q: null, end: false }, d: { q: null, end: false } }; let wake = () => {};
        const gate = who => new Promise(go => { S[who].q = go; wake(); }), wrap = who => ({ ...W.env, CLUB_ON: who === "p" ? on : off, CLUB_WAIT_MS: 60000,
          SAVES: Object.fromEntries(["get", "put", "delete", "list"].map(k => [k, async (...v) => { await gate(who); return W.env.SAVES[k](...v); }])),
          CLUB_DB: { prepare: sql => { const st = x => ({ go: x.go, bind: (...v) => st(x.bind(...v)), ...Object.fromEntries(["first", "all", "run"].map(k => [k, async () => { await gate(who); return x[k](); }])) }); return st(W.db.prepare(sql)); }, batch: async l => { await gate(who); return W.db.batch(l); } } });
        const run = (who, method, p, body) => L.w.default.fetch(new Request("https://x.example" + p, { method, headers: { Authorization: "Bearer " + u.s }, ...(body ? { body: JSON.stringify(body) } : {}) }), wrap(who)).then(r => { S[who].end = true; S[who].st = r.status; wake(); });
        const jobs = [kind === "create" ? run("p", "POST", "/v1/club/create", { name: "zhulin", seal: "yun", alias: "qike" }) : run("p", "PUT", "/v1/club/me", { rules: 1, kid: false }), run("d", "DELETE", "/v1/account")], path = [];
        for (;;) {
          while (!["p", "d"].every(w => S[w].end || S[w].q)) await new Promise(r => { wake = r; });
          const can = ["p", "d"].filter(w => S[w].q); if (!can.length) break;
          const i = path.length; let w = can[0]; if (can.length === 2) { if (i < plan.length) w = plan[i]; else todo.push([...path, "d"]); }
          path.push(w); const go = S[w].q; S[w].q = null; go();
        }
        await Promise.all(jobs); count++; assert.equal(S.d.st, 200); if (S.p.st === 200) wrote++; else refused++;
        const left = W.db.dump().split("\n").filter(l => l.includes(key)).map(l => l.split("[")[0]).filter(x => x !== "club_gone"); assert.deepEqual(left, [], `${kind} 開關 ${on}/${off} 順序 ${path.join("")} 留下孤兒`); if (kind === "create") assert.equal(one(W, "SELECT COUNT(*) AS n FROM club").n, 0, "空社也不能留"); assert.equal(W.env.SAVES.m.size, kind === "warm" || kind === "stale" ? 1 : 0, "R2 不能多留");
      }
    }
    assert.ok(count > 1000 && wrote > 100 && refused > 100, `排過 ${count} 種：寫成 ${wrote}、擋下 ${refused}`); return { count, wrote, refused };
  },
};
test("棋社沒人在用時刪帳號，D1、R2 都不多留東西；開過又關的舊資料照清", () => SC.idle());
test("換開關途中刪帳號：PUT me、建社跟刪帳號每一步的先後全部排過，都不留孤兒資料", async () => { const r = await SC.cross(await load()); console.log(`排過 ${r.count} 種先後：棋社寫成後被清掉 ${r.wrote}、被擋下 ${r.refused}`); });
test("每日 200 次用完：退出、拿下掛盤、檢舉、封鎖、移除照常，另有每分鐘 30 次；空的收回移交不計次", () => SC.safe());
test("官方社被停權時退出，不用等一天就能進另一間；正常退出照樣要等", () => SC.offFrozen());
test("壞樣本：千秋盃代號長度、字元、時間不對都不收", () => SC.cup());

test("改壞驗證：把每一道檢查各拿掉一個，對應的情境要抓得到（先跑沒改的對照組）", async () => {
  const M = [
    ["刪除記號看都不看，一律留", "WHERE EXISTS(SELECT 1 FROM club_limit WHERE acct='#' AND k='open' AND at>?3)", "WHERE ?3>0", "idle"],
    ["棋社有人在用也不留刪除記號（只看開關就會這樣）", "WHERE EXISTS(SELECT 1 FROM club_limit WHERE acct='#' AND k='open' AND at>?3)", "WHERE ?3<0", "cross"],
    ["留好記號後沒再驗一次帳號", '    a = await auth(req, env);\n    if (!a) return no(401, "unauthorized");\n    OPEN_SEEN', "    OPEN_SEEN", "cross"],
    ["記號過期了不更新", "DO UPDATE SET at=excluded.at WHERE at<=?2", "DO UPDATE SET at=at WHERE at<=?2", "cross"],
    ["PUT me 不留記號", "try { await DB.prepare(OPEN_MARK).bind(t, t - HALF).run(); } catch { return no(503, \"club_down\"); }", "", "cross"],
    ["每日次數連退出、檢舉也擋", "if (write && !spec.safe && person.w >=", "if (write && person.w >=", "safe"],
    ["退出、檢舉也算進每日次數", "if (write && !spec.safe && res.status === 200", "if (write && res.status === 200", "safe"],
    ["退出、檢舉跟一般寫入共用每分鐘次數", 'spec.safe ? limited("clubs:" + me, 30, env) :', "", "safe"],
    ["退出、檢舉沒有每分鐘上限", 'limited("clubs:" + me, 30, env)', "false", "safe"],
    ["空的收回移交也算次數", "rows(d)[0] ? x.ok({ offer: null }) : same(x, { offer: null })", "x.ok({ offer: null })", "safe"],
    ["官方社停權時退出也冷卻", "c.kind='official' AND c.state='ok' AND ${PERSON} AND EXISTS", "c.kind='official' AND ${PERSON} AND EXISTS", "offFrozen"],
    ["正常退出官方社也不冷卻", 'x.q(COOL("off") +', 'x.q(COOL("off0") +', "offFrozen"],
    ["千秋盃代號不限長度", "cup[0-9a-f]{12}", "cup[0-9a-f]*", "cup"],
    ["對局代號時間放寬回 30 天", "x > t - 7 * DAY", "x > t - 30 * DAY", "cup"],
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
