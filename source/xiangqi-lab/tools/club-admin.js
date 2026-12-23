#!/usr/bin/env node
// W520 棋社檢舉管理（本機用）：看檢舉、停權、移出社員、停用帳號、撤薦譜、結案、復原。後端在 xq-account/club.js 檔尾。
// 密鑰：環境變數 CLUB_ADMIN_KEY，沒有就讀 ~/.cloudflare/club-admin.key（一行）。不印出來，也不收命令列參數（會留在指令紀錄裡）。
// 動作不加 --yes 只印「會動到什麼」，什麼都不改；加了 --yes 先印影響再執行。
// 用法：node club-admin.js help
"use strict";
const fs = require("fs"), os = require("os"), path = require("path");
const HELP = `node club-admin.js <指令> [--by 代號] [--rid 檢舉代號] [--yes] [--json]
看：
  reports                     未處理的檢舉（舊的在前）
  club <社號>                 一間棋社的現況、社員代號、薦譜代號
  bans                        停用中的帳號
  log                         管理紀錄（最近的在前）
動作（不加 --yes 只預覽）：
  freeze <社號>               棋社停權            thaw <社號>  恢復
  remove <社號> <社員代號>    移出這位社員，30 天不能回來
  unpost <社號> <薦譜代號>    撤掉這則薦譜
  ban <帳號雜湊或檢舉代號> <天數>   停用這個帳號的棋社 1～365 天（給檢舉代號＝被檢舉的人）
  unban <帳號雜湊>            提早解除停用
  close <檢舉代號> <done|reject>    結案：處理了／不成立
  undo <紀錄代號>             復原那個動作（同一對象只能復原最後一個）
--by 記在管理紀錄裡（2～20 個英數字，預設 owner）；--rid 把動作跟哪件檢舉記在一起；CLUB_ADMIN_URL 可換網址（只收 https 或本機）`;
const NO = v => (/^\d{4,9}$/.test(v || "") ? +v : null), ONE = { reports: "after", log: "before" };
/* 指令 → 送出的內容；null＝參數不對 */
const BODY = {
  freeze: a => a.length === 1 && NO(a[0]) && { no: NO(a[0]) }, thaw: a => a.length === 1 && NO(a[0]) && { no: NO(a[0]) },
  remove: a => a.length === 2 && NO(a[0]) && { no: NO(a[0]), mid: a[1] }, unpost: a => a.length === 2 && NO(a[0]) && { no: NO(a[0]), pid: a[1] },
  ban: a => a.length === 2 && /^\d{1,3}$/.test(a[1]) && { ...(/^C[A-Z0-9]{9}$/.test(a[0]) ? { rid: a[0] } : { acct: a[0] }), days: +a[1] },
  unban: a => a.length === 1 && { acct: a[0] }, close: a => a.length === 2 && { rid: a[0], result: a[1] }, undo: a => a.length === 1 && { id: a[0] },
};
const SAY = {
  bad_key: "密鑰不對", rate_limited: "錯太多次或太頻繁，15 分鐘後再試", not_found: "找不到（端點沒開、密鑰沒設，或對象不存在）", bad_request: "參數不對", nothing_to_do: "沒有東西要改：對象不在了，或已經是這個樣子",
  last_member: "整間棋社只剩他一個人，不能移出；改用 freeze 停權", cannot_undo: "不能復原：後面還有別的動作、已經復原過、位子滿了、當事人離開或刪帳號了，或這種動作沒有復原", club_down: "棋社資料庫沒綁定或暫時故障",
};
const at = t => new Date(t).toLocaleString("sv-SE", { timeZone: "Asia/Taipei" }).slice(0, 16);
const die = (m, code = 1) => { console.error(m); process.exitCode = code; };
function base() {
  const u = new URL(process.env.CLUB_ADMIN_URL || "https://xq-account.preview-w36.workers.dev"), local = ["127.0.0.1", "localhost"].includes(u.hostname);
  if (u.protocol !== "https:" && !(local && u.protocol === "http:")) throw new Error("網址只收 https（本機測試可用 http）");
  return u.origin;
}
function secret() {
  let k = process.env.CLUB_ADMIN_KEY;
  if (!k) {
    const f = path.join(os.homedir(), ".cloudflare", "club-admin.key"); let fd;
    try { fd = fs.openSync(f, "r"); } catch { throw new Error("找不到密鑰：設環境變數 CLUB_ADMIN_KEY，或放在 ~/.cloudflare/club-admin.key"); }
    try {
      if (process.platform !== "win32" && fs.fstatSync(fd).mode & 0o077) throw new Error("密鑰檔別人也讀得到，先不用它。執行 chmod 600 ~/.cloudflare/club-admin.key 再試");
      k = fs.readFileSync(fd, "utf8");
    } finally { fs.closeSync(fd); }
  }
  k = k.trim(); if (k.length < 32 || !/^[\x21-\x7e]+$/.test(k)) throw new Error("密鑰要至少 32 個英數符號，中間不能有空白");
  return k;
}
async function main(argv) {
  const pos = [], o = { by: "owner" };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--yes" || a === "--json") o[a.slice(2)] = true;
    else if (a === "--by" || a === "--rid" || a === "--after") o[a.slice(2)] = argv[++i] || "";
    else if (a.startsWith("--")) return die("不認得 " + a + "\n" + HELP);
    else pos.push(a);
  }
  const [cmd, ...a] = pos;
  if (!cmd || cmd === "help") return void console.log(HELP);
  const read = ["reports", "club", "bans", "log"].includes(cmd), body = !read && Object.prototype.hasOwnProperty.call(BODY, cmd) ? BODY[cmd](a) : null;
  if (read ? (cmd === "club" ? a.length !== 1 || !NO(a[0]) : a.length) : !body) return die(HELP);
  const url = base() + "/v1/club/admin/", key = secret();
  const call = async (p, b) => {
    const r = await fetch(url + p, { method: b ? "POST" : "GET", redirect: "error", headers: { "X-Club-Admin": key, ...(b ? { "Content-Type": "application/json" } : {}) }, ...(b ? { body: JSON.stringify(b) } : {}) });
    const j = await r.json().catch(() => ({}));
    if (r.status !== 200) throw new Error((SAY[j.error] || "失敗") + "（" + r.status + " " + (j.error || "") + "）");
    return j;
  };
  if (read) {
    const j = await call(cmd + (cmd === "club" ? "?no=" + a[0] : ONE[cmd] && o.after ? "?" + ONE[cmd] + "=" + encodeURIComponent(o.after) : ""));
    if (o.json) return void console.log(JSON.stringify(j, null, 1));
    return PRINT[cmd](j);
  }
  Object.assign(body, { by: o.by }, o.rid ? { rid: o.rid } : {});
  const d = await call(cmd, { ...body, dry: true });
  console.log("會動到：" + (d.no ? "社號 " + d.no + "　" : "") + (d.acct ? "帳號 " + d.acct + "　" : "") + "\n  " + JSON.stringify(human(d.effect)));
  if (!o.yes) return void console.log("這是預覽，什麼都沒改。確定要做，同一行指令後面加 --yes");
  const r = await call(cmd, body);
  console.log("做好了。紀錄代號 " + r.id + (cmd === "undo" ? "" : "，要復原：node club-admin.js undo " + r.id + " --yes"));
}
const human = e => Object.fromEntries(Object.entries(e).map(([k, v]) => [k, ["until", "prev", "at"].includes(k) && v ? at(v) : v]));
const more = j => { if (j.next) console.log("還有，接著看：--after " + j.next); };
const PRINT = {
  reports(j) {
    if (!j.reports.length) return console.log("沒有未處理的檢舉");
    for (const r of j.reports) {
      const c = r.now.club, m = r.now.member;
      console.log(`${r.rid}　${at(r.at)}　社號 ${r.no}　${r.kind}／${r.reason}　${JSON.stringify(r.detail)}`);
      console.log(`  現在：棋社 ${c ? c.name + " " + c.state + " " + c.count + " 人" : "已解散"}；對象 ${m ? m.mid + (m.owner ? "（社長）" : "") : r.target ? "不在社裡" : "沒有特定的人或已刪帳號"}${"post" in r.now ? "；薦譜" + (r.now.post ? "還在" : "已撤") : ""}${"live" in r.now ? "；掛盤" + (r.now.live ? "還在" : "已撤") : ""}${r.now.banned ? "；停用到 " + at(r.now.banned) : ""}`);
      console.log(`  累計：這一件 ${r.times.item} 次；這個人 ${r.times.person} 次、${r.times.reporters} 人檢舉${r.target ? "　帳號 " + r.target : ""}${r.kind === "post" ? "　薦譜代號 " + r.ref : ""}`);
    }
    more(j);
  },
  club(j) {
    const c = j.club; console.log(`社號 ${c.no}　${c.name}　${c.kind}　${c.state}　${c.count} 人　${at(c.made)} 建`);
    for (const m of j.members) console.log(`  社員 ${m.mid}　${m.alias} ${m.n}${m.owner ? "（社長）" : ""}${m.banned ? "　停用到 " + at(m.banned) : ""}　帳號 ${m.acct}`);
    for (const p of j.posts) console.log(`  薦譜 ${p.pid}　${p.book}/${p.game}　${p.note}　社員 ${p.mid}`);
  },
  bans(j) { if (!j.bans.length) console.log("沒有停用中的帳號"); for (const b of j.bans) console.log(`${b.acct}　到 ${at(b.until)}`); },
  log(j) { if (!j.log.length) console.log("還沒有紀錄"); for (const e of j.log) console.log(`${e.id}　${at(e.at)}　${e.by}　${e.act}${e.no ? "　社號 " + e.no : ""}${e.rid ? "　檢舉 " + e.rid : ""}${e.undo ? "　復原 " + e.undo : ""}${e.undone ? "　（已復原）" : ""}　${JSON.stringify(human(e.effect))}`); more(j); },
};
main(process.argv.slice(2)).catch(e => die(e.cause && e.cause.code ? "連不上：" + e.cause.code : e.message));
