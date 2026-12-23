-- W520 棋社檢舉管理：禁用帳號、管理紀錄。只加新表和索引，不改 0001。部署順序：先套這份，再部署新版 Worker。
-- 一樣只存 acct 雜湊和固定代碼，不存電子郵件、名字、自由文字。

-- 暫停使用棋社的帳號：有列＝停用中（每個寫入都在同一句 SQL 裡檢查），時間到了在他下次開棋社或每天清理時刪掉
CREATE TABLE club_banned (acct TEXT PRIMARY KEY, until INTEGER NOT NULL, at INTEGER NOT NULL) WITHOUT ROWID;

-- 管理紀錄，180 天後刪。先寫紀錄、動作再照紀錄做，同一筆交易：沒有紀錄就沒有動作。
-- subj＝動到的對象（club:社號、member:mid、post:pid、acct:雜湊、report:rid），同一對象只有最後一個動作能復原。
-- data＝復原要用的內容（JSON）。當事人刪帳號時 acct、subj、data 一起清掉，只剩「何時、誰、做了什麼、哪一社」。
CREATE TABLE club_log (
  seq INTEGER PRIMARY KEY, id TEXT NOT NULL UNIQUE, at INTEGER NOT NULL, who TEXT NOT NULL, act TEXT NOT NULL,
  rid TEXT, undo TEXT, subj TEXT NOT NULL, acct TEXT, no INTEGER, cid TEXT, data TEXT
);
CREATE INDEX club_log_subj ON club_log(subj);
CREATE INDEX club_log_acct ON club_log(acct) WHERE acct IS NOT NULL;
CREATE INDEX club_log_undo ON club_log(undo) WHERE undo IS NOT NULL;
CREATE INDEX club_report_open ON club_report(at, rid) WHERE done = 0;
CREATE INDEX club_report_item ON club_report(kind, ref);
