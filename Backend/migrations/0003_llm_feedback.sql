-- Add user feedback (thumbs up/down) and developer resolution tracking to llm_logs
ALTER TABLE llm_logs ADD COLUMN feedback TEXT;
ALTER TABLE llm_logs ADD COLUMN feedback_at TEXT;
ALTER TABLE llm_logs ADD COLUMN resolution_status TEXT DEFAULT 'open';
ALTER TABLE llm_logs ADD COLUMN resolved_at TEXT;
