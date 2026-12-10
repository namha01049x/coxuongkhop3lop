-- Bộ Luật 4 Tầng Bảo Vệ SĐT Khách Hàng (áp dụng cho tất cả tài khoản hiện có & mới)
ALTER TABLE customers ADD COLUMN is_herbalife_member INTEGER NOT NULL DEFAULT 0;
ALTER TABLE customers ADD COLUMN herbalife_member_code TEXT NOT NULL DEFAULT '';

ALTER TABLE affiliate_attributions ADD COLUMN lock_tier TEXT NOT NULL DEFAULT 'standard_90d';

-- Đồng bộ dữ liệu hiện có cho toàn bộ tài khoản đã đăng ký:
-- 1) Khách Thị trường Nóng đang khóa -> chuyển sang 'hot_active' (khóa dài hạn khi TV còn Active)
UPDATE affiliate_attributions
SET lock_tier = 'hot_active',
    locked_until = '2099-12-31T23:59:59.000Z'
WHERE status = 'locked'
  AND EXISTS (
    SELECT 1 FROM customers c
    WHERE c.phone_hash = affiliate_attributions.phone_hash
      AND c.owner_member_id = affiliate_attributions.owner_member_id
      AND c.market_source = 'hot'
  );

-- 2) Khách đã chuyển đổi (converted) chưa gắn thẻ TV -> chuyển sang 'converted_90d'
UPDATE affiliate_attributions
SET lock_tier = 'converted_90d'
WHERE status = 'converted' AND lock_tier = 'standard_90d';
