-- W520 棋社第一階段：D1 資料表（綁定名稱 CLUB_DB，程式在 ../club.js）。
-- acct＝SHA-256("club|"＋uid＋"|"＋gen＋"|"＋UID_PEPPER)，不是 uid、不是 Apple／Google 識別碼；刪帳號重登入 gen 會換，舊列永遠接不回新帳號。
-- 不存電子郵件、名字、裝置代號、自由輸入的文字；棋社名、社印、稱號、評語都只存詞庫代碼。時間一律毫秒。
-- 靠外鍵連動刪除：棋社刪掉→社員、邀請碼、黑名單、移交、薦譜、掛盤全刪；社員刪掉→他在那一社的薦譜、掛盤、移交全刪（D1 的外鍵永遠開著）。

-- 用過棋社的帳號。rules＝同意過的規範版本，0＝還沒同意（只為了存兒童鎖）；kid=1＝鎖著，kid_at＝鎖上的時間，解鎖要用這之後才登入的工作階段
CREATE TABLE club_person (
  acct TEXT PRIMARY KEY, rules INTEGER NOT NULL, agreed INTEGER NOT NULL, kid INTEGER NOT NULL DEFAULT 0, kid_at INTEGER NOT NULL DEFAULT 0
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
  mseq INTEGER NOT NULL DEFAULT 0,   -- 發過的社員編號（不回收）
  heads INTEGER NOT NULL DEFAULT 0,  -- 現在人數，由下面的觸發器維護，不用每次數
  rev INTEGER NOT NULL DEFAULT 0     -- 名冊、薦譜、社長、狀態每變一次加 1：前端帶上次的版本來，沒變就不用重讀
);
CREATE UNIQUE INDEX club_owner1 ON club(owner) WHERE owner IS NOT NULL;
CREATE UNIQUE INDEX club_official1 ON club(seq) WHERE kind = 'official';
-- 還有空位的官方新手社：直接拿編號最小的一間，不掃全部。30 要跟 club.js 的 LIMITS.members 一樣
CREATE INDEX club_official_room ON club(seq) WHERE kind = 'official' AND state = 'ok' AND heads < 30;

CREATE TABLE club_member (
  cid TEXT NOT NULL REFERENCES club(cid) ON DELETE CASCADE,
  acct TEXT NOT NULL,
  mid TEXT NOT NULL UNIQUE,
  alias INTEGER NOT NULL,
  n INTEGER NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (cid, acct)
) WITHOUT ROWID;
CREATE INDEX club_member_acct ON club_member(acct);

-- 每社同時只有一組有效邀請碼；只存雜湊，明碼由 iid 重新算給社長看
CREATE TABLE club_invite (
  cid TEXT PRIMARY KEY REFERENCES club(cid) ON DELETE CASCADE,
  iid TEXT NOT NULL, h TEXT NOT NULL UNIQUE, exp INTEGER NOT NULL
) WITHOUT ROWID;

-- 被移除的人 30 天不能再加入同一社；前 7 天還能檢舉、封鎖那一社的人
CREATE TABLE club_ban (
  cid TEXT NOT NULL REFERENCES club(cid) ON DELETE CASCADE,
  acct TEXT NOT NULL, until INTEGER NOT NULL, PRIMARY KEY (cid, acct)
) WITHOUT ROWID;
CREATE INDEX club_ban_acct ON club_ban(acct);

-- 社長移交：對方按同意才生效
CREATE TABLE club_offer (
  cid TEXT PRIMARY KEY, acct TEXT NOT NULL, exp INTEGER NOT NULL,
  FOREIGN KEY (cid, acct) REFERENCES club_member(cid, acct) ON DELETE CASCADE
) WITHOUT ROWID;
CREATE INDEX club_offer_acct ON club_offer(acct);

-- 每社最多 30 筆，讀整社就是讀一段主鍵，不另外建索引
CREATE TABLE club_post (
  cid TEXT NOT NULL, pid TEXT NOT NULL, acct TEXT NOT NULL,
  book TEXT NOT NULL, game TEXT NOT NULL, note INTEGER NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (cid, pid),
  FOREIGN KEY (cid, acct) REFERENCES club_member(cid, acct) ON DELETE CASCADE
) WITHOUT ROWID;

-- 掛盤：社員自己按「給社員看」才有，10 分鐘沒續就失效；pk 是對局簽名的公開金鑰（本來就公開在對局狀態裡）
CREATE TABLE club_live (
  cid TEXT NOT NULL, acct TEXT NOT NULL,
  gid TEXT NOT NULL, rid TEXT NOT NULL, seat TEXT NOT NULL CHECK (seat IN ('r','b')),
  pk TEXT NOT NULL, until INTEGER NOT NULL,
  PRIMARY KEY (cid, acct),
  FOREIGN KEY (cid, acct) REFERENCES club_member(cid, acct) ON DELETE CASCADE
) WITHOUT ROWID;

-- 封鎖對人生效（每一社都看不到對方的薦譜和掛盤），但「已封鎖」的標記只留在按下的那一社（cid）：
-- 標記跟著人走的話，拿封鎖一試就知道兩社的兩個稱號是同一個人
CREATE TABLE club_block (
  bid TEXT PRIMARY KEY, cid TEXT NOT NULL, acct TEXT NOT NULL, target TEXT NOT NULL,
  alias INTEGER NOT NULL, n INTEGER NOT NULL, at INTEGER NOT NULL,
  UNIQUE (acct, target, cid)
) WITHOUT ROWID;
CREATE INDEX club_block_target ON club_block(target);

-- 檢舉不跟著棋社刪（解散後還要能處理）；當事人刪帳號時把他的識別清成 NULL，180 天後整筆刪掉
CREATE TABLE club_report (
  rid TEXT PRIMARY KEY, at INTEGER NOT NULL, no INTEGER NOT NULL,
  kind TEXT NOT NULL, ref TEXT NOT NULL, reason TEXT NOT NULL, detail TEXT NOT NULL,
  reporter TEXT, target TEXT, done INTEGER NOT NULL DEFAULT 0
) WITHOUT ROWID;
CREATE INDEX club_report_reporter ON club_report(reporter, kind, ref);
CREATE INDEX club_report_target ON club_report(target);

-- 次數限制（猜邀請碼、薦譜、每日寫入、建社與官方社冷卻；acct='#' 是排程自己的記號）：n＝從 at 起算這段時間的次數
CREATE TABLE club_limit (
  acct TEXT NOT NULL, k TEXT NOT NULL, at INTEGER NOT NULL, n INTEGER NOT NULL, PRIMARY KEY (acct, k)
) WITHOUT ROWID;

-- ---------- 觸發器：人數、版本、換社長的收尾，任何寫法（含連動刪除、手動 SQL）都不會漏 ----------
CREATE TRIGGER club_t_join AFTER INSERT ON club_member BEGIN
  UPDATE club SET heads = heads + 1, mseq = mseq + 1, rev = rev + 1 WHERE cid = NEW.cid;
END;
CREATE TRIGGER club_t_left AFTER DELETE ON club_member BEGIN
  UPDATE club SET heads = heads - 1, rev = rev + 1 WHERE cid = OLD.cid;
END;
CREATE TRIGGER club_t_post AFTER INSERT ON club_post BEGIN
  UPDATE club SET rev = rev + 1 WHERE cid = NEW.cid;
END;
CREATE TRIGGER club_t_unpost AFTER DELETE ON club_post BEGIN
  UPDATE club SET rev = rev + 1 WHERE cid = OLD.cid;
END;
-- 社長換人或空缺：前任的邀請碼和還沒接受的移交作廢
CREATE TRIGGER club_t_owner AFTER UPDATE OF owner ON club WHEN NEW.owner IS NOT OLD.owner BEGIN
  DELETE FROM club_invite WHERE cid = NEW.cid;
  DELETE FROM club_offer WHERE cid = NEW.cid;
  UPDATE club SET rev = rev + 1 WHERE cid = NEW.cid;
END;
-- 解除停權時社長已經不在：不能回到 ok（沒有人能管），改成等社員接任，重新算 30 天
CREATE TRIGGER club_t_thaw AFTER UPDATE OF state ON club WHEN NEW.state = 'ok' AND NEW.owner IS NULL AND NEW.kind = 'player' BEGIN
  UPDATE club SET state = 'orphan', orphan_at = CAST(strftime('%s', 'now') AS INTEGER) * 1000 WHERE cid = NEW.cid;
END;
