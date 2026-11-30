-- Migration 0006: Hoàn thiện 4 bảng mở rộng, cột bảo mật AES-GCM, Reset Password & Cọc 31.60 PV

ALTER TABLE members ADD COLUMN reset_token_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE members ADD COLUMN reset_token_expires TEXT NOT NULL DEFAULT '';

ALTER TABLE customers ADD COLUMN phone_encrypted TEXT NOT NULL DEFAULT '';
ALTER TABLE orders_and_care ADD COLUMN has_core_pillar INTEGER NOT NULL DEFAULT 1;

CREATE TABLE IF NOT EXISTS monthly_goals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  owner_member_id INTEGER NOT NULL,
  month_key TEXT NOT NULL,
  target_income_hidden REAL NOT NULL DEFAULT 0,
  target_bundles INTEGER NOT NULL DEFAULT 0,
  target_pv REAL NOT NULL DEFAULT 0,
  funnel_preset_json TEXT NOT NULL DEFAULT '{}',
  daily_progress_json TEXT NOT NULL DEFAULT '{}',
  is_committed INTEGER NOT NULL DEFAULT 0,
  committed_at TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(owner_member_id, month_key),
  FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE TABLE IF NOT EXISTS campaign_settings (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  gift_cost INTEGER NOT NULL DEFAULT 0,
  milestone_retail INTEGER NOT NULL DEFAULT 49,
  milestone_42 INTEGER NOT NULL DEFAULT 100,
  milestone_50_1 INTEGER NOT NULL DEFAULT 200,
  milestone_50_2 INTEGER NOT NULL DEFAULT 350,
  fund_get_pct INTEGER NOT NULL DEFAULT 50,
  fund_awt_pct INTEGER NOT NULL DEFAULT 30,
  fund_wt_pct INTEGER NOT NULL DEFAULT 20,
  updated_by INTEGER,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO campaign_settings (id) VALUES (1);

CREATE TABLE IF NOT EXISTS support_escalations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id INTEGER NOT NULL,
  owner_member_id INTEGER NOT NULL,
  assigned_leader_id INTEGER,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved', 'closed_by_member')),
  leader_reply TEXT NOT NULL DEFAULT '',
  saved_as_winning_case INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (owner_member_id) REFERENCES members(id)
);

CREATE TABLE IF NOT EXISTS weekly_insights (
  week_key TEXT PRIMARY KEY,
  top_objections_json TEXT NOT NULL DEFAULT '[]',
  top_closing_scripts_json TEXT NOT NULL DEFAULT '[]',
  summary_md TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
