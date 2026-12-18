import { apiJson, escHtml, fmtNum, fmtVnd, initPortalHeader, startCrossDeviceSync } from './portal-shared.js';

const PRESET_RATES = {
  leader_10: { invite_to_interest: 60, interest_to_phone: 60, phone_to_quality: 50, quality_to_consult: 70, consult_to_close: 35 },
  mid_15: { invite_to_interest: 50, interest_to_phone: 50, phone_to_quality: 40, quality_to_consult: 60, consult_to_close: 25 },
  newbie_20: { invite_to_interest: 40, interest_to_phone: 40, phone_to_quality: 35, quality_to_consult: 50, consult_to_close: 20 },
};

function showBox(id, ok, msg) {
  const el = document.getElementById(id);
  el.className = `status-box ${ok ? 'ok' : 'err'}`;
  el.textContent = msg;
}

function readGoalPayload() {
  const rInvite = Number(document.getElementById('rateInvite').value || 50) / 100;
  const rPhone = Number(document.getElementById('ratePhone').value || 50) / 100;
  const rQual = Number(document.getElementById('rateQual').value || 40) / 100;
  const rConsult = Number(document.getElementById('rateConsult').value || 60) / 100;
  const rClose = Number(document.getElementById('rateClose').value || 25) / 100;

  return {
    targetIncome: Number(document.getElementById('targetIncome').value || 0),
    tier: Number(document.getElementById('tierSelect').value || 50),
    mode: document.getElementById('modeSelect').value,
    comboType: document.getElementById('comboSelect').value,
    recurringCustomers: Number(document.getElementById('recurringInput').value || 0),
    funnelPreset: document.getElementById('funnelPreset').value,
    split: {
      retail: Number(document.getElementById('splitRetail').value || 40),
      wholesale: Number(document.getElementById('splitWholesale').value || 30),
      system: Number(document.getElementById('splitSystem').value || 30),
    },
    customFunnel: {
      inviteToPhone: Math.max(0.05, rInvite * rPhone),
      phoneToQuality: Math.max(0.05, rQual),
      qualityToClose: Math.max(0.02, rConsult * rClose),
    },
  };
}

function renderBreakdown(plan) {
  const m = plan.monthly || {};
  const w = plan.weekly || {};
  const d = plan.daily || {};
  const rows = [
    ['Cả Tháng (26 ngày)', m.totalBundles, m.totalPv, m.invites, m.phones, m.qualityCalls, m.newCustomersNeeded],
    ['Mỗi Tuần (4 tuần)', w.bundles, Number((m.totalPv / 4).toFixed(1)), w.invites, w.phones, w.qualityCalls, w.newCustomers],
    ['Mỗi Ngày (1/26)', Number((m.totalBundles / 26).toFixed(1)), Number((m.totalPv / 26).toFixed(1)), d.invites, d.phones, d.qualityCalls, Number((m.newCustomersNeeded / 26).toFixed(1))],
  ];
  document.getElementById('planBreakdownBody').innerHTML = rows
    .map(
      ([label, bundles, pv, inv, ph, qual, cust]) => `
      <tr>
        <td><strong>${label}</strong></td>
        <td>${fmtNum(bundles, 1)} bộ</td>
        <td>${fmtNum(pv, 1)} PV</td>
        <td>${inv}</td>
        <td>${ph}</td>
        <td>${qual}</td>
        <td>${cust} khách mới</td>
      </tr>`
    )
    .join('');

  const parts = [];
  if (m.retailBundles > 0) parts.push(`<strong>${m.retailBundles} bộ</strong> Bán lẻ`);
  if (m.wholesaleBundles > 0) parts.push(`<strong>${m.wholesaleBundles} bộ</strong> Chênh sỉ`);
  if (m.systemBundles > 0) parts.push(`<strong>${m.systemBundles} bộ</strong> Hệ thống`);

  document.getElementById('moxaHint').innerHTML =
    `<div>🎯 Để đạt <strong>${fmtVnd(plan.targetIncome)}/tháng</strong>: cần tổng <strong>${m.totalBundles} bộ (${fmtNum(m.totalPv, 1)} PV)</strong>${parts.length ? ` = ${parts.join(' + ')}` : ''}.</div>` +
    `<div style="margin-top:4px;color:var(--emerald);font-weight:600;">👉 Riêng phần Bán lẻ chỉ cần chốt thêm <strong>${m.newCustomersNeeded} khách mới</strong> (đã trừ khách tái tiêu dùng sẵn có).</div>`;
}

async function calculatePlan() {
  const { ok, data } = await apiJson('/api/goals/calculate', {
    method: 'POST',
    body: JSON.stringify(readGoalPayload()),
  });
  if (!ok || !data.plan) {
    showBox('goalMsg', false, data.error || 'Không thể tính kế hoạch.');
    return;
  }
  renderBreakdown(data.plan);
}

async function calculateMatrix() {
  const addons = Array.from(document.querySelectorAll('#addonChecks input:checked')).map((el) => el.value);
  const { ok, data } = await apiJson('/api/goals/calculate', {
    method: 'POST',
    body: JSON.stringify({ matrix_addons: addons }),
  });
  if (!ok || !data.matrix) return;
  const info = data.matrix;
  const m = info.matrix || {};
  const tiers = [
    [50, m.tier50],
    [42, m.tier42],
    [35, m.tier35],
    [25, m.tier25],
  ];
  document.getElementById('matrixBody').innerHTML = tiers
    .map(
      ([tier, t]) => `
      <tr>
        <td><strong>${tier}%</strong></td>
        <td>${fmtVnd(info.prices?.retail)}</td>
        <td>${fmtVnd(t?.cost)}</td>
        <td style="color:var(--emerald);font-weight:700;">${fmtVnd(t?.retail_profit)}</td>
        <td>${fmtNum(info.pv, 2)} PV</td>
        <td>${info.qualifies_49pv_gift ? 'Đạt mốc >= 49 PV (+1 bộ lẻ)' : 'Chưa đủ 49 PV/đơn'}</td>
      </tr>`
    )
    .join('');
}

async function loadMyGoalAndRollup() {
  const { ok, data } = await apiJson('/api/goals/me');
  if (ok && data.goal) {
    document.getElementById('sumMonthBundles').textContent =
      `${data.actual?.bundles || 0} / ${data.goal.target_bundles} bộ`;
    document.getElementById('sumMonthPv').textContent =
      `${fmtNum(data.actual?.pv || 0, 1)} / ${fmtNum(data.goal.target_pv, 1)} PV`;
  }

  const rollupRes = await apiJson('/api/goals/rollup');
  if (rollupRes.ok && Array.isArray(rollupRes.data.members)) {
    const body = document.getElementById('rollupBody');
    if (!rollupRes.data.members.length) {
      body.innerHTML = '<tr><td colspan="5" style="color:var(--muted);">Chưa có thành viên tuyến dưới nào chốt mục tiêu tháng này.</td></tr>';
      return;
    }
    body.innerHTML = rollupRes.data.members
      .map((m) => {
        const badge = m.pace_alert === 'behind' ? 'badge-red' : 'badge-green';
        const label = m.pace_alert === 'behind' ? 'Chậm tiến độ' : 'Đúng tiến độ';
        return `
          <tr>
            <td><strong>${escHtml(m.full_name)}</strong> (${escHtml(m.member_code || '')})</td>
            <td>${m.discount_tier}%</td>
            <td>${m.actual_bundles} / ${m.target_bundles} bộ</td>
            <td>${fmtNum(m.actual_pv, 1)} / ${fmtNum(m.target_pv, 1)} PV</td>
            <td><span class="badge ${badge}">${label}</span></td>
          </tr>`;
      })
      .join('');
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  document.getElementById('tierSelect').value = String(user.discount_tier || 50);

  document.getElementById('funnelPreset').addEventListener('change', (e) => {
    const r = PRESET_RATES[e.target.value];
    if (!r) return;
    document.getElementById('rateInvite').value = r.invite_to_interest;
    document.getElementById('ratePhone').value = r.interest_to_phone;
    document.getElementById('rateQual').value = r.phone_to_quality;
    document.getElementById('rateConsult').value = r.quality_to_consult;
    document.getElementById('rateClose').value = r.consult_to_close;
  });

  document.getElementById('goalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    calculatePlan();
  });

  document.getElementById('commitBtn').addEventListener('click', async () => {
    const { ok, data } = await apiJson('/api/goals/commit', {
      method: 'POST',
      body: JSON.stringify(readGoalPayload()),
    });
    if (!ok) {
      showBox('goalMsg', false, data.error || 'Chốt mục tiêu thất bại.');
      return;
    }
    renderBreakdown(data.plan);
    showBox('goalMsg', true, 'Đã chốt mục tiêu tháng và đồng bộ KPI (ẩn thu nhập) lên tuyến trên gần nhất!');
    loadMyGoalAndRollup();
  });

  document.getElementById('tickForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await apiJson('/api/goals/tick', {
      method: 'POST',
      body: JSON.stringify({
        invites_done: Number(document.getElementById('tickInvites').value || 0),
        phones_done: Number(document.getElementById('tickPhones').value || 0),
        quality_calls_done: Number(document.getElementById('tickQuals').value || 0),
      }),
    });
    showBox('tickMsg', ok, ok ? `Đã lưu tiến độ ngày ${data.day}!` : (data.error || 'Lỗi lưu tiến độ.'));
  });

  document.getElementById('matrixBtn').addEventListener('click', calculateMatrix);

  const loadOnboarding = async () => {
    const { ok, data } = await apiJson('/api/onboarding');
    if (!ok) return;
    document.getElementById('onboardPctBadge').textContent = `${data.completed_pct || 0}%`;

    const box = document.getElementById('onboardingList');
    box.innerHTML = (data.items || [])
      .map(
        (it) => `
        <label style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;border:1px solid var(--border-subtle);border-radius:10px;margin-bottom:8px;cursor:pointer;background:${it.done ? 'rgba(16,185,129,0.14)' : 'var(--deep)'};transition:background 0.15s ease;">
          <input class="onboard-chk" data-key="${it.key}" type="checkbox" ${it.done ? 'checked' : ''} style="margin-top:3px;accent-color:var(--gold);">
          <span style="font-size:14px;font-weight:500;line-height:1.45;">${escHtml(it.label)}</span>
        </label>`
      )
      .join('');

    box.querySelectorAll('.onboard-chk').forEach((chk) => {
      chk.addEventListener('change', async () => {
        const res = await apiJson('/api/onboarding', {
          method: 'POST',
          body: JSON.stringify({ checklist: { [chk.dataset.key]: chk.checked } }),
        });
        if (res.ok) {
          document.getElementById('onboardPctBadge').textContent = `${res.data.completed_pct}%`;
          await loadOnboarding();
        }
      });
    });
  };

  const syncGoalUi = () => {
    const val = Number(document.getElementById('targetIncome').value || 0);
    const hint = document.getElementById('targetIncomeHint');
    if (hint) hint.textContent = `= ${fmtVnd(val)}/tháng`;
    const mode = document.getElementById('modeSelect').value;
    const splitBox = document.getElementById('splitBox');
    if (splitBox) splitBox.style.display = mode === 'combined_3_streams' ? 'block' : 'none';
  };
  document.getElementById('targetIncome').addEventListener('input', syncGoalUi);
  document.getElementById('modeSelect').addEventListener('change', () => {
    syncGoalUi();
    calculatePlan();
  });
  syncGoalUi();

  await Promise.all([calculatePlan(), calculateMatrix(), loadMyGoalAndRollup(), loadOnboarding()]);
  startCrossDeviceSync(async () => {
    await Promise.all([loadMyGoalAndRollup(), loadOnboarding()]);
  });
});
