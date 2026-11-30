import {
  hashPassword,
  hashPhoneVN,
  maskPhone,
  sha256Hex,
  signInviteLink,
  signSession,
  verifyInviteLink,
  verifyPassword,
} from '../lib/crypto.js';
import { COOKIE_NAME, getAuthUser, jsonResponse, requireAuth, verifyTurnstile } from '../lib/http.js';
import { sendEmailNotification } from '../lib/notify.js';
import { relinkDownlines, wouldCreateCycle } from '../lib/tree.js';

function normalizeZaloUrl(raw, fallbackPhone = '') {
  const s = String(raw || '').trim();
  if (/^https?:\/\//i.test(s)) return s;
  let digits = (s || String(fallbackPhone || '')).replace(/\D/g, '');
  if (digits.startsWith('84') && digits.length >= 11) {
    digits = `0${digits.slice(2)}`;
  }
  return /^0\d{8,10}$/.test(digits) ? `https://zalo.me/${digits}` : s;
}

export async function handleRegister(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Dữ liệu JSON không hợp lệ.' }, 400);
  }

  const fullName = String(body.full_name || '').trim();
  const phone = String(body.phone || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const memberCode = String(body.member_code || '').trim().toUpperCase();
  const sponsorCode = String(body.sponsor_code || '').trim().toUpperCase();
  const sponsorName = String(body.sponsor_name || '').trim();
  const inviteSig = String(body.invite_sig || '').trim();
  const password = String(body.password || '');
  const zaloUrl = normalizeZaloUrl(body.zalo_url, phone);

  if (!fullName || !phone || !memberCode || (!sponsorCode && !sponsorName) || password.length < 6) {
    return jsonResponse(
      { error: 'Vui lòng điền đủ Họ tên, SĐT, Mã số thành viên, Người bảo trợ và mật khẩu (>= 6 ký tự).' },
      400
    );
  }
  if (!(await verifyTurnstile(request, env, body.cf_turnstile_response))) {
    return jsonResponse({ error: 'Xác thực chống bot Turnstile không hợp lệ, vui lòng thử lại.' }, 400);
  }

  const phoneHash = await hashPhoneVN(phone);
  if (!phoneHash) return jsonResponse({ error: 'Số điện thoại không hợp lệ.' }, 400);

  const existing = await env.DB.prepare('SELECT id FROM members WHERE member_code = ? OR phone_hash = ?')
    .bind(memberCode, phoneHash)
    .first();
  if (existing) {
    return jsonResponse({ error: 'Mã số thành viên hoặc số điện thoại này đã được đăng ký.' }, 409);
  }

  // Kiểm tra kích hoạt Super Admin lần đầu cho VA01089766 nếu chưa có super_admin
  const hasSuperAdmin = await env.DB.prepare("SELECT id FROM members WHERE role = 'super_admin' LIMIT 1").first();
  if (!hasSuperAdmin && memberCode === 'VA01089766') {
    const passwordHash = await hashPassword(password);
    const res = await env.DB.prepare(
      `INSERT INTO members (full_name, phone, phone_hash, email, member_code, sponsor_code, sponsor_name, tree_path, discount_tier, role, status, ui_mode, zalo_url, password_hash)
       VALUES (?, ?, ?, ?, ?, ?, ?, '/VA01089766/', 50, 'super_admin', 'active', 'pro', ?, ?)`
    )
      .bind(fullName, maskPhone(phone), phoneHash, email, memberCode, memberCode, fullName, zaloUrl, passwordHash)
      .run();
    await relinkDownlines(env.DB, { member_code: memberCode, tree_path: '/VA01089766/' });
    return jsonResponse(
      { ok: true, id: res.meta.last_row_id, status: 'active', role: 'super_admin', message: 'Đã kích hoạt tài khoản Super Admin!' },
      201
    );
  }

  const seed = await env.DB.prepare('SELECT * FROM member_directory_seed WHERE member_code = ?')
    .bind(memberCode)
    .first();
  const effectiveSponsorCode = sponsorCode || (seed ? seed.sponsor_code : 'VA01089766');

  if (effectiveSponsorCode === memberCode) {
    return jsonResponse({ error: 'Không thể tự điền mã của chính mình làm người bảo trợ.' }, 400);
  }

  const discountTier = seed ? seed.discount_tier : 25;
  const sponsor = await env.DB.prepare(
    'SELECT id, full_name, member_code, tree_path, status FROM members WHERE member_code = ? AND status = ?'
  )
    .bind(effectiveSponsorCode, 'active')
    .first();

  if (sponsor && wouldCreateCycle(sponsor.tree_path, memberCode)) {
    return jsonResponse({ error: 'Phát hiện vòng lặp cây bảo trợ không hợp lệ.' }, 400);
  }

  const secret = env.SESSION_SECRET || 'dev-local-secret-change-in-prod';
  const validSignedInvite = inviteSig && (await verifyInviteLink(effectiveSponsorCode, inviteSig, secret));

  // Auto-Pass Lớp 1 nếu đi từ Link Mời có chữ ký HMAC hợp lệ hoặc Người bảo trợ chưa kích hoạt web
  const initialStatus = sponsor && !validSignedInvite ? 'pending_sponsor' : 'pending_leader';
  const treePath = sponsor
    ? `${sponsor.tree_path}${memberCode}/`
    : `/${effectiveSponsorCode}/${memberCode}/`;

  const passwordHash = await hashPassword(password);
  const maskedPhone = maskPhone(phone);

  const res = await env.DB.prepare(
    `INSERT INTO members (full_name, phone, phone_hash, email, member_code, sponsor_code, sponsor_name, tree_path, discount_tier, role, status, zalo_url, password_hash)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'member', ?, ?, ?)`
  )
    .bind(
      fullName,
      maskedPhone,
      phoneHash,
      email,
      memberCode,
      effectiveSponsorCode,
      sponsorName || (sponsor ? sponsor.full_name : ''),
      treePath,
      discountTier,
      initialStatus,
      zaloUrl,
      passwordHash
    )
    .run();

  const newMemberId = res.meta.last_row_id;

  if (initialStatus === 'pending_sponsor' && sponsor) {
    await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
      .bind(
        sponsor.id,
        'approval',
        `Tuyến dưới mới đăng ký: ${fullName} (${memberCode})`,
        `${fullName} (${maskedPhone}) vừa đăng ký với mã bảo trợ ${effectiveSponsorCode}. Vui lòng duyệt lớp 1.`
      )
      .run();
  } else {
    const note = validSignedInvite
      ? 'Đăng ký qua Link Mời có chữ ký HMAC (Auto-Pass Lớp 1).'
      : 'Người bảo trợ chưa kích hoạt web, chuyển thẳng lên Leader duyệt.';
    await env.DB.prepare(
      'INSERT INTO approval_logs (member_id, tier, approver_id, action, note) VALUES (?, 1, NULL, ?, ?)'
    )
      .bind(newMemberId, 'escalated', note)
      .run();

    const leaders = await env.DB.prepare(
      "SELECT id, tree_path FROM members WHERE role IN ('leader', 'super_admin') AND status = 'active'"
    ).all();
    for (const ld of leaders.results || []) {
      if (treePath.startsWith(ld.tree_path) || ld.tree_path === '/VA01089766/') {
        await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
          .bind(
            ld.id,
            'approval',
            `Cần Leader duyệt Lớp 2: ${fullName} (${memberCode})`,
            `Thành viên ${fullName} (${maskedPhone}, bảo trợ ${effectiveSponsorCode}) đang chờ Leader duyệt.`
          )
          .run();
      }
    }
  }

  // Nguồn 2 Affiliate: Nếu khách từng bị khóa 90 ngày bởi ai đó và nay mở thẻ thành viên -> đánh dấu converted
  await env.DB.prepare(
    "UPDATE affiliate_attributions SET status = 'converted', last_care_at = datetime('now') WHERE phone_hash = ? AND status = 'locked'"
  )
    .bind(phoneHash)
    .run();

  const zaloNotifyText =
    initialStatus === 'pending_sponsor' && sponsor
      ? `Chào anh/chị ${sponsor.full_name}, em là ${fullName} (Mã TV: ${memberCode}) vừa đăng ký vào hệ thống Cơ Xương Khớp 3 Lớp. Nhờ anh/chị vào trang /portal duyệt giúp em lớp 1 nhé!`
      : `Chào Leader, em là ${fullName} (Mã TV: ${memberCode}, Bảo trợ: ${effectiveSponsorCode}) vừa đăng ký vào hệ thống Cơ Xương Khớp 3 Lớp và đang chờ Leader duyệt lớp 2 ạ!`;

  return jsonResponse(
    {
      ok: true,
      status: initialStatus,
      auto_passed_tier1: initialStatus === 'pending_leader',
      message:
        initialStatus === 'pending_sponsor'
          ? 'Đăng ký thành công! Đang chờ Người bảo trợ duyệt lớp 1, sau đó Leader sẽ duyệt lớp 2.'
          : 'Đăng ký thành công! Hồ sơ đã chuyển thẳng lên Leader duyệt lớp 2.',
      zalo_notify_text: zaloNotifyText,
    },
    201
  );
}

export async function handleLogin(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return jsonResponse({ error: 'Dữ liệu JSON không hợp lệ.' }, 400);
  }

  const identifier = String(body.identifier || '').trim();
  const password = String(body.password || '');
  if (!identifier || !password) {
    return jsonResponse({ error: 'Vui lòng nhập Mã thành viên (hoặc SĐT) và mật khẩu.' }, 400);
  }

  const codeUpper = identifier.toUpperCase();
  const phoneHash = await hashPhoneVN(identifier);

  const member = await env.DB.prepare('SELECT * FROM members WHERE member_code = ? OR phone_hash = ?')
    .bind(codeUpper, phoneHash)
    .first();

  if (!member || !(await verifyPassword(password, member.password_hash))) {
    return jsonResponse({ error: 'Thông tin đăng nhập hoặc mật khẩu không chính xác.' }, 401);
  }
  if (member.status === 'pending_sponsor') {
    return jsonResponse({ error: 'Tài khoản đang chờ Người bảo trợ duyệt lớp 1.' }, 403);
  }
  if (member.status === 'pending_leader') {
    return jsonResponse({ error: 'Tài khoản đang chờ Leader duyệt lớp 2.' }, 403);
  }
  if (member.status !== 'active') {
    return jsonResponse({ error: 'Tài khoản hiện đang tạm khóa hoặc chưa được duyệt.' }, 403);
  }

  const secret = env.SESSION_SECRET || 'dev-local-secret-change-in-prod';
  const token = await signSession(
    { sub: member.id, role: member.role, code: member.member_code, tv: member.token_version },
    secret
  );
  const isHttps = new URL(request.url).protocol === 'https:';
  const cookie = `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax${isHttps ? '; Secure' : ''}`;

  return jsonResponse(
    {
      ok: true,
      user: {
        id: member.id,
        full_name: member.full_name,
        member_code: member.member_code,
        discount_tier: member.discount_tier,
        role: member.role,
        ui_mode: member.ui_mode,
      },
    },
    200,
    { 'Set-Cookie': cookie }
  );
}

export async function handleLogout() {
  return jsonResponse(
    { ok: true },
    200,
    { 'Set-Cookie': `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax` }
  );
}

export async function handleLogoutAll(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  await env.DB.prepare('UPDATE members SET token_version = token_version + 1 WHERE id = ?').bind(user.id).run();
  await env.DB.prepare('INSERT INTO audit_logs (actor_member_id, action, target_type, target_id) VALUES (?, ?, ?, ?)')
    .bind(user.id, 'logout_all', 'member', String(user.id))
    .run();

  return jsonResponse(
    { ok: true, message: 'Đã đăng xuất khỏi toàn bộ thiết bị.' },
    200,
    { 'Set-Cookie': `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax` }
  );
}

export async function handleMe(request, env) {
  const user = await getAuthUser(request, env);
  if (!user) return jsonResponse({ error: 'Chưa đăng nhập.' }, 401);
  const secret = env.SESSION_SECRET || 'dev-local-secret-change-in-prod';
  const inviteSig = await signInviteLink(user.member_code, secret);
  return jsonResponse({
    ok: true,
    user,
    invite_link: `/portal/register.html?sponsor=${encodeURIComponent(user.member_code)}&sig=${encodeURIComponent(inviteSig)}`,
    affiliate_link: `/?ref=${encodeURIComponent(user.member_code)}`,
  });
}

export async function handleUiMode(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  const body = await request.json().catch(() => ({}));
  const mode = body.ui_mode === 'pro' ? 'pro' : 'simple';
  await env.DB.prepare(`UPDATE members SET ui_mode = ?, updated_at = datetime('now') WHERE id = ?`)
    .bind(mode, user.id)
    .run();
  return jsonResponse({ ok: true, ui_mode: mode });
}

export async function handleResetPassword(request, env) {
  const body = await request.json().catch(() => ({}));
  const memberCode = String(body.member_code || '').trim().toUpperCase();
  const resetToken = String(body.reset_token || '').trim();
  const newPassword = String(body.new_password || '');
  if (!memberCode || !resetToken || newPassword.length < 6) {
    return jsonResponse({ error: 'Thiếu mã thành viên, mã khôi phục hoặc mật khẩu mới < 6 ký tự.' }, 400);
  }
  const tokenHash = await sha256Hex(resetToken);
  const member = await env.DB.prepare(
    'SELECT id, reset_token_hash, reset_token_expires FROM members WHERE member_code = ?'
  )
    .bind(memberCode)
    .first();

  if (
    !member ||
    member.reset_token_hash !== tokenHash ||
    !member.reset_token_expires ||
    new Date(member.reset_token_expires).getTime() < Date.now()
  ) {
    return jsonResponse({ error: 'Mã khôi phục không hợp lệ hoặc đã hết hạn 15 phút.' }, 400);
  }

  const passwordHash = await hashPassword(newPassword);
  await env.DB.prepare(
    `UPDATE members SET password_hash = ?, reset_token_hash = '', reset_token_expires = '', token_version = token_version + 1, updated_at = datetime('now') WHERE id = ?`
  )
    .bind(passwordHash, member.id)
    .run();

  return jsonResponse({ ok: true, message: 'Đặt lại mật khẩu thành công. Bạn có thể đăng nhập ngay.' });
}
