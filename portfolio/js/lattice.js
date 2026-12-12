/* Canvas renderer for HP lattice folds */
(function (root) {
  'use strict';
  const DIRS = { R: [1, 0], L: [-1, 0], U: [0, 1], D: [0, -1] };
  function coordsFromMoves(moves) {
    const c = [[0, 0]];
    for (const m of moves) { const d = DIRS[m]; const l = c[c.length - 1]; c.push([l[0] + d[0], l[1] + d[1]]); }
    return c;
  }
  function fit(canvas) {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const r = canvas.getBoundingClientRect();
    if (r.width < 2) return false;
    const w = Math.round(r.width * dpr), h = Math.round(r.height * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    return true;
  }
  function draw(canvas, hp, coords, opts) {
    opts = opts || {};
    const ctx = canvas.getContext('2d');
    const W = canvas.width, H = canvas.height;
    ctx.clearRect(0, 0, W, H);
    if (!coords || !coords.length) return;
    let minx = 1e9, maxx = -1e9, miny = 1e9, maxy = -1e9;
    for (const [x, y] of coords) { minx = Math.min(minx, x); maxx = Math.max(maxx, x); miny = Math.min(miny, y); maxy = Math.max(maxy, y); }
    const pad = Math.min(W, H) * 0.09;
    const spanx = Math.max(maxx - minx, 1), spany = Math.max(maxy - miny, 1);
    const cell = Math.min((W - 2 * pad) / spanx, (H - 2 * pad) / spany, Math.min(W, H) / 7);
    const ox = (W - spanx * cell) / 2 - minx * cell, oy = (H - spany * cell) / 2 + maxy * cell;
    const P = ([x, y]) => [ox + x * cell, oy - y * cell];
    const rad = Math.max(5, cell * 0.27);
    // faint lattice
    if (opts.grid !== false) {
      ctx.strokeStyle = 'rgba(176,148,255,.07)'; ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = Math.floor(minx) - 1; x <= maxx + 1; x++) { const [px] = P([x, 0]); ctx.moveTo(px, 0); ctx.lineTo(px, H); }
      for (let y = Math.floor(miny) - 1; y <= maxy + 1; y++) { const [, py] = P([0, y]); ctx.moveTo(0, py); ctx.lineTo(W, py); }
      ctx.stroke();
    }
    // contacts
    const cons = root.HPSA.contacts(hp, coords);
    ctx.save();
    ctx.setLineDash([cell * 0.12, cell * 0.1]); ctx.lineWidth = Math.max(2, rad * 0.28);
    ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.shadowColor = '#a78bfa'; ctx.shadowBlur = 14;
    ctx.beginPath();
    for (const [i, j] of cons) { const a = P(coords[i]), b = P(coords[j]); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); }
    ctx.stroke(); ctx.restore();
    // bonds
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(3, rad * 0.55); ctx.strokeStyle = 'rgba(160,135,235,.55)';
    ctx.beginPath();
    coords.forEach((c, i) => { const p = P(c); i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); });
    ctx.stroke();
    // residues
    coords.forEach((c, i) => {
      const [px, py] = P(c);
      if (hp[i] === 'H') {
        const g = ctx.createRadialGradient(px - rad * .3, py - rad * .3, rad * .1, px, py, rad);
        g.addColorStop(0, '#c9bbff'); g.addColorStop(1, '#7c4dff');
        ctx.shadowColor = 'rgba(139,92,246,.9)'; ctx.shadowBlur = rad * 1.1;
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, rad, 0, 6.2832); ctx.fill();
        ctx.shadowBlur = 0;
      } else {
        ctx.fillStyle = '#0d0818'; ctx.strokeStyle = '#b9a8f5'; ctx.lineWidth = Math.max(1.5, rad * 0.2);
        ctx.beginPath(); ctx.arc(px, py, rad * 0.86, 0, 6.2832); ctx.fill(); ctx.stroke();
      }
      if (i === 0 || i === coords.length - 1) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = Math.max(1.5, rad * .16);
        ctx.beginPath(); ctx.arc(px, py, rad * 1.28, 0, 6.2832); ctx.stroke();
        ctx.fillStyle = i === 0 ? '#fff' : '#1a1130'; ctx.font = '600 ' + Math.max(9, rad * .8) + 'px "JetBrains Mono",monospace';
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.fillStyle = hp[i] === 'H' ? '#fff' : '#c9bbff';
        ctx.fillText(i === 0 ? 'N' : 'C', px, py + .5);
      }
    });
  }
  root.Lattice = { draw, fit, coordsFromMoves };
})(window);
