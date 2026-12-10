import { hashPhoneVN } from '../lib/crypto.js';
import { isInSubtree, isLeaderOrAdmin, jsonResponse, requireAuth } from '../lib/http.js';
import { PERPETUAL_LOCK_UNTIL, STANDARD_LOCK_DAYS } from '../lib/phone-lock.js';
import { computeMoxaGifts } from '../lib/pricing.js';

function currentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

/**
 * Báo đơn hàng lên Bảng vàng (Bắt buộc có Cọc Xtra-Cal + Joint Support 31.60 PV).
 */
export async function handleSubmitOrder(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const rawType = body.bundle_type === 'duo' ? 'combo_2' : body.bundle_type === 'trio' ? 'combo_3' : body.bundle_type;
  const bundleType = ['combo_2', 'combo_3', 'xtra_cal', 'joint_support'].includes(rawType)
    ? rawType
    : 'combo_2';
  const quantity = Math.max(1, Number(body.quantity || 1));
  const pvTotal = Number(body.pv_total || (bundleType === 'combo_3' ? 55.55 * quantity : 31.6 * quantity));
  const hasCorePillar = body.has_core_pillar === false ? 0 : 1;
  const orderCode = String(body.order_code || '').trim();
  const proofUrl = String(body.proof_url || '').trim();
  const customerId = body.customer_id ? Number(body.customer_id) : null;
  const monthKey = String(body.month_key || currentMonthKey());

  if (customerId) {
    const owned = await env.DB.prepare('SELECT id FROM customers WHERE id = ? AND owner_member_id = ?')
      .bind(customerId, user.id)
      .first();
    if (!owned) {
      return jsonResponse({ error: 'Khách hàng này không thuộc quyền chăm sóc của bạn.' }, 403);
    }
  }

  if (!hasCorePillar || pvTotal < 31.6) {
    return jsonResponse(
      { error: 'Đơn hàng thi đua bắt buộc phải có Cọc Xương Khớp (Xtra-Cal + Joint Support >= 31.60 PV).' },
      400
    );
  }
  if (!orderCode) {
    return jsonResponse({ error: 'Vui lòng nhập mã đơn hàng VAT để Leader đối chiếu duyệt.' }, 400);
  }

  const res = await env.DB.prepare(
    `INSERT INTO orders_and_care (owner_member_id, customer_id, bundle_type, quantity, pv_total, has_core_pillar, order_code, proof_url, month_key, status)
     VALUES (?, ?, ?, ?, ?, 1, ?, ?, ?, 'pending_leader')`
  )
    .bind(user.id, customerId, bundleType, quantity, pvTotal, orderCode, proofUrl, monthKey)
    .run();

  return jsonResponse({
    ok: true,
    id: res.meta.last_row_id,
    status: 'pending_leader',
    message: 'Đã gửi đơn lên Bảng vàng, chờ Leader duyệt 1 chạm!',
  }, 201);
}

/**
 * Leader duyệt đơn 1 chạm -> Cộng Bảng vàng + Tự động chuyển khách sang 'converted' (180 ngày) chống tranh chấp!
 */
export async function handleApproveOrder(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới được duyệt đơn Bảng vàng.' }, 403);
  }

  const body = await request.json().catch(() => ({}));
  const orderId = Number(body.order_id);
  const action = body.action === 'reject' ? 'rejected' : 'approved';

  const order = await env.DB.prepare(
    `SELECT o.*, m.tree_path FROM orders_and_care o JOIN members m ON m.id = o.owner_member_id WHERE o.id = ?`
  )
    .bind(orderId)
    .first();

  if (!order) return jsonResponse({ error: 'Không tìm thấy đơn hàng.' }, 404);
  if (user.role !== 'super_admin' && !isInSubtree(user.tree_path, order.tree_path)) {
    return jsonResponse({ error: 'Bạn chỉ được duyệt đơn thuộc nhánh của mình.' }, 403);
  }

  await env.DB.prepare('UPDATE orders_and_care SET status = ? WHERE id = ?').bind(action, order.id).run();

  // Tầng 3 & Tầng 4: Duyệt đơn -> Nếu chưa có thẻ TV Herbalife: cuốn chiếu 90 ngày; Nếu đã có thẻ TV: giữ theo Cây Bảo Trợ
  if (action === 'approved' && order.customer_id) {
    const cust = await env.DB.prepare('SELECT phone_hash, is_herbalife_member FROM customers WHERE id = ?')
      .bind(order.customer_id)
      .first();
    const isMember = Number(cust?.is_herbalife_member || 0) === 1;
    const nextTier = isMember ? 'herbalife_member' : 'converted_90d';
    const convertedUntil = isMember
      ? PERPETUAL_LOCK_UNTIL
      : new Date(Date.now() + STANDARD_LOCK_DAYS * 24 * 60 * 60 * 1000).toISOString();

    await env.DB.prepare("UPDATE customers SET stage = 'converted', converted_until = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(convertedUntil, order.customer_id)
      .run();
    if (cust?.phone_hash) {
      await env.DB.prepare(
        "UPDATE affiliate_attributions SET status = 'converted', lock_tier = ?, locked_until = ?, last_care_at = datetime('now') WHERE phone_hash = ? AND owner_member_id = ?"
      )
        .bind(nextTier, convertedUntil, cust.phone_hash, order.owner_member_id)
        .run();
    }
  }

  return jsonResponse({ ok: true, status: action });
}

/**
 * Bảng vàng Top 10 + Danh sách tất cả thành viên tham gia + Thống kê Quà Bộ cứu ngải + Quỹ Team 50/30/20.
 */
export async function handleGetLeaderboard(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const monthKey = url.searchParams.get('month') || currentMonthKey();

  const settings = (await env.DB.prepare('SELECT * FROM campaign_settings WHERE id = 1').first()) || {};
  const rewards = (await env.DB.prepare('SELECT * FROM leaderboard_rewards WHERE month_key = ?').bind(monthKey).first()) || {
    reward_top1: 'Bộ quà Vinh danh Top 1 + Bộ cứu ngải VIP',
    reward_top2: 'Bộ quà Top 2 + Bộ cứu ngải',
    reward_top3: 'Bộ quà Top 3 + Bộ cứu ngải',
  };

  const { results: rows } = await env.DB.prepare(
    `SELECT m.id, m.full_name, m.member_code, m.discount_tier,
            COALESCE(SUM(o.quantity), 0) AS retail_bundles,
            COALESCE(SUM(o.pv_total), 0) AS total_pv,
            GROUP_CONCAT(o.pv_total) AS order_pvs
     FROM members m
     JOIN orders_and_care o ON o.owner_member_id = m.id
     WHERE o.month_key = ? AND o.status = 'approved' AND o.has_core_pillar = 1
     GROUP BY m.id
     ORDER BY total_pv DESC, retail_bundles DESC`
  )
    .bind(monthKey)
    .all();

  const ranked = (rows || []).map((r, idx) => {
    const pvList = String(r.order_pvs || '')
      .split(',')
      .map(Number)
      .filter((n) => n > 0);
    const moxa_gifts = computeMoxaGifts({
      discountTier: r.discount_tier,
      retailOrdersPvList: pvList,
      totalPv: r.total_pv,
      settings,
    });
    return {
      rank: idx + 1,
      full_name: r.full_name,
      member_code: r.member_code,
      discount_tier: r.discount_tier,
      retail_bundles: r.retail_bundles,
      total_pv: Number(r.total_pv.toFixed(2)),
      moxa_gifts,
    };
  });

  // Đơn chờ Leader duyệt trong nhánh
  let pendingOrders = [];
  if (isLeaderOrAdmin(user)) {
    const { results: pRows } = await env.DB.prepare(
      `SELECT o.id, o.bundle_type, o.quantity, o.pv_total, o.order_code, o.created_at, m.full_name, m.member_code
       FROM orders_and_care o
       JOIN members m ON m.id = o.owner_member_id
       WHERE o.status = 'pending_leader' AND (m.tree_path LIKE ? OR ? = 'super_admin')
       ORDER BY o.created_at DESC`
    )
      .bind(`${user.tree_path}%`, user.role)
      .all();
    pendingOrders = pRows || [];
  }

  return jsonResponse({
    ok: true,
    month_key: monthKey,
    top10: ranked.slice(0, 10),
    all_participants: ranked,
    rewards,
    settings,
    pending_orders: pendingOrders,
  });
}

export async function handleUpdateCampaignSettings(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (user.role !== 'super_admin') {
    return jsonResponse({ error: 'Chỉ Super Admin mới được thay đổi cấu hình thưởng & Quỹ Team.' }, 403);
  }

  const body = await request.json().catch(() => ({}));
  await env.DB.prepare(
    `UPDATE campaign_settings
     SET gift_cost = ?, milestone_retail = ?, milestone_42 = ?, milestone_50_1 = ?, milestone_50_2 = ?,
         fund_get_pct = ?, fund_awt_pct = ?, fund_wt_pct = ?, updated_by = ?, updated_at = datetime('now')
     WHERE id = 1`
  )
    .bind(
      Number(body.gift_cost || 0),
      Number(body.milestone_retail || 49),
      Number(body.milestone_42 || 100),
      Number(body.milestone_50_1 || 200),
      Number(body.milestone_50_2 || 350),
      Number(body.fund_get_pct || 50),
      Number(body.fund_awt_pct || 30),
      Number(body.fund_wt_pct || 20),
      user.id
    )
    .run();

  return jsonResponse({ ok: true, message: 'Đã cập nhật cấu hình thưởng Bộ cứu ngải & Quỹ Team!' });
}
