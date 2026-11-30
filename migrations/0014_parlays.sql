-- Múltiplas (bilhete combinado): 2 a 5 confrontos diferentes, cotação = produto das cotações, teto 50,00.
-- Todos os jogos precisam ser acertados. Jogo anulado sai da conta (cotação recalculada sem ele);
-- se todos forem anulados, o valor volta. Não há cash out nem efeito no volume das cotações.
CREATE TABLE prediction_parlays (
 id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES prediction_users(id),
 amount INTEGER NOT NULL CHECK(amount >= 1),
 odds INTEGER NOT NULL CHECK(odds BETWEEN 101 AND 5000),
 legs TEXT NOT NULL CHECK(json_valid(legs) AND json_array_length(legs) BETWEEN 2 AND 5),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','won','lost','void')),
 payout INTEGER NOT NULL DEFAULT 0,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
 settled_at TEXT
);
CREATE INDEX prediction_parlays_user ON prediction_parlays(user_id,created_at);
CREATE TABLE prediction_parlay_legs (
 parlay_id TEXT NOT NULL REFERENCES prediction_parlays(id),
 leg_no INTEGER NOT NULL CHECK(leg_no BETWEEN 0 AND 4),
 market_id TEXT NOT NULL REFERENCES prediction_markets(id),
 side TEXT NOT NULL CHECK(side IN ('A','B')),
 odds INTEGER NOT NULL CHECK(odds BETWEEN 101 AND 10000),
 status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','won','lost','void')),
 PRIMARY KEY(parlay_id,leg_no), UNIQUE(parlay_id,market_id)
);
CREATE INDEX prediction_parlay_legs_market ON prediction_parlay_legs(market_id,status);

CREATE TRIGGER prediction_parlay_debit_check BEFORE INSERT ON prediction_parlays BEGIN
 SELECT (CASE WHEN NEW.status!='pending' OR NEW.amount > (SELECT balance FROM prediction_users WHERE id=NEW.user_id)
 THEN RAISE(ABORT,'insufficient_balance') END);
END;
CREATE TRIGGER prediction_parlay_debit AFTER INSERT ON prediction_parlays BEGIN
 UPDATE prediction_users SET balance=balance-NEW.amount WHERE id=NEW.user_id;
 INSERT INTO prediction_parlay_legs(parlay_id,leg_no,market_id,side,odds)
  SELECT NEW.id,CAST(l.key AS INTEGER),json_extract(l.value,'$.market'),json_extract(l.value,'$.side'),json_extract(l.value,'$.odds') FROM json_each(NEW.legs) l;
END;
CREATE TRIGGER prediction_parlay_immutable BEFORE UPDATE ON prediction_parlays BEGIN
 SELECT (CASE WHEN OLD.status!='pending' OR NEW.id!=OLD.id OR NEW.user_id!=OLD.user_id OR NEW.amount!=OLD.amount
  OR NEW.odds!=OLD.odds OR NEW.legs!=OLD.legs OR NEW.created_at!=OLD.created_at THEN RAISE(ABORT,'settled_parlay_immutable') END);
END;
CREATE TRIGGER prediction_parlay_leg_immutable BEFORE UPDATE ON prediction_parlay_legs BEGIN
 SELECT (CASE WHEN OLD.status!='pending' OR NEW.parlay_id!=OLD.parlay_id OR NEW.leg_no!=OLD.leg_no OR NEW.market_id!=OLD.market_id
  OR NEW.side!=OLD.side OR NEW.odds!=OLD.odds THEN RAISE(ABORT,'settled_leg_immutable') END);
END;
CREATE TRIGGER prediction_parlay_credit AFTER UPDATE OF status ON prediction_parlays WHEN OLD.status='pending' AND NEW.status!='pending' BEGIN
 UPDATE prediction_users SET balance=balance+(CASE NEW.status WHEN 'won' THEN NEW.payout WHEN 'void' THEN NEW.amount ELSE 0 END) WHERE id=NEW.user_id;
END;

-- Resultado de cada jogo do bilhete, igual aos palpites simples.
CREATE TRIGGER prediction_parlay_leg_settle AFTER UPDATE ON site_state BEGIN
 UPDATE prediction_parlay_legs SET status = (
  SELECT CASE WHEN pm.canceled=1 OR m.value IS NULL OR json_extract(m.value,'$.teamA') IS NOT pm.team_a
   OR json_extract(m.value,'$.teamB') IS NOT pm.team_b OR json_extract(m.value,'$.status')='canceled' THEN 'void'
   WHEN json_extract(m.value,'$.status')='completed' THEN
    CASE WHEN prediction_parlay_legs.side=(CASE WHEN json_extract(m.value,'$.scoreA')>json_extract(m.value,'$.scoreB') THEN 'A' ELSE 'B' END) THEN 'won' ELSE 'lost' END
   ELSE 'pending' END
  FROM prediction_markets pm LEFT JOIN json_each(json_extract(NEW.data,'$.tournaments.' || pm.tournament || '.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
  WHERE pm.id=prediction_parlay_legs.market_id
 )
 WHERE status='pending' AND EXISTS (
  SELECT 1 FROM prediction_markets pm LEFT JOIN json_each(json_extract(NEW.data,'$.tournaments.' || pm.tournament || '.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
  WHERE pm.id=prediction_parlay_legs.market_id AND (pm.canceled=1 OR m.value IS NULL OR json_extract(m.value,'$.teamA') IS NOT pm.team_a
   OR json_extract(m.value,'$.teamB') IS NOT pm.team_b OR json_extract(m.value,'$.status') IN ('completed','canceled'))
 );
END;
CREATE TRIGGER prediction_parlay_leg_cancel AFTER UPDATE OF canceled ON prediction_markets WHEN OLD.canceled=0 AND NEW.canceled=1 BEGIN
 UPDATE prediction_parlay_legs SET status='void' WHERE market_id=NEW.id AND status='pending';
END;

-- Fecha o bilhete: um erro perde tudo; com todos decididos, paga o produto das cotações acertadas (teto 50,00).
CREATE TRIGGER prediction_parlay_resolve AFTER UPDATE OF status ON prediction_parlay_legs WHEN OLD.status='pending' AND NEW.status!='pending' BEGIN
 UPDATE prediction_parlays SET
  status = CASE
   WHEN EXISTS(SELECT 1 FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND status='lost') THEN 'lost'
   WHEN NOT EXISTS(SELECT 1 FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND status!='void') THEN 'void'
   ELSE 'won' END,
  payout = CASE
   WHEN EXISTS(SELECT 1 FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND status='lost') THEN 0
   WHEN NOT EXISTS(SELECT 1 FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND status!='void') THEN amount
   ELSE CAST(amount * MIN(5000.0,
     COALESCE((SELECT CASE WHEN status='won' THEN odds ELSE 100 END FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND leg_no=0),100)/100.0
    *COALESCE((SELECT CASE WHEN status='won' THEN odds ELSE 100 END FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND leg_no=1),100)/100.0
    *COALESCE((SELECT CASE WHEN status='won' THEN odds ELSE 100 END FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND leg_no=2),100)/100.0
    *COALESCE((SELECT CASE WHEN status='won' THEN odds ELSE 100 END FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND leg_no=3),100)/100.0
    *COALESCE((SELECT CASE WHEN status='won' THEN odds ELSE 100 END FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND leg_no=4),100))/100.0 AS INTEGER) END,
  settled_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
 WHERE id=NEW.parlay_id AND status='pending'
  AND (EXISTS(SELECT 1 FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND status='lost')
   OR NOT EXISTS(SELECT 1 FROM prediction_parlay_legs WHERE parlay_id=NEW.parlay_id AND status='pending'));
END;

-- Um resultado que já decidiu um jogo de múltipla não pode trocar de vencedor (mesma regra dos palpites simples).
CREATE TRIGGER prediction_parlay_protect_result BEFORE UPDATE ON site_state BEGIN
 SELECT (CASE WHEN EXISTS (
  SELECT 1 FROM prediction_parlay_legs l JOIN prediction_markets pm ON pm.id=l.market_id
  LEFT JOIN json_each(json_extract(NEW.data,'$.tournaments.' || pm.tournament || '.matches')) m ON json_extract(m.value,'$.id')=pm.match_id
  WHERE l.status IN ('won','lost') AND (m.value IS NULL OR json_extract(m.value,'$.status')!='completed'
   OR json_extract(m.value,'$.teamA') IS NOT pm.team_a OR json_extract(m.value,'$.teamB') IS NOT pm.team_b
   OR (CASE WHEN json_extract(m.value,'$.scoreA')>json_extract(m.value,'$.scoreB') THEN 'A' ELSE 'B' END)
      != (CASE WHEN l.status='won' THEN l.side WHEN l.side='A' THEN 'B' ELSE 'A' END))
 ) THEN RAISE(ABORT,'prediction_result_locked') END);
END;
