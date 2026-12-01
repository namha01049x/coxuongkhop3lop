import { checkCompliance } from '../lib/compliance.js';
import { hashPhoneVN } from '../lib/crypto.js';
import { jsonResponse, requireAuth } from '../lib/http.js';
import { searchBrainDocs } from './brain.js';

const DAILY_AI_QUOTA = 50;
const GEMINI_MODEL = 'gemini-2.5-flash';

const TONE_PREFIX = {
  women_35_55: 'Chào chị, em chia sẻ nhẹ nhàng để chị dễ chăm cơ – xương – khớp hàng ngày:',
  elder: 'Dạ con/em xin phép gửi cô/chú thông tin nhẹ nhàng, dễ hiểu:',
  for_parents: 'Chào bạn, để chăm bố mẹ khỏe khớp bền vững mà dễ uống mỗi ngày:',
  office: 'Chào anh/chị, mình tóm tắt nhanh giải pháp khoa học, tiết kiệm thời gian:',
  young: 'Chào bạn, mình chia sẻ nhanh điểm chính để bạn dễ hình dung nhé:',
};

function buildLivingProfile(existingJson, customer, rawInput) {
  let p = {};
  try {
    p = JSON.parse(existingJson || '{}');
  } catch {
    p = {};
  }
  const text = `${customer?.joint_issue || ''} ${rawInput || ''}`.toLowerCase();
  if (!p.boi_canh) {
    p.boi_canh = customer?.market_source === 'hot' ? 'Người quen/gia đình' : customer?.market_source === 'online_affiliate' ? 'Khách Online qua link' : 'Khách cần xây niềm tin';
  }
  if (/gối|lưng|cổ|vai|gáy|tê|khớp/.test(text) || !p.van_de_khop) {
    const found = rawInput.match(/(?:đau|mỏi|khô|thoái hóa|tê)\s+[^.,;\n]{2,25}/i)?.[0];
    p.van_de_khop = found || customer?.joint_issue || p.van_de_khop || 'Chăm sóc khớp chủ động';
  }
  if (/dạ dày|huyết áp|tiểu đường|tim|thuốc tây|toa thuốc/.test(text)) {
    p.benh_nen = rawInput.match(/(?:dạ dày|huyết áp|tiểu đường|tim mạch|thuốc tây)[^.,;\n]{0,25}/i)?.[0] || 'Có bệnh nền / đang dùng thuốc tây (nhắc uống cách 2h)';
  } else if (!p.benh_nen) {
    p.benh_nen = 'Chưa ghi nhận bệnh nền đặc biệt';
  }
  if (/đắt|tiền|giá|suy nghĩ|hỏi|tác dụng phụ|im lặng/.test(text)) {
    if (/đắt|tiền|giá/.test(text)) p.rao_can = 'Băn khoăn chi phí (~50k/ngày)';
    else if (/hỏi/.test(text)) p.rao_can = 'Cần hỏi ý kiến gia đình';
    else if (/tác dụng phụ/.test(text)) p.rao_can = 'Lo ngại tác dụng phụ';
    else p.rao_can = 'Đang cân nhắc thêm';
  } else if (!p.rao_can) {
    p.rao_can = 'Chưa có rào cản lớn';
  }
  p.phan_ung_dung = customer?.stage === 'converted' ? 'Đã sử dụng sản phẩm' : 'Đang tìm hiểu';
  p.diem_hen = p.diem_hen || 'Hẹn gọi/nhắn lại trong 24–48h';
  return p;
}

async function checkDailyQuota(db, memberId) {
  const row = await db
    .prepare(
      "SELECT COUNT(*) AS cnt FROM ai_conversations WHERE owner_member_id = ? AND created_at >= datetime('now', 'start of day')"
    )
    .bind(memberId)
    .first();
  return Number(row?.cnt || 0) < DAILY_AI_QUOTA;
}

async function callGeminiParts(env, parts, { temperature = 0.4, maxOutputTokens = 1500, jsonMode = false } = {}) {
  if (!env.GEMINI_API_KEY) return { text: null, error: 'no_key' };
  try {
    const generationConfig = {
      temperature,
      maxOutputTokens,
      thinkingConfig: { thinkingBudget: 0 },
    };
    if (jsonMode) generationConfig.responseMimeType = 'application/json';
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ role: 'user', parts }],
          generationConfig,
        }),
      }
    );
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      return { text: null, error: `http_${res.status}:${errBody.slice(0, 120)}` };
    }
    const data = await res.json();
    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
    return text ? { text, error: null } : { text: null, error: 'empty_candidate' };
  } catch (e) {
    return { text: null, error: `exception:${String(e?.message || e).slice(0, 80)}` };
  }
}

async function callGeminiIfConfigured(env, systemPrompt, userPrompt) {
  const res = await callGeminiParts(env, [{ text: `${systemPrompt}\n\n${userPrompt}` }]);
  return res.text;
}

function calcDaysInactive(updatedAt) {
  if (!updatedAt) return 0;
  const ts = Date.parse(String(updatedAt).replace(' ', 'T') + (String(updatedAt).includes('Z') ? '' : 'Z'));
  if (Number.isNaN(ts)) return 0;
  return Math.max(0, Math.floor((Date.now() - ts) / 86400000));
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
  const tone = ['women_35_55', 'elder', 'for_parents', 'office', 'young'].includes(body.tone) ? body.tone : 'women_35_55';
  let customerId = Number(body.customer_id || 0);

  // Auto-detect SĐT hoặc Tên khách trong đoạn chat Zalo để nhận diện khách 1 giây (S1: chỉ tìm khách của chính user)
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
  } else if (rawInput.length >= 2) {
    const { results: myCusts } = await env.DB.prepare(
      'SELECT * FROM customers WHERE owner_member_id = ? ORDER BY updated_at DESC LIMIT 50'
    )
      .bind(user.id)
      .all();
    const lowerRaw = rawInput.toLowerCase();
    detectedCustomer = (myCusts || []).find((c) => c.name && lowerRaw.includes(c.name.toLowerCase())) || null;
    if (detectedCustomer) customerId = detectedCustomer.id;
  }

  // Mở hồ sơ khách -> trả về Bộ nhớ 2 lớp (Thẻ Chân Dung Sống 6 trường + Thẻ Nhắc Nhớ 5s + 10 lượt chat gần nhất)
  if (action === 'load_customer') {
    if (!detectedCustomer) return jsonResponse({ error: 'Không tìm thấy khách hàng.' }, 404);
    const { results: chats } = await env.DB.prepare(
      'SELECT channel, raw_input, ai_suggestion, created_at FROM customer_interactions WHERE customer_id = ? AND owner_member_id = ? ORDER BY id DESC LIMIT 10'
    )
      .bind(detectedCustomer.id, user.id)
      .all();
    const profile = buildLivingProfile(detectedCustomer.living_profile_json, detectedCustomer, '');
    const daysInactive = calcDaysInactive(detectedCustomer.updated_at);
    return jsonResponse({
      ok: true,
      customer: {
        id: detectedCustomer.id,
        name: detectedCustomer.name,
        market_source: detectedCustomer.market_source,
        stage: detectedCustomer.stage,
        days_inactive: daysInactive,
        is_sleeping: daysInactive >= 21,
        living_profile: profile,
        reminder_5s: `${detectedCustomer.name} (${profile.boi_canh}) • ${profile.van_de_khop} • Rào cản: ${profile.rao_can}`,
      },
      recent_chats: chats || [],
    });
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

  // Phân tích Nhiệt kế chốt đơn & gợi ý (Gemini JSON 4 lớp WOW + Multimodal + Bộ nhớ 2 lớp + Second Brain)
  const lower = rawInput.toLowerCase();
  let thermometer = 'warm';
  if (/đặt|gửi|stk|chuyển khoản|lấy 1 bộ|bao nhiêu tiền/.test(lower)) thermometer = 'ready';
  else if (/đắt|suy nghĩ|hỏi vợ|hỏi chồng|từ từ|chưa/.test(lower)) thermometer = 'hesitant';
  else if (/đã xem|im lặng|không trả lời/.test(lower)) thermometer = 'cold';

  let profile = buildLivingProfile(detectedCustomer?.living_profile_json, detectedCustomer, rawInput);
  let recentChats = [];
  if (customerId > 0 && detectedCustomer) {
    const { results: chats } = await env.DB.prepare(
      'SELECT channel, raw_input, ai_suggestion, created_at FROM customer_interactions WHERE customer_id = ? AND owner_member_id = ? ORDER BY id DESC LIMIT 10'
    )
      .bind(customerId, user.id)
      .all();
    recentChats = chats || [];
  }

  const brainMatches = rawInput ? await searchBrainDocs(env.DB, user.id, rawInput, '') : [];
  const brainContext = brainMatches
    .slice(0, 2)
    .map((d) => `- ${d.title}: ${d.content_md.slice(0, 350)}`)
    .join('\n');

  const toneIntro = TONE_PREFIX[tone];
  let geminiWow = null;
  let aiDebugStatus = env.GEMINI_API_KEY ? 'pending' : 'no_key';
  if (env.GEMINI_API_KEY) {
    const promptText = [
      'Bạn là Zalo Copilot dinh dưỡng cơ xương khớp Herbalife.',
      'LUẬT TUYỆT ĐỐI: Sản phẩm Herbalife là thực phẩm bảo vệ sức khỏe / dinh dưỡng bổ sung, KHÔNG phải thuốc chữa bệnh (cấm nói chữa khỏi, đặc trị, thay thế thuốc). Luôn bán đúng giá niêm yết, quy đổi chi phí ~50.000đ/ngày cho Bộ Đôi Trụ Cột (Xtra-Cal + Joint Support = 31.60 PV). Nếu khách có bệnh nền/thuốc tây/toa thuốc/vỏ lọ canxi cũ: nhắc uống cách thuốc tây 2 giờ và KHÔNG khuyên bỏ đơn bác sĩ.',
      `Chế độ: ${action} | Giọng văn: ${toneIntro}`,
      `Khách hàng: ${detectedCustomer?.name || 'Khách mới'} | Thẻ Chân Dung Sống hiện tại: ${JSON.stringify(profile)}`,
      recentChats.length ? `5-10 lượt chat gần nhất:\n${recentChats.map((c) => `- Khách: ${c.raw_input} | Gợi ý: ${c.ai_suggestion}`).join('\n')}` : '',
      brainContext ? `Kinh nghiệm Second Brain nội bộ:\n${brainContext}` : '',
      `Tin nhắn / ghi chú mới nhất: ${rawInput || '[Đính kèm ảnh/voice Zalo]'}`,
      'Hãy trả về JSON chuẩn (không markdown fence) phân tích SÂU VÀ RIÊNG BIỆT đúng câu hỏi/tình huống cụ thể của khách ở trên, với cấu trúc: {"thermometer":"ready|warm|hesitant|cold","living_profile_updates":{"boi_canh":"","van_de_khop":"","benh_nen":"","rao_can":"","phan_ung_dung":"","diem_hen":""},"wow_output":{"tam_ly":"...","chien_luoc":["Bước 1: ...","Bước 2: ...","Bước 3: ..."],"mau_tin_nhan":["Mẫu 1...","Mẫu 2..."],"canh_bao":"..."}} (chỉ điền các trường living_profile_updates nếu có thông tin mới rõ ràng).',
    ]
      .filter(Boolean)
      .join('\n\n');

    const parts = [{ text: promptText }];
    if (mediaBase64 && mediaMimeType) {
      parts.push({ inlineData: { mimeType: mediaMimeType, data: mediaBase64 } });
    }
    const { text: rawJson, error: gErr } = await callGeminiParts(env, parts, {
      temperature: 0.45,
      maxOutputTokens: 1500,
      jsonMode: true,
    });
    if (rawJson) {
      try {
        const parsed = JSON.parse(rawJson.replace(/^```json\s*|\s*```$/g, '').trim());
        if (parsed?.wow_output?.mau_tin_nhan?.length) {
          geminiWow = parsed.wow_output;
          aiDebugStatus = 'gemini_ok';
          if (['ready', 'warm', 'hesitant', 'cold'].includes(parsed.thermometer)) {
            thermometer = parsed.thermometer;
          }
          if (parsed.living_profile_updates && typeof parsed.living_profile_updates === 'object') {
            for (const k of ['boi_canh', 'van_de_khop', 'benh_nen', 'rao_can', 'phan_ung_dung', 'diem_hen']) {
              const v = String(parsed.living_profile_updates[k] || '').trim();
              if (v) profile[k] = v;
            }
          }
        } else {
          aiDebugStatus = 'invalid_json_shape';
        }
      } catch {
        geminiWow = null;
        aiDebugStatus = 'json_parse_error';
      }
    } else {
      aiDebugStatus = gErr || 'empty';
    }
  }

  let suggestion = '';
  if (!geminiWow) {
    if (mediaBase64 && mediaMimeType) {
      const isAudio = mediaMimeType.startsWith('audio/');
      suggestion = `${toneIntro}\n[${isAudio ? 'Phân tích Tin nhắn Thoại Zalo' : 'Phân tích Ảnh Vỏ Lọ / Toa Thuốc'}]\n- Tuyệt đối không tự ý ngưng đơn bác sĩ đang kê.\n- Nhắc khách uống Bộ Đôi Xtra-Cal + Joint Support sau ăn và cách thuốc tây ít nhất 2 tiếng để hấp thu êm dịu.\n- Gợi ý nhắn: "Dạ cô/chú cứ giữ nguyên đơn bác sĩ nhé, mình dùng thêm dinh dưỡng xương khớp cách thuốc 2 tiếng để hỗ trợ nền xương và sụn êm hơn ạ!"`;
    } else if (action === 'deal_doctor' || (action === 'reply' && thermometer === 'hesitant')) {
      suggestion = `${toneIntro}\n[Deal Doctor - Gỡ thế bí]\n1) Hạ phòng thủ: "Em hoàn toàn hiểu băn khoăn của anh/chị."\n2) Chốt lại giá trị 3 lớp (Xương - Sụn - Cơ) và quy đổi chỉ ~50.000đ/ngày.\n3) Đề xuất lựa chọn nhẹ: "Anh/chị bắt đầu thử Bộ Đôi Trụ Cột (31.60 PV) trước 30 ngày, em đồng hành nhắc uống 1-1 mỗi tuần nhé!"`;
    } else if (action === 'wake_sleeping' || (action === 'reply' && thermometer === 'cold')) {
      suggestion = `${toneIntro}\n[Đánh thức Khách Ngủ Đông]\n"Chào ${detectedCustomer?.name || 'anh/chị'}, dạo này thời tiết thay đổi nên em nhớ tới anh/chị ngay. Em mới tổng hợp bài tập giãn khớp 5 phút buổi sáng rất nhẹ nhàng, em gửi tặng anh/chị xem thử cho đỡ mỏi nhé!"`;
    } else {
      suggestion = `${toneIntro}\n"${detectedCustomer?.name ? `Dạ ${detectedCustomer.name} ơi, ` : ''}bộ chăm sóc cơ xương khớp 3 lớp (Xtra-Cal + Joint Support) là dinh dưỡng bổ sung giúp hỗ trợ độ chắc khỏe xương và sự linh hoạt khớp. Tính ra mỗi ngày chỉ khoảng 50.000đ nhưng được em kèm sát lộ trình 1-3-7-15-25 ngày. Mình bắt đầu với Bộ Đôi Trụ Cột hay Bộ Ba tối ưu luôn ạ?"`;
    }
  }

  // Lưu Bộ nhớ 2 lớp (living_profile_json 6 trường + lượt tương tác)
  if (customerId > 0 && detectedCustomer) {
    await env.DB.prepare("UPDATE customers SET living_profile_json = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(JSON.stringify(profile), customerId)
      .run();
  }

  // Đầu ra 4 lớp WOW (Đọc vị tâm lý -> Chiến lược 3 bước -> 2-3 mẫu tin nhắn -> Đèn cảnh báo)
  const rawWow = geminiWow || {
    tam_ly:
      thermometer === 'ready'
        ? 'Khách đã thấy rõ nhu cầu và đang sẵn sàng chốt đơn.'
        : thermometer === 'hesitant'
          ? 'Khách còn lưỡng lự về chi phí hoặc tác dụng, cần hạ phòng thủ và quy đổi theo ngày.'
          : thermometer === 'cold'
            ? 'Khách đang im lặng/ngủ đông, cần mở lời bằng quà tặng giá trị 0đ không áp lực bán hàng.'
            : 'Khách đang ở trạng thái dò la, cần hỏi 2 câu khơi gợi nỗi đau vận động.',
    chien_luoc: [
      'Bước 1: Đồng cảm với tình trạng khớp & thói quen sinh hoạt của khách.',
      'Bước 2: Giải thích ngắn cơ chế 3 lớp (Xương Xtra-Cal + Sụn Joint Support + Cơ) và quy đổi ~50.000đ/ngày.',
      'Bước 3: Chốt nhẹ nhàng bằng câu hỏi 1 trong 2 (Bộ Đôi 31.60 PV hoặc Bộ Ba 55.55 PV).',
    ],
    mau_tin_nhan:
      action === 'wake_sleeping'
        ? [
            `${toneIntro}\n"Chào ${detectedCustomer?.name || 'anh/chị'}, dạo này trở trời nên em nhớ tới tình trạng ${profile.van_de_khop} của anh/chị ngay. Em mới tổng hợp bài tập giãn khớp 5 phút buổi sáng rất nhẹ, em gửi tặng anh/chị xem thử cho đỡ mỏi nhé!"`,
            `"Anh/chị ${detectedCustomer?.name || ''} ơi, bên em vừa có cẩm nang uống Canxi êm bụng không táo bón, em gửi tặng mình tham khảo thêm nha!"`,
          ]
        : [
            suggestion,
            `"${detectedCustomer?.name ? `${detectedCustomer.name} ơi, ` : ''}tính ra mỗi ngày chỉ khoảng 50.000đ như ly cà phê sáng nhưng mình chăm đủ 3 lớp Xương - Sụn - Cơ và được em kèm lịch 1-3-7-15-25. Mình bắt đầu trước Bộ Đôi Trụ Cột nhé?"`,
          ],
    canh_bao:
      /dạ dày|huyết áp|tiểu đường|thuốc tây|bệnh nền/.test(`${rawInput} ${profile.benh_nen}`.toLowerCase())
        ? '🟡 CẢNH BÁO BỆNH NỀN & TUÂN THỦ: Khách có bệnh nền/thuốc tây — nhắc uống cách thuốc bác sĩ 2 giờ, không khuyên bỏ đơn thuốc; tuyệt đối không nói "chữa khỏi/đặc trị".'
        : '🟢 ĐẠT CHUẨN TUÂN THỦ: Giữ ngôn ngữ thực phẩm bảo vệ sức khỏe và bán đúng giá niêm yết.',
  };

  // Lọc tuân thủ toàn diện cho tất cả các lớp WOW & mọi mẫu tin nhắn
  const allFlags = new Set();
  const checkedTamLy = safeCompliantAnswer(String(rawWow.tam_ly || ''));
  checkedTamLy.flags.forEach((f) => allFlags.add(f));

  const checkedChienLuoc = (Array.isArray(rawWow.chien_luoc) ? rawWow.chien_luoc : []).map((step) => {
    const c = safeCompliantAnswer(String(step || ''));
    c.flags.forEach((f) => allFlags.add(f));
    return c.text;
  });

  const checkedMsgs = (Array.isArray(rawWow.mau_tin_nhan) ? rawWow.mau_tin_nhan : []).map((msg) => {
    const c = safeCompliantAnswer(String(msg || ''));
    c.flags.forEach((f) => allFlags.add(f));
    return c.text;
  });

  const wow = {
    tam_ly: checkedTamLy.text,
    chien_luoc: checkedChienLuoc,
    mau_tin_nhan: checkedMsgs,
    canh_bao: String(rawWow.canh_bao || ''),
  };
  const finalSuggestion = wow.mau_tin_nhan[0] || suggestion;
  const finalFlags = [...allFlags];

  if (customerId > 0 && detectedCustomer) {
    await env.DB.prepare(
      'INSERT INTO customer_interactions (customer_id, owner_member_id, channel, raw_input, ai_suggestion, compliance_flags) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(customerId, user.id, 'zalo', rawInput || '[Media Zalo]', finalSuggestion, JSON.stringify(finalFlags))
      .run();
  }

  return jsonResponse({
    ok: true,
    ai_powered: Boolean(geminiWow),
    ai_status: aiDebugStatus,
    customer: detectedCustomer
      ? {
          id: detectedCustomer.id,
          name: detectedCustomer.name,
          market_source: detectedCustomer.market_source,
          stage: detectedCustomer.stage,
          days_inactive: calcDaysInactive(detectedCustomer.updated_at),
          is_sleeping: calcDaysInactive(detectedCustomer.updated_at) >= 21,
          living_profile: profile,
          reminder_5s: `${detectedCustomer.name} (${profile.boi_canh}) • ${profile.van_de_khop} • Rào cản: ${profile.rao_can}`,
        }
      : { living_profile: profile },
    recent_chats: recentChats,
    thermometer,
    daily_cost_hint: '~50.000đ/ngày',
    wow_output: wow,
    suggestion: finalSuggestion,
    compliance_flags: finalFlags,
  });
}
