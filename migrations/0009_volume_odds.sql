ALTER TABLE prediction_markets ADD COLUMN base_odds_a INTEGER NOT NULL DEFAULT 200 CHECK(base_odds_a BETWEEN 101 AND 10000);
ALTER TABLE prediction_markets ADD COLUMN base_odds_b INTEGER NOT NULL DEFAULT 200 CHECK(base_odds_b BETWEEN 101 AND 10000);
ALTER TABLE prediction_markets ADD COLUMN auto_odds INTEGER NOT NULL DEFAULT 0 CHECK(auto_odds IN (0,1));
UPDATE prediction_markets SET base_odds_a=odds_a,base_odds_b=odds_b;
UPDATE prediction_markets SET auto_odds=1,revision=revision+1 WHERE canceled=0;

-- A prior of 2,000 virtual points smooths small bets. Movement is capped at
-- ten percentage points from the reviewed base probability on either side.
CREATE VIEW prediction_volume_odds AS
WITH pools AS (
 SELECT pm.*,COALESCE(SUM(CASE WHEN b.side='A' AND b.status!='void' THEN b.amount ELSE 0 END),0) AS volume_a,
 COALESCE(SUM(CASE WHEN b.side='B' AND b.status!='void' THEN b.amount ELSE 0 END),0) AS volume_b
 FROM prediction_markets pm LEFT JOIN prediction_bets b ON b.market_id=pm.id GROUP BY pm.id
), anchors AS (
 SELECT pools.*,100.0/base_odds_a+100.0/base_odds_b AS margin,
 (100.0/base_odds_a)/(100.0/base_odds_a+100.0/base_odds_b) AS prior FROM pools
), prices AS (
 SELECT anchors.*,MIN(.99,prior+.10,MAX(.01,prior-.10,(2000.0*prior+volume_a)/(2000.0+volume_a+volume_b))) AS probability FROM anchors
)
SELECT id,volume_a,volume_b,
 CASE WHEN auto_odds=0 OR volume_a+volume_b=0 THEN base_odds_a ELSE CAST(MIN(10000,MAX(101,ROUND(100.0/(margin*probability)))) AS INTEGER) END AS odds_a,
 CASE WHEN auto_odds=0 OR volume_a+volume_b=0 THEN base_odds_b ELSE CAST(MIN(10000,MAX(101,ROUND(100.0/(margin*(1-probability))))) AS INTEGER) END AS odds_b
FROM prices;
CREATE TRIGGER prediction_reprice_after_bet AFTER INSERT ON prediction_bets BEGIN
 UPDATE prediction_markets SET
 odds_a=(SELECT v.odds_a FROM prediction_volume_odds v WHERE v.id=prediction_markets.id),
 odds_b=(SELECT v.odds_b FROM prediction_volume_odds v WHERE v.id=prediction_markets.id),revision=revision+1
 WHERE id=NEW.market_id AND auto_odds=1 AND canceled=0;
END;
CREATE TRIGGER prediction_reprice_after_base AFTER UPDATE OF base_odds_a,base_odds_b,auto_odds ON prediction_markets BEGIN
 UPDATE prediction_markets SET
 odds_a=(SELECT v.odds_a FROM prediction_volume_odds v WHERE v.id=prediction_markets.id),
 odds_b=(SELECT v.odds_b FROM prediction_volume_odds v WHERE v.id=prediction_markets.id)
 WHERE id=NEW.id AND canceled=0;
END;
UPDATE prediction_markets SET base_odds_a=base_odds_a WHERE canceled=0;
