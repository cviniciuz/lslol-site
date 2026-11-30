PRAGMA foreign_keys = ON;
CREATE TABLE prediction_users (
 id TEXT PRIMARY KEY, username TEXT NOT NULL COLLATE NOCASE UNIQUE,
 password_hash TEXT NOT NULL, salt TEXT NOT NULL,
 balance INTEGER NOT NULL DEFAULT 1000 CHECK(balance >= 0),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE prediction_sessions (
 token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES prediction_users(id), expires_at TEXT NOT NULL
);
CREATE INDEX prediction_session_expiry ON prediction_sessions(expires_at);
CREATE TABLE prediction_limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at TEXT NOT NULL);
CREATE TABLE prediction_markets (
 id TEXT PRIMARY KEY, tournament TEXT NOT NULL, match_id TEXT NOT NULL,
 team_a TEXT NOT NULL, team_b TEXT NOT NULL,
 odds_a INTEGER NOT NULL CHECK(odds_a BETWEEN 101 AND 10000),
 odds_b INTEGER NOT NULL CHECK(odds_b BETWEEN 101 AND 10000),
 closes_at TEXT NOT NULL, enabled INTEGER NOT NULL DEFAULT 0 CHECK(enabled IN (0,1)),
 canceled INTEGER NOT NULL DEFAULT 0 CHECK(canceled IN (0,1)), revision INTEGER NOT NULL DEFAULT 1,
 UNIQUE(tournament,match_id)
);
CREATE TABLE prediction_bets (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES prediction_users(id),
 market_id TEXT NOT NULL REFERENCES prediction_markets(id),
 side TEXT NOT NULL CHECK(side IN ('A','B')), amount INTEGER NOT NULL CHECK(amount BETWEEN 1 AND 1000),
 odds INTEGER NOT NULL CHECK(odds BETWEEN 101 AND 10000),
 payout INTEGER NOT NULL CHECK(payout = CAST(amount * odds / 100 AS INTEGER)),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','won','lost','void')),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 settled_at TEXT, UNIQUE(user_id,id)
);
CREATE INDEX prediction_bets_user ON prediction_bets(user_id,created_at);
CREATE INDEX prediction_bets_market ON prediction_bets(market_id,status);
CREATE TRIGGER prediction_debit_check BEFORE INSERT ON prediction_bets BEGIN
 SELECT (CASE WHEN NEW.status != 'pending' OR NEW.amount > (SELECT balance FROM prediction_users WHERE id=NEW.user_id)
 THEN RAISE(ABORT,'insufficient_balance') END);
END;
CREATE TRIGGER prediction_debit AFTER INSERT ON prediction_bets BEGIN
 UPDATE prediction_users SET balance=balance-NEW.amount WHERE id=NEW.user_id;
END;
CREATE TRIGGER prediction_immutable BEFORE UPDATE ON prediction_bets BEGIN
 SELECT (CASE WHEN OLD.status != 'pending' OR NEW.id != OLD.id OR NEW.user_id != OLD.user_id
 OR NEW.market_id != OLD.market_id OR NEW.side != OLD.side OR NEW.amount != OLD.amount
 OR NEW.odds != OLD.odds OR NEW.payout != OLD.payout OR NEW.created_at != OLD.created_at
 THEN RAISE(ABORT,'settled_bet_immutable') END);
END;
CREATE TRIGGER prediction_credit AFTER UPDATE OF status ON prediction_bets WHEN OLD.status='pending' AND NEW.status!='pending' BEGIN
 UPDATE prediction_users SET balance=balance+(CASE NEW.status WHEN 'won' THEN NEW.payout WHEN 'void' THEN NEW.amount ELSE 0 END) WHERE id=NEW.user_id;
END;
CREATE TRIGGER prediction_cancel AFTER UPDATE OF canceled ON prediction_markets WHEN OLD.canceled=0 AND NEW.canceled=1 BEGIN
 UPDATE prediction_bets SET status='void',settled_at=strftime('%Y-%m-%dT%H:%M:%fZ','now') WHERE market_id=NEW.id AND status='pending';
END;
-- Prevent edits to a result that already distributed credits. Pending bets may
-- be voided by removing a match or changing its participants.
CREATE TRIGGER prediction_protect_result BEFORE UPDATE ON site_state BEGIN
 SELECT (CASE WHEN EXISTS (
  SELECT 1 FROM prediction_markets pm JOIN prediction_bets b ON b.market_id=pm.id
  LEFT JOIN json_each(json_extract(NEW.data,'$.tournaments.' || pm.tournament || '.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
  WHERE b.status IN ('won','lost') AND (m.value IS NULL OR json_extract(m.value,'$.status')!='completed'
   OR json_extract(m.value,'$.teamA') IS NOT pm.team_a OR json_extract(m.value,'$.teamB') IS NOT pm.team_b
   OR (CASE WHEN json_extract(m.value,'$.scoreA')>json_extract(m.value,'$.scoreB') THEN 'A' ELSE 'B' END)
      != (CASE WHEN b.status='won' THEN b.side WHEN b.side='A' THEN 'B' ELSE 'A' END))
 ) THEN RAISE(ABORT,'prediction_result_locked') END);
END;
CREATE TRIGGER prediction_settle AFTER UPDATE ON site_state BEGIN
 UPDATE prediction_bets SET status = (
  SELECT CASE WHEN m.value IS NULL OR json_extract(m.value,'$.teamA') IS NOT pm.team_a
   OR json_extract(m.value,'$.teamB') IS NOT pm.team_b THEN 'void'
   WHEN json_extract(m.value,'$.status')='completed' THEN
    CASE WHEN prediction_bets.side=(CASE WHEN json_extract(m.value,'$.scoreA')>json_extract(m.value,'$.scoreB') THEN 'A' ELSE 'B' END) THEN 'won' ELSE 'lost' END
   ELSE 'pending' END
  FROM prediction_markets pm LEFT JOIN json_each(json_extract(NEW.data,'$.tournaments.' || pm.tournament || '.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
  WHERE pm.id=prediction_bets.market_id
 ), settled_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE status='pending' AND EXISTS (
  SELECT 1 FROM prediction_markets pm LEFT JOIN json_each(json_extract(NEW.data,'$.tournaments.' || pm.tournament || '.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
  WHERE pm.id=prediction_bets.market_id AND (m.value IS NULL OR json_extract(m.value,'$.teamA') IS NOT pm.team_a
   OR json_extract(m.value,'$.teamB') IS NOT pm.team_b OR json_extract(m.value,'$.status')='completed')
 );
END;
