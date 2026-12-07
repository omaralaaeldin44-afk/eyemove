CREATE UNIQUE INDEX IF NOT EXISTS user_records_one_training_progress_per_user
  ON user_records (user_id)
  WHERE entity = 'TrainingProgress';

CREATE TABLE IF NOT EXISTS videos (
  id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  video_url TEXT NOT NULL,
  thumbnail_url TEXT,
  created_by_user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (created_by_user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS videos_created_at
  ON videos (created_at DESC);
