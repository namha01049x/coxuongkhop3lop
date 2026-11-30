import {
  hashPassword,
  hashPhoneVN,
  maskPhone,
  signSession,
  verifyPassword,
  verifySession,
} from '../lib/crypto.js';

const COOKIE_NAME = 'cxk_session';

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });
}

function parseCookies(cookieHeader) {
  const out = {};
  for (const part of String(cookieHeader || '').split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      out[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return out;
}

export async function getAuthUser(request, env) {
  const cookies = parseCookies(request.headers.get('Cookie'));
  const token = cookies[COOKIE_NAME];
  if (!token) return null;
  const secret = env.SESSION_SECRET || 'dev-local-secret-change-in-prod';
  const payload = await verifySession(token, secret);
  if (!payload || !payload.sub) return null;
  const member = await env.DB.prepare(
    'SELECT id, full_name, phone, email, member_code, sponsor_code, sponsor_name, tree_path, discount_tier, role, status, token_version, zalo_url, onboarding_step FROM members WHERE id = ?'
  )
    .bind(payload.sub)
    .first();
  if (!member || member.status !== 'active') return null;
  if (payload.tv !== undefined && payload.tv !== member.token_version) return null;
  return member;
}

export async function handleRegister(request, env) {
  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Dữ liệu JSON không hợp lệ.' }, 400);
  }

  const fullName = String(body.full_name || '').trim();
  const phone = String(body.phone || '').trim();
  const email = String(body.email || '').trim().toLowerCase();
  const memberCode = String(body.member_code || '').trim().toUpperCase();
  const sponsorCode = String(body.sponsor_code || '').trim().toUpperCase();
  const sponsorName = String(body.sponsor_name || '').trim();
  const password = String(body.password || '');
  const zaloUrl = String(body.zalo_url || '').trim();

  if (!fullName || !phone || !memberCode || (!sponsorCode && !sponsorName) || password.length < 6) {
    return json(
      { error: 'Vui lòng điền đủ Họ tên, SĐT, Mã số thành viên, Người bảo trợ và mật khẩu (>= 6 ký tự).' },
      400
    );
  }

  const phoneHash = await hashPhoneVN(phone);
  if (!phoneHash) return json({ error: 'Số điện thoại không hợp lệ.' }, 400);

  const existing = await env.DB.prepare('SELECT id FROM members WHERE member_code = ? OR phone_hash = ?')
    .bind(memberCode, phoneHash)
    .first();
  if (existing) {
    return json({ error: 'Mã số thành viên hoặc số điện thoại này đã được đăng ký.' }, 409);
  }

  // Đối chiếu cây tuyến dưới gốc nếu có
  const seed = await env.DB.prepare('SELECT * FROM member_directory_seed WHERE member_code = ?')
    .bind(memberCode)
    .first();
  const effectiveSponsorCode = sponsorCode || (seed ? seed.sponsor_code : 'VA01089766');
  const discountTier = seed ? seed.discount_tier : 25;

  // Kiểm tra người bảo trợ đã có tài khoản active trên hệ thống chưa
  const sponsor = await env.DB.prepare(
    'SELECT id, full_name, member_code, tree_path, status FROM members WHERE member_code = ? AND status = ?'
  )
    .bind(effectiveSponsorCode, 'active')
    .first();

  const initialStatus = sponsor ? 'pending_sponsor' : 'pending_leader';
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

  if (sponsor) {
    await env.DB.prepare(
      'INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)'
    )
      .bind(
        sponsor.id,
        'approval',
        `Tuyến dưới mới đăng ký: ${fullName} (${memberCode})`,
        `${fullName} vừa đăng ký vào hệ thống với mã bảo trợ ${effectiveSponsorCode}. Vui lòng vào mục Duyệt thành viên để xác nhận lớp 1.`
      )
      .run();
  } else {
    await env.DB.prepare(
      'INSERT INTO approval_logs (member_id, tier, approver_id, action, note) VALUES (?, 1, NULL, ?, ?)'
    )
      .bind(newMemberId, 'escalated', 'Người bảo trợ chưa kích hoạt web, chuyển thẳng lên Leader duyệt.')
      .run();

    const leaders = await env.DB.prepare(
      "SELECT id FROM members WHERE role IN ('leader', 'super_admin') AND status = 'active'"
    ).all();
    for (const ld of leaders.results || []) {
      await env.DB.prepare(
        'INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)'
      )
        .bind(
          ld.id,
          'approval',
          `Cần Leader duyệt: ${fullName} (${memberCode})`,
          `Thành viên ${fullName} (bảo trợ ${effectiveSponsorCode}) đang chờ Leader duyệt vào hệ thống.`
        )
        .run();
    }
  }

  const zaloNotifyText = sponsor
    ? `Chào anh/chị ${sponsor.full_name}, em là ${fullName} (Mã TV: ${memberCode}) vừa đăng ký vào hệ thống Cơ Xương Khớp 3 Lớp. Nhờ anh/chị vào trang /portal/admin duyệt giúp em lớp 1 nhé!`
    : `Chào Leader, em là ${fullName} (Mã TV: ${memberCode}, Bảo trợ: ${effectiveSponsorCode}) vừa đăng ký vào hệ thống Cơ Xương Khớp 3 Lớp và đang chờ Leader duyệt vào hệ thống ạ!`;

  return json(
    {
      ok: true,
      status: initialStatus,
      message: sponsor
        ? 'Đăng ký thành công! Đã gửi thông báo chờ Người bảo trợ duyệt lớp 1, sau đó Leader sẽ duyệt lớp 2.'
        : 'Đăng ký thành công! Hồ sơ đã được chuyển thẳng lên Leader duyệt.',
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
    return json({ error: 'Dữ liệu JSON không hợp lệ.' }, 400);
  }

  const identifier = String(body.identifier || '').trim();
  const password = String(body.password || '');
  if (!identifier || !password) {
    return json({ error: 'Vui lòng nhập Mã thành viên (hoặc SĐT) và mật khẩu.' }, 400);
  }

  const codeUpper = identifier.toUpperCase();
  const phoneHash = await hashPhoneVN(identifier);

  const member = await env.DB.prepare(
    'SELECT * FROM members WHERE member_code = ? OR phone_hash = ?'
  )
    .bind(codeUpper, phoneHash)
    .first();

  if (!member || !(await verifyPassword(password, member.password_hash))) {
    return json({ error: 'Thông tin đăng nhập hoặc mật khẩu không chính xác.' }, 401);
  }

  if (member.status === 'pending_sponsor') {
    return json({ error: 'Tài khoản đang chờ Người bảo trợ duyệt lớp 1.' }, 403);
  }
  if (member.status === 'pending_leader') {
    return json({ error: 'Người bảo trợ đã duyệt. Tài khoản đang chờ Leader duyệt lớp 2.' }, 403);
  }
  if (member.status !== 'active') {
    return json({ error: 'Tài khoản hiện đang tạm khóa hoặc chưa được duyệt.' }, 403);
  }

  const secret = env.SESSION_SECRET || 'dev-local-secret-change-in-prod';
  const token = await signSession(
    { sub: member.id, role: member.role, code: member.member_code, tv: member.token_version },
    secret
  );
  const isHttps = new URL(request.url).protocol === 'https:';
  const cookie = `${COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Path=/; Max-Age=${60 * 60 * 24 * 30}; SameSite=Lax${isHttps ? '; Secure' : ''}`;

  return json(
    {
      ok: true,
      user: {
        id: member.id,
        full_name: member.full_name,
        member_code: member.member_code,
        discount_tier: member.discount_tier,
        role: member.role,
      },
    },
    200,
    { 'Set-Cookie': cookie }
  );
}

export async function handleLogout() {
  return json(
    { ok: true },
    200,
    { 'Set-Cookie': `${COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax` }
  );
}

export async function handleMe(request, env) {
  const user = await getAuthUser(request, env);
  if (!user) return json({ error: 'Chưa đăng nhập.' }, 401);
  return json({ ok: true, user });
}
