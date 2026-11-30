import { apiJson, escHtml, initPortalHeader } from './portal-shared.js';

let lastDetectedCustomerId = 0;
let lastAiAsk = { question: '', tier_used: 2 };

const THERMOMETER_LABELS = {
  ready: '🔥 Sẵn sàng chốt',
  warm: '🌤️ Quan tâm ấm',
  hesitant: '🟡 Đang lưỡng lự',
  cold: '❄️ Ngủ đông / Im lặng',
};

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

  document.getElementById('copilotRunBtn').addEventListener('click', async () => {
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
        action: document.getElementById('copilotAction').value,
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
    if (data.customer?.id) lastDetectedCustomerId = data.customer.id;
    document.getElementById('copilotMeta').textContent =
      `${THERMOMETER_LABELS[data.thermometer] || data.thermometer} • Quy đổi: ${data.daily_cost_hint}${data.customer ? ` • Nhận diện khách: ${data.customer.name}` : ''}`;
    out.className = 'status-box ok';
    out.textContent = data.suggestion;
    document.getElementById('copyCopilotBtn').style.display = 'inline-flex';
  });

  document.getElementById('copyCopilotBtn').addEventListener('click', async () => {
    const text = document.getElementById('copilotOutput').textContent;
    await navigator.clipboard.writeText(text).catch(() => {});
    document.getElementById('copyCopilotBtn').textContent = 'Đã Copy!';
    setTimeout(() => {
      document.getElementById('copyCopilotBtn').textContent = 'Copy câu trả lời gửi Zalo';
    }, 1200);
  });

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
