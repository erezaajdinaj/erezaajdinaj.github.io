/* Steganography demo — same algorithm as steg_lab/embed.py + extract.py (key-seeded shuffle, green-channel LSB) */
(function () {
  'use strict';
  const { $, $$ } = UI;
  const ST = PORTFOLIO_DATA.stego;
  const PLANE = 1; // green
  const cache = {};
  let cur = 'flowers', embedded = null;

  UI.tabs($('#s-cmp').parentNode.previousElementSibling, id => { if (id === 's-cmp') renderCompare(); });
  $('#stImg').addEventListener('change', e => { cur = e.target.value; embedded = null; setEmbedBtns(false); load(cur).then(() => { renderCompare(); $('#exOut').textContent = 'Press extract.'; $('#exOut').className = 'msgout'; $('#exBits').innerHTML = ''; $('#emOut').textContent = 'Hide a message first.'; $('#emOut').className = 'msgout'; $('#emInfo').textContent = ''; clear($('#emCanvas')); }); });

  function clear(c) { c.getContext('2d').clearRect(0, 0, c.width, c.height); }
  function loadImg(src) { return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; }); }
  async function load(name) {
    if (cache[name]) return cache[name];
    const [a, b] = await Promise.all([loadImg(ST[name + '_cover']), loadImg(ST[name + '_stego'])]);
    const grab = im => { const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return x.getImageData(0, 0, im.width, im.height); };
    const cover = grab(a), stego = grab(b);
    let changed = 0, maxd = 0, other = 0;
    for (let i = 0; i < cover.data.length; i += 4) {
      let any = false;
      for (let k = 0; k < 3; k++) { const d = Math.abs(cover.data[i + k] - stego.data[i + k]); if (d) { any = true; maxd = Math.max(maxd, d); if (k !== PLANE) other++; } }
      if (any) changed++;
    }
    return (cache[name] = { w: a.width, h: a.height, cover, stego, changed, maxd, other });
  }
  function put(canvas, img) { canvas.width = img.width; canvas.height = img.height; canvas.getContext('2d').putImageData(img, 0, 0); }

  /* ── compare ── */
  async function renderCompare() {
    const o = await load(cur);
    const base = $('#cmpBase'), top = $('#cmpTop');
    put(top, o.cover);
    if ($('#cmpDiff').checked) {
      // changed pixels, enlarged 3×3 and painted amber so a ±1 change can be seen at all
      const c = document.createElement('canvas'); c.width = o.w; c.height = o.h; const x = c.getContext('2d');
      x.putImageData(o.stego, 0, 0);
      const dim = x.getImageData(0, 0, o.w, o.h);
      for (let i = 0; i < dim.data.length; i += 4) { dim.data[i] *= .35; dim.data[i + 1] *= .35; dim.data[i + 2] *= .35; }
      x.putImageData(dim, 0, 0);
      x.fillStyle = '#ffd36b';
      for (let p = 0; p < o.w * o.h; p++) { const i = p * 4; if (o.cover.data[i] !== o.stego.data[i] || o.cover.data[i + 1] !== o.stego.data[i + 1] || o.cover.data[i + 2] !== o.stego.data[i + 2]) x.fillRect((p % o.w) - 1, Math.floor(p / o.w) - 1, 3, 3); }
      base.width = o.w; base.height = o.h; base.getContext('2d').drawImage(c, 0, 0);
    } else put(base, o.stego);
    const tot = o.w * o.h;
    $('#cmpInfo').innerHTML = '<b>' + o.changed + '</b> of ' + tot.toLocaleString('en-US') + ' pixels (' + (o.changed / tot * 100).toFixed(2) + '%) differ between the two images; the largest change in any channel is <b>' + o.maxd + '</b>' + (o.other === 0 ? ', and only the green channel is touched' : '') + '. Drag the slider: you will not see it unless you tick “highlight changed pixels” (dots are drawn 3×3 so they are visible).';
    setSlider($('#cmpRange').value);
  }
  function setSlider(v) {
    $('#cmpOv').style.width = v + '%';
    const h = $('#cmpHnd'); h.style.left = v + '%';
  }
  $('#cmpRange').addEventListener('input', e => setSlider(e.target.value));
  $('#cmpDiff').addEventListener('change', renderCompare);
  (function drag() {
    const box = $('#cmp'); let on = false;
    const mv = e => { const r = box.getBoundingClientRect(); const x = (e.touches ? e.touches[0].clientX : e.clientX) - r.left; const v = Math.max(0, Math.min(100, x / r.width * 100)); $('#cmpRange').value = v; setSlider(v); };
    box.addEventListener('pointerdown', e => { on = true; box.setPointerCapture(e.pointerId); mv(e); });
    box.addEventListener('pointermove', e => { if (on) mv(e); });
    box.addEventListener('pointerup', () => on = false);
    box.addEventListener('pointercancel', () => on = false);
  })();

  /* ── algorithm (ported from the repo) ── */
  function order(total, key) { const a = new Array(total); for (let i = 0; i < total; i++) a[i] = i; return new PyRandom(key).shuffle(a); }
  function extract(img, key) {
    const w = img.width, total = w * img.height, ord = order(total, key), bits = new Uint8Array(total);
    for (let k = 0; k < total; k++) bits[k] = img.data[ord[k] * 4 + PLANE] & 1;
    let len = 0; for (let i = 0; i < 14; i++) len = len * 2 + bits[i];
    const need = 14 + len * 7;
    if (need > total) return { len, bits, text: null, error: 'Header says ' + len + ' characters (' + need + ' bits) but the image only has ' + total + ' pixels, so this is not a valid message.' };
    let s = '';
    for (let i = 0; i < len; i++) { let a = 0; for (let j = 0; j < 7; j++) a += bits[14 + i * 7 + j] * (1 << (6 - j)); s += String.fromCharCode(a); }
    return { len, bits, text: s };
  }
  function embed(imgData, text, key) {
    const out = new ImageData(new Uint8ClampedArray(imgData.data), imgData.width, imgData.height);
    const total = imgData.width * imgData.height;
    let bits = text.length.toString(2).padStart(14, '0');
    for (const ch of text) bits += ch.charCodeAt(0).toString(2).padStart(7, '0');
    if (bits.length > total) throw new Error('Image has no capacity for this message.');
    const ord = order(total, key); let changes = 0;
    for (let i = 0; i < bits.length; i++) {
      const o = ord[i] * 4 + PLANE, cur = out.data[o] & 1;
      if (cur === 0 && bits[i] === '1') { out.data[o] += 1; changes++; } else if (cur === 1 && bits[i] === '0') { out.data[o] -= 1; changes++; }
    }
    return { img: out, bits: bits.length, changes };
  }
  const show = s => s.replace(/[^\x20-\x7e]/g, '·');

  /* ── extract tab ── */
  $('#exGo').addEventListener('click', async () => {
    const o = await load(cur), key = parseInt($('#exKey').value, 10);
    const out = $('#exOut'), bx = $('#exBits'); bx.innerHTML = '';
    if (!Number.isFinite(key)) { out.textContent = 'Enter a numeric key.'; out.className = 'msgout bad'; return; }
    const r = extract(o.stego, key);
    const head = Array.from(r.bits.slice(0, 14)).map(b => '<span class="h">' + b + '</span>').join('');
    let body = ''; for (let i = 14; i < 14 + 7 * 6; i++) body += '<span>' + r.bits[i] + '</span>';
    bx.innerHTML = head + body + '<span>…</span>';
    if (r.error) { out.className = 'msgout bad'; out.textContent = r.error; return; }
    const txt = show(r.text);
    const good = /^[\x20-\x7e]*$/.test(r.text) && /\b(the|me|at|is)\b/i.test(r.text);
    out.className = 'msgout ' + (good ? 'ok' : 'bad');
    out.textContent = '[' + r.len + ' characters] ' + (txt.length > 220 ? txt.slice(0, 220) + '…' : txt);
  });

  /* ── embed tab ── */
  function setEmbedBtns(v) { $('#emBack').disabled = !v; $('#emCrop').disabled = !v; }
  $('#emGo').addEventListener('click', async () => {
    const o = await load(cur), msg = $('#emMsg').value, key = parseInt($('#emKey').value, 10);
    const out = $('#emOut'), info = $('#emInfo');
    if (!msg) { out.className = 'msgout bad'; out.textContent = 'Type a message first.'; return; }
    if (/[^\x00-\x7f]/.test(msg)) { out.className = 'msgout bad'; out.textContent = 'The original format stores 7 bits per character, so only ASCII text is supported (no ë, ç or emoji).'; return; }
    if (!Number.isFinite(key)) { out.className = 'msgout bad'; out.textContent = 'Enter a numeric key.'; return; }
    const r = embed(o.cover, msg, key);
    embedded = { img: r.img, msg, key };
    put($('#emCanvas'), r.img);
    out.className = 'msgout ok'; out.textContent = 'Hidden ' + msg.length + ' characters in ' + r.bits + ' pixels; ' + r.changes + ' pixels actually changed by ±1.';
    info.textContent = 'About half of the bits already match the pixel\'s existing value, so only about half of the ' + r.bits + ' selected pixels needed a change.';
    setEmbedBtns(true);
  });
  $('#emBack').addEventListener('click', () => {
    if (!embedded) return; const r = extract(embedded.img, embedded.key), out = $('#emOut');
    out.className = 'msgout ' + (r.text === embedded.msg ? 'ok' : 'bad');
    out.textContent = r.error ? r.error : 'Extracted with key ' + embedded.key + ': ' + show(r.text.slice(0, 220));
  });
  $('#emCrop').addEventListener('click', () => {
    if (!embedded) return; const im = embedded.img, w = im.width - 1, h = im.height, d = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) for (let k = 0; k < 4; k++) d[(y * w + x) * 4 + k] = im.data[(y * im.width + x) * 4 + k];
    const r = extract(new ImageData(d, w, h), embedded.key), out = $('#emOut');
    out.className = 'msgout bad';
    out.textContent = 'Same key, image one column narrower → ' + (r.error ? r.error : '[' + r.len + ' characters] ' + show(r.text.slice(0, 160)));
    $('#emInfo').textContent = 'The pixel order is derived from the image size, so cropping a single column scrambles every position. This scheme is not robust to editing.';
  });

  load(cur).then(renderCompare);
})();
