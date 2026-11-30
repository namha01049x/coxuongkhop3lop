-- Migration 0008: Hỗ trợ Gia hạn chăm dở Ngày 83-89 (+30 ngày, tối đa 120 ngày)

ALTER TABLE affiliate_attributions ADD COLUMN extension_requested INTEGER NOT NULL DEFAULT 0;
ALTER TABLE affiliate_attributions ADD COLUMN extension_proof_url TEXT NOT NULL DEFAULT '';
