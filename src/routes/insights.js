import { checkCompliance } from '../lib/compliance.js';
import { isLeaderOrAdmin, jsonResponse, requireAuth } from '../lib/http.js';

const QUICK_CUES = {
  price: {
    cue: 'Chuyển sang giá trị/ngày (~50k/ngày) & 3 lớp bảo vệ',
    script:
      'Dạ tính ra mỗi ngày chỉ khoảng 50.000đ như một tô phở sáng nhưng mình chăm đủ 3 lớp Xương - Sụn - Cơ. Anh/chị bắt đầu trước Bộ Đôi 31.60 PV để cảm nhận nhẹ nhàng nhé!',
  },
  family: {
    cue: 'Đồng cảm + Cho mượn tài liệu PDF gửi người thân xem cùng',
    script:
      'Dạ rất nên hỏi ý kiến gia đình ạ! Em gửi ngay bản PDF giải thích thành phần & hóa đơn VAT chuẩn để anh/chị đưa người nhà xem cho yên tâm nhé.',
  },
  side_effect: {
    cue: 'Khẳng định đây là thực phẩm bảo vệ sức khỏe, không phải thuốc giảm đau',
    script:
      'Dạ sản phẩm Herbalife là thực phẩm bảo vệ sức khỏe bổ sung Canxi & Glucosamine hỗ trợ dinh dưỡng, không phải thuốc chữa bệnh nên rất êm dạ dày khi uống sau ăn ạ.',
  },
  callback: {
    cue: 'Khóa lịch hẹn cụ thể + gửi quà 0đ giữ kết nối',
    script:
      'Dạ vâng, em không làm phiền giờ anh/chị đang bận. Tối nay 20h hoặc sáng mai 9h em gọi lại 5 phút gửi bài tập giãn khớp tặng anh/chị nhé?',
  },
};

function getIsoWeekKey(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const year = d.getUTCFullYear();
  const start = new Date(Date.UTC(year, 0, 1));
  const week = Math.ceil(((d - start) / 86400000 + start.getUTCDay() + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

/**
 * Live Call Copilot: Phân tích transcript/tình huống nhanh khi đang nghe loa ngoài 1 điện thoại.
 */
export async function handleLiveCallCopilot(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const transcript = String(body.transcript || '').trim();
  const quickKey = String(body.quick_situation || '');
  const customerId = Number(body.customer_id || 0);

  let selected = QUICK_CUES[quickKey] || null;
  if (!selected) {
    const lower = transcript.toLowerCase();
    if (/đắt|tiền|giá|cao/.test(lower)) selected = QUICK_CUES.price;
    else if (/vợ|chồng|con|gia đình|hỏi/.test(lower)) selected = QUICK_CUES.family;
    else if (/thuốc|tác dụng phụ|dạ dày|gan|thận/.test(lower)) selected = QUICK_CUES.side_effect;
    else if (/bận|gọi lại|lúc khác/.test(lower)) selected = QUICK_CUES.callback;
    else {
      selected = {
        cue: 'Đặt câu hỏi khơi gợi + Neo 3 lớp Xương - Sụn - Cơ',
        script:
          'Dạ anh/chị đang thấy mỏi nhất lúc leo cầu thang hay khi mới ngủ dậy ạ? Bên em có giải pháp dinh dưỡng 3 lớp hỗ trợ xương chắc, khớp êm chỉ khoảng 50.000đ/ngày.',
      };
    }
  }

  const comp = checkCompliance(selected.script);
  const finalScript = comp.ok
    ? selected.script
    : 'Sản phẩm là thực phẩm bảo vệ sức khỏe hỗ trợ dinh dưỡng cơ xương khớp, bán đúng giá niêm yết.';

  if (customerId > 0) {
    const cust = await env.DB.prepare('SELECT id FROM customers WHERE id = ? AND owner_member_id = ?')
      .bind(customerId, user.id)
      .first();
    if (cust) {
      await env.DB.prepare(
        "INSERT INTO customer_interactions (customer_id, owner_member_id, channel, raw_input, ai_suggestion, compliance_flags) VALUES (?, ?, 'call', ?, ?, '[]')"
      )
        .bind(cust.id, user.id, transcript || `[Quick: ${quickKey}]`, finalScript)
        .run();
    }
  }

  return jsonResponse({ ok: true, cue: selected.cue, script: finalScript });
}

/**
 * Phòng Tập Thực Chiến (AI Roleplay): Chấm điểm 1-1 bài tập xử lý từ chối & tư vấn 3 lớp.
 */
export async function handleAiRoleplay(request, env) {
  const { errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const persona = ['hot', 'warm', 'cold'].includes(body.persona) ? body.persona : 'warm';
  const reply = String(body.member_reply || '').trim();
  if (!reply) return jsonResponse({ error: 'Vui lòng nhập câu trả lời thực hành của bạn.' }, 400);

  const comp = checkCompliance(reply);
  if (!comp.ok) {
    return jsonResponse({
      ok: true,
      score: 25,
      passed: false,
      feedback: [
        `VI PHẠM TUÂN THỦ: ${comp.violations.map((v) => v.reason).join('; ')}. Tuyệt đối không dùng từ chữa khỏi/đặc trị hoặc giảm giá trái quy định!`,
      ],
      next_customer_prompt: 'Khách phản ứng: "Nghe bạn nói như thuốc chữa bệnh vậy, có an toàn không?"',
    });
  }

  const lower = reply.toLowerCase();
  let score = 40;
  const feedback = [];

  if (/hiểu|đồng cảm|chia sẻ|băn khoăn|cảm ơn/.test(lower)) {
    score += 15;
    feedback.push('+15đ: Có bước đồng cảm, hạ phòng thủ tốt (chuẩn Blair Singer).');
  } else {
    feedback.push('Cần thêm câu đồng cảm ở đầu (VD: "Em rất hiểu băn khoăn của anh/chị...").');
  }

  if (/3 lớp|xương|sụn|cơ|xtra-cal|joint|dinh dưỡng/.test(lower)) {
    score += 20;
    feedback.push('+20đ: Giải thích rõ cơ chế dinh dưỡng 3 lớp & trụ cột.');
  } else {
    feedback.push('Nên nhắc thêm cơ chế 3 lớp (Xương - Sụn - Cơ) để khách thấy khác biệt.');
  }

  if (/50|50k|ngày|30 ngày|bộ đôi|bộ ba|\?/.test(lower)) {
    score += 25;
    feedback.push('+25đ: Biết quy đổi ~50k/ngày hoặc đặt câu hỏi dẫn dắt chốt 1 trong 2.');
  } else {
    feedback.push('Nên quy đổi chi phí theo ngày (~50k/ngày) và kết bằng câu hỏi lựa chọn.');
  }

  const nextPromptMap = {
    hot: 'Khách phản hồi: "Ok nghe hợp lý đấy, vậy tháng đầu dùng Bộ Đôi hay Bộ Ba thì vừa?"',
    warm: 'Khách phản hồi: "Thế dùng bao lâu thì bắt đầu thấy đỡ mỏi khớp vậy bạn?"',
    cold: 'Khách phản hồi: "Để mình xem thêm thông tin đã rồi có gì mình nhắn lại sau nhé."',
  };

  return jsonResponse({
    ok: true,
    score: Math.min(100, score),
    passed: score >= 70,
    feedback,
    next_customer_prompt: nextPromptMap[persona],
  });
}

/**
 * Tổng hợp Bản tin Giải phẫu Tuần vào weekly_insights (dùng cho Cron Chủ nhật hoặc Leader bấm tổng hợp).
 */
export async function generateWeeklyInsights(env, nowMs = Date.now()) {
  const weekKey = getIsoWeekKey(nowMs);
  const { results: gaps } = await env.DB.prepare(
    "SELECT question FROM knowledge_gaps WHERE created_at >= datetime('now', '-7 days') ORDER BY id DESC LIMIT 5"
  ).all();
  const { results: calls } = await env.DB.prepare(
    "SELECT raw_input FROM customer_interactions WHERE created_at >= datetime('now', '-7 days') ORDER BY id DESC LIMIT 10"
  ).all();
  const { results: topScripts } = await env.DB.prepare(
    "SELECT title FROM content_scripts WHERE category IN ('objection', 'consult_step') ORDER BY id ASC LIMIT 3"
  ).all();

  const topObjections = [
    ...(gaps || []).map((g) => g.question),
    ...(calls || []).slice(0, 3).map((c) => c.raw_input.slice(0, 80)),
  ].slice(0, 5);
  const topClosing = (topScripts || []).map((s) => s.title);

  const summaryMd =
    `Bản tin Tuần ${weekKey}: Ghi nhận ${gaps?.length || 0} lỗ hổng tri thức mới và ${calls?.length || 0} tương tác Zalo/Call. ` +
    `Leader nên ôn lại cho đội nhóm mẫu chốt ~50k/ngày và 3 bước xử lý từ chối.`;

  await env.DB.prepare(
    `INSERT INTO weekly_insights (week_key, top_objections_json, top_closing_scripts_json, summary_md)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(week_key) DO UPDATE SET
       top_objections_json = excluded.top_objections_json,
       top_closing_scripts_json = excluded.top_closing_scripts_json,
       summary_md = excluded.summary_md`
  )
    .bind(weekKey, JSON.stringify(topObjections), JSON.stringify(topClosing), summaryMd)
    .run();

  return { week_key: weekKey, top_objections: topObjections, top_closing: topClosing, summary_md: summaryMd };
}

export async function handleGetWeeklyInsights(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới xem được Bản tin Giải phẫu Tuần.' }, 403);
  }

  const { results } = await env.DB.prepare(
    'SELECT * FROM weekly_insights ORDER BY created_at DESC LIMIT 6'
  ).all();
  return jsonResponse({ ok: true, insights: results || [] });
}

export async function handleRunWeeklyInsights(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới tạo được Bản tin Tuần.' }, 403);
  }
  const report = await generateWeeklyInsights(env);
  return jsonResponse({ ok: true, report });
}
