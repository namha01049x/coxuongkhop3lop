-- Migration 0001: Cổng Kinh doanh Nội bộ & Hệ sinh thái AI Xương Khớp 3 Lớp (Cloudflare D1)

CREATE TABLE IF NOT EXISTS members (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  full_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_hash TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  member_code TEXT NOT NULL UNIQUE,
  sponsor_code TEXT NOT NULL,
  sponsor_name TEXT NOT NULL DEFAULT '',
  tree_path TEXT NOT NULL DEFAULT '/',
  discount_tier INTEGER NOT NULL DEFAULT 25 CHECK (discount_tier IN (25, 35, 42, 50)),
  role TEXT NOT NULL DEFAULT 'member' CHECK (role IN ('member', 'sponsor', 'leader', 'super_admin')),
  status TEXT NOT NULL DEFAULT 'pending_sponsor' CHECK (status IN ('pending_sponsor', 'pending_leader', 'active', 'suspended', 'rejected')),
  zalo_url TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  ui_mode TEXT NOT NULL DEFAULT 'simple' CHECK (ui_mode IN ('simple', 'pro')),
  token_version INTEGER NOT NULL DEFAULT 1,
  onboarding_step INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_members_sponsor_code ON members(sponsor_code);
CREATE INDEX IF NOT EXISTS idx_members_status ON members(status);
CREATE INDEX IF NOT EXISTS idx_members_tree_path ON members(tree_path);

-- Cây tuyến dưới gốc từ Project_Xuong_Khop.md để đối chiếu gợi ý khi đăng ký
CREATE TABLE IF NOT EXISTS member_directory_seed (
  member_code TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  sponsor_code TEXT NOT NULL DEFAULT 'VA01089766',
  tier_level INTEGER NOT NULL DEFAULT 1,
  discount_tier INTEGER NOT NULL DEFAULT 25,
  rank_label TEXT NOT NULL DEFAULT 'Thành Viên'
);

CREATE TABLE IF NOT EXISTS approval_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  tier INTEGER NOT NULL CHECK (tier IN (1, 2)),
  approver_id INTEGER,
  action TEXT NOT NULL CHECK (action IN ('approved', 'rejected', 'escalated')),
  note TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

CREATE TABLE IF NOT EXISTS affiliate_attributions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_token TEXT NOT NULL UNIQUE,
  soft_fingerprint TEXT NOT NULL DEFAULT '',
  phone_hash TEXT NOT NULL DEFAULT '',
  phone_masked TEXT NOT NULL DEFAULT '',
  owner_member_id INTEGER NOT NULL,
  source_ip_hash TEXT NOT NULL DEFAULT '',
  locked_until TEXT NOT NULL,
  extension_count INTEGER NOT NULL DEFAULT 0,
  notified_d83 INTEGER NOT NULL DEFAULT 0,
  notified_d87 INTEGER NOT NULL DEFAULT 0,
  last_care_at TEXT NOT NULL DEFAULT (datetime('now')),
  status TEXT NOT NULL DEFAULT 'locked' CHECK (status IN ('locked', 'converted', 'expired')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE INDEX IF NOT EXISTS idx_aff_phone_hash ON affiliate_attributions(phone_hash);
CREATE INDEX IF NOT EXISTS idx_aff_owner_status ON affiliate_attributions(owner_member_id, status);
CREATE INDEX IF NOT EXISTS idx_aff_soft_fp ON affiliate_attributions(soft_fingerprint);

CREATE TABLE IF NOT EXISTS customers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_member_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  phone_hash TEXT NOT NULL,
  phone_masked TEXT NOT NULL,
  joint_issue TEXT NOT NULL DEFAULT '',
  health_notes TEXT NOT NULL DEFAULT '',
  market_source TEXT NOT NULL DEFAULT 'warm' CHECK (market_source IN ('hot', 'warm', 'cold_offline', 'online_affiliate')),
  source_detail TEXT NOT NULL DEFAULT '',
  living_profile_json TEXT NOT NULL DEFAULT '{}',
  lead_temp TEXT NOT NULL DEFAULT 'cold' CHECK (lead_temp IN ('cold', 'warm', 'hot')),
  tone_segment TEXT NOT NULL DEFAULT 'women_35_55' CHECK (tone_segment IN ('women_35_55', 'elderly', 'for_parents')),
  stage TEXT NOT NULL DEFAULT 'lead' CHECK (stage IN ('lead', 'consulting', 'converted', 'inactive')),
  is_pre_launch_claim INTEGER NOT NULL DEFAULT 0,
  claim_status TEXT NOT NULL DEFAULT 'approved' CHECK (claim_status IN ('pending_leader', 'approved', 'rejected')),
  next_care_date TEXT NOT NULL DEFAULT '',
  converted_until TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE INDEX IF NOT EXISTS idx_customers_owner ON customers(owner_member_id);
CREATE INDEX IF NOT EXISTS idx_customers_phone_hash ON customers(phone_hash);

CREATE TABLE IF NOT EXISTS customer_interactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  owner_member_id INTEGER NOT NULL,
  channel TEXT NOT NULL CHECK (channel IN ('zalo', 'call', 'note')),
  raw_input TEXT NOT NULL,
  ai_suggestion TEXT NOT NULL DEFAULT '',
  compliance_flags TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id)
);

CREATE TABLE IF NOT EXISTS orders_and_care (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_member_id INTEGER NOT NULL,
  customer_id INTEGER,
  bundle_type TEXT NOT NULL CHECK (bundle_type IN ('combo_2', 'combo_3', 'xtra_cal', 'joint_support')),
  quantity INTEGER NOT NULL DEFAULT 1,
  pv_total REAL NOT NULL DEFAULT 0,
  order_code TEXT NOT NULL DEFAULT '',
  proof_url TEXT NOT NULL DEFAULT '',
  month_key TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending_leader' CHECK (status IN ('pending_leader', 'approved', 'rejected')),
  care_steps_json TEXT NOT NULL DEFAULT '{"d1":false,"d3":false,"d7":false,"d15":false,"d25":false}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE INDEX IF NOT EXISTS idx_orders_month_status ON orders_and_care(month_key, status);

CREATE TABLE IF NOT EXISTS second_brain_docs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_member_id INTEGER,
  pillar TEXT NOT NULL CHECK (pillar IN ('nutrition', 'consultation', 'care_process', 'sales_objection', 'personal_note')),
  title TEXT NOT NULL,
  content_md TEXT NOT NULL,
  source_type TEXT NOT NULL DEFAULT 'text' CHECK (source_type IN ('text', 'pdf', 'voice')),
  version INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1,
  is_locked_source INTEGER NOT NULL DEFAULT 0,
  updated_by INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_conversations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_member_id INTEGER NOT NULL,
  question TEXT NOT NULL,
  answer_md TEXT NOT NULL,
  tier_used INTEGER NOT NULL DEFAULT 2,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE INDEX IF NOT EXISTS idx_ai_conv_owner ON ai_conversations(owner_member_id, created_at);

CREATE VIRTUAL TABLE IF NOT EXISTS ai_conversations_fts USING fts5(
  question,
  answer_md,
  content='ai_conversations',
  content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS ai_conv_ai AFTER INSERT ON ai_conversations BEGIN
  INSERT INTO ai_conversations_fts(rowid, question, answer_md) VALUES (new.id, new.question, new.answer_md);
END;

CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  actor_member_id INTEGER,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL DEFAULT '',
  target_id TEXT NOT NULL DEFAULT '',
  meta_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE VIRTUAL TABLE IF NOT EXISTS second_brain_fts USING fts5(
  title,
  content_md,
  content='second_brain_docs',
  content_rowid='id'
);

CREATE TRIGGER IF NOT EXISTS second_brain_ai AFTER INSERT ON second_brain_docs BEGIN
  INSERT INTO second_brain_fts(rowid, title, content_md) VALUES (new.id, new.title, new.content_md);
END;

CREATE TRIGGER IF NOT EXISTS second_brain_ad AFTER DELETE ON second_brain_docs BEGIN
  INSERT INTO second_brain_fts(second_brain_fts, rowid, title, content_md) VALUES ('delete', old.id, old.title, old.content_md);
END;

CREATE TRIGGER IF NOT EXISTS second_brain_au AFTER UPDATE ON second_brain_docs BEGIN
  INSERT INTO second_brain_fts(second_brain_fts, rowid, title, content_md) VALUES ('delete', old.id, old.title, old.content_md);
  INSERT INTO second_brain_fts(rowid, title, content_md) VALUES (new.id, new.title, new.content_md);
END;

CREATE TABLE IF NOT EXISTS knowledge_gaps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  question TEXT NOT NULL,
  asked_by_member_id INTEGER NOT NULL,
  ai_tier_used INTEGER NOT NULL DEFAULT 3,
  feedback TEXT NOT NULL DEFAULT '' CHECK (feedback IN ('', 'up', 'down')),
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS content_scripts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  market_temp TEXT NOT NULL DEFAULT 'all' CHECK (market_temp IN ('hot', 'warm', 'cold', 'all')),
  category TEXT NOT NULL CHECK (category IN ('warmup', 'sales', 'objection', 'referral', 'seo_outline', 'consult_step', 'upsell', 'online_consult', 'care_offline', 'care_online', 'remarketing')),
  title TEXT NOT NULL,
  body_text TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS leaderboard_rewards (
  month_key TEXT PRIMARY KEY,
  reward_top1 TEXT NOT NULL DEFAULT '',
  reward_top2 TEXT NOT NULL DEFAULT '',
  reward_top3 TEXT NOT NULL DEFAULT '',
  updated_by INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  member_id INTEGER NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('approval', 'expiry_warning', 'expired_90d', 'care_reminder', 'abuse_flag')),
  title TEXT NOT NULL,
  body TEXT NOT NULL,
  is_read INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (member_id) REFERENCES members(id)
);

CREATE INDEX IF NOT EXISTS idx_notifications_member ON notifications(member_id, is_read);
