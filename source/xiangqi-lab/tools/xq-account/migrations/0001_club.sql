-- W520 棋社第一階段：D1 資料表（綁定名稱 CLUB_DB，程式在 ../club.js）。
-- acct＝SHA-256("club|"＋uid＋"|"＋gen＋"|"＋UID_PEPPER)，不是 uid、不是 Apple／Google 識別碼；刪帳號重登入 gen 會換，舊列永遠接不回新帳號。
-- 不存電子郵件、名字、裝置代號、自由輸入的文字；棋社名、社印、稱號、評語都只存詞庫代碼。時間一律毫秒。
-- 靠外鍵連動刪除：棋社刪掉→社員、邀請碼、黑名單、移交、薦譜、掛盤全刪；社員刪掉→他在那一社的薦譜、掛盤、移交全刪（D1 的外鍵永遠開著）。

-- 已同意棋社規範的帳號；kid=1＝家長鎖
CREATE TABLE club_person (
  acct TEXT PRIMARY KEY, rules INTEGER NOT NULL, agreed INTEGER NOT NULL, kid INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;

-- 刪過帳號的記號：擋住刪除當下還在路上的寫入，30 天後清掉
CREATE TABLE club_gone (acct TEXT PRIMARY KEY, at INTEGER NOT NULL) WITHOUT ROWID;

-- no 用 AUTOINCREMENT：解散過的社號不再發給別人。owner 是社長身分的唯一依據（官方社、等人接任的社是 NULL）
CREATE TABLE club (
  no INTEGER PRIMARY KEY AUTOINCREMENT,
  cid TEXT NOT NULL UNIQUE,
  kind TEXT NOT NULL CHECK (kind IN ('player','official')),
  seq INTEGER,
  name TEXT NOT NULL,
  seal INTEGER NOT NULL,
  owner TEXT,
  state TEXT NOT NULL DEFAULT 'ok' CHECK (state IN ('ok','orphan','frozen')),
  made INTEGER NOT NULL,
  orphan_at INTEGER,
  mseq INTEGER NOT NULL DEFAULT 0
);
CREATE UNIQUE INDEX club_owner1 ON club(owner) WHERE owner IS NOT NULL;
CREATE UNIQUE INDEX club_official1 ON club(seq) WHERE kind = 'official';

CREATE TABLE club_member (
  cid TEXT NOT NULL REFERENCES club(cid) ON DELETE CASCADE,
  acct TEXT NOT NULL,
  mid TEXT NOT NULL UNIQUE,
  alias INTEGER NOT NULL,
  n INTEGER NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (cid, acct)
);
CREATE INDEX club_member_acct ON club_member(acct);

-- 每社同時只有一組有效邀請碼；只存雜湊，明碼由 iid 重新算給社長看
CREATE TABLE club_invite (
  cid TEXT PRIMARY KEY REFERENCES club(cid) ON DELETE CASCADE,
  iid TEXT NOT NULL, h TEXT NOT NULL UNIQUE, exp INTEGER NOT NULL
);

-- 被移除的人暫時不能再加入同一社
CREATE TABLE club_ban (
  cid TEXT NOT NULL REFERENCES club(cid) ON DELETE CASCADE,
  acct TEXT NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (cid, acct)
);
CREATE INDEX club_ban_acct ON club_ban(acct);

-- 社長移交：對方按同意才生效
CREATE TABLE club_offer (
  cid TEXT PRIMARY KEY, acct TEXT NOT NULL, exp INTEGER NOT NULL,
  FOREIGN KEY (cid, acct) REFERENCES club_member(cid, acct) ON DELETE CASCADE
);
CREATE INDEX club_offer_acct ON club_offer(acct);

CREATE TABLE club_post (
  pid TEXT PRIMARY KEY, cid TEXT NOT NULL, acct TEXT NOT NULL,
  book TEXT NOT NULL, game TEXT NOT NULL, note INTEGER NOT NULL, at INTEGER NOT NULL,
  FOREIGN KEY (cid, acct) REFERENCES club_member(cid, acct) ON DELETE CASCADE
);
CREATE INDEX club_post_cid ON club_post(cid, at);
CREATE INDEX club_post_member ON club_post(cid, acct);

-- 掛盤：社員自己按「給社員看」才有，10 分鐘沒續就失效；pk 是對局簽名的公開金鑰（本來就公開在對局狀態裡）
CREATE TABLE club_live (
  cid TEXT NOT NULL, acct TEXT NOT NULL,
  gid TEXT NOT NULL, rid TEXT NOT NULL, seat TEXT NOT NULL CHECK (seat IN ('r','b')),
  pk TEXT NOT NULL, until INTEGER NOT NULL,
  PRIMARY KEY (cid, acct),
  FOREIGN KEY (cid, acct) REFERENCES club_member(cid, acct) ON DELETE CASCADE
);

CREATE TABLE club_block (
  bid TEXT PRIMARY KEY, acct TEXT NOT NULL, target TEXT NOT NULL,
  alias INTEGER NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL,
  UNIQUE (acct, target)
);
CREATE INDEX club_block_target ON club_block(target);

-- 檢舉不跟著棋社刪（解散後還要能處理）；當事人刪帳號時把他的識別清成 NULL，180 天後整筆刪掉
CREATE TABLE club_report (
  rid TEXT PRIMARY KEY, at INTEGER NOT NULL, no INTEGER NOT NULL,
  kind TEXT NOT NULL, ref TEXT NOT NULL, reason TEXT NOT NULL, detail TEXT NOT NULL,
  reporter TEXT, target TEXT, done INTEGER NOT NULL DEFAULT 0,
  UNIQUE (reporter, kind, ref)
);
CREATE INDEX club_report_target ON club_report(target);

-- 次數限制（猜邀請碼、薦譜、檢舉、建社冷卻）：n＝從 at 起算這段時間的次數
CREATE TABLE club_limit (
  acct TEXT NOT NULL, k TEXT NOT NULL, at INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (acct, k)
) WITHOUT ROWID;
