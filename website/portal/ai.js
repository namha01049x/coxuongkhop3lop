import { apiJson, escHtml, initPortalHeader, startCrossDeviceSync } from './portal-shared.js';

let lastDetectedCustomerId = 0;
let lastCopilotInteractionId = 0;
let lastCopilotCustomerObj = null;
let myCustomers = [];
const revealedPhones = new Map();
let customerMode = 'new';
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

const ICONS = {
  pin: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 17v5"/><path d="M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1 2 2 0 0 0 0-4H8a2 2 0 0 0 0 4 1 1 0 0 1 1 1z"/></svg>',
  copy: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect width="14" height="14" x="8" y="8" rx="2" ry="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/></svg>',
  like: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>',
  dislike: '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>',
  edit: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/></svg>',
  trash: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3 6h18"/><path d="M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6"/><path d="M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/></svg>',
};

function renderActiveThread() {
  const stream = document.getElementById('aiThreadStream');
  document.getElementById('aiErrorBox').style.display = 'none';

  if (!activeMessages.length) {
    stream.innerHTML = '';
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
              <button class="ai-icon-btn save-brain-btn" data-idx="${idx}" type="button" title="Lưu vào bộ não">${ICONS.pin}<span>Lưu vào bộ não</span></button>
              <button class="ai-icon-btn copy-turn-btn" data-idx="${idx}" type="button" title="Sao chép" aria-label="Sao chép">${ICONS.copy}</button>
              <button class="ai-icon-btn fb-turn-btn" data-idx="${idx}" data-fb="up" type="button" title="Hữu ích" aria-label="Hữu ích">${ICONS.like}</button>
              <button class="ai-icon-btn fb-turn-btn" data-idx="${idx}" data-fb="down" type="button" title="Chưa đủ ý" aria-label="Chưa đủ ý">${ICONS.dislike}</button>
            </div>
          </div>
        </div>`
      )
      .join('');

    stream.querySelectorAll('.save-brain-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const msg = activeMessages[Number(btn.dataset.idx)];
        if (!msg) return;
        const labelEl = btn.querySelector('span');
        const { ok } = await apiJson('/api/brain/docs', {
          method: 'POST',
          body: JSON.stringify({
            pillar: 'personal_note',
            title: (msg.question || 'Ghi chú từ Trợ Lý AI').slice(0, 120),
            content_md: msg.answer_md || '',
          }),
        });
        if (labelEl) labelEl.textContent = ok ? 'Đã lưu vào bộ não' : 'Lỗi lưu';
        if (ok) btn.disabled = true;
      });
    });

    stream.querySelectorAll('.copy-turn-btn').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const msg = activeMessages[Number(btn.dataset.idx)];
        await navigator.clipboard.writeText(msg?.answer_md || '').catch(() => {});
        btn.textContent = '✓';
        setTimeout(() => {
          btn.innerHTML = ICONS.copy;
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
        btn.style.color = 'var(--gold)';
        btn.disabled = true;
      });
    });

    stream.scrollTop = stream.scrollHeight;
  }

  document.querySelectorAll('#aiHistoryList .ai-history-row').forEach((row) => {
    row.classList.toggle('active', row.dataset.tid === activeThreadId);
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
    const chronological = [...recentChats].reverse();
    chatBox.style.display = 'block';
    chatBox.innerHTML = `
      <div class="cust-chat-header">
        <span>💬 Lịch sử tin nhắn (${chronological.length} lượt)</span>
        <span class="cust-chat-sub">Kéo lên xem tin cũ hơn</span>
      </div>
      <div id="custChatThread" class="cust-chat-thread">
        ${chronological
          .map(
            (c) => `
            <div class="cust-chat-turn">
              <div class="cust-bubble cust-bubble-in">
                <div class="cust-bubble-meta">Khách${c.created_at ? ` • ${escHtml(c.created_at)}` : ''}</div>
                <div class="cust-bubble-body">${escHtml(c.raw_input || '')}</div>
              </div>
              <div class="cust-bubble cust-bubble-out">
                <div class="cust-bubble-meta">Gợi ý trả lời</div>
                <div class="cust-bubble-body">${escHtml(c.ai_suggestion || '')}</div>
              </div>
            </div>`
          )
          .join('')}
      </div>`;
    const threadEl = document.getElementById('custChatThread');
    if (threadEl) threadEl.scrollTop = threadEl.scrollHeight;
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
      const idx = Number(btn.dataset.idx);
      const txt = wow.mau_tin_nhan?.[idx] || '';
      await navigator.clipboard.writeText(txt).catch(() => {});
      if (lastDetectedCustomerId > 0 && txt) {
        const raw = document.getElementById('copilotInput')?.value.trim() || '';
        const { ok, data } = await apiJson('/api/ai/copilot', {
          method: 'POST',
          body: JSON.stringify({
            action: 'select_reply',
            customer_id: lastDetectedCustomerId,
            interaction_id: lastCopilotInteractionId || undefined,
            selected_reply: txt,
            raw_input: raw,
          }),
        });
        if (ok) {
          if (data.interaction_id) lastCopilotInteractionId = Number(data.interaction_id);
          if (lastCopilotCustomerObj && Array.isArray(data.recent_chats)) {
            renderLivingProfile(lastCopilotCustomerObj, data.recent_chats);
          }
          btn.textContent = '✓ Đã copy & lưu!';
        } else {
          btn.textContent = 'Đã Copy!';
        }
      } else {
        btn.textContent = 'Đã Copy!';
      }
      setTimeout(() => {
        btn.textContent = `Copy mẫu ${idx + 1}`;
      }, 1400);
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

const EYE_OPEN_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF_SVG =
  '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>';

function renderOldCustomerChips(keyword = '') {
  const grid = document.getElementById('oldCustomerChipGrid');
  if (!grid) return;
  const q = keyword.trim().toLowerCase();
  const list = q
    ? myCustomers.filter((c) => {
        const revealed = (revealedPhones.get(Number(c.id)) || '').toLowerCase();
        return (
          (c.name || '').toLowerCase().includes(q) ||
          (c.phone_masked || '').toLowerCase().includes(q) ||
          (revealed && revealed.includes(q))
        );
      })
    : myCustomers.slice(0, 12);

  if (!myCustomers.length) {
    grid.innerHTML =
      '<div class="cust-empty">Chưa có khách cũ nào. Hãy thêm ở tab <strong>+ Khách mới</strong>.</div>';
    return;
  }
  if (!list.length) {
    grid.innerHTML = '<div class="cust-empty">Không tìm thấy khách nào khớp từ khóa.</div>';
    return;
  }

  grid.innerHTML = list
    .map((c) => {
      const cid = Number(c.id);
      const fullPhone = revealedPhones.get(cid);
      const displayPhone = fullPhone || c.phone_masked || '';
      const isShown = Boolean(fullPhone);
      return `
      <div class="cust-chip${cid === lastDetectedCustomerId ? ' active' : ''}" data-cid="${c.id}">
        <button type="button" class="cust-chip-select" data-cid="${c.id}">
          <span class="cust-chip-name">${escHtml(c.name)}</span>
          <span class="cust-chip-phone">${escHtml(displayPhone)}</span>
        </button>
        <button type="button" class="cust-chip-eye" data-cid="${c.id}" aria-label="${isShown ? 'Ẩn SĐT' : 'Hiện SĐT'}" title="${isShown ? 'Ẩn SĐT' : 'Hiện SĐT'}">
          ${isShown ? EYE_OFF_SVG : EYE_OPEN_SVG}
        </button>
      </div>`;
    })
    .join('');

  grid.querySelectorAll('.cust-chip-select').forEach((btn) => {
    btn.addEventListener('click', () => selectOldCustomer(Number(btn.dataset.cid || 0)));
  });

  grid.querySelectorAll('.cust-chip-eye').forEach((btn) => {
    btn.addEventListener('click', async (ev) => {
      ev.stopPropagation();
      const cid = Number(btn.dataset.cid || 0);
      if (!cid) return;
      if (revealedPhones.has(cid)) {
        revealedPhones.delete(cid);
        renderOldCustomerChips(document.getElementById('oldCustomerSearch')?.value || '');
        return;
      }
      btn.disabled = true;
      const { ok, data } = await apiJson(`/api/customers/${cid}/reveal-phone`);
      btn.disabled = false;
      if (ok && data?.phone) {
        revealedPhones.set(cid, data.phone);
        renderOldCustomerChips(document.getElementById('oldCustomerSearch')?.value || '');
      }
    });
  });
}

async function selectOldCustomer(customerId) {
  lastDetectedCustomerId = customerId;
  renderOldCustomerChips(document.getElementById('oldCustomerSearch')?.value || '');
  if (!customerId) {
    document.getElementById('livingProfileCard').style.display = 'none';
    return;
  }
  const { ok, data } = await apiJson('/api/ai/copilot', {
    method: 'POST',
    body: JSON.stringify({ action: 'load_customer', customer_id: customerId }),
  });
  if (ok && data.customer) {
    lastCopilotCustomerObj = data.customer;
    lastCopilotInteractionId = 0;
    renderLivingProfile(data.customer, data.recent_chats || []);
  }
}

function setCustomerMode(mode) {
  customerMode = mode === 'old' ? 'old' : 'new';
  const isOld = customerMode === 'old';
  const newBtn = document.getElementById('modeNewCustomerBtn');
  const oldBtn = document.getElementById('modeOldCustomerBtn');
  const newPane = document.getElementById('newCustomerPane');
  const oldPane = document.getElementById('oldCustomerPane');
  const wakeBtn = document.getElementById('wakeBtn');

  newBtn?.classList.toggle('active', !isOld);
  newBtn?.setAttribute('aria-selected', String(!isOld));
  oldBtn?.classList.toggle('active', isOld);
  oldBtn?.setAttribute('aria-selected', String(isOld));
  if (newPane) newPane.style.display = isOld ? 'none' : 'block';
  if (oldPane) oldPane.style.display = isOld ? 'block' : 'none';
  if (wakeBtn) wakeBtn.style.display = isOld ? 'inline-flex' : 'none';

  if (!isOld) {
    lastDetectedCustomerId = 0;
    document.getElementById('livingProfileCard').style.display = 'none';
    renderOldCustomerChips(document.getElementById('oldCustomerSearch')?.value || '');
  }
}

async function createNewCustomerFromInputs() {
  const nameEl = document.getElementById('newCustomerName');
  const phoneEl = document.getElementById('newCustomerPhone');
  const marketEl = document.getElementById('newCustomerMarket');
  const statusEl = document.getElementById('newCustomerStatus');
  const name = nameEl?.value.trim() || '';
  const phone = phoneEl?.value.trim() || '';
  const market_source = marketEl?.value || 'warm';
  if (!name || !phone) {
    if (statusEl) {
      statusEl.className = 'status-box err';
      statusEl.style.display = 'block';
      statusEl.textContent = 'Vui lòng nhập đầy đủ Tên khách hàng và Số điện thoại.';
    }
    return 0;
  }

  const { ok, data } = await apiJson('/api/customers', {
    method: 'POST',
    body: JSON.stringify({ name, phone, market_source }),
  });
  if (!ok) {
    if (statusEl) {
      statusEl.className = 'status-box err';
      statusEl.style.display = 'block';
      statusEl.textContent = data.error || 'Không lưu được khách mới.';
    }
    return 0;
  }

  if (statusEl) {
    statusEl.className = 'status-box ok';
    statusEl.style.display = 'block';
    statusEl.textContent = `Đã lưu khách mới "${name}" vào danh bạ.`;
  }
  if (nameEl) nameEl.value = '';
  if (phoneEl) phoneEl.value = '';
  await loadCustomerPicker();
  setCustomerMode('old');
  await selectOldCustomer(Number(data.id || 0));
  return Number(data.id || 0);
}

async function loadCustomerPicker() {
  const { ok, data } = await apiJson('/api/customers');
  if (!ok || !Array.isArray(data.customers)) return;
  myCustomers = data.customers;
  const countEl = document.getElementById('oldCustomerCount');
  if (countEl) countEl.textContent = String(myCustomers.length);
  renderOldCustomerChips(document.getElementById('oldCustomerSearch')?.value || '');
}

async function loadHistoryAndEscalations() {
  const histRes = await apiJson('/api/ai/history');

  const histBox = document.getElementById('aiHistoryList');
  aiThreads = histRes.ok && Array.isArray(histRes.data.threads) ? histRes.data.threads : [];
  if (aiThreads.length) {
    histBox.innerHTML = aiThreads
      .map(
        (t) => `
        <div class="ai-history-row${activeThreadId === t.thread_id ? ' active' : ''}" data-tid="${escHtml(t.thread_id)}">
          <button class="ai-history-item" data-tid="${escHtml(t.thread_id)}" type="button">
            <div class="ai-history-title">${escHtml(t.title)}</div>
            <div class="ai-history-meta">${t.messages?.length || 1} lượt • ${escHtml(t.created_at || '')}</div>
          </button>
          <div class="ai-history-actions">
            <button class="ai-history-mini-btn rename-thread-btn" data-tid="${escHtml(t.thread_id)}" type="button" title="Đổi tên" aria-label="Đổi tên">${ICONS.edit}</button>
            <button class="ai-history-mini-btn delete-thread-btn" data-tid="${escHtml(t.thread_id)}" type="button" title="Xóa" aria-label="Xóa">${ICONS.trash}</button>
          </div>
        </div>`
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

    histBox.querySelectorAll('.rename-thread-btn').forEach((btn) => {
      btn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        const tid = btn.dataset.tid;
        const thread = aiThreads.find((x) => x.thread_id === tid);
        const newTitle = window.prompt('Nhập tên mới cho cuộc trò chuyện:', thread?.title || '');
        if (!newTitle || !newTitle.trim()) return;
        await apiJson('/api/ai/thread', {
          method: 'POST',
          body: JSON.stringify({ action: 'rename', thread_id: tid, title: newTitle.trim() }),
        });
        await loadHistoryAndEscalations();
      });
    });

    histBox.querySelectorAll('.delete-thread-btn').forEach((btn) => {
      btn.addEventListener('click', async (ev) => {
        ev.stopPropagation();
        const tid = btn.dataset.tid;
        if (!window.confirm('Bạn có chắc muốn xóa cuộc trò chuyện này?')) return;
        await apiJson('/api/ai/thread', {
          method: 'POST',
          body: JSON.stringify({ action: 'delete', thread_id: tid }),
        });
        if (activeThreadId === tid) {
          activeThreadId = null;
          activeMessages = [];
          renderActiveThread();
        }
        await loadHistoryAndEscalations();
      });
    });
    if (activeThreadId) {
      const current = aiThreads.find((x) => x.thread_id === activeThreadId);
      if (current) {
        activeMessages = [...(current.messages || [])];
      } else {
        activeThreadId = null;
        activeMessages = [];
      }
      renderActiveThread();
    }
  } else {
    histBox.innerHTML = '<div style="color:var(--muted);font-size:13px;padding:6px 4px;">Chưa có cuộc trò chuyện nào.</div>';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  await loadCustomerPicker();
  const preselectId = Number(new URLSearchParams(window.location.search).get('customer_id') || 0);
  if (preselectId > 0) {
    setCustomerMode('old');
    await selectOldCustomer(preselectId);
  } else {
    setCustomerMode('new');
  }

  document.getElementById('modeNewCustomerBtn')?.addEventListener('click', () => setCustomerMode('new'));
  document.getElementById('modeOldCustomerBtn')?.addEventListener('click', () => setCustomerMode('old'));
  document.getElementById('oldCustomerSearch')?.addEventListener('input', (e) => {
    renderOldCustomerChips(e.target.value || '');
  });
  document.getElementById('saveNewCustomerBtn')?.addEventListener('click', async () => {
    const btn = document.getElementById('saveNewCustomerBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Đang lưu...';
    }
    await createNewCustomerFromInputs();
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Lưu khách';
    }
  });

  const toneInput = document.getElementById('copilotTone');
  document.querySelectorAll('.tone-pill').forEach((pill) => {
    pill.addEventListener('click', () => {
      document.querySelectorAll('.tone-pill').forEach((p) => {
        p.classList.remove('active');
        p.setAttribute('aria-pressed', 'false');
      });
      pill.classList.add('active');
      pill.setAttribute('aria-pressed', 'true');
      if (toneInput) toneInput.value = pill.dataset.tone || 'women_35_55';
    });
  });

  const mediaInput = document.getElementById('copilotMediaInput');
  const mediaDropzone = document.getElementById('mediaDropzone');
  const mediaTitle = document.getElementById('mediaDropTitle');
  const mediaClearBtn = document.getElementById('mediaClearBtn');
  const mediaPreviewWrap = document.getElementById('mediaPreviewWrap');
  const mediaPreviewImg = document.getElementById('mediaPreviewImg');

  const resetMediaPreview = () => {
    if (mediaInput) mediaInput.value = '';
    if (mediaDropzone) mediaDropzone.classList.remove('has-file');
    if (mediaTitle) mediaTitle.textContent = 'Đính kèm ảnh vỏ lọ, đơn thuốc hoặc ghi âm (nếu có)';
    if (mediaClearBtn) mediaClearBtn.style.display = 'none';
    if (mediaPreviewWrap) mediaPreviewWrap.style.display = 'none';
    if (mediaPreviewImg) mediaPreviewImg.removeAttribute('src');
  };

  mediaInput?.addEventListener('change', () => {
    const file = mediaInput.files?.[0];
    if (!file) {
      resetMediaPreview();
      return;
    }
    const sizeKb = Math.max(1, Math.round(file.size / 1024));
    const kind = file.type.startsWith('audio/') ? 'Ghi âm' : 'Ảnh';
    if (mediaDropzone) mediaDropzone.classList.add('has-file');
    if (mediaTitle) mediaTitle.textContent = `${kind}: ${file.name} (${sizeKb} KB)`;
    if (mediaClearBtn) mediaClearBtn.style.display = 'inline-flex';
    if (file.type.startsWith('image/') && mediaPreviewWrap && mediaPreviewImg) {
      const reader = new FileReader();
      reader.onload = () => {
        mediaPreviewImg.src = String(reader.result || '');
        mediaPreviewWrap.style.display = 'block';
      };
      reader.readAsDataURL(file);
    } else if (mediaPreviewWrap) {
      mediaPreviewWrap.style.display = 'none';
    }
  });

  mediaClearBtn?.addEventListener('click', (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    resetMediaPreview();
  });

  const runCopilot = async (overrideAction = '') => {
    const runBtn = document.getElementById('copilotRunBtn');
    const wakeBtn = document.getElementById('wakeBtn');
    const activeBtn = overrideAction === 'wake_sleeping' ? wakeBtn : runBtn;
    const origText = activeBtn?.textContent || '';
    if (runBtn) runBtn.disabled = true;
    if (wakeBtn) wakeBtn.disabled = true;
    if (activeBtn) activeBtn.textContent = overrideAction === 'wake_sleeping' ? 'Đang tạo tin nhắc...' : 'Đang soạn gợi ý...';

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

    const out = document.getElementById('copilotOutput');
    if (customerMode === 'new' && !lastDetectedCustomerId) {
      const typedName = document.getElementById('newCustomerName')?.value.trim() || '';
      const typedPhone = document.getElementById('newCustomerPhone')?.value.trim() || '';
      if (typedName && typedPhone) {
        const createdId = await createNewCustomerFromInputs();
        if (createdId) lastDetectedCustomerId = createdId;
      }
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
    if (runBtn) runBtn.disabled = false;
    if (wakeBtn) wakeBtn.disabled = false;
    if (activeBtn) activeBtn.textContent = origText;

    if (!ok) {
      out.className = 'status-box err';
      out.style.display = 'block';
      out.textContent = data.error || 'Lỗi Trợ lý Zalo.';
      return;
    }
    out.className = 'status-box';
    out.style.display = 'none';
    if (data.customer?.id) {
      lastDetectedCustomerId = data.customer.id;
      lastCopilotCustomerObj = data.customer;
      lastCopilotInteractionId = Number(data.interaction_id || 0);
      setCustomerMode('old');
      renderOldCustomerChips(document.getElementById('oldCustomerSearch')?.value || '');
    } else {
      lastCopilotCustomerObj = null;
      lastCopilotInteractionId = 0;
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
  startCrossDeviceSync(() => loadHistoryAndEscalations());
});
