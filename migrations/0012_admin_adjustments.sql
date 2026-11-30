CREATE TABLE prediction_admin_adjustments (
 id TEXT PRIMARY KEY,
 user_id TEXT NOT NULL REFERENCES prediction_users(id),
 tournament TEXT NOT NULL,
 balance_delta INTEGER NOT NULL,
 ranking_delta INTEGER NOT NULL,
 reason TEXT NOT NULL,
 admin TEXT NOT NULL,
 created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TRIGGER prediction_admin_adjustment_credit AFTER INSERT ON prediction_admin_adjustments BEGIN
 UPDATE prediction_users SET balance=balance+NEW.balance_delta WHERE id=NEW.user_id;
END;
CREATE TRIGGER prediction_admin_adjustment_immutable BEFORE UPDATE ON prediction_admin_adjustments BEGIN
 SELECT RAISE(ABORT,'admin_adjustment_immutable');
END;
