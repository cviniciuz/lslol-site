-- Eligibility is read inside each write, so stale tabs cannot open a future map.
CREATE VIEW prediction_map_state AS
WITH matches AS (
 SELECT c.key AS tournament,m.value AS value,json_extract(m.value,'$.id') AS match_id,
 json_extract(m.value,'$.parentMatch') AS parent_id,json_extract(m.value,'$.mapNumber') AS map_number,
 c.value AS competition
 FROM site_state s,json_each(json_extract(s.data,'$.tournaments')) c,
 json_each(json_extract(c.value,'$.matches')) m WHERE s.id=1
), maps AS (
 SELECT m.*,p.value AS parent,
 (SELECT json_extract(stage.value,'$.wins') FROM json_each(json_extract(m.competition,'$.stages')) stage WHERE json_extract(stage.value,'$.id')=json_extract(p.value,'$.stage')) AS wins,
 (SELECT COUNT(*) FROM matches prev WHERE prev.tournament=m.tournament AND prev.parent_id=m.parent_id AND prev.map_number<m.map_number AND json_extract(prev.value,'$.status')='completed') AS finished,
 (SELECT COUNT(*) FROM matches prev WHERE prev.tournament=m.tournament AND prev.parent_id=m.parent_id AND prev.map_number<m.map_number AND json_extract(prev.value,'$.status')='completed' AND json_extract(prev.value,'$.scoreA')=1) AS a,
 (SELECT COUNT(*) FROM matches prev WHERE prev.tournament=m.tournament AND prev.parent_id=m.parent_id AND prev.map_number<m.map_number AND json_extract(prev.value,'$.status')='completed' AND json_extract(prev.value,'$.scoreB')=1) AS b
 FROM matches m LEFT JOIN matches p ON p.tournament=m.tournament AND p.match_id=m.parent_id WHERE m.parent_id IS NOT NULL
)
SELECT tournament,match_id,parent_id,map_number,
 CASE WHEN parent IS NOT NULL AND json_extract(parent,'$.status')='scheduled' AND json_extract(value,'$.status')='scheduled'
 AND finished=map_number-1 AND a<wins AND b<wins
 AND json_extract(parent,'$.teamA')=json_extract(value,'$.teamA') AND json_extract(parent,'$.teamB')=json_extract(value,'$.teamB') THEN 1 ELSE 0 END AS can_open,
 CASE WHEN parent IS NULL OR json_extract(value,'$.status')='canceled' OR (json_extract(value,'$.status')!='completed' AND (json_extract(parent,'$.status')='completed' OR a>=wins OR b>=wins)) THEN 1 ELSE 0 END AS unplayed
FROM maps;
CREATE TRIGGER prediction_map_bet_guard BEFORE INSERT ON prediction_bets BEGIN
 SELECT (CASE WHEN EXISTS(SELECT 1 FROM prediction_map_state m JOIN prediction_markets pm ON pm.tournament=m.tournament AND pm.match_id=m.match_id WHERE pm.id=NEW.market_id AND m.can_open=0) THEN RAISE(ABORT,'map_not_available') END);
END;
CREATE TRIGGER prediction_map_identity_guard BEFORE UPDATE ON site_state BEGIN
 SELECT (CASE WHEN EXISTS(
 SELECT 1 FROM prediction_markets pm
 JOIN json_each(json_extract(OLD.data,'$.tournaments.'||pm.tournament||'.matches')) old ON json_extract(old.value,'$.id')=pm.match_id
 JOIN json_each(json_extract(NEW.data,'$.tournaments.'||pm.tournament||'.matches')) next ON json_extract(next.value,'$.id')=pm.match_id
 WHERE json_extract(old.value,'$.parentMatch') IS NOT json_extract(next.value,'$.parentMatch') OR json_extract(old.value,'$.mapNumber') IS NOT json_extract(next.value,'$.mapNumber')
 ) THEN RAISE(ABORT,'prediction_map_locked') END);
END;
CREATE TRIGGER prediction_unplayed_maps AFTER UPDATE ON site_state BEGIN
 UPDATE prediction_markets SET canceled=1,enabled=0,revision=revision+1
 WHERE canceled=0 AND EXISTS(SELECT 1 FROM prediction_map_state m WHERE m.tournament=prediction_markets.tournament AND m.match_id=prediction_markets.match_id AND m.unplayed=1)
 AND NOT EXISTS(SELECT 1 FROM prediction_bets b WHERE b.market_id=prediction_markets.id AND b.status IN ('won','lost'));
END;
