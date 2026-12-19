import { isInSubtree, jsonResponse, requireAuth } from '../lib/http.js';
import { computeCrossTierMatrix, computeEffectiveWholesaleTeam, computeGoalPlan } from '../lib/pricing.js';

function currentMonthKey() {
  return new Date().toISOString().slice(0, 7);
}

export async function handleGoalCalculate(request, env) {
  const { errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  if (body.matrix_addons !== undefined) {
    return jsonResponse({ ok: true, matrix: computeCrossTierMatrix(body.matrix_addons) });
  }
  const plan = computeGoalPlan(body);
  return jsonResponse({ ok: true, plan });
}

export async function handleGetMyGoal(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const monthKey = url.searchParams.get('month') || currentMonthKey();

  const goal = await env.DB.prepare('SELECT * FROM monthly_goals WHERE owner_member_id = ? AND month_key = ?')
    .bind(user.id, monthKey)
    .first();

  const actual = await env.DB.prepare(
    "SELECT COALESCE(SUM(quantity), 0) AS bundles, COALESCE(SUM(pv_total), 0) AS pv FROM orders_and_care WHERE owner_member_id = ? AND month_key = ? AND status = 'approved'"
  )
    .bind(user.id, monthKey)
    .first();

  const { results: downlines } = await env.DB.prepare(
    "SELECT tree_path, discount_tier, status FROM members WHERE tree_path LIKE ? AND id != ? AND status = 'active'"
  )
    .bind(`${user.tree_path}%`, user.id)
    .all();
  const wholesaleTeam = computeEffectiveWholesaleTeam(user.tree_path, user.discount_tier, downlines || []);

  return jsonResponse({ ok: true, month_key: monthKey, goal, actual, wholesale_team: wholesaleTeam });
}

/**
 * Chốt Kế hoạch Tháng & Goal Roll-Up Ladder:
 * - Lưu target_income_hidden riêng tư (S1)
 * - Tự nhảy bậc qua bảo trợ không hoạt động (> 30 ngày) để báo cam kết (Số bộ, PV) lên tuyến trên đang active.
 */
export async function handleCommitGoal(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const monthKey = String(body.month_key || currentMonthKey());
  const plan = computeGoalPlan(body);

  await env.DB.prepare(
    `INSERT INTO monthly_goals (owner_member_id, month_key, target_income_hidden, target_bundles, target_pv, funnel_preset_json, is_committed, committed_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, datetime('now'), datetime('now'))
     ON CONFLICT(owner_member_id, month_key) DO UPDATE SET
       target_income_hidden = excluded.target_income_hidden,
       target_bundles = excluded.target_bundles,
       target_pv = excluded.target_pv,
       funnel_preset_json = excluded.funnel_preset_json,
       is_committed = 1,
       committed_at = datetime('now'),
       updated_at = datetime('now')`
  )
    .bind(
      user.id,
      monthKey,
      plan.targetIncome,
      plan.monthly.totalBundles,
      plan.monthly.totalPv,
      JSON.stringify({ mode: plan.mode, tier: plan.tier, daily: plan.daily, weekly: plan.weekly })
    )
    .run();

  // Goal Roll-Up Ladder: Tìm tuyến trên gần nhất đang active trên tree_path (nhảy qua nếu chưa mở TK / nghỉ > 30 ngày)
  const codes = user.tree_path.split('/').filter(Boolean).slice(0, -1).reverse();
  let notifiedUpline = null;
  for (const code of codes) {
    const upline = await env.DB.prepare(
      "SELECT id, full_name, member_code FROM members WHERE member_code = ? AND status = 'active' AND updated_at >= datetime('now', '-30 days')"
    )
      .bind(code)
      .first();
    if (upline) {
      await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
        .bind(
          upline.id,
          'care_reminder',
          `Cam kết mục tiêu tháng ${monthKey}: ${user.full_name} (${user.member_code})`,
          `${user.full_name} vừa chốt kế hoạch tháng: ${plan.monthly.totalBundles} bộ (${plan.monthly.totalPv} PV). (Số tiền thu nhập được giữ riêng tư).`
        )
        .run();
      notifiedUpline = upline.member_code;
      break;
    }
  }

  return jsonResponse({ ok: true, plan, notified_upline: notifiedUpline });
}

export async function handleTickDailyProgress(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const monthKey = String(body.month_key || currentMonthKey());
  const dayKey = new Date().toISOString().slice(0, 10);

  const row = await env.DB.prepare('SELECT id, daily_progress_json FROM monthly_goals WHERE owner_member_id = ? AND month_key = ?')
    .bind(user.id, monthKey)
    .first();
  if (!row) return jsonResponse({ error: 'Bạn chưa chốt kế hoạch tháng này.' }, 404);

  const progress = JSON.parse(row.daily_progress_json || '{}');
  progress[dayKey] = {
    invites_done: Number(body.invites_done || 0),
    phones_done: Number(body.phones_done || 0),
    quality_calls_done: Number(body.quality_calls_done || 0),
    updated_at: new Date().toISOString(),
  };

  await env.DB.prepare("UPDATE monthly_goals SET daily_progress_json = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(JSON.stringify(progress), row.id)
    .run();

  return jsonResponse({ ok: true, day: dayKey, progress: progress[dayKey] });
}

/**
 * Roll-Up Kế hoạch & Pace Alert cho nhánh đổ xuống (S1: TUYỆT ĐỐI KHÔNG trả target_income_hidden).
 */
export async function handleGoalRollup(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const monthKey = url.searchParams.get('month') || currentMonthKey();
  const dayOfMonth = Math.max(1, new Date().getDate());
  const expectedPaceRatio = Math.min(1, dayOfMonth / 30);

  const { results } = await env.DB.prepare(
    `SELECT m.id, m.full_name, m.member_code, m.discount_tier, m.tree_path,
            g.target_bundles, g.target_pv,
            COALESCE((SELECT SUM(o.quantity) FROM orders_and_care o WHERE o.owner_member_id = m.id AND o.month_key = ? AND o.status = 'approved'), 0) AS actual_bundles,
            COALESCE((SELECT SUM(o.pv_total) FROM orders_and_care o WHERE o.owner_member_id = m.id AND o.month_key = ? AND o.status = 'approved'), 0) AS actual_pv
     FROM members m
     JOIN monthly_goals g ON g.owner_member_id = m.id AND g.month_key = ? AND g.is_committed = 1
     WHERE m.tree_path LIKE ? AND m.status = 'active'`
  )
    .bind(monthKey, monthKey, monthKey, `${user.tree_path}%`)
    .all();

  const items = (results || [])
    .filter((r) => isInSubtree(user.tree_path, r.tree_path))
    .map((r) => {
      const pct = r.target_pv > 0 ? Number(((r.actual_pv / r.target_pv) * 100).toFixed(1)) : 0;
      const paceAlert = expectedPaceRatio >= 0.4 && pct < expectedPaceRatio * 50 ? 'behind' : 'on_track';
      return {
        full_name: r.full_name,
        member_code: r.member_code,
        discount_tier: r.discount_tier,
        target_bundles: r.target_bundles,
        target_pv: r.target_pv,
        actual_bundles: r.actual_bundles,
        actual_pv: r.actual_pv,
        completion_pct: pct,
        pace_alert: paceAlert,
      };
    });

  const totals = items.reduce(
    (acc, i) => ({
      target_bundles: acc.target_bundles + i.target_bundles,
      target_pv: Number((acc.target_pv + i.target_pv).toFixed(2)),
      actual_bundles: acc.actual_bundles + i.actual_bundles,
      actual_pv: Number((acc.actual_pv + i.actual_pv).toFixed(2)),
    }),
    { target_bundles: 0, target_pv: 0, actual_bundles: 0, actual_pv: 0 }
  );

  return jsonResponse({ ok: true, month_key: monthKey, totals, members: items });
}
