// AlgoVisual - Shared Visualization Utilities

const C = {
  bg: '#080d1a', bg2: '#0f172a', bg3: '#1e293b',
  def: '#6366f1', compare: '#f59e0b', swap: '#ef4444',
  sorted: '#10b981', found: '#10b981', notFound: '#ef4444',
  pivot: '#a855f7', current: '#06b6d4',
  low: '#3b82f6', high: '#f97316', mid: '#ec4899',
  text: '#f1f5f9', muted: '#64748b', border: '#1e293b',
  bucket: '#8b5cf6', grid: '#1e293b'
};

// -------------------------------------------------------
// Array visualizer
// -------------------------------------------------------
function drawArrayBars(ctx, arr, hl = {}, opts = {}) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  const n = arr.length;
  if (!n) return;
  const pt = opts.padTop || 55, pb = opts.padBottom || 40;
  const pl = opts.padLeft || 10, pr = opts.padRight || 10;
  const aW = W - pl - pr;
  const aH = H - pt - pb;
  const bW = aW / n;
  const maxV = Math.max(...arr.map(v => Math.abs(v)), 1);

  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);

  // grid
  ctx.strokeStyle = C.grid; ctx.lineWidth = 0.5;
  [0.25, 0.5, 0.75, 1].forEach(f => {
    const y = pt + aH * (1 - f);
    ctx.beginPath(); ctx.moveTo(pl, y); ctx.lineTo(W - pr, y); ctx.stroke();
    ctx.fillStyle = C.muted; ctx.font = '9px monospace'; ctx.textAlign = 'right';
    ctx.fillText(Math.round(maxV * f), pl - 2, y + 3);
  });

  arr.forEach((val, i) => {
    const bH = Math.max(4, (Math.abs(val) / maxV) * aH);
    const x = pl + i * bW;
    const y = pt + aH - bH;
    let col = C.def;
    if (hl.sorted?.includes(i)) col = C.sorted;
    else if (hl.swapping?.includes(i)) col = C.swap;
    else if (hl.comparing?.includes(i)) col = C.compare;
    else if (hl.pivot === i) col = C.pivot;
    else if (hl.found === i) col = C.found;
    else if (hl.notFound?.includes(i)) col = C.notFound;
    else if (hl.current?.includes ? hl.current.includes(i) : hl.current === i) col = C.current;
    else if (hl.low === i) col = C.low;
    else if (hl.high === i) col = C.high;
    else if (hl.mid === i) col = C.mid;
    else if (hl.bucket?.includes(i)) col = C.bucket;
    else if (hl.dim?.includes(i)) col = '#374151';

    const g = ctx.createLinearGradient(x, y, x, y + bH);
    g.addColorStop(0, col); g.addColorStop(1, col + '99');
    ctx.fillStyle = g;
    const gap = Math.max(1, bW * 0.07);
    if (ctx.roundRect) {
      ctx.beginPath(); ctx.roundRect(x + gap, y, bW - gap * 2, bH, [3, 3, 0, 0]); ctx.fill();
    } else {
      ctx.fillRect(x + gap, y, bW - gap * 2, bH);
    }

    // glow
    if ([C.compare, C.swap, C.found, C.pivot].includes(col)) {
      ctx.shadowColor = col; ctx.shadowBlur = 8;
      ctx.fillStyle = col + '55';
      if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(x + gap, y, bW - gap * 2, bH, [3, 3, 0, 0]); ctx.fill(); }
      ctx.shadowBlur = 0;
    }

    const fs = Math.min(13, Math.max(8, bW * 0.45));
    if (bW > 16) {
      ctx.fillStyle = C.text; ctx.font = `bold ${fs}px monospace`; ctx.textAlign = 'center';
      ctx.fillText(val, x + bW / 2, y - 5);
    }
    ctx.fillStyle = C.muted; ctx.font = `${Math.min(10, bW * 0.35)}px monospace`; ctx.textAlign = 'center';
    ctx.fillText(i, x + bW / 2, H - pb + 14);
  });

  // pointers
  const drawPtr = (idx, label, col) => {
    if (idx === undefined || idx === null) return;
    const x = pl + idx * bW + bW / 2;
    ctx.fillStyle = col; ctx.font = 'bold 10px monospace'; ctx.textAlign = 'center';
    ctx.fillText('▲', x, H - pb + 28);
    ctx.fillText(label, x, H - pb + 38);
  };
  if (hl.lowPtr !== undefined) drawPtr(hl.lowPtr, 'L', C.low);
  if (hl.highPtr !== undefined) drawPtr(hl.highPtr, 'H', C.high);
  if (hl.midPtr !== undefined) drawPtr(hl.midPtr, 'M', C.mid);
}

// -------------------------------------------------------
// Tree drawing utilities
// -------------------------------------------------------
function calcTreeLayout(node, depth = 0, counter = { n: 0 }) {
  if (!node) return null;
  const result = {
    val: node.val, id: node.id,
    left: calcTreeLayout(node.left, depth + 1, counter),
    right: calcTreeLayout(node.right, depth + 1, counter),
    depth
  };
  result.index = counter.n++;
  return result;
}

function assignXY(node, minX, maxX, depth, levelH) {
  if (!node) return;
  node.x = (minX + maxX) / 2;
  node.y = 50 + depth * levelH;
  assignXY(node.left, minX, node.x, depth + 1, levelH);
  assignXY(node.right, node.x, maxX, depth + 1, levelH);
}

function drawTree(ctx, root, hl = {}) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  if (!root) return;

  const depth = getDepth(root);
  const levelH = Math.min(80, (H - 60) / Math.max(depth, 1));
  assignXY(root, 20, W - 20, 0, levelH);

  function drawEdges(node) {
    if (!node) return;
    if (node.left) {
      ctx.beginPath(); ctx.moveTo(node.x, node.y);
      ctx.lineTo(node.left.x, node.left.y);
      ctx.strokeStyle = '#374151'; ctx.lineWidth = 1.5; ctx.stroke();
      drawEdges(node.left);
    }
    if (node.right) {
      ctx.beginPath(); ctx.moveTo(node.x, node.y);
      ctx.lineTo(node.right.x, node.right.y);
      ctx.strokeStyle = '#374151'; ctx.lineWidth = 1.5; ctx.stroke();
      drawEdges(node.right);
    }
  }
  drawEdges(root);

  function drawNodes(node) {
    if (!node) return;
    let bg = '#1e293b', border = '#4b5563', textCol = C.text;
    if (hl.found === node.val) { bg = '#064e3b'; border = C.found; }
    else if (hl.notFound === node.val) { bg = '#7f1d1d'; border = C.notFound; }
    else if (hl.current === node.val) { bg = '#1e1b4b'; border = C.compare; }
    else if (hl.path?.includes(node.val)) { bg = '#0c1445'; border = '#3b82f6'; }

    const r = 22;
    ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = border; ctx.lineWidth = 2; ctx.stroke();

    if (border !== '#4b5563') {
      ctx.shadowColor = border; ctx.shadowBlur = 12;
      ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      ctx.strokeStyle = border; ctx.stroke(); ctx.shadowBlur = 0;
    }

    ctx.fillStyle = textCol; ctx.font = 'bold 13px monospace';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(node.val, node.x, node.y);
    ctx.textBaseline = 'alphabetic';

    drawNodes(node.left); drawNodes(node.right);
  }
  drawNodes(root);
}

function getDepth(node) {
  if (!node) return 0;
  return 1 + Math.max(getDepth(node.left), getDepth(node.right));
}

function insertBST(root, val, id) {
  if (!root) return { val, id, left: null, right: null };
  if (val < root.val) return { ...root, left: insertBST(root.left, val, id) };
  if (val > root.val) return { ...root, right: insertBST(root.right, val, id) };
  return root;
}

// -------------------------------------------------------
// Hash table drawing
// -------------------------------------------------------
function drawHashTable(ctx, table, size, hl = {}) {
  const W = ctx.canvas.width, H = ctx.canvas.height;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);

  const bH = Math.min(40, (H - 40) / size);
  const labelW = 50;
  const maxChain = Math.max(...table.map(b => b.length), 1);
  const cellW = Math.min(60, (W - labelW - 20) / Math.max(maxChain + 1, 2));

  ctx.font = '11px monospace';
  for (let i = 0; i < size; i++) {
    const y = 20 + i * bH;
    let bucketCol = hl.bucket === i ? '#1e1b4b' : C.bg3;
    ctx.fillStyle = bucketCol;
    ctx.fillRect(labelW, y, cellW, bH - 3);
    ctx.strokeStyle = hl.bucket === i ? C.compare : '#374151';
    ctx.lineWidth = 1; ctx.strokeRect(labelW, y, cellW, bH - 3);

    ctx.fillStyle = C.muted; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    ctx.fillText(`[${i}]`, labelW - 6, y + bH / 2 - 1.5);

    table[i].forEach((item, j) => {
      const cellX = labelW + j * (cellW + 4);
      let cc = C.def;
      if (hl.found === item) cc = C.found;
      else if (hl.active === item) cc = C.compare;

      ctx.fillStyle = cc + '33'; ctx.fillRect(cellX, y, cellW, bH - 3);
      ctx.strokeStyle = cc; ctx.lineWidth = 1.5; ctx.strokeRect(cellX, y, cellW, bH - 3);

      if (j > 0) {
        ctx.fillStyle = C.muted; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillText('→', cellX - 2, y + bH / 2 - 1.5);
      }
      ctx.fillStyle = C.text; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(item, cellX + cellW / 2, y + bH / 2 - 1.5);
    });
  }
}

// -------------------------------------------------------
// Visualizer controller
// -------------------------------------------------------
class Visualizer {
  constructor(canvasId, stepDescId, stepNumId, statsId) {
    this.canvas = document.getElementById(canvasId);
    this.ctx = this.canvas.getContext('2d');
    this.stepDescEl = document.getElementById(stepDescId);
    this.stepNumEl = stepNumId ? document.getElementById(stepNumId) : null;
    this.statsEl = statsId ? document.getElementById(statsId) : null;
    this.steps = [];
    this.idx = 0;
    this.timer = null;
    this.speed = 600;
    this.drawFn = null;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = this.canvas.parentElement.clientWidth;
    this.canvas.width = Math.min(w, 1200);
    this.canvas.height = Math.min(300, Math.max(200, w * 0.35));
    if (this.steps.length) this.draw(this.idx);
  }

  setSteps(steps) {
    this.steps = steps;
    this.idx = 0;
    this.stop();
    this.draw(0);
    this.updateStepNum();
  }

  draw(i) {
    if (!this.drawFn || !this.steps[i]) return;
    this.drawFn(this.ctx, this.steps[i]);
    if (this.stepDescEl && this.steps[i].desc) {
      this.stepDescEl.innerHTML = `
        <div class="step-title">Passo ${i + 1}</div>
        <div class="step-desc">${this.steps[i].desc}</div>
        ${this.steps[i].detail ? `<div class="step-detail">${this.steps[i].detail}</div>` : ''}
      `;
    }
    if (this.statsEl && this.steps[i].stats) {
      this.statsEl.innerHTML = this.steps[i].stats.map(s =>
        `<div class="stat-item"><span class="stat-label">${s.label}:</span><span class="stat-value">${s.val}</span></div>`
      ).join('');
    }
  }

  updateStepNum() {
    if (this.stepNumEl)
      this.stepNumEl.innerHTML = `Passo <span>${this.idx + 1}</span> de <span>${this.steps.length}</span>`;
  }

  play() {
    if (this.timer) return;
    const tick = () => {
      if (this.idx >= this.steps.length - 1) { this.stop(); return; }
      this.idx++;
      this.draw(this.idx);
      this.updateStepNum();
      this.timer = setTimeout(tick, this.speed);
    };
    tick();
  }

  stop() { clearTimeout(this.timer); this.timer = null; }

  pause() { this.stop(); }

  forward() {
    this.stop();
    if (this.idx < this.steps.length - 1) {
      this.idx++; this.draw(this.idx); this.updateStepNum();
    }
  }

  backward() {
    this.stop();
    if (this.idx > 0) { this.idx--; this.draw(this.idx); this.updateStepNum(); }
  }

  reset() {
    this.stop(); this.idx = 0; this.draw(0); this.updateStepNum();
  }

  setSpeed(ms) { this.speed = ms; }
}

// -------------------------------------------------------
// Setup standard controls
// -------------------------------------------------------
function setupControls(vis, opts = {}) {
  const get = id => document.getElementById(id);
  const pb = get('btn-play'), ps = get('btn-pause'), rs = get('btn-reset');
  const fw = get('btn-fwd'), bk = get('btn-bk');
  const sp = get('speed-range');

  let playing = false;

  function setPlaying(v) {
    playing = v;
    if (pb) pb.innerHTML = v ? '⏸ Pausar' : '▶ Executar';
    if (pb) pb.className = v ? 'btn btn-danger' : 'btn btn-primary';
  }

  if (pb) pb.onclick = () => {
    if (playing) { vis.pause(); setPlaying(false); }
    else { vis.play(); setPlaying(true); }
  };
  if (ps) ps.onclick = () => { vis.pause(); setPlaying(false); };
  if (rs) rs.onclick = () => { vis.reset(); setPlaying(false); };
  if (fw) fw.onclick = () => { vis.forward(); setPlaying(false); };
  if (bk) bk.onclick = () => { vis.backward(); setPlaying(false); };
  if (sp) sp.oninput = () => {
    vis.setSpeed(2000 - sp.value);
  };

  // mark done
  const origPlay = vis.play.bind(vis);
  vis.play = function () {
    setPlaying(true); origPlay();
    const checkDone = setInterval(() => {
      if (vis.idx >= vis.steps.length - 1) { setPlaying(false); clearInterval(checkDone); }
    }, 100);
  };
}

// random array helper
function randomArray(n, min, max) {
  return Array.from({ length: n }, () => Math.floor(Math.random() * (max - min + 1)) + min);
}

function parseArray(str) {
  return str.split(',').map(s => parseInt(s.trim())).filter(n => !isNaN(n));
}
