{
const ta = $('#namen'), c = $('canvas'), x = c.getContext('2d'), FA = ['#1f5fad', '#a92b22', '#1f7a45', '#a85f00', '#5b4a9c', '#1d2326'], T = 2 * Math.PI;
let weg = [], w = 0, dreht = false, letzt = null;
const liste = () => { const l = zeilen(ta.value); for (const g of weg) { const i = l.indexOf(g); if (i >= 0) l.splice(i, 1) } return l };
function male() {
  const l = liste(), n = l.length, r = 470, b = T / n; c.width = c.height = 1000; x.translate(500, 500);
  if (!n) { x.fillStyle = '#d3dbd7'; x.beginPath(); x.arc(0, 0, r, 0, T); x.fill(); x.fillStyle = '#1d2326'; x.font = '700 44px Carlito,sans-serif'; x.textAlign = 'center'; x.fillText(zeilen(ta.value).length ? 'Alle waren dran' : 'Trage zuerst etwas ein', 0, -90) }
  l.forEach((t, i) => {
    x.save(); x.rotate(w + i * b); x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, r, 0, b); x.fillStyle = FA[i === n - 1 && n > 1 && i % FA.length === 0 ? 2 : i % FA.length]; x.fill();
    if (n > 1) { x.strokeStyle = '#fff'; x.lineWidth = 3; x.stroke() }
    x.rotate(b / 2); x.fillStyle = '#fff'; x.textAlign = 'right'; x.textBaseline = 'middle'; let g = Math.min(54, Math.max(16, r * b * .55));
    do x.font = `700 ${g}px Carlito,sans-serif`; while (x.measureText(t).width > 350 && --g > 12);
    x.fillText(t, r - 30, 0, 380); x.restore();
  });
  x.fillStyle = '#fff'; x.beginPath(); x.arc(0, 0, 46, 0, T); x.fill();
  x.fillStyle = '#1d2326'; x.strokeStyle = '#fff'; x.lineWidth = 6; x.beginPath(); x.moveTo(436, 0); x.lineTo(497, -32); x.lineTo(497, 32); x.closePath(); x.stroke(); x.fill();
  $('#dr').textContent = weg.length ? 'Schon gezogen: ' + weg.join(', ') : ''; $('#zur').disabled = !weg.length;
}
function dreh() {
  if (dreht) return; if ($('#raus').checked && letzt != null) weg.push(letzt); letzt = null; $('#sieg').textContent = '';
  const l = liste(), n = l.length; if (!n) return male();
  dreht = true; const b = T / n, i = zufall(n), ziel = -(i * b + b * (.15 + zufall(700) / 1000)), von = w % T, weit = ((ziel - von) % T + T) % T + T * 5;
  const D = matchMedia('(prefers-reduced-motion:reduce)').matches ? 300 : 4200, t0 = performance.now(); let f = 0;
  const lauf = () => { const p = Math.min(1, (performance.now() - t0) / D); w = von + weit * (1 - (1 - p) ** 3); male(); const k = Math.floor(w / b); if (k !== f) { f = k; ton(900, .03, .05) }
    if (p < 1) return requestAnimationFrame(lauf); dreht = false; letzt = l[i]; $('#sieg').textContent = letzt; ton(784, .8, .3) };
  lauf();
}
c.onclick = $('#dreh').onclick = dreh;
const neu = () => { if (dreht) return; weg = []; letzt = null; $('#sieg').textContent = ''; male() };
$('#zur').onclick = neu; namenFeld(ta, neu); document.fonts?.ready.then(() => dreht || male()); male();

let nw = 2, art = 6, rollt;
const AU = {1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9]};
const bild = v => `<svg viewBox="0 0 100 100" role="img" aria-label="${v}"><rect x="3" y="3" width="94" height="94" rx="16" fill="#fff" stroke="#1d2326" stroke-width="3"/>${art === 6 ? AU[v].map(k => `<circle cx="${25 + (k - 1) % 3 * 25}" cy="${25 + Math.floor((k - 1) / 3) * 25}" r="9" fill="#1d2326"/>`).join('') : `<text x="50" y="68" text-anchor="middle" font-family="Barlow" font-weight="800" font-size="52" fill="#1d2326">${v}</text>`}</svg>`;
const werte = () => Array.from({length: nw}, () => 1 + zufall(art)), zeig = l => $('#wf').innerHTML = l.map(bild).join('');
const wirf = () => { clearInterval(rollt); let n = 0; $('#summe').textContent = ''; rollt = setInterval(() => { const l = werte(); zeig(l); if (++n > 10) { clearInterval(rollt); if (nw > 1) $('#summe').textContent = 'Summe ' + l.reduce((a, b) => a + b); ton(500, .15, .2) } }, 60) };
$('#wirf').onclick = $('#wf').onclick = wirf;
const anders = () => { clearInterval(rollt); nw = +$('#nw').value; art = +$('#wart').value; $('#summe').textContent = ''; zeig(werte()) };
$('#nw').onchange = $('#wart').onchange = anders; anders();
addEventListener('keydown', e => { if (e.key === ' ' && !tippt(e)) { e.preventDefault(); $('#rad').hidden ? wirf() : dreh() } });
reiter();
}
