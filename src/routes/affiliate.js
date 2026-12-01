import { encryptFieldAES, hashPhoneVN, maskPhone, sha256Hex } from '../lib/crypto.js';
import { isInSubtree, isLeaderOrAdmin, jsonResponse, parseCookies, requireAuth, verifyTurnstile } from '../lib/http.js';

const VISITOR_COOKIE = 'cxk_ref_vid';
const LOCK_DAYS = 90;

function addDaysIso(days) {
  return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Tầng 1 Affiliate: Khi khách bấm link `?ref=CODE`, khóa visitor_token trên D1 90 ngày + trả về Zalo cá nhân của thành viên.
 */
export async function handleAffiliateTrack(request, env) {
  const body = await request.json().catch(() => ({}));
  const refCode = String(body.ref || '').trim().toUpperCase();
  const cookies = parseCookies(request.headers.get('Cookie'));
  let visitorToken = String(cookies[VISITOR_COOKIE] || body.visitor_token || '').trim();
  if (!visitorToken) {
    visitorToken = crypto.randomUUID();
  }

  const ip = request.headers.get('CF-Connecting-IP') || '127.0.0.1';
  const ua = request.headers.get('User-Agent') || '';
  const sourceIpHash = await sha256Hex(`ip:${ip}`);
  const softFingerprint = await sha256Hex(`fp:${ip}:${ua.slice(0, 80)}`);

  // Kiểm tra xem visitor_token (hoặc soft_fingerprint trong 24h) đã bị khóa chưa (First-Click Lock 90 ngày)
  let existing = await env.DB.prepare(
    `SELECT a.*, m.member_code, m.full_name AS owner_name, m.zalo_url
     FROM affiliate_attributions a
     JOIN members m ON m.id = a.owner_member_id
     WHERE a.visitor_token = ? AND a.status IN ('locked', 'converted')
     LIMIT 1`
  )
    .bind(visitorToken)
    .first();

  if (!existing) {
    existing = await env.DB.prepare(
      `SELECT a.*, m.member_code, m.full_name AS owner_name, m.zalo_url
       FROM affiliate_attributions a
       JOIN members m ON m.id = a.owner_member_id
       WHERE a.soft_fingerprint = ? AND a.status = 'locked' AND a.created_at >= datetime('now', '-1 day')
       LIMIT 1`
    )
      .bind(softFingerprint)
      .first();
  }

  // Nếu đã có khóa còn hạn 90 ngày -> giữ nguyên chủ cũ (First-Click Wins)
  if (existing && new Date(existing.locked_until).getTime() > Date.now()) {
    return jsonResponse({
      ok: true,
      locked: true,
      owner_code: existing.member_code,
      owner_name: existing.owner_name,
      zalo_url: existing.zalo_url || 'https://zalo.me/0981501865',
      visitor_token: existing.visitor_token,
      locked_until: existing.locked_until,
    });
  }

  // Nếu chưa khóa (hoặc đã hết 90 ngày) và có refCode hợp lệ -> tạo khóa mới 90 ngày
  if (!refCode) {
    return jsonResponse({ ok: true, locked: false, owner_code: 'SYSTEM_POOL', zalo_url: 'https://zalo.me/0981501865' });
  }

  const owner = await env.DB.prepare(
    "SELECT id, full_name, member_code, zalo_url FROM members WHERE member_code = ? AND status = 'active'"
  )
    .bind(refCode)
    .first();

  if (!owner) {
    return jsonResponse({ ok: true, locked: false, owner_code: 'SYSTEM_POOL', zalo_url: 'https://zalo.me/0981501865' });
  }

  const lockedUntil = addDaysIso(LOCK_DAYS);
  await env.DB.prepare(
    `INSERT INTO affiliate_attributions (visitor_token, soft_fingerprint, owner_member_id, source_ip_hash, locked_until, status)
     VALUES (?, ?, ?, ?, ?, 'locked')
     ON CONFLICT(visitor_token) DO UPDATE SET
       owner_member_id = excluded.owner_member_id,
       locked_until = excluded.locked_until,
       status = 'locked'`
  )
    .bind(visitorToken, softFingerprint, owner.id, sourceIpHash, lockedUntil)
    .run();

  const isHttps = new URL(request.url).protocol === 'https:';
  const cookie = `${VISITOR_COOKIE}=${encodeURIComponent(visitorToken)}; HttpOnly; Path=/; Max-Age=${60 * 60 * 24 * 90}; SameSite=Lax${isHttps ? '; Secure' : ''}`;

  return jsonResponse(
    {
      ok: true,
      locked: true,
      owner_code: owner.member_code,
      owner_name: owner.full_name,
      zalo_url: owner.zalo_url || 'https://zalo.me/0981501865',
      visitor_token: visitorToken,
      locked_until: lockedUntil,
    },
    200,
    { 'Set-Cookie': cookie }
  );
}

/**
 * Tầng 2 Affiliate: Khi khách để lại SĐT trên form công khai -> nâng cấp khóa cứng theo phone_hash (90 ngày)
 * + chống Self-Claim Abuse (> 3 SĐT/IP/ngày) + tự tạo hồ sơ khách online_affiliate.
 */
export async function handlePublicLeadCapture(request, env) {
  const body = await request.json().catch(() => ({}));
  const name = String(body.name || '').trim();
  const phone = String(body.phone || '').trim();
  const issue = String(body.issue || '').trim();
  const refCode = String(body.ref || '').trim().toUpperCase();

  if (!name || !phone) {
    return jsonResponse({ error: 'Vui lòng nhập tên và số điện thoại/Zalo.' }, 400);
  }
  if (!(await verifyTurnstile(request, env, body.cf_turnstile_response))) {
    return jsonResponse({ error: 'Xác thực chống bot Turnstile không hợp lệ.' }, 400);
  }

  const phoneHash = await hashPhoneVN(phone);
  if (!phoneHash) return jsonResponse({ error: 'Số điện thoại không hợp lệ.' }, 400);

  const ip = request.headers.get('CF-Connecting-IP') || '127.0.0.1';
  const sourceIpHash = await sha256Hex(`ip:${ip}`);

  // Chống Self-Claim Abuse: kiểm tra 1 IP gửi > 3 SĐT khác nhau/ngày
  const ipCountRow = await env.DB.prepare(
    `SELECT COUNT(DISTINCT phone_hash) AS cnt FROM affiliate_attributions
     WHERE source_ip_hash = ? AND phone_hash != '' AND created_at >= datetime('now', '-1 day')`
  )
    .bind(sourceIpHash)
    .first();
  const abuseFlag = (ipCountRow?.cnt || 0) >= 3;

  // Kiểm tra phone_hash đã bị khóa bởi ai chưa (trong 90 ngày hoặc đã converted 180 ngày)
  const existingPhone = await env.DB.prepare(
    `SELECT a.*, m.member_code, m.full_name AS owner_name, m.zalo_url
     FROM affiliate_attributions a
     JOIN members m ON m.id = a.owner_member_id
     WHERE a.phone_hash = ? AND a.status IN ('locked', 'converted')
     ORDER BY a.created_at DESC LIMIT 1`
  )
    .bind(phoneHash)
    .first();

  if (existingPhone && new Date(existingPhone.locked_until).getTime() > Date.now()) {
    return jsonResponse({
      ok: true,
      owner_code: existingPhone.member_code,
      owner_name: existingPhone.owner_name,
      zalo_url: existingPhone.zalo_url || 'https://zalo.me/0981501865',
      already_attributed: true,
    });
  }

  // Xác định chủ sở hữu từ cookie visitor_token hoặc refCode
  const cookies = parseCookies(request.headers.get('Cookie'));
  const visitorToken = String(cookies[VISITOR_COOKIE] || body.visitor_token || crypto.randomUUID()).trim();
  let owner = null;

  const byVisitor = await env.DB.prepare(
    `SELECT m.id, m.member_code, m.full_name, m.zalo_url, a.locked_until
     FROM affiliate_attributions a
     JOIN members m ON m.id = a.owner_member_id
     WHERE a.visitor_token = ? AND a.status = 'locked' LIMIT 1`
  )
    .bind(visitorToken)
    .first();

  if (byVisitor && new Date(byVisitor.locked_until).getTime() > Date.now()) {
    owner = byVisitor;
  } else if (refCode) {
    owner = await env.DB.prepare(
      "SELECT id, member_code, full_name, zalo_url FROM members WHERE member_code = ? AND status = 'active'"
    )
      .bind(refCode)
      .first();
  }

  if (!owner) {
    owner = await env.DB.prepare("SELECT id, member_code, full_name, zalo_url FROM members WHERE role = 'super_admin' LIMIT 1").first();
  }

  const masked = maskPhone(phone);
  const lockedUntil = addDaysIso(LOCK_DAYS);

  if (owner) {
    await env.DB.prepare(
      `INSERT INTO affiliate_attributions (visitor_token, phone_hash, phone_masked, owner_member_id, source_ip_hash, locked_until, status)
       VALUES (?, ?, ?, ?, ?, ?, 'locked')
       ON CONFLICT(visitor_token) DO UPDATE SET
         phone_hash = excluded.phone_hash,
         phone_masked = excluded.phone_masked,
         source_ip_hash = excluded.source_ip_hash,
         locked_until = excluded.locked_until`
    )
      .bind(visitorToken, phoneHash, masked, owner.id, sourceIpHash, lockedUntil)
      .run();

    // Tạo hồ sơ khách hàng gắn nhãn online_affiliate nếu chưa tồn tại cho chủ này
    const dupCust = await env.DB.prepare('SELECT id FROM customers WHERE owner_member_id = ? AND phone_hash = ?')
      .bind(owner.id, phoneHash)
      .first();
    if (!dupCust) {
      const encKey = env.DATA_ENCRYPTION_KEY || env.SESSION_SECRET || 'dev-local-aes-key-2026';
      const phoneEncrypted = await encryptFieldAES(phone, encKey);
      await env.DB.prepare(
        `INSERT INTO customers (owner_member_id, name, phone_hash, phone_masked, phone_encrypted, market_source, source_detail, joint_issue, stage)
         VALUES (?, ?, ?, ?, ?, 'online_affiliate', ?, ?, 'lead')`
      )
        .bind(owner.id, name, phoneHash, masked, phoneEncrypted, `Link ?ref=${owner.member_code}`, issue)
        .run();

      await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
        .bind(
          owner.id,
          'care_reminder',
          `Khách mới từ link Affiliate: ${name} (${masked})`,
          `Khách hàng ${name} vừa điền form qua link của bạn và đã được khóa 90 ngày trong mục "Khách hàng của tôi".`
        )
        .run();
    }

    if (abuseFlag) {
      const admin = await env.DB.prepare("SELECT id FROM members WHERE role = 'super_admin' LIMIT 1").first();
      if (admin) {
        await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
          .bind(
            admin.id,
            'abuse_flag',
            `Cảnh báo nghi vấn tự điền form (${owner.member_code})`,
            `Phát hiện 1 IP gửi quá 3 SĐT khác nhau trong 24h qua link của ${owner.full_name} (${owner.member_code}).`
          )
          .run();
      }
    }
  }

  return jsonResponse({
    ok: true,
    owner_code: owner?.member_code || 'SYSTEM_POOL',
    zalo_url: owner?.zalo_url || 'https://zalo.me/0981501865',
    locked_until: lockedUntil,
  });
}

/**
 * Công cụ "Tra cứu trùng SĐT khách" cho thành viên kiểm tra trước khi chăm (chỉ báo trạng thái & người giữ, không lộ thông tin nhạy cảm).
 */
export async function handleCheckPhoneAttribution(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const rawPhone = url.searchParams.get('phone') || '';
  const phoneHash = await hashPhoneVN(rawPhone);
  if (!phoneHash) return jsonResponse({ error: 'Vui lòng nhập số điện thoại hợp lệ.' }, 400);

  const row = await env.DB.prepare(
    `SELECT a.status, a.locked_until, m.id AS owner_id, m.full_name AS owner_name, m.member_code AS owner_code
     FROM affiliate_attributions a
     JOIN members m ON m.id = a.owner_member_id
     WHERE a.phone_hash = ? AND a.status IN ('locked', 'converted')
     ORDER BY a.created_at DESC LIMIT 1`
  )
    .bind(phoneHash)
    .first();

  if (!row || new Date(row.locked_until).getTime() <= Date.now()) {
    return jsonResponse({ ok: true, available: true, message: 'SĐT này hiện chưa bị ai khóa — bạn có thể nhận chăm sóc!' });
  }

  const daysLeft = Math.max(0, Math.ceil((new Date(row.locked_until).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
  return jsonResponse({
    ok: true,
    available: row.owner_id === user.id,
    is_mine: row.owner_id === user.id,
    status: row.status,
    days_left: daysLeft,
    owner_name: row.owner_name,
    owner_code: row.owner_code,
    message:
      row.owner_id === user.id
        ? `Khách này đang thuộc quyền chăm sóc của bạn (còn ${daysLeft} ngày).`
        : `SĐT này đang được thành viên ${row.owner_name} (${row.owner_code}) giữ quyền chăm sóc (còn ${daysLeft} ngày).`,
  });
}

/**
 * Gia hạn chăm dở Ngày 83-89 (+30 ngày, tối đa 120 ngày tổng).
 */
export async function handleRequestAffiliateExtension(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const phoneHash = body.phone_hash || (body.phone ? await hashPhoneVN(body.phone) : '');
  const proofUrl = String(body.proof_url || '').trim();
  if (!phoneHash) return jsonResponse({ error: 'Thiếu thông tin khách cần gia hạn.' }, 400);

  const row = await env.DB.prepare(
    "SELECT id, locked_until, extension_count FROM affiliate_attributions WHERE owner_member_id = ? AND phone_hash = ? AND status = 'locked'"
  )
    .bind(user.id, phoneHash)
    .first();
  if (!row) return jsonResponse({ error: 'Không tìm thấy hồ sơ đang khóa của bạn.' }, 404);
  if (Number(row.extension_count || 0) >= 1) {
    return jsonResponse({ error: 'Hồ sơ này đã hết lượt gia hạn (tối đa 1 lần +30 ngày).' }, 400);
  }

  const daysLeft = Math.ceil((new Date(row.locked_until).getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (daysLeft > 7 || daysLeft < 0) {
    return jsonResponse({ error: 'Chỉ được xin gia hạn trong khoảng Ngày 83–89 (khi còn <= 7 ngày).' }, 400);
  }

  await env.DB.prepare(
    'UPDATE affiliate_attributions SET extension_requested = 1, extension_proof_url = ? WHERE id = ?'
  )
    .bind(proofUrl, row.id)
    .run();

  return jsonResponse({ ok: true, attribution_id: row.id, message: 'Đã gửi yêu cầu gia hạn +30 ngày chờ Leader duyệt.' });
}

/**
 * Leader duyệt gia hạn +30 ngày (tổng không quá 120 ngày kể từ created_at).
 */
export async function handleApproveAffiliateExtension(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới được duyệt gia hạn.' }, 403);
  }

  const body = await request.json().catch(() => ({}));
  const attrId = Number(body.attribution_id || 0);
  const action = body.action === 'reject' ? 'reject' : 'approve';
  if (!attrId) return jsonResponse({ error: 'Thiếu attribution_id.' }, 400);

  const row = await env.DB.prepare(
    `SELECT a.*, m.tree_path FROM affiliate_attributions a JOIN members m ON m.id = a.owner_member_id WHERE a.id = ?`
  )
    .bind(attrId)
    .first();
  if (!row) return jsonResponse({ error: 'Không tìm thấy yêu cầu gia hạn.' }, 404);
  if (user.role !== 'super_admin' && !isInSubtree(user.tree_path, row.tree_path)) {
    return jsonResponse({ error: 'Chỉ được duyệt gia hạn cho nhánh dưới của bạn.' }, 403);
  }

  if (action === 'reject') {
    await env.DB.prepare('UPDATE affiliate_attributions SET extension_requested = 0 WHERE id = ?').bind(row.id).run();
    return jsonResponse({ ok: true, status: 'rejected' });
  }

  const maxCapMs = new Date(row.created_at).getTime() + 120 * 24 * 60 * 60 * 1000;
  const plus30Ms = new Date(row.locked_until).getTime() + 30 * 24 * 60 * 60 * 1000;
  const newLockedUntil = new Date(Math.min(maxCapMs, plus30Ms)).toISOString();

  await env.DB.prepare(
    'UPDATE affiliate_attributions SET locked_until = ?, extension_requested = 0, extension_count = extension_count + 1 WHERE id = ?'
  )
    .bind(newLockedUntil, row.id)
    .run();

  return jsonResponse({ ok: true, status: 'approved', locked_until: newLockedUntil });
}
