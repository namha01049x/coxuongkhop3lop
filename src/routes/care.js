import { isLeaderOrAdmin, jsonResponse, requireAuth } from '../lib/http.js';

const DEFAULT_ONBOARDING_ITEMS = [
  { key: 'h1_profile', label: '0–2h: Hoàn tất hồ sơ & kiểm tra cây tuyến trên' },
  { key: 'h4_link', label: '2–6h: Lấy Link Affiliate 90 ngày & thử mở chế độ Nhanh/Đầy đủ' },
  { key: 'h12_list30', label: '6–24h: Lập danh sách 30 người (Nóng/Ấm/Lạnh) vào Portal' },
  { key: 'h24_scripts', label: '24–48h: Đọc khớp miệng 7 Bước Tư vấn 1-1 & 5 từ chối hay gặp' },
  { key: 'h48_goal', label: '48–72h: Chốt mục tiêu tháng đầu & gửi tin nhắn mở lời cho 5 khách đầu tiên' },
];

export async function handleGetCareSchedule(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const { results: orders } = await env.DB.prepare(
    `SELECT o.id, o.order_code, o.bundle_type, o.pv_total, o.care_steps_json, o.created_at,
            c.id AS customer_id, c.name AS customer_name, c.phone_masked, c.market_source, c.next_care_date
     FROM orders_and_care o
     LEFT JOIN customers c ON c.id = o.customer_id
     WHERE o.owner_member_id = ? AND o.status = 'approved'
     ORDER BY o.id DESC LIMIT 50`
  )
    .bind(user.id)
    .all();

  const items = (orders || []).map((o) => {
    let steps = { d1: false, d3: false, d7: false, d15: false, d25: false };
    try {
      steps = { ...steps, ...JSON.parse(o.care_steps_json || '{}') };
    } catch {
      // ignore malformed JSON
    }
    const daysSince = Math.max(
      0,
      Math.floor((Date.now() - new Date(o.created_at).getTime()) / (1000 * 60 * 60 * 24))
    );
    return { ...o, care_steps: steps, days_since_order: daysSince };
  });

  return jsonResponse({ ok: true, items });
}

export async function handleTickCareStep(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const orderId = Number(body.order_id || 0);
  const step = String(body.step || '');
  const done = Boolean(body.done);

  if (!orderId || !['d1', 'd3', 'd7', 'd15', 'd25'].includes(step)) {
    return jsonResponse({ error: 'Thiếu order_id hoặc mốc chăm sóc hợp lệ (d1/d3/d7/d15/d25).' }, 400);
  }

  const order = await env.DB.prepare('SELECT id, care_steps_json FROM orders_and_care WHERE id = ? AND owner_member_id = ?')
    .bind(orderId, user.id)
    .first();
  if (!order) return jsonResponse({ error: 'Không tìm thấy đơn chăm sóc thuộc quyền của bạn.' }, 404);

  let steps = { d1: false, d3: false, d7: false, d15: false, d25: false };
  try {
    steps = { ...steps, ...JSON.parse(order.care_steps_json || '{}') };
  } catch {
    // ignore
  }
  steps[step] = done;

  await env.DB.prepare('UPDATE orders_and_care SET care_steps_json = ? WHERE id = ?')
    .bind(JSON.stringify(steps), order.id)
    .run();

  return jsonResponse({ ok: true, care_steps: steps });
}

export async function handleGetOnboarding(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const row = await env.DB.prepare('SELECT checklist_json, completed_pct, updated_at FROM onboarding_progress WHERE member_id = ?')
    .bind(user.id)
    .first();

  let state = {};
  try {
    state = JSON.parse(row?.checklist_json || '{}');
  } catch {
    state = {};
  }

  const items = DEFAULT_ONBOARDING_ITEMS.map((it) => ({ ...it, done: Boolean(state[it.key]) }));
  const doneCount = items.filter((i) => i.done).length;
  const pct = Math.round((doneCount / items.length) * 100);

  return jsonResponse({ ok: true, items, completed_pct: pct });
}

export async function handleUpdateOnboarding(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const incoming = body.checklist && typeof body.checklist === 'object' ? body.checklist : {};

  const row = await env.DB.prepare('SELECT checklist_json FROM onboarding_progress WHERE member_id = ?')
    .bind(user.id)
    .first();
  let state = {};
  try {
    state = JSON.parse(row?.checklist_json || '{}');
  } catch {
    state = {};
  }

  for (const it of DEFAULT_ONBOARDING_ITEMS) {
    if (it.key in incoming) state[it.key] = Boolean(incoming[it.key]);
  }

  const doneCount = DEFAULT_ONBOARDING_ITEMS.filter((it) => state[it.key]).length;
  const pct = Math.round((doneCount / DEFAULT_ONBOARDING_ITEMS.length) * 100);

  await env.DB.prepare(
    `INSERT INTO onboarding_progress (member_id, checklist_json, completed_pct, updated_at)
     VALUES (?, ?, ?, datetime('now'))
     ON CONFLICT(member_id) DO UPDATE SET
       checklist_json = excluded.checklist_json,
       completed_pct = excluded.completed_pct,
       updated_at = datetime('now')`
  )
    .bind(user.id, JSON.stringify(state), pct)
    .run();

  return jsonResponse({ ok: true, completed_pct: pct, checklist: state });
}

export async function handleListEscalations(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  // S10: Thành viên thấy ca của mình; Leader thấy ca được gán cho mình hoặc trong nhánh con khi đang open
  let query = `
    SELECT e.id, e.customer_id, e.owner_member_id, e.assigned_leader_id, e.status, e.leader_reply, e.created_at,
           c.name AS customer_name, c.market_source, m.full_name AS member_name, m.member_code
    FROM support_escalations e
    JOIN customers c ON c.id = e.customer_id
    JOIN members m ON m.id = e.owner_member_id
    WHERE e.owner_member_id = ?
  `;
  const params = [user.id];

  if (isLeaderOrAdmin(user)) {
    query = `
      SELECT e.id, e.customer_id, e.owner_member_id, e.assigned_leader_id, e.status, e.leader_reply, e.created_at,
             c.name AS customer_name, c.market_source, m.full_name AS member_name, m.member_code
      FROM support_escalations e
      JOIN customers c ON c.id = e.customer_id
      JOIN members m ON m.id = e.owner_member_id
      WHERE e.owner_member_id = ? OR (e.assigned_leader_id = ? AND e.status != 'closed_by_member')
    `;
    params.push(user.id);
  }
  query += ' ORDER BY e.id DESC LIMIT 30';

  const { results } = await env.DB.prepare(query).bind(...params).all();
  return jsonResponse({ ok: true, escalations: results || [] });
}

export async function handleEscalationAction(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const escId = Number(body.escalation_id || 0);
  const action = String(body.action || 'close');
  const reply = String(body.leader_reply || '').trim();

  if (!escId) return jsonResponse({ error: 'Thiếu escalation_id.' }, 400);

  const esc = await env.DB.prepare('SELECT * FROM support_escalations WHERE id = ?').bind(escId).first();
  if (!esc) return jsonResponse({ error: 'Không tìm thấy ca hỗ trợ.' }, 404);

  if (action === 'close') {
    if (esc.owner_member_id !== user.id) {
      return jsonResponse({ error: 'Chỉ chủ ca mới có quyền đóng chia sẻ (S10).' }, 403);
    }
    await env.DB.prepare("UPDATE support_escalations SET status = 'closed_by_member' WHERE id = ?").bind(esc.id).run();
    return jsonResponse({ ok: true, status: 'closed_by_member' });
  }

  if (action === 'reply') {
    if (esc.assigned_leader_id !== user.id && user.role !== 'super_admin') {
      return jsonResponse({ error: 'Chỉ Leader được phân công mới được phản hồi ca này.' }, 403);
    }
    if (!reply) return jsonResponse({ error: 'Vui lòng nhập hướng dẫn gỡ ca.' }, 400);
    await env.DB.prepare(
      "UPDATE support_escalations SET leader_reply = ?, status = 'resolved', saved_as_winning_case = 1 WHERE id = ?"
    )
      .bind(reply, esc.id)
      .run();

    // Tự động ẩn danh & lưu thành Ca Đỉnh Tầng 2 cho cả đội khi Leader hỗ trợ xong
    await env.DB.prepare(
      "INSERT INTO second_brain_docs (owner_member_id, pillar, title, content_md, source_type) VALUES (NULL, 'sales_objection', ?, ?, 'text')"
    )
      .bind(`Ca Đỉnh Cứu Hộ #${esc.id}`, `Hướng dẫn xử lý từ Leader:\n${reply}`)
      .run();

    return jsonResponse({ ok: true, status: 'resolved', saved_as_winning_case: 1 });
  }

  return jsonResponse({ error: 'Hành động không hợp lệ.' }, 400);
}
