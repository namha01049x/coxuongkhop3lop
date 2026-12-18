// Shared helpers for Stage 2+ Portal pages (Auth, Mode Switch, Formatting, Safe DOM)

export function escHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function fmtVnd(amount) {
  return `${Math.round(Number(amount || 0)).toLocaleString('vi-VN')} đ`;
}

export function fmtNum(n, digits = 2) {
  return Number(n || 0).toLocaleString('vi-VN', { maximumFractionDigits: digits });
}

export async function apiJson(url, options = {}) {
  const res = await fetch(url, {
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
    ...options,
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, status: res.status, data };
}

/**
 * Tự động đồng bộ dữ liệu giữa máy tính, điện thoại và tablet khi chuyển tab/mở lại app hoặc định kỳ.
 */
export function startCrossDeviceSync(syncFn, intervalMs = 20000) {
  if (typeof syncFn !== 'function') return;
  let lastRun = Date.now();
  let running = false;

  const trigger = async () => {
    if (running || document.visibilityState === 'hidden') return;
    if (Date.now() - lastRun < 1500) return;
    running = true;
    lastRun = Date.now();
    try {
      await syncFn();
    } catch {
      // ignore transient network glitches during background sync
    } finally {
      running = false;
    }
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') trigger();
  });
  window.addEventListener('focus', trigger);
  setInterval(trigger, intervalMs);
}

export function applyUiMode(mode) {
  const m = mode === 'simple' ? 'simple' : 'pro';
  document.body.setAttribute('data-mode', m);
  const simpleBtn = document.getElementById('modeSimpleBtn');
  const proBtn = document.getElementById('modeProBtn');
  if (simpleBtn) simpleBtn.classList.toggle('active', m === 'simple');
  if (proBtn) proBtn.classList.toggle('active', m === 'pro');
}

export async function initPortalHeader() {
  if (!sessionStorage.getItem('cxk_session_active')) {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => {});
    location.href = '/portal/login.html';
    return null;
  }
  const res = await fetch('/api/auth/me', { cache: 'no-store' });
  if (!res.ok) {
    location.href = '/portal/login.html';
    return null;
  }
  const { user } = await res.json();
  const meta = document.getElementById('userMeta');
  if (meta) {
    const codeText = user.member_code || user.herbalife_id || 'Chưa có mã';
    meta.textContent = `${user.full_name} • ${codeText} • Cấp ${user.discount_tier}%`;
  }
  applyUiMode(user.ui_mode);

  const bindMode = (btnId, mode) => {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener('click', async () => {
      applyUiMode(mode);
      await apiJson('/api/auth/me/mode', {
        method: 'PATCH',
        body: JSON.stringify({ ui_mode: mode }),
      });
    });
  };
  bindMode('modeSimpleBtn', 'simple');
  bindMode('modeProBtn', 'pro');

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await fetch('/api/auth/logout', { method: 'POST' });
      localStorage.clear();
      sessionStorage.clear();
      location.href = '/portal/login.html';
    });
  }

  initSidebarDrawer();
  initDevicePreview(user);
  return user;
}

/**
 * Thêm bộ chuyển xem thử giao diện Máy tính / Tablet / Điện thoại ở góc dưới trái Sidebar cho Leader/Super Admin.
 */
export function initDevicePreview(user) {
  if (!user || (user.role !== 'leader' && user.role !== 'super_admin')) return;
  if (window.self !== window.top) return;

  const footer = document.querySelector('.sidebar-footer');
  if (!footer || document.getElementById('devicePreviewBox')) return;

  const box = document.createElement('div');
  box.id = 'devicePreviewBox';
  box.className = 'device-preview-box';
  box.innerHTML = `
    <div class="device-preview-label">Xem giao diện</div>
    <div class="device-switch" role="group" aria-label="Chọn thiết bị xem thử">
      <button class="device-btn active" type="button" data-device="desktop">🖥️ PC</button>
      <button class="device-btn" type="button" data-device="tablet">📲 Tablet</button>
      <button class="device-btn" type="button" data-device="mobile">📱 ĐT</button>
    </div>
  `;
  footer.prepend(box);

  const openDeviceOverlay = (device) => {
    const existing = document.getElementById('devicePreviewOverlay');
    if (existing) existing.remove();
    if (device === 'desktop') return;

    const width = device === 'tablet' ? '768px' : '390px';
    const label = device === 'tablet' ? '📲 Chế độ Tablet (768px)' : '📱 Chế độ Điện thoại (390px)';

    const overlay = document.createElement('div');
    overlay.id = 'devicePreviewOverlay';
    overlay.className = 'device-preview-overlay';
    overlay.innerHTML = `
      <div class="device-preview-bar">
        <strong style="color:var(--navy);font-size:14px;">${label}</strong>
        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button class="btn btn-outline" type="button" data-switch="tablet" style="min-height:36px;padding:4px 12px;">📲 Tablet</button>
          <button class="btn btn-outline" type="button" data-switch="mobile" style="min-height:36px;padding:4px 12px;">📱 Điện thoại</button>
          <button class="btn btn-primary" type="button" data-switch="desktop" style="min-height:36px;padding:4px 14px;">🖥️ Về Máy tính</button>
        </div>
      </div>
      <div class="device-preview-stage">
        <iframe class="device-preview-frame" src="${escHtml(window.location.href)}" style="width:${width};" title="Xem thử giao diện ${device}"></iframe>
      </div>
    `;
    document.body.appendChild(overlay);

    overlay.querySelectorAll('[data-switch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-switch');
        if (next === 'desktop') {
          overlay.remove();
          box.querySelectorAll('.device-btn').forEach((b) => b.classList.toggle('active', b.dataset.device === 'desktop'));
        } else {
          openDeviceOverlay(next);
          box.querySelectorAll('.device-btn').forEach((b) => b.classList.toggle('active', b.dataset.device === next));
        }
      });
    });
  };

  box.querySelectorAll('.device-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const dev = btn.dataset.device;
      box.querySelectorAll('.device-btn').forEach((b) => b.classList.toggle('active', b === btn));
      openDeviceOverlay(dev);
    });
  });
}

export function initSidebarDrawer() {
  const toggleBtn = document.getElementById('menuToggleBtn');
  const backdrop = document.getElementById('portalBackdrop');
  if (!toggleBtn && !backdrop) return;
  const close = () => document.body.classList.remove('sidebar-open');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      document.body.classList.toggle('sidebar-open');
    });
  }
  if (backdrop) {
    backdrop.addEventListener('click', close);
  }
  document.querySelectorAll('.portal-sidebar .nav-tab').forEach((link) => {
    link.addEventListener('click', close);
  });
}
