import { checkCompliance } from '../lib/compliance.js';
import { isInSubtree, isLeaderOrAdmin, jsonResponse, requireAuth } from '../lib/http.js';

const SEO_KEYWORDS = [
  { keyword: 'chăm sóc khớp gối người lớn tuổi', intent: 'Thông tin & Giải pháp 3 lớp', volume: 'Cao (+38%)' },
  { keyword: 'bổ sung canxi và glucosamine đúng cách', intent: 'So sánh dinh dưỡng', volume: 'Trung bình-Cao (+25%)' },
  { keyword: 'bài tập giãn khớp buổi sáng 5 phút', intent: 'Tặng quà 0đ kéo phễu Zalo', volume: 'Cao (+44%)' },
  { keyword: 'thực đơn dinh dưỡng hỗ trợ xương chắc khỏe', intent: 'GEO / AI Search trích dẫn', volume: 'Tăng trưởng (+52%)' },
];

export async function handleAcademyGenerate(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const keyword = String(body.keyword || SEO_KEYWORDS[0].keyword).trim();
  const format = ['facebook', 'zalo_video', 'blog_geo'].includes(body.format) ? body.format : 'facebook';

  const refUrl = `https://coxuongkhop3lop.namha01049x.workers.dev/?ref=${encodeURIComponent(user.member_code)}`;
  const draft =
    format === 'blog_geo'
      ? `# ${keyword}\n\n## Tóm tắt nhanh (Chuẩn AI Search / GEO)\nChăm sóc cơ xương khớp bền vững cần kết hợp 3 lớp: Khung xương (Canxi sinh học Xtra-Cal), Sụn khớp (Glucosamine Joint Support) và Đạm thực vật nuôi cơ nâng đỡ khớp.\n\n## Lưu ý an toàn\nĐây là thực phẩm bảo vệ sức khỏe bổ sung dinh dưỡng hàng ngày, đồng hành cùng lối sống vận động nhẹ 30–90 ngày.\n\n👉 Nhận bộ tài liệu & lộ trình 5 phút/ngày tại: ${refUrl}`
      : `[Gợi ý bài đăng chuẩn SEO: ${keyword}]\nCô chú/anh chị hay mỏi khớp khi leo cầu thang hoặc trở trời đừng chỉ xử lý ngọn nhé! Hãy chăm đủ 3 lớp: Xương (Xtra-Cal) + Sụn (Joint Support) + Cơ (Đạm F1).\nSản phẩm là thực phẩm bảo vệ sức khỏe bổ sung dinh dưỡng hàng ngày (~50.000đ/ngày), an toàn khi dùng đều đặn.\n📩 Nhắn em ngay hoặc xem cẩm nang miễn phí tại: ${refUrl}`;

  const comp = checkCompliance(draft);
  return jsonResponse({
    ok: true,
    keywords: SEO_KEYWORDS,
    draft,
    compliant: comp.ok,
    violations: comp.violations,
  });
}

/**
 * Radar Leader: Theo dõi tuyến dưới sắp lên cấp, cảnh báo GSV thiếu VP & điểm nghẽn đội nhóm (S1: chỉ nhánh dưới).
 */
export async function handleLeaderRadar(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới xem được Radar Đội Nhóm.' }, 403);
  }

  const monthKey = new Date().toISOString().slice(0, 7);
  const { results: downlines } = await env.DB.prepare(
    `SELECT m.id, m.full_name, m.member_code, m.discount_tier, m.role, m.status,
            COALESCE((SELECT SUM(o.pv_total) FROM orders_and_care o WHERE o.owner_member_id = m.id AND o.month_key = ? AND o.status = 'approved'), 0) AS month_pv,
            COALESCE((SELECT completed_pct FROM onboarding_progress op WHERE op.member_id = m.id), 0) AS onboarding_pct
     FROM members m
     WHERE m.tree_path LIKE ? AND m.id != ? AND m.status = 'active'
     ORDER BY month_pv DESC, m.id ASC`
  )
    .bind(monthKey, `${user.tree_path}%`, user.id)
    .all();

  const promotionWatch = [];
  const vpAlerts = [];
  let zeroOrderCount = 0;
  let lowOnboardingCount = 0;

  for (const d of downlines || []) {
    const pv = Number(d.month_pv || 0);
    if (pv === 0) zeroOrderCount++;
    if (Number(d.onboarding_pct || 0) < 60) lowOnboardingCount++;

    if (d.discount_tier === 25 && pv >= 300) {
      promotionWatch.push({ ...d, next_tier: 35, need_pv: Math.max(0, 500 - pv) });
    } else if (d.discount_tier === 35 && pv >= 600) {
      promotionWatch.push({ ...d, next_tier: 42, need_pv: Math.max(0, 1000 - pv) });
    } else if (d.discount_tier === 42 && pv >= 1500) {
      promotionWatch.push({ ...d, next_tier: 50, need_pv: Math.max(0, 2500 - pv) });
    }

    if (d.discount_tier === 50 && pv < 2500) {
      vpAlerts.push({ ...d, target_vp: 2500, missing_vp: Number((2500 - pv).toFixed(2)) });
    }
  }

  return jsonResponse({
    ok: true,
    month_key: monthKey,
    total_downlines: (downlines || []).length,
    promotion_watch: promotionWatch,
    vp_alerts: vpAlerts,
    bottlenecks: {
      zero_order_members: zeroOrderCount,
      incomplete_onboarding_72h: lowOnboardingCount,
    },
    members: downlines || [],
  });
}

function parseBizworksCsv(csvText) {
  const lines = String(csvText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];
  const rows = [];
  for (let i = 1; i < lines.length; i++) {
    const [member_code, full_name, sponsor_code, discount_tier] = lines[i].split(',').map((s) => (s || '').trim());
    if (member_code) {
      rows.push({
        member_code: member_code.toUpperCase(),
        full_name: full_name || member_code,
        sponsor_code: (sponsor_code || '').toUpperCase(),
        discount_tier: Number(discount_tier || 25),
      });
    }
  }
  return rows;
}

/**
 * Super Admin: Import / cập nhật cây BizWorks (CSV hoặc JSON) & ghi audit_logs.
 */
export async function handleImportBizworks(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (user.role !== 'super_admin') {
    return jsonResponse({ error: 'Chỉ Super Admin (VA01089766) mới được Import cây BizWorks.' }, 403);
  }

  const body = await request.json().catch(() => ({}));
  const rows = Array.isArray(body.rows) ? body.rows : parseBizworksCsv(body.csv);
  if (!rows.length) {
    return jsonResponse({ error: 'Không có dữ liệu BizWorks hợp lệ để import.' }, 400);
  }

  let imported = 0;
  for (const r of rows) {
    const code = String(r.member_code || '').trim().toUpperCase();
    if (!code) continue;
    const tier = [25, 35, 42, 50].includes(Number(r.discount_tier)) ? Number(r.discount_tier) : 25;
    await env.DB.prepare(
      `INSERT INTO member_directory_seed (member_code, full_name, sponsor_code, discount_tier)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(member_code) DO UPDATE SET
         full_name = excluded.full_name,
         sponsor_code = excluded.sponsor_code,
         discount_tier = excluded.discount_tier`
    )
      .bind(code, String(r.full_name || code).trim(), String(r.sponsor_code || '').trim().toUpperCase(), tier)
      .run();

    await env.DB.prepare('UPDATE members SET discount_tier = ? WHERE member_code = ?').bind(tier, code).run();
    imported++;
  }

  await env.DB.prepare(
    "INSERT INTO audit_logs (actor_member_id, action, target_type, target_id, meta_json) VALUES (?, 'import_bizworks', 'member_directory_seed', 'batch', ?)"
  )
    .bind(user.id, JSON.stringify({ imported }))
    .run();

  return jsonResponse({ ok: true, imported });
}

/**
 * Super Admin: Thu hồi quyền Leader tức thì & tăng token_version (S10).
 */
export async function handleRevokeLeader(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (user.role !== 'super_admin') {
    return jsonResponse({ error: 'Chỉ Super Admin mới có quyền thu hồi quyền Leader.' }, 403);
  }

  const body = await request.json().catch(() => ({}));
  const memberId = Number(body.member_id || 0);
  if (!memberId || memberId === user.id) {
    return jsonResponse({ error: 'member_id không hợp lệ.' }, 400);
  }

  await env.DB.prepare(
    "UPDATE members SET role = 'member', token_version = token_version + 1, updated_at = datetime('now') WHERE id = ?"
  )
    .bind(memberId)
    .run();

  await env.DB.prepare(
    "INSERT INTO audit_logs (actor_member_id, action, target_type, target_id, meta_json) VALUES (?, 'revoke_leader', 'member', ?, '{}')"
  )
    .bind(user.id, String(memberId))
    .run();

  return jsonResponse({ ok: true, member_id: memberId, role: 'member' });
}

/**
 * Bàn giao lịch chăm sóc & tệp khách khi thành viên nghỉ > 60 ngày hoặc bị khóa (S5).
 */
export async function handleHandoverCare(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới được bàn giao lịch chăm sóc.' }, 403);
  }

  const body = await request.json().catch(() => ({}));
  const fromId = Number(body.from_member_id || 0);
  const toId = Number(body.to_member_id || 0);
  if (!fromId || !toId || fromId === toId) {
    return jsonResponse({ error: 'Vui lòng chọn thành viên nguồn và thành viên nhận bàn giao hợp lệ.' }, 400);
  }

  const fromM = await env.DB.prepare('SELECT id, tree_path, status, updated_at FROM members WHERE id = ?')
    .bind(fromId)
    .first();
  const toM = await env.DB.prepare('SELECT id, tree_path, status FROM members WHERE id = ?').bind(toId).first();
  if (!fromM || !toM || toM.status !== 'active') {
    return jsonResponse({ error: 'Không tìm thấy hồ sơ hợp lệ để bàn giao.' }, 404);
  }
  if (user.role !== 'super_admin' && (!isInSubtree(user.tree_path, fromM.tree_path) || !isInSubtree(user.tree_path, toM.tree_path))) {
    return jsonResponse({ error: 'Chỉ được bàn giao trong phạm vi nhánh của bạn.' }, 403);
  }

  const inactiveDays = (Date.now() - new Date(fromM.updated_at).getTime()) / (1000 * 60 * 60 * 24);
  if (fromM.status !== 'suspended' && inactiveDays < 60 && !body.force_handover) {
    return jsonResponse({ error: 'Thành viên nguồn chưa nghỉ quá 60 ngày (S5).' }, 400);
  }

  const custRes = await env.DB.prepare('UPDATE customers SET owner_member_id = ? WHERE owner_member_id = ?')
    .bind(toM.id, fromM.id)
    .run();
  await env.DB.prepare("UPDATE affiliate_attributions SET owner_member_id = ? WHERE owner_member_id = ? AND status = 'locked'")
    .bind(toM.id, fromM.id)
    .run();
  await env.DB.prepare('UPDATE orders_and_care SET owner_member_id = ? WHERE owner_member_id = ?')
    .bind(toM.id, fromM.id)
    .run();

  await env.DB.prepare(
    "INSERT INTO audit_logs (actor_member_id, action, target_type, target_id, meta_json) VALUES (?, 'handover_care_60d', 'member', ?, ?)"
  )
    .bind(user.id, String(fromM.id), JSON.stringify({ to_member_id: toM.id, transferred_customers: custRes.meta?.changes || 0 }))
    .run();

  return jsonResponse({ ok: true, transferred_customers: custRes.meta?.changes || 0, to_member_id: toM.id });
}
