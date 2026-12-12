/* Fan loyalty ladder — thresholds and discounts are the defaults found in fan-dashboard.php */
(function () {
  'use strict';
  const { $ } = UI;
  const LV = [{ n: 'Fan i Ri', xp: 0, d: 0 }, { n: 'Fan Aktiv', xp: 200, d: 5 }, { n: 'Fan Besnik', xp: 500, d: 10 }, { n: 'Super Fan', xp: 1000, d: 15 }];
  const MAXXP = 1200, r = $('#xpRange');
  const marks = $('#xpMarks');
  LV.forEach(l => { const s = document.createElement('span'); s.style.left = l.xp / MAXXP * 100 + '%'; s.innerHTML = l.n + '<br>' + l.xp + ' XP<br>' + l.d + '%'; l.el = s; marks.appendChild(s); });
  function upd() {
    const v = +r.value; $('#xpVal').textContent = v + ' XP'; $('#xpFill').style.width = v / MAXXP * 100 + '%';
    let cur = LV[0]; LV.forEach(l => { if (v >= l.xp) cur = l; l.el.classList.remove('on'); }); cur.el.classList.add('on');
    const nx = LV.find(l => l.xp > v);
    $('#xpLvl').textContent = cur.n + ' · ' + cur.d + '% off' + (nx ? ' · ' + (nx.xp - v) + ' XP to ' + nx.n : ' · top level');
  }
  r.addEventListener('input', upd); upd();
})();
