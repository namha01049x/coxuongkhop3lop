import { apiJson, escHtml, fmtNum, initPortalHeader } from './portal-shared.js';

async function loadRadar() {
  const { ok, data } = await apiJson('/api/admin/radar');
  if (!ok) {
    document.getElementById('radarAlertsList').innerHTML =
      `<div style="color:var(--muted);">${escHtml(data.error || 'Chỉ Leader/Super Admin mới xem được Radar nhánh.')}</div>`;
    return;
  }

  document.getElementById('radTotal').textContent = data.total_downlines;
  document.getElementById('radZero').textContent = `${data.bottlenecks?.zero_order_members || 0} người`;
  document.getElementById('radOnb').textContent = `${data.bottlenecks?.incomplete_onboarding_72h || 0} người`;

  const promoHtml = (data.promotion_watch || []).map(
    (p) => `
      <div class="metric-box" style="margin-bottom:8px;">
        <span class="badge badge-green">Sắp lên ${p.next_tier}%</span>
        <strong>${escHtml(p.full_name)}</strong> (${escHtml(p.member_code)}) — đã đạt ${fmtNum(p.month_pv, 1)} PV, còn thiếu ${fmtNum(p.need_pv, 1)} PV.
      </div>`
  );
  const vpHtml = (data.vp_alerts || []).map(
    (v) => `
      <div class="metric-box" style="margin-bottom:8px;">
        <span class="badge badge-yellow">GSV thiếu VP</span>
        <strong>${escHtml(v.full_name)}</strong> (${escHtml(v.member_code)}) — hiện ${fmtNum(v.month_pv, 1)} / 2500 PV.
      </div>`
  );

  const combined = [...promoHtml, ...vpHtml];
  document.getElementById('radarAlertsList').innerHTML = combined.length
    ? combined.join('')
    : '<div style="color:var(--muted);">Chưa có cảnh báo lên cấp hoặc thiếu VP trong nhánh.</div>';
}

async function loadWeekly() {
  const { ok, data } = await apiJson('/api/insights/weekly');
  if (!ok) return;
  const box = document.getElementById('weeklyInsightsBox');
  if (!data.insights?.length) {
    box.innerHTML = '<div style="color:var(--muted);">Chưa có bản tin tuần nào. Nhấn "Tổng hợp ngay" để tạo.</div>';
    return;
  }
  box.innerHTML = data.insights
    .slice(0, 3)
    .map(
      (i) => `
      <div class="metric-box" style="margin-bottom:8px;">
        <strong>${escHtml(i.week_key)}</strong>
        <p style="margin:6px 0 0;font-size:14px;">${escHtml(i.summary_md)}</p>
      </div>`
    )
    .join('');
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  if (user.role === 'super_admin') {
    document.getElementById('bizworksCard').style.display = 'block';
  }
  if (user.role === 'leader' || user.role === 'super_admin') {
    document.getElementById('resetIssuerCard').style.display = 'block';
  }

  document.getElementById('issueResetBtn')?.addEventListener('click', async () => {
    const code = document.getElementById('resetTargetCode').value;
    const { ok, data } = await apiJson('/api/approvals/reset-token', {
      method: 'POST',
      body: JSON.stringify({ member_code: code }),
    });
    const box = document.getElementById('issueResetResult');
    box.className = `status-box ${ok ? 'ok' : 'err'}`;
    box.textContent = ok ? data.zalo_text : (data.error || 'Lỗi cấp mã.');
  });

  document.getElementById('runWeeklyBtn').addEventListener('click', async () => {
    await apiJson('/api/insights/weekly', { method: 'POST', body: '{}' });
    await loadWeekly();
  });

  document.getElementById('importBizBtn').addEventListener('click', async () => {
    const { ok, data } = await apiJson('/api/admin/import-bizworks', {
      method: 'POST',
      body: JSON.stringify({ csv: document.getElementById('bizCsvInput').value }),
    });
    const box = document.getElementById('importBizMsg');
    box.className = `status-box ${ok ? 'ok' : 'err'}`;
    box.textContent = ok ? `Đã import ${data.imported} dòng BizWorks thành công!` : (data.error || 'Lỗi import.');
  });

  const downloadBackup = async (fmt) => {
    const { ok, data } = await apiJson('/api/brain/export');
    if (!ok) return;
    const isMd = fmt === 'md';
    const content = isMd
      ? (data.docs || []).map((d) => `# ${d.title} (${d.pillar} v${d.version})\n\n${d.content_md}`).join('\n\n---\n\n')
      : JSON.stringify(data, null, 2);
    const blob = new Blob([content], { type: isMd ? 'text/markdown' : 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `second-brain-backup.${isMd ? 'md' : 'json'}`;
    a.click();
  };
  document.getElementById('exportBrainJsonBtn')?.addEventListener('click', () => downloadBackup('json'));
  document.getElementById('exportBrainMdBtn')?.addEventListener('click', () => downloadBackup('md'));

  document.getElementById('handoverBtn').addEventListener('click', async () => {
    const { ok, data } = await apiJson('/api/admin/handover-care', {
      method: 'POST',
      body: JSON.stringify({
        from_member_id: Number(document.getElementById('handoverFrom').value || 0),
        to_member_id: Number(document.getElementById('handoverTo').value || 0),
      }),
    });
    const box = document.getElementById('handoverMsg');
    box.className = `status-box ${ok ? 'ok' : 'err'}`;
    box.textContent = ok
      ? `Đã bàn giao ${data.transferred_customers} hồ sơ khách sang thành viên #${data.to_member_id}!`
      : (data.error || 'Lỗi bàn giao.');
  });

  await Promise.all([loadRadar(), loadWeekly()]);
});
