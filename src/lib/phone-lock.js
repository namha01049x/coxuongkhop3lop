// Bộ Luật 4 Tầng Bảo Vệ SĐT Khách Hàng (Single Source of Truth)
export const MAX_HOT_CONTACTS = 30;
export const STANDARD_LOCK_DAYS = 90;
export const EXTENSION_DAYS = 30;
export const EXTENSION_WINDOW_DAYS = 15;
export const CARE_ACTIVITY_WINDOW_DAYS = 30;
export const PERPETUAL_LOCK_UNTIL = '2099-12-31T23:59:59.000Z';

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Kiểm tra bản ghi khóa SĐT còn hiệu lực tại thời điểm nowMs hay không.
 * - herbalife_member: luôn giữ theo Cây Bảo Trợ.
 * - hot_active: giữ dài hạn chừng nào chủ sở hữu còn 'active'.
 * - standard_90d / converted_90d: giữ đến locked_until.
 */
export function isLockEffective(row, ownerStatus = 'active', nowMs = Date.now()) {
  if (!row) return false;
  if (row.status === 'expired') return false;
  const tier = row.lock_tier || (row.status === 'converted' ? 'converted_90d' : 'standard_90d');

  if (tier === 'herbalife_member') return true;
  if (tier === 'hot_active') return ownerStatus === 'active';
  return new Date(row.locked_until).getTime() > nowMs;
}

/**
 * Tính số ngày còn lại cho các tầng có thời hạn (standard_90d, converted_90d).
 * Trả null nếu là bảo vệ dài hạn (hot_active, herbalife_member).
 */
export function computeDaysLeft(row, nowMs = Date.now()) {
  if (!row) return null;
  const tier = row.lock_tier || (row.status === 'converted' ? 'converted_90d' : 'standard_90d');
  if (tier === 'hot_active' || tier === 'herbalife_member') return null;
  if (row.status === 'expired' || !row.locked_until) return 0;
  return Math.max(0, Math.ceil((new Date(row.locked_until).getTime() - nowMs) / DAY_MS));
}

/**
 * Thông báo giải thích trạng thái khóa SĐT cho thành viên khác khi tra cứu / thêm trùng.
 */
export function formatLockConflictMessage(row, isMine = false, nowMs = Date.now()) {
  const tier = row.lock_tier || (row.status === 'converted' ? 'converted_90d' : 'standard_90d');
  const ownerLabel = `${row.owner_name || row.full_name} (${row.owner_code || row.member_code})`;
  const daysLeft = computeDaysLeft(row, nowMs);

  if (tier === 'herbalife_member') {
    return isMine
      ? 'Khách này đã mở thẻ Thành viên Herbalife thuộc nhánh của bạn (Bảo vệ theo Cây Bảo Trợ).'
      : `SĐT này đã mở thẻ Thành viên Herbalife thuộc nhánh của ${ownerLabel} — không mở khóa cho nhánh khác.`;
  }
  if (tier === 'hot_active') {
    return isMine
      ? 'Khách Thị trường Nóng thuộc quyền chăm sóc dài hạn của bạn.'
      : `SĐT này thuộc Thị trường Nóng (Gia đình/Bạn thân) đang được ${ownerLabel} giữ quyền chăm sóc.`;
  }
  if (tier === 'converted_90d') {
    return isMine
      ? `Khách lẻ đã mua của bạn (còn ${daysLeft} ngày chu kỳ tái tiêu dùng).`
      : `SĐT này là khách đã mua đang trong chu kỳ chăm sóc 90 ngày của ${ownerLabel} (còn ${daysLeft} ngày).`;
  }
  return isMine
    ? `Khách này đang thuộc quyền chăm sóc của bạn (còn ${daysLeft} ngày).`
    : `SĐT này đang được thành viên ${ownerLabel} giữ quyền chăm sóc (còn ${daysLeft} ngày).`;
}
