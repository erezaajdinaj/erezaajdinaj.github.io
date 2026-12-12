/* Flight-system schema explorer — graph is generated from the parsed migrations in PORTFOLIO_DATA.schema */
(function () {
  'use strict';
  const { $ } = UI;
  const NS = 'http://www.w3.org/2000/svg';
  const SC = PORTFOLIO_DATA.schema;
  const GROUPS = [
    ['Geography', ['vendet', 'qytetet', 'aeroportet', 'terminalet', 'gejtat']],
    ['Fleet', ['llojet_avioneve', 'kompanite_ajrore', 'avionet', 'mirembajtja_avioneve']],
    ['Operations', ['linjat', 'oraret', 'fluturimet', 'bordet_checkin', 'caktimi_bordeve']],
    ['Sales', ['rezervimet', 'biletat', 'pagesat', 'njoftimet', 'artikujt_humbur']],
    ['People', ['perdoruesit', 'stafi', 'roli_stafit', 'pasagjerit', 'ekuipazhi_fluturimit']]
  ];
  const W = 146, H = 32, pos = {};
  const svg = $('#schemaSvg');
  function el(n, a, p, t) { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t) e.textContent = t; p && p.appendChild(e); return e; }
  GROUPS.forEach(([g, ts], gi) => ts.forEach((t, r) => { pos[t] = { x: 12 + gi * 178, y: 66 + r * 96, g }; }));
  const edgeLayer = el('g', {}, svg), nodeLayer = el('g', {}, svg);
  GROUPS.forEach(([g], gi) => el('text', { class: 'glabel', x: 12 + gi * 178, y: 34 }, svg, g));
  const edges = SC.edges.map(([a, b, col]) => {
    const A = pos[a], B = pos[b]; let d;
    if (A.x === B.x) { const x = A.x - 4, y1 = A.y + H / 2, y2 = B.y + H / 2; d = 'M' + A.x + ',' + y1 + ' C' + (x - 52) + ',' + y1 + ' ' + (x - 52) + ',' + y2 + ' ' + B.x + ',' + y2; }
    else { const right = B.x > A.x, x1 = A.x + (right ? W : 0), x2 = B.x + (right ? 0 : W), y1 = A.y + H / 2, y2 = B.y + H / 2, m = (x2 - x1) / 2; d = 'M' + x1 + ',' + y1 + ' C' + (x1 + m) + ',' + y1 + ' ' + (x2 - m) + ',' + y2 + ' ' + x2 + ',' + y2; }
    return { a, b, col, p: el('path', { class: 'gedge', d }, edgeLayer) };
  });
  const nodes = {};
  Object.keys(pos).forEach(t => {
    const p = pos[t];
    const g = el('g', { class: 'gnode', tabindex: 0, role: 'button', 'aria-label': 'Table ' + t, transform: 'translate(' + p.x + ',' + p.y + ')' }, nodeLayer);
    el('rect', { width: W, height: H, rx: 9 }, g); el('text', { x: 10, y: 20 }, g, t.length > 21 ? t.slice(0, 20) + '…' : t);
    g.addEventListener('mouseenter', () => select(t)); g.addEventListener('focus', () => select(t)); g.addEventListener('click', () => select(t));
    g.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); select(t); } });
    nodes[t] = g;
  });
  const chip = (t) => { const b = document.createElement('button'); b.className = 'chip'; b.type = 'button'; b.textContent = t; b.addEventListener('click', () => select(t)); return b; };
  function select(t) {
    const refs = [...new Set(SC.edges.filter(e => e[0] === t).map(e => e[1]))], by = [...new Set(SC.edges.filter(e => e[1] === t).map(e => e[0]))];
    const nb = new Set([t, ...refs, ...by]);
    Object.keys(nodes).forEach(n => { nodes[n].classList.toggle('sel', n === t); nodes[n].classList.toggle('nb', n !== t && nb.has(n)); nodes[n].classList.toggle('dim', !nb.has(n)); });
    edges.forEach(e => { const on = e.a === t || e.b === t; e.p.classList.toggle('on', on); e.p.classList.toggle('dim', !on); });
    $('#scName').textContent = t;
    const fill = (id, arr) => { const b = $(id); b.innerHTML = ''; if (!arr.length) { b.innerHTML = '<span class="muted" style="font-size:12.5px">none</span>'; return; } arr.forEach(x => b.appendChild(chip(x))); };
    fill('#scRefs', refs); fill('#scBy', by);
    const fks = new Set(SC.edges.filter(e => e[0] === t).map(e => e[2]));
    const cols = SC.tables[t]; $('#scCount').textContent = '(' + cols.length + ')';
    $('#scCols').innerHTML = cols.map(c => '<span' + (fks.has(c) ? ' class="fk"' : '') + '>' + c + '</span>').join('');
  }
  select('fluturimet');
})();
