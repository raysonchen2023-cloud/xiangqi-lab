// W520 棋社第一階段：後端 API（/v1/club/*）。跟帳號 Worker 同一支，資料放 D1（綁定 CLUB_DB，資料表在 migrations/0001_club.sql）。
// 預設關：wrangler.toml 的 CLUB_ON 不是 "1" 時，/v1/club/* 跟沒有這個功能一樣回 404，也不碰 D1。
// 部署（每一步都要開發者授權）：① wrangler d1 create xq-club ② wrangler.toml 拿掉 d1_databases、triggers 兩段的 #、填 database_id，CLUB_ON 先留 "0"
//   ③ wrangler d1 migrations apply xq-club --remote ④ wrangler deploy，確認登入、存檔、刪帳號照常 ⑤ 前端和隱私文件都好了才改 CLUB_ON="1" 再部署。
//   關掉只改 CLUB_ON，D1 綁定要留著：刪帳號才會繼續清棋社資料。
// 規則（開發者 12/23 選「輕量常設棋社」「邀請碼＋官方新手社」）：每社 30 人、每人建 1 社、最多加入 3 社（官方新手社不算）、沒有任何自由輸入文字、
//   不開聊天、不用 MQTT 保留訊息、兒童模式整個關閉。
// 身分：棋社裡一律用 acct＝雜湊（uid＋gen＋胡椒），跟帳號綁、不跟裝置綁；對外只給每社各自亂數的 mid。
// 權限：每個寫入都把「他現在還是社長／社員／沒鎖兒童模式」寫在同一句 SQL 的 WHERE 裡，不是先查再寫，兩個請求同時來也鑽不過去。
// 測試：node --test source/xiangqi-lab/tools/test-club-api-1223.js（用 node 內建 sqlite 真的跑這裡的 SQL）
const MIN = 60000, DAY = 86400000;
export const LIMITS = {
  members: 30, own: 1, join: 3, posts: 30, postDays: 30, postPerDay: 3, samePostDays: 7, inviteDays: 7, offerDays: 7,
  kickBanDays: 30, recreateDays: 7, orphanDays: 30, liveMinutes: 10, codeTries: 10, codeWindowMinutes: 15, reportsPerDay: 10, blocks: 200,
};
export const RULES = 1;                    /* 棋社規範版本：改版時加 1，所有人要重新同意 */
const FRESH_MS = 10 * MIN;                 /* 解除兒童模式要 10 分鐘內剛登入的工作階段 */
const REPORT_DAYS = 180, GONE_DAYS = 30;
const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";   /* 跟換手機轉移碼同一組：沒有容易看錯的 I L O 0 1 */

/* ---------- 固定詞庫（只能加在後面，不能改順序或刪掉：資料庫存的是代碼） ---------- */
const N = s => s.trim().split(/\s*\n\s*/).map(l => { const [code, zh, en] = l.split("|"); return { code, zh, en }; });
export const NAMES = N(`
zhulin|竹林棋社|Bamboo Grove Club
songfeng|松風棋社|Pine Wind Club
tingyu|聽雨棋社|Listening Rain Club
linjiang|臨江棋社|Riverside Club
lanting|蘭亭棋社|Orchid Pavilion Club
yuntai|雲台棋社|Cloud Terrace Club
meixi|梅溪棋社|Plum Creek Club
heting|荷汀棋社|Lotus Bank Club
juyuan|菊園棋社|Chrysanthemum Garden Club
guiyue|桂月棋社|Osmanthus Moon Club
liuan|柳岸棋社|Willow Shore Club
fenglin|楓林棋社|Maple Wood Club
qingquan|清泉棋社|Clear Spring Club
mingyue|明月棋社|Bright Moon Club
xinghe|星河棋社|River of Stars Club
zhaoxia|朝霞棋社|Morning Glow Club
wanzhao|晚照棋社|Evening Light Club
chunxiao|春曉棋社|Spring Dawn Club
qiushui|秋水棋社|Autumn Water Club
dongxue|冬雪棋社|Winter Snow Club
xiayin|夏蔭棋社|Summer Shade Club
heming|鶴鳴棋社|Crane Call Club
yanbo|煙波棋社|Misty Waves Club
baiyun|白雲棋社|White Cloud Club
qingshan|青山棋社|Green Hills Club
bishui|碧水棋社|Jade Water Club
xishan|溪山棋社|Stream and Hill Club
dongli|東籬棋社|Eastern Hedge Club
nanshan|南山棋社|South Mountain Club
beiting|北亭棋社|North Pavilion Club
xichuang|西窗棋社|West Window Club
shiqiao|石橋棋社|Stone Bridge Club
gudu|古渡棋社|Old Ferry Club
yuqiao|漁樵棋社|Fisher and Woodcutter Club
chayan|茶煙棋社|Tea Smoke Club
moxiang|墨香棋社|Scent of Ink Club
shulou|書樓棋社|Book Tower Club
qintai|琴臺棋社|Zither Terrace Club
hualang|畫廊棋社|Painted Gallery Club
dengying|燈影棋社|Lamplight Club
hanshan|寒山棋社|Cold Mountain Club
taoyuan|桃源棋社|Peach Blossom Club
xingyuan|杏園棋社|Apricot Garden Club
luofan|落帆棋社|Lowered Sail Club
guanlan|觀瀾棋社|Wave Watching Club
wangyue|望月棋社|Moon Gazing Club
zuiyin|醉吟棋社|Merry Verse Club
xianyun|閒雲棋社|Idle Cloud Club
`);
export const OFFICIAL = { code: "official", zh: "千秋雅集", en: "Qianqiu Gathering" };   /* 官方新手社：玩家建社不能選這個名字 */
export const SEALS = N(`
shuai|帥|General
shi|仕|Advisor
xiang|相|Elephant
che|俥|Chariot
ma|傌|Horse
pao|炮|Cannon
bing|兵|Soldier
yun|雲|Cloud
zhu|竹|Bamboo
mei|梅|Plum
he|鶴|Crane
yue|月|Moon
`);
export const ALIASES = N(`
qike|青衫客|Blue-Robed Guest
yuweng|垂釣翁|Old Angler
qiaofu|伐木樵夫|Woodcutter
shusheng|夜讀書生|Night Scholar
chaboshi|煮茶人|Tea Brewer
qinshi|撫琴人|Zither Player
huashi|點墨畫師|Ink Painter
xingren|遠行人|Traveler
muniu|牧笛童子|Flute Herder
shoudeng|守燈人|Lamp Keeper
caiyao|採藥人|Herb Gatherer
zhongju|種菊人|Chrysanthemum Grower
duchuan|擺渡人|Ferryman
guanxing|觀星人|Stargazer
tingsong|聽松客|Pine Listener
taxue|踏雪客|Snow Walker
xunmei|尋梅客|Plum Seeker
chuishao|吹簫人|Flutist
kanshu|藏書人|Book Keeper
xiqi|惜棋人|Chess Lover
yeyou|夜遊客|Night Wanderer
dengshan|登山客|Mountain Climber
fanzhou|泛舟客|Boatman
wenzhong|聞鐘人|Bell Listener
`);
export const NOTES = N(`
none|推薦這一盤|Worth a look
mate|這個殺法很漂亮|A beautiful mate
sac|棄子棄得好|A fine sacrifice
opening|開局值得學|Good opening to learn
endgame|殘局功夫深|Deep endgame skill
turn|逆轉的一手|The turning move
defend|守得滴水不漏|Airtight defense
begin|很適合新手看|Great for beginners
`);
export const REASONS = ["name", "harass", "impersonate", "cheat", "scam", "other"];
export const BOOKS = ["shiqingyaqu", "juzhongmi", "meihuapu", "kaiju", "canju", "xuyinchuan", "gmgames", "brilliant", "jinju"];   /* 官方棋譜庫（data/books.json）；玩家自己的棋譜、線上對局不收 */
const GAME_ID = /^[A-Za-z0-9_-]{1,40}$/;

/* ---------- 小工具 ---------- */
const enc = new TextEncoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, "0")).join("");
const sha = async s => hex(await crypto.subtle.digest("SHA-256", enc.encode(s)));
function rnd(n) { let s = ""; while (s.length < n) for (const x of crypto.getRandomValues(new Uint8Array(n * 2))) if (x < 248 && s.length < n) s += ABC[x % 31]; return s; }
const pick = list => list[crypto.getRandomValues(new Uint8Array(1))[0] % list.length].code;
const idx = (list, code) => (typeof code === "string" ? list.findIndex(x => x.code === code) : -1);
const word = (list, i) => list[i] || list[0];
export const acctKey = (env, uid, gen) => sha("club|" + uid + "|" + gen + "|" + env.UID_PEPPER);
/* 邀請碼 8 個字（31^8 約 8500 億種）：由 iid 和 UID_PEPPER 算出來，資料庫只存雜湊，看到資料庫也拿不到邀請碼 */
async function codeOf(env, iid) {
  const k = await crypto.subtle.importKey("raw", enc.encode(env.UID_PEPPER), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const u = new Uint8Array(await crypto.subtle.sign("HMAC", k, enc.encode("club-code|" + iid)));
  let v = 0n, s = ""; for (const x of u.slice(0, 16)) v = v * 256n + BigInt(x);
  for (let i = 0; i < 8; i++) { s += ABC[Number(v % 31n)]; v /= 31n; }
  return s;
}
const codeHash = (env, code) => sha("club-code|" + code + "|" + env.UID_PEPPER);
const normCode = c => { const s = typeof c === "string" && c.length <= 20 ? c.toUpperCase().replace(/[\s-]/g, "") : ""; return s.length === 8 && [...s].every(x => ABC.includes(x)) ? s : null; };
const b64u = s => { const b = atob(s.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(s.length / 4) * 4, "=")); return Uint8Array.from(b, c => c.charCodeAt(0)); };
/* 掛盤簽名：App 用對局簽名那把不可匯出的金鑰（net.js SIGN 區段，ECDSA P-256）簽這一句。
   句子裡有 mid（每社每人不同的亂數），別人撿到簽名也不能拿去掛在自己名下 */
export const liveMsg = x => ["xq-club-live1", x.cid, x.mid, x.gid, x.rid, x.seat, x.ts].join("|");
async function sigOk(pk, msg, sig) {
  try {
    const k = await crypto.subtle.importKey("raw", b64u(pk), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
    return await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, k, b64u(sig), enc.encode(msg));
  } catch { return false; }
}

/* ---------- 共用的 SQL 條件 ---------- */
const PERSON = "EXISTS(SELECT 1 FROM club_person p WHERE p.acct=?1 AND p.kid=0)";   /* 同意過規範、沒有鎖兒童模式、沒刪帳號；?1 一律是自己 */
const NOT_OWNER = "NOT EXISTS(SELECT 1 FROM club o WHERE o.owner=?1)";
const HEADS = "(SELECT COUNT(*) FROM club_member h WHERE h.cid=c.cid)";
const JOINED = "(SELECT COUNT(*) FROM club_member j JOIN club jc ON jc.cid=j.cid WHERE j.acct=?1 AND jc.kind='player')";
const UNBLOCKED = col => `NOT EXISTS(SELECT 1 FROM club_block b WHERE (b.acct=?1 AND b.target=${col}) OR (b.acct=${col} AND b.target=?1))`;
const BUMP = "INSERT INTO club_limit(acct,k,at,n) VALUES(?1,?2,?3,1) ON CONFLICT(acct,k) DO UPDATE SET n=CASE WHEN at<=?4 THEN 1 ELSE n+1 END, at=CASE WHEN at<=?4 THEN excluded.at ELSE at END RETURNING n,at";

const CID = /^\/v1\/club\/c\/([A-Z0-9]{10})(?:\/([a-z]+))?$/;

/* kit＝worker.js 給的共用函式（回應、驗工作階段、讀本文、頻率限制、時鐘），避免兩支互相 import */
export async function clubRoute(req, env, path, kit) {
  const { json, err, auth, readJson, limited, now } = kit;
  const DB = env.CLUB_DB, method = req.method, t = now(env);
  const ok = o => json(req, env, 200, o), no = (status, code, more) => err(req, env, status, code, more);
  if (!DB) return no(503, "club_down");

  const m = CID.exec(path), cid = m && m[1];
  const key = m ? "c/" + (m[2] || "") : path.slice("/v1/club/".length);
  const table = m ? ROUTES_C : ROUTES;
  if (!Object.prototype.hasOwnProperty.call(table, key)) return no(404, "not_found");
  if (!Object.prototype.hasOwnProperty.call(table[key], method)) return no(405, "method_not_allowed");
  if (key === "meta") return ok({ rules: RULES, limits: LIMITS, official: OFFICIAL, names: NAMES, seals: SEALS, aliases: ALIASES, notes: NOTES, reasons: REASONS, books: BOOKS });

  const a = await auth(req, env);
  if (!a) return no(401, "unauthorized");
  const me = await acctKey(env, a.uid, a.acct.gen);
  if (limited("club:" + me, 60, env) || (method !== "GET" && limited("clubw:" + me, 20, env))) return no(429, "rate_limited");
  const spec = table[key][method];
  let b = {};
  if (spec.body) {
    const r = await readJson(req, 4096);
    if (r.tooLarge) return no(413, "too_large");
    if (r.bad) return no(400, "bad_request");
    b = r.v;
  }
  try {
    const q = (sql, ...v) => DB.prepare(sql).bind(...v);
    const person = await q("SELECT rules,kid FROM club_person WHERE acct=?1", me).first();
    if (!spec.open) {
      if (!person || person.rules !== RULES) return no(403, "rules_required", { rules: RULES });
      if (person.kid) return no(403, "kid_mode");
    }
    return await spec.run({ env, DB, q, me, person, t, b, cid, ok, no, fresh: typeof a.iat === "number" && t - a.iat <= FRESH_MS });
  } catch { return no(503, "club_down"); }   /* D1 沒建表、斷線、額度用完：棋社暫停，登入、存檔、刪帳號不受影響 */
}

const rows = r => (r && r.results) || [];
const clubOut = c => ({ cid: c.cid, no: 1000 + c.no, kind: c.kind, name: c.name, ...(c.seq ? { seq: c.seq } : {}), seal: word(SEALS, c.seal).code, state: c.state, count: c.count });
const aliasOut = r => ({ alias: word(ALIASES, r.alias).code, n: r.n });
const ALIAS = b => (b.alias === undefined ? idx(ALIASES, pick(ALIASES)) : idx(ALIASES, b.alias));

/* ---------- 我的狀態 ---------- */
async function getMe({ q, me, person, t, ok, DB }) {
  const base = { rules: RULES, agreed: !!person && person.rules === RULES, kid: !!(person && person.kid) };
  if (!base.agreed || base.kid) return ok({ ...base, clubs: [], offers: [] });   /* 兒童模式：連自己有哪些社都不給 */
  const [c, o] = await DB.batch([
    q(`SELECT c.*,${HEADS} AS count,m.mid,m.alias,m.n,c.owner=?1 AS own FROM club_member m JOIN club c ON c.cid=m.cid WHERE m.acct=?1 ORDER BY m.at`, me),
    q("SELECT cid,exp FROM club_offer WHERE acct=?1 AND exp>?2", me, t),
  ]);
  return ok({ ...base, clubs: rows(c).map(r => ({ ...clubOut(r), role: r.own ? "owner" : "member", me: { mid: r.mid, ...aliasOut(r) } })), offers: rows(o).map(r => ({ cid: r.cid, exp: r.exp })) });
}
async function putMe({ q, me, person, t, b, ok, no, fresh, DB }) {
  if (typeof b.kid !== "boolean" || (b.rules !== undefined && b.rules !== RULES)) return no(400, "bad_request");
  if (!person && b.rules !== RULES) return no(403, "rules_required", { rules: RULES });
  if (person && person.kid && !b.kid && !fresh) return no(403, "login_again");   /* 關兒童模式要重新登入一次：拿著手機的小孩不能自己打 API 解鎖 */
  const [r] = await DB.batch([
    q("INSERT INTO club_person(acct,rules,agreed,kid) SELECT ?1,?2,?3,?4 WHERE NOT EXISTS(SELECT 1 FROM club_gone WHERE acct=?1) ON CONFLICT(acct) DO UPDATE SET kid=excluded.kid, agreed=CASE WHEN ?5=1 AND rules<>excluded.rules THEN excluded.agreed ELSE agreed END, rules=CASE WHEN ?5=1 THEN excluded.rules ELSE rules END RETURNING rules,kid", me, RULES, t, b.kid ? 1 : 0, b.rules === RULES ? 1 : 0),
    q("DELETE FROM club_live WHERE acct=?1 AND ?2=1", me, b.kid ? 1 : 0),
  ]);
  const p = rows(r)[0];
  return p ? ok({ agreed: p.rules === RULES, kid: !!p.kid }) : no(401, "unauthorized");
}

/* ---------- 建社、加入 ---------- */
const COUNT_UP = "UPDATE club SET mseq=mseq+1 WHERE cid=(SELECT cid FROM club_member WHERE mid=?1)";
async function create({ q, me, t, b, ok, no, DB }) {
  const seal = idx(SEALS, b.seal), al = ALIAS(b);
  if (idx(NAMES, b.name) < 0 || seal < 0 || al < 0) return no(400, "bad_request");
  const cid = rnd(10), mid = rnd(12);
  const [r] = await DB.batch([
    q(`INSERT INTO club(cid,kind,name,seal,owner,made) SELECT ?2,'player',?3,?4,?1,?5 WHERE ${PERSON} AND ${NOT_OWNER} AND ${JOINED}<${LIMITS.join} AND NOT EXISTS(SELECT 1 FROM club_limit WHERE acct=?1 AND k='cool' AND at>?6) RETURNING no`, me, cid, b.name, seal, t, t - LIMITS.recreateDays * DAY),
    q("INSERT INTO club_member(cid,acct,mid,alias,n,at) SELECT cid,?1,?3,?4,1,?5 FROM club WHERE cid=?2 AND owner=?1", me, cid, mid, al, t),
    q(COUNT_UP, mid),
  ]);
  if (rows(r)[0]) return ok({ cid, no: 1000 + rows(r)[0].no, mid });
  const w = await q(`SELECT ${NOT_OWNER} AS free,${JOINED} AS joined`, me).first();
  if (!w.free) return no(409, "own_limit");
  if (w.joined >= LIMITS.join) return no(409, "join_limit");
  const c = await q("SELECT at FROM club_limit WHERE acct=?1 AND k='cool'", me).first();
  return no(409, "create_cooldown", c ? { until: c.at + LIMITS.recreateDays * DAY } : {});
}

/* 用邀請碼找棋社。先記一次再查（同時送很多個也算得到），猜對了把這一次還回去 */
async function byCode({ env, q, me, t, b, no }) {
  const code = normCode(b.code);
  if (!code) return { res: no(400, "bad_request") };
  const w = LIMITS.codeWindowMinutes * MIN;
  const l = await q(BUMP, me, "code", t, t - w).first();
  if (l.n > LIMITS.codeTries) return { res: no(429, "too_many_codes", { until: l.at + w }) };
  const h = await codeHash(env, code);
  const c = await q(`SELECT c.*,${HEADS} AS count,i.exp FROM club_invite i JOIN club c ON c.cid=i.cid WHERE i.h=?1 AND c.kind='player' AND c.state='ok'`, h).first();
  if (!c) return { res: no(404, "bad_code") };
  await q("UPDATE club_limit SET n=n-1 WHERE acct=?1 AND k='code' AND n>0", me).run();
  if (c.exp <= t) return { res: no(410, "code_expired") };
  return { c, h };
}
async function peek(x) {
  const r = await byCode(x);
  return r.res || x.ok({ ...clubOut(r.c), full: r.c.count >= LIMITS.members });   /* 只給社名、社印、人數；沒加入看不到名冊 */
}
async function join(x) {
  const { q, me, t, b, ok, no, DB } = x, al = ALIAS(b);
  if (al < 0) return no(400, "bad_request");
  const r = await byCode(x);
  if (r.res) return r.res;
  const mid = rnd(12), cid = r.c.cid;
  /* 人數、每人社數、邀請碼還有沒有效、有沒有被移除過，全在這一句裡判：D1 一次只跑一個寫入，搶最後一個名額只有一個人成功 */
  const [ins] = await DB.batch([
    q(`INSERT INTO club_member(cid,acct,mid,alias,n,at) SELECT c.cid,?1,?3,?4,c.mseq+1,?5 FROM club c JOIN club_invite i ON i.cid=c.cid
       WHERE i.h=?2 AND i.exp>?5 AND c.kind='player' AND c.state='ok' AND ${PERSON} AND ${HEADS}<${LIMITS.members} AND ${JOINED}<${LIMITS.join}
       AND NOT EXISTS(SELECT 1 FROM club_ban x WHERE x.cid=c.cid AND x.acct=?1 AND x.until>?5) ON CONFLICT DO NOTHING RETURNING cid`, me, r.h, mid, al, t),
    q(COUNT_UP, mid),
  ]);
  if (rows(ins)[0]) return ok({ cid, mid });
  const w = await q(`SELECT (SELECT mid FROM club_member WHERE cid=?2 AND acct=?1) AS mid,(SELECT COUNT(*) FROM club_member WHERE cid=?2) AS heads,${JOINED} AS joined,EXISTS(SELECT 1 FROM club_ban WHERE cid=?2 AND acct=?1 AND until>?3) AS ban`, me, cid, t).first();
  if (w.mid) return ok({ cid, mid: w.mid, already: true });   /* 連按兩次、換手機再按一次：同一筆社籍 */
  if (w.ban) return no(403, "removed");
  if (w.joined >= LIMITS.join) return no(409, "join_limit");
  if (w.heads >= LIMITS.members) return no(409, "club_full");
  return no(404, "bad_code");
}

/* 官方新手社：不用邀請碼。放進社號最小、還有空位的那一間；全滿就自動開下一間（千秋雅集二、三……） */
const IN_OFFICIAL = "EXISTS(SELECT 1 FROM club_member f JOIN club fc ON fc.cid=f.cid WHERE f.acct=?1 AND fc.kind='official')";
async function joinOfficial({ q, me, t, b, ok, no, DB }) {
  const al = ALIAS(b);
  if (al < 0) return no(400, "bad_request");
  const mid = rnd(12);
  await DB.batch([
    q(`INSERT INTO club(cid,kind,seq,name,seal,made) SELECT ?2,'official',(SELECT COALESCE(MAX(seq),0)+1 FROM club WHERE kind='official'),'official',0,?3
       WHERE ${PERSON} AND NOT ${IN_OFFICIAL} AND NOT EXISTS(SELECT 1 FROM club c WHERE c.kind='official' AND c.state='ok' AND ${HEADS}<${LIMITS.members})`, me, rnd(10), t),
    q(`INSERT INTO club_member(cid,acct,mid,alias,n,at) SELECT c.cid,?1,?2,?3,c.mseq+1,?4 FROM club c
       WHERE c.kind='official' AND c.state='ok' AND ${PERSON} AND NOT ${IN_OFFICIAL} AND ${HEADS}<${LIMITS.members} ORDER BY c.seq LIMIT 1`, me, mid, al, t),
    q(COUNT_UP, mid),
  ]);
  const r = await q("SELECT c.cid,c.seq,m.mid FROM club_member m JOIN club c ON c.cid=m.cid WHERE m.acct=?1 AND c.kind='official'", me).first();
  return r ? ok({ cid: r.cid, seq: r.seq, mid: r.mid, ...(r.mid === mid ? {} : { already: true }) }) : no(403, "kid_mode");
}

/* ---------- 棋社內頁：社員名冊＋薦譜＋掛盤，一次讀完 ---------- */
async function detail({ q, me, t, cid, ok, no, DB }) {
  const [c, ms, ps, ls, of] = await DB.batch([
    q(`SELECT c.*,${HEADS} AS count,m.mid,c.owner=?1 AS own FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2`, me, cid),
    q("SELECT m.mid,m.alias,m.n,m.at,m.acct=c.owner AS own,EXISTS(SELECT 1 FROM club_block b WHERE b.acct=?1 AND b.target=m.acct) AS blk FROM club_member m JOIN club c ON c.cid=m.cid WHERE m.cid=?2 ORDER BY own DESC,m.at,m.n", me, cid),
    q(`SELECT x.pid,m.mid,x.book,x.game,x.note,x.at FROM club_post x JOIN club_member m ON m.cid=x.cid AND m.acct=x.acct WHERE x.cid=?2 AND x.at>?3 AND ${UNBLOCKED("x.acct")} ORDER BY x.at DESC,x.pid LIMIT ${LIMITS.posts}`, me, cid, t - LIMITS.postDays * DAY),
    q(`SELECT m.mid,x.gid,x.rid,x.seat,x.pk,x.until FROM club_live x JOIN club_member m ON m.cid=x.cid AND m.acct=x.acct WHERE x.cid=?2 AND x.until>?3 AND ${UNBLOCKED("x.acct")}`, me, cid, t),
    q("SELECT m.mid,o.exp FROM club_offer o JOIN club_member m ON m.cid=o.cid AND m.acct=o.acct JOIN club c ON c.cid=o.cid WHERE o.cid=?2 AND o.exp>?3 AND (c.owner=?1 OR o.acct=?1)", me, cid, t),
  ]);
  const r = rows(c)[0];
  if (!r) return no(403, "not_member");   /* 沒有這間社也回一樣的：外人試不出社在不在 */
  const o = rows(of)[0];
  return ok({
    club: { ...clubOut(r), made: r.made, ...(r.orphan_at ? { orphanUntil: r.orphan_at + LIMITS.orphanDays * DAY } : {}) }, role: r.own ? "owner" : "member", mid: r.mid,
    members: rows(ms).map(x => ({ mid: x.mid, ...aliasOut(x), at: x.at, ...(x.own ? { owner: true } : {}), ...(x.blk ? { blocked: true } : {}) })),
    posts: rows(ps).map(x => ({ pid: x.pid, mid: x.mid, book: x.book, game: x.game, note: word(NOTES, x.note).code, at: x.at })),
    live: rows(ls), ...(o ? { offer: { mid: o.mid, exp: o.exp } } : {}),
  });
}

/* 管理動作沒做成時，說明是哪一種：不是社員、不是社長、棋社停住了、或對象不對 */
async function why({ q, me, cid, no }, code) {
  const r = await q("SELECT c.state,c.owner=?1 AS own FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2", me, cid).first();
  if (!r) return no(403, "not_member");
  if (!r.own) return no(403, "not_owner");
  if (r.state !== "ok") return no(409, "club_" + r.state);
  return no(404, code || "not_found");
}

/* ---------- 社長的管理 ---------- */
const OWNED = "c.cid=?2 AND c.owner=?1 AND c.kind='player' AND c.state='ok'";
async function getInvite(x) {
  const r = await x.q(`SELECT i.iid,i.exp FROM club c LEFT JOIN club_invite i ON i.cid=c.cid WHERE ${OWNED}`, x.me, x.cid).first();
  if (!r) return why(x);
  return x.ok(r.iid && r.exp > x.t ? { code: await codeOf(x.env, r.iid), exp: r.exp } : { code: null });
}
async function newInvite(x) {
  const iid = rnd(16), code = await codeOf(x.env, iid), exp = x.t + LIMITS.inviteDays * DAY;
  const r = await x.q(`INSERT INTO club_invite(cid,iid,h,exp) SELECT c.cid,?3,?4,?5 FROM club c WHERE ${OWNED} AND ${PERSON} ON CONFLICT(cid) DO UPDATE SET iid=excluded.iid,h=excluded.h,exp=excluded.exp RETURNING cid`, x.me, x.cid, iid, await codeHash(x.env, code), exp).first();
  return r ? x.ok({ code, exp }) : why(x);
}
async function delInvite(x) {
  const [c] = await x.DB.batch([
    x.q(`SELECT 1 AS y FROM club c WHERE ${OWNED}`, x.me, x.cid),
    x.q(`DELETE FROM club_invite WHERE cid IN (SELECT c.cid FROM club c WHERE ${OWNED})`, x.me, x.cid),
  ]);
  return rows(c)[0] ? x.ok({ revoked: true }) : why(x);
}
const MID = /^[A-Z0-9]{12}$/;
async function kick(x) {
  if (!MID.test(x.b.mid || "")) return x.no(400, "bad_request");
  const T = `FROM club c JOIN club_member m ON m.cid=c.cid WHERE ${OWNED} AND m.mid=?3 AND m.acct<>c.owner`;
  const [, r] = await x.DB.batch([
    x.q(`INSERT INTO club_ban(cid,acct,until) SELECT m.cid,m.acct,?4 ${T} ON CONFLICT(cid,acct) DO UPDATE SET until=excluded.until`, x.me, x.cid, x.b.mid, x.t + LIMITS.kickBanDays * DAY),
    x.q(`DELETE FROM club_member WHERE mid IN (SELECT m.mid ${T}) RETURNING mid`, x.me, x.cid, x.b.mid),
  ]);
  return rows(r)[0] ? x.ok({ removed: true }) : why(x, "no_such_member");
}
async function offer(x) {
  if (x.b.mid === null) {
    const [c] = await x.DB.batch([x.q(`SELECT 1 AS y FROM club c WHERE ${OWNED}`, x.me, x.cid), x.q(`DELETE FROM club_offer WHERE cid IN (SELECT c.cid FROM club c WHERE ${OWNED})`, x.me, x.cid)]);
    return rows(c)[0] ? x.ok({ offer: null }) : why(x);
  }
  if (!MID.test(x.b.mid || "")) return x.no(400, "bad_request");
  const exp = x.t + LIMITS.offerDays * DAY;
  const r = await x.q(`INSERT INTO club_offer(cid,acct,exp) SELECT m.cid,m.acct,?4 FROM club c JOIN club_member m ON m.cid=c.cid WHERE ${OWNED} AND m.mid=?3 AND m.acct<>c.owner ON CONFLICT(cid) DO UPDATE SET acct=excluded.acct,exp=excluded.exp RETURNING cid`, x.me, x.cid, x.b.mid, exp).first();
  return r ? x.ok({ offer: { mid: x.b.mid, exp } }) : why(x, "no_such_member");
}
const COOL = `INSERT INTO club_limit(acct,k,at,n) SELECT ?1,'cool',?3,1 FROM club c WHERE c.cid=?2 AND c.owner=?1`, COOL2 = " ON CONFLICT(acct,k) DO UPDATE SET at=excluded.at";
async function dissolve(x) {
  const [, r] = await x.DB.batch([
    x.q(COOL + COOL2, x.me, x.cid, x.t),
    x.q("DELETE FROM club WHERE cid=?2 AND owner=?1 RETURNING cid", x.me, x.cid),
  ]);
  return rows(r)[0] ? x.ok({ dissolved: true }) : why(x);
}

/* ---------- 接任、退出 ---------- */
async function becomeOwner(x, cond, cut) {
  const [r] = await x.DB.batch([
    x.q(`UPDATE club SET owner=?1,state='ok',orphan_at=NULL WHERE cid=?2 AND kind='player' AND ${cond} AND ${NOT_OWNER} AND ${PERSON} AND EXISTS(SELECT 1 FROM club_member m WHERE m.cid=?2 AND m.acct=?1) RETURNING cid`, x.me, x.cid, cut),
    x.q("DELETE FROM club_invite WHERE cid=?2 AND EXISTS(SELECT 1 FROM club WHERE cid=?2 AND owner=?1)", x.me, x.cid),   /* 換社長：前任手上的邀請碼作廢 */
    x.q("DELETE FROM club_offer WHERE cid=?2 AND EXISTS(SELECT 1 FROM club WHERE cid=?2 AND owner=?1)", x.me, x.cid),
  ]);
  if (rows(r)[0]) return x.ok({ owner: true });
  const w = await x.q("SELECT (SELECT cid FROM club WHERE owner=?1) AS own,EXISTS(SELECT 1 FROM club_member WHERE cid=?2 AND acct=?1) AS mem", x.me, x.cid).first();
  if (!w.mem) return x.no(403, "not_member");
  return w.own && w.own !== x.cid ? x.no(409, "own_limit") : x.no(409, "no_offer");
}
const accept = x => becomeOwner(x, "state='ok' AND EXISTS(SELECT 1 FROM club_offer o WHERE o.cid=?2 AND o.acct=?1 AND o.exp>?3)", x.t);
const claim = x => becomeOwner(x, "state='orphan' AND orphan_at>?3", x.t - LIMITS.orphanDays * DAY);
async function leave(x) {
  /* 只剩自己一個人（社長或等接任的最後一人）＝解散；社長還有社員時要先移交 */
  const [, gone, r] = await x.DB.batch([
    x.q(COOL + ` AND ${HEADS}=1` + COOL2, x.me, x.cid, x.t),
    x.q(`DELETE FROM club AS c WHERE c.cid=?2 AND c.kind='player' AND ${HEADS}=1 AND EXISTS(SELECT 1 FROM club_member m WHERE m.cid=?2 AND m.acct=?1) RETURNING cid`, x.me, x.cid),
    x.q("DELETE FROM club_member WHERE cid=?2 AND acct=?1 AND NOT EXISTS(SELECT 1 FROM club WHERE cid=?2 AND owner=?1) RETURNING mid", x.me, x.cid),
  ]);
  if (rows(gone)[0]) return x.ok({ left: true, dissolved: true });
  if (rows(r)[0]) return x.ok({ left: true });
  const own = await x.q("SELECT 1 AS y FROM club WHERE cid=?2 AND owner=?1", x.me, x.cid).first();
  return own ? x.no(409, "owner_must_transfer") : x.no(403, "not_member");
}

/* ---------- 薦譜 ---------- */
async function post(x) {
  const { q, me, cid, b, t } = x, note = idx(NOTES, b.note === undefined ? "none" : b.note);
  if (!BOOKS.includes(b.book) || typeof b.game !== "string" || !GAME_ID.test(b.game) || note < 0) return x.no(400, "bad_request");
  const pid = rnd(12);
  const [r] = await x.DB.batch([
    q(`INSERT INTO club_post(pid,cid,acct,book,game,note,at) SELECT ?3,c.cid,?1,?4,?5,?6,?7 FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2 AND c.state<>'frozen' AND ${PERSON}
       AND NOT EXISTS(SELECT 1 FROM club_post d WHERE d.cid=?2 AND d.book=?4 AND d.game=?5 AND d.at>?8)
       AND NOT EXISTS(SELECT 1 FROM club_limit l WHERE l.acct=?1 AND l.k='post' AND l.at>?9 AND l.n>=${LIMITS.postPerDay}) RETURNING pid`, me, cid, pid, b.book, b.game, note, t, t - LIMITS.samePostDays * DAY, t - DAY),
    q("INSERT INTO club_limit(acct,k,at,n) SELECT ?1,'post',?3,1 FROM club_post WHERE pid=?2 ON CONFLICT(acct,k) DO UPDATE SET n=CASE WHEN at<=?4 THEN 1 ELSE n+1 END, at=CASE WHEN at<=?4 THEN excluded.at ELSE at END", me, pid, t, t - DAY),
    q(`DELETE FROM club_post WHERE cid=?1 AND EXISTS(SELECT 1 FROM club_post WHERE pid=?2) AND pid<>?2 AND pid NOT IN (SELECT pid FROM club_post WHERE cid=?1 AND pid<>?2 ORDER BY at DESC,pid LIMIT ${LIMITS.posts - 1})`, cid, pid),
  ]);
  if (rows(r)[0]) return x.ok({ pid });
  const w = await q("SELECT (SELECT state FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2) AS st,EXISTS(SELECT 1 FROM club_post d WHERE d.cid=?2 AND d.book=?3 AND d.game=?4 AND d.at>?5) AS dup", me, cid, b.book, b.game, t - LIMITS.samePostDays * DAY).first();
  if (!w.st) return x.no(403, "not_member");
  if (w.st === "frozen") return x.no(409, "club_frozen");
  return w.dup ? x.no(409, "already_posted") : x.no(429, "post_limit");
}
async function unpost(x) {   /* 推薦的人或社長可以撤下 */
  if (!MID.test(x.b.pid || "")) return x.no(400, "bad_request");
  const r = await x.q("DELETE FROM club_post WHERE pid=?3 AND cid=?2 AND EXISTS(SELECT 1 FROM club_member WHERE cid=?2 AND acct=?1) AND (acct=?1 OR EXISTS(SELECT 1 FROM club WHERE cid=?2 AND owner=?1)) RETURNING pid", x.me, x.cid, x.b.pid).first();
  return r ? x.ok({ removed: true }) : why(x, "no_such_post");
}

/* ---------- 掛盤：社員同意把正在下的這一盤給社員看 ---------- */
async function live(x) {
  const { q, me, cid, b, t } = x;
  if (typeof b.gid !== "string" || !/^[A-Za-z0-9_-]{6,64}$/.test(b.gid) || typeof b.rid !== "string" || !/^[A-Za-z0-9_:.-]{1,40}$/.test(b.rid) || (b.seat !== "r" && b.seat !== "b")
    || typeof b.pk !== "string" || !/^[A-Za-z0-9_-]{87}$/.test(b.pk) || typeof b.sig !== "string" || !/^[A-Za-z0-9_-]{86}$/.test(b.sig) || !Number.isSafeInteger(b.ts)) return x.no(400, "bad_request");
  const m = await q("SELECT mid FROM club_member WHERE cid=?2 AND acct=?1", me, cid).first();
  if (!m) return x.no(403, "not_member");
  if (Math.abs(t - b.ts) > 5 * MIN) return x.no(400, "stale");
  if (!await sigOk(b.pk, liveMsg({ cid, mid: m.mid, gid: b.gid, rid: b.rid, seat: b.seat, ts: b.ts }), b.sig)) return x.no(403, "bad_signature");
  const until = t + LIMITS.liveMinutes * MIN;
  const [, r] = await x.DB.batch([
    q("DELETE FROM club_live WHERE cid=?1 AND gid=?2 AND rid=?3 AND pk=?4 AND acct<>?5", cid, b.gid, b.rid, b.pk, me),   /* 同一支手機換帳號：同一把金鑰的同一盤只掛在最後簽的人名下 */
    q(`INSERT INTO club_live(cid,acct,gid,rid,seat,pk,until) SELECT c.cid,?1,?3,?4,?5,?6,?7 FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2 AND c.state<>'frozen' AND ${PERSON}
       ON CONFLICT(cid,acct) DO UPDATE SET gid=excluded.gid,rid=excluded.rid,seat=excluded.seat,pk=excluded.pk,until=excluded.until RETURNING cid`, me, cid, b.gid, b.rid, b.seat, b.pk, until),
  ]);
  return rows(r)[0] ? x.ok({ until }) : x.no(409, "club_frozen");
}
async function unlive(x) { await x.q("DELETE FROM club_live WHERE cid=?2 AND acct=?1", x.me, x.cid).run(); return x.ok({ live: false }); }

/* ---------- 檢舉、封鎖 ---------- */
async function report(x) {
  const { q, me, b, t, no } = x;
  if (!REASONS.includes(b.reason) || !["club", "member", "post", "live"].includes(b.kind)) return no(400, "bad_request");
  let c, ref, target, detail = "";
  if (b.code !== undefined) {   /* 還沒加入、只拿到邀請碼：可以檢舉這間社 */
    if (b.kind !== "club") return no(400, "bad_request");
    const r = await byCode(x); if (r.res) return r.res;
    c = r.c;
  } else {
    if (typeof b.cid !== "string") return no(400, "bad_request");
    c = await q("SELECT c.* FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2", me, b.cid).first();
    if (!c) return no(403, "not_member");
  }
  if (b.kind === "club") { ref = c.cid; target = c.owner; detail = c.name; }
  else {
    if (!MID.test(b.ref || "")) return no(400, "bad_request");
    const sql = b.kind === "member" ? "SELECT acct,alias||'.'||n AS d FROM club_member WHERE cid=?1 AND mid=?2"
      : b.kind === "post" ? "SELECT acct,book||'/'||game||'/'||note AS d FROM club_post WHERE cid=?1 AND pid=?2"
      : "SELECT l.acct,l.gid||'|'||l.rid||'|'||l.seat AS d FROM club_live l JOIN club_member m ON m.cid=l.cid AND m.acct=l.acct WHERE l.cid=?1 AND m.mid=?2";
    const r = await q(sql, c.cid, b.ref).first();
    if (!r) return no(404, "not_found");
    ref = b.kind === "live" ? r.d : b.ref; target = r.acct; detail = r.d;
  }
  if (target === me) return no(400, "bad_request");
  const old = await q("SELECT rid,at FROM club_report WHERE reporter=?1 AND kind=?2 AND ref=?3", me, b.kind, ref).first();
  if (old) return x.ok({ rid: old.rid, at: old.at, already: true });
  const l = await q(BUMP, me, "report", t, t - DAY).first();
  if (l.n > LIMITS.reportsPerDay) return no(429, "report_limit");
  const rid = "C" + rnd(9);
  const r = await q(`INSERT INTO club_report(rid,at,no,kind,ref,reason,detail,reporter,target) SELECT ?2,?3,?4,?5,?6,?7,?8,?1,?9 WHERE ${PERSON} ON CONFLICT DO NOTHING RETURNING rid`, me, rid, t, c.no, b.kind, ref, b.reason, String(detail), target || null).first();
  if (r) return x.ok({ rid, at: t });
  const again = await q("SELECT rid,at FROM club_report WHERE reporter=?1 AND kind=?2 AND ref=?3", me, b.kind, ref).first();
  return again ? x.ok({ rid: again.rid, at: again.at, already: true }) : no(403, "kid_mode");
}
async function block(x) {
  const { q, me, b, t } = x;
  if (typeof b.cid !== "string" || !MID.test(b.mid || "")) return x.no(400, "bad_request");
  const bid = rnd(12);
  const r = await q(`INSERT INTO club_block(bid,acct,target,alias,n,at) SELECT ?4,?1,m.acct,m.alias,m.n,?5 FROM club_member m WHERE m.cid=?2 AND m.mid=?3 AND m.acct<>?1 AND ${PERSON}
    AND EXISTS(SELECT 1 FROM club_member s WHERE s.cid=?2 AND s.acct=?1) AND (SELECT COUNT(*) FROM club_block WHERE acct=?1)<${LIMITS.blocks} ON CONFLICT(acct,target) DO UPDATE SET at=at RETURNING bid`, me, b.cid, b.mid, bid, t).first();
  if (r) return x.ok({ bid: r.bid });
  const w = await q("SELECT EXISTS(SELECT 1 FROM club_member WHERE cid=?2 AND acct=?1) AS mem,(SELECT COUNT(*) FROM club_block WHERE acct=?1) AS n", me, b.cid).first();
  return !w.mem ? x.no(403, "not_member") : w.n >= LIMITS.blocks ? x.no(409, "block_limit") : x.no(404, "no_such_member");
}
async function blocks({ q, me, ok }) { return ok({ blocks: rows(await q("SELECT bid,alias,n,at FROM club_block WHERE acct=?1 ORDER BY at DESC", me).all()).map(r => ({ bid: r.bid, ...aliasOut(r), at: r.at })) }); }
async function unblock(x) {
  if (!MID.test(x.b.bid || "")) return x.no(400, "bad_request");
  await x.q("DELETE FROM club_block WHERE bid=?2 AND acct=?1", x.me, x.b.bid).run();
  return x.ok({ unblocked: true });
}

/* open＝還沒同意規範、兒童模式鎖著也能打；其他一律先擋 */
const ROUTES = {
  meta: { GET: {} },
  me: { GET: { run: getMe, open: true }, PUT: { run: putMe, open: true, body: true } },
  create: { POST: { run: create, body: true } },
  official: { POST: { run: joinOfficial, body: true } },
  peek: { POST: { run: peek, body: true } },
  join: { POST: { run: join, body: true } },
  report: { POST: { run: report, body: true } },
  blocks: { GET: { run: blocks } },
  block: { POST: { run: block, body: true } },
  unblock: { POST: { run: unblock, body: true } },
};
const ROUTES_C = {
  "c/": { GET: { run: detail } },
  "c/invite": { GET: { run: getInvite }, POST: { run: newInvite }, DELETE: { run: delInvite } },
  "c/kick": { POST: { run: kick, body: true } },
  "c/transfer": { POST: { run: offer, body: true } },
  "c/accept": { POST: { run: accept } },
  "c/claim": { POST: { run: claim } },
  "c/leave": { POST: { run: leave } },
  "c/dissolve": { POST: { run: dissolve } },
  "c/post": { POST: { run: post, body: true } },
  "c/unpost": { POST: { run: unpost, body: true } },
  "c/live": { PUT: { run: live, body: true }, DELETE: { run: unlive } },
};

/* ---------- 刪帳號 ----------
   刪帳號的回應和順序不變；棋社這半另外做，做不成也不擋刪帳號：
   ① 先在 R2 留一張待辦 cd/<acct>.json → ② 照舊刪帳號 → ③ 清 D1（整批一起成功或一起失敗）→ ④ 清好才撕掉待辦。
   ③失敗時社員資格其實已經沒用了（帳號紀錄不在、工作階段全失效；重新登入換 gen＝另一個 acct），留下的列由 clubSweep 每小時補清。 */
const PENDING = "cd/";
export async function clubForget(env, a, t) {
  try {
    const me = await acctKey(env, a.uid, a.acct.gen);
    await env.SAVES.put(PENDING + me + ".json", JSON.stringify({ uid: a.uid, gen: a.acct.gen, at: t }), { httpMetadata: { contentType: "application/json" } });
    return me;
  } catch { return null; }
}
export async function clubPurge(env, me, t) {
  if (!me) return false;
  let timer;
  try {
    await Promise.race([purge(env.CLUB_DB, me, t), new Promise((_, bad) => { timer = setTimeout(() => bad(new Error("timeout")), env.CLUB_WAIT_MS || 4000); })]);
    await env.SAVES.delete([PENDING + me + ".json"]);
    return true;
  } catch { return false; } finally { clearTimeout(timer); }
}
async function purge(DB, me, t) {
  const q = (sql, ...v) => DB.prepare(sql).bind(...v);
  await DB.batch([
    q("INSERT INTO club_gone(acct,at) VALUES(?1,?2) ON CONFLICT(acct) DO NOTHING", me, t),
    /* 只剩他一個人的玩家棋社：解散 */
    q(`DELETE FROM club WHERE kind='player' AND cid IN (SELECT m.cid FROM club_member m WHERE m.acct=?1 AND (SELECT COUNT(*) FROM club_member h WHERE h.cid=m.cid)=1)`, me),
    /* 他當社長、還有別人的：邀請碼和移交作廢，進入 30 天等社員接任，不硬塞給誰 */
    q("DELETE FROM club_invite WHERE cid IN (SELECT cid FROM club WHERE owner=?1)", me),
    q("DELETE FROM club_offer WHERE cid IN (SELECT cid FROM club WHERE owner=?1)", me),
    q("UPDATE club SET owner=NULL,orphan_at=?2,state=CASE state WHEN 'ok' THEN 'orphan' ELSE state END WHERE owner=?1", me, t),
    q("DELETE FROM club_member WHERE acct=?1", me),   /* 薦譜、掛盤、移交靠外鍵一起刪 */
    q("DELETE FROM club_ban WHERE acct=?1", me),
    q("DELETE FROM club_block WHERE acct=?1 OR target=?1", me),
    q("DELETE FROM club_limit WHERE acct=?1", me),
    q("DELETE FROM club_person WHERE acct=?1", me),
    q("UPDATE club_report SET reporter=NULL WHERE reporter=?1", me),
    q("UPDATE club_report SET target=NULL WHERE target=?1", me),
  ]);
}

/* 每小時一次（wrangler.toml 的 crons）：補做沒清完的刪帳號，再清過期的東西 */
export async function clubSweep(env, t) {
  if (!env.CLUB_DB || !env.SAVES) return;
  const l = await env.SAVES.list({ prefix: PENDING, limit: 50 });
  for (const o of l.objects) {
    const r = await env.SAVES.get(o.key), p = r && await r.json();
    if (!p) continue;
    const alive = await env.SAVES.get("a/" + p.uid + ".json"), cur = alive && await alive.json();
    if (cur && cur.gen === p.gen) { if (t - p.at > 60 * MIN) await env.SAVES.delete([o.key]); continue; }   /* 留了待辦、帳號卻沒刪成：不能清他的棋社 */
    await clubPurge(env, o.key.slice(PENDING.length, -".json".length), t);
  }
  const q = (sql, ...v) => env.CLUB_DB.prepare(sql).bind(...v);
  await env.CLUB_DB.batch([
    q("DELETE FROM club WHERE owner IS NULL AND kind='player' AND orphan_at<=?1", t - LIMITS.orphanDays * DAY),
    q("DELETE FROM club_post WHERE at<=?1", t - LIMITS.postDays * DAY),
    q("DELETE FROM club_live WHERE until<=?1", t),
    q("DELETE FROM club_invite WHERE exp<=?1", t - LIMITS.inviteDays * DAY),   /* 過期後再留 7 天：讓人看到「邀請碼過期」而不是「打錯」 */
    q("DELETE FROM club_offer WHERE exp<=?1", t),
    q("DELETE FROM club_ban WHERE until<=?1", t),
    q("DELETE FROM club_limit WHERE at<=?1", t - 30 * DAY),
    q("DELETE FROM club_report WHERE at<=?1", t - REPORT_DAYS * DAY),
    q("DELETE FROM club_gone WHERE at<=?1", t - GONE_DAYS * DAY),
  ]);
}
