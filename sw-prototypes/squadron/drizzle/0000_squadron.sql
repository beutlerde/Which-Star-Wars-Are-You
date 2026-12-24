CREATE TABLE IF NOT EXISTS squadron (
  parent TEXT PRIMARY KEY,
  invite TEXT UNIQUE,
  expires INTEGER NOT NULL,
  pilot TEXT UNIQUE,
  packet TEXT,
  mission TEXT,
  claimed INTEGER NOT NULL DEFAULT 0
);
