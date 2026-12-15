-- Founder Access additive migration (2026-12-15). No DROP, no rebuild.
-- Worker ensureFounderAccess() also creates these idempotently and adds
-- edition/operator columns via PRAGMA checks, so running this twice is safe
-- for tables/seeds. Back up D1 before applying in production.
CREATE TABLE IF NOT EXISTS founder_identity(id TEXT PRIMARY KEY,email TEXT UNIQUE NOT NULL,created_at INTEGER,updated_at INTEGER);
CREATE TABLE IF NOT EXISTS founder_recovery_keys(edition TEXT PRIMARY KEY,salt TEXT NOT NULL,key_hash TEXT NOT NULL,version INTEGER DEFAULT 1,created_at INTEGER,rotated_at INTEGER,revoked_at INTEGER,failed_attempts INTEGER DEFAULT 0,locked_until INTEGER DEFAULT 0,last_used_at INTEGER);
CREATE TABLE IF NOT EXISTS founder_sessions(token_hash TEXT PRIMARY KEY,edition TEXT NOT NULL,user_id TEXT,expires_at INTEGER NOT NULL,created_at INTEGER,revoked_at INTEGER);
CREATE TABLE IF NOT EXISTS operator_roles(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,edition TEXT NOT NULL,role TEXT NOT NULL,granted_by TEXT,granted_at INTEGER,revoked_at INTEGER,UNIQUE(user_id,edition,role));
CREATE TABLE IF NOT EXISTS official_accounts(id TEXT PRIMARY KEY,edition TEXT NOT NULL,name TEXT,username TEXT,badge TEXT,status TEXT DEFAULT 'active',created_at INTEGER,updated_at INTEGER);
CREATE TABLE IF NOT EXISTS official_account_operators(id TEXT PRIMARY KEY,official_account_id TEXT NOT NULL,user_id TEXT NOT NULL,edition TEXT NOT NULL,can_publish INTEGER DEFAULT 1,can_edit INTEGER DEFAULT 1,can_delete INTEGER DEFAULT 1,granted_by TEXT,granted_at INTEGER,revoked_at INTEGER,UNIQUE(official_account_id,user_id));
CREATE TABLE IF NOT EXISTS audit_logs(id TEXT PRIMARY KEY,actor_user_id TEXT,actor_email TEXT,edition TEXT,action TEXT,target_type TEXT,target_id TEXT,detail_json TEXT,prev_hash TEXT,entry_hash TEXT,created_at INTEGER);
CREATE TABLE IF NOT EXISTS reports(id TEXT PRIMARY KEY,edition TEXT NOT NULL,reporter_id TEXT,target_type TEXT,target_id TEXT,reason TEXT,status TEXT DEFAULT 'open',reviewer_id TEXT,resolution TEXT,created_at INTEGER,updated_at INTEGER);
CREATE TABLE IF NOT EXISTS hot_topics(id TEXT PRIMARY KEY,edition TEXT NOT NULL,keyword TEXT,score REAL DEFAULT 0,rank INTEGER,region TEXT DEFAULT '',status TEXT DEFAULT 'active',created_by TEXT,updated_at INTEGER);
CREATE TABLE IF NOT EXISTS regional_rankings(id TEXT PRIMARY KEY,edition TEXT NOT NULL,region TEXT,keyword TEXT,score REAL DEFAULT 0,rank INTEGER,status TEXT DEFAULT 'active',created_by TEXT,updated_at INTEGER);
CREATE TABLE IF NOT EXISTS sports_events(id TEXT PRIMARY KEY,edition TEXT NOT NULL,league TEXT,home_team TEXT,away_team TEXT,home_score INTEGER,away_score INTEGER,status TEXT,starts_at INTEGER,source TEXT,created_by TEXT,updated_at INTEGER);
INSERT OR IGNORE INTO founder_identity(id,email,created_at,updated_at) VALUES('founder','2283132244@qq.com',0,0);
INSERT OR IGNORE INTO official_accounts(id,edition,name,username,badge) VALUES
 ('nexora-official','cn','奈索拉','nexora','red'),
 ('bot-tiyu','cn','奈索拉体育','nexoraSports','yellow'),
 ('bot-gongyi','cn','奈索拉公益','nexoraCharity','yellow'),
 ('bot-sports','global','NEXORA Sports','nexora_sports','yellow');
-- Column additions (edition/operator ids) are applied idempotently by the
-- Worker (PRAGMA table_info + ALTER) on first Founder Access request, because
-- SQLite/D1 ALTER ADD COLUMN is not idempotent in plain SQL.
