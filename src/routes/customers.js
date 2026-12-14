import { decryptFieldAES, encryptFieldAES, hashPhoneVN, maskPhone } from '../lib/crypto.js';
import { jsonResponse, requireAuth } from '../lib/http.js';
import {
  CARE_ACTIVITY_WINDOW_DAYS,
  EXTENSION_DAYS,
  EXTENSION_WINDOW_DAYS,
  MAX_HOT_CONTACTS,
  PERPETUAL_LOCK_UNTIL,
  STANDARD_LOCK_DAYS,
  computeDaysLeft,
  formatLockConflictMessage,
  isLockEffective,
} from '../lib/phone-lock.js';

const DAY_MS = 24 * 60 * 60 * 1000;

const DELETE_WINDOW_MS = 24 * 60 * 60 * 1000;

function parseSqliteUtcMs(ts) {
  if (!ts) return 0;
  const iso = String(ts).includes('T') ? String(ts) : `${String(ts).replace(' ', 'T')}Z`;
  const ms = new Date(iso).getTime();
  return Number.isFinite(ms) ? ms : 0;
}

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
           c.is_herbalife_member, c.herbalife_member_code,
           a.locked_until, a.status AS lock_status, a.lock_tier, a.extension_count, a.last_care_at
    FROM customers c
    LEFT JOIN affiliate_attributions a
      ON a.id = (
        SELECT id FROM affiliate_attributions a2
        WHERE a2.phone_hash = c.phone_hash AND a2.owner_member_id = c.owner_member_id
        ORDER BY a2.id DESC LIMIT 1
      )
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
    const days_left = computeDaysLeft(c, now);
    const lockTier = c.lock_tier || (c.market_source === 'hot' ? 'hot_active' : 'standard_90d');
    const can_extend_30d =
      lockTier === 'standard_90d' &&
      c.lock_status === 'locked' &&
      Number(c.extension_count || 0) === 0 &&
      days_left !== null &&
      days_left > 0 &&
      days_left <= EXTENSION_WINDOW_DAYS;
    const createdMs = parseSqliteUtcMs(c.created_at);
    const can_delete_24h = createdMs > 0 && now - createdMs <= DELETE_WINDOW_MS && c.stage !== 'converted';
    return { ...c, lock_tier: lockTier, days_left, can_extend_30d, can_delete_24h };
  });

  const { results: counts } = await env.DB.prepare(
    'SELECT market_source, COUNT(*) AS cnt FROM customers WHERE owner_member_id = ? GROUP BY market_source'
  )
    .bind(user.id)
    .all();

  return jsonResponse({ ok: true, customers, market_counts: counts || [] });
}

/**
 * Thêm khách hàng mới theo Bộ Luật 4 Tầng Bảo Vệ SĐT (mã hóa AES-GCM theo S13).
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
  const herbalifeCode = String(body.herbalife_member_code || '').trim().toUpperCase();
  const isHerbalifeMember = body.is_herbalife_member || herbalifeCode ? 1 : 0;

  if (!name || !phone) {
    return jsonResponse({ error: 'Vui lòng nhập tên và SĐT khách hàng.' }, 400);
  }

  if (marketSource === 'hot') {
    const hotCountRow = await env.DB.prepare(
      "SELECT COUNT(*) AS cnt FROM customers WHERE owner_member_id = ? AND market_source = 'hot'"
    )
      .bind(user.id)
      .first();
    if (Number(hotCountRow?.cnt || 0) >= MAX_HOT_CONTACTS) {
      return jsonResponse(
        { error: `Mỗi thành viên chỉ được giữ tối đa ${MAX_HOT_CONTACTS} khách Thị trường Nóng (Gia đình/Bạn thân).` },
        400
      );
    }
  }

  const phoneHash = await hashPhoneVN(phone);
  if (!phoneHash) return jsonResponse({ error: 'Số điện thoại không hợp lệ.' }, 400);

  const lockedByOther = await env.DB.prepare(
    `SELECT a.owner_member_id, a.locked_until, a.status, a.lock_tier,
            m.full_name, m.member_code, m.status AS owner_status
     FROM affiliate_attributions a
     JOIN members m ON m.id = a.owner_member_id
     WHERE a.phone_hash = ? AND a.status IN ('locked', 'converted') AND a.owner_member_id != ?
     ORDER BY a.id DESC LIMIT 1`
  )
    .bind(phoneHash, user.id)
    .first();

  if (lockedByOther && isLockEffective(lockedByOther, lockedByOther.owner_status) && !isPreLaunchClaim) {
    return jsonResponse({ error: formatLockConflictMessage(lockedByOther, false) }, 409);
  }

  const encKey = env.DATA_ENCRYPTION_KEY || env.SESSION_SECRET || 'dev-local-aes-key-2026';
  const phoneEncrypted = await encryptFieldAES(phone, encKey);
  const notesEncrypted = healthNotes ? await encryptFieldAES(healthNotes, encKey) : '';
  const masked = maskPhone(phone);
  const claimStatus = lockedByOther && isPreLaunchClaim ? 'pending_leader' : 'approved';
  const stage = isHerbalifeMember ? 'converted' : 'lead';

  const res = await env.DB.prepare(
    `INSERT INTO customers (owner_member_id, name, phone_hash, phone_masked, phone_encrypted, market_source, joint_issue, health_notes, stage, is_pre_launch_claim, claim_status, is_herbalife_member, herbalife_member_code)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  )
    .bind(
      user.id,
      name,
      phoneHash,
      masked,
      phoneEncrypted,
      marketSource,
      jointIssue,
      notesEncrypted,
      stage,
      isPreLaunchClaim,
      claimStatus,
      isHerbalifeMember,
      herbalifeCode
    )
    .run();

  if (!lockedByOther || !isLockEffective(lockedByOther, lockedByOther.owner_status)) {
    let lockTier = 'standard_90d';
    let lockStatus = 'locked';
    let lockedUntil = new Date(Date.now() + STANDARD_LOCK_DAYS * DAY_MS).toISOString();

    if (isHerbalifeMember) {
      lockTier = 'herbalife_member';
      lockStatus = 'converted';
      lockedUntil = PERPETUAL_LOCK_UNTIL;
    } else if (marketSource === 'hot') {
      lockTier = 'hot_active';
      lockStatus = 'locked';
      lockedUntil = PERPETUAL_LOCK_UNTIL;
    }

    await env.DB.prepare(
      `INSERT INTO affiliate_attributions (visitor_token, phone_hash, phone_masked, owner_member_id, locked_until, status, lock_tier)
       VALUES (?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(crypto.randomUUID(), phoneHash, masked, user.id, lockedUntil, lockStatus, lockTier)
      .run();
  }

  return jsonResponse({ ok: true, id: res.meta.last_row_id, claim_status: claimStatus }, 201);
}

/**
 * Gia hạn 1 lần duy nhất +30 ngày cho khách Ấm/Lạnh/Online (còn <= 15 ngày & có chăm sóc thật trong 30 ngày gần nhất).
 */
export async function handleExtendCustomer30d(request, env, customerId) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const cust = await env.DB.prepare(
    'SELECT id, phone_hash, market_source, is_herbalife_member FROM customers WHERE id = ? AND owner_member_id = ?'
  )
    .bind(customerId, user.id)
    .first();
  if (!cust) return jsonResponse({ error: 'Không tìm thấy hồ sơ khách hàng.' }, 404);

  const attr = await env.DB.prepare(
    `SELECT * FROM affiliate_attributions
     WHERE owner_member_id = ? AND phone_hash = ? AND status = 'locked'
     ORDER BY id DESC LIMIT 1`
  )
    .bind(user.id, cust.phone_hash)
    .first();
  if (!attr) return jsonResponse({ error: 'Hồ sơ này hiện không ở trạng thái khóa có thời hạn.' }, 400);

  if (attr.lock_tier !== 'standard_90d') {
    return jsonResponse({ error: 'Chỉ áp dụng gia hạn +30 ngày cho khách Ấm / Lạnh / Online chưa mua.' }, 400);
  }
  if (Number(attr.extension_count || 0) >= 1) {
    return jsonResponse({ error: 'Khách hàng này đã sử dụng hết 1 lần gia hạn (+30 ngày) duy nhất.' }, 400);
  }

  const nowMs = Date.now();
  const daysLeft = computeDaysLeft(attr, nowMs);
  if (daysLeft === null || daysLeft <= 0) {
    return jsonResponse({ error: 'Hồ sơ đã hết hạn khóa 90 ngày.' }, 400);
  }
  if (daysLeft > EXTENSION_WINDOW_DAYS) {
    return jsonResponse(
      { error: `Chỉ được gia hạn +30 ngày khi thời hạn còn từ ${EXTENSION_WINDOW_DAYS} ngày trở xuống (hiện còn ${daysLeft} ngày).` },
      400
    );
  }

  const careWindowCutoff = nowMs - CARE_ACTIVITY_WINDOW_DAYS * DAY_MS;
  const recentCareLog = await env.DB.prepare(
    "SELECT id FROM customer_interactions WHERE customer_id = ? AND owner_member_id = ? AND created_at >= datetime('now', '-30 days') LIMIT 1"
  )
    .bind(cust.id, user.id)
    .first();
  const hasRecentCareAt = attr.last_care_at && new Date(attr.last_care_at).getTime() >= careWindowCutoff;

  if (!recentCareLog && !hasRecentCareAt) {
    return jsonResponse(
      { error: 'Cần có tương tác chăm sóc thực tế (Zalo Copilot / Lịch chăm sóc) trong 30 ngày gần nhất mới được gia hạn +30 ngày.' },
      400
    );
  }

  const newUntil = new Date(new Date(attr.locked_until).getTime() + EXTENSION_DAYS * DAY_MS).toISOString();
  await env.DB.prepare(
    'UPDATE affiliate_attributions SET locked_until = ?, extension_count = extension_count + 1, notified_d83 = 0, notified_d87 = 0 WHERE id = ?'
  )
    .bind(newUntil, attr.id)
    .run();

  return jsonResponse({
    ok: true,
    locked_until: newUntil,
    days_left: computeDaysLeft({ ...attr, locked_until: newUntil }, nowMs),
    message: 'Đã gia hạn thành công +30 ngày (lần gia hạn cuối cùng).',
  });
}

/**
 * Đánh dấu khách hàng đã mở thẻ Thành viên Herbalife (Tầng 4: khóa theo Cây Bảo Trợ, không mở cho nhánh ngang).
 */
export async function handleMarkHerbalifeMember(request, env, customerId) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const memberCode = String(body.herbalife_member_code || '').trim().toUpperCase();
  if (memberCode.length < 4) {
    return jsonResponse({ error: 'Vui lòng nhập Mã số Thành viên Herbalife hợp lệ.' }, 400);
  }

  const cust = await env.DB.prepare('SELECT id, phone_hash, phone_masked FROM customers WHERE id = ? AND owner_member_id = ?')
    .bind(customerId, user.id)
    .first();
  if (!cust) return jsonResponse({ error: 'Không tìm thấy hồ sơ khách hàng.' }, 404);

  await env.DB.prepare(
    "UPDATE customers SET is_herbalife_member = 1, herbalife_member_code = ?, stage = 'converted', updated_at = datetime('now') WHERE id = ?"
  )
    .bind(memberCode, cust.id)
    .run();

  const existingAttr = await env.DB.prepare(
    'SELECT id FROM affiliate_attributions WHERE owner_member_id = ? AND phone_hash = ? ORDER BY id DESC LIMIT 1'
  )
    .bind(user.id, cust.phone_hash)
    .first();

  if (existingAttr) {
    await env.DB.prepare(
      "UPDATE affiliate_attributions SET lock_tier = 'herbalife_member', status = 'converted', locked_until = ?, last_care_at = datetime('now') WHERE id = ?"
    )
      .bind(PERPETUAL_LOCK_UNTIL, existingAttr.id)
      .run();
  } else {
    await env.DB.prepare(
      `INSERT INTO affiliate_attributions (visitor_token, phone_hash, phone_masked, owner_member_id, locked_until, status, lock_tier)
       VALUES (?, ?, ?, ?, ?, 'converted', 'herbalife_member')`
    )
      .bind(crypto.randomUUID(), cust.phone_hash, cust.phone_masked, user.id, PERPETUAL_LOCK_UNTIL)
      .run();
  }

  return jsonResponse({ ok: true, herbalife_member_code: memberCode, message: 'Đã gắn thẻ Thành viên Herbalife — bảo vệ theo Cây Bảo Trợ.' });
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

/**
 * Sửa thông tin mềm của khách hàng (Tên, Vấn đề khớp, Ghi chú sức khỏe).
 * Khóa cứng SĐT và Thị trường để không làm sai lệch luật bảo vệ 90 ngày / 4 tầng.
 */
export async function handleUpdateCustomer(request, env, customerId) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const cust = await env.DB.prepare('SELECT id FROM customers WHERE id = ? AND owner_member_id = ?')
    .bind(customerId, user.id)
    .first();
  if (!cust) return jsonResponse({ error: 'Không tìm thấy hồ sơ khách hàng.' }, 404);

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const jointIssue = String(body.joint_issue || '').trim();
  const healthNotes = String(body.health_notes || '').trim();
  if (!name) return jsonResponse({ error: 'Vui lòng nhập tên khách hàng.' }, 400);

  const encKey = env.DATA_ENCRYPTION_KEY || env.SESSION_SECRET || 'dev-local-aes-key-2026';
  const notesEncrypted = healthNotes ? await encryptFieldAES(healthNotes, encKey) : '';

  await env.DB.prepare(
    "UPDATE customers SET name = ?, joint_issue = ?, health_notes = ?, updated_at = datetime('now') WHERE id = ? AND owner_member_id = ?"
  )
    .bind(name, jointIssue, notesEncrypted, cust.id, user.id)
    .run();

  await env.DB.prepare('INSERT INTO audit_logs (actor_member_id, action, target_type, target_id) VALUES (?, ?, ?, ?)')
    .bind(user.id, 'update_customer_info', 'customer', String(cust.id))
    .run();

  return jsonResponse({ ok: true, message: 'Đã cập nhật thông tin khách hàng.' });
}

/**
 * Xóa khách hàng trong vòng 24 giờ kể từ khi tạo (chỉ khi nhập nhầm, chưa chuyển đổi đơn) và nhả khóa SĐT.
 */
export async function handleDeleteCustomer(request, env, customerId) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const cust = await env.DB.prepare(
    'SELECT id, phone_hash, created_at, stage FROM customers WHERE id = ? AND owner_member_id = ?'
  )
    .bind(customerId, user.id)
    .first();
  if (!cust) return jsonResponse({ error: 'Không tìm thấy hồ sơ khách hàng.' }, 404);

  if (cust.stage === 'converted') {
    return jsonResponse({ error: 'Khách hàng đã chuyển đổi mua hàng, không thể xóa.' }, 403);
  }

  const createdMs = parseSqliteUtcMs(cust.created_at);
  if (!createdMs || Date.now() - createdMs > DELETE_WINDOW_MS) {
    return jsonResponse({ error: 'Chỉ được phép xóa khách hàng trong vòng 24 giờ kể từ khi tạo.' }, 403);
  }

  await env.DB.prepare('DELETE FROM customer_interactions WHERE customer_id = ? AND owner_member_id = ?')
    .bind(cust.id, user.id)
    .run();
  await env.DB.prepare("DELETE FROM affiliate_attributions WHERE phone_hash = ? AND owner_member_id = ? AND status = 'locked'")
    .bind(cust.phone_hash, user.id)
    .run();
  await env.DB.prepare('DELETE FROM customers WHERE id = ? AND owner_member_id = ?')
    .bind(cust.id, user.id)
    .run();
  await env.DB.prepare('INSERT INTO audit_logs (actor_member_id, action, target_type, target_id) VALUES (?, ?, ?, ?)')
    .bind(user.id, 'delete_customer_24h', 'customer', String(cust.id))
    .run();

  return jsonResponse({ ok: true, message: 'Đã xóa khách hàng và mở khóa SĐT.' });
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
