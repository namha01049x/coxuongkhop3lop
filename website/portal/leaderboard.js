import { apiJson, escHtml, fmtNum, fmtVnd, initPortalHeader } from './portal-shared.js';

let showAllParticipants = false;
let lastBoardData = null;

function showBox(id, ok, msg) {
  const el = document.getElementById(id);
  el.className = `status-box ${ok ? 'ok' : 'err'}`;
  el.textContent = msg;
}

function syncOrderPv() {
  const type = document.getElementById('bundleType').value;
  const qty = Math.max(1, Number(document.getElementById('orderQty').value || 1));
  if (type === 'duo') document.getElementById('orderPv').value = (qty * 31.6).toFixed(2);
  if (type === 'trio') document.getElementById('orderPv').value = (qty * 55.55).toFixed(2);
}

function renderBoard() {
  if (!lastBoardData) return;
  const list = showAllParticipants ? lastBoardData.all_participants : lastBoardData.top10;
  const body = document.getElementById('leaderboardBody');

  if (!list || !list.length) {
    body.innerHTML = '<tr><td colspan="5" style="color:var(--muted);">Chưa có đơn hàng được duyệt trong tháng này.</td></tr>';
    return;
  }

  body.innerHTML = list
    .map((r, idx) => {
      const medal = idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : `#${idx + 1}`;
      return `
        <tr>
          <td><strong>${medal}</strong></td>
          <td><strong>${escHtml(r.full_name)}</strong><br><span style="font-size:12px;color:var(--muted);">${escHtml(r.herbalife_id)}</span></td>
          <td>${r.retail_bundles} bộ</td>
          <td>${fmtNum(r.total_pv, 2)} PV</td>
          <td><span class="badge badge-green">${r.moxa_gifts} bộ quà</span></td>
        </tr>`;
    })
    .join('');

  document.getElementById('toggleAllBtn').textContent = showAllParticipants
    ? 'Thu gọn Top 10'
    : `Xem tất cả (${lastBoardData.all_participants?.length || 0} người)`;
}

function renderPending(orders) {
  const card = document.getElementById('pendingCard');
  const body = document.getElementById('pendingOrdersBody');
  if (!orders || !orders.length) {
    card.style.display = 'none';
    return;
  }
  card.style.display = 'block';
  body.innerHTML = orders
    .map(
      (o) => `
      <tr>
        <td><strong>${escHtml(o.full_name)}</strong> (${escHtml(o.herbalife_id)})</td>
        <td><code>${escHtml(o.order_code)}</code></td>
        <td>${o.quantity} bộ • ${fmtNum(o.pv_total, 2)} PV</td>
        <td style="display:flex;gap:6px;flex-wrap:wrap;">
          <button class="btn btn-primary approve-btn" data-id="${o.id}" data-act="approve" type="button" style="min-height:36px;padding:6px 12px;">Duyệt</button>
          <button class="btn btn-outline approve-btn" data-id="${o.id}" data-act="reject" type="button" style="min-height:36px;padding:6px 12px;color:#b91c1c;">Từ chối</button>
        </td>
      </tr>`
    )
    .join('');

  body.querySelectorAll('.approve-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const { ok, data } = await apiJson('/api/leaderboard/approve', {
        method: 'POST',
        body: JSON.stringify({ order_id: Number(btn.dataset.id), action: btn.dataset.act }),
      });
      if (ok) await loadLeaderboard();
      else alert(data.error || 'Lỗi duyệt đơn.');
    });
  });
}

async function loadLeaderboard() {
  const { ok, data } = await apiJson('/api/leaderboard');
  if (!ok) return;
  lastBoardData = data;

  const s = data.settings || {};
  document.getElementById('moxaRulesText').textContent =
    `${s.milestone_retail || 49} PV (+1) • ${s.milestone_42 || 100} PV (+2) • ${s.milestone_50_1 || 200} PV (+4) • ${s.milestone_50_2 || 350} PV (+7)`;
  document.getElementById('fundSplitText').textContent =
    `${s.fund_get_pct ?? 50}% GET • ${s.fund_awt_pct ?? 30}% AWT • ${s.fund_wt_pct ?? 20}% WT`;
  const rw = data.rewards || {};
  document.getElementById('topRewardsText').textContent = Array.isArray(rw)
    ? rw.map((r) => `Top ${r.rank_pos}: ${r.reward_title} (${fmtVnd(r.reward_value_vnd)})`).join(' • ')
    : `🥇 ${rw.reward_top1 || 'Top 1'} • 🥈 ${rw.reward_top2 || 'Top 2'} • 🥉 ${rw.reward_top3 || 'Top 3'}`;

  if (document.getElementById('adminSettingsCard').style.display !== 'none') {
    document.getElementById('setGiftCost').value = s.gift_cost || 100000;
    document.getElementById('setM1').value = s.milestone_retail || 49;
    document.getElementById('setM2').value = s.milestone_42 || 100;
    document.getElementById('setM3').value = s.milestone_50_1 || 200;
    document.getElementById('setM4').value = s.milestone_50_2 || 350;
    document.getElementById('setGetPct').value = s.fund_get_pct ?? 50;
    document.getElementById('setAwtPct').value = s.fund_awt_pct ?? 30;
    document.getElementById('setWtPct').value = s.fund_wt_pct ?? 20;
  }

  renderBoard();
  renderPending(data.pending_orders);
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  if (user.role === 'super_admin') {
    document.getElementById('adminSettingsCard').style.display = 'block';
  }

  document.getElementById('bundleType').addEventListener('change', syncOrderPv);
  document.getElementById('orderQty').addEventListener('input', syncOrderPv);

  const proofFileEl = document.getElementById('proofFileInput');
  if (proofFileEl) {
    proofFileEl.addEventListener('change', async (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const fd = new FormData();
      fd.append('file', f);
      showBox('orderMsg', true, 'Đang tải ảnh hóa đơn lên Cloudflare R2...');
      const res = await fetch('/api/files/upload', { method: 'POST', body: fd });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.url) {
        document.getElementById('proofUrl').value = data.url;
        showBox('orderMsg', true, 'Đã tải ảnh lên Cloudflare R2 thành công!');
      } else {
        showBox('orderMsg', false, data.error || 'Lỗi tải ảnh lên R2.');
      }
    });
  }
  document.getElementById('toggleAllBtn').addEventListener('click', () => {
    showAllParticipants = !showAllParticipants;
    renderBoard();
  });

  document.getElementById('orderForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await apiJson('/api/leaderboard/orders', {
      method: 'POST',
      body: JSON.stringify({
        bundle_type: document.getElementById('bundleType').value,
        quantity: Number(document.getElementById('orderQty').value || 1),
        pv_total: Number(document.getElementById('orderPv').value || 0),
        order_code: document.getElementById('orderCode').value.trim(),
        proof_url: document.getElementById('proofUrl').value.trim(),
        has_core_pillar: document.getElementById('hasCorePillar').checked,
      }),
    });
    showBox('orderMsg', ok, ok ? 'Đã gửi đơn thành công! Đang chờ tuyến trên duyệt 1-click.' : (data.error || 'Lỗi gửi đơn.'));
    if (ok) {
      document.getElementById('orderCode').value = '';
      await loadLeaderboard();
    }
  });

  document.getElementById('settingsForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await apiJson('/api/leaderboard/settings', {
      method: 'POST',
      body: JSON.stringify({
        gift_cost: Number(document.getElementById('setGiftCost').value),
        milestone_retail: Number(document.getElementById('setM1').value),
        milestone_42: Number(document.getElementById('setM2').value),
        milestone_50_1: Number(document.getElementById('setM3').value),
        milestone_50_2: Number(document.getElementById('setM4').value),
        fund_get_pct: Number(document.getElementById('setGetPct').value),
        fund_awt_pct: Number(document.getElementById('setAwtPct').value),
        fund_wt_pct: Number(document.getElementById('setWtPct').value),
      }),
    });
    showBox('settingsMsg', ok, ok ? 'Đã cập nhật cấu hình chiến dịch!' : (data.error || 'Lỗi lưu cấu hình.'));
    if (ok) await loadLeaderboard();
  });

  await loadLeaderboard();
});
