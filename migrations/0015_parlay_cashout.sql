CREATE TABLE prediction_parlay_cashouts (
 parlay_id TEXT PRIMARY KEY REFERENCES prediction_parlays(id),
 user_id TEXT NOT NULL REFERENCES prediction_users(id),
 amount INTEGER NOT NULL CHECK(amount>=1),
 offer_revision TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE VIEW prediction_parlay_cashout_offers AS
WITH RECURSIVE leg AS (
 SELECT l.*,pm.revision,CASE l.side WHEN 'A' THEN pm.odds_a ELSE pm.odds_b END AS current_odds,
 CASE WHEN l.status IN ('won','void') THEN 1
 WHEN l.status='pending' AND pm.enabled=1 AND pm.canceled=0
 AND pm.closes_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')
 AND json_extract(m.value,'$.status')='scheduled'
 AND json_extract(m.value,'$.teamA')=pm.team_a AND json_extract(m.value,'$.teamB')=pm.team_b
 AND datetime(json_extract(m.value,'$.date')||'T'||json_extract(m.value,'$.time')||':00-03:00')>datetime('now') THEN 1 ELSE 0 END AS eligible
 FROM prediction_parlay_legs l JOIN prediction_markets pm ON pm.id=l.market_id
 JOIN site_state s ON s.id=1
 LEFT JOIN json_each(json_extract(s.data,'$.tournaments.'||pm.tournament||'.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
), products(parlay_id,n,accepted,remaining,won,eligible,pending,voids,fingerprint) AS (
 SELECT p.id,0,1.0,1.0,1.0,1,0,0,CAST(s.revision AS TEXT) FROM prediction_parlays p JOIN site_state s ON s.id=1
 WHERE p.status='pending' AND NOT EXISTS(SELECT 1 FROM prediction_parlay_cashouts c WHERE c.parlay_id=p.id)
 UNION ALL
 SELECT x.parlay_id,x.n+1,x.accepted*CASE WHEN l.status='void' THEN 1 ELSE l.odds/100.0 END,
 x.remaining*CASE WHEN l.status='pending' THEN l.current_odds/100.0 ELSE 1 END,
 x.won*CASE WHEN l.status='won' THEN l.odds/100.0 ELSE 1 END,
 x.eligible*l.eligible,x.pending+(l.status='pending'),x.voids+(l.status='void'),
 x.fingerprint||':'||l.leg_no||':'||l.status||':'||l.revision
 FROM products x JOIN leg l ON l.parlay_id=x.parlay_id AND l.leg_no=x.n
)
SELECT p.id AS parlay_id,p.user_id,x.fingerprint AS offer_revision,
 CAST(p.amount*.95*MIN(MIN(50.0,CASE WHEN x.voids=0 THEN p.odds/100.0 ELSE x.accepted END)/x.remaining,MIN(50.0,x.won)) AS INTEGER) AS amount
FROM products x JOIN prediction_parlays p ON p.id=x.parlay_id
WHERE x.n=json_array_length(p.legs) AND x.eligible=1 AND x.pending>0;
CREATE TRIGGER prediction_parlay_cashout_guard BEFORE INSERT ON prediction_parlay_cashouts BEGIN
 SELECT CASE WHEN NOT EXISTS(SELECT 1 FROM prediction_parlay_cashout_offers o WHERE o.parlay_id=NEW.parlay_id AND o.user_id=NEW.user_id AND o.amount=NEW.amount AND o.offer_revision=NEW.offer_revision AND o.amount>=1) THEN RAISE(ABORT,'cashout_unavailable') END;
END;
CREATE TRIGGER prediction_parlay_cashout_pay AFTER INSERT ON prediction_parlay_cashouts BEGIN
 UPDATE prediction_parlays SET status='lost',payout=0,settled_at=NEW.created_at WHERE id=NEW.parlay_id AND status='pending';
 UPDATE prediction_users SET balance=balance+NEW.amount WHERE id=NEW.user_id;
END;
CREATE TRIGGER prediction_parlay_cashout_immutable BEFORE UPDATE ON prediction_parlay_cashouts BEGIN
 SELECT RAISE(ABORT,'cashout_immutable');
END;
