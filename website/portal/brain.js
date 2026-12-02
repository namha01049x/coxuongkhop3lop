import { apiJson, escHtml, initPortalHeader, startCrossDeviceSync } from './portal-shared.js';

const PILLAR_LABELS = {
  nutrition: 'Dinh dưỡng & SP',
  consultation: 'Tư vấn 1-1',
  care_process: 'Chăm sóc 1-3-7-15-25',
  sales_objection: 'Xử lý Từ chối',
  personal_note: '📓 Sổ tay riêng',
};

const PILLAR_COLORS = {
  nutrition: '#10b981',
  consultation: '#38bdf8',
  care_process: '#a78bfa',
  sales_objection: '#FFB162',
  personal_note: '#f472b6',
};

let allDocs = [];
let activeDocId = null;
let graphInstance = null;
let autoRotate = true;
let rotateTimer = null;

function showBox(id, ok, msg) {
  const el = document.getElementById(id);
  el.className = `status-box ${ok ? 'ok' : 'err'}`;
  el.textContent = msg;
}

function setRightMode(mode) {
  const detailPane = document.getElementById('brainDetailPane');
  const saveForm = document.getElementById('brainSaveForm');
  const tabView = document.getElementById('tabViewDocBtn');
  const tabAdd = document.getElementById('tabAddDocBtn');
  const isAdd = mode === 'add';
  detailPane.style.display = isAdd ? 'none' : 'block';
  saveForm.style.display = isAdd ? 'block' : 'none';
  tabView.classList.toggle('active', !isAdd);
  tabAdd.classList.toggle('active', isAdd);
}

function setMobilePane(pane) {
  const cockpit = document.getElementById('brainCockpit');
  cockpit.setAttribute('data-mobile-pane', pane);
  document.querySelectorAll('.brain-mobile-tabs .pill').forEach((b) => {
    b.classList.toggle('active', b.dataset.pane === pane);
  });
  if (pane === 'graph' && graphInstance) {
    const box = document.getElementById('brain3dCanvas');
    graphInstance.width(box.clientWidth || 320).height(box.clientHeight || 420);
  }
}

function selectDoc(doc) {
  if (!doc) return;
  activeDocId = doc.id;
  setRightMode('view');
  document.getElementById('brainDetailPane').innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
      <span class="badge badge-blue">${PILLAR_LABELS[doc.pillar] || doc.pillar}</span>
      <span style="font-size:12px;color:var(--muted);">v${doc.version}${doc.is_locked_source ? ' • 🔒 Tầng 1' : ''}</span>
    </div>
    <h3 style="margin:0 0 10px;font-size:1.05rem;color:var(--gold);">${escHtml(doc.title)}</h3>
    <div style="font-size:14px;line-height:1.65;white-space:pre-line;">${escHtml(doc.content_md)}</div>`;

  document.querySelectorAll('#brainDocsList .brain-vault-item').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.id) === Number(doc.id));
  });

  if (window.innerWidth <= 1040) {
    setMobilePane('detail');
  }
}

function render3dGraph(docs) {
  const container = document.getElementById('brain3dCanvas');
  const nodes = [];
  const links = [];

  const pillars = [...new Set(docs.map((d) => d.pillar))];
  for (const p of pillars) {
    nodes.push({
      id: `hub-${p}`,
      name: PILLAR_LABELS[p] || p,
      color: PILLAR_COLORS[p] || '#FFB162',
      val: 7,
      isHub: true,
    });
  }
  for (const d of docs) {
    nodes.push({
      id: `doc-${d.id}`,
      docId: d.id,
      name: d.title,
      color: PILLAR_COLORS[d.pillar] || '#FFB162',
      val: 3,
      doc: d,
    });
    links.push({ source: `hub-${d.pillar}`, target: `doc-${d.id}` });
  }
  for (let i = 0; i < pillars.length - 1; i++) {
    links.push({ source: `hub-${pillars[i]}`, target: `hub-${pillars[i + 1]}` });
  }

  document.getElementById('brainStatsPill').textContent = `${nodes.length} nơ-ron · ${links.length} liên kết`;

  if (typeof window.ForceGraph3D !== 'function') {
    container.innerHTML =
      '<div style="padding:20px;color:var(--muted);font-size:13px;">Đang hiển thị kho tri thức dạng danh sách (trình duyệt chưa tải đồ thị 3D).</div>';
    return;
  }

  if (!graphInstance) {
    graphInstance = window
      .ForceGraph3D()(container)
      .backgroundColor('#070a11')
      .nodeLabel('name')
      .nodeColor('color')
      .nodeVal('val')
      .linkColor(() => 'rgba(255, 177, 98, 0.25)')
      .linkWidth(1)
      .onNodeClick((node) => {
        if (node?.doc) {
          selectDoc(node.doc);
        } else if (node?.isHub) {
          const p = node.id.replace('hub-', '');
          document.getElementById('brainPillarSelect').value = p;
          loadDocs();
        }
      });

    let angle = 0;
    rotateTimer = setInterval(() => {
      if (!autoRotate || !graphInstance) return;
      angle += 0.006;
      const dist = 260;
      graphInstance.cameraPosition({ x: dist * Math.sin(angle), z: dist * Math.cos(angle) });
    }, 50);
  }

  graphInstance
    .width(container.clientWidth || 460)
    .height(container.clientHeight || 540)
    .graphData({ nodes, links });
}

async function loadDocs() {
  const q = document.getElementById('brainSearchInput').value.trim();
  const pillar = document.getElementById('brainPillarSelect').value;
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (pillar) params.set('pillar', pillar);

  const { ok, data } = await apiJson(`/api/brain/docs?${params.toString()}`);
  if (!ok) return;

  allDocs = data.docs || [];
  const list = document.getElementById('brainDocsList');
  if (!allDocs.length) {
    list.innerHTML = '<div style="color:var(--muted);font-size:13px;padding:6px;">Chưa có tài liệu nào khớp bộ lọc.</div>';
    render3dGraph([]);
    return;
  }

  list.innerHTML = allDocs
    .map(
      (d) => `
      <button class="brain-vault-item${Number(activeDocId) === Number(d.id) ? ' active' : ''}" data-id="${d.id}" type="button">
        <div>${escHtml(d.title)}</div>
        <div class="brain-vault-meta">${PILLAR_LABELS[d.pillar] || d.pillar} • v${d.version}</div>
      </button>`
    )
    .join('');

  list.querySelectorAll('.brain-vault-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      const doc = allDocs.find((x) => Number(x.id) === Number(btn.dataset.id));
      if (doc) selectDoc(doc);
    });
  });

  if (activeDocId) {
    const current = allDocs.find((x) => Number(x.id) === Number(activeDocId));
    if (current) selectDoc(current);
  } else if (allDocs[0]) {
    activeDocId = allDocs[0].id;
    document.getElementById('brainDetailPane').innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
        <span class="badge badge-blue">${PILLAR_LABELS[allDocs[0].pillar] || allDocs[0].pillar}</span>
        <span style="font-size:12px;color:var(--muted);">v${allDocs[0].version}${allDocs[0].is_locked_source ? ' • 🔒 Tầng 1' : ''}</span>
      </div>
      <h3 style="margin:0 0 10px;font-size:1.05rem;color:var(--gold);">${escHtml(allDocs[0].title)}</h3>
      <div style="font-size:14px;line-height:1.65;white-space:pre-line;">${escHtml(allDocs[0].content_md)}</div>`;
  }

  render3dGraph(allDocs);
}

async function loadGaps() {
  const { ok, data } = await apiJson('/api/brain/gaps');
  if (!ok) return;
  const body = document.getElementById('gapsBody');
  if (!data.gaps?.length) {
    body.innerHTML = '<tr><td colspan="5" style="color:var(--muted);">Chưa có lỗ hổng tri thức nào.</td></tr>';
    return;
  }
  body.innerHTML = data.gaps
    .map(
      (g) => `
      <tr>
        <td>${escHtml(g.full_name)} (${escHtml(g.member_code)})</td>
        <td>${escHtml(g.question)}</td>
        <td>${g.feedback === 'down' ? '👎 Chưa hài lòng' : g.feedback === 'up' ? '👍 Tốt' : 'Tầng 3'}</td>
        <td><span class="badge ${g.status === 'open' ? 'badge-yellow' : 'badge-green'}">${g.status}</span></td>
        <td>${g.status === 'open' ? `<button class="btn btn-primary resolve-gap-btn" data-id="${g.id}" type="button" style="min-height:34px;padding:4px 10px;">Đánh dấu đã xử lý</button>` : 'Đã xử lý'}</td>
      </tr>`
    )
    .join('');

  body.querySelectorAll('.resolve-gap-btn').forEach((btn) => {
    btn.addEventListener('click', async () => {
      await apiJson('/api/brain/gaps/resolve', {
        method: 'POST',
        body: JSON.stringify({ gap_id: Number(btn.dataset.id) }),
      });
      await loadGaps();
    });
  });
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  const isLeader = user.role === 'leader' || user.role === 'super_admin';
  if (isLeader) {
    document.getElementById('gapsCard').style.display = 'block';
    await loadGaps();
  }

  document.getElementById('tabViewDocBtn').addEventListener('click', () => setRightMode('view'));
  document.getElementById('tabAddDocBtn').addEventListener('click', () => setRightMode('add'));
  document.getElementById('openAddDocBtn').addEventListener('click', () => {
    setRightMode('add');
    if (window.innerWidth <= 1040) setMobilePane('detail');
  });

  document.querySelectorAll('.brain-mobile-tabs .pill').forEach((btn) => {
    btn.addEventListener('click', () => setMobilePane(btn.dataset.pane));
  });

  document.querySelectorAll('#brainGraphFilters .brain-graph-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#brainGraphFilters .brain-graph-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById('brainPillarSelect').value = btn.dataset.pillar || '';
      loadDocs();
    });
  });

  document.getElementById('btnAutoRotate').addEventListener('click', (e) => {
    autoRotate = !autoRotate;
    e.currentTarget.classList.toggle('active', autoRotate);
    e.currentTarget.textContent = `Tự Xoay: ${autoRotate ? 'BẬT' : 'TẮT'}`;
  });
  document.getElementById('btnZoomIn').addEventListener('click', () => {
    if (!graphInstance) return;
    const pos = graphInstance.cameraPosition();
    graphInstance.cameraPosition({ x: pos.x * 0.8, y: pos.y * 0.8, z: pos.z * 0.8 }, undefined, 300);
  });
  document.getElementById('btnZoomOut').addEventListener('click', () => {
    if (!graphInstance) return;
    const pos = graphInstance.cameraPosition();
    graphInstance.cameraPosition({ x: pos.x * 1.25, y: pos.y * 1.25, z: pos.z * 1.25 }, undefined, 300);
  });
  document.getElementById('btnResetView').addEventListener('click', () => {
    if (!graphInstance) return;
    graphInstance.cameraPosition({ x: 0, y: 0, z: 260 }, { x: 0, y: 0, z: 0 }, 500);
  });

  document.getElementById('brainSearchInput').addEventListener('input', loadDocs);
  document.getElementById('brainPillarSelect').addEventListener('change', loadDocs);

  document.getElementById('docFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    if (!document.getElementById('docTitle').value) {
      document.getElementById('docTitle').value = file.name.replace(/\.(txt|md)$/i, '');
    }
    document.getElementById('docContent').value = text;
    document.getElementById('docSourceType').value = 'pdf';
  });

  document.getElementById('brainSaveForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const { ok, data } = await apiJson('/api/brain/docs', {
      method: 'POST',
      body: JSON.stringify({
        pillar: document.getElementById('docPillar').value,
        source_type: document.getElementById('docSourceType').value,
        title: document.getElementById('docTitle').value.trim(),
        content_md: document.getElementById('docContent').value.trim(),
      }),
    });
    showBox('brainSaveMsg', ok, ok ? `Đã lưu vào Bộ Não AI (v${data.version})!` : (data.error || 'Lỗi lưu tài liệu.'));
    if (ok) {
      document.getElementById('docTitle').value = '';
      document.getElementById('docContent').value = '';
      await loadDocs();
    }
  });

  document.getElementById('exportBrainBtn').addEventListener('click', async () => {
    const { ok, data } = await apiJson('/api/brain/export');
    if (!ok) return;
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `bo-nao-ai-backup-${user.member_code}.json`;
    a.click();
  });

  await loadDocs();
  startCrossDeviceSync(async () => {
    await loadDocs();
    if (isLeader) await loadGaps();
  });
});
