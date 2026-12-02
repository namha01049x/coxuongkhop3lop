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
  const m = mode === 'pro' ? 'pro' : 'simple';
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
    meta.textContent = `${user.full_name} • ${user.herbalife_id} • Cấp ${user.discount_tier}%`;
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
  return user;
}
