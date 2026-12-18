/**
 * Mạng Nơ-ron 3D Kho Tri Thức (Zero-dependency HTML5 Canvas 3D Force Graph)
 * Hiển thị hub wireframe 3D phát sáng, nơ-ron vệ tinh và xung ánh sáng truyền trên liên kết.
 */

const BASE_FOV = 520;

// Lưới cầu tam giác 3D (triangulated geodesic wireframe) cho quả cầu hạt nhân
const SPHERE_MESH = (() => {
  const latSteps = 8;
  const lonSteps = 14;
  const verts = [];
  const edges = [];
  for (let i = 0; i <= latSteps; i++) {
    const phi = (i / latSteps) * Math.PI;
    const y = Math.cos(phi);
    const r = Math.sin(phi);
    for (let j = 0; j < lonSteps; j++) {
      const theta = (j / lonSteps) * Math.PI * 2;
      verts.push([r * Math.cos(theta), y, r * Math.sin(theta)]);
    }
  }
  const idx = (i, j) => i * lonSteps + (j % lonSteps);
  for (let i = 0; i < latSteps; i++) {
    for (let j = 0; j < lonSteps; j++) {
      const a = idx(i, j);
      const b = idx(i, j + 1);
      const c = idx(i + 1, j);
      const d = idx(i + 1, j + 1);
      if (i > 0) edges.push([a, b]);
      edges.push([a, c]);
      if (i > 0 && i < latSteps - 1) edges.push([a, d]);
    }
  }
  return { verts, edges };
})();

function hexToRgb(hex) {
  const clean = String(hex || '#22c58b').replace('#', '');
  const full = clean.length === 3 ? clean.split('').map((c) => c + c).join('') : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 34, g: 197, b: 139 };
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function rgba(rgb, alpha) {
  return `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${alpha})`;
}

export function createBrainGraph(container, { onSelectDoc, onSelectPillar } = {}) {
  container.innerHTML = '';
  container.style.position = 'relative';

  const canvas = document.createElement('canvas');
  canvas.style.display = 'block';
  canvas.style.width = '100%';
  canvas.style.height = '100%';
  canvas.style.cursor = 'grab';
  canvas.style.touchAction = 'none';
  container.appendChild(canvas);

  const tooltip = document.createElement('div');
  tooltip.className = 'brain-graph-tooltip';
  tooltip.style.display = 'none';
  container.appendChild(tooltip);

  const ctx = canvas.getContext('2d');

  let width = container.clientWidth || 480;
  let height = container.clientHeight || 540;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);

  let nodes = [];
  let links = [];
  let pulses = [];
  let stars = [];

  let rotX = 0.22;
  let rotY = -0.35;
  let targetRotX = 0.22;
  let targetRotY = -0.35;
  let zoom = 1.0;
  let targetZoom = 1.0;
  let autoRotate = true;

  let activeDocId = null;
  let hoveredNodeId = null;
  let isDragging = false;
  let dragMoved = false;
  let lastPointer = { x: 0, y: 0 };
  const activePointers = new Map();
  let lastPinchDist = null;
  let animId = null;

  function initStars() {
    stars = Array.from({ length: 70 }, () => ({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2,
      r: 0.5 + Math.random() * 1.1,
      a: 0.12 + Math.random() * 0.3,
    }));
  }

  function resize() {
    const rect = container.getBoundingClientRect();
    width = Math.max(280, Math.floor(rect.width || container.clientWidth || 480));
    height = Math.max(360, Math.floor(rect.height || container.clientHeight || 540));
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function buildSimulation(inputNodes, inputLinks) {
    const prevById = new Map(nodes.map((n) => [n.id, n]));
    const hubList = inputNodes.filter((n) => n.isHub);
    const hubCount = Math.max(1, hubList.length);

    nodes = inputNodes.map((n) => {
      const prev = prevById.get(n.id);
      const rgb = hexToRgb(n.color);
      if (prev) {
        return { ...n, rgb, x: prev.x, y: prev.y, z: prev.z, vx: prev.vx * 0.3, vy: prev.vy * 0.3, vz: prev.vz * 0.3 };
      }
      if (n.isHub) {
        const idx = hubList.findIndex((h) => h.id === n.id);
        const angle = (idx / hubCount) * Math.PI * 2;
        const spread = hubCount === 1 ? 0 : 120;
        return {
          ...n,
          rgb,
          x: Math.cos(angle) * spread,
          y: ((idx % 2 === 0 ? -1 : 1) * 38) + (Math.random() - 0.5) * 20,
          z: Math.sin(angle) * spread,
          vx: 0,
          vy: 0,
          vz: 0,
        };
      }
      const parentHub = hubList.find((h) => h.pillar === n.pillar);
      const pIdx = parentHub ? hubList.indexOf(parentHub) : 0;
      const pAngle = (pIdx / hubCount) * Math.PI * 2;
      const pSpread = hubCount === 1 ? 0 : 120;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      const r = 55 + Math.random() * 55;
      return {
        ...n,
        rgb,
        x: Math.cos(pAngle) * pSpread + r * Math.sin(phi) * Math.cos(theta),
        y: (pIdx % 2 === 0 ? -38 : 38) + r * Math.cos(phi),
        z: Math.sin(pAngle) * pSpread + r * Math.sin(phi) * Math.sin(theta),
        vx: 0,
        vy: 0,
        vz: 0,
      };
    });

    const nodeById = new Map(nodes.map((n) => [n.id, n]));
    links = inputLinks
      .map((l) => {
        const s = typeof l.source === 'object' ? nodeById.get(l.source.id) : nodeById.get(l.source);
        const t = typeof l.target === 'object' ? nodeById.get(l.target.id) : nodeById.get(l.target);
        if (!s || !t) return null;
        return { source: s, target: t, isHubLink: Boolean(s.isHub && t.isHub) };
      })
      .filter(Boolean);

    pulses = links.map((link) => ({
      link,
      t: Math.random(),
      speed: 0.004 + Math.random() * 0.006,
    }));

    // Chạy trước vài bước để bố cục ổn định ngay khi hiển thị
    for (let i = 0; i < 45; i++) stepPhysics(0.85);
  }

  function stepPhysics(alpha = 0.35) {
    const nLen = nodes.length;
    if (nLen === 0) return;

    // Lực đẩy giữa các nút
    for (let i = 0; i < nLen; i++) {
      const a = nodes[i];
      for (let j = i + 1; j < nLen; j++) {
        const b = nodes[j];
        let dx = b.x - a.x;
        let dy = b.y - a.y;
        let dz = b.z - a.z;
        let distSq = dx * dx + dy * dy + dz * dz;
        if (distSq < 16) distSq = 16;
        const dist = Math.sqrt(distSq);
        const repulse = (a.isHub && b.isHub ? 2600 : a.isHub || b.isHub ? 950 : 420) / distSq;
        const fx = (dx / dist) * repulse * alpha;
        const fy = (dy / dist) * repulse * alpha;
        const fz = (dz / dist) * repulse * alpha;
        a.vx -= fx;
        a.vy -= fy;
        a.vz -= fz;
        b.vx += fx;
        b.vy += fy;
        b.vz += fz;
      }
    }

    // Lực kéo lò xo theo liên kết
    for (const l of links) {
      const a = l.source;
      const b = l.target;
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1;
      const targetLen = l.isHubLink ? 155 : 78;
      const strength = l.isHubLink ? 0.018 : 0.045;
      const force = (dist - targetLen) * strength * alpha;
      const fx = (dx / dist) * force;
      const fy = (dy / dist) * force;
      const fz = (dz / dist) * force;
      a.vx += fx;
      a.vy += fy;
      a.vz += fz;
      b.vx -= fx;
      b.vy -= fy;
      b.vz -= fz;
    }

    // Lực hút nhẹ về tâm và giảm chấn
    for (const n of nodes) {
      n.vx = (n.vx - n.x * 0.004 * alpha) * 0.84;
      n.vy = (n.vy - n.y * 0.004 * alpha) * 0.84;
      n.vz = (n.vz - n.z * 0.004 * alpha) * 0.84;
      n.x += n.vx;
      n.y += n.vy;
      n.z += n.vz;
    }
  }

  function project(x, y, z) {
    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const x1 = x * cosY - z * sinY;
    const z1 = x * sinY + z * cosY;

    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const y2 = y * cosX - z1 * sinX;
    const z2 = y * sinX + z1 * cosX;

    const camDist = 420 / zoom;
    const depth = camDist + z2;
    if (depth < 40) return null;
    const responsiveScale = Math.min(1, Math.min(width, height) / 460);
    const scale = (BASE_FOV * responsiveScale) / depth;
    return {
      sx: width / 2 + x1 * scale,
      sy: height / 2 + y2 * scale,
      scale,
      z: z2,
    };
  }

  function drawWireframeSphere(sx, sy, radius, rgb, time) {
    // Hào quang phát sáng xung quanh và lõi hạt nhân bên trong
    const outerGlow = ctx.createRadialGradient(sx, sy, radius * 0.1, sx, sy, radius * 2.2);
    outerGlow.addColorStop(0, rgba(rgb, 0.55));
    outerGlow.addColorStop(0.35, rgba(rgb, 0.24));
    outerGlow.addColorStop(0.7, rgba(rgb, 0.06));
    outerGlow.addColorStop(1, rgba(rgb, 0));
    ctx.fillStyle = outerGlow;
    ctx.beginPath();
    ctx.arc(sx, sy, radius * 2.2, 0, Math.PI * 2);
    ctx.fill();

    // Lõi năng lượng sáng rực ở tâm quả cầu
    const core = ctx.createRadialGradient(sx, sy, 0, sx, sy, radius * 0.65);
    core.addColorStop(0, 'rgba(255, 255, 255, 0.72)');
    core.addColorStop(0.35, rgba(rgb, 0.55));
    core.addColorStop(1, rgba(rgb, 0));
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(sx, sy, radius * 0.65, 0, Math.PI * 2);
    ctx.fill();

    // Chiếu lưới tam giác 3D xoay mượt theo thời gian + góc nhìn camera
    const spinY = rotY + time * 0.00055;
    const spinX = rotX + 0.25;
    const cosY = Math.cos(spinY);
    const sinY = Math.sin(spinY);
    const cosX = Math.cos(spinX);
    const sinX = Math.sin(spinX);

    const projectedVerts = SPHERE_MESH.verts.map(([vx, vy, vz]) => {
      const x1 = vx * cosY - vz * sinY;
      const z1 = vx * sinY + vz * cosY;
      const y2 = vy * cosX - z1 * sinX;
      const z2 = vy * sinX + z1 * cosX;
      return { x: sx + x1 * radius, y: sy + y2 * radius, z: z2 };
    });

    // Vẽ mặt sau (mờ) trước, mặt trước (sáng nét) sau để tạo chiều sâu 3D rõ nét
    ctx.lineWidth = 0.75;
    ctx.strokeStyle = rgba(rgb, 0.22);
    ctx.beginPath();
    for (const [ia, ib] of SPHERE_MESH.edges) {
      const a = projectedVerts[ia];
      const b = projectedVerts[ib];
      if ((a.z + b.z) * 0.5 < 0) {
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
    }
    ctx.stroke();

    ctx.lineWidth = 0.9;
    ctx.strokeStyle = rgba(rgb, 0.85);
    ctx.beginPath();
    for (const [ia, ib] of SPHERE_MESH.edges) {
      const a = projectedVerts[ia];
      const b = projectedVerts[ib];
      if ((a.z + b.z) * 0.5 >= 0) {
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
      }
    }
    ctx.stroke();
  }

  function draw(time) {
    // Nền vũ trụ tối sâu giống ảnh mẫu
    const bgGrad = ctx.createRadialGradient(width * 0.5, height * 0.45, 20, width * 0.5, height * 0.5, Math.max(width, height) * 0.75);
    bgGrad.addColorStop(0, '#0d1526');
    bgGrad.addColorStop(1, '#050811');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0, 0, width, height);

    // Sao nền mờ
    for (const s of stars) {
      ctx.fillStyle = `rgba(200, 220, 255, ${s.a})`;
      ctx.beginPath();
      ctx.arc(width * 0.5 + s.x * width * 0.5, height * 0.5 + s.y * height * 0.5, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (nodes.length === 0) {
      ctx.fillStyle = 'rgba(180, 200, 225, 0.65)';
      ctx.font = '13px "Be Vietnam Pro", sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('Chưa có nơ-ron nào khớp bộ lọc hiện tại.', width / 2, height / 2);
      return;
    }

    // Chiếu tọa độ 3D -> 2D
    const projected = new Map();
    for (const n of nodes) {
      const p = project(n.x, n.y, n.z);
      if (p) projected.set(n.id, p);
    }

    // Vẽ các đường liên kết
    for (const l of links) {
      const pa = projected.get(l.source.id);
      const pb = projected.get(l.target.id);
      if (!pa || !pb) continue;
      const isHighlighted =
        hoveredNodeId && (l.source.id === hoveredNodeId || l.target.id === hoveredNodeId);
      const rgb = l.target.isHub ? l.source.rgb : l.target.rgb;
      ctx.strokeStyle = rgba(rgb, isHighlighted ? 0.75 : l.isHubLink ? 0.22 : 0.34);
      ctx.lineWidth = isHighlighted ? 1.5 : 0.85;
      ctx.beginPath();
      ctx.moveTo(pa.sx, pa.sy);
      ctx.lineTo(pb.sx, pb.sy);
      ctx.stroke();
    }

    // Vẽ xung ánh sáng chạy dọc trên dây liên kết
    for (const pulse of pulses) {
      pulse.t += pulse.speed;
      if (pulse.t > 1) pulse.t -= 1;
      const pa = projected.get(pulse.link.source.id);
      const pb = projected.get(pulse.link.target.id);
      if (!pa || !pb) continue;
      const px = pa.sx + (pb.sx - pa.sx) * pulse.t;
      const py = pa.sy + (pb.sy - pa.sy) * pulse.t;
      const rgb = pulse.link.target.rgb;
      const pGrad = ctx.createRadialGradient(px, py, 0, px, py, 5.5);
      pGrad.addColorStop(0, 'rgba(255,255,255,0.95)');
      pGrad.addColorStop(0.4, rgba(rgb, 0.75));
      pGrad.addColorStop(1, rgba(rgb, 0));
      ctx.fillStyle = pGrad;
      ctx.beginPath();
      ctx.arc(px, py, 5.5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Sắp xếp nút từ xa đến gần để vẽ đúng chiều sâu 3D
    const sorted = nodes
      .map((n) => ({ node: n, proj: projected.get(n.id) }))
      .filter((item) => item.proj)
      .sort((a, b) => b.proj.z - a.proj.z);

    for (const { node, proj } of sorted) {
      const isHovered = node.id === hoveredNodeId;
      const isActive = activeDocId && Number(node.docId) === Number(activeDocId);
      const baseR = node.isHub ? 18.5 : 6.4;
      const r = Math.max(3, baseR * proj.scale * (isHovered ? 1.28 : 1));

      if (node.isHub) {
        drawWireframeSphere(proj.sx, proj.sy, r, node.rgb, time);
      } else {
        // Hào quang nhẹ quanh nơ-ron vệ tinh
        const halo = ctx.createRadialGradient(proj.sx, proj.sy, 0, proj.sx, proj.sy, r * 2.3);
        halo.addColorStop(0, rgba(node.rgb, isHovered || isActive ? 0.65 : 0.25));
        halo.addColorStop(1, rgba(node.rgb, 0));
        ctx.fillStyle = halo;
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, r * 2.3, 0, Math.PI * 2);
        ctx.fill();

        // Thân nút
        ctx.fillStyle = rgba(node.rgb, 0.94);
        ctx.beginPath();
        ctx.arc(proj.sx, proj.sy, r, 0, Math.PI * 2);
        ctx.fill();

        // Vòng đánh dấu nơ-ron đang chọn
        if (isActive || isHovered) {
          ctx.strokeStyle = isActive ? '#f8ebc9' : '#ffffff';
          ctx.lineWidth = isActive ? 2 : 1.4;
          ctx.beginPath();
          ctx.arc(proj.sx, proj.sy, r + 3.5, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      // Nhãn cho Hub hoặc nút đang chọn/hover
      if (node.isHub || isActive || isHovered) {
        ctx.font = `${node.isHub ? '600 11.5px' : '500 11px'} "Be Vietnam Pro", sans-serif`;
        ctx.textAlign = 'center';
        const label = node.name.length > 28 ? `${node.name.slice(0, 26)}…` : node.name;
        ctx.fillStyle = 'rgba(5, 8, 17, 0.72)';
        const tw = ctx.measureText(label).width;
        ctx.fillRect(proj.sx - tw / 2 - 5, proj.sy + r + 5, tw + 10, 17);
        ctx.fillStyle = node.isHub ? '#e2e8f0' : '#f8ebc9';
        ctx.fillText(label, proj.sx, proj.sy + r + 17);
      }
    }
  }

  function findHitNode(mx, my, isTouch = false) {
    let best = null;
    let bestDist = Infinity;
    const minHit = isTouch ? 24 : 12;
    for (const n of nodes) {
      const p = project(n.x, n.y, n.z);
      if (!p) continue;
      const hitR = (n.isHub ? 18 : 12) * p.scale;
      const d = Math.hypot(mx - p.sx, my - p.sy);
      if (d <= Math.max(minHit, hitR) && d < bestDist) {
        bestDist = d;
        best = { node: n, proj: p };
      }
    }
    return best;
  }

  function loop(time) {
    stepPhysics(0.28);
    if (autoRotate && !isDragging) {
      targetRotY += 0.0032;
    }
    rotX += (targetRotX - rotX) * 0.14;
    rotY += (targetRotY - rotY) * 0.14;
    zoom += (targetZoom - zoom) * 0.16;
    draw(time);
    animId = requestAnimationFrame(loop);
  }

  canvas.addEventListener('pointerdown', (e) => {
    activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      isDragging = false;
      dragMoved = true;
    } else if (activePointers.size === 1) {
      isDragging = true;
      dragMoved = false;
      lastPointer = { x: e.clientX, y: e.clientY };
      canvas.style.cursor = 'grabbing';
    }
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (activePointers.has(e.pointerId)) {
      activePointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }
    if (activePointers.size === 2) {
      const pts = [...activePointers.values()];
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (lastPinchDist && lastPinchDist > 10 && dist > 10) {
        const rawRatio = dist / lastPinchDist;
        const dampedRatio = Math.max(0.92, Math.min(1.08, 1 + (rawRatio - 1) * 0.65));
        targetZoom = Math.max(0.45, Math.min(2.6, targetZoom * dampedRatio));
      }
      lastPinchDist = dist;
      tooltip.style.display = 'none';
      return;
    }

    const rect = canvas.getBoundingClientRect();
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;

    if (isDragging) {
      const dx = e.clientX - lastPointer.x;
      const dy = e.clientY - lastPointer.y;
      if (Math.abs(dx) > 2 || Math.abs(dy) > 2) dragMoved = true;
      targetRotY += dx * 0.007;
      targetRotX = Math.max(-1.25, Math.min(1.25, targetRotX + dy * 0.007));
      lastPointer = { x: e.clientX, y: e.clientY };
      tooltip.style.display = 'none';
      return;
    }

    if (e.pointerType === 'touch') return;

    const hit = findHitNode(mx, my, false);
    hoveredNodeId = hit ? hit.node.id : null;
    canvas.style.cursor = hit ? 'pointer' : 'grab';
    if (hit) {
      tooltip.textContent = hit.node.isHub
        ? `Ngăn: ${hit.node.name} (bấm để lọc)`
        : hit.node.name;
      tooltip.style.left = `${Math.min(width - 210, Math.max(10, mx + 12))}px`;
      tooltip.style.top = `${Math.max(10, my - 28)}px`;
      tooltip.style.display = 'block';
    } else {
      tooltip.style.display = 'none';
    }
  });

  function handlePointerEnd(e) {
    activePointers.delete(e.pointerId);
    if (activePointers.size < 2) {
      lastPinchDist = null;
    }
    if (!dragMoved && activePointers.size === 0) {
      const rect = canvas.getBoundingClientRect();
      const hit = findHitNode(e.clientX - rect.left, e.clientY - rect.top, e.pointerType === 'touch');
      if (hit?.node?.doc && typeof onSelectDoc === 'function') {
        onSelectDoc(hit.node.doc);
      } else if (hit?.node?.isHub && typeof onSelectPillar === 'function') {
        onSelectPillar(hit.node.pillar);
      }
    }
    if (activePointers.size === 0) {
      isDragging = false;
      canvas.style.cursor = hoveredNodeId ? 'pointer' : 'grab';
    }
    if (canvas.hasPointerCapture(e.pointerId)) {
      canvas.releasePointerCapture(e.pointerId);
    }
  }

  canvas.addEventListener('pointerup', handlePointerEnd);
  canvas.addEventListener('pointercancel', handlePointerEnd);

  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      let dy = e.deltaY;
      if (e.deltaMode === 1) dy *= 16;
      else if (e.deltaMode === 2) dy *= 400;
      const clamped = Math.max(-45, Math.min(45, dy));
      const sensitivity = e.ctrlKey ? 0.004 : 0.0018;
      const factor = Math.exp(-clamped * sensitivity);
      targetZoom = Math.max(0.45, Math.min(2.6, targetZoom * factor));
    },
    { passive: false }
  );

  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(resize) : null;
  if (ro) ro.observe(container);

  initStars();
  resize();
  animId = requestAnimationFrame(loop);

  return {
    setData(inputNodes, inputLinks) {
      buildSimulation(inputNodes, inputLinks);
    },
    setActiveDoc(docId) {
      activeDocId = docId;
    },
    setAutoRotate(val) {
      autoRotate = Boolean(val);
    },
    zoomIn() {
      targetZoom = Math.min(2.6, targetZoom * 1.14);
    },
    zoomOut() {
      targetZoom = Math.max(0.45, targetZoom * 0.88);
    },
    resetView() {
      targetRotX = 0.22;
      targetRotY = -0.35;
      targetZoom = 1.0;
    },
    resize,
    destroy() {
      if (animId) cancelAnimationFrame(animId);
      if (ro) ro.disconnect();
    },
  };
}
