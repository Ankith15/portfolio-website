-- Create LLM Evaluation & Telemetry table in Cloudflare D1
CREATE TABLE IF NOT EXISTS llm_logs (
  id TEXT PRIMARY KEY,
  query TEXT NOT NULL,
  reply_preview TEXT,
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  status TEXT NOT NULL,
  latency_ms INTEGER DEFAULT 0,
  total_latency_ms INTEGER DEFAULT 0,
  input_tokens INTEGER DEFAULT 0,
  output_tokens INTEGER DEFAULT 0,
  total_tokens INTEGER DEFAULT 0,
  data_source TEXT DEFAULT 'cloudflare_d1',
  fallback_reason TEXT,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_llm_logs_created_at ON llm_logs(created_at DESC);
