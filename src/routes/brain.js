import { checkCompliance, checkTopicRelevance } from '../lib/compliance.js';
import { isLeaderOrAdmin, jsonResponse, requireAuth } from '../lib/http.js';

const VALID_PILLARS = ['nutrition', 'consultation', 'care_process', 'sales_objection', 'personal_note'];

/**
 * Tìm kiếm tài liệu Second Brain (ưu tiên FTS5, fallback LIKE nếu môi trường test không có FTS5).
 */
export async function searchBrainDocs(db, userId, query, pillar = '') {
  const q = String(query || '').trim();
  const params = [userId];
  let pillarSql = '';
  if (pillar && VALID_PILLARS.includes(pillar)) {
    pillarSql = ' AND d.pillar = ?';
    params.push(pillar);
  }

  if (q) {
    try {
      const ftsQuery = q
        .replace(/[^\p{L}\p{N}\s]/gu, ' ')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((w) => `${w}*`)
        .join(' OR ');
      if (ftsQuery) {
        const { results } = await db
          .prepare(
            `SELECT d.id, d.owner_member_id, d.pillar, d.title, d.content_md, d.source_type, d.version, d.is_locked_source, d.updated_at
             FROM second_brain_docs d
             JOIN second_brain_fts f ON f.rowid = d.id
             WHERE d.is_active = 1 AND (d.owner_member_id IS NULL OR d.owner_member_id = ?) ${pillarSql}
               AND second_brain_fts MATCH ?
             ORDER BY d.is_locked_source DESC, d.updated_at DESC LIMIT 20`
          )
          .bind(...params, ftsQuery)
          .all();
        if (results) return results;
      }
    } catch {
      // Fallback sang LIKE khi chạy trong node:sqlite chưa bật fts5
    }

    const words = q
      .replace(/[^\p{L}\p{N}._-]+/gu, ' ')
      .trim()
      .split(/\s+/)
      .filter((w) => w.length >= 2)
      .slice(0, 5);
    const terms = words.length ? words : [q];
    const likeClauses = terms.map(() => '(d.title LIKE ? OR d.content_md LIKE ?)').join(' OR ');
    const likeBinds = terms.flatMap((w) => [`%${w}%`, `%${w}%`]);

    const { results } = await db
      .prepare(
        `SELECT d.id, d.owner_member_id, d.pillar, d.title, d.content_md, d.source_type, d.version, d.is_locked_source, d.updated_at
         FROM second_brain_docs d
         WHERE d.is_active = 1 AND (d.owner_member_id IS NULL OR d.owner_member_id = ?) ${pillarSql}
           AND (${likeClauses})
         ORDER BY d.is_locked_source DESC, d.updated_at DESC LIMIT 20`
      )
      .bind(...params, ...likeBinds)
      .all();
    return results || [];
  }

  const { results } = await db
    .prepare(
      `SELECT d.id, d.owner_member_id, d.pillar, d.title, d.content_md, d.source_type, d.version, d.is_locked_source, d.updated_at
       FROM second_brain_docs d
       WHERE d.is_active = 1 AND (d.owner_member_id IS NULL OR d.owner_member_id = ?) ${pillarSql}
       ORDER BY d.is_locked_source DESC, d.id DESC LIMIT 50`
    )
    .bind(...params)
    .all();
  return results || [];
}

export async function handleListBrainDocs(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const pillar = url.searchParams.get('pillar') || '';
  const q = url.searchParams.get('q') || '';
  const docs = await searchBrainDocs(env.DB, user.id, q, pillar);
  return jsonResponse({ ok: true, docs });
}

export async function handleSaveBrainDoc(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const docId = Number(body.id || 0);
  const pillar = VALID_PILLARS.includes(body.pillar) ? body.pillar : 'personal_note';
  const title = String(body.title || '').trim();
  const contentMd = String(body.content_md || '').trim();
  const sourceType = ['text', 'pdf', 'voice'].includes(body.source_type) ? body.source_type : 'text';

  if (!title || !contentMd) {
    return jsonResponse({ error: 'Vui lòng nhập đầy đủ tiêu đề và nội dung tài liệu.' }, 400);
  }

  const isPersonal = pillar === 'personal_note';
  if (!isPersonal && !isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới được nạp tài liệu vào Kho chung.' }, 403);
  }

  const comp = checkCompliance(`${title}\n${contentMd}`);
  if (!comp.ok) {
    return jsonResponse(
      {
        error: `Nội dung vi phạm quy chuẩn y tế/giá niêm yết: ${comp.violations.map((v) => v.reason).join('; ')}`,
        violations: comp.violations,
      },
      400
    );
  }

  if (!isPersonal) {
    const topic = checkTopicRelevance(`${title}\n${contentMd}`);
    if (!topic.ok) {
      return jsonResponse(
        {
          error:
            'Nội dung chưa liên quan tới chủ đề Cơ Xương Khớp 3 Lớp, dinh dưỡng Herbalife hoặc quy trình tư vấn/chăm sóc khách hàng. Vui lòng bổ sung thông tin chuyên môn phù hợp.',
        },
        400
      );
    }
  }

  if (docId > 0) {
    const existing = await env.DB.prepare('SELECT * FROM second_brain_docs WHERE id = ?').bind(docId).first();
    if (!existing) return jsonResponse({ error: 'Không tìm thấy tài liệu.' }, 404);
    if (existing.is_locked_source && user.role !== 'super_admin') {
      return jsonResponse({ error: 'Tài liệu gốc Tầng 1 đã khóa, chỉ Super Admin mới được cập nhật.' }, 403);
    }
    if (existing.owner_member_id && existing.owner_member_id !== user.id) {
      return jsonResponse({ error: 'Bạn không có quyền sửa sổ tay riêng của người khác.' }, 403);
    }

    const nextVer = Number(existing.version || 1) + 1;
    await env.DB.prepare(
      `UPDATE second_brain_docs
       SET pillar = ?, title = ?, content_md = ?, source_type = ?, version = ?, updated_by = ?, updated_at = datetime('now')
       WHERE id = ?`
    )
      .bind(pillar, title, contentMd, sourceType, nextVer, user.id, docId)
      .run();

    return jsonResponse({ ok: true, id: docId, version: nextVer });
  }

  const res = await env.DB.prepare(
    `INSERT INTO second_brain_docs (owner_member_id, pillar, title, content_md, source_type, version, is_active, updated_by)
     VALUES (?, ?, ?, ?, ?, 1, 1, ?)`
  )
    .bind(isPersonal ? user.id : null, pillar, title, contentMd, sourceType, user.id)
    .run();

  return jsonResponse({ ok: true, id: res.meta.last_row_id, version: 1 }, 201);
}

export async function handleDeleteBrainDoc(request, env, docId) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (user.role !== 'super_admin') {
    return jsonResponse({ error: 'Chỉ Super Admin mới được ẩn/xoá tài liệu khỏi Bộ Não AI.' }, 403);
  }

  const existing = await env.DB.prepare('SELECT id, is_locked_source FROM second_brain_docs WHERE id = ? AND is_active = 1')
    .bind(docId)
    .first();
  if (!existing) {
    return jsonResponse({ error: 'Không tìm thấy tài liệu trong Bộ Não AI.' }, 404);
  }
  if (existing.is_locked_source) {
    return jsonResponse({ error: 'Tài liệu gốc Tầng 1 đã khóa, không thể xoá.' }, 403);
  }

  await env.DB.prepare("UPDATE second_brain_docs SET is_active = 0, updated_by = ?, updated_at = datetime('now') WHERE id = ?")
    .bind(user.id, docId)
    .run();

  return jsonResponse({ ok: true, id: docId });
}

export async function handleExportBrain(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const docs = await searchBrainDocs(env.DB, user.id, '', '');
  const { results: convs } = await env.DB.prepare(
    'SELECT id, question, answer_md, tier_used, created_at FROM ai_conversations WHERE owner_member_id = ? ORDER BY id DESC LIMIT 100'
  )
    .bind(user.id)
    .all();

  return jsonResponse({
    ok: true,
    exported_at: new Date().toISOString(),
    member_code: user.member_code,
    docs,
    ai_conversations: convs || [],
  });
}

export async function handleListKnowledgeGaps(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới xem được Knowledge Gap Radar.' }, 403);
  }

  const { results } = await env.DB.prepare(
    `SELECT g.id, g.question, g.ai_tier_used, g.feedback, g.status, g.created_at, m.full_name, m.member_code
     FROM knowledge_gaps g
     JOIN members m ON m.id = g.asked_by_member_id
     ORDER BY CASE WHEN g.status = 'open' THEN 0 ELSE 1 END, g.id DESC LIMIT 50`
  ).all();

  return jsonResponse({ ok: true, gaps: results || [] });
}

export async function handleResolveKnowledgeGap(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!isLeaderOrAdmin(user)) {
    return jsonResponse({ error: 'Chỉ Leader hoặc Super Admin mới được xử lý lỗ hổng tri thức.' }, 403);
  }

  const body = await request.json().catch(() => ({}));
  const gapId = Number(body.gap_id || 0);
  if (!gapId) return jsonResponse({ error: 'Thiếu gap_id.' }, 400);

  await env.DB.prepare("UPDATE knowledge_gaps SET status = 'resolved' WHERE id = ?").bind(gapId).run();
  return jsonResponse({ ok: true });
}
