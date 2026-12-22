CREATE TABLE comparisons (id INTEGER PRIMARY KEY AUTOINCREMENT, user_id TEXT NOT NULL, nickname TEXT NOT NULL, relation TEXT NOT NULL, birth TEXT NOT NULL, age INTEGER NOT NULL);
--> statement-breakpoint
CREATE INDEX comparison_owner ON comparisons(user_id);
--> statement-breakpoint
ALTER TABLE members ADD COLUMN choices TEXT;
