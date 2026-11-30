import { apiJson, escHtml, initPortalHeader } from './portal-shared.js';

let allScripts = [];
let activeCategory = '';

const MARKET_BADGES = {
  hot: '🔥 Nóng',
  warm: '🌤️ Ấm',
  cold: '❄️ Lạnh',
  all: '🌐 Chung',
};

function personalizeText(raw) {
  const guest = document.getElementById('guestNameInput').value.trim();
  if (!guest) return raw;
  return String(raw).replace(/\[Tên\]/gi, guest);
}

function renderScripts() {
  const market = document.getElementById('marketSelect').value;
  const kw = document.getElementById('searchScriptInput').value.trim().toLowerCase();

  const filtered = allScripts.filter((s) => {
    if (activeCategory && s.category !== activeCategory) return false;
    if (market && s.market_temp !== market) return false;
    if (kw && !`${s.title} ${s.body_text}`.toLowerCase().includes(kw)) return false;
    return true;
  });

  document.getElementById('scriptCountText').textContent = `Đang hiển thị ${filtered.length} / ${allScripts.length} kịch bản.`;
  const list = document.getElementById('scriptsList');

  if (!filtered.length) {
    list.innerHTML = '<div style="color:var(--muted);">Không tìm thấy kịch bản phù hợp bộ lọc.</div>';
    return;
  }

  list.innerHTML = filtered
    .map(
      (s) => `
      <article class="metric-box" style="display:flex;flex-direction:column;justify-content:space-between;gap:10px;">
        <div>
          <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px;">
            <span class="badge badge-blue">${MARKET_BADGES[s.market_temp] || s.market_temp}</span>
            <span style="font-size:12px;color:var(--muted);">#${s.id} • ${escHtml(s.category)}</span>
          </div>
          <h3 style="margin:0 0 6px;font-size:1rem;color:var(--navy);">${escHtml(s.title)}</h3>
          <p style="margin:0;font-size:14px;line-height:1.5;white-space:pre-line;">${escHtml(personalizeText(s.body_text))}</p>
        </div>
        <button class="btn btn-primary copy-script-btn" data-id="${s.id}" type="button" style="min-height:40px;">
          Copy Kịch Bản
        </button>
      </article>`
    )
    .join('');

  list.querySelectorAll('.copy-script-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const item = allScripts.find((x) => x.id === Number(btn.dataset.id));
      if (!item) return;
      const text = personalizeText(item.body_text);
      await navigator.clipboard.writeText(text).catch(() => {});
      const prev = btn.textContent;
      btn.textContent = 'Đã Copy!';
      setTimeout(() => {
        btn.textContent = prev;
      }, 1400);
    });
  });
}

async function loadScripts() {
  const { ok, data } = await apiJson('/api/scripts');
  if (!ok) return;
  allScripts = data.scripts || [];
  renderScripts();
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;

  document.querySelectorAll('#categoryPills .pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('#categoryPills .pill').forEach((p) => p.classList.remove('active'));
      pill.classList.add('active');
      activeCategory = pill.dataset.cat || '';
      renderScripts();
    });
  });

  document.getElementById('marketSelect').addEventListener('change', renderScripts);
  document.getElementById('searchScriptInput').addEventListener('input', renderScripts);
  document.getElementById('guestNameInput').addEventListener('input', renderScripts);

  document.getElementById('checkComplianceBtn').addEventListener('click', async () => {
    const text = document.getElementById('complianceInput').value;
    const { ok, data } = await apiJson('/api/scripts/compliance-check', {
      method: 'POST',
      body: JSON.stringify({ text }),
    });
    const box = document.getElementById('complianceResult');
    if (!ok) {
      box.className = 'status-box err';
      box.textContent = data.error || 'Không thể kiểm tra.';
      return;
    }
    if (data.compliant) {
      box.className = 'status-box ok';
      box.textContent = 'Đạt chuẩn! Nội dung không chứa từ cấm y tế hay phá giá.';
    } else {
      box.className = 'status-box err';
      box.textContent = `Cảnh báo vi phạm (${data.violations.length}): ${data.violations.map((v) => v.reason || v.matched || v).join('; ')}`;
    }
  });

  await loadScripts();
});
