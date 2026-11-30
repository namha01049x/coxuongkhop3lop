/**
 * Gửi thông báo Email tự động qua Resend API (RESEND_API_KEY) hoặc EMAIL_WEBHOOK_URL.
 * Chỉ dùng Email theo yêu cầu (không gửi Telegram).
 */
export async function sendEmailNotification(env, { to, subject, text }) {
  const email = String(to || '').trim();
  if (!email) return { sent: false, reason: 'no_email' };

  if (env.RESEND_API_KEY) {
    try {
      const res = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: env.EMAIL_FROM || 'Portal Xuong Khop <onboarding@resend.dev>',
          to: [email],
          subject,
          text,
        }),
      });
      return { sent: res.ok, provider: 'resend' };
    } catch {
      return { sent: false, provider: 'resend' };
    }
  }

  if (env.EMAIL_WEBHOOK_URL) {
    try {
      const res = await fetch(env.EMAIL_WEBHOOK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: email, subject, text }),
      });
      return { sent: res.ok, provider: 'webhook' };
    } catch {
      return { sent: false, provider: 'webhook' };
    }
  }

  return { sent: false, reason: 'not_configured' };
}
