-- Fundo personalizado do perfil (imagem ou GIF).
ALTER TABLE player_profile_edits ADD COLUMN bg_mime TEXT;
ALTER TABLE player_profile_edits ADD COLUMN bg TEXT;
