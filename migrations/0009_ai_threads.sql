ALTER TABLE ai_conversations ADD COLUMN thread_id TEXT;
CREATE INDEX IF NOT EXISTS idx_ai_conv_thread ON ai_conversations(owner_member_id, thread_id, id);
