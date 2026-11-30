import { apiJson, escHtml, initPortalHeader } from './portal-shared.js';

async function generateSeoPost() {
  const { ok, data } = await apiJson('/api/academy/generate', {
    method: 'POST',
    body: JSON.stringify({
      keyword: document.getElementById('seoKeyword').value.trim(),
      format: document.getElementById('seoFormat').value,
    }),
  });
  if (!ok) return;

  document.getElementById('seoDraftBox').value = data.draft || '';
  document.getElementById('seoComplianceBadge').innerHTML = data.compliant
    ? '<span class="badge badge-green">Đạt chuẩn y tế &amp; giá niêm yết</span>'
    : `<span class="badge badge-red">Cảnh báo: ${escHtml((data.violations || []).map((v) => v.reason).join('; '))}</span>`;

  document.getElementById('keywordsList').innerHTML = (data.keywords || [])
    .map(
      (k) => `
      <div class="metric-box" style="margin-bottom:8px;display:flex;justify-content:space-between;align-items:center;gap:8px;">
        <div>
          <strong>${escHtml(k.keyword)}</strong>
          <div style="font-size:12px;color:var(--muted);">${escHtml(k.intent)} • ${escHtml(k.volume)}</div>
        </div>
        <button class="btn btn-outline use-kw-btn" data-kw="${escHtml(k.keyword)}" type="button" style="min-height:34px;padding:4px 10px;">Chọn</button>
      </div>`
    )
    .join('');

  document.querySelectorAll('.use-kw-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('seoKeyword').value = btn.dataset.kw || '';
      generateSeoPost();
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;

  document.getElementById('academyForm').addEventListener('submit', (e) => {
    e.preventDefault();
    generateSeoPost();
  });

  document.getElementById('copySeoBtn').addEventListener('click', async () => {
    await navigator.clipboard.writeText(document.getElementById('seoDraftBox').value).catch(() => {});
    document.getElementById('copySeoBtn').textContent = 'Đã Copy!';
    setTimeout(() => {
      document.getElementById('copySeoBtn').textContent = 'Copy Bài Viết';
    }, 1200);
  });

  await generateSeoPost();
});
