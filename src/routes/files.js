import { isLeaderOrAdmin, jsonResponse, requireAuth } from '../lib/http.js';

const MAX_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'application/pdf': 'pdf',
};

/**
 * Upload ảnh hóa đơn / PDF lên Cloudflare R2 (tối đa 5MB, yêu cầu đăng nhập).
 */
export async function handleFileUpload(request, env) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!env.FILES) return jsonResponse({ error: 'R2 Storage chưa được cấu hình.' }, 503);

  const form = await request.formData().catch(() => null);
  const file = form?.get('file');
  if (!file || typeof file.arrayBuffer !== 'function') {
    return jsonResponse({ error: 'Vui lòng chọn tệp ảnh hoặc PDF hợp lệ.' }, 400);
  }

  const ext = ALLOWED_TYPES[file.type];
  if (!ext) {
    return jsonResponse({ error: 'Chỉ hỗ trợ ảnh JPG, PNG, WEBP hoặc tệp PDF.' }, 400);
  }

  const buf = await file.arrayBuffer();
  if (buf.byteLength > MAX_BYTES) {
    return jsonResponse({ error: 'Dung lượng tệp vượt quá giới hạn 5MB.' }, 400);
  }

  const key = `${user.id}/${crypto.randomUUID()}.${ext}`;
  await env.FILES.put(key, buf, {
    httpMetadata: { contentType: file.type },
  });

  return jsonResponse({ ok: true, key, url: `/api/files/${key}` }, 201);
}

/**
 * Tải / xem tệp đã lưu trên Cloudflare R2 (yêu cầu đăng nhập).
 */
export async function handleFileGet(request, env, key) {
  const { user, errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;
  if (!env.FILES || !key) return jsonResponse({ error: 'Không tìm thấy tệp.' }, 404);
  if (!isLeaderOrAdmin(user) && !key.startsWith(`${user.id}/`)) {
    return jsonResponse({ error: 'Bạn không có quyền xem tệp này.' }, 403);
  }

  const obj = await env.FILES.get(key);
  if (!obj) return jsonResponse({ error: 'Tệp không tồn tại trên R2.' }, 404);

  const headers = new Headers();
  obj.writeHttpMetadata(headers);
  headers.set('Cache-Control', 'private, max-age=86400');
  return new Response(obj.body, { headers });
}
