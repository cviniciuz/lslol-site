ALTER TABLE prediction_users ADD COLUMN is_organizer INTEGER NOT NULL DEFAULT 0 CHECK(is_organizer IN (0,1));
