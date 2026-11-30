-- Cartinhas: nota ajustada pela organização (por rodada e jogador).
-- Sem linha = vale a nota calculada pela fórmula.
CREATE TABLE card_adjustments (
  round TEXT NOT NULL,
  player TEXT NOT NULL,
  note INTEGER NOT NULL CHECK (note BETWEEN 0 AND 99),
  updated_by TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (round, player)
);
