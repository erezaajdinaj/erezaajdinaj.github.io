/* Protein-folding explorations: live solver, benchmark bars, convergence, v1→v2, real folds */
(function () {
  'use strict';
  const { $, $$ } = UI;
  const R = PORTFOLIO_DATA.results, FOLDS = PORTFOLIO_DATA.folds;
  const NS = 'http://www.w3.org/2000/svg';
  const LABEL = { Hill_Climbing: 'Hill Climbing', SA_v1: 'SA v1', SA_v2: 'SA v2', GA_v1: 'GA v1', GA_v2: 'GA v2', Beam_v1: 'Beam v1', Beam_v2: 'Beam v2', Hybrid_Beam_SA: 'Beam→SA hybrid', REMC_Numba: 'REMC (Numba)' };
  const COLOR = { Hill_Climbing: '#94a3b8', SA_v1: '#7a6aa8', SA_v2: '#c9bbff', GA_v1: '#8a6a86', GA_v2: '#f0abfc', Beam_v1: '#8b8a5a', Beam_v2: '#fcd34d', Hybrid_Beam_SA: '#5eead4', REMC_Numba: '#ffffff' };
  const SEQS = {
    '20_Benchmark': 'HPHPPHHPHPPHPHHPPHPH', '24_Benchmark': 'HHPPHPPHPPHPPHPPHPPHPPHH',
    '36_Benchmark': 'PPPHHPPHHPPPPPHHHHHHHPPHHPPPPHHPPHPP', '48_Benchmark': 'PPHPPHHPPHHPPPPPHHHHHHHHHHPPPPPPHHPPHHPPHPPHHHHH',
    '64_Benchmark': 'HHHHHHHHHHHHPHPHPPHHPPHHPPHPPHHPPHHPPHPPHHPPHHPPHPHPHHHHHHHHHHHH'
  };
  const BEST = R.best_known;


  /* ───────── live solver ───────── */
  const live = (function () {
    const sel = $('#liveSeq'), cv = $('#liveCanvas'), tr = $('#traceCanvas');
    ['20_Benchmark', '24_Benchmark', '36_Benchmark', '48_Benchmark'].forEach(k => {
      const o = document.createElement('option'); o.value = k; o.textContent = k.split('_')[0] + ' residues · best known ' + BEST[k]; sel.appendChild(o);
    });
    sel.value = '36_Benchmark';
    let ann = null, running = false, raf = 0, seed = 3, visible = false;
    const out = { s: $('#lStep'), T: $('#lT'), E: $('#lE'), B: $('#lBest') };
    function make() {
      const k = sel.value, hp = SEQS[k];
      ann = new HPSA.Annealer(hp, { seed: seed++, totalSteps: hp.length <= 24 ? 600000 : 1100000 });
      ann.key = k; ann.hp = hp; draw();
    }
    function resize() { Lattice.fit(cv); Lattice.fit(tr); draw(); }
    function drawTrace() {
      Lattice.fit(tr);
      const c = tr.getContext('2d'), W = tr.width, H = tr.height, p = 30 * (W / 900);
      c.clearRect(0, 0, W, H);
      const target = BEST[ann.key], lo = Math.min(target, ann.bestE) - 1, hi = 1;
      const X = s => p + (W - 2 * p) * s / ann.total, Y = e => H - p * .7 - (H - 1.7 * p) * (e - lo) / (hi - lo);
      c.strokeStyle = 'rgba(176,148,255,.12)'; c.lineWidth = 1; c.font = (11 * W / 900) + 'px "JetBrains Mono"'; c.fillStyle = '#80759d'; c.textAlign = 'right';
      for (let e = 0; e >= lo; e -= Math.max(1, Math.round((hi - lo) / 5))) { c.beginPath(); c.moveTo(p, Y(e)); c.lineTo(W - p, Y(e)); c.stroke(); c.fillText(e, p - 6, Y(e) + 4); }
      c.setLineDash([6 * W / 900, 5 * W / 900]); c.strokeStyle = 'rgba(242,200,121,.7)'; c.beginPath(); c.moveTo(p, Y(target)); c.lineTo(W - p, Y(target)); c.stroke(); c.setLineDash([]);
      c.textAlign = 'left'; c.fillStyle = 'rgba(242,200,121,.9)'; c.fillText('best known ' + target, p + 6, Y(target) - 6);
      const h = ann.history.filter(x => x.length === 3);
      c.lineWidth = 1.3 * W / 900; c.strokeStyle = 'rgba(176,148,255,.5)'; c.beginPath();
      h.forEach((x, i) => { const px = X(x[0]), py = Y(x[2]); i ? c.lineTo(px, py) : c.moveTo(px, py); }); c.stroke();
      c.lineWidth = 2.4 * W / 900; c.strokeStyle = '#fff'; c.shadowColor = '#a78bfa'; c.shadowBlur = 10; c.beginPath();
      const hb = ann.history; hb.forEach((x, i) => { const px = X(x[0]), py = Y(x[1]); i ? c.lineTo(px, py) : c.moveTo(px, py); });
      c.lineTo(X(ann.step), Y(ann.bestE)); c.stroke(); c.shadowBlur = 0;
      c.fillStyle = '#80759d'; c.textAlign = 'center'; c.fillText('simulated-annealing steps →', W / 2, H - 4);
    }
    function draw() {
      Lattice.fit(cv);
      Lattice.draw(cv, ann.hp, ann.done ? ann.best : ann.coords);
      out.s.textContent = ann.step.toLocaleString('en-US');
      out.T.textContent = ann.done ? 'done' : ann.temperature.toFixed(2);
      out.E.textContent = ann.done ? ann.bestE : ann.e;
      out.B.textContent = ann.bestE + ' / ' + BEST[ann.key];
      drawTrace();
    }
    function loop() {
      raf = 0;
      if (!running || !visible) return;
      const t0 = performance.now();
      while (performance.now() - t0 < 10 && !ann.done) ann.run(1200);
      draw();
      if (ann.done) { running = false; $('#liveRun').textContent = 'Run again'; return; }
      raf = requestAnimationFrame(loop);
    }
    function start() { if (ann.done) make(); running = true; $('#liveRun').textContent = 'Run'; if (!raf) raf = requestAnimationFrame(loop); }
    $('#liveRun').addEventListener('click', start);
    $('#livePause').addEventListener('click', () => { running = false; });
    $('#liveReset').addEventListener('click', () => { make(); start(); });
    sel.addEventListener('change', () => { make(); start(); });
    window.addEventListener('resize', () => { if (visible) draw(); });
    make();
    UI.onVisible($('#p-live'), v => { visible = v && !$('#p-live').hidden; if (visible && !UI.reduce && ann.step === 0) start(); else if (visible) { draw(); if (running) loop(); } else running = running && false; });
    return { resize: () => { visible = true; draw(); } };
  })();

  /* ───────── benchmark bars ───────── */
  let set = 'small', metric = 'gap';
  function seg(ids, onpick) { ids.forEach(id => $('#' + id).addEventListener('click', () => { ids.forEach(j => $('#' + j).setAttribute('aria-pressed', j === id)); onpick(id); })); }
  seg(['setSmall', 'setLarge'], id => { set = id === 'setSmall' ? 'small' : 'large'; drawGap(); });
  seg(['mGap', 'mHits'], id => { metric = id === 'mGap' ? 'gap' : 'hits'; drawGap(); });
  function drawGap() {
    const S = set === 'small' ? R.summary_small : R.summary_large;
    const rows = Object.entries(S).map(([a, v]) => ({ a, ...v }));
    rows.sort((x, y) => metric === 'gap' ? x.gap - y.gap : y.hits - x.hits || x.gap - y.gap);
    const maxGap = Math.max(...rows.map(r => r.gap), 1);
    const box = $('#gapBars'); box.innerHTML = '';
    rows.forEach((r, i) => {
      const pct = metric === 'gap' ? Math.max(r.gap / maxGap, 0.012) * 100 : (r.hits / r.runs) * 100;
      const d = document.createElement('div');
      d.className = 'bar' + (i === 0 ? ' top' : '') + (/_v1$|Hill/.test(r.a) ? ' v1' : '');
      d.innerHTML = '<span class="nm">' + LABEL[r.a] + '</span><span class="tr"><span class="fl"></span></span><span class="vl">' +
        (metric === 'gap' ? r.gap.toFixed(2) + ' <i>gap</i>' : r.hits + '<i> / ' + r.runs + '</i>') + '</span>';
      box.appendChild(d);
      requestAnimationFrame(() => requestAnimationFrame(() => { d.querySelector('.fl').style.width = pct + '%'; }));
    });
    const top = rows[0];
    $('#gapCap').innerHTML = set === 'small'
      ? '<b>' + LABEL[top.a] + '</b> leads the short chains. Among the pure-Python solvers, SA v2 (' + S.SA_v2.gap.toFixed(2) + ' mean gap, ' + S.SA_v2.hits + ' of 25 optimum hits) is the strongest; the first-generation Hill Climbing, GA v1 and SA v1 sit at the bottom.'
      : '<b>REMC</b> reaches ' + S.REMC_Numba.pct.toFixed(1) + '% of the literature optimum on average on the 60–100 residue chains; the best pure-Python solvers, Beam v2 and the hybrid, reach about ' + S.Beam_v2.pct.toFixed(0) + '%. Part of REMC\'s lead is raw speed from Numba (322× more moves per run).';
  }

  /* ───────── convergence ───────── */
  const cs = $('#convSeq'); Object.keys(R.conv).filter(k => BEST[k] !== undefined).forEach(k => { const o = document.createElement('option'); o.value = k; o.textContent = k.split('_')[0] + ' residues · budget ' + (parseInt(k) >= 60 || /^100/.test(k) ? '60 s' : '20 s'); cs.appendChild(o); });
  cs.value = '50_Benchmark'; cs.addEventListener('change', () => { buildLegend(); drawConv(); });
  const on = new Set(['SA_v2', 'GA_v2', 'Beam_v2', 'Hybrid_Beam_SA', 'REMC_Numba', 'Hill_Climbing']);
  function buildLegend() {
    const lg = $('#convLegend'); lg.innerHTML = '';
    Object.keys(R.conv[cs.value]).filter(k => k !== 't').forEach(a => {
      const l = document.createElement('label'); l.innerHTML = '<input type="checkbox"' + (on.has(a) ? ' checked' : '') + '><i style="background:' + COLOR[a] + '"></i>' + LABEL[a];
      l.querySelector('input').addEventListener('change', e => { e.target.checked ? on.add(a) : on.delete(a); drawConv(); });
      lg.appendChild(l);
    });
  }
  function el(n, at, parent) { const e = document.createElementNS(NS, n); for (const k in at) e.setAttribute(k, at[k]); parent && parent.appendChild(e); return e; }
  function drawConv() {
    const svg = $('#convSvg'); svg.innerHTML = '';
    const d = R.conv[cs.value], t = d.t, W = 760, H = 380, L = 44, Rr = 16, T = 14, B = 34;
    const algs = Object.keys(d).filter(k => k !== 't' && on.has(k));
    let lo = BEST[cs.value], hi = 0;
    algs.forEach(a => d[a].forEach(v => { if (v !== null) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }));
    lo = Math.floor(lo - 1);
    const x0 = Math.log10(t[0]), x1 = Math.log10(t[t.length - 1]);
    const X = s => L + (W - L - Rr) * (Math.log10(s) - x0) / (x1 - x0), Y = e => T + (H - T - B) * (e - hi) / (lo - hi);
    const step = Math.max(1, Math.round((hi - lo) / 6));
    for (let e = 0; e >= lo; e -= step) { el('line', { x1: L, x2: W - Rr, y1: Y(e), y2: Y(e), stroke: 'rgba(176,148,255,.12)' }, svg); const tx = el('text', { x: L - 8, y: Y(e) + 4, 'text-anchor': 'end' }, svg); tx.textContent = e; }
    [0.01, 0.1, 1, 10, t[t.length - 1]].forEach(s => { el('line', { x1: X(s), x2: X(s), y1: T, y2: H - B, stroke: 'rgba(176,148,255,.08)' }, svg); const tx = el('text', { x: X(s), y: H - B + 18, 'text-anchor': 'middle' }, svg); tx.textContent = s + ' s'; });
    el('line', { x1: L, x2: W - Rr, y1: Y(BEST[cs.value]), y2: Y(BEST[cs.value]), stroke: '#f2c879', 'stroke-dasharray': '6 5', 'stroke-width': 1.3 }, svg);
    const bt = el('text', { x: W - Rr - 4, y: Y(BEST[cs.value]) - 6, 'text-anchor': 'end', style: 'fill:#f2c879' }, svg); bt.textContent = 'best known ' + BEST[cs.value];
    algs.forEach(a => {
      let p = ''; d[a].forEach((v, i) => { if (v === null) return; p += (p ? 'L' : 'M') + X(t[i]).toFixed(1) + ',' + Y(v).toFixed(1); });
      const top = a === 'REMC_Numba';
      el('path', { d: p, fill: 'none', stroke: COLOR[a], 'stroke-width': top ? 2.8 : 1.8, 'stroke-linejoin': 'round', opacity: top ? 1 : .88, style: top ? 'filter:drop-shadow(0 0 5px #a78bfa)' : '' }, svg);
    });
    const yl = el('text', { x: 12, y: (H - B) / 2, transform: 'rotate(-90 12 ' + ((H - B) / 2) + ')', 'text-anchor': 'middle' }, svg); yl.textContent = 'mean best energy';
  }
  buildLegend();

  /* ───────── v1 → v2 ───────── */
  function drawPairs() {
    const S = R.summary_small;
    const defs = [
      ['SA', 'SA_v1', 'SA_v2', 'Pull moves replace letter edits; five reheating cooling cycles.'],
      ['GA', 'GA_v1', 'GA_v2', 'Relative encoding, duplicate elimination, random immigrants, higher mutation.'],
      ['Beam', 'Beam_v1', 'Beam_v2', 'Incremental state, dead-end pruning, symmetry breaking, width doubling.']
    ];
    const max = Math.max(...defs.flatMap(d => [S[d[1]].gap, S[d[2]].gap]));
    const box = $('#pairs'); box.innerHTML = '';
    defs.forEach(([n, a, b, what]) => {
      const row = document.createElement('div'); row.className = 'pair';
      const drop = Math.round((1 - S[b].gap / S[a].gap) * 100);
      row.innerHTML = '<h5>' + n + '</h5><div class="row"><div class="bars">' +
        '<div class="bar v1"><span class="nm">v1</span><span class="tr"><span class="fl" style="width:' + (S[a].gap / max * 100) + '%"></span></span><span class="vl">' + S[a].gap.toFixed(2) + ' <i>gap</i></span></div>' +
        '<div class="bar top"><span class="nm">v2</span><span class="tr"><span class="fl" style="width:' + (S[b].gap / max * 100) + '%"></span></span><span class="vl">' + S[b].gap.toFixed(2) + ' <i>gap</i></span></div></div>' +
        '<div class="what">' + what + ' <span class="arrow-delta">gap −' + drop + '%</span> · optimum hits ' + S[a].hits + ' → ' + S[b].hits + ' of 25</div></div>';
      box.appendChild(row);
    });
  }

  /* ───────── real folds ───────── */
  let fseq = '36_Benchmark', falg = 'REMC_Numba';
  seg(['f36', 'f64'], id => { fseq = id === 'f36' ? '36_Benchmark' : '64_Benchmark'; falg = null; drawFold(); });
  function drawFold() {
    const list = FOLDS.filter(f => f.seq === fseq);
    if (!falg || !list.find(f => f.alg === falg)) falg = (list.slice().sort((a, b) => a.energy - b.energy)[0]).alg;
    const box = $('#algolist'); box.innerHTML = '';
    list.forEach(f => {
      const b = document.createElement('button'); b.className = 'algobtn'; b.setAttribute('aria-pressed', f.alg === falg);
      b.innerHTML = '<span>' + LABEL[f.alg] + '</span><b>E = ' + f.energy + '</b>';
      b.addEventListener('click', () => { falg = f.alg; drawFold(); });
      box.appendChild(b);
    });
    const f = list.find(x => x.alg === falg);
    const cv = $('#foldCanvas'); Lattice.fit(cv);
    Lattice.draw(cv, f.hp, Lattice.coordsFromMoves(f.moves));
    $('#hpstr').innerHTML = f.hp.split('').map(c => c === 'H' ? '<span class="H">H</span>' : c).join('') + '<br>' + LABEL[f.alg] + ' · seed 1 · ' + f.time_limit + ' s · energy ' + f.energy + ' (best known ' + BEST[fseq] + ')';
  }
  window.addEventListener('resize', () => { if (!$('#p-folds').hidden) drawFold(); if (!$('#p-conv').hidden) drawConv(); });
  drawGap();
  UI.tabs($('#proteinDemo'), id => { if (id === 'p-conv') drawConv(); if (id === 'p-gap') drawGap(); if (id === 'p-v2') drawPairs(); if (id === 'p-folds') drawFold(); if (id === 'p-live') { live.resize(); } });
})();
