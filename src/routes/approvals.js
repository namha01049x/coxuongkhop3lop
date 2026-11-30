import { sha256Hex } from '../lib/crypto.js';
import { isInSubtree, isLeaderOrAdmin, jsonResponse, requireAuth } from '../lib/http.js';
import { relinkDownlines } from '../lib/tree.js';

/**
 * Lấy danh sách chờ duyệt đúng phạm vi:
 * - Người bảo trợ thấy tuyến dưới pending_sponsor của chính mình
 * - Leader thấy hồ sơ pending_leader nằm trong tree_path của mình (nhánh đổ xuống)
 */
export async function handleListApprovals(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  // 1. Hồ sơ chờ Người bảo trợ duyệt Lớp 1
  const { results: tier1 } = await env.DB.prepare(
    `SELECT m.id, m.full_name, m.phone, m.email, m.member_code, m.sponsor_code, m.tree_path, m.status, m.created_at,
            s.sponsor_code AS seed_sponsor_code, s.discount_tier AS seed_tier
     FROM members m
     LEFT JOIN member_directory_seed s ON s.member_code = m.member_code
     WHERE m.sponsor_code = ? AND m.status = 'pending_sponsor'
     ORDER BY m.created_at DESC`
  )
    .bind(user.member_code)
    .all();

  let tier2 = [];
  if (isLeaderOrAdmin(user)) {
    const { results } = await env.DB.prepare(
      `SELECT m.id, m.full_name, m.phone, m.email, m.member_code, m.sponsor_code, m.sponsor_name, m.tree_path, m.status, m.created_at,
              s.sponsor_code AS seed_sponsor_code, s.discount_tier AS seed_tier
       FROM members m
       LEFT JOIN member_directory_seed s ON s.member_code = m.member_code
       WHERE m.status = 'pending_leader' AND (m.tree_path LIKE ? OR ? = 'super_admin')
       ORDER BY m.created_at DESC`
    )
      .bind(`${user.tree_path}%`, user.role)
      .all();
    tier2 = results || [];
  }

  const annotate = (row) => {
    let bizworks_match = 'yellow_new';
    if (row.seed_sponsor_code) {
      bizworks_match = row.seed_sponsor_code === row.sponsor_code ? 'green_exact' : 'red_mismatch';
    }
    return { ...row, bizworks_match };
  };

  return jsonResponse({
    ok: true,
    tier1_pending: (tier1 || []).map(annotate),
    tier2_pending: tier2.map(annotate),
  });
}

/**
 * Duyệt hoặc Từ chối thành viên (Lớp 1 hoặc Lớp 2).
 */
export async function handleApprovalAction(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const targetId = Number(body.member_id);
  const action = body.action === 'reject' ? 'rejected' : 'approved';
  const note = String(body.note || '').trim();
  const forceMismatch = Boolean(body.force_mismatch);

  if (!targetId) return jsonResponse({ error: 'Thiếu member_id cần duyệt.' }, 400);

  const target = await env.DB.prepare('SELECT * FROM members WHERE id = ?').bind(targetId).first();
  if (!target) return jsonResponse({ error: 'Không tìm thấy hồ sơ thành viên.' }, 404);

  // Kiểm tra quyền Lớp 1 vs Lớp 2
  if (target.status === 'pending_sponsor') {
    if (target.sponsor_code !== user.member_code && user.role !== 'super_admin') {
      return jsonResponse({ error: 'Chỉ người bảo trợ trực tiếp mới được duyệt lớp 1.' }, 403);
    }
    const nextStatus = action === 'approved' ? 'pending_leader' : 'rejected';
    await env.DB.prepare(`UPDATE members SET status = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(nextStatus, target.id)
      .run();
    await env.DB.prepare(
      'INSERT INTO approval_logs (member_id, tier, approver_id, action, note) VALUES (?, 1, ?, ?, ?)'
    )
      .bind(target.id, user.id, action, note)
      .run();

    if (nextStatus === 'pending_leader') {
      const leaders = await env.DB.prepare(
        "SELECT id, tree_path, role FROM members WHERE role IN ('leader', 'super_admin') AND status = 'active'"
      ).all();
      for (const ld of leaders.results || []) {
        if (isInSubtree(ld.tree_path, target.tree_path) || ld.role === 'super_admin') {
          await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
            .bind(
              ld.id,
              'approval',
              `Chờ Leader duyệt Lớp 2: ${target.full_name} (${target.member_code})`,
              `Bảo trợ ${user.full_name} đã duyệt lớp 1. Vui lòng xác nhận lớp 2.`
            )
            .run();
        }
      }
    }

    return jsonResponse({ ok: true, status: nextStatus, message: action === 'approved' ? 'Đã duyệt lớp 1, chuyển lên Leader.' : 'Đã từ chối hồ sơ.' });
  }

  if (target.status === 'pending_leader') {
    if (!isLeaderOrAdmin(user)) {
      return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới được duyệt lớp 2.' }, 403);
    }
    if (user.role !== 'super_admin' && !isInSubtree(user.tree_path, target.tree_path)) {
      return jsonResponse({ error: 'Bạn chỉ được duyệt thành viên thuộc nhánh từ mình đổ xuống.' }, 403);
    }

    const seed = await env.DB.prepare('SELECT sponsor_code FROM member_directory_seed WHERE member_code = ?')
      .bind(target.member_code)
      .first();
    if (action === 'approved' && seed && seed.sponsor_code !== target.sponsor_code && !forceMismatch) {
      return jsonResponse(
        { error: 'Cảnh báo lệch mã bảo trợ so với cây gốc BizWorks. Vui lòng xác nhận kỹ trước khi duyệt!' },
        409
      );
    }

    const nextStatus = action === 'approved' ? 'active' : 'rejected';
    await env.DB.prepare(`UPDATE members SET status = ?, updated_at = datetime('now') WHERE id = ?`)
      .bind(nextStatus, target.id)
      .run();
    await env.DB.prepare(
      'INSERT INTO approval_logs (member_id, tier, approver_id, action, note) VALUES (?, 2, ?, ?, ?)'
    )
      .bind(target.id, user.id, action, note)
      .run();
    await env.DB.prepare('INSERT INTO audit_logs (actor_member_id, action, target_type, target_id, meta_json) VALUES (?, ?, ?, ?, ?)')
      .bind(user.id, `tier2_${action}`, 'member', String(target.id), JSON.stringify({ code: target.member_code }))
      .run();

    if (nextStatus === 'active') {
      // S11: Nối lại cây con nếu có tuyến dưới đã đăng ký trước người này
      await relinkDownlines(env.DB, { member_code: target.member_code, tree_path: target.tree_path });
    }

    return jsonResponse({
      ok: true,
      status: nextStatus,
      message: action === 'approved' ? `Đã kích hoạt tài khoản ${target.full_name} (${target.member_code})!` : 'Đã từ chối hồ sơ.',
    });
  }

  return jsonResponse({ error: 'Hồ sơ này không ở trạng thái chờ duyệt.' }, 400);
}

/**
 * Super Admin / Leader cấp mã đặt lại mật khẩu 1 lần (15 phút) cho thành viên trong nhánh (chống quên mật khẩu).
 */
export async function handleIssueResetToken(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới có quyền cấp mã đặt lại mật khẩu.' }, 403);
  }

  const body = await request.json().catch(() => ({}));
  const targetCode = String(body.member_code || '').trim().toUpperCase();
  const target = await env.DB.prepare('SELECT id, full_name, member_code, tree_path FROM members WHERE member_code = ?')
    .bind(targetCode)
    .first();

  if (!target) return jsonResponse({ error: 'Không tìm thấy thành viên.' }, 404);
  if (user.role !== 'super_admin' && !isInSubtree(user.tree_path, target.tree_path)) {
    return jsonResponse({ error: 'Không có quyền thao tác ngoài nhánh của bạn.' }, 403);
  }

  const rawToken = String(Math.floor(100000 + Math.random() * 900000));
  const tokenHash = await sha256Hex(rawToken);
  const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  await env.DB.prepare('UPDATE members SET reset_token_hash = ?, reset_token_expires = ? WHERE id = ?')
    .bind(tokenHash, expires, target.id)
    .run();
  await env.DB.prepare('INSERT INTO audit_logs (actor_member_id, action, target_type, target_id) VALUES (?, ?, ?, ?)')
    .bind(user.id, 'issue_reset_token', 'member', String(target.id))
    .run();

  return jsonResponse({
    ok: true,
    member_code: target.member_code,
    reset_token: rawToken,
    expires_in_minutes: 15,
    zalo_text: `Mã đặt lại mật khẩu 1 lần của ${target.full_name} (${target.member_code}) là: ${rawToken} (hết hạn sau 15 phút).`,
  });
}

/**
 * Chỉ số tổng hợp tuyến dưới một chiều (S1, S2: tuyệt đối KHÔNG trả SĐT khách, mục tiêu tiền hay chat riêng).
 */
export async function handleSubtreeStats(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const { results: downlines } = await env.DB.prepare(
    `SELECT m.id, m.full_name, m.member_code, m.sponsor_code, m.discount_tier, m.role, m.status, m.onboarding_step,
            (SELECT COUNT(*) FROM customers c WHERE c.owner_member_id = m.id) AS customer_count,
            (SELECT COALESCE(SUM(o.pv_total), 0) FROM orders_and_care o WHERE o.owner_member_id = m.id AND o.status = 'approved') AS approved_pv,
            (SELECT COALESCE(SUM(o.quantity), 0) FROM orders_and_care o WHERE o.owner_member_id = m.id AND o.status = 'approved') AS approved_bundles
     FROM members m
     WHERE m.tree_path LIKE ? AND m.id != ? AND m.status = 'active'
     ORDER BY approved_pv DESC, m.full_name ASC`
  )
    .bind(`${user.tree_path}%`, user.id)
    .all();

  return jsonResponse({ ok: true, downlines: downlines || [] });
}
