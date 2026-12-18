-- Query cache for repeated standalone portfolio questions + cache hit telemetry tracking
CREATE TABLE IF NOT EXISTS chat_cache (
  cache_key TEXT PRIMARY KEY,
  normalized_query TEXT NOT NULL,
  original_query TEXT NOT NULL,
  reply TEXT NOT NULL,
  source_provider TEXT NOT NULL,
  source_model TEXT NOT NULL,
  saved_input_tokens INTEGER DEFAULT 0,
  saved_output_tokens INTEGER DEFAULT 0,
  hit_count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_chat_cache_expires ON chat_cache(expires_at);

ALTER TABLE llm_logs ADD COLUMN cache_key TEXT;
ALTER TABLE llm_logs ADD COLUMN tokens_saved INTEGER DEFAULT 0;
