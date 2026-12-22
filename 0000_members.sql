CREATE TABLE members (user_id TEXT PRIMARY KEY NOT NULL, birth TEXT NOT NULL, age INTEGER NOT NULL, contribute INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE forecasts (user_id TEXT NOT NULL REFERENCES members(user_id), milestone INTEGER NOT NULL, target_date TEXT NOT NULL, target_ms INTEGER NOT NULL, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY (user_id,milestone));
--> statement-breakpoint
CREATE TABLE forecast_history (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL REFERENCES members(user_id), forecasts_json TEXT NOT NULL, recorded_at INTEGER NOT NULL);
