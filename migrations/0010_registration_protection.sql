CREATE TABLE IF NOT EXISTS prediction_registration_control (
 id INTEGER PRIMARY KEY CHECK(id=1),paused INTEGER NOT NULL DEFAULT 0 CHECK(paused IN (0,1)),
 max_accounts INTEGER NOT NULL DEFAULT 10000 CHECK(max_accounts BETWEEN 1 AND 10000)
);
INSERT OR IGNORE INTO prediction_registration_control(id,paused,max_accounts) VALUES(1,0,10000);
-- The emergency pause remains active; replace its provisional total with the
-- standard safety ceiling. The IP restriction is independent of this ceiling.
UPDATE prediction_registration_control SET max_accounts=10000 WHERE id=1 AND paused=1 AND max_accounts=100;
ALTER TABLE prediction_registration_control ADD COLUMN per_ip INTEGER NOT NULL DEFAULT 1 CHECK(per_ip BETWEEN 1 AND 10);
ALTER TABLE prediction_registration_control ADD COLUMN revision INTEGER NOT NULL DEFAULT 1;
ALTER TABLE prediction_users ADD COLUMN registration_ip_hash TEXT;
CREATE INDEX prediction_registration_ip ON prediction_users(registration_ip_hash);
CREATE INDEX prediction_registration_created ON prediction_users(created_at);
DROP TRIGGER IF EXISTS prediction_registration_guard;
CREATE TRIGGER prediction_registration_guard BEFORE INSERT ON prediction_users BEGIN
 SELECT (CASE WHEN (SELECT paused FROM prediction_registration_control WHERE id=1)=1 THEN RAISE(ABORT,'registration_paused')
 WHEN (SELECT COUNT(*) FROM prediction_users)>=(SELECT max_accounts FROM prediction_registration_control WHERE id=1) THEN RAISE(ABORT,'registration_full')
 WHEN NEW.registration_ip_hash IS NOT NULL AND (SELECT COUNT(*) FROM prediction_users WHERE registration_ip_hash=NEW.registration_ip_hash)>=(SELECT per_ip FROM prediction_registration_control WHERE id=1) THEN RAISE(ABORT,'registration_ip_limit')
 WHEN NEW.registration_ip_hash IS NOT NULL AND (SELECT COUNT(*) FROM prediction_users WHERE created_at>=strftime('%Y-%m-%dT%H:%M:%fZ','now','-10 minutes'))>=20 THEN RAISE(ABORT,'registration_burst') END);
END;
