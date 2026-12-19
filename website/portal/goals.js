import { apiJson, escHtml, fmtNum, fmtVnd, initPortalHeader, startCrossDeviceSync } from './portal-shared.js';

const PRESET_RATES = {
  leader_10: { invite_to_interest: 60, interest_to_phone: 65, phone_to_quality: 50, quality_to_consult: 65, consult_to_close: 33 },
  mid_15: { invite_to_interest: 45, interest_to_phone: 60, phone_to_quality: 45, quality_to_consult: 60, consult_to_close: 25 },
  newbie_20: { invite_to_interest: 30, interest_to_phone: 50, phone_to_quality: 40, quality_to_consult: 60, consult_to_close: 25 },
};

let lastRetailProfit = 1179140;
let detectedWholesaleTeam = { count25: 0, count35: 0, count42: 0 };

function updatePeaseSummary() {
  const box = document.getElementById('peaseSummaryBox');
  if (!box) return;
  const rI = Number(document.getElementById('rateInvite').value || 50) / 100;
  const rP = Number(document.getElementById('ratePhone').value || 50) / 100;
  const rQ = Number(document.getElementById('rateQual').value || 40) / 100;
  const rC = Number(document.getElementById('rateConsult').value || 60) / 100;
  const rCl = Number(document.getElementById('rateClose').value || 25) / 100;

  const overall = Math.max(0.001, rI * rP * rQ * rC * rCl);
  const invitesPerSale = Math.ceil(1 / overall);
  const interestedPerSale = Math.max(1, Math.round(invitesPerSale * rI));
  const phonesPerSale = Math.max(1, Math.round(interestedPerSale * rP));
  const qualsPerSale = Math.max(1, Math.round(phonesPerSale * rQ));
  const consultsPerSale = Math.max(1, Math.round(qualsPerSale * rC));
  const valuePerInvite = Math.round(lastRetailProfit / Math.max(1, invitesPerSale));

  box.innerHTML =
    `<div><strong>Quy luật bình quân của bạn:</strong> Cứ mời <strong>${invitesPerSale} người</strong> → <strong>${interestedPerSale} người</strong> quan tâm (xin SĐT) → <strong>${phonesPerSale} người</strong> nghe máy → <strong>${qualsPerSale} cuộc</strong> tư vấn kỹ → <strong>${consultsPerSale} cuộc</strong> hẹn 1-1 → <strong>chốt 1 khách mới</strong> (${fmtNum(overall * 100, 1)}%).</div>` +
    `<div style="margin-top:4px;color:var(--emerald);font-weight:600;">💡 Mỗi lời mời (kể cả bị từ chối) đều giúp bạn tiến 1 bước tới đơn hàng — giá trị trung bình <strong>~${fmtVnd(valuePerInvite)} / lời mời</strong>!</div>`;
}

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

  const split = {
    retail: Number(document.getElementById('splitRetail').value || 0),
    wholesale: Number(document.getElementById('splitWholesale').value || 0),
    system: Number(document.getElementById('splitSystem').value || 0),
  };
  const mode = split.retail === 100 && split.wholesale === 0 && split.system === 0 ? 'retail_only' : 'combined_3_streams';

  return {
    targetIncome: Number(document.getElementById('targetIncome').value || 0),
    tier: Number(document.getElementById('tierSelect').value || 50),
    mode,
    comboType: document.getElementById('comboSelect').value,
    recurringCustomers: Number(document.getElementById('recurringInput').value || 0),
    funnelPreset: document.getElementById('funnelPreset').value,
    split,
    customFunnel: {
      inviteToPhone: Math.max(0.05, rInvite * rPhone),
      phoneToQuality: Math.max(0.05, rQual),
      qualityToClose: Math.max(0.02, rConsult * rClose),
    },
    wholesaleTeam: {
      count25: Math.max(0, Number(document.getElementById('teamCount25')?.value || 0)),
      count35: Math.max(0, Number(document.getElementById('teamCount35')?.value || 0)),
      count42: Math.max(0, Number(document.getElementById('teamCount42')?.value || 0)),
    },
  };
}

function renderBreakdown(plan) {
  const m = plan.monthly || {};
  const w = plan.weekly || {};
  const d = plan.daily || {};
  const dCust = Number((m.newCustomersNeeded / 26).toFixed(1));
  const rows = [
    ['Cả Tháng (26 ngày)', m.totalBundles, m.totalPv, m.invites, m.phones, m.qualityCalls, m.newCustomersNeeded],
    ['Mỗi Tuần (4 tuần)', w.bundles, Number((m.totalPv / 4).toFixed(1)), w.invites, w.phones, w.qualityCalls, w.newCustomers],
    ['Mỗi Ngày (1/26)', Number((m.totalBundles / 26).toFixed(1)), Number((m.totalPv / 26).toFixed(1)), d.invites, d.phones, d.qualityCalls, dCust],
  ];
  document.getElementById('planBreakdownBody').innerHTML = rows
    .map(
      ([label, bundles, pv, inv, ph, qual, cust]) => `
      <tr>
        <td><strong>${label}</strong></td>
        <td>${fmtNum(bundles, 1)} bộ</td>
        <td>${fmtNum(pv, 1)} PV</td>
        <td>${inv} người</td>
        <td>${ph} người</td>
        <td>${qual} cuộc</td>
        <td><strong>${cust} khách</strong></td>
      </tr>`
    )
    .join('');

  // Đồng bộ mục tiêu ngày từ Mục 3 sang Mục 2 (Nhắc việc & Tick tiến độ)
  const elInv = document.getElementById('targetDailyInvites');
  const elPh = document.getElementById('targetDailyPhones');
  const elQual = document.getElementById('targetDailyQuals');
  if (elInv) elInv.textContent = `(/ ${d.invites || 0})`;
  if (elPh) elPh.textContent = `(/ ${d.phones || 0})`;
  if (elQual) elQual.textContent = `(/ ${d.qualityCalls || 0})`;

  const parts = [];
  if (m.retailBundles > 0) parts.push(`<strong>${m.retailBundles} bộ</strong> Bán lẻ`);
  if (m.wholesaleBundles > 0) parts.push(`<strong>${m.wholesaleBundles} bộ</strong> Chênh sỉ`);
  if (m.systemBundles > 0) parts.push(`<strong>${m.systemBundles} bộ</strong> Hệ thống`);

  document.getElementById('moxaHint').innerHTML =
    `<div>🎯 Để đạt <strong>${fmtVnd(plan.targetIncome)}/tháng</strong>: cần tổng <strong>${m.totalBundles} bộ (${fmtNum(m.totalPv, 1)} PV)</strong>${parts.length ? ` = ${parts.join(' + ')}` : ''}.</div>` +
    `<div style="margin-top:4px;color:var(--emerald);font-weight:600;">👉 Riêng phần Bán lẻ chỉ cần chốt thêm <strong>${m.newCustomersNeeded} khách mới</strong> (đã trừ khách tái tiêu dùng sẵn có).</div>`;
}

let isCalculatingPlan = false;

function setPlanStale(stale) {
  const banner = document.getElementById('planStaleBanner');
  const badge = document.getElementById('planStaleBadge');
  const wrap = document.getElementById('planContentWrap');
  const btn = document.getElementById('calcBtn');
  if (banner) banner.style.display = stale ? 'block' : 'none';
  if (badge) badge.style.display = stale ? 'inline-block' : 'none';
  if (wrap) wrap.style.opacity = stale ? '0.52' : '1';
  if (btn && !isCalculatingPlan) {
    btn.textContent = stale ? '⚡ Tính kế hoạch ngay (có thay đổi)' : 'Tính kế hoạch ngay';
  }
}

function updatePlanStepRows(activeIdx, doneAll = false) {
  const rows = document.querySelectorAll('#planStepsList [data-step]');
  const baseLabels = [
    'Bước 1/4: Đọc mục tiêu thu nhập, cấp chiết khấu & trừ khách tái tiêu dùng...',
    'Bước 2/4: Chia tỷ trọng nguồn thu & quy đổi số bộ / điểm PV...',
    'Bước 3/4: Áp dụng Quy luật Bình quân 5 bước tính ngược số người cần mời...',
    'Bước 4/4: Chia nhỏ KPI hành động theo Tháng (26 ngày) → Tuần → Ngày...',
  ];
  rows.forEach((el) => {
    const idx = Number(el.dataset.step);
    if (doneAll || idx < activeIdx) {
      el.textContent = `✅ ${baseLabels[idx]}`;
      el.style.color = 'var(--emerald)';
      el.style.fontWeight = '600';
    } else if (idx === activeIdx) {
      el.textContent = `🔄 ${baseLabels[idx]}`;
      el.style.color = 'var(--navy)';
      el.style.fontWeight = '700';
    } else {
      el.textContent = `⏳ ${baseLabels[idx]}`;
      el.style.color = 'var(--muted)';
      el.style.fontWeight = '400';
    }
  });
}

function runPlanCountdown(durationMs = 8000) {
  return new Promise((resolve) => {
    const progressBox = document.getElementById('planProgressBox');
    const bar = document.getElementById('planProgressBar');
    const countdownEl = document.getElementById('planCountdownText');
    const btn = document.getElementById('calcBtn');
    const wrap = document.getElementById('planContentWrap');

    if (progressBox) progressBox.style.display = 'block';
    if (wrap) wrap.style.opacity = '0.38';
    updatePlanStepRows(0, false);

    const startedAt = Date.now();
    const timer = setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const ratio = Math.min(1, elapsed / durationMs);
      const pct = Math.round(ratio * 100);
      const remainSec = Math.max(0, Math.ceil((durationMs - elapsed) / 1000));
      const stepIdx = Math.min(3, Math.floor(ratio * 4));

      if (bar) bar.style.width = `${pct}%`;
      if (countdownEl) countdownEl.textContent = remainSec > 0 ? `Còn ${remainSec} giây (${pct}%)` : 'Hoàn tất (100%)';
      if (btn) btn.textContent = remainSec > 0 ? `Đang tính kế hoạch... (${remainSec}s)` : 'Đang hoàn tất...';
      updatePlanStepRows(stepIdx, ratio >= 1);

      if (ratio >= 1) {
        clearInterval(timer);
        resolve();
      }
    }, 100);
  });
}

async function calculatePlan({ feedback = false, animate8s = false } = {}) {
  if (isCalculatingPlan) return;
  const payload = readGoalPayload();
  if (payload.mode === 'combined_3_streams') {
    const sum = payload.split.retail + payload.split.wholesale + payload.split.system;
    if (sum !== 100) {
      showBox('goalMsg', false, `Tổng 3 tỷ trọng hiện là ${sum}% (cần đúng 100% để áp dụng).`);
      return;
    }
  }

  const btn = document.getElementById('calcBtn');
  const progressBox = document.getElementById('planProgressBox');
  const resultCard = document.getElementById('planResultCard');

  if (!animate8s) {
    const { ok, data } = await apiJson('/api/goals/calculate', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
    if (!ok || !data.plan) {
      showBox('goalMsg', false, data.error || 'Không thể tính kế hoạch.');
      return;
    }
    renderBreakdown(data.plan);
    updatePeaseSummary();
    setPlanStale(false);
    if (feedback) {
      showBox('goalMsg', true, 'Đã tính và cập nhật Bảng chia nhỏ việc cần làm bên dưới!');
      resultCard?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
    return;
  }

  isCalculatingPlan = true;
  if (btn) btn.disabled = true;
  showBox('goalMsg', true, 'Đang phân tích thông số trong 8 giây — vui lòng xem tiến trình ở Bảng 3 bên dưới...');
  resultCard?.scrollIntoView({ behavior: 'smooth', block: 'center' });

  try {
    const [apiRes] = await Promise.all([
      apiJson('/api/goals/calculate', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
      runPlanCountdown(8000),
    ]);

    const { ok, data } = apiRes;
    if (!ok || !data.plan) {
      if (progressBox) progressBox.style.display = 'none';
      showBox('goalMsg', false, data.error || 'Không thể tính kế hoạch.');
      return;
    }

    if (progressBox) progressBox.style.display = 'none';
    renderBreakdown(data.plan);
    updatePeaseSummary();
    setPlanStale(false);
    showBox('goalMsg', true, '✅ Đã hoàn tất tính kế hoạch mới và cập nhật Bảng chia nhỏ việc cần làm!');

    if (resultCard) {
      resultCard.style.boxShadow = '0 0 0 3px rgba(16, 185, 129, 0.35)';
      setTimeout(() => {
        resultCard.style.boxShadow = '';
      }, 1600);
    }
  } finally {
    isCalculatingPlan = false;
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Tính kế hoạch ngay';
    }
  }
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
  const activeTier = Number(document.getElementById('tierSelect')?.value || 50);
  const activeTierKey = `tier${activeTier}`;
  if (m[activeTierKey]?.retail_profit) {
    lastRetailProfit = Number(m[activeTierKey].retail_profit);
    updatePeaseSummary();
  }
  const summaryBar = document.getElementById('matrixSummaryBar');
  if (summaryBar) {
    const itemNames = Array.isArray(info.items) ? info.items.join(' + ') : 'Xtra-Cal + Joint Support';
    summaryBar.innerHTML =
      `📦 <strong>Bộ đang tính:</strong> ${escHtml(itemNames)} · ` +
      `<strong>Giá lẻ niêm yết:</strong> ${fmtVnd(info.prices?.retail)} · ` +
      `<strong>Tổng PV:</strong> ${fmtNum(info.pv, 2)} PV`;
  }
  const fmtSpread = (netVal, grossVal) =>
    netVal !== undefined
      ? `<strong style="color:var(--navy);">${fmtVnd(netVal)}</strong><div style="font-size:11px;color:var(--muted);">gốc ${fmtVnd(grossVal)}</div>`
      : '<span style="color:var(--muted);">—</span>';
  const giftBadge = info.qualifies_49pv_gift
    ? '<div style="font-size:11.5px;color:var(--emerald);font-weight:700;">✅ Đạt &gt;= 49 PV (+1 bộ)</div>'
    : '<div style="font-size:11.5px;color:var(--muted);">Chưa đủ 49 PV</div>';
  document.getElementById('matrixBody').innerHTML = tiers
    .map(
      ([tier, t]) => `
      <tr style="${tier === activeTier ? 'background:var(--mint-light);' : ''}">
        <td><strong>${tier}%${tier === activeTier ? ' (Cấp bạn)' : ''}</strong></td>
        <td>${fmtVnd(info.prices?.retail)}</td>
        <td>${fmtVnd(t?.cost)}</td>
        <td style="color:var(--emerald);font-weight:700;">${fmtVnd(t?.retail_profit)}</td>
        <td>${fmtSpread(t?.via_42_net, t?.via_42_gross)}</td>
        <td>${fmtSpread(t?.via_35_net, t?.via_35_gross)}</td>
        <td>${fmtSpread(t?.via_25_net, t?.via_25_gross)}</td>
        <td><strong>${fmtNum(info.pv, 2)} PV</strong>${giftBadge}</td>
      </tr>`
    )
    .join('');
}

async function loadMyGoalAndRollup({ restoreForm = false } = {}) {
  const { ok, data } = await apiJson('/api/goals/me');
  if (ok && data.wholesale_team) {
    detectedWholesaleTeam = data.wholesale_team;
    if (restoreForm) {
      const sumNow =
        Number(document.getElementById('teamCount25')?.value || 0) +
        Number(document.getElementById('teamCount35')?.value || 0) +
        Number(document.getElementById('teamCount42')?.value || 0);
      const sumTree =
        Number(detectedWholesaleTeam.count25 || 0) +
        Number(detectedWholesaleTeam.count35 || 0) +
        Number(detectedWholesaleTeam.count42 || 0);
      if (sumNow === 0 && sumTree > 0) {
        document.getElementById('teamCount25').value = detectedWholesaleTeam.count25 || 0;
        document.getElementById('teamCount35').value = detectedWholesaleTeam.count35 || 0;
        document.getElementById('teamCount42').value = detectedWholesaleTeam.count42 || 0;
      }
    }
  }
  if (ok && data.goal) {
    document.getElementById('sumMonthBundles').textContent =
      `${data.actual?.bundles || 0} / ${data.goal.target_bundles} bộ`;
    document.getElementById('sumMonthPv').textContent =
      `${fmtNum(data.actual?.pv || 0, 1)} / ${fmtNum(data.goal.target_pv, 1)} PV`;

    // Khôi phục số tick tiến độ hôm nay đã lưu
    try {
      const todayKey = new Date().toISOString().slice(0, 10);
      const progress = JSON.parse(data.goal.daily_progress_json || '{}');
      const todayData = progress[todayKey];
      if (todayData) {
        document.getElementById('tickInvites').value = Number(todayData.invites_done || 0);
        document.getElementById('tickPhones').value = Number(todayData.phones_done || 0);
        document.getElementById('tickQuals').value = Number(todayData.quality_calls_done || 0);
      }
      if (restoreForm) {
        if (data.goal.target_income_hidden) {
          document.getElementById('targetIncome').value = Number(data.goal.target_income_hidden);
        }
        const meta = JSON.parse(data.goal.funnel_preset_json || '{}');
        if (meta.tier) document.getElementById('tierSelect').value = String(meta.tier);
      }
    } catch {
      // Bỏ qua nếu JSON cũ không hợp lệ
    }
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
    updatePeaseSummary();
    setPlanStale(true);
  });

  document.getElementById('goalForm').addEventListener('submit', (e) => {
    e.preventDefault();
    calculatePlan({ feedback: true, animate8s: true });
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

  const syncComboToMatrix = () => {
    const combo = document.getElementById('comboSelect').value;
    const f1Check = document.querySelector('#addonChecks input[value="f1"]');
    if (f1Check && (combo === 'duo' || combo === 'trio')) {
      f1Check.checked = combo === 'trio';
    }
    calculateMatrix();
  };

  const syncGoalUi = () => {
    const val = Number(document.getElementById('targetIncome').value || 0);
    const hint = document.getElementById('targetIncomeHint');
    if (hint) hint.textContent = `= ${fmtVnd(val)}/tháng`;

    const splitWholesale = Number(document.getElementById('splitWholesale')?.value || 0);
    const teamBox = document.getElementById('wholesaleTeamBox');
    if (teamBox) teamBox.style.display = splitWholesale > 0 ? 'block' : 'none';

    const tier = Number(document.getElementById('tierSelect').value || 50);
    const el25 = document.getElementById('teamCount25');
    const el35 = document.getElementById('teamCount35');
    const el42 = document.getElementById('teamCount42');
    if (el25) el25.disabled = tier < 35;
    if (el35) el35.disabled = tier < 42;
    if (el42) el42.disabled = tier < 50;

    const teamHint = document.getElementById('wholesaleTeamHint');
    if (teamHint) {
      if (tier < 35) {
        teamHint.textContent = 'Cấp 25% chưa có thu nhập Chênh sỉ (cần lên tối thiểu 35% để hưởng chênh sỉ).';
      } else if (tier < 42) {
        teamHint.textContent = 'Ở cấp 35%, bạn chỉ hưởng chênh sỉ từ tuyến dưới 25% (ô 35% và 42% tự khóa).';
      } else if (tier < 50) {
        teamHint.textContent = 'Ở cấp 42%, bạn hưởng chênh sỉ từ tuyến dưới 25% và 35% (ô 42% tự khóa).';
      } else {
        const c25 = Math.max(0, Number(el25?.value || 0));
        const c35 = Math.max(0, Number(el35?.value || 0));
        const c42 = Math.max(0, Number(el42?.value || 0));
        const total = c25 + c35 + c42;
        teamHint.textContent =
          total > 0
            ? `Đang tính bình quân trên ${total} người tuyến dưới (${c25} người 25% · ${c35} người 35% · ${c42} người 42%).`
            : 'Để 0 / 0 / 0 = tạm tính theo tuyến dưới mới 25%.';
      }
    }
  };

  if ([25, 35, 42, 50].includes(Number(user.discount_tier))) {
    document.getElementById('tierSelect').value = String(user.discount_tier);
  }
  await loadMyGoalAndRollup({ restoreForm: true });
  syncGoalUi();

  document.getElementById('targetIncome').addEventListener('input', () => {
    syncGoalUi();
    setPlanStale(true);
  });
  document.getElementById('tierSelect').addEventListener('change', () => {
    syncGoalUi();
    calculateMatrix();
    setPlanStale(true);
  });
  ['teamCount25', 'teamCount35', 'teamCount42'].forEach((id) =>
    document.getElementById(id)?.addEventListener('input', () => {
      syncGoalUi();
      setPlanStale(true);
    })
  );
  document.getElementById('autoCountTeamBtn')?.addEventListener('click', () => {
    document.getElementById('teamCount25').value = detectedWholesaleTeam.count25 || 0;
    document.getElementById('teamCount35').value = detectedWholesaleTeam.count35 || 0;
    document.getElementById('teamCount42').value = detectedWholesaleTeam.count42 || 0;
    syncGoalUi();
    setPlanStale(true);
  });
  document.getElementById('comboSelect').addEventListener('change', () => {
    syncComboToMatrix();
    setPlanStale(true);
  });
  document.getElementById('recurringInput').addEventListener('change', () => setPlanStale(true));
  ['splitRetail', 'splitWholesale', 'splitSystem'].forEach((id) =>
    document.getElementById(id)?.addEventListener('input', () => {
      syncGoalUi();
      setPlanStale(true);
    })
  );
  ['rateInvite', 'ratePhone', 'rateQual', 'rateConsult', 'rateClose'].forEach((id) =>
    document.getElementById(id)?.addEventListener('change', () => {
      updatePeaseSummary();
      setPlanStale(true);
    })
  );
  document.querySelectorAll('.split-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.getElementById('splitRetail').value = btn.dataset.r;
      document.getElementById('splitWholesale').value = btn.dataset.w;
      document.getElementById('splitSystem').value = btn.dataset.s;
      syncGoalUi();
      setPlanStale(true);
    });
  });

  await Promise.all([calculatePlan(), syncComboToMatrix(), loadOnboarding()]);
  startCrossDeviceSync(async () => {
    await Promise.all([loadMyGoalAndRollup(), loadOnboarding()]);
  });
});
