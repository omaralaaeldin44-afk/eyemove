CREATE TABLE IF NOT EXISTS user_records (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  entity TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS user_records_owner_entity
  ON user_records (user_id, entity);

CREATE UNIQUE INDEX IF NOT EXISTS user_records_one_profile_per_user
  ON user_records (user_id)
  WHERE entity = 'Profile';
