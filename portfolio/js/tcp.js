/* TCP server simulator — mirrors the rules in server.py (reply strings copied from the source) */
(function () {
  'use strict';
  const { $, $$ } = UI;
  const NS = 'http://www.w3.org/2000/svg';
  const MAX = 4, TIMEOUT = 300;
  const FILES = { 'hello.txt': 'Pershendetje', 'test.txt': 'hello si jeni' };
  let S;
  function reset() {
    S = { clock: 0, nextSock: 1, clients: [], sessions: {}, msgs: [], count: 0, files: Object.assign({}, FILES) };
    $('#tcpLog').innerHTML = '';
    log('i', 'TCP Server running on 0.0.0.0:5000 (simulated)');
    render();
  }
  function log(cls, txt) {
    const d = document.createElement('div'); d.className = cls; d.textContent = txt;
    const t = $('#tcpLog'); t.appendChild(d); t.scrollTop = t.scrollHeight;
  }
  const sockById = id => S.clients.find(c => c.sock === id);
  function saveStats() {
    return {
      active_count: S.clients.length,
      total_messages: S.count,
      connected_clients: S.clients.filter(c => c.id).map(c => ({ id: c.id, role: c.role, ip: '127.0.0.1' })),
      logs: S.msgs.slice(-15)
    };
  }
  function disconnect(c, why) {
    S.clients = S.clients.filter(x => x !== c);
    log('i', 'server: ' + (c.id || 'socket #' + c.sock) + ' disconnected' + (why ? ' (' + why + ')' : ''));
  }
  function connect(raw) {
    log('i', 'Tentim lidhjeje nga 127.0.0.1:' + (50000 + S.nextSock));
    if (S.clients.length >= MAX) { log('e', '← GABIM: Serveri plot.'); render(); return null; }
    const c = { sock: S.nextSock++, id: null, role: null, last: S.clock };
    S.clients.push(c);
    log('s', '← socket #' + c.sock + ': AUTH_REQUIRED');
    return c;
  }
  function recv(c, data) {
    c.last = S.clock;
    log('c', '→ ' + (c.id || 'socket #' + c.sock) + ': ' + data);
    if (!c.id) {
      if (data.indexOf(':') < 0) { log('e', '← GABIM: Formati ID:ROLI'); return; }
      const i = data.indexOf(':'); const cid = data.slice(0, i); const role = data.slice(i + 1).toLowerCase();
      if (!['admin', 'user'].includes(role) || !cid) { log('e', "← GABIM: Duhet te jepni ID dhe rolin rreptesisht (admin/user):"); return; }
      if (role === 'admin' && S.clients.some(x => x.role === 'admin' && x.id !== cid)) { log('e', "← GABIM: Admini ekziston. Zgjidh rolin 'user' per te vazhduar:"); return; }
      if (cid in S.sessions) {
        log('i', 'RIKUPERIM: ' + cid + ' u rikthye.');
        S.clients.filter(x => x.id === cid && x !== c).forEach(x => { S.clients = S.clients.filter(y => y !== x); log('i', 'server: old socket of ' + cid + ' closed'); });
      }
      S.sessions[cid] = role; c.id = cid; c.role = role;
      log('s', '← AUTH_OK: Miresevini ' + cid);
      return;
    }
    S.count++; S.msgs.push(c.id + ': ' + data);
    const delay = c.role !== 'admin' ? ' (after 1.5 s delay)' : '';
    const parts = data.split(' '); const cmd = parts[0].toLowerCase(); const arg = parts[1];
    const admin = c.role === 'admin';
    let r, cls = 's';
    if (cmd === '/list' && admin) r = "['" + Object.keys(S.files).join("', '") + "']";
    else if (cmd === '/read' || cmd === '/download') r = !arg ? 'GABIM' : (arg in S.files ? S.files[arg] : 'Nuk ekziston');
    else if (cmd === '/upload' && admin) { if (parts.length < 3) r = 'GABIM'; else { S.files[arg] = data.split(' ').slice(2).join(' '); r = 'OK UPLOAD'; } }
    else if (cmd === '/delete' && admin) { if (arg in S.files) { delete S.files[arg]; r = 'OK DELETE'; } else r = 'Nuk ekziston'; }
    else if (cmd === '/search' && admin) r = "['" + Object.keys(S.files).filter(f => f.includes(arg || '')).join("', '") + "']";
    else if (cmd === '/info' && admin) r = arg in S.files ? S.files[arg].length + 'B | (file info)' : 'Nuk ekziston';
    else if (['/upload', '/delete', '/download', '/info', '/search', '/list'].includes(cmd) && !admin) { r = 'REFUSED: Nuk keni privilegje shkrimi.'; cls = 'e'; }
    else r = 'Mesazhi u mor.';
    log(cls, '← ' + r + delay);
  }
  function tick(sec) {
    for (let i = 0; i < sec; i++) {
      S.clock++;
      S.clients.filter(c => S.clock - c.last > TIMEOUT).forEach(c => { log('e', 'Timeout per ' + (c.id || 'unknown')); disconnect(c, 'timeout'); });
    }
    render();
  }

  /* ───────── view ───────── */
  function el(n, a, p, t) { const e = document.createElementNS(NS, n); for (const k in a) e.setAttribute(k, a[k]); if (t) e.textContent = t; p && p.appendChild(e); return e; }
  function render() {
    const svg = $('#netSvg'); svg.innerHTML = '';
    el('rect', { class: 'box srv', x: 440, y: 60, width: 170, height: 130, rx: 16 }, svg);
    el('text', { x: 525, y: 92, 'text-anchor': 'middle', style: 'fill:#fff;font-size:13px' }, svg, 'server.py');
    el('text', { x: 525, y: 112, 'text-anchor': 'middle', class: 't2' }, svg, 'select() loop · :5000');
    el('text', { x: 525, y: 134, 'text-anchor': 'middle' }, svg, S.clients.length + ' / ' + MAX + ' sockets');
    el('text', { x: 525, y: 154, 'text-anchor': 'middle', class: 't2' }, svg, 'stats.json → :8080/stats');
    for (let i = 0; i < MAX; i++) {
      const c = S.clients[i], y = 20 + i * 56;
      el('rect', { class: 'slot' + (c ? ' used' : '') + (c && c.role === 'admin' ? ' admin' : ''), x: 20, y, width: 190, height: 44, rx: 12 }, svg);
      if (c) {
        el('path', { class: 'wire on', d: 'M210,' + (y + 22) + ' C320,' + (y + 22) + ' 330,125 440,125' }, svg);
        el('text', { x: 36, y: y + 20, style: 'fill:#fff' }, svg, c.id || 'socket #' + c.sock);
        el('text', { x: 36, y: y + 35, class: 't2' }, svg, c.role ? c.role + ' · idle ' + (S.clock - c.last) + ' s' : 'waiting for ID:role');
      } else el('text', { x: 36, y: y + 27, class: 't2' }, svg, 'free slot ' + (i + 1));
    }
    $('#tcpClock').textContent = 'server clock ' + S.clock + ' s';
    $('#tcpJson').textContent = JSON.stringify(saveStats(), null, 4);
    const sel = $('#tcpActor'), prev = sel.value; sel.innerHTML = '';
    S.clients.forEach(c => { const o = document.createElement('option'); o.value = c.sock; o.textContent = (c.id || 'socket #' + c.sock) + (c.role ? ' (' + c.role + ')' : ' (no ID yet)'); sel.appendChild(o); });
    if (prev && sockById(+prev)) sel.value = prev;
    const none = !S.clients.length;
    $$('[data-cmd],#tcpDrop').forEach(b => b.disabled = none);
  }

  /* ───────── wiring ───────── */
  $('#tcpConnect').addEventListener('click', () => {
    const id = $('#tcpId').value.trim(), role = $('#tcpRole').value;
    const c = connect(); if (c) { recv(c, id + ':' + role); $('#tcpActor').value = c.sock; }
    render();
    if (c && c.id) { $('#tcpId').value = nextName(); }
  });
  function nextName() { const names = ['mira', 'drin', 'lea', 'arben', 'vesa', 'leart']; return names.find(n => !(n in S.sessions)) || 'user' + S.nextSock; }
  $('#tcpRaw').addEventListener('click', () => { connect(); render(); });
  $$('[data-cmd]').forEach(b => b.addEventListener('click', () => {
    const c = sockById(+$('#tcpActor').value); if (!c) return;
    recv(c, b.dataset.cmd); render();
  }));
  $('#tcpDrop').addEventListener('click', () => { const c = sockById(+$('#tcpActor').value); if (c) { disconnect(c, 'client closed'); render(); } });
  $('#tcpTick').addEventListener('click', () => { log('i', '… 120 s pass with no traffic'); tick(120); });
  $('#tcpReset').addEventListener('click', reset);
  reset();
  // seed the demo with a short, honest tour
  $('#tcpId').value = 'admin1'; $('#tcpRole').value = 'admin';
})();
