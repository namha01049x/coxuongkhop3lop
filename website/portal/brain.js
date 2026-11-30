import { apiJson, escHtml, initPortalHeader } from './portal-shared.js';

const PILLAR_LABELS = {
  nutrition: 'Dinh dưỡng & SP',
  consultation: 'Tư vấn 1-1',
  care_process: 'Chăm sóc 1-3-7-15-25',
  sales_objection: 'Xử lý Từ chối',
  personal_note: '📓 Sổ tay riêng',
};

function showBox(id, ok, msg) {
  const el = document.getElementById(id);
  el.className = `status-box ${ok ? 'ok' : 'err'}`;
  el.textContent = msg;
}

async function loadDocs() {
  const q = document.getElementById('brainSearchInput').value.trim();
  const pillar = document.getElementById('brainPillarSelect').value;
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (pillar) params.set('pillar', pillar);

  const { ok, data } = await apiJson(`/api/brain/docs?${params.toString()}`);
  if (!ok) return;

  const list = document.getElementById('brainDocsList');
  if (!data.docs?.length) {
    list.innerHTML = '<div style="color:var(--muted);">Chưa có tài liệu nào khớp bộ lọc.</div>';
    return;
  }

  list.innerHTML = data.docs
    .map(
      (d) => `
      <article class="metric-box">
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
          <span class="badge badge-blue">${PILLAR_LABELS[d.pillar] || d.pillar}</span>
          <span style="font-size:12px;color:var(--muted);">v${d.version}${d.is_locked_source ? ' • 🔒 Tầng 1' : ''}</span>
        </div>
        <h3 style="margin:0 0 6px;font-size:1rem;color:var(--navy);">${escHtml(d.title)}</h3>
        <p style="margin:0;font-size:14px;line-height:1.5;white-space:pre-line;">${escHtml(d.content_md)}</p>
      </article>`
    )
    .join('');
}

async function loadGaps() {
  const { ok, data } = await apiJson('/api/brain/gaps');
  if (!ok) return;
  const body = document.getElementById('gapsBody');
  if (!data.gaps?.length) {
    body.innerHTML = '<tr><td colspan="5" style="color:var(--muted);">Chưa có lỗ hổng tri thức nào.</td></tr>';
    return;
  }
  body.innerHTML = data.gaps
    .map(
      (g) => `
      <tr>
        <td>${escHtml(g.full_name)} (${escHtml(g.member_code)})</td>
        <td>${escHtml(g.question)}</td>
        <td>${g.feedback === 'down' ? '👎 Chưa hài lòng' : g.feedback === 'up' ? '👍 Tốt' : 'Tầng 3'}</td>
        <td><span class="badge ${g.status === 'open' ? 'badge-yellow' : 'badge-green'}">${g.status}</span></td>
        <td>${g.status === 'open' ? `<button class="btn btn-primary resolve-gap-btn" data-id="${g.id}" type="button" style="min-height:34px;padding:4px 10px;">Đánh dấu đã xử lý</button>` : 'Đã xử lý'}</td>
      </tr>`
    )
    .join('');

  body.querySelectorAll('.resolve-gap-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiJson('/api/brain/gaps/resolve', {
        method: 'POST',
        body: JSON.stringify({ gap_id: Number(btn.dataset.id) }),
      });
      await loadGaps();
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  if (user.role === 'leader' || user.role === 'super_admin') {
    document.getElementById('gapsCard').style.display = 'block';
    await loadGaps();
  }

  document.getElementById('brainSearchInput').addEventListener('input', loadDocs);
  document.getElementById('brainPillarSelect').addEventListener('change', loadDocs);

  document.getElementById('docFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (!document.getElementById('docTitle').value) {
      document.getElementById('docTitle').value = file.name.replace(/\.(txt|md)$/i, '');
    }
    document.getElementById('docContent').value = text;
    document.getElementById('docSourceType').value = 'pdf';
  });

  document.getElementById('brainSaveForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await apiJson('/api/brain/docs', {
      method: 'POST',
      body: JSON.stringify({
        pillar: document.getElementById('docPillar').value,
        source_type: document.getElementById('docSourceType').value,
        title: document.getElementById('docTitle').value.trim(),
        content_md: document.getElementById('docContent').value.trim(),
      }),
    });
    showBox('brainSaveMsg', ok, ok ? `Đã lưu tài liệu thành công (v${data.version})!` : (data.error || 'Lỗi lưu tài liệu.'));
    if (ok) {
      document.getElementById('docTitle').value = '';
      document.getElementById('docContent').value = '';
      await loadDocs();
    }
  });

  document.getElementById('exportBrainBtn').addEventListener('click', async () => {
    const { ok, data } = await apiJson('/api/brain/export');
    if (!ok) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `second-brain-backup-${user.member_code}.json`;
    a.click();
  });

  await loadDocs();
});
