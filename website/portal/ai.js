import { apiJson, escHtml, initPortalHeader } from './portal-shared.js';

let lastDetectedCustomerId = 0;
let lastAiAsk = { question: '', tier_used: 2 };

const THERMOMETER_LABELS = {
  ready: '🔴 Tín hiệu Chốt',
  warm: '🔵 Dò la',
  hesitant: '🟡 Cân nhắc',
  cold: '❄️ Ngủ đông / Im lặng',
};

function renderLivingProfile(customer, recentChats = []) {
  const card = document.getElementById('livingProfileCard');
  if (!customer?.living_profile) {
    card.style.display = 'none';
    return;
  }
  const p = customer.living_profile;
  card.style.display = 'block';

  const sleepEl = document.getElementById('sleepingBadge');
  if (customer.is_sleeping) {
    sleepEl.style.display = 'block';
    sleepEl.textContent = `❄️ Khách đang ngủ đông (${customer.days_inactive} ngày chưa tương tác) — Bấm "Hỏi thăm Ngủ Đông" để mở lời tự nhiên!`;
  } else {
    sleepEl.style.display = 'none';
  }

  document.getElementById('reminder5sText').textContent = `⚡ Nhắc nhớ 5s: ${customer.reminder_5s || customer.name}`;
  document.getElementById('livingProfileGrid').innerHTML =
    `<div>• <strong>Bối cảnh:</strong> ${escHtml(p.boi_canh)} | <strong>Vấn đề khớp:</strong> ${escHtml(p.van_de_khop)}</div>` +
    `<div>• <strong>Bệnh nền:</strong> ${escHtml(p.benh_nen)} | <strong>Rào cản:</strong> ${escHtml(p.rao_can)}</div>` +
    `<div>• <strong>Phản ứng dùng:</strong> ${escHtml(p.phan_ung_dung)} | <strong>Điểm hẹn:</strong> ${escHtml(p.diem_hen)}</div>`;

  const chatBox = document.getElementById('recentChatsBox');
  if (Array.isArray(recentChats) && recentChats.length > 0) {
    chatBox.style.display = 'block';
    chatBox.innerHTML =
      `<div style="font-weight:700;color:var(--navy);margin-bottom:4px;">💬 ${recentChats.length} lượt chat gần nhất:</div>` +
      recentChats
        .slice(0, 5)
        .map(
          (c) =>
            `<div style="margin-bottom:4px;color:var(--muted);">• <strong>Khách:</strong> ${escHtml((c.raw_input || '').slice(0, 80))} → <em>${escHtml((c.ai_suggestion || '').slice(0, 80))}</em></div>`
        )
        .join('');
  } else {
    chatBox.style.display = 'none';
  }
}

function renderWowOutput(wow) {
  const box = document.getElementById('wowOutputBox');
  if (!wow) {
    box.innerHTML = '';
    return;
  }
  const msgsHtml = (wow.mau_tin_nhan || [])
    .map(
      (m, idx) => `
      <div class="metric-box" style="margin-top:8px;background:#f0fdf4;">
        <div style="font-size:12px;font-weight:700;color:var(--emerald);margin-bottom:4px;">Mẫu ${idx + 1} (Copy &amp; Gửi ngay)</div>
        <div style="font-size:14px;white-space:pre-line;">${escHtml(m)}</div>
        <button class="btn btn-primary copy-wow-btn" data-idx="${idx}" type="button" style="min-height:34px;padding:4px 12px;margin-top:6px;">Copy mẫu ${idx + 1}</button>
      </div>`
    )
    .join('');

  box.innerHTML = `
    <div class="metric-box" style="margin-bottom:8px;">
      <div><strong>1. Đọc vị tâm lý:</strong> ${escHtml(wow.tam_ly)}</div>
      <div style="margin-top:6px;"><strong>2. Chiến lược 3 bước:</strong><br>${(wow.chien_luoc || []).map((s) => `• ${escHtml(s)}`).join('<br>')}</div>
      <div style="margin-top:6px;"><strong>3. Mẫu tin nhắn:</strong>${msgsHtml}</div>
      <div style="margin-top:8px;font-size:13px;font-weight:700;">4. ${escHtml(wow.canh_bao)}</div>
      <button id="saveWowWinningBtn" class="btn btn-navy" type="button" style="min-height:36px;padding:6px 12px;margin-top:8px;">⭐ Lưu kết quả này thành Ca Đỉnh</button>
    </div>`;

  box.querySelectorAll('.copy-wow-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const txt = wow.mau_tin_nhan?.[Number(btn.dataset.idx)] || '';
      await navigator.clipboard.writeText(txt).catch(() => {});
      btn.textContent = 'Đã Copy!';
      setTimeout(() => {
        btn.textContent = `Copy mẫu ${Number(btn.dataset.idx) + 1}`;
      }, 1200);
    });
  });

  document.getElementById('saveWowWinningBtn')?.addEventListener('click', async (ev) => {
    const btn = ev.currentTarget;
    const raw = document.getElementById('copilotInput').value.trim();
    const content = `Khách: ${raw || '(không ghi chú)'}\n\nMẫu chốt:\n${wow.mau_tin_nhan?.[0] || ''}`;
    const { ok } = await apiJson('/api/ai/copilot', {
      method: 'POST',
      body: JSON.stringify({
        action: 'save_winning_case',
        raw_input: content,
        customer_id: lastDetectedCustomerId || undefined,
      }),
    });
    btn.textContent = ok ? 'Đã lưu Ca Đỉnh!' : 'Lỗi lưu ca';
    btn.disabled = ok;
  });
}

async function loadCustomerPicker() {
  const { ok, data } = await apiJson('/api/customers');
  if (!ok || !data.customers) return;
  const sel = document.getElementById('copilotCustomerSelect');
  for (const c of data.customers) {
    const opt = document.createElement('option');
    opt.value = String(c.id);
    opt.textContent = `${c.name} (${c.phone_masked})`;
    sel.appendChild(opt);
  }
}

async function loadHistoryAndEscalations() {
  const [histRes, escRes] = await Promise.all([apiJson('/api/ai/history'), apiJson('/api/escalations')]);

  const histBox = document.getElementById('aiHistoryList');
  if (histRes.ok && histRes.data.history?.length) {
    histBox.innerHTML = histRes.data.history
      .slice(0, 6)
      .map(
        (h) => `
        <div class="metric-box" style="margin-bottom:8px;">
          <div style="font-size:12px;color:var(--muted);">Tầng ${h.tier_used} • ${escHtml(h.created_at)}</div>
          <strong>${escHtml(h.question)}</strong>
        </div>`
      )
      .join('');
  } else {
    histBox.innerHTML = '<div style="color:var(--muted);">Chưa có lịch sử hỏi AI.</div>';
  }

  const escBox = document.getElementById('escalationsList');
  if (escRes.ok && escRes.data.escalations?.length) {
    escBox.innerHTML = escRes.data.escalations
      .map(
        (e) => `
        <div class="metric-box" style="margin-bottom:8px;">
          <div><strong>${escHtml(e.customer_name)}</strong> • <span class="badge badge-blue">${e.status}</span></div>
          ${e.leader_reply ? `<p style="margin:6px 0;font-size:13px;">Leader gợi ý: ${escHtml(e.leader_reply)}</p>` : ''}
          ${e.status !== 'closed_by_member' ? `<button class="btn btn-outline close-esc-btn" data-id="${e.id}" type="button" style="min-height:34px;padding:4px 10px;margin-top:4px;">Đóng chia sẻ (S10)</button>` : ''}
        </div>`
      )
      .join('');

    escBox.querySelectorAll('.close-esc-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        await apiJson('/api/escalations/action', {
          method: 'POST',
          body: JSON.stringify({ escalation_id: Number(btn.dataset.id), action: 'close' }),
        });
        await loadHistoryAndEscalations();
      });
    });
  } else {
    escBox.innerHTML = '<div style="color:var(--muted);">Chưa có ca cứu hộ nào.</div>';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  await loadCustomerPicker();

  document.getElementById('copilotCustomerSelect').addEventListener('change', async (e) => {
    lastDetectedCustomerId = Number(e.target.value || 0);
    if (!lastDetectedCustomerId) {
      document.getElementById('livingProfileCard').style.display = 'none';
      return;
    }
    const { ok, data } = await apiJson('/api/ai/copilot', {
      method: 'POST',
      body: JSON.stringify({ action: 'load_customer', customer_id: lastDetectedCustomerId }),
    });
    if (ok && data.customer) renderLivingProfile(data.customer, data.recent_chats || []);
  });

  const runCopilot = async (overrideAction = '') => {
    const file = document.getElementById('copilotMediaInput')?.files?.[0];
    let media_base64 = '';
    let media_mime_type = '';
    if (file) {
      media_mime_type = file.type || 'image/jpeg';
      const buf = await file.arrayBuffer();
      const bytes = new Uint8Array(buf);
      let bin = '';
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      media_base64 = btoa(bin);
    }

    const { ok, data } = await apiJson('/api/ai/copilot', {
      method: 'POST',
      body: JSON.stringify({
        action: overrideAction || 'reply',
        tone: document.getElementById('copilotTone').value,
        raw_input: document.getElementById('copilotInput').value,
        customer_id: lastDetectedCustomerId || undefined,
        media_base64: media_base64 || undefined,
        media_mime_type: media_mime_type || undefined,
      }),
    });
    const out = document.getElementById('copilotOutput');
    if (!ok) {
      out.className = 'status-box err';
      out.textContent = data.error || 'Lỗi Copilot.';
      return;
    }
    out.className = 'status-box';
    out.style.display = 'none';
    if (data.customer?.id) {
      lastDetectedCustomerId = data.customer.id;
      document.getElementById('copilotCustomerSelect').value = String(data.customer.id);
    }
    if (data.customer) renderLivingProfile(data.customer, data.recent_chats || []);
    document.getElementById('copilotMeta').textContent =
      `${data.ai_powered ? `✨ Gemini AI (${data.ai_model || 'Pro'})` : `⚡ Chuẩn nội bộ (${data.ai_status || 'offline'})`} • Nhiệt kế: ${THERMOMETER_LABELS[data.thermometer] || data.thermometer} • Quy đổi: ${data.daily_cost_hint}${data.customer?.name ? ` • Khách: ${data.customer.name}` : ''}`;
    renderWowOutput(data.wow_output);
  };

  document.getElementById('copilotRunBtn').addEventListener('click', () => runCopilot());
  document.getElementById('wakeBtn').addEventListener('click', () => runCopilot('wake_sleeping'));

  document.getElementById('saveWinningBtn').addEventListener('click', async () => {
    const { ok, data } = await apiJson('/api/ai/copilot', {
      method: 'POST',
      body: JSON.stringify({
        action: 'save_winning_case',
        raw_input: document.getElementById('copilotInput').value,
        customer_id: lastDetectedCustomerId || undefined,
      }),
    });
    const out = document.getElementById('copilotOutput');
    out.className = `status-box ${ok ? 'ok' : 'err'}`;
    out.textContent = ok ? 'Đã lưu Ca Đỉnh vào Sổ tay riêng của bạn!' : (data.error || 'Lỗi lưu ca.');
  });

  document.getElementById('rescueBtn').addEventListener('click', async () => {
    const { ok, data } = await apiJson('/api/ai/copilot', {
      method: 'POST',
      body: JSON.stringify({
        action: 'request_rescue',
        raw_input: document.getElementById('copilotInput').value,
        customer_id: lastDetectedCustomerId || undefined,
      }),
    });
    const out = document.getElementById('copilotOutput');
    out.className = `status-box ${ok ? 'ok' : 'err'}`;
    out.textContent = ok ? 'Đã gửi ca sang Leader trực tiếp hỗ trợ!' : (data.error || 'Cần dán SĐT khách đã có trong danh sách để nhờ cứu ca.');
    if (ok) await loadHistoryAndEscalations();
  });

  document.getElementById('aiAskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const q = document.getElementById('aiQuestion').value.trim();
    const { ok, data } = await apiJson('/api/ai/ask', {
      method: 'POST',
      body: JSON.stringify({
        question: q,
        notebook_mode: document.getElementById('notebookMode')?.value || 'qa',
      }),
    });
    const box = document.getElementById('aiAnswerBox');
    if (!ok) {
      box.className = 'status-box err';
      box.textContent = data.error || 'Lỗi hỏi AI.';
      return;
    }
    lastAiAsk = { question: q, tier_used: data.tier_used };
    document.getElementById('aiTierBadge').innerHTML =
      `<span class="badge ${data.tier_used === 2 ? 'badge-green' : 'badge-yellow'}">Tầng ${data.tier_used}: ${data.tier_used === 2 ? 'Tổng hợp Giáo trình nội bộ' : 'Gemini Kiến thức bổ trợ'}</span>`;
    box.className = 'status-box ok';
    box.textContent = data.answer_md;
    document.getElementById('aiFeedbackRow').style.display = 'flex';
    await loadHistoryAndEscalations();
  });

  const sendFb = async (fb) => {
    await apiJson('/api/ai/feedback', {
      method: 'POST',
      body: JSON.stringify({ ...lastAiAsk, feedback: fb }),
    });
    document.getElementById('aiFeedbackRow').style.display = 'none';
  };
  document.getElementById('fbUpBtn').addEventListener('click', () => sendFb('up'));
  document.getElementById('fbDownBtn').addEventListener('click', () => sendFb('down'));

  // Live Call Copilot (SpeechRecognition + Quick Cue)
  const runLiveCall = async (quickKey = '') => {
    const { ok, data } = await apiJson('/api/ai/live-call', {
      method: 'POST',
      body: JSON.stringify({
        quick_situation: quickKey,
        transcript: document.getElementById('liveTranscript').value,
        customer_id: lastDetectedCustomerId || undefined,
      }),
    });
    const out = document.getElementById('liveCallOutput');
    if (!ok) return;
    out.className = 'status-box ok';
    out.textContent = `💡 ${data.cue}\n\n"${data.script}"`;
  };
  document.querySelectorAll('.live-quick-btn').forEach((b) =>
    b.addEventListener('click', () => runLiveCall(b.dataset.q || ''))
  );
  document.getElementById('liveAnalyzeBtn').addEventListener('click', () => runLiveCall(''));
  document.getElementById('liveMicBtn').addEventListener('click', () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      alert('Trình duyệt chưa hỗ trợ thu âm trực tiếp, bạn có thể gõ nhanh từ khóa vào ô bên trên.');
      return;
    }
    const rec = new SR();
    rec.lang = 'vi-VN';
    rec.onresult = (ev) => {
      document.getElementById('liveTranscript').value = ev.results?.[0]?.[0]?.transcript || '';
      runLiveCall('');
    };
    rec.start();
  });

  // AI Roleplay
  document.getElementById('roleplaySubmitBtn').addEventListener('click', async () => {
    const { ok, data } = await apiJson('/api/ai/roleplay', {
      method: 'POST',
      body: JSON.stringify({
        persona: document.getElementById('roleplayPersona').value,
        member_reply: document.getElementById('roleplayReply').value,
      }),
    });
    const out = document.getElementById('roleplayOutput');
    if (!ok) {
      out.className = 'status-box err';
      out.textContent = data.error || 'Lỗi chấm điểm.';
      return;
    }
    out.className = `status-box ${data.passed ? 'ok' : 'err'}`;
    out.textContent = `Điểm: ${data.score}/100 (${data.passed ? 'ĐẠT' : 'CẦN RÈN THÊM'})\n- ${(data.feedback || []).join('\n- ')}\n\n${data.next_customer_prompt}`;
  });

  await loadHistoryAndEscalations();
});
