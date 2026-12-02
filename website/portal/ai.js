import { apiJson, escHtml, initPortalHeader } from './portal-shared.js';

let lastDetectedCustomerId = 0;
let aiThreads = [];
let activeThreadId = null;
let activeMessages = [];

function formatAiMarkdown(md) {
  const lines = escHtml(md || '').split('\n');
  let html = '';
  let inList = false;
  for (const rawLine of lines) {
    const line = rawLine.trim();
    const bolded = line.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    if (!line) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      continue;
    }
    if (/^#{1,3}\s+/.test(line)) {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<h4>${bolded.replace(/^#{1,3}\s+/, '')}</h4>`;
    } else if (/^[-*•]\s+/.test(line)) {
      if (!inList) {
        html += '<ul>';
        inList = true;
      }
      html += `<li>${bolded.replace(/^[-*•]\s+/, '')}</li>`;
    } else {
      if (inList) {
        html += '</ul>';
        inList = false;
      }
      html += `<p style="margin:6px 0;">${bolded}</p>`;
    }
  }
  if (inList) html += '</ul>';
  return html || '<p style="margin:0;">(Không có nội dung)</p>';
}

function renderActiveThread() {
  const stream = document.getElementById('aiThreadStream');
  document.getElementById('aiErrorBox').style.display = 'none';

  if (!activeMessages.length) {
    stream.innerHTML =
      '<div style="color:var(--muted);font-size:13.5px;padding:12px;background:var(--deep);border-radius:12px;border:1px solid var(--border-subtle);">Bắt đầu cuộc trò chuyện mới bên dưới hoặc chọn lại một cuộc trò chuyện ở cột bên trái để xem toàn bộ nội dung.</div>';
  } else {
    stream.innerHTML = activeMessages
      .map(
        (m, idx) => `
        <div class="ai-turn-group">
          <div class="ai-turn-user">${escHtml(m.question || '')}</div>
          <div class="ai-turn-ai">
            <div style="margin-bottom:8px;">
              <span class="badge ${m.tier_used === 2 ? 'badge-green' : 'badge-yellow'}">Tầng ${m.tier_used}: ${m.tier_used === 2 ? 'Tổng hợp Giáo trình nội bộ' : 'Gemini Kiến thức bổ trợ'}</span>
              ${m.created_at ? `<span style="font-size:11px;color:var(--muted);margin-left:6px;">${escHtml(m.created_at)}</span>` : ''}
            </div>
            <div class="ai-answer-doc" style="margin-top:0;padding:0;border:0;background:transparent;">${formatAiMarkdown(m.answer_md)}</div>
            <div class="ai-icon-bar">
              <button class="ai-icon-btn fb-turn-btn" data-idx="${idx}" data-fb="up" type="button" title="Hữu ích" aria-label="Hữu ích">👍</button>
              <button class="ai-icon-btn fb-turn-btn" data-idx="${idx}" data-fb="down" type="button" title="Chưa đủ ý" aria-label="Chưa đủ ý">👎</button>
              <button class="ai-icon-btn copy-turn-btn" data-idx="${idx}" type="button" title="Sao chép" aria-label="Sao chép">📋</button>
            </div>
          </div>
        </div>`
      )
      .join('');

    stream.querySelectorAll('.copy-turn-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const msg = activeMessages[Number(btn.dataset.idx)];
        await navigator.clipboard.writeText(msg?.answer_md || '').catch(() => {});
        btn.textContent = '✓ Đã chép';
        setTimeout(() => {
          btn.textContent = '📋';
        }, 1200);
      });
    });

    stream.querySelectorAll('.fb-turn-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const msg = activeMessages[Number(btn.dataset.idx)];
        if (!msg) return;
        await apiJson('/api/ai/feedback', {
          method: 'POST',
          body: JSON.stringify({ question: msg.question, tier_used: msg.tier_used, feedback: btn.dataset.fb }),
        });
        btn.textContent = btn.dataset.fb === 'up' ? '👍✓' : '👎✓';
        btn.disabled = true;
      });
    });

    stream.scrollTop = stream.scrollHeight;
  }

  document.querySelectorAll('#aiHistoryList .ai-history-item').forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tid === activeThreadId);
  });
}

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
    sleepEl.textContent = `❄️ Khách đang ngủ đông (${customer.days_inactive} ngày chưa tương tác) — Bấm "Hỏi Thăm Ngủ Đông" để mở lời tự nhiên!`;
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
      <div class="metric-box" style="margin-top:8px;background:rgba(16,185,129,0.12);border-color:rgba(16,185,129,0.35);">
        <div style="font-size:12px;font-weight:700;color:#6ee7b7;margin-bottom:4px;">Mẫu ${idx + 1} (Copy &amp; Gửi ngay)</div>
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
  const histRes = await apiJson('/api/ai/history');

  const histBox = document.getElementById('aiHistoryList');
  aiThreads = histRes.ok && Array.isArray(histRes.data.threads) ? histRes.data.threads : [];
  if (aiThreads.length) {
    histBox.innerHTML = aiThreads
      .map(
        (t) => `
        <button class="ai-history-item${activeThreadId === t.thread_id ? ' active' : ''}" data-tid="${escHtml(t.thread_id)}" type="button">
          <div class="ai-history-title">${escHtml(t.title)}</div>
          <div class="ai-history-meta">${t.messages?.length || 1} lượt • ${escHtml(t.created_at || '')}</div>
        </button>`
      )
      .join('');

    histBox.querySelectorAll('.ai-history-item').forEach((btn) => {
      btn.addEventListener('click', () => {
        const thread = aiThreads.find((x) => x.thread_id === btn.dataset.tid);
        if (!thread) return;
        activeThreadId = thread.thread_id;
        activeMessages = [...(thread.messages || [])];
        renderActiveThread();
      });
    });
  } else {
    histBox.innerHTML = '<div style="color:var(--muted);font-size:13px;padding:6px 4px;">Chưa có cuộc trò chuyện nào.</div>';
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
    renderWowOutput(data.wow_output);
  };

  document.getElementById('copilotRunBtn').addEventListener('click', () => runCopilot());
  document.getElementById('wakeBtn').addEventListener('click', () => runCopilot('wake_sleeping'));

  document.getElementById('newAiChatBtn')?.addEventListener('click', () => {
    activeThreadId = null;
    activeMessages = [];
    document.getElementById('aiQuestion').value = '';
    renderActiveThread();
    document.getElementById('aiQuestion').focus();
  });

  document.getElementById('aiQuestion')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      document.getElementById('aiAskForm')?.requestSubmit();
    }
  });

  document.getElementById('aiAskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const inputEl = document.getElementById('aiQuestion');
    const submitBtn = document.getElementById('aiAskSubmitBtn');
    const q = inputEl.value.trim();
    if (!q) return;

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang trả lời...';
    }
    const { ok, data } = await apiJson('/api/ai/ask', {
      method: 'POST',
      body: JSON.stringify({
        question: q,
        thread_id: activeThreadId || undefined,
        notebook_mode: 'qa',
      }),
    });
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.textContent = 'Gửi câu hỏi';
    }

    const errBox = document.getElementById('aiErrorBox');
    if (!ok) {
      errBox.className = 'status-box err';
      errBox.style.display = 'block';
      errBox.textContent = data.error || 'Lỗi hỏi AI.';
      return;
    }

    activeThreadId = data.thread_id || activeThreadId;
    activeMessages.push({
      id: data.conversation_id,
      question: q,
      answer_md: data.answer_md,
      tier_used: data.tier_used,
    });
    inputEl.value = '';
    await loadHistoryAndEscalations();
    renderActiveThread();
  });

  await loadHistoryAndEscalations();
});
