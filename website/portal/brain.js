import { createBrainGraph } from './brain-graph.js?v=20261218a';
import { apiJson, escHtml, initPortalHeader, startCrossDeviceSync } from './portal-shared.js';

const PILLAR_LABELS = {
  nutrition: 'Dinh dưỡng & SP',
  consultation: 'Tư vấn 1-1',
  care_process: 'Chăm sóc 1-3-7-15-25',
  sales_objection: 'Xử lý Từ chối',
};

const PILLAR_COLORS = {
  nutrition: '#22c58b',
  consultation: '#00bbf9',
  care_process: '#9b5de5',
  sales_objection: '#f59e0b',
};

let allDocs = [];
let activeDocId = null;
let graphInstance = null;
let autoRotate = true;
let currentUserRole = 'member';
let rightMode = 'view';

let pdfJsPromise = null;

async function extractPdfText(file) {
  if (!pdfJsPromise) {
    pdfJsPromise = import('https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.min.mjs').then((lib) => {
      lib.GlobalWorkerOptions.workerSrc =
        'https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/pdf.worker.min.mjs';
      return lib;
    });
  }
  const pdfjsLib = await pdfJsPromise;
  const buffer = await file.arrayBuffer();
  const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const line = content.items.map((item) => item.str || '').join(' ').replace(/\s+/g, ' ').trim();
    if (line) pages.push(line);
  }
  return pages.join('\n\n').trim();
}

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
  rightMode = isAdd ? 'add' : 'view';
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
    graphInstance.resize();
  }
}

function selectDoc(doc, { switchMobile = true, preserveAddMode = false } = {}) {
  if (!doc) return;
  activeDocId = doc.id;
  if (!preserveAddMode) {
    setRightMode('view');
  }
  const canDelete = currentUserRole === 'super_admin' && !doc.is_locked_source;
  const detailPane = document.getElementById('brainDetailPane');
  detailPane.innerHTML = `
    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:8px;">
      <span class="badge badge-blue">${PILLAR_LABELS[doc.pillar] || doc.pillar}</span>
      <span style="font-size:12px;color:var(--muted);">v${doc.version}${doc.is_locked_source ? ' • 🔒 Tầng 1' : ''}</span>
    </div>
    <h3 style="margin:0 0 10px;font-size:1.05rem;color:var(--gold);">${escHtml(doc.title)}</h3>
    <div style="font-size:14px;line-height:1.65;white-space:pre-line;">${escHtml(doc.content_md)}</div>
    ${
      canDelete
        ? '<div style="margin-top:14px;padding-top:10px;border-top:1px solid var(--border);"><button id="deleteBrainDocBtn" class="btn btn-outline" type="button" style="color:#dc2626;border-color:#fecaca;min-height:36px;font-size:13px;">🗑️ Ẩn khỏi Bộ Não AI</button></div>'
        : ''
    }`;

  if (canDelete) {
    document.getElementById('deleteBrainDocBtn')?.addEventListener('click', async () => {
      if (!window.confirm(`Ẩn tài liệu "${doc.title}" khỏi Bộ Não AI?`)) return;
      const { ok, data } = await apiJson(`/api/brain/docs/${doc.id}`, { method: 'DELETE' });
      if (!ok) {
        window.alert(data?.error || 'Không thể ẩn tài liệu.');
        return;
      }
      activeDocId = null;
      await loadDocs();
    });
  }

  document.querySelectorAll('#brainDocsList .brain-vault-item').forEach((btn) => {
    btn.classList.toggle('active', Number(btn.dataset.id) === Number(doc.id));
  });

  if (graphInstance) {
    graphInstance.setActiveDoc(doc.id);
  }

  if (switchMobile && window.innerWidth <= 1040) {
    setMobilePane('detail');
  }
}

function setPillarFilter(pillar) {
  const value = pillar || '';
  document.getElementById('brainPillarSelect').value = value;
  document.querySelectorAll('#brainGraphFilters .brain-graph-btn').forEach((b) => {
    b.classList.toggle('active', (b.dataset.pillar || '') === value);
  });
  loadDocs();
}

function render3dGraph(docs) {
  const container = document.getElementById('brain3dCanvas');
  const nodes = [];
  const links = [];

  const pillars = [...new Set(docs.map((d) => d.pillar))];
  for (const p of pillars) {
    nodes.push({
      id: `hub-${p}`,
      pillar: p,
      name: PILLAR_LABELS[p] || p,
      color: PILLAR_COLORS[p] || '#22c58b',
      val: 7,
      isHub: true,
    });
  }
  for (const d of docs) {
    nodes.push({
      id: `doc-${d.id}`,
      docId: d.id,
      pillar: d.pillar,
      name: d.title,
      color: PILLAR_COLORS[d.pillar] || '#22c58b',
      val: 3,
      doc: d,
    });
    links.push({ source: `hub-${d.pillar}`, target: `doc-${d.id}` });
  }
  for (let i = 0; i < pillars.length - 1; i++) {
    links.push({ source: `hub-${pillars[i]}`, target: `hub-${pillars[i + 1]}` });
  }

  document.getElementById('brainStatsPill').textContent = `${nodes.length} nơ-ron · ${links.length} liên kết`;

  if (!graphInstance) {
    graphInstance = createBrainGraph(container, {
      onSelectDoc: (doc) => selectDoc(doc),
      onSelectPillar: (pillar) => {
        const current = document.getElementById('brainPillarSelect').value;
        setPillarFilter(current === pillar ? '' : pillar);
      },
    });
    graphInstance.setAutoRotate(autoRotate);
  }

  graphInstance.setActiveDoc(activeDocId);
  graphInstance.setData(nodes, links);
}

async function loadDocs() {
  const q = document.getElementById('brainSearchInput').value.trim();
  const pillar = document.getElementById('brainPillarSelect').value;
  const params = new URLSearchParams();
  if (q) params.set('q', q);
  if (pillar) params.set('pillar', pillar);

  const { ok, data } = await apiJson(`/api/brain/docs?${params.toString()}`);
  if (!ok) return;

  allDocs = (data.docs || []).filter((d) => d.pillar !== 'personal_note');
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

  const current = activeDocId ? allDocs.find((x) => Number(x.id) === Number(activeDocId)) : null;
  const preserveAddMode = rightMode === 'add';
  if (current) {
    selectDoc(current, { switchMobile: false, preserveAddMode });
  } else if (allDocs[0]) {
    selectDoc(allDocs[0], { switchMobile: false, preserveAddMode });
  }

  render3dGraph(allDocs);
}

document.addEventListener('DOMContentLoaded', async () => {
  const user = await initPortalHeader();
  if (!user) return;
  currentUserRole = user.role || 'member';

  const canUpload = currentUserRole === 'leader' || currentUserRole === 'super_admin';
  if (!canUpload) {
    document.getElementById('openAddDocBtn').style.display = 'none';
    document.getElementById('tabAddDocBtn').style.display = 'none';
    document.getElementById('brainSaveForm').style.display = 'none';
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
    btn.addEventListener('click', () => setPillarFilter(btn.dataset.pillar || ''));
  });

  document.getElementById('btnAutoRotate').addEventListener('click', (e) => {
    autoRotate = !autoRotate;
    e.currentTarget.classList.toggle('active', autoRotate);
    e.currentTarget.textContent = `Tự Xoay: ${autoRotate ? 'BẬT' : 'TẮT'}`;
    if (graphInstance) graphInstance.setAutoRotate(autoRotate);
  });
  document.getElementById('btnZoomIn').addEventListener('click', () => {
    if (graphInstance) graphInstance.zoomIn();
  });
  document.getElementById('btnZoomOut').addEventListener('click', () => {
    if (graphInstance) graphInstance.zoomOut();
  });
  document.getElementById('btnResetView').addEventListener('click', () => {
    if (graphInstance) graphInstance.resetView();
  });

  document.getElementById('brainSearchInput').addEventListener('input', loadDocs);
  document.getElementById('brainPillarSelect').addEventListener('change', (e) => {
    setPillarFilter(e.target.value);
  });

  document.getElementById('docFileInput').addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const isPdf = file.name.toLowerCase().endsWith('.pdf') || file.type === 'application/pdf';
    if (isPdf) {
      showBox('brainSaveMsg', true, 'Đang đọc nội dung từ file PDF...');
      try {
        const text = await extractPdfText(file);
        if (!text) {
          showBox(
            'brainSaveMsg',
            false,
            'File PDF này dạng ảnh scan (không có chữ để trích xuất). Vui lòng copy nội dung chữ dán vào ô bên dưới.'
          );
          return;
        }
        if (!document.getElementById('docTitle').value) {
          document.getElementById('docTitle').value = file.name.replace(/\.pdf$/i, '');
        }
        document.getElementById('docContent').value = text;
        document.getElementById('docSourceType').value = 'pdf';
        showBox('brainSaveMsg', true, 'Đã trích xuất nội dung PDF! Vui lòng kiểm tra lại rồi bấm Lưu.');
      } catch {
        showBox(
          'brainSaveMsg',
          false,
          'Không thể đọc tự động file PDF này. Vui lòng copy chữ từ PDF dán vào ô bên dưới hoặc dùng file .txt/.md.'
        );
      }
      return;
    }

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
    showBox('brainSaveMsg', ok, ok ? `Đã lưu vào Bộ Não AI (v${data.version})!` : data.error || 'Lỗi lưu tài liệu.');
    if (ok) {
      if (data?.id) activeDocId = data.id;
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
  startCrossDeviceSync(() => loadDocs());
});
