import { checkCompliance } from '../lib/compliance.js';
import { hashPhoneVN } from '../lib/crypto.js';
import { jsonResponse, requireAuth } from '../lib/http.js';
import { searchBrainDocs } from './brain.js';

const DAILY_AI_QUOTA = 50;

const TONE_PREFIX = {
  elder: 'Dạ con/em xin phép gửi cô/chú (anh/chị) thông tin nhẹ nhàng, dễ hiểu:',
  office: 'Chào anh/chị, mình tóm tắt nhanh giải pháp khoa học, tiết kiệm thời gian:',
  young: 'Chào bạn, mình chia sẻ nhanh điểm chính để bạn dễ hình dung nhé:',
};

async function checkDailyQuota(db, memberId) {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM ai_conversations WHERE owner_member_id = ? AND created_at >= datetime('now', 'start of day')"
    )
    .bind(memberId)
    .first();
  return Number(row?.cnt || 0) < DAILY_AI_QUOTA;
}

async function callGeminiIfConfigured(env, systemPrompt, userPrompt) {
  if (!env.GEMINI_API_KEY) return null;
  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }] }],
          generationConfig: { temperature: 0.4, maxOutputTokens: 700 },
        }),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  } catch {
    return null;
  }
}

function safeCompliantAnswer(rawText) {
  const comp = checkCompliance(rawText);
  if (comp.ok) return { text: rawText, flags: [] };
  return {
    text: `${rawText}\n\n[Lưu ý tuân thủ: Đã tự động nhắc nhở — sản phẩm Herbalife là thực phẩm bảo vệ sức khỏe hỗ trợ dinh dưỡng, không thay thế thuốc chữa bệnh và luôn bán đúng giá niêm yết.]`,
    flags: comp.violations.map((v) => v.reason),
  };
}

/**
 * AI Tháp ưu tiên 3 tầng:
 * Tầng 1 (Sự thật gốc & Từ cấm) -> Tầng 2 (Kho Second Brain nội bộ) -> Tầng 3 (Kiến thức bổ trợ + Knowledge Gap).
 */
export async function handleAskAi(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  if (!(await checkDailyQuota(env.DB, user.id))) {
    return jsonResponse({ error: `Bạn đã dùng hết hạn mức ${DAILY_AI_QUOTA} lượt hỏi AI hôm nay (S9).` }, 429);
  }

  const body = await request.json().catch(() => ({}));
  const question = String(body.question || '').trim();
  const notebookMode = ['qa', 'summary', 'script'].includes(body.notebook_mode) ? body.notebook_mode : 'qa';
  if (!question) return jsonResponse({ error: 'Vui lòng nhập câu hỏi.' }, 400);

  const tier1Rules =
    'QUY TẮC TẦNG 1 (BẮT BUỘC): Sản phẩm Herbalife là thực phẩm bảo vệ sức khỏe / dinh dưỡng bổ sung, KHÔNG phải thuốc chữa bệnh (cấm nói chữa khỏi, đặc trị, thay thế thuốc). Luôn bán đúng giá niêm yết. Trụ cột Xtra-Cal + Joint Support = 31.60 PV (~50.000đ/ngày).';
  const modeInstr =
    notebookMode === 'summary'
      ? 'Hãy tóm tắt ngắn gọn thành 3 gạch đầu dòng dễ nhớ nhất.'
      : notebookMode === 'script'
        ? 'Hãy chuyển thành đoạn thoại tư vấn tự nhiên, ấm áp để thành viên đọc gửi thẳng cho khách hàng.'
        : 'Hãy tự tổng hợp thành câu trả lời tự nhiên, mạch lạc, dễ hiểu. KHÔNG cần trích dẫn tên tài liệu hay ghi [Nguồn: ...] vào câu trả lời.';

  // Tầng 1 & Tầng 2: Tìm trong Second Brain nội bộ (tự tổng hợp qua Gemini)
  const docs = await searchBrainDocs(env.DB, user.id, question, '');
  let tierUsed = 2;
  let answerMd = '';
  let sources = [];

  if (docs.length > 0) {
    const topDocs = docs.slice(0, 3);
    sources = topDocs.map((d) => ({ id: d.id, title: d.title, pillar: d.pillar }));
    const contextText = topDocs.map((d) => `${d.title}:\n${d.content_md}`).join('\n\n');
    const sys = `${tier1Rules}\nBạn là trợ lý chuyên môn nội bộ. Hãy đọc kỹ kiến thức nền tảng dưới đây rồi TỰ TỔNG HỢP và trả lời tự nhiên cho thành viên, không bịa thêm số liệu giá/PV, không liệt kê hay trích dẫn tên tài liệu nguồn. ${modeInstr}`;
    const geminiText = await callGeminiIfConfigured(
      env,
      sys,
      `KIẾN THỨC NỀN TẢNG:\n${contextText}\n\nCÂU HỎI CỦA THÀNH VIÊN: ${question}`
    );
    answerMd = geminiText
      ? geminiText
      : `[Theo giáo trình nội bộ]\n${topDocs.map((d) => `**${d.title}**\n${d.content_md}`).join('\n\n')}`;
  } else {
    tierUsed = 3;
    const sys = `${tier1Rules}\nBạn là trợ lý dinh dưỡng cơ xương khớp Herbalife. ${modeInstr} Trả lời ngắn gọn bằng tiếng Việt.`;
    const geminiText = await callGeminiIfConfigured(env, sys, question);
    answerMd = geminiText
      ? `[Kiến thức bổ trợ • Gemini]\n${geminiText}`
      : `[Kiến thức bổ trợ]\nCâu hỏi "${question}" chưa có bài chuyên sâu trong giáo trình nội bộ. Gợi ý nguyên tắc chuẩn: luôn tư vấn theo 3 lớp (Xương Xtra-Cal + Sụn Joint Support = 31.60 PV + Đạm F1/Omega-3), giữ ngôn ngữ thực phẩm bảo vệ sức khỏe và nhấn mạnh kiên trì 30–90 ngày (~50.000đ/ngày).`;

    await env.DB.prepare(
      "INSERT INTO knowledge_gaps (question, asked_by_member_id, ai_tier_used, status) VALUES (?, ?, 3, 'open')"
    )
      .bind(question, user.id)
      .run();
  }

  const checked = safeCompliantAnswer(answerMd);
  const convRes = await env.DB.prepare(
    'INSERT INTO ai_conversations (owner_member_id, question, answer_md, tier_used) VALUES (?, ?, ?, ?)'
  )
    .bind(user.id, question, checked.text, tierUsed)
    .run();

  return jsonResponse({
    ok: true,
    conversation_id: convRes.meta.last_row_id,
    tier_used: tierUsed,
    answer_md: checked.text,
    sources,
    compliance_flags: checked.flags,
  });
}

export async function handleAiFeedback(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const feedback = body.feedback === 'down' ? 'down' : 'up';
  const question = String(body.question || '').trim();
  const tierUsed = Number(body.tier_used || 2);

  if (!question) return jsonResponse({ error: 'Thiếu nội dung câu hỏi.' }, 400);

  await env.DB.prepare(
    "INSERT INTO knowledge_gaps (question, asked_by_member_id, ai_tier_used, feedback, status) VALUES (?, ?, ?, ?, ?)"
  )
    .bind(question, user.id, tierUsed, feedback, feedback === 'down' ? 'open' : 'resolved')
    .run();

  return jsonResponse({ ok: true });
}

export async function handleAiHistory(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const q = (url.searchParams.get('q') || '').trim();
  let query =
    'SELECT id, question, answer_md, tier_used, created_at FROM ai_conversations WHERE owner_member_id = ?';
  const params = [user.id];

  if (q) {
    query += ' AND (question LIKE ? OR answer_md LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  query += ' ORDER BY id DESC LIMIT 30';

  const { results } = await env.DB.prepare(query).bind(...params).all();
  return jsonResponse({ ok: true, history: results || [] });
}

/**
 * Zalo Copilot (4 lớp WOW): Auto-detect SĐT/tên, Thẻ Chân Dung Sống 6 trường,
 * Nhiệt kế chốt đơn, quy đổi ~50k/ngày, Giọng văn 3 tệp, Deal Doctor, Ngủ Đông, Lưu Ca Đỉnh & Cứu Ca Khó.
 */
export async function handleZaloCopilot(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || 'reply');
  const rawInput = String(body.raw_input || '').trim();
  const mediaBase64 = String(body.media_base64 || '').trim();
  const mediaMimeType = String(body.media_mime_type || '').trim();
  const tone = ['elder', 'office', 'young'].includes(body.tone) ? body.tone : 'elder';
  let customerId = Number(body.customer_id || 0);

  // Auto-detect SĐT trong đoạn chat Zalo để nhận diện khách 1 giây (S1: chỉ tìm khách của chính user)
  let detectedCustomer = null;
  const phoneMatch = rawInput.match(/(?:\+?84|0)[35789]\d{8}/);
  if (customerId > 0) {
    detectedCustomer = await env.DB.prepare(
      'SELECT * FROM customers WHERE id = ? AND owner_member_id = ?'
    )
      .bind(customerId, user.id)
      .first();
  } else if (phoneMatch) {
    const pHash = await hashPhoneVN(phoneMatch[0]);
    if (pHash) {
      detectedCustomer = await env.DB.prepare(
        'SELECT * FROM customers WHERE phone_hash = ? AND owner_member_id = ?'
      )
        .bind(pHash, user.id)
        .first();
      if (detectedCustomer) customerId = detectedCustomer.id;
    }
  }

  // Lưu Ca Đỉnh vào Sổ tay riêng của chính thành viên
  if (action === 'save_winning_case') {
    if (!rawInput) return jsonResponse({ error: 'Thiếu nội dung ca chốt đỉnh.' }, 400);
    const res = await env.DB.prepare(
      "INSERT INTO second_brain_docs (owner_member_id, pillar, title, content_md, source_type) VALUES (?, 'personal_note', ?, ?, 'text')"
    )
      .bind(user.id, `Ca Đỉnh: ${detectedCustomer?.name || 'Khách Zalo'}`, rawInput)
      .run();
    return jsonResponse({ ok: true, saved_doc_id: res.meta.last_row_id });
  }

  // Nhờ Leader trực tiếp cứu ca khó (S10: chỉ gán cho đúng Leader trên tree_path)
  if (action === 'request_rescue') {
    if (!customerId) return jsonResponse({ error: 'Vui lòng chọn khách hàng trước khi nhờ Leader cứu ca.' }, 400);
    const codes = user.tree_path.split('/').filter(Boolean).slice(0, -1).reverse();
    let leaderId = null;
    for (const code of codes) {
      const ldr = await env.DB.prepare(
        "SELECT id FROM members WHERE member_code = ? AND status = 'active' AND role IN ('leader', 'super_admin')"
      )
        .bind(code)
        .first();
      if (ldr) {
        leaderId = ldr.id;
        break;
      }
    }
    const escRes = await env.DB.prepare(
      "INSERT INTO support_escalations (customer_id, owner_member_id, assigned_leader_id, status) VALUES (?, ?, ?, 'open')"
    )
      .bind(customerId, user.id, leaderId)
      .run();

    if (leaderId) {
      await env.DB.prepare('INSERT INTO notifications (member_id, type, title, body) VALUES (?, ?, ?, ?)')
        .bind(
          leaderId,
          'care_reminder',
          `Cần cứu ca khó từ ${user.full_name}`,
          `${user.full_name} nhờ hỗ trợ ca khách hàng #${customerId}: ${rawInput.slice(0, 120)}`
        )
        .run();
    }
    return jsonResponse({ ok: true, escalation_id: escRes.meta.last_row_id, assigned_leader_id: leaderId });
  }

  if (!rawInput && !mediaBase64) {
    return jsonResponse({ error: 'Vui lòng dán tin nhắn khách hoặc tải ảnh/file ghi âm Zalo.' }, 400);
  }

  // Phân tích Nhiệt kế chốt đơn & gợi ý (hỗ trợ Gemini Multimodal cho Ảnh vỏ lọ / Toa thuốc / Voice Zalo)
  const lower = rawInput.toLowerCase();
  let thermometer = 'warm';
  if (/đặt|gửi|stk|chuyển khoản|lấy 1 bộ|bao nhiêu tiền/.test(lower)) thermometer = 'ready';
  else if (/đắt|suy nghĩ|hỏi vợ|hỏi chồng|từ từ|chưa/.test(lower)) thermometer = 'hesitant';
  else if (/đã xem|im lặng|không trả lời/.test(lower)) thermometer = 'cold';

  const toneIntro = TONE_PREFIX[tone];
  let suggestion = '';
  if (mediaBase64 && mediaMimeType) {
    let mmReply = null;
    if (env.GEMINI_API_KEY) {
      try {
        const gRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [
                {
                  role: 'user',
                  parts: [
                    {
                      text: `Bạn là Zalo Copilot dinh dưỡng xương khớp. Hãy đọc ảnh vỏ lọ/toa thuốc hoặc nghe file ghi âm Zalo này rồi gợi ý câu trả lời (${toneIntro}). LUÔN nhắc uống thực phẩm bổ sung cách thuốc tây 2 tiếng, KHÔNG khuyên bỏ đơn bác sĩ, KHÔNG nói chữa khỏi bệnh. Ghi chú thêm từ thành viên: ${rawInput}`,
                    },
                    { inlineData: { mimeType: mediaMimeType, data: mediaBase64 } },
                  ],
                },
              ],
            }),
          }
        );
        if (gRes.ok) {
          const gData = await gRes.json();
          mmReply = gData?.candidates?.[0]?.content?.parts?.[0]?.text || null;
        }
      } catch {
        mmReply = null;
      }
    }
    const isAudio = mediaMimeType.startsWith('audio/');
    suggestion =
      mmReply ||
      `${toneIntro}\n[${isAudio ? 'Phân tích Tin nhắn Thoại Zalo' : 'Phân tích Ảnh Vỏ Lọ / Toa Thuốc'}]\n- Tuyệt đối không tự ý ngưng đơn bác sĩ đang kê.\n- Nhắc khách uống Bộ Đôi Xtra-Cal + Joint Support sau ăn và cách thuốc tây ít nhất 2 tiếng để hấp thu êm dịu.\n- Gợi ý nhắn: "Dạ cô/chú cứ giữ nguyên đơn bác sĩ nhé, mình dùng thêm dinh dưỡng xương khớp cách thuốc 2 tiếng để hỗ trợ nền xương và sụn êm hơn ạ!"`;
  } else if (action === 'deal_doctor') {
    suggestion = `${toneIntro}\n[Deal Doctor - Gỡ thế bí]\n1) Hạ phòng thủ: "Em hoàn toàn hiểu băn khoăn của anh/chị."\n2) Chốt lại giá trị 3 lớp (Xương - Sụn - Cơ) và quy đổi chỉ ~50.000đ/ngày.\n3) Đề xuất lựa chọn nhẹ: "Anh/chị bắt đầu thử Bộ Đôi Trụ Cột (31.60 PV) trước 30 ngày, em đồng hành nhắc uống 1-1 mỗi tuần nhé!"`;
  } else if (action === 'wake_sleeping') {
    suggestion = `${toneIntro}\n[Đánh thức Khách Ngủ Đông]\n"Chào ${detectedCustomer?.name || 'anh/chị'}, dạo này thời tiết thay đổi nên em nhớ tới anh/chị ngay. Em mới tổng hợp bài tập giãn khớp 5 phút buổi sáng rất nhẹ nhàng, em gửi tặng anh/chị xem thử cho đỡ mỏi nhé!"`;
  } else {
    suggestion = `${toneIntro}\n"${detectedCustomer?.name ? `Dạ ${detectedCustomer.name} ơi, ` : ''}bộ chăm sóc cơ xương khớp 3 lớp (Xtra-Cal + Joint Support) là dinh dưỡng bổ sung giúp hỗ trợ độ chắc khỏe xương và sự linh hoạt khớp. Tính ra mỗi ngày chỉ khoảng 50.000đ nhưng được em kèm sát lộ trình 1-3-7-15-25 ngày. Mình bắt đầu với Bộ Đôi Trụ Cột hay Bộ Ba tối ưu luôn ạ?"`;
  }

  const checked = safeCompliantAnswer(suggestion);
  if (customerId > 0 && detectedCustomer) {
    await env.DB.prepare(
      'INSERT INTO customer_interactions (customer_id, owner_member_id, channel, raw_input, ai_suggestion, compliance_flags) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(customerId, user.id, 'zalo', rawInput, checked.text, JSON.stringify(checked.flags))
      .run();
  }

  const profile = detectedCustomer
    ? JSON.parse(detectedCustomer.living_profile_json || '{}')
    : { detected_phone: phoneMatch ? phoneMatch[0] : null };

  return jsonResponse({
    ok: true,
    customer: detectedCustomer
      ? {
          id: detectedCustomer.id,
          name: detectedCustomer.name,
          market_source: detectedCustomer.market_source,
          stage: detectedCustomer.stage,
          living_profile: profile,
        }
      : null,
    thermometer,
    daily_cost_hint: '~50.000đ/ngày',
    suggestion: checked.text,
    compliance_flags: checked.flags,
  });
}
