import { decryptFieldAES, encryptFieldAES, hashPhoneVN, maskPhone } from '../lib/crypto.js';
import { jsonResponse, requireAuth } from '../lib/http.js';

/**
 * Danh sách khách hàng của chính user đang đăng nhập (S1: Cô lập tuyệt đối theo owner_member_id).
 */
export async function handleListCustomers(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const market = url.searchParams.get('market_source') || '';

  let query = `
    SELECT c.id, c.name, c.phone_masked, c.market_source, c.source_detail, c.joint_issue,
           c.lead_temp, c.tone_segment, c.stage, c.next_care_date, c.created_at,
           a.locked_until, a.status AS lock_status
    FROM customers c
    LEFT JOIN affiliate_attributions a
      ON a.phone_hash = c.phone_hash AND a.owner_member_id = c.owner_member_id
    WHERE c.owner_member_id = ?
  `;
  const params = [user.id];

  if (['hot', 'warm', 'cold_offline', 'online_affiliate'].includes(market)) {
    query += ' AND c.market_source = ?';
    params.push(market);
  }
  query += ' ORDER BY c.updated_at DESC, c.id DESC';

  const { results } = await env.DB.prepare(query).bind(...params).all();
  const now = Date.now();
  const customers = (results || []).map((c) => {
    let days_left = null;
    if (c.locked_until && c.lock_status === 'locked') {
      days_left = Math.max(0, Math.ceil((new Date(c.locked_until).getTime() - now) / (1000 * 60 * 60 * 24)));
    }
    return { ...c, days_left };
  });

  // Đếm tổng theo 4 thị trường để hiện huy hiệu lọc nhanh
  const { results: counts } = await env.DB.prepare(
    'SELECT market_source, COUNT(*) AS cnt FROM customers WHERE owner_member_id = ? GROUP BY market_source'
  )
    .bind(user.id)
    .all();

  return jsonResponse({ ok: true, customers, market_counts: counts || [] });
}

/**
 * Thêm khách hàng mới (tự động mã hóa AES-GCM SĐT gốc + ghi chú bệnh nền theo S13).
 */
export async function handleCreateCustomer(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const phone = String(body.phone || '').trim();
  const marketSource = ['hot', 'warm', 'cold_offline', 'online_affiliate'].includes(body.market_source)
    ? body.market_source
    : 'warm';
  const jointIssue = String(body.joint_issue || '').trim();
  const healthNotes = String(body.health_notes || '').trim();
  const isPreLaunchClaim = body.is_pre_launch_claim ? 1 : 0;

  if (!name || !phone) {
    return jsonResponse({ error: 'Vui lòng nhập tên và SĐT khách hàng.' }, 400);
  }

  const phoneHash = await hashPhoneVN(phone);
  if (!phoneHash) return jsonResponse({ error: 'Số điện thoại không hợp lệ.' }, 400);

  // Kiểm tra SĐT có đang bị thành viên khác khóa 90 ngày không
  const lockedByOther = await env.DB.prepare(
    `SELECT a.owner_member_id, a.locked_until, m.full_name, m.member_code
     FROM affiliate_attributions a
     JOIN members m ON m.id = a.owner_member_id
     WHERE a.phone_hash = ? AND a.status IN ('locked', 'converted') AND a.owner_member_id != ?
     ORDER BY a.created_at DESC LIMIT 1`
  )
    .bind(phoneHash, user.id)
    .first();

  if (lockedByOther && new Date(lockedByOther.locked_until).getTime() > Date.now() && !isPreLaunchClaim) {
    return jsonResponse(
      { error: `SĐT này đang được ${lockedByOther.full_name} (${lockedByOther.member_code}) giữ quyền chăm sóc.` },
      409
    );
  }

  const encKey = env.DATA_ENCRYPTION_KEY || env.SESSION_SECRET || 'dev-local-aes-key-2026';
  const phoneEncrypted = await encryptFieldAES(phone, encKey);
  const notesEncrypted = healthNotes ? await encryptFieldAES(healthNotes, encKey) : '';
  const masked = maskPhone(phone);
  const claimStatus = lockedByOther && isPreLaunchClaim ? 'pending_leader' : 'approved';

  const res = await env.DB.prepare(
    `INSERT INTO customers (owner_member_id, name, phone_hash, phone_masked, phone_encrypted, market_source, joint_issue, health_notes, is_pre_launch_claim, claim_status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(user.id, name, phoneHash, masked, phoneEncrypted, marketSource, jointIssue, notesEncrypted, isPreLaunchClaim, claimStatus)
    .run();

  if (!lockedByOther) {
    const lockedUntil = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString();
    await env.DB.prepare(
      `INSERT INTO affiliate_attributions (visitor_token, phone_hash, phone_masked, owner_member_id, locked_until, status)
       VALUES (?, ?, ?, ?, ?, 'locked')`
    )
      .bind(crypto.randomUUID(), phoneHash, masked, user.id, lockedUntil)
      .run();
  }

  return jsonResponse({ ok: true, id: res.meta.last_row_id, claim_status: claimStatus }, 201);
}

/**
 * Mở mắt xem SĐT gốc (chỉ chủ sở hữu owner_member_id mới được giải mã AES-GCM + ghi audit_logs theo S5/S13).
 */
export async function handleRevealCustomerPhone(request, env, customerId) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const cust = await env.DB.prepare('SELECT id, phone_encrypted, health_notes FROM customers WHERE id = ? AND owner_member_id = ?')
    .bind(customerId, user.id)
    .first();
  if (!cust) return jsonResponse({ error: 'Không tìm thấy hồ sơ khách hàng.' }, 404);

  const encKey = env.DATA_ENCRYPTION_KEY || env.SESSION_SECRET || 'dev-local-aes-key-2026';
  const phone = cust.phone_encrypted ? await decryptFieldAES(cust.phone_encrypted, encKey) : '';
  const health_notes = cust.health_notes ? await decryptFieldAES(cust.health_notes, encKey) : '';

  await env.DB.prepare('INSERT INTO audit_logs (actor_member_id, action, target_type, target_id) VALUES (?, ?, ?, ?)')
    .bind(user.id, 'reveal_customer_phone', 'customer', String(cust.id))
    .run();

  return jsonResponse({ ok: true, phone, health_notes });
}

export async function handleListNotifications(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const { results } = await env.DB.prepare(
    'SELECT id, type, title, body, is_read, created_at FROM notifications WHERE member_id = ? ORDER BY created_at DESC LIMIT 30'
  )
    .bind(user.id)
    .all();

  const unread = (results || []).filter((n) => !n.is_read).length;
  return jsonResponse({ ok: true, unread, notifications: results || [] });
}

export async function handleMarkNotificationsRead(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  await env.DB.prepare('UPDATE notifications SET is_read = 1 WHERE member_id = ?').bind(user.id).run();
  return jsonResponse({ ok: true });
}
