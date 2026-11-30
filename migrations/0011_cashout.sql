-- Cash-out is a separate immutable record; the original ticket and odds remain intact.
CREATE TABLE prediction_cashouts (
 bet_id TEXT PRIMARY KEY REFERENCES prediction_bets(id),
 user_id TEXT NOT NULL REFERENCES prediction_users(id),
 amount INTEGER NOT NULL CHECK(amount>=1),
 market_revision INTEGER NOT NULL CHECK(market_revision>=1),
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX prediction_cashouts_user ON prediction_cashouts(user_id,created_at);
CREATE VIEW prediction_cashout_offers AS
SELECT b.id AS bet_id,b.user_id,pm.revision AS market_revision,
 CAST(MIN(b.amount,b.amount*1.0*b.odds/(CASE b.side WHEN 'A' THEN pm.odds_a ELSE pm.odds_b END))*.95 AS INTEGER) AS amount
FROM prediction_bets b JOIN prediction_markets pm ON pm.id=b.market_id
JOIN site_state s ON s.id=1
JOIN json_each(json_extract(s.data,'$.tournaments.'||pm.tournament||'.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
WHERE b.status='pending' AND pm.enabled=1 AND pm.canceled=0
 AND NOT EXISTS(SELECT 1 FROM prediction_cashouts c WHERE c.bet_id=b.id)
 AND pm.closes_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')
 AND json_extract(m.value,'$.status')='scheduled'
 AND json_extract(m.value,'$.teamA')=pm.team_a AND json_extract(m.value,'$.teamB')=pm.team_b
 AND datetime(json_extract(m.value,'$.date')||'T'||json_extract(m.value,'$.time')||':00-03:00')>datetime('now')
 AND NOT EXISTS(SELECT 1 FROM prediction_map_state ms WHERE ms.tournament=pm.tournament AND ms.match_id=pm.match_id AND ms.can_open=0);
CREATE TRIGGER prediction_cashout_guard BEFORE INSERT ON prediction_cashouts BEGIN
 SELECT (CASE WHEN NOT EXISTS(SELECT 1 FROM prediction_cashout_offers o WHERE o.bet_id=NEW.bet_id AND o.user_id=NEW.user_id AND o.amount=NEW.amount AND o.market_revision=NEW.market_revision AND o.amount>=1) THEN RAISE(ABORT,'cashout_unavailable') END);
END;
CREATE TRIGGER prediction_cashout_pay AFTER INSERT ON prediction_cashouts BEGIN
 UPDATE prediction_bets SET status='lost',settled_at=NEW.created_at WHERE id=NEW.bet_id AND user_id=NEW.user_id AND status='pending';
 UPDATE prediction_users SET balance=balance+NEW.amount WHERE id=NEW.user_id;
END;
CREATE TRIGGER prediction_cashout_immutable BEFORE UPDATE ON prediction_cashouts BEGIN
 SELECT RAISE(ABORT,'cashout_immutable');
END;

DROP TRIGGER prediction_protect_result;
CREATE TRIGGER prediction_protect_result BEFORE UPDATE ON site_state BEGIN
 SELECT (CASE WHEN EXISTS (
  SELECT 1 FROM prediction_markets pm JOIN prediction_bets b ON b.market_id=pm.id
  LEFT JOIN json_each(json_extract(NEW.data,'$.tournaments.' || pm.tournament || '.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
  WHERE b.status IN ('won','lost') AND NOT EXISTS(SELECT 1 FROM prediction_cashouts c WHERE c.bet_id=b.id) AND (m.value IS NULL OR json_extract(m.value,'$.status')!='completed'
   OR json_extract(m.value,'$.teamA') IS NOT pm.team_a OR json_extract(m.value,'$.teamB') IS NOT pm.team_b
   OR (CASE WHEN json_extract(m.value,'$.scoreA')>json_extract(m.value,'$.scoreB') THEN 'A' ELSE 'B' END)
      != (CASE WHEN b.status='won' THEN b.side WHEN b.side='A' THEN 'B' ELSE 'A' END))
 ) THEN RAISE(ABORT,'prediction_result_locked') END);
END;
DROP TRIGGER prediction_unplayed_maps;
CREATE TRIGGER prediction_unplayed_maps AFTER UPDATE ON site_state BEGIN
 UPDATE prediction_markets SET canceled=1,enabled=0,revision=revision+1
 WHERE canceled=0 AND EXISTS(SELECT 1 FROM prediction_map_state m WHERE m.tournament=prediction_markets.tournament AND m.match_id=prediction_markets.match_id AND m.unplayed=1)
 AND NOT EXISTS(SELECT 1 FROM prediction_bets b WHERE b.market_id=prediction_markets.id AND b.status IN ('won','lost') AND NOT EXISTS(SELECT 1 FROM prediction_cashouts c WHERE c.bet_id=b.id));
END;
