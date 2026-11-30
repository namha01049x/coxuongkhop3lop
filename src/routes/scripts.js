import { checkCompliance } from '../lib/compliance.js';
import { jsonResponse, requireAuth } from '../lib/http.js';

export async function handleListScripts(request, env) {
  const { errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const url = new URL(request.url);
  const category = url.searchParams.get('category') || '';
  const marketTemp = url.searchParams.get('market_temp') || '';

  let query = 'SELECT id, market_temp, category, title, body_text FROM content_scripts WHERE 1=1';
  const params = [];

  if (category) {
    query += ' AND category = ?';
    params.push(category);
  }
  if (marketTemp && ['hot', 'warm', 'cold', 'all'].includes(marketTemp)) {
    query += ' AND market_temp = ?';
    params.push(marketTemp);
  }
  query += ' ORDER BY id ASC';

  const { results } = await env.DB.prepare(query).bind(...params).all();
  return jsonResponse({ ok: true, scripts: results || [] });
}

export async function handleComplianceCheck(request, env) {
  const { errorResponse } = await requireAuth(request, env);
  if (errorResponse) return errorResponse;

  const body = await request.json().catch(() => ({}));
  const res = checkCompliance(body.text || '');
  return jsonResponse({ ok: true, compliant: res.ok, violations: res.violations || [] });
}
