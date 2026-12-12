/* Navigation, reveal-on-scroll, shared tab helper and the hero's live folding animation */
(function () {
  'use strict';
  const $ = (s, r) => (r || document).querySelector(s);
  const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ── nav
  const nav = $('#nav'), burger = $('#burger');
  burger.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    burger.setAttribute('aria-expanded', open);
    burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });
  $$('#navlinks a').forEach(a => a.addEventListener('click', () => { nav.classList.remove('open'); burger.setAttribute('aria-expanded', 'false'); }));
  const links = $$('#navlinks a');
  const secs = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const spy = new IntersectionObserver(es => {
    es.forEach(e => { if (e.isIntersecting) links.forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id)); });
  }, { rootMargin: '-45% 0px -50% 0px' });
  secs.forEach(s => spy.observe(s));
  $('#yr').textContent = new Date().getFullYear();

  // ── reveal
  const rv = $$('.rv');
  if (reduce || !('IntersectionObserver' in window)) rv.forEach(e => e.classList.add('in'));
  else {
    const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px', threshold: 0.05 });
    rv.forEach(e => io.observe(e));
  }

  // ── tabs helper (ARIA tabs with arrow-key navigation)
  window.UI = {
    $, $$, reduce,
    tabs(root, onChange) {
      const tabs = $$('[role=tab]', root);
      function select(t, focus) {
        tabs.forEach(x => {
          const on = x === t;
          x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
          const p = document.getElementById(x.getAttribute('aria-controls'));
          if (p) p.hidden = !on;
        });
        if (focus) t.focus();
        onChange && onChange(t.getAttribute('aria-controls'));
      }
      tabs.forEach((t, i) => {
        t.addEventListener('click', () => select(t));
        t.addEventListener('keydown', e => {
          const k = e.key; let j = null;
          if (k === 'ArrowRight') j = (i + 1) % tabs.length; else if (k === 'ArrowLeft') j = (i - 1 + tabs.length) % tabs.length;
          if (j !== null) { e.preventDefault(); select(tabs[j], true); }
        });
      });
      select(tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0]);
    },
    onVisible(el, cb, rootMargin) {
      if (!('IntersectionObserver' in window)) { cb(true); return; }
      new IntersectionObserver(es => es.forEach(e => cb(e.isIntersecting)), { rootMargin: rootMargin || '0px' }).observe(el);
    }
  };

  // ── hero animation
  const D = window.PORTFOLIO_DATA;
  const HP36 = 'PPPHHPPHHPPPPPHHHHHHHPPHHPPPPHHPPHPP';
  const cv = $('#heroCanvas');
  const el = { step: $('#hStep'), T: $('#hT'), E: $('#hE'), B: $('#hBest') };
  let ann = null, seed = 11, hold = 0, vis = true, raf = 0;

  function staticFold() {
    const f = D.folds.find(x => x.seq === '36_Benchmark' && x.alg === 'REMC_Numba');
    if (!f) return;
    Lattice.fit(cv); Lattice.draw(cv, HP36, Lattice.coordsFromMoves(f.moves));
    el.step.textContent = '—'; el.T.textContent = '—'; el.E.textContent = f.energy; el.B.textContent = f.energy;
  }
  function fresh() { ann = new HPSA.Annealer(HP36, { seed: seed++, totalSteps: 1100000 }); hold = 0; }
  function frame() {
    raf = 0;
    if (!vis || document.hidden) return;
    Lattice.fit(cv);
    if (ann.done) {
      Lattice.draw(cv, HP36, ann.best);
      if (++hold > 150) fresh();
    } else {
      const t0 = performance.now();
      while (performance.now() - t0 < 9 && !ann.done) ann.run(1500);
      Lattice.draw(cv, HP36, ann.coords);
    }
    el.step.textContent = ann.step.toLocaleString('en-US');
    el.T.textContent = ann.done ? 'done' : ann.temperature.toFixed(2);
    el.E.textContent = ann.done ? ann.bestE : ann.e;
    el.B.textContent = ann.bestE;
    raf = requestAnimationFrame(frame);
  }
  function kick() { if (!raf && !reduce) raf = requestAnimationFrame(frame); }
  if (reduce) { staticFold(); window.addEventListener('resize', staticFold); }
  else {
    fresh();
    UI.onVisible(cv, v => { vis = v; if (v) kick(); });
    document.addEventListener('visibilitychange', kick);
  }
})();
