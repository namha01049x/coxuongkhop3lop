import { apiJson, escHtml, initPortalHeader, startCrossDeviceSync } from './portal-shared.js';

const STEPS = ['d1', 'd3', 'd7', 'd15', 'd25'];

async function loadCareSchedule() {
  const { ok, data } = await apiJson('/api/care/schedule');
  if (!ok) return;
  const body = document.getElementById('careBody');

  if (!data.items?.length) {
    body.innerHTML = '<tr><td colspan="6" style="color:var(--muted);">Chưa có đơn hàng đã duyệt để theo dõi chăm sóc 1-3-7-15-25.</td></tr>';
    return;
  }

  body.innerHTML = data.items
    .map((o) => {
      const checks = STEPS.map(
        (s) => `
          <td>
            <label style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;">
              <input class="care-chk" data-id="${o.id}" data-step="${s}" type="checkbox" ${o.care_steps?.[s] ? 'checked' : ''}>
              <span>${s.toUpperCase()}</span>
            </label>
          </td>`
      ).join('');
      return `
        <tr>
          <td>
            <strong>${escHtml(o.customer_name || 'Khách hàng')}</strong><br>
            <span style="font-size:12px;color:var(--muted);">${escHtml(o.order_code)} • Ngày thứ ${o.days_since_order}</span>
          </td>
          ${checks}
        </tr>`;
    })
    .join('');

  body.querySelectorAll('.care-chk').forEach((chk) => {
    chk.addEventListener('change', async () => {
      await apiJson('/api/care/tick', {
        method: 'POST',
        body: JSON.stringify({ order_id: Number(chk.dataset.id), step: chk.dataset.step, done: chk.checked }),
      });
    });
  });
}

async function loadLeaderEscalations() {
  const { ok, data } = await apiJson('/api/escalations');
  if (!ok) return;
  const openOnes = (data.escalations || []).filter((e) => e.status === 'open');
  const box = document.getElementById('leaderEscalationsList');
  if (!openOnes.length) {
    box.innerHTML = '<div style="color:var(--muted);">Không có ca nào đang chờ cứu hộ.</div>';
    return;
  }
  box.innerHTML = openOnes
    .map(
      (e) => `
      <div class="metric-box" style="margin-bottom:10px;">
        <div><strong>${escHtml(e.member_name)}</strong> nhờ gỡ ca khách <strong>${escHtml(e.customer_name)}</strong></div>
        <div style="display:flex;gap:8px;margin-top:8px;">
          <input id="reply_${e.id}" class="form-control" type="text" placeholder="Nhập gợi ý gỡ ca cho thành viên...">
          <button class="btn btn-primary reply-esc-btn" data-id="${e.id}" type="button">Gửi</button>
        </div>
      </div>`
    )
    .join('');

  box.querySelectorAll('.reply-esc-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = Number(btn.dataset.id);
      const reply = document.getElementById(`reply_${id}`).value.trim();
      if (!reply) return;
      await apiJson('/api/escalations/action', {
        method: 'POST',
        body: JSON.stringify({ escalation_id: id, action: 'reply', leader_reply: reply }),
      });
      await loadLeaderEscalations();
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  const isLeader = user.role === 'leader' || user.role === 'super_admin';
  if (isLeader) {
    document.getElementById('leaderRescueCard').style.display = 'block';
    await loadLeaderEscalations();
  }
  await loadCareSchedule();
  startCrossDeviceSync(async () => {
    await loadCareSchedule();
    if (isLeader) await loadLeaderEscalations();
  });
});
