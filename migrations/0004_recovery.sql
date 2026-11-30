ALTER TABLE prediction_users ADD COLUMN recovery_hash TEXT;
CREATE TRIGGER prediction_password_sessions AFTER UPDATE OF password_hash ON prediction_users WHEN NEW.password_hash != OLD.password_hash BEGIN
 DELETE FROM prediction_sessions WHERE user_id=NEW.id;
END;
