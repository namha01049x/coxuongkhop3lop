import { sendEmailNotification } from '../lib/notify.js';
import { generateWeeklyInsights } from './insights.js';

/**
 * Cron Job hằng ngày lúc 08:00 sáng giờ VN (01:00 UTC):
 * Quét affiliate_attributions để cảnh báo mốc còn 7 ngày (Ngày 83), 3 ngày (Ngày 87) và mở khóa ở Ngày 90.
 */
export async function runDailyCron(env, nowMs = Date.now()) {
  const { results } = await env.DB.prepare(
    `SELECT a.id, a.owner_member_id, a.phone_masked, a.locked_until, a.notified_d83, a.notified_d87, a.status, a.lock_tier,
            m.email AS owner_email, m.status AS owner_status
     FROM affiliate_attributions a
     JOIN members m ON m.id = a.owner_member_id
     WHERE a.status IN ('locked', 'converted')
       AND a.lock_tier IN ('standard_90d', 'converted_90d')`
  ).all();

  let warned83 = 0;
  let warned87 = 0;
  let expired90 = 0;

  for (const row of results || []) {
    const endMs = new Date(row.locked_until).getTime();
    const daysLeft = Math.ceil((endMs - nowMs) / (1000 * 60 * 60 * 24));
    const label = row.phone_masked || 'Khách qua link';

    if (daysLeft <= 0) {
      await env.DB.prepare("UPDATE affiliate_attributions SET status = 'expired' WHERE id = ?")
        .bind(row.id)
        .run();
      await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
        .bind(
          row.owner_member_id,
          'expired_90d',
          `Đã hết hạn giữ link 90 ngày (${label})`,
          `Hồ sơ ${label} chưa phát sinh chuyển đổi sau 90 ngày nên hệ thống đã mở khóa về trạng thái chung.`
        )
        .run();
      expired90++;
      await sendEmailNotification(env, {
        to: row.owner_email,
        subject: `Đã hết hạn giữ link 90 ngày (${label})`,
        text: `Hồ sơ ${label} chưa phát sinh chuyển đổi sau 90 ngày nên hệ thống đã mở khóa về trạng thái chung.`,
      });
    } else if (daysLeft <= 3 && !row.notified_d87) {
      await env.DB.prepare('UPDATE affiliate_attributions SET notified_d87 = 1 WHERE id = ?')
        .bind(row.id)
        .run();
      await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
        .bind(
          row.owner_member_id,
          'expiry_warning',
          `⚠️ Còn ${daysLeft} ngày hết hạn giữ khách (${label})`,
          `Hồ sơ ${label} chỉ còn ${daysLeft} ngày nữa là mở khóa 90 ngày. Hãy nhắn chăm sóc hoặc xin gia hạn nếu đang theo sát!`
        )
        .run();
      warned87++;
      await sendEmailNotification(env, {
        to: row.owner_email,
        subject: `⚠️ Còn ${daysLeft} ngày hết hạn giữ khách (${label})`,
        text: `Hồ sơ ${label} chỉ còn ${daysLeft} ngày nữa là mở khóa 90 ngày. Hãy nhắn chăm sóc hoặc xin gia hạn +30 ngày trên Portal!`,
      });
    } else if (daysLeft <= 7 && !row.notified_d83) {
      await env.DB.prepare('UPDATE affiliate_attributions SET notified_d83 = 1 WHERE id = ?')
        .bind(row.id)
        .run();
      await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
        .bind(
          row.owner_member_id,
          'expiry_warning',
          `Nhắc nhở: Còn ${daysLeft} ngày hết hạn giữ khách (${label})`,
          `Hồ sơ ${label} còn ${daysLeft} ngày trong chu kỳ bảo vệ 90 ngày. Bạn nên gửi quà chăm sóc lại trong tuần này.`
        )
        .run();
      warned83++;
    }
  }

  let weeklyReport = null;
  if (new Date(nowMs).getUTCDay() === 0) {
    weeklyReport = await generateWeeklyInsights(env, nowMs);
  }

  return { warned83, warned87, expired90, weeklyReport };
}
