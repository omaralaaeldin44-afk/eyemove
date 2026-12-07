ALTER TABLE videos ADD COLUMN category TEXT NOT NULL DEFAULT '';
ALTER TABLE videos ADD COLUMN updated_at TEXT NOT NULL DEFAULT '';

UPDATE videos
SET updated_at = created_at
WHERE updated_at = '';
