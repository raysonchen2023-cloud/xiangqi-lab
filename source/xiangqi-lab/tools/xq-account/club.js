// W520 棋社第一階段：後端 API（/v1/club/*）。跟帳號 Worker 同一支，資料放 D1（綁定 CLUB_DB，資料表在 migrations/）。
// 預設關：wrangler.toml 的 CLUB_ON 不是 "1" 時，/v1/club/* 跟沒有這個功能一樣回 404，也不碰 D1。
// 部署現況：12/23 開發者授權建 D1 xq-club（wrangler.toml 已填 database_id）、migrations/ 0001 和 0002 已套用；D1、每小時排程、次數限制都寫在 wrangler.toml，開關 CLUB_ON 還是 "0"。
//   之後改資料表：先 wrangler d1 migrations apply xq-club --remote 再部署程式。檢舉管理另外要 wrangler secret put CLUB_ADMIN_KEY。前端和隱私文件都好了、開發者點頭，才把 CLUB_ON 改 "1" 部署。退回上一版的做法見 API 契約第 8 節。
//   關掉只改 CLUB_ON，D1 綁定要留著：刪帳號才會繼續清棋社資料。
// 規則（開發者 12/23 選「輕量常設棋社」「邀請碼＋官方新手社」）：每社 30 人、每人建 1 社、最多加入 3 社（官方新手社不算）、沒有任何自由輸入文字、
//   不開聊天、不用 MQTT 保留訊息、兒童模式整個關閉。
// 身分：棋社裡一律用 acct＝雜湊（uid＋gen＋胡椒），跟帳號綁、不跟裝置綁；對外只給每社各自亂數的 mid。
// 權限：每個寫入都把「他現在還是社長／社員、同意過規範、沒鎖兒童模式、沒刪帳號」寫在同一句 SQL 的 WHERE 裡，不是先查再寫，兩個請求同時來也鑽不過去。
//   例外只有收回自己的東西：拿下自己的掛盤、解除自己的封鎖，只驗是不是自己的（進門時照樣先擋兒童鎖）。
// 兒童鎖：伺服器這道只是輔助，真正的門是手機上的家長密碼。伺服器不知道哪支手機開著兒童模式，要 App 通知才鎖；能重新登入 Apple／Google 帳號的人就能解鎖。
// 用量：人數、版本號由資料表的觸發器維護；前端每分鐘來問時帶上次的版本 ?v=，沒變只讀幾列。沒改變東西的動作不寫資料庫。
// 管理（/v1/club/admin/*，看檔尾）：Worker secret CLUB_ADMIN_KEY 有設才有，跟 CLUB_ON 無關；平常用 tools/club-admin.js 操作。
// 測試：node --test source/xiangqi-lab/tools/test-club-api-1223.js（用 node 內建 sqlite 真的跑這裡的 SQL）
const MIN = 60000, DAY = 86400000;
export const LIMITS = {
  members: 30, own: 1, join: 3, posts: 30, postDays: 30, postPerDay: 3, samePostDays: 7, inviteDays: 7, offerDays: 7,
  kickBanDays: 30, recreateDays: 7, orphanDays: 30, liveMinutes: 10, codeTries: 10, codeWindowMinutes: 15, reportsPerDay: 10, blocks: 200,
  officialDays: 1, writesPerDay: 200, reportAgainDays: 30, removedDays: 7,
};
export const RULES = 1;                    /* 棋社規範版本：改版時加 1，所有人要重新同意 */
const FRESH_MS = 10 * MIN;                 /* 解除兒童鎖：工作階段要是鎖上之後才登入的，而且在 10 分鐘內 */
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
/* 官方棋譜庫（data/books.json）和每本書真正的代號格式。只收這些格式，代號就夾帶不了電話、帳號；棋譜庫加新書或新的編號法時要跟著改這裡 */
export const GAME_IDS = {
  shiqingyaqu: /^sq\d{3}$/, juzhongmi: /^j[cq]\d{3}(_\d{2,3})?$/, meihuapu: /^mh\d{3}$/, kaiju: /^(zc|jp|tl|mq|cb|sq|bf|fm|ws|hz)\d{3}(_\d{1,2})?$/,
  canju: /^(zx|ys|xw|jz|mr|lk)\d{3}$/, xuyinchuan: /^xy\d{3}$/, gmgames: /^gm\d{5}$/, brilliant: /^bx-(t(19|20)\d\d-\d{5}|gm\d{5})-\d{2,3}$/, jinju: /^jj-\d{3}$/,
};
export const BOOKS = Object.keys(GAME_IDS);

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

/* 對局代號只收 net.js 真的會產生的樣子（2026-10-30 第一版到現在都沒變過）：
   gid＝Math.random().toString(36).slice(2,10)＋Date.now().toString(36)。rid＝開局時間 2026-12-23T03-00-00。
   千秋盃 gid＝"cup"＋12 位 16 進位＋時間：裁判台程式不在這個倉庫，這是 git 歷史裡 2026-11-13 那一版的寫法，開盃賽前要用真的 gid 試一次。
   兩個都帶時間，要落在 7 天前到 1 天後（對手的手機時鐘會不準）。
   驗不了的空間：一般對局前面 0～8 個亂數字、千秋盃 12 位 16 進位，再加上時間那 8 字的後 5、6 個字（範圍內任何一毫秒都合法）。
   所以代號裡還是藏得下一小段字；前端不可以把 gid、rid 顯示出來，只拿來找對局 */
const near = (x, t) => x > t - 7 * DAY && x < t + DAY;
export function okGame(gid, rid, t) {
  const g = typeof gid === "string" && /^(?:cup[0-9a-f]{12}|[a-z0-9]{0,8})([a-z0-9]{8})$/.exec(gid);
  const r = typeof rid === "string" && /^(\d{4}-\d\d-\d\d)T(\d\d)-(\d\d)-(\d\d)$/.exec(rid);
  return !!(g && r && near(parseInt(g[1], 36), t) && near(Date.parse(`${r[1]}T${r[2]}:${r[3]}:${r[4]}Z`), t));
}
const str = (re, v) => typeof v === "string" && re.test(v);   /* 陣列、物件一律不收：RegExp.test 會把 ["X"] 轉成 "X" */
const CID1 = /^[A-Z0-9]{10}$/, MID = /^[A-Z0-9]{12}$/;

/* ---------- 共用的 SQL 條件 ---------- */
const PERSON = "EXISTS(SELECT 1 FROM club_person p WHERE p.acct=?1 AND p.kid=0 AND p.rules=" + RULES + " AND NOT EXISTS(SELECT 1 FROM club_banned z WHERE z.acct=?1))";   /* 同意過規範、沒有鎖兒童模式、沒刪帳號、沒被停用；?1 一律是自己 */
const NOT_OWNER = "NOT EXISTS(SELECT 1 FROM club o WHERE o.owner=?1)";
const JOINED = "(SELECT COUNT(*) FROM club_member j JOIN club jc ON jc.cid=j.cid WHERE j.acct=?1 AND jc.kind='player')";
/* 在這一社說得上話的人：現在是社員，或 7 天內被移除的（被踢了還是可以檢舉、封鎖） */
const NEARBY = `(EXISTS(SELECT 1 FROM club_member y WHERE y.cid=?2 AND y.acct=?1) OR EXISTS(SELECT 1 FROM club_ban y WHERE y.cid=?2 AND y.acct=?1 AND y.until>?3))`;
const nearbyCut = t => t + (LIMITS.kickBanDays - LIMITS.removedDays) * DAY;
const BUMP = "INSERT INTO club_limit(acct,k,at,n) SELECT ?1,?2,?3,1 WHERE " + PERSON + " ON CONFLICT(acct,k) DO UPDATE SET n=CASE WHEN at<=?4 THEN 1 ELSE n+1 END, at=CASE WHEN at<=?4 THEN excluded.at ELSE at END RETURNING n,at";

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
  if (key === "meta") return json(req, env, 200, { rules: RULES, limits: LIMITS, official: OFFICIAL, names: NAMES, seals: SEALS, aliases: ALIASES, notes: NOTES, reasons: REASONS, books: BOOKS }, { "Cache-Control": "public, max-age=300" });

  let a = await auth(req, env);
  if (!a) return no(401, "unauthorized");
  /* 只有 PUT me 會讓一個帳號在棋社裡從無到有。動手前要先留好「棋社有人在用」的記號，而且記號寫好之後再驗一次帳號還在（為什麼夠用：看檔尾「刪帳號」） */
  if (key === "me" && method === "PUT" && !(t - (OPEN_SEEN.get(DB) ?? -Infinity) < HALF)) {
    try { await DB.prepare(OPEN_MARK).bind(t, t - HALF).run(); } catch { return no(503, "club_down"); }
    a = await auth(req, env);
    if (!a) return no(401, "unauthorized");
    OPEN_SEEN.set(DB, t);
  }
  const me = await acctKey(env, a.uid, a.acct.gen);
  if (limited("club:" + me, 60, env)) return no(429, "rate_limited");
  const spec = table[key][method], write = method !== "GET";
  /* 每分鐘：全部 60 次；寫入 20 次，退出、拿下掛盤、檢舉、封鎖、移除（spec.safe）另外算 30 次，不會被別的寫入擠掉 */
  if (write && (spec.safe ? limited("clubs:" + me, 30, env) : limited("clubw:" + me, 20, env))) return no(429, "rate_limited");
  if (env.CLUB_RL) { let r = null; try { r = await env.CLUB_RL.limit({ key: me }); } catch { r = null; } if (r && r.success === false) return no(429, "rate_limited"); }   /* Cloudflare 的次數限制（同一地點共用計數）；沒綁或壞掉就只靠上面那道 */
  let b = {};
  if (spec.body) {
    const r = await readJson(req, 4096);
    if (r.tooLarge) return no(413, "too_large");
    if (r.bad) return no(400, "bad_request");
    b = r.v;
  }
  try {
    const q = (sql, ...v) => DB.prepare(sql).bind(...v);
    const person = await q("SELECT rules,kid,kid_at,(SELECT n FROM club_limit WHERE acct=?1 AND k='w' AND at>?2) AS w,(SELECT until FROM club_banned WHERE acct=?1) AS ban FROM club_person WHERE acct=?1", me, write ? t - DAY : t).first();
    if (person && person.ban && person.ban <= t) { await q("DELETE FROM club_banned WHERE acct=?1 AND until<=?2", me, t).run(); person.ban = 0; }   /* 停用期滿 */
    if (!spec.open) {
      if (!person || (!person.kid && person.rules !== RULES)) return no(403, "rules_required", { rules: RULES });
      if (person.kid) return no(403, "kid_mode");
      if (person.ban) return no(403, "club_banned", { until: person.ban });
      if (write && !spec.safe && person.w >= LIMITS.writesPerDay) return no(429, "daily_limit");
    }
    const x = { env, DB, q, me, person, t, b, cid, ok, no, seen: new URL(req.url).searchParams.get("v"), same: false, fresh: typeof a.iat === "number" && !!person && a.iat > person.kid_at && t - a.iat <= FRESH_MS };
    const res = await spec.run(x);
    if (write && !spec.safe && res.status === 200 && !x.same) await q(BUMP, me, "w", t, t - DAY).first();   /* 真的改到東西才記一次：一個帳號一天最多改 200 次，灌不爆大家共用的寫入額度。safe 的不算也不擋：它們要先有算次數的動作（加入、掛盤、解除封鎖）才做得了下一次，檢舉另有每天 10 件 */
    return res;
  } catch { return no(503, "club_down"); }   /* D1 沒建表、斷線、額度用完：棋社暫停，登入、存檔、刪帳號不受影響 */
}

const rows = r => (r && r.results) || [];
const clubOut = c => ({ cid: c.cid, no: 1000 + c.no, kind: c.kind, name: c.name, ...(c.seq ? { seq: c.seq } : {}), seal: word(SEALS, c.seal).code, state: c.state, count: c.heads });
const aliasOut = r => ({ alias: word(ALIASES, r.alias).code, n: r.n });
const same = (x, o) => { x.same = true; return x.ok(o); };   /* 結果本來就是這樣：不寫資料庫，也不算次數 */
const ALIAS = b => (b.alias === undefined ? idx(ALIASES, pick(ALIASES)) : idx(ALIASES, b.alias));

/* ---------- 我的狀態 ---------- */
async function getMe({ q, me, person, t, ok, DB }) {
  const base = { rules: RULES, agreed: !!person && person.rules === RULES, kid: !!(person && person.kid) };
  if (!base.agreed || base.kid) return ok({ ...base, clubs: [], offers: [] });   /* 兒童模式：連自己有哪些社都不給 */
  if (person.ban) return ok({ ...base, banned: { until: person.ban }, clubs: [], offers: [] });
  const [c, o] = await DB.batch([
    q(`SELECT c.*,m.mid,m.alias,m.n,c.owner=?1 AS own FROM club_member m JOIN club c ON c.cid=m.cid WHERE m.acct=?1 ORDER BY m.at`, me),
    q("SELECT cid,exp FROM club_offer WHERE acct=?1 AND exp>?2", me, t),
  ]);
  return ok({ ...base, clubs: rows(c).map(r => ({ ...clubOut(r), role: r.own ? "owner" : "member", me: { mid: r.mid, ...aliasOut(r) } })), offers: rows(o).map(r => ({ cid: r.cid, exp: r.exp })) });
}
async function putMe(x) {
  const { q, me, person, t, b, ok, no, fresh, DB } = x, agree = b.rules === RULES && b.kid === false;   /* 鎖著時送來的同意不算數 */
  if (typeof b.kid !== "boolean" || (b.rules !== undefined && b.rules !== RULES)) return no(400, "bad_request");
  if (!person && !b.kid && !agree) return no(403, "rules_required", { rules: RULES });
  if (person && person.kid && !b.kid && !fresh) return no(403, "login_again");
  const rules = agree ? RULES : person ? person.rules : 0;
  if (person && !!person.kid === b.kid && person.rules === rules) return same(x, { agreed: rules === RULES, kid: b.kid });
  /* 沒開過棋社的帳號也鎖得住：只存鎖，rules=0。已經鎖著再鎖一次不改 kid_at。解鎖時 kid_at 要還是剛才驗過的那一次，免得跟新的上鎖交錯 */
  const [r] = await DB.batch([
    q(`INSERT INTO club_person(acct,rules,agreed,kid,kid_at) SELECT ?1,?2,?3,?4,?5 WHERE NOT EXISTS(SELECT 1 FROM club_gone WHERE acct=?1)
       ON CONFLICT(acct) DO UPDATE SET kid=excluded.kid,kid_at=CASE WHEN excluded.kid=1 AND kid=0 THEN excluded.kid_at ELSE kid_at END,rules=MAX(rules,excluded.rules),agreed=CASE WHEN excluded.rules>rules THEN excluded.agreed ELSE agreed END
       WHERE excluded.kid=1 OR kid=0 OR kid_at=?6 RETURNING rules,kid`, me, rules, t, b.kid ? 1 : 0, b.kid ? t : 0, person ? person.kid_at : 0),
    q("DELETE FROM club_live WHERE acct=?1 AND ?2=1", me, b.kid ? 1 : 0),
  ]);
  const p = rows(r)[0];
  if (p) return ok({ agreed: p.rules === RULES, kid: !!p.kid });
  return b.kid || !person ? no(401, "unauthorized") : no(403, "login_again");
}

/* ---------- 建社、加入 ---------- */
async function create({ q, me, t, b, ok, no, DB }) {
  const seal = idx(SEALS, b.seal), al = ALIAS(b);
  if (idx(NAMES, b.name) < 0 || seal < 0 || al < 0) return no(400, "bad_request");
  const cid = rnd(10), mid = rnd(12);
  const [r] = await DB.batch([
    q(`INSERT INTO club(cid,kind,name,seal,owner,made) SELECT ?2,'player',?3,?4,?1,?5 WHERE ${PERSON} AND ${NOT_OWNER} AND ${JOINED}<${LIMITS.join} AND NOT EXISTS(SELECT 1 FROM club_limit WHERE acct=?1 AND k='cool' AND at>?6) RETURNING no`, me, cid, b.name, seal, t, t - LIMITS.recreateDays * DAY),
    q("INSERT INTO club_member(cid,acct,mid,alias,n,at) SELECT cid,?1,?3,?4,1,?5 FROM club WHERE cid=?2 AND owner=?1", me, cid, mid, al, t),
  ]);
  if (rows(r)[0]) return ok({ cid, no: 1000 + rows(r)[0].no, mid });
  const w = await q(`SELECT ${NOT_OWNER} AS free,${JOINED} AS joined`, me).first();
  if (!w.free) return no(409, "own_limit");
  if (w.joined >= LIMITS.join) return no(409, "join_limit");
  const c = await q("SELECT at FROM club_limit WHERE acct=?1 AND k='cool'", me).first();
  return no(409, "create_cooldown", c ? { until: c.at + LIMITS.recreateDays * DAY } : {});
}

/* 用邀請碼找棋社。猜錯才寫一次、滿 10 次就只讀不寫；猜對完全不寫 */
async function byCode({ env, q, me, t, b, no }) {
  const code = normCode(b.code);
  if (!code) return { res: no(400, "bad_request") };
  const w = LIMITS.codeWindowMinutes * MIN, h = await codeHash(env, code), stop = at => ({ res: no(429, "too_many_codes", { until: at + w }) });
  const l = await q("SELECT at FROM club_limit WHERE acct=?1 AND k='code' AND at>?2 AND n>=?3", me, t - w, LIMITS.codeTries).first();
  if (l) return stop(l.at);
  const c = await q("SELECT c.*,i.exp FROM club_invite i JOIN club c ON c.cid=i.cid WHERE i.h=?1 AND c.kind='player' AND c.state='ok'", h).first();
  if (!c) { const n = await q(BUMP, me, "code", t, t - w).first(); return n && n.n > LIMITS.codeTries ? stop(n.at) : { res: no(404, "bad_code") }; }
  return c.exp <= t ? { res: no(410, "code_expired") } : { c, h };
}
async function peek(x) {
  x.same = true;
  const r = await byCode(x);
  return r.res || x.ok({ ...clubOut(r.c), full: r.c.heads >= LIMITS.members });   /* 只給社名、社印、人數；沒加入看不到名冊 */
}
async function join(x) {
  const { q, me, t, b, ok, no } = x, al = ALIAS(b);
  if (al < 0) return no(400, "bad_request");
  const r = await byCode(x);
  if (r.res) return r.res;
  const mid = rnd(12), cid = r.c.cid;
  const had = () => q("SELECT mid FROM club_member WHERE cid=?1 AND acct=?2", cid, me).first();
  let m = await had();
  if (m) return same(x, { cid, mid: m.mid, already: true });   /* 連按兩次、換手機再按一次：同一筆社籍 */
  /* 人數、每人社數、邀請碼還有沒有效、有沒有被移除過，全在這一句裡判：D1 一次只跑一個寫入，搶最後一個名額只有一個人成功 */
  const ins = await q(`INSERT INTO club_member(cid,acct,mid,alias,n,at) SELECT c.cid,?1,?3,?4,c.mseq+1,?5 FROM club c JOIN club_invite i ON i.cid=c.cid
       WHERE i.h=?2 AND i.exp>?5 AND c.kind='player' AND c.state='ok' AND ${PERSON} AND c.heads<${LIMITS.members} AND ${JOINED}<${LIMITS.join}
       AND NOT EXISTS(SELECT 1 FROM club_ban x WHERE x.cid=c.cid AND x.acct=?1 AND x.until>?5) ON CONFLICT DO NOTHING RETURNING cid`, me, r.h, mid, al, t).first();
  if (ins) return ok({ cid, mid });
  m = await had();
  if (m) return same(x, { cid, mid: m.mid, already: true });
  const w = await q(`SELECT (SELECT heads FROM club WHERE cid=?2) AS heads,${JOINED} AS joined,EXISTS(SELECT 1 FROM club_ban WHERE cid=?2 AND acct=?1 AND until>?3) AS ban`, me, cid, t).first();
  if (w.ban) return no(403, "removed");
  if (w.joined >= LIMITS.join) return no(409, "join_limit");
  if (w.heads >= LIMITS.members) return no(409, "club_full");
  return no(404, "bad_code");
}

/* 官方新手社：不用邀請碼。放進編號最小、還有空位的那一間；全滿就自動開下一間（千秋雅集二、三……）。退出後 1 天才能再進，免得反覆進出 */
const IN_OFFICIAL = "EXISTS(SELECT 1 FROM club_member f JOIN club fc ON fc.cid=f.cid WHERE f.acct=?1 AND fc.kind='official')";
const ROOM = `c.kind='official' AND c.state='ok' AND c.heads<${LIMITS.members}`;   /* 要跟索引 club_official_room 的條件一字不差才用得到 */
/* 管理者把他移出某一間官方社：30 天內不再排進同一間 */
const NOT_HERE = "NOT EXISTS(SELECT 1 FROM club_ban x WHERE x.cid=c.cid AND x.acct=?1 AND x.until>?4)";
const OFF_OK = "NOT EXISTS(SELECT 1 FROM club_limit l WHERE l.acct=?1 AND l.k='off' AND l.at>?5)";
async function joinOfficial(x) {
  const { q, me, t, b, ok, no, DB } = x, al = ALIAS(b);
  if (al < 0) return no(400, "bad_request");
  const mine = () => q("SELECT c.cid,c.seq,m.mid FROM club_member m JOIN club c ON c.cid=m.cid WHERE m.acct=?1 AND c.kind='official'", me).first();
  let r = await mine();
  if (r) return same(x, { cid: r.cid, seq: r.seq, mid: r.mid, already: true });
  const mid = rnd(12), cut = t - LIMITS.officialDays * DAY;
  await DB.batch([
    q(`INSERT INTO club(cid,kind,seq,name,seal,made) SELECT ?2,'official',(SELECT COALESCE(MAX(seq),0)+1 FROM club WHERE kind='official'),?3,0,?4
       WHERE ${PERSON} AND NOT ${IN_OFFICIAL} AND ${OFF_OK} AND NOT EXISTS(SELECT 1 FROM club c WHERE ${ROOM} AND ${NOT_HERE})`, me, rnd(10), OFFICIAL.code, t, cut),
    q(`INSERT INTO club_member(cid,acct,mid,alias,n,at) SELECT c.cid,?1,?2,?3,c.mseq+1,?4 FROM club c
       WHERE ${ROOM} AND ${NOT_HERE} AND ${PERSON} AND NOT ${IN_OFFICIAL} AND ${OFF_OK} ORDER BY c.seq LIMIT 1`, me, mid, al, t, cut),
  ]);
  r = await mine();
  if (r) return r.mid === mid ? ok({ cid: r.cid, seq: r.seq, mid }) : same(x, { cid: r.cid, seq: r.seq, mid: r.mid, already: true });
  const w = await q("SELECT at FROM club_limit WHERE acct=?1 AND k='off' AND at>?2", me, cut).first();
  return w ? no(409, "official_cooldown", { until: w.at + LIMITS.officialDays * DAY }) : no(403, "kid_mode");
}

/* ---------- 棋社內頁：社員名冊＋薦譜＋掛盤 ----------
   前端每分鐘來問時帶 ?v=<上次的 v>：名冊、薦譜、社長都沒變就回 same:true，只附掛盤（掛盤 10 分鐘一變，不算進版本）。
   acct 只在這裡拿來對照，不會放進回應。 */
async function detail(x) {
  const { env, q, me, t, cid, ok, no, DB, seen } = x;
  const [c, of, ls, bl] = await DB.batch([
    q("SELECT c.*,m.mid,c.owner=?1 AS own FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2", me, cid),
    q("SELECT m.mid,o.acct,o.exp FROM club_offer o JOIN club_member m ON m.cid=o.cid AND m.acct=o.acct WHERE o.cid=?1 AND o.exp>?2", cid, t),
    q("SELECT m.mid,l.acct,l.gid,l.rid,l.seat,l.pk,l.until FROM club_live l JOIN club_member m ON m.cid=l.cid AND m.acct=l.acct WHERE l.cid=?1 AND l.until>?2", cid, t),
    q("SELECT bid,acct,target,cid FROM club_block WHERE acct=?1 UNION ALL SELECT bid,acct,target,'' FROM club_block WHERE target=?1", me),
  ]);
  const r = rows(c)[0];
  if (!r) return no(403, "not_member");   /* 沒有這間社也回一樣的：外人試不出社在不在 */
  const club = { ...clubOut(r), made: r.made, ...(r.orphan_at ? { orphanUntil: r.orphan_at + LIMITS.orphanDays * DAY } : {}) };
  const head = { club, role: r.own ? "owner" : "member", mid: r.mid };
  if (r.state === "frozen") return ok({ ...head, members: [], posts: [], live: [] });   /* 停權：只看得到停權這件事 */
  const hide = new Set(rows(bl).map(b => (b.acct === me ? b.target : b.acct))), mark = new Set(rows(bl).filter(b => b.acct === me && b.cid === cid).map(b => b.target));
  const o = rows(of)[0];
  /* 版本＝這社的 rev＋跟我有關的封鎖：在別社按的封鎖也會藏薦譜，不算進來就會看到舊畫面。混成一段雜湊，看不出是哪一種變了 */
  head.v = (await sha(["club-v", cid, r.rev, ...rows(bl).map(b => b.bid).sort(), env.UID_PEPPER].join("|"))).slice(0, 16);
  head.live = rows(ls).filter(l => !hide.has(l.acct)).map(l => ({ mid: l.mid, gid: l.gid, rid: l.rid, seat: l.seat, pk: l.pk, until: l.until }));
  if (o && (r.own || o.acct === me)) head.offer = { mid: o.mid, exp: o.exp };
  if (seen === head.v) return ok({ ...head, same: true });
  const [ms, ps] = await DB.batch([q("SELECT mid,acct,alias,n,at FROM club_member WHERE cid=?1", cid), q("SELECT pid,acct,book,game,note,at FROM club_post WHERE cid=?1 AND at>?2", cid, t - LIMITS.postDays * DAY)]);
  const mids = new Map(rows(ms).map(m => [m.acct, m.mid]));
  return ok({
    ...head,
    members: rows(ms).sort((a, b) => (b.acct === r.owner) - (a.acct === r.owner) || a.n - b.n).map(m => ({ mid: m.mid, ...aliasOut(m), at: m.at, ...(m.acct === r.owner ? { owner: true } : {}), ...(mark.has(m.acct) ? { blocked: true } : {}) })),
    posts: rows(ps).filter(p => !hide.has(p.acct)).sort((a, b) => b.at - a.at || (a.pid < b.pid ? -1 : 1)).map(p => ({ pid: p.pid, mid: mids.get(p.acct), book: p.book, game: p.game, note: word(NOTES, p.note).code, at: p.at })),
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
const OWNED = "c.cid=?2 AND c.owner=?1 AND c.kind='player' AND c.state='ok' AND " + PERSON;
async function getInvite(x) {
  const r = await x.q(`SELECT i.iid,i.exp FROM club c LEFT JOIN club_invite i ON i.cid=c.cid WHERE ${OWNED}`, x.me, x.cid).first();
  if (!r) return why(x);
  return x.ok(r.iid && r.exp > x.t ? { code: await codeOf(x.env, r.iid), exp: r.exp } : { code: null });
}
async function newInvite(x) {
  const iid = rnd(16), code = await codeOf(x.env, iid), exp = x.t + LIMITS.inviteDays * DAY;
  const r = await x.q(`INSERT INTO club_invite(cid,iid,h,exp) SELECT c.cid,?3,?4,?5 FROM club c WHERE ${OWNED} ON CONFLICT(cid) DO UPDATE SET iid=excluded.iid,h=excluded.h,exp=excluded.exp RETURNING cid`, x.me, x.cid, iid, await codeHash(x.env, code), exp).first();
  return r ? x.ok({ code, exp }) : why(x);
}
async function delInvite(x) {
  const [c] = await x.DB.batch([
    x.q(`SELECT 1 AS y FROM club c WHERE ${OWNED}`, x.me, x.cid),
    x.q(`DELETE FROM club_invite WHERE cid IN (SELECT c.cid FROM club c WHERE ${OWNED})`, x.me, x.cid),
  ]);
  return rows(c)[0] ? x.ok({ revoked: true }) : why(x);
}
async function kick(x) {
  if (!str(MID, x.b.mid)) return x.no(400, "bad_request");
  const T = `FROM club c JOIN club_member m ON m.cid=c.cid WHERE ${OWNED} AND m.mid=?3 AND m.acct<>c.owner`;
  const [, r] = await x.DB.batch([
    x.q(`INSERT INTO club_ban(cid,acct,until) SELECT m.cid,m.acct,?4 ${T} ON CONFLICT(cid,acct) DO UPDATE SET until=excluded.until`, x.me, x.cid, x.b.mid, x.t + LIMITS.kickBanDays * DAY),
    x.q(`DELETE FROM club_member WHERE mid IN (SELECT m.mid ${T}) RETURNING mid`, x.me, x.cid, x.b.mid),
  ]);
  return rows(r)[0] ? x.ok({ removed: true }) : why(x, "no_such_member");
}
async function offer(x) {
  if (x.b.mid === null) {
    const [c, d] = await x.DB.batch([x.q(`SELECT 1 AS y FROM club c WHERE ${OWNED}`, x.me, x.cid), x.q(`DELETE FROM club_offer WHERE cid IN (SELECT c.cid FROM club c WHERE ${OWNED}) RETURNING cid`, x.me, x.cid)]);
    return !rows(c)[0] ? why(x) : rows(d)[0] ? x.ok({ offer: null }) : same(x, { offer: null });   /* 本來就沒有移交：不算次數 */
  }
  if (!str(MID, x.b.mid)) return x.no(400, "bad_request");
  const exp = x.t + LIMITS.offerDays * DAY;
  const r = await x.q(`INSERT INTO club_offer(cid,acct,exp) SELECT m.cid,m.acct,?4 FROM club c JOIN club_member m ON m.cid=c.cid WHERE ${OWNED} AND m.mid=?3 AND m.acct<>c.owner ON CONFLICT(cid) DO UPDATE SET acct=excluded.acct,exp=excluded.exp RETURNING cid`, x.me, x.cid, x.b.mid, exp).first();
  return r ? x.ok({ offer: { mid: x.b.mid, exp } }) : why(x, "no_such_member");
}
/* 解散：停權中不行，免得清掉證據、換一間重來 */
const SHUT = `c.cid=?2 AND c.kind='player' AND c.state<>'frozen' AND ${PERSON}`;
const COOL = k => `INSERT INTO club_limit(acct,k,at,n) SELECT ?1,'${k}',?3,1 FROM club c `, COOL2 = " ON CONFLICT(acct,k) DO UPDATE SET at=excluded.at";
async function dissolve(x) {
  const [, r] = await x.DB.batch([
    x.q(COOL("cool") + `WHERE ${SHUT} AND c.owner=?1` + COOL2, x.me, x.cid, x.t),
    x.q(`DELETE FROM club AS c WHERE ${SHUT} AND c.owner=?1 RETURNING cid`, x.me, x.cid),
  ]);
  return rows(r)[0] ? x.ok({ dissolved: true }) : why(x);
}

/* ---------- 接任、退出 ---------- */
async function becomeOwner(x, cond, cut) {   /* 前任的邀請碼和移交由資料表的觸發器作廢（只在社長真的換人時） */
  const r = await x.q(`UPDATE club SET owner=?1,state='ok',orphan_at=NULL WHERE cid=?2 AND kind='player' AND ${cond} AND ${NOT_OWNER} AND ${PERSON} AND EXISTS(SELECT 1 FROM club_member m WHERE m.cid=?2 AND m.acct=?1) RETURNING cid`, x.me, x.cid, cut).first();
  if (r) return x.ok({ owner: true });
  const w = await x.q("SELECT (SELECT cid FROM club WHERE owner=?1) AS own,(SELECT state FROM club WHERE cid=?2) AS st,EXISTS(SELECT 1 FROM club_member WHERE cid=?2 AND acct=?1) AS mem", x.me, x.cid).first();
  if (!w.mem) return x.no(403, "not_member");
  if (w.own === x.cid) return same(x, { owner: true });   /* 重送：早就是社長了 */
  if (w.st === "frozen") return x.no(409, "club_frozen");
  return w.own ? x.no(409, "own_limit") : x.no(409, "no_offer");
}
const accept = x => becomeOwner(x, "state='ok' AND EXISTS(SELECT 1 FROM club_offer o WHERE o.cid=?2 AND o.acct=?1 AND o.exp>?3)", x.t);
const claim = x => becomeOwner(x, "state='orphan' AND orphan_at>?3", x.t - LIMITS.orphanDays * DAY);
async function leave(x) {
  /* 只剩自己一個人（社長或等接任的最後一人）＝解散；社長還有社員時要先移交 */
  const LAST = `WHERE ${SHUT} AND c.heads=1 AND EXISTS(SELECT 1 FROM club_member m WHERE m.cid=?2 AND m.acct=?1)`;
  const [, , gone, r] = await x.DB.batch([
    x.q(COOL("cool") + LAST + " AND c.owner=?1" + COOL2, x.me, x.cid, x.t),
    x.q(COOL("off") + `WHERE c.cid=?2 AND c.kind='official' AND c.state='ok' AND ${PERSON} AND EXISTS(SELECT 1 FROM club_member m WHERE m.cid=?2 AND m.acct=?1)` + COOL2, x.me, x.cid, x.t),
    x.q(`DELETE FROM club AS c ${LAST} RETURNING cid`, x.me, x.cid),
    x.q(`DELETE FROM club_member WHERE cid=?2 AND acct=?1 AND ${PERSON} AND NOT EXISTS(SELECT 1 FROM club WHERE cid=?2 AND owner=?1) RETURNING mid`, x.me, x.cid),
  ]);
  if (rows(gone)[0]) return x.ok({ left: true, dissolved: true });   /* 官方社被停權時退出不寫冷卻（上面的 state），馬上可以進另一間 */
  if (rows(r)[0]) return x.ok({ left: true });
  const own = await x.q("SELECT state FROM club WHERE cid=?2 AND owner=?1", x.me, x.cid).first();
  return own ? x.no(409, own.state === "frozen" ? "club_frozen" : "owner_must_transfer") : x.no(403, "not_member");
}

/* ---------- 薦譜 ---------- */
async function post(x) {
  const { q, me, cid, b, t } = x, note = idx(NOTES, b.note === undefined ? "none" : b.note);
  if (typeof b.book !== "string" || !Object.prototype.hasOwnProperty.call(GAME_IDS, b.book) || !str(GAME_IDS[b.book], b.game) || note < 0) return x.no(400, "bad_request");
  const pid = rnd(12);
  const [r] = await x.DB.batch([
    q(`INSERT INTO club_post(pid,cid,acct,book,game,note,at) SELECT ?3,c.cid,?1,?4,?5,?6,?7 FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2 AND c.state<>'frozen' AND ${PERSON}
       AND NOT EXISTS(SELECT 1 FROM club_post d WHERE d.cid=?2 AND d.book=?4 AND d.game=?5 AND d.at>?8)
       AND NOT EXISTS(SELECT 1 FROM club_limit l WHERE l.acct=?1 AND l.k='post' AND l.at>?9 AND l.n>=${LIMITS.postPerDay}) RETURNING pid`, me, cid, pid, b.book, b.game, note, t, t - LIMITS.samePostDays * DAY, t - DAY),
    q("INSERT INTO club_limit(acct,k,at,n) SELECT ?1,'post',?3,1 FROM club_post WHERE cid=?5 AND pid=?2 ON CONFLICT(acct,k) DO UPDATE SET n=CASE WHEN at<=?4 THEN 1 ELSE n+1 END, at=CASE WHEN at<=?4 THEN excluded.at ELSE at END", me, pid, t, t - DAY, cid),
    q(`DELETE FROM club_post WHERE cid=?1 AND EXISTS(SELECT 1 FROM club_post WHERE cid=?1 AND pid=?2) AND pid<>?2 AND pid NOT IN (SELECT pid FROM club_post WHERE cid=?1 AND pid<>?2 ORDER BY at DESC,pid LIMIT ${LIMITS.posts - 1})`, cid, pid),
  ]);
  if (rows(r)[0]) return x.ok({ pid });
  const w = await q("SELECT (SELECT state FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2) AS st,EXISTS(SELECT 1 FROM club_post d WHERE d.cid=?2 AND d.book=?3 AND d.game=?4 AND d.at>?5) AS dup", me, cid, b.book, b.game, t - LIMITS.samePostDays * DAY).first();
  if (!w.st) return x.no(403, "not_member");
  if (w.st === "frozen") return x.no(409, "club_frozen");
  return w.dup ? x.no(409, "already_posted") : x.no(429, "post_limit");
}
async function unpost(x) {   /* 推薦的人或社長可以撤下 */
  if (!str(MID, x.b.pid)) return x.no(400, "bad_request");
  const r = await x.q("DELETE FROM club_post WHERE pid=?3 AND cid=?2 AND " + PERSON + " AND EXISTS(SELECT 1 FROM club_member WHERE cid=?2 AND acct=?1) AND EXISTS(SELECT 1 FROM club WHERE cid=?2 AND state<>'frozen') AND (acct=?1 OR EXISTS(SELECT 1 FROM club WHERE cid=?2 AND owner=?1)) RETURNING pid", x.me, x.cid, x.b.pid).first();
  return r ? x.ok({ removed: true }) : why(x, "no_such_post");
}

/* ---------- 掛盤：社員同意把正在下的這一盤給社員看 ---------- */
async function live(x) {
  const { q, me, cid, b, t } = x;
  if (!okGame(b.gid, b.rid, t) || (b.seat !== "r" && b.seat !== "b") || !str(/^[A-Za-z0-9_-]{87}$/, b.pk) || !str(/^[A-Za-z0-9_-]{86}$/, b.sig) || !Number.isSafeInteger(b.ts)) return x.no(400, "bad_request");
  const m = await q("SELECT m.mid,l.gid,l.rid,l.seat,l.pk,l.until FROM club_member m LEFT JOIN club_live l ON l.cid=m.cid AND l.acct=m.acct WHERE m.cid=?2 AND m.acct=?1", me, cid).first();
  if (!m) return x.no(403, "not_member");
  if (Math.abs(t - b.ts) > 5 * MIN) return x.no(400, "stale");
  if (!await sigOk(b.pk, liveMsg({ cid, mid: m.mid, gid: b.gid, rid: b.rid, seat: b.seat, ts: b.ts }), b.sig)) return x.no(403, "bad_signature");
  const until = t + LIMITS.liveMinutes * MIN;
  const again = m.gid === b.gid && m.rid === b.rid && m.seat === b.seat && m.pk === b.pk;
  if (again && m.until - t > (LIMITS.liveMinutes - 3) * MIN) return same(x, { until: m.until });   /* 3 分鐘內重送同一盤：不寫 */
  x.same = again;   /* 續掛同一盤不算每日次數，下一整天也不會被擋 */
  const [, r] = await x.DB.batch([
    q("DELETE FROM club_live WHERE cid=?1 AND gid=?2 AND rid=?3 AND pk=?4 AND acct<>?5", cid, b.gid, b.rid, b.pk, me),   /* 同一支手機換帳號：同一把金鑰的同一盤只掛在最後簽的人名下 */
    q(`INSERT INTO club_live(cid,acct,gid,rid,seat,pk,until) SELECT c.cid,?1,?3,?4,?5,?6,?7 FROM club c JOIN club_member m ON m.cid=c.cid AND m.acct=?1 WHERE c.cid=?2 AND c.state<>'frozen' AND ${PERSON}
       ON CONFLICT(cid,acct) DO UPDATE SET gid=excluded.gid,rid=excluded.rid,seat=excluded.seat,pk=excluded.pk,until=excluded.until RETURNING cid`, me, cid, b.gid, b.rid, b.seat, b.pk, until),
  ]);
  return rows(r)[0] ? x.ok({ until }) : x.no(409, "club_frozen");
}
async function unlive(x) { const r = await x.q("DELETE FROM club_live WHERE cid=?2 AND acct=?1 RETURNING cid", x.me, x.cid).first(); return r ? x.ok({ live: false }) : same(x, { live: false }); }

/* ---------- 檢舉、封鎖 ---------- */
/* 被檢舉的人在寫入那一刻才從資料表取：檢舉送到一半對方刪了帳號，就找不到人、不留下他的識別 */
const REPORT_SRC = {
  club: "SELECT c.cid AS ref,c.owner AS acct,c.name AS d,c.no FROM club c WHERE c.cid=?2",
  member: "SELECT m.mid AS ref,m.acct,m.alias||'.'||m.n AS d,c.no FROM club_member m JOIN club c ON c.cid=m.cid WHERE m.cid=?2 AND m.mid=?4",
  post: "SELECT p.pid AS ref,p.acct,p.book||'/'||p.game||'/'||p.note AS d,c.no FROM club_post p JOIN club c ON c.cid=p.cid WHERE p.cid=?2 AND p.pid=?4",
  live: "SELECT l.gid||'|'||l.rid||'|'||l.seat AS ref,l.acct,l.gid||'|'||l.rid||'|'||l.seat AS d,c.no FROM club_live l JOIN club c ON c.cid=l.cid JOIN club_member m ON m.cid=l.cid AND m.acct=l.acct WHERE l.cid=?2 AND m.mid=?4",
};
async function report(x) {
  const { q, me, b, t, no } = x;
  if (typeof b.kind !== "string" || !Object.prototype.hasOwnProperty.call(REPORT_SRC, b.kind) || !REASONS.includes(b.reason)) return no(400, "bad_request");
  let cid = b.cid, open = 0;
  if (b.code !== undefined) {   /* 還沒加入、只拿到邀請碼：可以檢舉這間社 */
    if (b.kind !== "club") return no(400, "bad_request");
    const r = await byCode(x); if (r.res) return r.res;
    cid = r.c.cid; open = 1;
  } else if (!str(CID1, cid) || (b.kind !== "club" && !str(MID, b.ref))) return no(400, "bad_request");
  const ref = b.kind === "club" ? "" : b.ref, src = `SELECT s.*,?4 AS _ FROM (${REPORT_SRC[b.kind]}) s WHERE (?5=1 OR ${NEARBY})`, args = [me, cid, nearbyCut(t), ref, open];
  const s = await q(`SELECT z.ref,z.acct IS ?1 AS mine,(SELECT rid||'.'||at FROM club_report o WHERE o.reporter=?1 AND o.kind=?6 AND o.ref=z.ref AND o.reason=?7 AND o.at>?8) AS old FROM (${src}) z`, ...args, b.kind, b.reason, t - LIMITS.reportAgainDays * DAY).first();
  if (!s) { const m = open || await q(`SELECT ${NEARBY} AS y`, me, cid, nearbyCut(t)).first().then(r => r.y); return m ? no(404, "not_found") : no(403, "not_member"); }
  if (s.mine) return no(400, "bad_request");
  if (s.old) { const [rid, at] = s.old.split("."); return same(x, { rid, at: +at, already: true }); }   /* 同一件、同一個理由 30 天內只收一次 */
  const rid = "C" + rnd(9);
  const r = await q(`INSERT INTO club_report(rid,at,no,kind,ref,reason,detail,reporter,target) SELECT ?9,?10,z.no,?6,z.ref,?7,z.d,?1,z.acct FROM (${src}) z WHERE ${PERSON}
    AND NOT EXISTS(SELECT 1 FROM club_report o WHERE o.reporter=?1 AND o.kind=?6 AND o.ref=z.ref AND o.reason=?7 AND o.at>?8)
    AND (SELECT COUNT(*) FROM club_report o WHERE o.reporter=?1 AND o.at>?11)<${LIMITS.reportsPerDay} RETURNING rid`, ...args, b.kind, b.reason, t - LIMITS.reportAgainDays * DAY, rid, t, t - DAY).first();
  if (r) return x.ok({ rid, at: t });
  const w = await q("SELECT (SELECT rid||'.'||at FROM club_report WHERE reporter=?1 AND kind=?2 AND ref=?3 AND reason=?4 ORDER BY at DESC LIMIT 1) AS old,(SELECT COUNT(*) FROM club_report WHERE reporter=?1 AND at>?5) AS n", me, b.kind, s.ref, b.reason, t - DAY).first();
  if (w.old) { const [o, at] = w.old.split("."); return same(x, { rid: o, at: +at, already: true }); }
  return w.n >= LIMITS.reportsPerDay ? no(429, "report_limit") : no(404, "not_found");
}
async function block(x) {
  const { q, me, b, t } = x;
  if (!str(CID1, b.cid) || !str(MID, b.mid)) return x.no(400, "bad_request");
  const had = await q("SELECT k.bid FROM club_member m JOIN club_block k ON k.acct=?1 AND k.target=m.acct AND k.cid=?2 WHERE m.mid=?3 AND m.cid=?2", me, b.cid, b.mid).first();
  if (had) return same(x, { bid: had.bid });
  const bid = rnd(12);
  const r = await q(`INSERT INTO club_block(bid,cid,acct,target,alias,n,at) SELECT ?5,?2,?1,m.acct,m.alias,m.n,?6 FROM club_member m WHERE m.cid=?2 AND m.mid=?4 AND m.acct<>?1 AND ${PERSON}
       AND ${NEARBY} AND (SELECT COUNT(*) FROM club_block WHERE acct=?1)<${LIMITS.blocks} ON CONFLICT DO NOTHING RETURNING bid`, me, b.cid, nearbyCut(t), b.mid, bid, t).first();
  if (r) return x.ok({ bid });
  const w = await q(`SELECT ${NEARBY} AS mem,(SELECT COUNT(*) FROM club_block WHERE acct=?1) AS n`, me, b.cid, nearbyCut(t)).first();
  return !w.mem ? x.no(403, "not_member") : w.n >= LIMITS.blocks ? x.no(409, "block_limit") : x.no(404, "no_such_member");
}
async function blocks({ q, me, ok }) { return ok({ blocks: rows(await q("SELECT bid,cid,alias,n,at FROM club_block WHERE acct=?1", me).all()).sort((a, b) => b.at - a.at).map(r => ({ bid: r.bid, cid: r.cid, ...aliasOut(r), at: r.at })) }); }
async function unblock(x) {
  if (!str(MID, x.b.bid)) return x.no(400, "bad_request");
  const r = await x.q("DELETE FROM club_block WHERE bid=?2 AND acct=?1 RETURNING bid", x.me, x.b.bid).first();
  return r ? x.ok({ unblocked: true }) : same(x, { unblocked: true });
}

/* open＝還沒同意規範、兒童模式鎖著也能打；其他一律先擋。safe＝保護自己和棋社的動作，不受每日次數限制 */
const ROUTES = {
  meta: { GET: {} },
  me: { GET: { run: getMe, open: true }, PUT: { run: putMe, open: true, body: true } },
  create: { POST: { run: create, body: true } },
  official: { POST: { run: joinOfficial, body: true } },
  peek: { POST: { run: peek, body: true } },
  join: { POST: { run: join, body: true } },
  report: { POST: { run: report, body: true, safe: true } },
  blocks: { GET: { run: blocks } },
  block: { POST: { run: block, body: true, safe: true } },
  unblock: { POST: { run: unblock, body: true } },
};
const ROUTES_C = {
  "c/": { GET: { run: detail } },
  "c/invite": { GET: { run: getInvite }, POST: { run: newInvite }, DELETE: { run: delInvite } },
  "c/kick": { POST: { run: kick, body: true, safe: true } },
  "c/transfer": { POST: { run: offer, body: true } },
  "c/accept": { POST: { run: accept } },
  "c/claim": { POST: { run: claim } },
  "c/leave": { POST: { run: leave, safe: true } },
  "c/dissolve": { POST: { run: dissolve } },
  "c/post": { POST: { run: post, body: true } },
  "c/unpost": { POST: { run: unpost, body: true } },
  "c/live": { PUT: { run: live, body: true }, DELETE: { run: unlive, safe: true } },
};

/* ---------- 刪帳號 ----------
   刪除記號 club_gone 擋的是「刪除前就驗過身分、刪完才寫進來」的 PUT me。棋社沒人在用時不用擋，也就不留：開關關著時刪帳號，D1 不會多東西。
   不能拿自己這份 CLUB_ON 來判斷：部署換開關時，新舊兩種設定會同時跑一陣子，關著的那份處理刪帳號、開著的那份還有 PUT me 在路上，就會留下沒有主人的資料。
   改看 D1 裡的記號（club_limit 的 '#'、'open'，PUT me 留的，兩天內算有人在用）。不管怎麼交錯都不會漏：
     清理時看得到記號 → 寫了 club_gone → 晚到的 PUT me 寫不進去；早到的已經寫好，同一批清理就刪掉了。
     清理時看不到記號 → 清理比記號早，而帳號在清理前就刪了 → PUT me 留好記號再驗帳號時一定是 401，不會往下寫。
   其他寫入都要先有 club_person（PERSON），那一列只有 PUT me 寫得出來。記號最久隔 12＋12 小時才更新，清理認 2 天，中間留一整天給還沒跑完的請求。 */
const HALF = DAY / 2, OPEN_SEEN = new WeakMap();   /* 這個執行個體上次確認記號的時間 */
const OPEN_MARK = "INSERT INTO club_limit(acct,k,at,n) VALUES('#','open',?1,1) ON CONFLICT(acct,k) DO UPDATE SET at=excluded.at WHERE at<=?2";
/*
   刪帳號的回應和順序不變；棋社這半另外做，做不成也不擋刪帳號：
   ① 先在 R2 留一張待辦 cd/<acct>.json → ② 照舊刪帳號 → ③ 清 D1（整批一起成功或一起失敗）→ ④ 清好才撕掉待辦。
   D1 清好就不留待辦。D1 壞掉時查不出這個人有沒有用過棋社，所以一律留，每小時排程清好就撕掉。
   ①失敗照樣做③；③也失敗就再試著補一張待辦，兩邊都一直失敗才算沒清成。
   ③失敗時社員資格其實已經沒用了（帳號紀錄不在、工作階段全失效；重新登入換 gen＝另一個 acct），留下的列由 clubSweep 每小時補清。 */
const PENDING = "cd/";
const todo = (env, p) => env.SAVES.put(PENDING + p.me + ".json", JSON.stringify({ uid: p.uid, gen: p.gen, at: p.at }), { httpMetadata: { contentType: "application/json" } });
export async function clubForget(env, a, t) {
  const p = { me: await acctKey(env, a.uid, a.acct.gen), uid: a.uid, gen: a.acct.gen, at: t, kept: false };
  try { await todo(env, p); p.kept = true; } catch { p.kept = false; }
  return p;
}
export async function clubPurge(env, p, t) {
  let timer;
  try {
    await Promise.race([purge(env.CLUB_DB, p.me, t), new Promise((_, bad) => { timer = setTimeout(() => bad(new Error("timeout")), env.CLUB_WAIT_MS || 4000); })]);
  } catch {
    if (!p.kept) try { await todo(env, p); } catch { /* 兩邊都寫不進去：帳號照樣刪，名單上會留一個沒有主人的稱號 */ }
    return false;
  } finally { clearTimeout(timer); }
  try { await env.SAVES.delete([PENDING + p.me + ".json"]); } catch { /* 留著也沒關係，下一輪排程再清一次結果一樣 */ }
  return true;
}
async function purge(DB, me, t) {
  const q = (sql, ...v) => DB.prepare(sql).bind(...v);
  await DB.batch([
    q("INSERT INTO club_gone(acct,at) SELECT ?1,?2 WHERE EXISTS(SELECT 1 FROM club_limit WHERE acct='#' AND k='open' AND at>?3) ON CONFLICT(acct) DO NOTHING", me, t, t - 2 * DAY),
    /* 只剩他一個人的玩家棋社：解散 */
    q(`DELETE FROM club WHERE kind='player' AND cid IN (SELECT m.cid FROM club_member m WHERE m.acct=?1) AND heads=1`, me),
    /* 他當社長、還有別人的：進入 30 天等社員接任，不硬塞給誰；邀請碼和移交由觸發器作廢 */
    q("UPDATE club SET owner=NULL,orphan_at=?2,state=CASE state WHEN 'ok' THEN 'orphan' ELSE state END WHERE owner=?1", me, t),
    q("DELETE FROM club_member WHERE acct=?1", me),   /* 薦譜、掛盤、移交靠外鍵一起刪 */
    q("DELETE FROM club_ban WHERE acct=?1", me),
    q("DELETE FROM club_block WHERE acct=?1 OR target=?1", me),
    q("DELETE FROM club_limit WHERE acct=?1", me),
    q("DELETE FROM club_person WHERE acct=?1", me),
    q("UPDATE club_report SET reporter=NULL WHERE reporter=?1", me),
    q("UPDATE club_report SET target=NULL WHERE target=?1", me),
    q("DELETE FROM club_banned WHERE acct=?1", me),
    q("UPDATE club_log SET acct=NULL,subj='gone',data=NULL WHERE acct=?1", me),   /* 管理紀錄留下做了什麼，認不出是誰，也不能再復原 */
  ]);
}

/* 每小時一次（wrangler.toml 的 crons）：先補做沒清完的刪帳號，一筆壞掉不影響下一筆；再清過期的東西（要掃整張表，所以一天一次，每張表各自跑） */
export async function clubSweep(env, t) {
  if (!env.CLUB_DB || !env.SAVES) return;
  const q = (sql, ...v) => env.CLUB_DB.prepare(sql).bind(...v);
  let cursor, page = 0;
  try {
    do {
      const l = await env.SAVES.list({ prefix: PENDING, limit: 100, ...(cursor ? { cursor } : {}) });
      for (const o of l.objects) try { await sweepOne(env, o.key, t); } catch { /* 這一筆下一輪再試 */ }
      cursor = l.truncated ? l.cursor : null;
    } while (cursor && ++page < 5);
  } catch { /* R2 讀不到：過期清理照跑 */ }
  try { if (await q("SELECT 1 AS y FROM club_limit WHERE acct='#' AND k='sweep' AND at>?1", t - 23 * 60 * MIN).first()) return; } catch { return; }
  let good = true;
  for (const [sql, cut] of [
    ["DELETE FROM club WHERE owner IS NULL AND kind='player' AND state<>'frozen' AND orphan_at<=?1", t - LIMITS.orphanDays * DAY],
    ["DELETE FROM club_post WHERE at<=?1", t - LIMITS.postDays * DAY],
    ["DELETE FROM club_live WHERE until<=?1", t],
    ["DELETE FROM club_invite WHERE exp<=?1", t - LIMITS.inviteDays * DAY],   /* 過期後再留 7 天：讓人看到「邀請碼過期」而不是「打錯」 */
    ["DELETE FROM club_offer WHERE exp<=?1", t],
    ["DELETE FROM club_ban WHERE until<=?1", t],
    ["DELETE FROM club_limit WHERE at<=?1", t - 30 * DAY],
    ["DELETE FROM club_report WHERE at<=?1", t - REPORT_DAYS * DAY],
    ["DELETE FROM club_gone WHERE at<=?1", t - GONE_DAYS * DAY],
    ["DELETE FROM club_banned WHERE until<=?1", t],
    ["DELETE FROM club_log WHERE at<=?1", t - REPORT_DAYS * DAY],
  ]) try { await q(sql, cut).run(); } catch { good = false; }
  if (good) try { await q("INSERT INTO club_limit(acct,k,at,n) VALUES('#','sweep',?1,1) ON CONFLICT(acct,k) DO UPDATE SET at=excluded.at", t).run(); } catch { /* 下個小時再跑一次 */ }
}
async function sweepOne(env, key, t) {
  const me = /^cd\/([0-9a-f]{64})\.json$/.exec(key), r = me && await env.SAVES.get(key);
  if (!r) return;
  const p = await r.json();
  if (typeof p.uid !== "string" || typeof p.gen !== "string") return;
  const alive = await env.SAVES.get("a/" + p.uid + ".json"), cur = alive && await alive.json();
  if (cur && cur.gen === p.gen) { if (t - p.at > 60 * MIN) await env.SAVES.delete([key]); return; }   /* 留了待辦、帳號卻沒刪成：不能清他的棋社 */
  await clubPurge(env, { me: me[1], uid: p.uid, gen: p.gen, at: p.at, kept: true }, t);
}

/* ---------- 檢舉管理（/v1/club/admin/*） ----------
   驗權：標頭 X-Club-Admin 要等於 Worker secret CLUB_ADMIN_KEY（至少 32 字，固定時間比較）。沒設密鑰、密鑰太短、沒帶標頭：跟沒有這個端點一樣。
   這個標頭不在 CORS 允許清單裡，瀏覽器網頁送不進來，只給本機工具用。同一個網路位址 15 分鐘錯 5 次就停，對的也不收。
   動作：先把「動到什麼、復原要用什麼」寫成一筆紀錄，動作照那筆紀錄做，同一筆交易。紀錄寫不進去（對象不在、已經做過）就什麼都不做。
   回應裡的人只有 acct 雜湊和稱號，沒有別的個資。 */
const ADMIN = "/v1/club/admin/", BAD_MAX = 5, BAD_MS = 15 * MIN, BAD = new Map();
const HASH = /^[0-9a-f]{64}$/, WHO = /^[A-Za-z0-9_-]{2,20}$/, RID = /^C[A-Z0-9]{9}$/, LOGID = /^G[A-Z0-9]{9}$/;
async function sameKey(a, b) {
  const [x, y] = (await Promise.all([a, b].map(s => crypto.subtle.digest("SHA-256", enc.encode(s))))).map(v => new Uint8Array(v));
  let d = 0; for (let i = 0; i < 32; i++) d |= x[i] ^ y[i];
  return d === 0;
}
/* 限流用的位址：IPv6 一戶就有一整段，縮寫（::）先展開再取前 64 位元；IPv4 對映位址（::ffff:1.2.3.4，十六進位寫法也算）當成那個 IPv4 */
export function ipKey(ip) {
  if (!ip || !ip.includes(":")) return ip || "?";
  const v4 = /^(.*:)(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(ip), s = v4 ? v4[1] + (v4[2] * 256 + +v4[3]).toString(16) + ":" + (v4[4] * 256 + +v4[5]).toString(16) : ip;
  const [a, b] = s.split("::").map(x => (x ? x.split(":") : [])), g = (b ? [...a, ...Array(Math.max(0, 8 - a.length - b.length)).fill("0"), ...b] : a).map(x => parseInt(x, 16));
  if (g.length === 8 && g[5] === 0xffff && g.slice(0, 5).every(x => x === 0)) return [g[6] >> 8, g[6] & 255, g[7] >> 8, g[7] & 255].join(".");
  return g.slice(0, 4).map(x => x.toString(16)).join(":");
}

/* 回 null＝當作沒有這個端點，交回 worker.js 走原本的路 */
export async function clubAdmin(req, env, path, kit) {
  const { json, err, readJson, limited, now } = kit, t = now(env), key = env.CLUB_ADMIN_KEY, got = req.headers.get("X-Club-Admin");
  if (typeof key !== "string" || key.length < 32 || !got || !path.startsWith(ADMIN)) return null;
  const ok = o => json(req, env, 200, o), no = (status, code, more) => err(req, env, status, code, more), ip = ipKey(req.headers.get("CF-Connecting-IP"));
  if (BAD.size > 5000) for (const [k, v] of BAD) if (t - v.t >= BAD_MS) BAD.delete(k);
  let w = BAD.get(ip);
  if (!w || t - w.t >= BAD_MS) BAD.set(ip, w = { t, n: 0 });
  if (w.n >= BAD_MAX || limited("adm:" + ip, 60, env)) return no(429, "rate_limited");
  w.n++;   /* 先記一次、對了再退：同時送很多個也算得到 */
  if (!await sameKey(got, key)) return no(401, "bad_key");
  w.n--;
  const name = path.slice(ADMIN.length), read = req.method === "GET", table = read ? ADMIN_GET : ADMIN_ACT;
  if (!Object.prototype.hasOwnProperty.call(table, name)) return Object.prototype.hasOwnProperty.call(read ? ADMIN_ACT : ADMIN_GET, name) ? no(405, "method_not_allowed") : no(404, "not_found");
  if (!read && req.method !== "POST") return no(405, "method_not_allowed");
  const DB = env.CLUB_DB;
  if (!DB) return no(503, "club_down");
  const x = { DB, t, ok, no, q: (sql, ...v) => DB.prepare(sql).bind(...v), u: new URL(req.url).searchParams, b: {} };
  if (!read) { const r = await readJson(req, 4096); if (r.tooLarge) return no(413, "too_large"); if (r.bad) return no(400, "bad_request"); x.b = r.v; }
  try { return read ? await table[name](x) : await act(x, name); } catch { return no(503, "club_down"); }
}

const showNo = n => (n === null ? null : 1000 + n), inNo = v => (Number.isSafeInteger(v) && v > 1000 ? v - 1000 : null);
const isDay = v => Number.isSafeInteger(v) && v >= 1 && v <= 365;
function detailOut(kind, d) {
  if (kind === "club") return { name: d };
  if (kind === "member") { const [a, n] = d.split("."); return aliasOut({ alias: +a, n: +n }); }
  if (kind === "post") { const [book, game, note] = d.split("/"); return { book, game, note: word(NOTES, +note).code }; }
  const [gid, rid, seat] = d.split("|"); return { gid, rid, seat };
}
/* 未處理的檢舉，舊的在前，一次 50 件；now＝現在的樣子（社解散、人走了、薦譜撤了就是 null），times＝同一件、同一人總共被檢舉幾次（含已結案） */
async function admReports({ q, u, ok, no }) {
  const m = /^(\d{1,15})\.(C[A-Z0-9]{9})$/.exec(u.get("after") || "0.C000000000"); if (!m) return no(400, "bad_request");
  const r = rows(await q(`SELECT r.*,c.cid,c.kind AS ck,c.name,c.seq,c.seal,c.state,c.heads,c.owner,m.mid,m.alias,m.n,p.pid,l.until AS live,b.until AS ban,
      (SELECT COUNT(*) FROM club_report i WHERE i.kind=r.kind AND i.ref=r.ref) AS t1,(SELECT COUNT(*) FROM club_report i WHERE i.target=r.target) AS t2,
      (SELECT COUNT(DISTINCT i.reporter) FROM club_report i WHERE i.target=r.target) AS t3
    FROM club_report r LEFT JOIN club c ON c.no=r.no LEFT JOIN club_member m ON m.cid=c.cid AND m.acct=r.target
      LEFT JOIN club_post p ON r.kind='post' AND p.cid=c.cid AND p.pid=r.ref
      LEFT JOIN club_live l ON r.kind='live' AND l.cid=c.cid AND l.acct=r.target AND l.gid||'|'||l.rid||'|'||l.seat=r.ref
      LEFT JOIN club_banned b ON b.acct=r.target
    WHERE r.done=0 AND (r.at>?1 OR (r.at=?1 AND r.rid>?2)) ORDER BY r.at,r.rid LIMIT 51`, +m[1], m[2]).all());
  const list = r.slice(0, 50), z = list.at(-1);
  return ok({
    reports: list.map(e => ({
      rid: e.rid, at: e.at, no: showNo(e.no), kind: e.kind, reason: e.reason, ref: e.ref, detail: detailOut(e.kind, e.detail), reporter: e.reporter, target: e.target,
      now: {
        club: e.cid ? { ...clubOut({ ...e, no: e.no, kind: e.ck }), owner: !!e.owner } : null,
        member: e.mid ? { mid: e.mid, ...aliasOut(e), owner: e.owner === e.target } : null,
        ...(e.kind === "post" ? { post: !!e.pid } : {}), ...(e.kind === "live" ? { live: e.live || null } : {}), banned: e.ban || null,
      },
      times: { item: e.t1, person: e.t2, reporters: e.t3 },
    })),
    next: r.length > 50 ? z.at + "." + z.rid : null,
  });
}
async function admClub({ q, u, DB, ok, no }) {
  const n = inNo(Number(u.get("no"))); if (n === null) return no(400, "bad_request");
  const [c, m, p] = await DB.batch([
    q("SELECT * FROM club WHERE no=?1", n),
    q("SELECT m.*,b.until AS ban FROM club_member m JOIN club c ON c.cid=m.cid LEFT JOIN club_banned b ON b.acct=m.acct WHERE c.no=?1 ORDER BY m.n", n),
    q("SELECT p.*,m.mid FROM club_post p JOIN club c ON c.cid=p.cid JOIN club_member m ON m.cid=p.cid AND m.acct=p.acct WHERE c.no=?1 ORDER BY p.at DESC", n),
  ]);
  const r = rows(c)[0]; if (!r) return no(404, "not_found");
  return ok({
    club: { ...clubOut(r), made: r.made },
    members: rows(m).map(e => ({ mid: e.mid, ...aliasOut(e), at: e.at, acct: e.acct, owner: e.acct === r.owner, banned: e.ban || null })),
    posts: rows(p).map(e => ({ pid: e.pid, mid: e.mid, book: e.book, game: e.game, note: word(NOTES, e.note).code, at: e.at })),
  });
}
const admBans = async ({ q, t, ok }) => ok({ bans: rows(await q("SELECT acct,until,at FROM club_banned WHERE until>?1 ORDER BY at DESC LIMIT 200", t).all()) });
async function admLog({ q, u, ok, no }) {
  const s = u.get("before") || "999999999999"; if (!/^\d{1,12}$/.test(s)) return no(400, "bad_request");
  const r = rows(await q("SELECT l.*,EXISTS(SELECT 1 FROM club_log n WHERE n.undo=l.id) AS undone FROM club_log l WHERE l.seq<?1 ORDER BY l.seq DESC LIMIT 51", +s).all());
  return ok({ log: r.slice(0, 50).map(e => ({ id: e.id, at: e.at, by: e.who, act: e.act, no: showNo(e.no), rid: e.rid, undo: e.undo, undone: !!e.undone, acct: e.acct, effect: effect(e) })), next: r.length > 50 ? String(r[49].seq) : null });
}
const ADMIN_GET = { reports: admReports, club: admClub, bans: admBans, log: admLog };

/* 給人看的「這個動作動到什麼」 */
function effect(e) {
  const d = e.data ? JSON.parse(e.data) : {}, o = { ...d };
  if ("alias" in d) Object.assign(o, aliasOut(d));
  if ("note" in d) o.note = word(NOTES, d.note).code;
  if ("posts" in d) o.posts = d.posts.length;
  return o;
}
/* 動作的寫法：plan＝挑出對象的查詢（欄位固定 subj,acct,no,cid,data，挑不到就不做）；steps＝照紀錄做的 SQL，?1 一律是紀錄代號 */
const CLUB_DATA = "json_object('state',c.state,'name',c.name,'seq',c.seq,'heads',c.heads)";
const LOG = f => `(SELECT ${f} FROM club_log WHERE id=?1)`;
const SET_STATE = s => [`UPDATE club SET state='${s}' WHERE cid=${LOG("cid")}`];
const POST_BACK = src => `INSERT INTO club_post(cid,pid,acct,book,game,note,at) SELECT cid,pid,acct,book,game,note,at FROM (${src}) WHERE at>?2 ORDER BY at DESC LIMIT MAX(0,${LIMITS.posts}-(SELECT COUNT(*) FROM club_post WHERE cid=${LOG("cid")}))`;
const ACTS = {
  freeze: { ok: b => inNo(b.no) !== null, plan: ({ b }) => [`SELECT 'club:'||c.no AS subj,NULL AS acct,c.no,c.cid,${CLUB_DATA} AS data FROM club c WHERE c.no=?1 AND c.state<>'frozen'`, inNo(b.no)], steps: () => [SET_STATE("frozen")] },
  thaw: { ok: b => inNo(b.no) !== null, plan: ({ b }) => [`SELECT 'club:'||c.no AS subj,NULL AS acct,c.no,c.cid,${CLUB_DATA} AS data FROM club c WHERE c.no=?1 AND c.state='frozen'`, inNo(b.no)], steps: () => [SET_STATE("ok")] },
  /* 移出一個人：30 天不能回來；是社長就換成等社員接任；整社只剩他時不做（會變成空社，改用停權） */
  remove: {
    ok: b => inNo(b.no) !== null && str(MID, b.mid),
    plan: ({ b }) => [`SELECT 'member:'||m.mid AS subj,m.acct,c.no,c.cid,json_object('mid',m.mid,'alias',m.alias,'n',m.n,'at',m.at,'owner',m.acct IS c.owner,'posts',
        json((SELECT json_group_array(json_object('pid',p.pid,'book',p.book,'game',p.game,'note',p.note,'at',p.at)) FROM club_post p WHERE p.cid=c.cid AND p.acct=m.acct))) AS data
      FROM club c JOIN club_member m ON m.cid=c.cid WHERE c.no=?1 AND m.mid=?2 AND (c.heads>1 OR c.kind='official')`, inNo(b.no), b.mid],
    steps: ({ t }) => [
      [`INSERT INTO club_ban(cid,acct,until) SELECT cid,acct,?2 FROM club_log WHERE id=?1 ON CONFLICT(cid,acct) DO UPDATE SET until=excluded.until`, t + LIMITS.kickBanDays * DAY],
      [`UPDATE club SET orphan_at=?2,owner=NULL,state=CASE state WHEN 'ok' THEN 'orphan' ELSE state END WHERE cid=${LOG("cid")} AND owner=${LOG("acct")}`, t],
      [`DELETE FROM club_member WHERE cid=${LOG("cid")} AND acct=${LOG("acct")}`],
    ],
    miss: async ({ q, b, no }) => (await q("SELECT 1 AS y FROM club c JOIN club_member m ON m.cid=c.cid WHERE c.no=?1 AND m.mid=?2", inNo(b.no), b.mid).first() ? no(409, "last_member") : null),
  },
  unpost: {
    ok: b => inNo(b.no) !== null && str(MID, b.pid),
    plan: ({ b }) => [`SELECT 'post:'||p.pid AS subj,p.acct,c.no,c.cid,json_object('pid',p.pid,'book',p.book,'game',p.game,'note',p.note,'at',p.at) AS data FROM club c JOIN club_post p ON p.cid=c.cid WHERE c.no=?1 AND p.pid=?2`, inNo(b.no), b.pid],
    steps: () => [[`DELETE FROM club_post WHERE cid=${LOG("cid")} AND pid=${LOG("json_extract(data,'$.pid')")}`]],
  },
  /* 停用一個帳號 1～365 天：所有棋社端點回 club_banned，掛盤馬上拿下；社籍、薦譜留著。對象寫 acct，或只給檢舉代號 rid */
  ban: {
    ok: b => isDay(b.days) && (b.acct === undefined ? str(RID, b.rid) : str(HASH, b.acct)),
    plan: ({ b, t }) => [`SELECT 'acct:'||p.acct AS subj,p.acct,NULL AS no,NULL AS cid,json_object('until',?2,'prev',(SELECT until FROM club_banned z WHERE z.acct=p.acct AND z.until>?3),'clubs',(SELECT COUNT(*) FROM club_member m WHERE m.acct=p.acct)) AS data
      FROM club_person p WHERE p.acct=${b.acct === undefined ? "(SELECT target FROM club_report WHERE rid=?1)" : "?1"}`, b.acct === undefined ? b.rid : b.acct, t + b.days * DAY, t],
    steps: ({ t }) => [
      [`INSERT INTO club_banned(acct,until,at) SELECT acct,json_extract(data,'$.until'),?2 FROM club_log WHERE id=?1 ON CONFLICT(acct) DO UPDATE SET until=excluded.until,at=excluded.at`, t],
      [`DELETE FROM club_live WHERE acct=${LOG("acct")}`],
    ],
  },
  unban: {
    ok: b => str(HASH, b.acct),
    plan: ({ b, t }) => ["SELECT 'acct:'||acct AS subj,acct,NULL AS no,NULL AS cid,json_object('prev',until) AS data FROM club_banned WHERE acct=?1 AND until>?2", b.acct, t],
    steps: () => [[`DELETE FROM club_banned WHERE acct=${LOG("acct")}`]],
  },
  /* 結案：done＝處理了，reject＝不成立 */
  close: {
    ok: b => str(RID, b.rid) && (b.result === "done" || b.result === "reject"),
    plan: ({ b }) => ["SELECT 'report:'||r.rid AS subj,NULL AS acct,r.no,NULL AS cid,json_object('result',?2) AS data FROM club_report r WHERE r.rid=?1 AND r.done=0", b.rid, b.result],
    steps: ({ b }) => [[`UPDATE club_report SET done=?2 WHERE rid=${LOG("rid")}`, b.result === "done" ? 1 : 2]],
  },
};
/* 復原：cond＝現在還復原得了的條件（l＝原本那筆紀錄），steps 的 ?1 是「復原」這筆紀錄，內容照抄原本那筆 */
const D = k => `json_extract(l.data,'$.${k}')`;
const UNDO = {
  freeze: { cond: "EXISTS(SELECT 1 FROM club c WHERE c.cid=l.cid AND c.state='frozen')", steps: () => [SET_STATE("ok")] },
  thaw: { cond: "EXISTS(SELECT 1 FROM club c WHERE c.cid=l.cid AND c.state<>'frozen')", steps: () => [SET_STATE("frozen")] },
  /* 接回來：同一個社員代號、稱號、編號和薦譜；社還有位子、他沒超過能加入的數量才行。原本是社長而且還沒人接，就還他社長 */
  remove: {
    cond: `EXISTS(SELECT 1 FROM club_person p WHERE p.acct=l.acct) AND EXISTS(SELECT 1 FROM club c WHERE c.cid=l.cid AND c.heads<${LIMITS.members} AND NOT EXISTS(SELECT 1 FROM club_member m WHERE m.cid=c.cid AND m.acct=l.acct)
      AND (SELECT COUNT(*) FROM club_member j JOIN club k ON k.cid=j.cid WHERE j.acct=l.acct AND k.kind=c.kind)<CASE c.kind WHEN 'official' THEN 1 ELSE ${LIMITS.join} END)`,
    steps: ({ t }) => [
      [`DELETE FROM club_ban WHERE cid=${LOG("cid")} AND acct=${LOG("acct")}`],
      [`INSERT INTO club_member(cid,acct,mid,alias,n,at) SELECT l.cid,l.acct,${D("mid")},${D("alias")},${D("n")},${D("at")} FROM club_log l WHERE l.id=?1`],
      [`UPDATE club SET owner=${LOG("acct")},orphan_at=NULL,state=CASE state WHEN 'orphan' THEN 'ok' ELSE state END WHERE cid=${LOG("cid")} AND kind='player' AND owner IS NULL AND ${LOG("json_extract(data,'$.owner')")}=1 AND NOT EXISTS(SELECT 1 FROM club o WHERE o.owner=${LOG("acct")})`],
      [POST_BACK("SELECT l.cid,l.acct,json_extract(e.value,'$.pid') AS pid,json_extract(e.value,'$.book') AS book,json_extract(e.value,'$.game') AS game,json_extract(e.value,'$.note') AS note,json_extract(e.value,'$.at') AS at FROM club_log l,json_each(l.data,'$.posts') e WHERE l.id=?1"), t - LIMITS.postDays * DAY],
    ],
  },
  unpost: {
    cond: `EXISTS(SELECT 1 FROM club_member m WHERE m.cid=l.cid AND m.acct=l.acct) AND (SELECT COUNT(*) FROM club_post p WHERE p.cid=l.cid)<${LIMITS.posts} AND ${D("at")}>?2-${LIMITS.postDays * DAY}`,
    steps: ({ t }) => [[POST_BACK(`SELECT l.cid,l.acct,${D("pid")} AS pid,${D("book")} AS book,${D("game")} AS game,${D("note")} AS note,${D("at")} AS at FROM club_log l WHERE l.id=?1`), t - LIMITS.postDays * DAY]],
  },
  ban: {
    cond: `EXISTS(SELECT 1 FROM club_banned z WHERE z.acct=l.acct AND z.until>?2)`,
    steps: () => [
      [`UPDATE club_banned SET until=${LOG("json_extract(data,'$.prev')")} WHERE acct=${LOG("acct")} AND ${LOG("json_extract(data,'$.prev')")} IS NOT NULL`],
      [`DELETE FROM club_banned WHERE acct=${LOG("acct")} AND ${LOG("json_extract(data,'$.prev')")} IS NULL`],
    ],
  },
  unban: {
    cond: `EXISTS(SELECT 1 FROM club_person p WHERE p.acct=l.acct) AND ${D("prev")}>?2`,
    steps: ({ t }) => [[`INSERT INTO club_banned(acct,until,at) SELECT acct,json_extract(data,'$.prev'),?2 FROM club_log WHERE id=?1 ON CONFLICT(acct) DO UPDATE SET until=excluded.until`, t], [`DELETE FROM club_live WHERE acct=${LOG("acct")}`]],
  },
  close: { cond: "EXISTS(SELECT 1 FROM club_report r WHERE 'report:'||r.rid=l.subj AND r.done<>0)", steps: () => [[`UPDATE club_report SET done=0 WHERE 'report:'||rid=${LOG("subj")}`]] },
};
async function act(x, name) {
  const { q, b, t, DB, ok, no } = x;
  if (!str(WHO, b.by) || (b.dry !== undefined && typeof b.dry !== "boolean") || (b.rid !== undefined && !str(RID, b.rid))) return no(400, "bad_request");
  let a = ACTS[name], undo = null;
  if (name === "undo") {
    if (!str(LOGID, b.id)) return no(400, "bad_request");
    const l = await q("SELECT act FROM club_log WHERE id=?1", b.id).first(); if (!l) return no(404, "not_found");
    const v = Object.prototype.hasOwnProperty.call(UNDO, l.act) && UNDO[l.act]; if (!v) return no(409, "cannot_undo");
    undo = b.id;
    a = { plan: () => [`SELECT l.subj,l.acct,l.no,l.cid,l.data FROM club_log l WHERE l.id=?1 AND l.data IS NOT NULL AND ?2>0 AND NOT EXISTS(SELECT 1 FROM club_log n WHERE n.subj=l.subj AND n.seq>l.seq) AND ${v.cond}`, b.id, t], steps: v.steps, miss: () => no(409, "cannot_undo") };
  } else if (!a.ok(b)) return no(400, "bad_request");
  const [sql, ...v] = a.plan(x), miss = async () => (a.miss && await a.miss(x)) || no(409, "nothing_to_do");
  if (b.dry) { const r = await q(sql, ...v).first(); return r ? ok({ dry: true, act: name, no: showNo(r.no), acct: r.acct, effect: effect(r) }) : miss(); }
  const id = "G" + rnd(9), n = v.length, [r] = await DB.batch([
    q(`INSERT INTO club_log(id,at,who,act,rid,undo,subj,acct,no,cid,data) SELECT ?${n + 1},?${n + 2},?${n + 3},?${n + 4},?${n + 5},?${n + 6},z.subj,z.acct,z.no,z.cid,z.data FROM (${sql}) z RETURNING no,acct,data`, ...v, id, t, b.by, name, b.rid || null, undo),
    ...a.steps(x).map(([s, ...w]) => q(s, id, ...w)),
  ]);
  const e = rows(r)[0];
  return e ? ok({ id, act: name, no: showNo(e.no), acct: e.acct, effect: effect(e) }) : miss();
}
const ADMIN_ACT = { ...ACTS, undo: {} };
