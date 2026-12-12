/* Browser port of the 2D HP-model simulated annealing from the repository
   (simulated_annealing.py: pull / pivot / end moves, 5 cooling cycles, T 1.5 -> 0.15).
   Step-based schedule instead of wall-clock so the demo is deterministic per seed. */
(function (root) {
  'use strict';
  const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  const key = (x, y) => (x + 512) * 1024 + (y + 512);

  function mulberry32(a) {
    return function () {
      a |= 0; a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function makeRng(seed) {
    const r = mulberry32(seed);
    return {
      random: r,
      randint: (a, b) => a + Math.floor(r() * (b - a + 1)),
      choice: (arr) => arr[Math.floor(r() * arr.length)],
      shuffle: (arr) => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; }
    };
  }

  function energy(hp, coords) {
    const pos = new Map();
    coords.forEach((c, i) => pos.set(key(c[0], c[1]), i));
    let total = 0;
    for (let i = 0; i < coords.length; i++) {
      if (hp[i] !== 'H') continue;
      for (const [dx, dy] of DIRS) {
        const j = pos.get(key(coords[i][0] + dx, coords[i][1] + dy));
        if (j !== undefined && j > i + 1 && hp[j] === 'H') total--;
      }
    }
    return total;
  }

  function contacts(hp, coords) {
    const pos = new Map();
    coords.forEach((c, i) => pos.set(key(c[0], c[1]), i));
    const out = [];
    for (let i = 0; i < coords.length; i++) {
      if (hp[i] !== 'H') continue;
      for (const [dx, dy] of DIRS) {
        const j = pos.get(key(coords[i][0] + dx, coords[i][1] + dy));
        if (j !== undefined && j > i + 1 && hp[j] === 'H') out.push([i, j]);
      }
    }
    return out;
  }

  function randomValidCoords(n, rng) {
    for (let t = 0; t < 1000; t++) {
      const coords = [[0, 0]];
      const seen = new Set([key(0, 0)]);
      let stuck = false;
      for (let s = 0; s < n - 1; s++) {
        const [x, y] = coords[coords.length - 1];
        const opts = DIRS.map(([dx, dy]) => [x + dx, y + dy]).filter(([a, b]) => !seen.has(key(a, b)));
        if (!opts.length) { stuck = true; break; }
        const nx = rng.choice(opts);
        seen.add(key(nx[0], nx[1]));
        coords.push(nx);
      }
      if (!stuck) return coords;
    }
    return Array.from({ length: n }, (_, i) => [i, 0]);
  }

  function pullMove(coords, occ, rng) {
    const n = coords.length;
    if (n < 3) return null;
    const i = rng.randint(1, n - 2);
    const step = rng.random() < 0.5 ? 1 : -1;
    const [xi, yi] = coords[i];
    const [xn, yn] = coords[i + step];
    const dxb = xn - xi, dyb = yn - yi;
    const perp = rng.shuffle([[-dyb, dxb], [dyb, -dxb]]);
    for (const [px, py] of perp) {
      const L = [xn + px, yn + py];
      if (occ.has(key(L[0], L[1]))) continue;
      const C = [xi + px, yi + py];
      const prev = i - step;
      if (prev >= 0 && prev < n && coords[prev][0] === C[0] && coords[prev][1] === C[1]) {
        const nc = coords.slice(); nc[i] = L; return nc;
      }
      if (!occ.has(key(C[0], C[1]))) {
        const nc = coords.slice();
        nc[i] = L;
        let k = prev;
        let prevOld = [xi, yi];
        nc[k] = C;
        for (;;) {
          const kn = k - step;
          if (kn < 0 || kn >= n) break;
          if (Math.abs(nc[k][0] - nc[kn][0]) + Math.abs(nc[k][1] - nc[kn][1]) === 1) break;
          const oldK = coords[k];
          nc[kn] = prevOld;
          prevOld = oldK;
          k = kn;
        }
        return nc;
      }
    }
    return null;
  }

  function pivotMove(coords, rng) {
    const n = coords.length;
    if (n < 3) return null;
    const i = rng.randint(1, n - 2);
    const [px, py] = coords[i];
    const rot = rng.choice([1, 2, 3]);
    const nc = coords.slice();
    const head = i < Math.floor(n / 2);
    const idxs = head ? Array.from({ length: i }, (_, k) => k) : Array.from({ length: n - i - 1 }, (_, k) => i + 1 + k);
    const staticSet = new Set((head ? coords.slice(i) : coords.slice(0, i + 1)).map(c => key(c[0], c[1])));
    for (const k of idxs) {
      const dx = coords[k][0] - px, dy = coords[k][1] - py;
      let nx, ny;
      if (rot === 1) { nx = px - dy; ny = py + dx; }
      else if (rot === 2) { nx = px - dx; ny = py - dy; }
      else { nx = px + dy; ny = py - dx; }
      if (staticSet.has(key(nx, ny))) return null;
      nc[k] = [nx, ny];
    }
    return nc;
  }

  function endMove(coords, occ, rng) {
    if (coords.length < 2) return null;
    const first = rng.random() < 0.5;
    const [ax, ay] = first ? coords[1] : coords[coords.length - 2];
    const opts = DIRS.map(([dx, dy]) => [ax + dx, ay + dy]).filter(([a, b]) => !occ.has(key(a, b)));
    if (!opts.length) return null;
    const nc = coords.slice();
    nc[first ? 0 : coords.length - 1] = rng.choice(opts);
    return nc;
  }

  function proposeMove(coords, occ, rng) {
    const r = rng.random();
    if (r < 0.65) return pullMove(coords, occ, rng);
    if (r < 0.85) return pivotMove(coords, rng);
    return endMove(coords, occ, rng);
  }

  function isValid(coords) {
    return new Set(coords.map(c => key(c[0], c[1]))).size === coords.length;
  }

  class Annealer {
    constructor(hp, { seed = 1, totalSteps = 400000, cycles = 5, tStart = 1.5, tEnd = 0.15 } = {}) {
      this.hp = hp; this.rng = makeRng(seed);
      this.total = totalSteps; this.cycles = cycles; this.tStart = tStart; this.tEnd = tEnd;
      this.coords = randomValidCoords(hp.length, this.rng);
      this.occ = new Set(this.coords.map(c => key(c[0], c[1])));
      this.e = energy(hp, this.coords);
      this.best = this.coords.slice(); this.bestE = this.e;
      this.step = 0; this.accepted = 0; this.history = [[0, this.e]];
    }
    get done() { return this.step >= this.total; }
    get temperature() {
      const cl = this.total / this.cycles;
      const p = (this.step % cl) / cl;
      return this.tStart * Math.pow(this.tEnd / this.tStart, p);
    }
    run(nSteps) {
      const end = Math.min(this.total, this.step + nSteps);
      while (this.step < end) {
        const T = this.temperature;
        this.step++;
        const cand = proposeMove(this.coords, this.occ, this.rng);
        if (!cand) continue;
        const ce = energy(this.hp, cand);
        const d = ce - this.e;
        if (d <= 0 || this.rng.random() < Math.exp(-d / T)) {
          this.coords = cand; this.occ = new Set(cand.map(c => key(c[0], c[1]))); this.e = ce; this.accepted++;
          if (ce < this.bestE) { this.bestE = ce; this.best = cand.slice(); this.history.push([this.step, ce]); }
        }
        if ((this.step & 1023) === 0) this.history.push([this.step, this.bestE, this.e]);
      }
    }
  }

  root.HPSA = { energy, contacts, isValid, Annealer, randomValidCoords, makeRng };
})(typeof window !== 'undefined' ? window : globalThis);
