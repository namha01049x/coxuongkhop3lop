import { checkCompliance } from '../lib/compliance.js';
import { hashPhoneVN } from '../lib/crypto.js';
import { jsonResponse, requireAuth } from '../lib/http.js';
import { searchBrainDocs } from './brain.js';

const DAILY_AI_QUOTA = 50;
const GEMINI_MODELS = [
  'gemini-3.8-flash',
  'gemini-4-neon',
  'gemini-4-hydrogen',
  'gemini-3.5-flash-lite',
  'gemini-2.5-flash-lite',
];

function shortName(fullName) {
  const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);
  return parts.length > 0 ? parts[parts.length - 1] : '';
}

function addressAs(tone, fullName) {
  const name = shortName(fullName);
  if (tone === 'elder') return name ? `cô/chú ${name}` : 'cô/chú';
  if (tone === 'women_35_55') return name ? `chị ${name}` : 'chị';
  return name ? `anh/chị ${name}` : 'anh/chị';
}

async function discoverGeminiModel(apiKey) {
  try {
    const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`);
    if (!res.ok) return null;
    const data = await res.json();
    const models = (data?.models || [])
      .filter((m) => Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
      .map((m) => String(m.name || '').replace(/^models\//, ''))
      .filter((id) => id.startsWith('gemini-') && !id.includes('embedding') && !id.includes('image'));
    const preferred =
      models.find((id) => id.includes('flash') && !id.includes('2.5-flash')) ||
      models.find((id) => id.includes('neon') || id.includes('hydrogen') || id.includes('argon')) ||
      models[0] ||
      null;
    return preferred;
  } catch {
    return null;
  }
}

async function callGeminiOnce(apiKey, model, parts, { temperature, maxOutputTokens, jsonMode, useThinkingConfig }) {
  const generationConfig = { temperature, maxOutputTokens };
  if (useThinkingConfig) generationConfig.thinkingConfig = { thinkingBudget: 0 };
  if (jsonMode) generationConfig.responseMimeType = 'application/json';

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`,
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
    return { text: null, status: res.status, error: `http_${res.status}:${errBody.slice(0, 120)}` };
  }
  const data = await res.json();
  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text || null;
  return text ? { text, status: 200, error: null } : { text: null, status: 200, error: 'empty_candidate' };
}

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
  if (!env.GEMINI_API_KEY) return { text: null, model: null, error: 'no_key' };
  let lastErr = 'unknown';
  try {
    for (const model of GEMINI_MODELS) {
      const r1 = await callGeminiOnce(env.GEMINI_API_KEY, model, parts, {
        temperature,
        maxOutputTokens,
        jsonMode,
        useThinkingConfig: false,
      });
      if (r1.text) return { text: r1.text, model, error: null };
      lastErr = r1.error || 'empty';
      // Nếu lỗi do key (401/403) hoặc hết quota (429), dừng ngay không cần thử model khác
      if (r1.status === 401 || r1.status === 403 || r1.status === 429) {
        return { text: null, model: null, error: lastErr };
      }
    }
    // Tự động dò danh sách model đang được Google mở cho API key này nếu các tên cố định đều 404
    const discovered = await discoverGeminiModel(env.GEMINI_API_KEY);
    if (discovered && !GEMINI_MODELS.includes(discovered)) {
      const r2 = await callGeminiOnce(env.GEMINI_API_KEY, discovered, parts, {
        temperature,
        maxOutputTokens,
        jsonMode,
        useThinkingConfig: false,
      });
      if (r2.text) return { text: r2.text, model: discovered, error: null };
      lastErr = `${discovered}:${r2.error || 'empty'}`;
    }
    return { text: null, model: null, error: lastErr };
  } catch (e) {
    return { text: null, model: null, error: `exception:${String(e?.message || e).slice(0, 80)}` };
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
  const threadId = String(body.thread_id || '').trim() || crypto.randomUUID();
  const notebookMode = ['qa', 'summary', 'script'].includes(body.notebook_mode) ? body.notebook_mode : 'qa';
  if (!question) return jsonResponse({ error: 'Vui lòng nhập câu hỏi.' }, 400);

  // Nạp tối đa 4 lượt hỏi-đáp gần nhất trong cùng cuộc trò chuyện để giữ ngữ cảnh như Gemini
  const { results: prevTurns } = await env.DB.prepare(
    'SELECT question, answer_md FROM ai_conversations WHERE owner_member_id = ? AND thread_id = ? ORDER BY id DESC LIMIT 4'
  )
    .bind(user.id, threadId)
    .all();
  const threadContext = (prevTurns || [])
    .slice()
    .reverse()
    .map((t) => `Người dùng: ${t.question}\nTrợ lý: ${t.answer_md}`)
    .join('\n\n');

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
      `KIẾN THỨC NỀN TẢNG:\n${contextText}${threadContext ? `\n\nNGỮ CẢNH CUỘC TRÒ CHUYỆN TRƯỚC ĐÓ:\n${threadContext}` : ''}\n\nCÂU HỎI HIỆN TẠI CỦA THÀNH VIÊN: ${question}`
    );
    answerMd = geminiText
      ? geminiText
      : `[Theo giáo trình nội bộ]\n${topDocs.map((d) => `**${d.title}**\n${d.content_md}`).join('\n\n')}`;
  } else {
    tierUsed = 3;
    const sys = `${tier1Rules}\nBạn là trợ lý dinh dưỡng cơ xương khớp Herbalife. ${modeInstr} Trả lời ngắn gọn bằng tiếng Việt.`;
    const promptWithContext = threadContext
      ? `NGỮ CẢNH CUỘC TRÒ CHUYỆN TRƯỚC ĐÓ:\n${threadContext}\n\nCÂU HỎI HIỆN TẠI: ${question}`
      : question;
    const geminiText = await callGeminiIfConfigured(env, sys, promptWithContext);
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
    'INSERT INTO ai_conversations (owner_member_id, thread_id, question, answer_md, tier_used) VALUES (?, ?, ?, ?, ?)'
  )
    .bind(user.id, threadId, question, checked.text, tierUsed)
    .run();

  return jsonResponse({
    ok: true,
    conversation_id: convRes.meta.last_row_id,
    thread_id: threadId,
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
    "SELECT id, COALESCE(thread_id, 'legacy-' || id) AS thread_id, thread_title, question, answer_md, tier_used, created_at FROM ai_conversations WHERE owner_member_id = ?";
  const params = [user.id];

  if (q) {
    query += ' AND (question LIKE ? OR answer_md LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  query += ' ORDER BY id DESC LIMIT 100';

  const { results } = await env.DB.prepare(query).bind(...params).all();
  const rows = results || [];

  const threadMap = new Map();
  for (const row of rows) {
    const tid = row.thread_id || `legacy-${row.id}`;
    if (!threadMap.has(tid)) {
      threadMap.set(tid, {
        thread_id: tid,
        title: row.thread_title || row.question,
        created_at: row.created_at,
        updated_at: row.created_at,
        messages: [],
      });
    }
    const bucket = threadMap.get(tid);
    if (row.thread_title) bucket.custom_title = row.thread_title;
    bucket.messages.push(row);
  }
  const threads = Array.from(threadMap.values()).map((t) => {
    t.messages.sort((a, b) => a.id - b.id);
    t.title = t.custom_title || t.messages[0]?.question || t.title;
    t.created_at = t.messages[0]?.created_at || t.created_at;
    delete t.custom_title;
    return t;
  });

  return jsonResponse({ ok: true, history: rows, threads });
}

export async function handleAiThreadAction(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || '');
  const threadId = String(body.thread_id || '').trim();
  if (!threadId) return jsonResponse({ error: 'Thiếu mã cuộc trò chuyện.' }, 400);

  const isLegacy = threadId.startsWith('legacy-');
  const legacyId = isLegacy ? Number(threadId.replace('legacy-', '')) : 0;

  if (action === 'rename') {
    const title = String(body.title || '').trim();
    if (!title) return jsonResponse({ error: 'Vui lòng nhập tên cuộc trò chuyện.' }, 400);
    if (isLegacy && legacyId > 0) {
      await env.DB.prepare(
        'UPDATE ai_conversations SET thread_id = ?, thread_title = ? WHERE owner_member_id = ? AND id = ?'
      )
        .bind(threadId, title.slice(0, 120), user.id, legacyId)
        .run();
    } else {
      await env.DB.prepare(
        'UPDATE ai_conversations SET thread_title = ? WHERE owner_member_id = ? AND thread_id = ?'
      )
        .bind(title.slice(0, 120), user.id, threadId)
        .run();
    }
    return jsonResponse({ ok: true, title: title.slice(0, 120) });
  }

  if (action === 'delete') {
    if (isLegacy && legacyId > 0) {
      await env.DB.prepare('DELETE FROM ai_conversations WHERE owner_member_id = ? AND id = ?')
        .bind(user.id, legacyId)
        .run();
    } else {
      await env.DB.prepare('DELETE FROM ai_conversations WHERE owner_member_id = ? AND thread_id = ?')
        .bind(user.id, threadId)
        .run();
    }
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ error: 'Hành động không hợp lệ.' }, 400);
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
      'SELECT channel, raw_input, ai_suggestion, created_at FROM customer_interactions WHERE customer_id = ? AND owner_member_id = ? ORDER BY id DESC LIMIT 50'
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

  // Lưu đúng 1 mẫu tin nhắn thành viên đã bấm Copy vào lịch sử khách hàng
  if (action === 'select_reply') {
    if (!customerId || !detectedCustomer) {
      return jsonResponse({ error: 'Chưa xác định được khách hàng.' }, 400);
    }
    const selectedReply = String(body.selected_reply || '').trim();
    if (!selectedReply) {
      return jsonResponse({ error: 'Thiếu nội dung mẫu tin nhắn đã chọn.' }, 400);
    }
    let interactionId = Number(body.interaction_id || 0);
    if (interactionId > 0) {
      const upd = await env.DB.prepare(
        'UPDATE customer_interactions SET ai_suggestion = ? WHERE id = ? AND customer_id = ? AND owner_member_id = ?'
      )
        .bind(selectedReply, interactionId, customerId, user.id)
        .run();
      if (!upd.meta?.changes) interactionId = 0;
    }
    if (!interactionId) {
      const storedInput = rawInput || '[Media Zalo]';
      const ins = await env.DB.prepare(
        'INSERT INTO customer_interactions (customer_id, owner_member_id, channel, raw_input, ai_suggestion, compliance_flags) VALUES (?, ?, ?, ?, ?, ?)'
      )
        .bind(customerId, user.id, 'zalo', storedInput, selectedReply, '[]')
        .run();
      interactionId = Number(ins.meta?.last_row_id || 0);
    }
    const { results: chats } = await env.DB.prepare(
      'SELECT id, channel, raw_input, ai_suggestion, created_at FROM customer_interactions WHERE customer_id = ? AND owner_member_id = ? ORDER BY id DESC LIMIT 50'
    )
      .bind(customerId, user.id)
      .all();
    return jsonResponse({ ok: true, interaction_id: interactionId, recent_chats: chats || [] });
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
      'SELECT channel, raw_input, ai_suggestion, created_at FROM customer_interactions WHERE customer_id = ? AND owner_member_id = ? ORDER BY id DESC LIMIT 50'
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
  const callerName = addressAs(tone, detectedCustomer?.name);
  let geminiWow = null;
  let aiModelUsed = null;
  let aiDebugStatus = env.GEMINI_API_KEY ? 'pending' : 'no_key';
  if (env.GEMINI_API_KEY) {
    const promptText = [
      'Bạn là chuyên gia tư vấn dinh dưỡng cơ xương khớp thực chiến trên Zalo (văn phong đời thường, ấm áp, tinh tế như người thật nhắn tin cho người quen — TUYỆT ĐỐI KHÔNG viết kiểu văn mẫu, không mở đầu sáo rỗng, không gọi cả họ và tên).',
      'NGUYÊN TẮC CHỐT ĐƠN ZALO ĐỈNH CAO:\n1) Nếu khách mới kể triệu chứng/đau mỏi: Mẫu 1 KHÔNG được vội vàng chào bán hay liệt kê tên sản phẩm ngay — hãy đồng cảm thật lòng, cho 1 mẹo chườm/giãn cơ làm dịu ngay tối nay, và hỏi 1 câu ngắn để khách muốn nhắn lại.\n2) Mẫu 2 mới là bước dẫn nhẹ sang giải pháp dinh dưỡng 3 lớp (~50.000đ/ngày cho Bộ Đôi Trụ Cột Xtra-Cal + Joint Support = 31.60 PV) hoặc xử lý rào cản giá/gia đình.\n3) Nếu khách có bệnh nền/thuốc tây/toa thuốc: nhắc uống cách thuốc tây 2 giờ, không khuyên bỏ đơn bác sĩ.\n4) TUYỆT ĐỐI không dùng từ chữa khỏi, đặc trị, thay thế thuốc; luôn giữ đúng giá niêm yết.',
      `Cách xưng hô với khách: "${callerName}" | Tệp giọng văn: ${tone} | Chế độ: ${action}`,
      `Hồ sơ khách hàng: ${JSON.stringify(profile)}`,
      recentChats.length ? `5-10 lượt chat gần nhất:\n${recentChats.map((c) => `- Khách: ${c.raw_input} | Gợi ý: ${c.ai_suggestion}`).join('\n')}` : '',
      brainContext ? `Kinh nghiệm Second Brain nội bộ:\n${brainContext}` : '',
      `Tin nhắn mới nhất của khách: ${rawInput || '[Đính kèm ảnh/voice Zalo]'}`,
      'Trả về JSON chuẩn (không markdown fence): {"thermometer":"ready|warm|hesitant|cold","living_profile_updates":{"boi_canh":"","van_de_khop":"","benh_nen":"","rao_can":"","phan_ung_dung":"","diem_hen":""},"wow_output":{"tam_ly":"Đọc vị ngắn gọn, sắc bén tâm lý thật của khách lúc này","chien_luoc":["Bước 1: ...","Bước 2: ...","Bước 3: ..."],"mau_tin_nhan":["Mẫu 1 (tin nhắn Zalo 2-4 dòng tự nhiên, khiến khách muốn trả lời ngay)","Mẫu 2 (tin nhắn dẫn nhẹ hoặc chốt mềm ~50.000đ/ngày)"],"canh_bao":"..."}}',
    ]
      .filter(Boolean)
      .join('\n\n');

    const parts = [{ text: promptText }];
    if (mediaBase64 && mediaMimeType) {
      parts.push({ inlineData: { mimeType: mediaMimeType, data: mediaBase64 } });
    }
    const { text: rawJson, model: usedModel, error: gErr } = await callGeminiParts(env, parts, {
      temperature: 0.45,
      maxOutputTokens: 1500,
      jsonMode: true,
    });
    if (rawJson) {
      try {
        const parsed = JSON.parse(rawJson.replace(/^```json\s*|\s*```$/g, '').trim());
        if (parsed?.wow_output?.mau_tin_nhan?.length) {
          geminiWow = parsed.wow_output;
          aiModelUsed = usedModel;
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

function buildSmartFallbackWow({ rawInput, action, thermometer, tone, customer, profile, mediaBase64, mediaMimeType }) {
  const lower = (rawInput || '').toLowerCase();
  const cName = addressAs(tone, customer?.name);

  if (mediaBase64 && mediaMimeType) {
    const isAudio = mediaMimeType.startsWith('audio/');
    return {
      tam_ly: isAudio ? 'Khách gửi ghi âm kể trực tiếp tình trạng — cần lắng nghe kỹ và phản hồi ấm áp, an toàn trước khi tư vấn.' : 'Khách gửi ảnh vỏ lọ/toa thuốc để đối chiếu — khách rất cẩn thận và sợ dùng trùng hoặc phản tác dụng.',
      chien_luoc: [
        'Bước 1: Ghi nhận kỹ loại sản phẩm/đơn thuốc khách đang dùng, khẳng định không bỏ đơn bác sĩ.',
        'Bước 2: Hướng dẫn uống dinh dưỡng cách thuốc tây ít nhất 2 tiếng sau ăn cho êm bụng.',
        'Bước 3: Chốt nhẹ lộ trình thử 30 ngày (~50.000đ/ngày) kèm nhắc giờ uống mỗi ngày.',
      ],
      mau_tin_nhan: [
        `Em xem kỹ rồi ${cName} ơi, đơn bác sĩ đang kê ${cName} cứ giữ nguyên nhé, đừng ngưng nha. Phần dinh dưỡng bên em lành tính nên chỉ cần uống sau ăn và cách thuốc tây 2 tiếng cho êm bụng thôi ạ.`,
        `Để dễ theo dõi nhất, ${cName} thử trước 30 ngày (~50.000đ/ngày) xem cơ thể êm dịu hơn không, em sẽ nhắn nhắc giờ uống cách thuốc cho ${cName} mỗi ngày luôn nhé!`,
      ],
      canh_bao: '🟡 CẢNH BÁO BỆNH NỀN & TUÂN THỦ: Nhắc uống cách thuốc bác sĩ 2 giờ, không khuyên bỏ đơn thuốc; tuyệt đối không nói "chữa khỏi/đặc trị".',
    };
  }

  if (action === 'wake_sleeping' || (action === 'reply' && thermometer === 'cold')) {
    return {
      tam_ly: 'Khách đang im lặng/ngủ đông — nếu nhắn hỏi mua hàng sẽ bị bơ ngay. Cần mở lời bằng sự quan tâm thật lòng hoặc món quà nhỏ 0đ.',
      chien_luoc: [
        `Bước 1: Hỏi thăm tự nhiên gắn với tình trạng "${profile.van_de_khop}" của khách.`,
        'Bước 2: Tặng bài tập giãn khớp 5 phút miễn phí không kèm bán hàng.',
        'Bước 3: Chờ khách trả lời rồi mới hỏi thăm tiến triển.',
      ],
      mau_tin_nhan: [
        `Chào ${cName}, mấy nay thời tiết thay đổi tự dưng em nhớ tới ${cName} quá. Không biết dạo này chỗ ${profile.van_de_khop} của ${cName} có đỡ mỏi hơn đợt trước chưa ạ?`,
        `À em mới lưu được bài tập giãn nhẹ 5 phút buổi sáng giúp đỡ cứng khớp lúc mới ngủ dậy, em gửi ${cName} xem thử cho đỡ mỏi nhé!`,
      ],
      canh_bao: '🟢 ĐẠT CHUẨN TUÂN THỦ: Mở lời tự nhiên, không ép mua, giữ ngôn ngữ thực phẩm bảo vệ sức khỏe.',
    };
  }

  if (action === 'deal_doctor' || (action === 'reply' && thermometer === 'hesitant')) {
    const isFamily = /hỏi vợ|hỏi chồng|hỏi con|gia đình/.test(lower);
    return {
      tam_ly: isFamily
        ? 'Khách ngại tự quyết định hoặc sợ người nhà phản đối vì chưa hiểu rõ giá trị so với chi phí.'
        : 'Khách thấy tổng tiền hơi cao hoặc chưa tin hiệu quả — cần hạ phòng thủ và chia nhỏ giá trị theo ngày (~50.000đ/ngày).',
      chien_luoc: [
        'Bước 1: Đồng cảm thật lòng, tuyệt đối không tranh luận đúng sai.',
        isFamily ? 'Bước 2: Gửi 3 ý ngắn gọn để khách dễ nói lại với người nhà.' : 'Bước 2: Quy đổi chi phí ~50.000đ/ngày kèm giá trị chăm sóc 1-1.',
        'Bước 3: Mở đường lùi nhẹ nhàng bằng gói khởi đầu 30 ngày.',
      ],
      mau_tin_nhan: [
        `Em hiểu mà ${cName}, mới nghe tổng bộ ai cũng đắn đo giống ${cName} hết á. Nhưng tính ra mỗi ngày chỉ tầm 50.000đ như ly cà phê sáng mà mình chăm đủ nền xương sụn và có em theo sát nhắc uống từng tuần luôn.`,
        isFamily
          ? `${cName} cứ bàn thêm với gia đình cho thoải mái nhé. Em nhắn gọn 3 ý chính về thành phần & cách dùng an toàn để ${cName} đưa người nhà xem qua cho yên tâm nha!`
          : `Hay ${cName} đừng lấy nhiều vội, cứ thử trước Bộ Đôi 30 ngày xem khớp có nhẹ nhàng hơn không đã nhé?`,
      ],
      canh_bao: '🟢 ĐẠT CHUẨN TUÂN THỦ: Bán đúng giá niêm yết, tuyệt đối không giảm giá phá giá.',
    };
  }

  // Tin nhắn tư vấn thực chiến: Mẫu 1 tạo thiện cảm & khiến khách muốn trả lời; Mẫu 2 mới dẫn giải pháp
  if (/cơ|co cứng|mỏi cơ|nhức cơ|chuột rút/.test(lower)) {
    return {
      tam_ly: 'Khách đang khó chịu vì đau nhức/co cứng cơ và muốn biết cách xử lý ngay. Nếu vội bán sản phẩm lúc này khách sẽ đề phòng và im lặng.',
      chien_luoc: [
        'Bước 1: Chỉ ngay mẹo chườm ấm & thả lỏng tại nhà để khách thấy mình thật sự muốn giúp (tạo thiện cảm).',
        'Bước 2: Hỏi 1 câu ngắn về vị trí & thời điểm đau để khách mở lòng nhắn tiếp.',
        'Bước 3: Khi khách trả lời, dẫn nhẹ sang thiếu hụt Đạm nuôi cơ + Canxi/khoáng chất (~50.000đ/ngày).',
      ],
      mau_tin_nhan: [
        `${cName} ơi, lúc cơ đang co cứng nhức mỏi thế này, tối nay ${cName} thử chườm ấm chỗ đau tầm 15 phút rồi duỗi nhẹ cho máu lưu thông xem sao nhé. Mà ${cName} hay bị nhức vùng lưng, vai gáy hay bắp chân vậy ạ?`,
        `À ${cName} để ý thêm nhé: ngoài chườm ấm bên ngoài, hay bị căng cứng cơ thường do cơ thể đang thiếu đạm phục hồi sợi cơ với canxi giúp cơ thư giãn đó. Khi nào đỡ bận ${cName} nhắn em biết tình trạng rõ hơn, em chỉ cách bổ sung nhẹ nhàng tại nhà nha!`,
      ],
      canh_bao:
        /dạ dày|huyết áp|tiểu đường|thuốc tây|bệnh nền/.test(`${rawInput} ${profile.benh_nen}`.toLowerCase())
          ? '🟡 CẢNH BÁO BỆNH NỀN & TUÂN THỦ: Khách có bệnh nền/thuốc tây — nhắc uống cách thuốc bác sĩ 2 giờ, không khuyên bỏ đơn thuốc; tuyệt đối không nói "chữa khỏi/đặc trị".'
          : '🟢 ĐẠT CHUẨN TUÂN THỦ: Tư vấn tự nhiên, không phóng đại công dụng.',
    };
  }

  let area = 'vùng khớp';
  let tip = 'tránh ngồi lâu một tư thế quá 45 phút và chườm ấm nhẹ buổi tối';
  if (/lưng|cột sống|thắt lưng|thoát vị/.test(lower)) {
    area = 'vùng thắt lưng';
    tip = 'kê gối mỏng dưới khoeo chân khi nằm ngửa và chườm ấm nhẹ vùng lưng 15 phút tối nay';
  } else if (/gối|leo cầu thang|lục cục|khô khớp/.test(lower)) {
    area = 'khớp gối';
    tip = 'hạn chế ngồi xổm hoặc leo cầu thang gấp mấy hôm nay và xoa ấm nhẹ quanh đầu gối';
  } else if (/cổ|vai|gáy|tê/.test(lower)) {
    area = 'cổ vai gáy';
    tip = 'xoay thả lỏng vai nhẹ 2 phút mỗi tiếng ngồi làm việc và chườm ấm vùng gáy tối nay';
  }

  return {
    tam_ly: `Khách đang chia sẻ nỗi đau ở ${area} để tìm lời khuyên tin cậy — cần cho giá trị trước và hỏi ngắn để giữ nhịp trò chuyện.`,
    chien_luoc: [
      `Bước 1: Đưa 1 mẹo giảm khó chịu tại nhà cho ${area} để tạo niềm tin ngay.`,
      'Bước 2: Hỏi ngắn khách bị lâu chưa để khai thác mức độ.',
      'Bước 3: Sau khi khách phản hồi mới gợi ý lộ trình 3 lớp (~50.000đ/ngày).',
    ],
    mau_tin_nhan: [
      `${cName} ơi, đang mỏi ${area} thì tối nay ${cName} thử ${tip} cho dịu bớt nhé. Tình trạng này của ${cName} bị lâu chưa hay mới đợt gần đây ạ?`,
      `Nếu bị lặp lại nhiều lần thì thường bên trong sụn khớp và nền xương cũng đang cần bồi bổ thêm đó ${cName} (tính ra mỗi ngày chỉ tầm 50.000đ thôi). ${cName} nhắn em biết bị lâu chưa để em chia sẻ cách chăm cho chuẩn nhé!`,
    ],
    canh_bao:
      /dạ dày|huyết áp|tiểu đường|thuốc tây|bệnh nền/.test(`${rawInput} ${profile.benh_nen}`.toLowerCase())
        ? '🟡 CẢNH BÁO BỆNH NỀN & TUÂN THỦ: Khách có bệnh nền/thuốc tây — nhắc uống cách thuốc bác sĩ 2 giờ, không khuyên bỏ đơn thuốc; tuyệt đối không nói "chữa khỏi/đặc trị".'
        : '🟢 ĐẠT CHUẨN TUÂN THỦ: Giữ ngôn ngữ thực phẩm bảo vệ sức khỏe và bán đúng giá niêm yết.',
  };
}

  // Lưu Bộ nhớ 2 lớp (living_profile_json 6 trường + lượt tương tác)
  if (customerId > 0 && detectedCustomer) {
    await env.DB.prepare("UPDATE customers SET living_profile_json = ?, updated_at = datetime('now') WHERE id = ?")
      .bind(JSON.stringify(profile), customerId)
      .run();
  }

  // Đầu ra 4 lớp WOW (Đọc vị tâm lý -> Chiến lược 3 bước -> 2-3 mẫu tin nhắn -> Đèn cảnh báo)
  const rawWow =
    geminiWow ||
    buildSmartFallbackWow({
      rawInput,
      action,
      thermometer,
      tone,
      customer: detectedCustomer,
      profile,
      mediaBase64,
      mediaMimeType,
    });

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
  const finalSuggestion = wow.mau_tin_nhan[0] || '';
  const finalFlags = [...allFlags];

  let lastInteractionId = 0;
  if (customerId > 0 && detectedCustomer) {
    const storedInput = rawInput || '[Media Zalo]';
    const ins = await env.DB.prepare(
      'INSERT INTO customer_interactions (customer_id, owner_member_id, channel, raw_input, ai_suggestion, compliance_flags) VALUES (?, ?, ?, ?, ?, ?)'
    )
      .bind(customerId, user.id, 'zalo', storedInput, finalSuggestion, JSON.stringify(finalFlags))
      .run();
    lastInteractionId = Number(ins.meta?.last_row_id || 0);
    recentChats = [
      {
        id: lastInteractionId,
        channel: 'zalo',
        raw_input: storedInput,
        ai_suggestion: finalSuggestion,
        created_at: new Date().toISOString().slice(0, 19).replace('T', ' '),
      },
      ...recentChats,
    ].slice(0, 50);
  }

  return jsonResponse({
    ok: true,
    ai_powered: Boolean(geminiWow),
    ai_model: aiModelUsed,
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
    interaction_id: lastInteractionId,
    thermometer,
    daily_cost_hint: '~50.000đ/ngày',
    wow_output: wow,
    suggestion: finalSuggestion,
    compliance_flags: finalFlags,
  });
}
