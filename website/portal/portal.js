// Portal Client Script (Giai đoạn 1): Auth, Dual-Mode, Notifications, 4-Market Customers, 90-Day Lock & 2-Tier Approvals
import { initDevicePreview } from './portal-shared.js';

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('/portal/sw.js').catch(() => {});
}

const MARKET_LABELS = {
  hot: '<span class="badge badge-red">Nóng</span>',
  warm: '<span class="badge badge-yellow">Ấm</span>',
  cold_offline: '<span class="badge badge-blue">Lạnh Offline</span>',
  online_affiliate: '<span class="badge badge-green">Online</span>',
};

let currentUser = null;
let currentMarketFilter = '';

async function clearDeviceCaches() {
  localStorage.clear();
  sessionStorage.clear();
  if ('caches' in window) {
    const keys = await caches.keys();
    await Promise.all(keys.map((k) => caches.delete(k)));
  }
}

function applyUiMode(mode) {
  const m = mode === 'simple' ? 'simple' : 'pro';
  document.body.setAttribute('data-mode', m);
  document.getElementById('modeSimpleBtn')?.classList.toggle('active', m === 'simple');
  document.getElementById('modeProBtn')?.classList.toggle('active', m === 'pro');
}

async function initPortal() {
  if (!sessionStorage.getItem('cxk_session_active')) {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    window.location.href = '/portal/login.html';
    return;
  }
  const res = await fetch('/api/auth/me', { cache: 'no-store' });
  if (!res.ok) {
    window.location.href = '/portal/login.html';
    return;
  }
  const data = await res.json();
  currentUser = data.user;

  document.getElementById('userName').textContent = `${currentUser.full_name} (${currentUser.member_code})`;
  document.getElementById('userMeta').textContent = `Chiết khấu ${currentUser.discount_tier}% · Vai trò: ${currentUser.role}`;
  applyUiMode(currentUser.ui_mode);
  initDevicePreview(currentUser);

  const origin = window.location.origin;
  document.getElementById('affLink').value = origin + data.affiliate_link;
  document.getElementById('inviteLink').value = origin + data.invite_link;

  if (currentUser.role === 'leader' || currentUser.role === 'super_admin') {
    const tools = document.getElementById('leaderQuickTools');
    if (tools) tools.style.display = 'grid';
  }

  await Promise.all([loadNotifications(), loadCustomers(), loadApprovals(), loadSubtreeStats()]);

  let lastSync = Date.now();
  const syncOverview = async () => {
    if (document.visibilityState === 'hidden' || Date.now() - lastSync < 1500) return;
    lastSync = Date.now();
    await Promise.all([loadNotifications(), loadCustomers(), loadApprovals(), loadSubtreeStats()]);
  };
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') syncOverview();
  });
  window.addEventListener('focus', syncOverview);
  setInterval(syncOverview, 20000);
}

async function loadNotifications() {
  const res = await fetch('/api/notifications');
  if (!res.ok) return;
  const data = await res.json();
  document.getElementById('notifCount').textContent = data.unread || 0;
  const list = document.getElementById('notifList');
  if (!data.notifications.length) {
    list.innerHTML = '<p style="color:var(--muted);">Chưa có thông báo nào.</p>';
    return;
  }
  list.innerHTML = data.notifications
    .map(
      (n) => `<div style="padding:10px;border-bottom:1px solid rgba(238,233,223,0.12);${n.is_read ? '' : 'background:rgba(255,177,98,0.12);'}">
        <strong>${escapeHtml(n.title)}</strong>
        <div style="font-size:14px;color:var(--muted);">${escapeHtml(n.body)}</div>
      </div>`
    )
    .join('');
}

let currentCustomers = [];
let currentSearchQuery = '';
let phonesVisible = false;

function renderCustomersTable() {
  const tbody = document.getElementById('custTableBody');
  const q = currentSearchQuery.trim().toLowerCase();
  const rows = q
    ? currentCustomers.filter((c) =>
        `${c.name || ''} ${c.phone_masked || ''} ${c.joint_issue || ''}`.toLowerCase().includes(q)
      )
    : currentCustomers;

  if (!rows.length) {
    tbody.innerHTML = '<tr><td colspan="4">Chưa có khách hàng nào khớp bộ lọc.</td></tr>';
    return;
  }
  tbody.innerHTML = rows
    .map((c) => {
      let badge = '<span class="badge badge-blue">Chưa khóa</span>';
      const tier = c.lock_tier || (c.market_source === 'hot' ? 'hot_active' : 'standard_90d');
      if (tier === 'herbalife_member' || Number(c.is_herbalife_member || 0) === 1) {
        const codeTag = c.herbalife_member_code ? ` (${escapeHtml(c.herbalife_member_code)})` : '';
        badge = `<span class="badge badge-blue">Thẻ TV Herbalife${codeTag}</span>`;
      } else if (tier === 'hot_active') {
        badge = '<span class="badge badge-green">Bảo vệ Nóng (Dài hạn)</span>';
      } else if (c.lock_status === 'expired') {
        badge = '<span class="badge badge-red">Đã mở khóa</span>';
      } else if (tier === 'converted_90d' || c.lock_status === 'converted') {
        badge = `<span class="badge badge-green">Đã mua • Còn ${c.days_left ?? 90} ngày</span>`;
      } else if (c.days_left !== null) {
        const cls = c.days_left <= 3 ? 'badge-red' : c.days_left <= 15 ? 'badge-yellow' : 'badge-green';
        const extNote = Number(c.extension_count || 0) >= 1 ? ' (Gia hạn cuối)' : '';
        badge = `<span class="badge ${cls}">Còn ${c.days_left} ngày${extNote}</span>`;
      }

      const actions = [
        `<a class="btn btn-primary" href="/portal/ai.html?customer_id=${c.id}" style="min-height:32px;padding:4px 10px;font-size:13px;">Trợ lý Zalo</a>`,
      ];
      if (c.can_extend_30d) {
        actions.push(`<button class="btn btn-outline" type="button" style="min-height:32px;padding:4px 10px;font-size:13px;" onclick="extendCustomer30d(${c.id})">+30 ngày</button>`);
      }
      if (tier !== 'herbalife_member' && Number(c.is_herbalife_member || 0) === 0) {
        actions.push(`<button class="btn btn-outline" type="button" style="min-height:32px;padding:4px 10px;font-size:13px;" onclick="markHerbalifeMember(${c.id})">Gắn thẻ TV</button>`);
      }
      actions.push(`<button class="btn btn-outline" type="button" style="min-height:32px;padding:4px 10px;font-size:13px;" onclick="openEditCustomer(${c.id})">Sửa</button>`);
      if (c.can_delete_24h) {
        actions.push(`<button class="btn btn-danger" type="button" style="min-height:32px;padding:4px 10px;font-size:13px;" onclick="deleteCustomer24h(${c.id})">Xóa</button>`);
      }
      const actionHtml = `<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">${actions.join('')}</div>`;

      return `<tr>
        <td><strong>${escapeHtml(c.name)}</strong><div style="font-size:12px;color:var(--muted);">${escapeHtml(c.joint_issue || '')}</div></td>
        <td><span id="phone-${c.id}">${escapeHtml(c.phone_masked)}</span></td>
        <td>${MARKET_LABELS[c.market_source] || c.market_source}</td>
        <td>${badge}${actionHtml}</td>
      </tr>`;
    })
    .join('');
}

window.extendCustomer30d = async (custId) => {
  const res = await fetch(`/api/customers/${custId}/extend-30d`, { method: 'POST' });
  const data = await res.json();
  alert(data.message || data.error);
  if (res.ok) await loadCustomers();
};

window.markHerbalifeMember = async (custId) => {
  const code = prompt('Nhập Mã số Thành viên Herbalife của khách (VD: VNY012345):');
  if (!code) return;
  const res = await fetch(`/api/customers/${custId}/mark-herbalife-member`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ herbalife_member_code: code }),
  });
  const data = await res.json();
  alert(data.message || data.error);
  if (res.ok) await loadCustomers();
};

window.openEditCustomer = async (custId) => {
  const cust = currentCustomers.find((c) => Number(c.id) === Number(custId));
  if (!cust) return;
  const form = document.getElementById('editCustForm');
  const statusBox = document.getElementById('editCustStatus');
  if (statusBox) {
    statusBox.className = 'status-box';
    statusBox.style.display = 'none';
  }
  document.getElementById('editCustId').value = String(cust.id);
  document.getElementById('editCustName').value = cust.name || '';
  document.getElementById('editCustIssue').value = cust.joint_issue || '';
  document.getElementById('editCustNotes').value = '';
  document.getElementById('editCustLockedHint').textContent =
    `SĐT: ${cust.phone_masked} • Thị trường: ${MARKET_LABELS[cust.market_source] || cust.market_source} (giữ nguyên để bảo toàn khóa 90 ngày)`;
  form.style.display = 'block';
  form.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  const res = await fetch(`/api/customers/${custId}/reveal-phone`);
  const data = await res.json().catch(() => ({}));
  if (res.ok && data.health_notes) {
    document.getElementById('editCustNotes').value = data.health_notes;
  }
};

window.deleteCustomer24h = async (custId) => {
  const cust = currentCustomers.find((c) => Number(c.id) === Number(custId));
  const label = cust ? `"${cust.name}" (${cust.phone_masked})` : 'khách hàng này';
  if (!confirm(`Xác nhận xóa ${label}? SĐT sẽ được mở khóa lại ngay (chỉ áp dụng trong 24 giờ đầu).`)) return;
  const res = await fetch(`/api/customers/${custId}`, { method: 'DELETE' });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    alert(data.error || 'Không thể xóa khách hàng.');
    return;
  }
  await loadCustomers();
};

async function loadCustomers() {
  const q = currentMarketFilter ? `?market_source=${encodeURIComponent(currentMarketFilter)}` : '';
  const res = await fetch('/api/customers' + q);
  if (!res.ok) return;
  const data = await res.json();
  currentCustomers = data.customers || [];
  phonesVisible = false;
  const toggleBtn = document.getElementById('toggleAllPhonesBtn');
  if (toggleBtn) toggleBtn.textContent = 'Hiện SĐT';

  const kpiTotal = document.getElementById('kpiTotalCustomers');
  const kpiHot = document.getElementById('kpiHotCustomers');
  if (kpiTotal && !currentMarketFilter) kpiTotal.textContent = String(currentCustomers.length);
  if (kpiHot && !currentMarketFilter) {
    kpiHot.textContent = String(currentCustomers.filter((c) => c.market_source === 'hot').length);
  }

  renderCustomersTable();
}

document.getElementById('custSearchInput')?.addEventListener('input', (e) => {
  currentSearchQuery = e.target.value || '';
  renderCustomersTable();
});

document.getElementById('toggleAllPhonesBtn')?.addEventListener('click', async () => {
  const btn = document.getElementById('toggleAllPhonesBtn');
  if (!currentCustomers.length) return;
  if (phonesVisible) {
    for (const c of currentCustomers) {
      const el = document.getElementById(`phone-${c.id}`);
      if (el) el.textContent = c.phone_masked;
    }
    phonesVisible = false;
    btn.textContent = '👁️ Hiện SĐT';
    return;
  }
  btn.textContent = 'Đang mở...';
  await Promise.all(
    currentCustomers.map(async (c) => {
      const res = await fetch(`/api/customers/${c.id}/reveal-phone`);
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.phone) {
        const el = document.getElementById(`phone-${c.id}`);
        if (el) el.textContent = data.phone;
      }
    })
  );
  phonesVisible = true;
  btn.textContent = '🙈 Ẩn SĐT';
});

async function loadApprovals() {
  const res = await fetch('/api/approvals');
  if (!res.ok) return;
  const data = await res.json();
  const all = [...(data.tier1_pending || []), ...(data.tier2_pending || [])];
  const kpiPending = document.getElementById('kpiPendingApprovals');
  if (kpiPending) kpiPending.textContent = String(all.length);
  const box = document.getElementById('approvalsList');
  if (!all.length) {
    box.innerHTML = '<p style="color:var(--muted);">Không có hồ sơ tuyến dưới nào đang chờ bạn duyệt.</p>';
    return;
  }
  box.innerHTML = all
    .map((m) => {
      const matchBadge =
        m.bizworks_match === 'green_exact'
          ? '<span class="badge badge-green">🟢 Khớp 100% Cây Gốc</span>'
          : m.bizworks_match === 'red_mismatch'
          ? '<span class="badge badge-red">🔴 Lệch Bảo Trợ BizWorks</span>'
          : '<span class="badge badge-yellow">🟡 Mã Mới</span>';
      const tierLabel = m.status === 'pending_sponsor' ? 'Lớp 1 (Bảo trợ)' : 'Lớp 2 (Leader)';
      return `<div style="padding:12px;border:1px solid var(--border);border-radius:12px;margin-bottom:10px;">
        <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:8px;">
          <div>
            <strong>${escapeHtml(m.full_name)}</strong> (${escapeHtml(m.member_code)}) · ${escapeHtml(m.phone)}
            <div style="font-size:13px;color:var(--muted);">Bảo trợ: ${escapeHtml(m.sponsor_code)} · ${tierLabel}</div>
          </div>
          <div>${matchBadge}</div>
        </div>
        <div style="display:flex;gap:8px;margin-top:10px;">
          <button class="btn btn-primary" style="min-height:38px;" onclick="approveMember(${m.id}, 'approve', ${m.bizworks_match === 'red_mismatch'})">✅ Duyệt</button>
          <button class="btn btn-danger" style="min-height:38px;" onclick="approveMember(${m.id}, 'reject', false)">❌ Từ chối</button>
        </div>
      </div>`;
    })
    .join('');
}

window.approveMember = async (memberId, action, isMismatch) => {
  if (action === 'approve' && isMismatch && !confirm('Cảnh báo: Mã bảo trợ lệch cây gốc BizWorks. Bạn vẫn chắc chắn muốn duyệt?')) {
    return;
  }
  const res = await fetch('/api/approvals/action', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ member_id: memberId, action, force_mismatch: isMismatch }),
  });
  const data = await res.json();
  alert(data.message || data.error);
  await Promise.all([loadApprovals(), loadSubtreeStats(), loadNotifications()]);
};

async function loadSubtreeStats() {
  const res = await fetch('/api/subtree/stats');
  if (!res.ok) return;
  const data = await res.json();
  const kpiPv = document.getElementById('kpiSubtreePv');
  const downlines = data.downlines || [];
  if (kpiPv) {
    const sumPv = downlines.reduce((acc, d) => acc + Number(d.total_pv || 0), 0);
    kpiPv.textContent = sumPv.toLocaleString('vi-VN', { maximumFractionDigits: 2 });
  }
  const tbody = document.getElementById('subtreeBody');
  if (!downlines.length) {
    tbody.innerHTML = '<tr><td colspan="6">Chưa có thành viên tuyến dưới active trong nhánh.</td></tr>';
    return;
  }
  const canEditTier = currentUser && (currentUser.role === 'leader' || currentUser.role === 'super_admin');
  tbody.innerHTML = data.downlines
    .map((d) => {
      const pv = Number(d.approved_pv || 0);
      const suggestTier =
        (d.discount_tier < 50 && pv >= 4000) || (d.discount_tier < 42 && pv >= 2500) || (d.discount_tier < 35 && pv >= 500);
      const tierCell = canEditTier
        ? `<select class="form-control downline-tier-sel" data-id="${d.id}" style="min-width:86px;padding:4px 6px;font-size:13px;display:inline-block;width:auto;">
            ${[25, 35, 42, 50].map((t) => `<option value="${t}" ${Number(d.discount_tier) === t ? 'selected' : ''}>${t}%</option>`).join('')}
           </select>${suggestTier ? ' <span style="font-size:11px;color:#059669;font-weight:700;">★ Đủ PV</span>' : ''}<span class="tier-save-msg" style="font-size:11px;color:#059669;margin-left:4px;"></span>`
        : `${d.discount_tier}%`;
      return `<tr>
      <td><strong>${escapeHtml(d.full_name)}</strong></td>
      <td>${escapeHtml(d.member_code)}</td>
      <td>${tierCell}</td>
      <td>${d.customer_count} khách</td>
      <td>${d.approved_bundles}</td>
      <td>${d.approved_pv} PV</td>
    </tr>`;
    })
    .join('');

  if (canEditTier) {
    tbody.querySelectorAll('.downline-tier-sel').forEach((sel) => {
      sel.addEventListener('change', async () => {
        const msgEl = sel.parentElement?.querySelector('.tier-save-msg');
        if (msgEl) msgEl.textContent = '...';
        const res = await fetch('/api/admin/member-tier', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ member_id: Number(sel.dataset.id), discount_tier: Number(sel.value) }),
        });
        if (msgEl) {
          msgEl.textContent = res.ok ? '✓ Đã lưu' : '✕ Lỗi';
          msgEl.style.color = res.ok ? '#059669' : '#dc2626';
        }
      });
    });
  }
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Event Listeners
document.getElementById('modeSimpleBtn')?.addEventListener('click', async () => {
  applyUiMode('simple');
  await fetch('/api/auth/ui-mode', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ui_mode: 'simple' }) });
});
document.getElementById('modeProBtn')?.addEventListener('click', async () => {
  applyUiMode('pro');
  await fetch('/api/auth/ui-mode', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ui_mode: 'pro' }) });
});

document.getElementById('notifBtn').addEventListener('click', () => {
  const p = document.getElementById('notifPanel');
  p.style.display = p.style.display === 'none' ? 'block' : 'none';
});
document.getElementById('markReadBtn').addEventListener('click', async () => {
  await fetch('/api/notifications/read', { method: 'POST' });
  await loadNotifications();
});

document.getElementById('copyAffBtn').addEventListener('click', () => {
  navigator.clipboard.writeText(document.getElementById('affLink').value);
  document.getElementById('copyAffBtn').textContent = 'Đã copy Link Gửi Khách!';
});
document.getElementById('copyInviteBtn').addEventListener('click', () => {
  navigator.clipboard.writeText(document.getElementById('inviteLink').value);
  document.getElementById('copyInviteBtn').textContent = 'Đã copy Link Mời Tuyến Dưới!';
});

document.getElementById('checkPhoneBtn').addEventListener('click', async () => {
  const phone = document.getElementById('checkPhoneInput').value;
  const res = await fetch(`/api/affiliate/check-phone?phone=${encodeURIComponent(phone)}`);
  const data = await res.json();
  const box = document.getElementById('checkPhoneResult');
  box.textContent = data.message || data.error;
  box.className = 'status-box ' + (res.ok && data.available ? 'ok' : 'err');
});

document.getElementById('marketFilterRow').addEventListener('click', async (e) => {
  const btn = e.target.closest('.pill');
  if (!btn) return;
  document.querySelectorAll('#marketFilterRow .pill').forEach((b) => b.classList.remove('active'));
  btn.classList.add('active');
  currentMarketFilter = btn.dataset.market || '';
  await loadCustomers();
});

document.getElementById('toggleAddCustBtn').addEventListener('click', () => {
  const f = document.getElementById('addCustForm');
  const isHidden = window.getComputedStyle(f).display === 'none';
  f.style.display = isHidden ? 'block' : 'none';
});

document.getElementById('closeAddCustBtn')?.addEventListener('click', () => {
  const f = document.getElementById('addCustForm');
  if (f) f.style.display = 'none';
});

document.getElementById('closeEditCustBtn')?.addEventListener('click', () => {
  const f = document.getElementById('editCustForm');
  if (f) f.style.display = 'none';
});

document.getElementById('editCustForm')?.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = Number(document.getElementById('editCustId').value || 0);
  if (!id) return;
  const res = await fetch(`/api/customers/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('editCustName').value,
      joint_issue: document.getElementById('editCustIssue').value,
      health_notes: document.getElementById('editCustNotes').value,
    }),
  });
  const data = await res.json().catch(() => ({}));
  const box = document.getElementById('editCustStatus');
  box.textContent = res.ok ? data.message || 'Đã cập nhật thông tin!' : data.error || 'Lỗi cập nhật.';
  box.className = 'status-box ' + (res.ok ? 'ok' : 'err');
  box.style.display = 'block';
  if (res.ok) {
    await loadCustomers();
    setTimeout(() => {
      document.getElementById('editCustForm').style.display = 'none';
    }, 600);
  }
});

document.getElementById('addCustForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const res = await fetch('/api/customers', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      name: document.getElementById('cName').value,
      phone: document.getElementById('cPhone').value,
      market_source: document.getElementById('cMarket').value,
      joint_issue: document.getElementById('cIssue').value,
      health_notes: document.getElementById('cNotes').value,
      herbalife_member_code: document.getElementById('cHerbalifeCode')?.value || '',
    }),
  });
  const data = await res.json();
  const box = document.getElementById('addCustStatus');
  const mVal = document.getElementById('cMarket').value;
  const hCode = (document.getElementById('cHerbalifeCode')?.value || '').trim();
  const okMsg = hCode
    ? 'Đã lưu Thành viên Herbalife & bảo vệ theo Cây Bảo Trợ!'
    : mVal === 'hot'
    ? 'Đã lưu khách Thị trường Nóng & bảo vệ dài hạn!'
    : 'Đã lưu khách hàng & khóa 90 ngày!';
  box.textContent = res.ok ? okMsg : data.error;
  box.className = 'status-box ' + (res.ok ? 'ok' : 'err');
  if (res.ok) {
    e.target.reset();
    await loadCustomers();
  }
});

document.getElementById('logoutBtn').addEventListener('click', async () => {
  await fetch('/api/auth/logout', { method: 'POST' });
  await clearDeviceCaches();
  window.location.href = '/portal/login.html';
});

document.getElementById('handoverBtn')?.addEventListener('click', async () => {
  const res = await fetch('/api/admin/handover-care', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from_member_id: Number(document.getElementById('handoverFrom').value || 0),
      to_member_id: Number(document.getElementById('handoverTo').value || 0),
    }),
  });
  const data = await res.json();
  const box = document.getElementById('handoverMsg');
  box.className = `status-box ${res.ok ? 'ok' : 'err'}`;
  box.textContent = res.ok
    ? `Đã bàn giao ${data.transferred_customers} hồ sơ khách sang thành viên #${data.to_member_id}!`
    : (data.error || 'Lỗi bàn giao.');
});

document.getElementById('issueResetBtn')?.addEventListener('click', async () => {
  const code = document.getElementById('resetTargetCode').value;
  const res = await fetch('/api/approvals/reset-token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ member_code: code }),
  });
  const data = await res.json();
  const box = document.getElementById('issueResetResult');
  box.className = `status-box ${res.ok ? 'ok' : 'err'}`;
  box.textContent = res.ok ? data.zalo_text : (data.error || 'Lỗi cấp mã.');
});

document.getElementById('menuToggleBtn')?.addEventListener('click', () => {
  document.body.classList.toggle('sidebar-open');
});
document.getElementById('portalBackdrop')?.addEventListener('click', () => {
  document.body.classList.remove('sidebar-open');
});

document.querySelectorAll('.kpi-card[data-kpi-action]').forEach((card) => {
  const runAction = async () => {
    const act = card.getAttribute('data-kpi-action');
    if (act === 'all' || act === 'hot') {
      const targetMarket = act === 'hot' ? 'hot' : '';
      currentMarketFilter = targetMarket;
      document.querySelectorAll('#marketFilterRow .pill').forEach((p) => {
        p.classList.toggle('active', (p.getAttribute('data-market') || '') === targetMarket);
      });
      await loadCustomers();
      document.getElementById('customersSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (act === 'approvals') {
      document.getElementById('approvalsSection')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    } else if (act === 'subtree') {
      const el = document.getElementById('subtreeStatsBox') || document.getElementById('approvalsSection');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };
  card.addEventListener('click', runAction);
  card.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      runAction();
    }
  });
});

initPortal();
