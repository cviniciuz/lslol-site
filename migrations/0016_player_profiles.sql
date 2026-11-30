-- Perfis personalizáveis dos jogadores na wiki. Cada edição é guardada (histórico);
-- o perfil atual é a edição mais recente com reverted = 0.
CREATE TABLE player_profile_edits (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  player TEXT NOT NULL,
  data TEXT NOT NULL,
  photo_mime TEXT,
  photo TEXT,
  ip_hash TEXT NOT NULL,
  reverted INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX player_profile_edits_player ON player_profile_edits(player, reverted, id);
CREATE INDEX player_profile_edits_ip ON player_profile_edits(ip_hash, created_at);
