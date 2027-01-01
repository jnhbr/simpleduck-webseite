{
// Raum: 12 Felder breit, 8 tief; ein Platz = ein Feld. P = [{x, y, n: Name, fest}]
const ta = $('#namen'), pa = $('#paare'), R = $('#raum');
let P = merke.lies('plan', []), an = -1, zug = null;
const raster = (ys, xs, n) => ys.flatMap(y => xs.map(x => [x, y])).slice(0, n);
const FORM = {
  reihen: n => raster([0, 1.5, 3, 4.5, 6, 7], [1, 2, 5, 6, 9, 10], n + n % 2),
  einzel: n => raster([0, 1.4, 2.8, 4.2, 5.6, 7], [.5, 2.5, 4.5, 6.5, 8.5, 10.5], n),
  gruppen: n => [0, 2.7, 5.4].flatMap(y => [1, 5, 9].flatMap(x => [[x, y], [x + 1, y], [x, y + 1], [x + 1, y + 1]])).slice(0, Math.ceil(n / 4) * 4),
  u: n => { const tief = Math.min(7, Math.max(2, Math.ceil((n - 10) / 2))), hinten = Math.max(0, Math.min(10, n - 2 * tief)), ab = 1 + Math.floor((10 - hinten) / 2);
    return [...Array.from({length: tief}, (_, y) => [[0, y], [11, y]]).flat(), ...Array.from({length: hinten}, (_, i) => [ab + i, tief])] }
};
const sichere = () => merke.setz('plan', P);
function male() {
  R.innerHTML = '<div class="tafel">Wandtafel</div>' + P.map((p, i) => `<div class="platz${p.n ? '' : ' leer'}${i === an ? ' an' : ''}${p.fest ? ' fest' : ''}" data-i="${i}" role="button" tabindex="0" aria-pressed="${i === an}" style="left:${1 + p.x * 8.2}%;top:${9 + p.y * 11.3}%">${p.n ? esc(p.n) : 'frei'}</div>`).join('');
  const sitzt = new Set(P.map(p => p.n)), ohne = zeilen(ta.value).filter(n => !sitzt.has(n)), a = P[an];
  $('#ohne').textContent = ohne.length && P.length ? 'Noch ohne Platz: ' + ohne.join(', ') : '';
  $('#fest').disabled = !a?.n; $('#fest').textContent = a?.fest ? 'Platz lösen' : 'Platz festhalten'; $('#wegp').disabled = !a; $('#misch').disabled = !P.length;
}
const nah = (a, b) => Math.abs(a.x - b.x) < 1.3 && Math.abs(a.y - b.y) < 1.3;
function setze() {
  const n = zeilen(ta.value), m = $('#meld'); m.textContent = '';
  const d = doppelt(n); if (d) { m.textContent = MELD.doppelt(d); return male() }
  P.forEach(p => { if (!n.includes(p.n)) { p.n = ''; p.fest = false } });
  const t = paare(pa.value, n); if (t.fehl.length) m.textContent = MELD.paar(t.fehl[0]);
  const fest = P.filter(p => p.fest).map(p => p.n), frei = P.map((p, i) => i).filter(i => !P[i].fest), rest = n.filter(x => !fest.includes(x));
  let best = {}, bf = Infinity;
  for (let v = 0; v < 3000 && bf; v++) {
    const wo = {}; P.forEach((p, i) => { if (p.fest) wo[p.n] = i });
    // zu viele Plätze: vorne füllen; zu wenige Plätze: der Zufall entscheidet, wer noch keinen hat
    mische(rest).slice(0, frei.length).forEach((x, k, l) => wo[x] = frei[k]);
    const f = t.ok.filter(([a, b]) => wo[a] != null && wo[b] != null && nah(P[wo[a]], P[wo[b]])).length;
    if (f < bf) { bf = f; best = wo }
  }
  P.forEach(p => { if (!p.fest) p.n = '' }); for (const k in best) P[best[k]].n = k;
  if (bf) m.textContent = MELD.geht; an = -1; sichere(); male();
}
$('#form').onclick = e => {
  const f = e.target.dataset.f; if (!f) return; const n = zeilen(ta.value).length || 20;
  P = FORM[f](n).map(([x, y]) => ({x, y, n: '', fest: false})); setze();
  if (n > P.length) $('#meld').textContent = `Diese Form hat nur ${P.length} Plätze. Füge Plätze hinzu oder nimm eine andere Form.`;
};
$('#misch').onclick = setze;
$('#plus').onclick = () => {
  for (let y = 7; y >= 0; y--) for (let x = 0; x < 12; x++) if (!P.some(p => Math.abs(p.x - x) < 1 && Math.abs(p.y - y) < 1)) { P.push({x, y, n: '', fest: false}); an = P.length - 1; sichere(); return male() }
  $('#meld').textContent = 'Das Zimmer ist voll.';
};
$('#wegp').onclick = () => { P.splice(an, 1); an = -1; sichere(); male() };
$('#fest').onclick = () => { P[an].fest = !P[an].fest; sichere(); male() };
function klick(i) { // zwei Plätze nacheinander antippen = tauschen
  if (an < 0 || an === i) an = an === i ? -1 : i;
  else { const a = P[an], b = P[i]; [a.n, a.fest, b.n, b.fest] = [b.n, b.fest, a.n, a.fest]; an = -1; sichere() }
  male();
}
R.onpointerdown = e => { const t = e.target.closest('.platz'); if (!t || zug) return; zug = {i: +t.dataset.i, x: e.clientX, y: e.clientY, t, weit: false}; try { R.setPointerCapture(e.pointerId) } catch {} };
R.onpointermove = e => { if (!zug) return; const dx = e.clientX - zug.x, dy = e.clientY - zug.y; if (!zug.weit && Math.hypot(dx, dy) < 7) return; zug.weit = true; zug.t.classList.add('schieb'); zug.t.style.transform = `translate(${dx}px,${dy}px)` };
R.onpointerup = e => {
  if (!zug) return; const z = zug; zug = null; if (!z.weit) return klick(z.i);
  const r = R.getBoundingClientRect(), p = P[z.i], rund = (v, m) => Math.min(m, Math.max(0, Math.round(v * 2) / 2));
  const x = rund(p.x + (e.clientX - z.x) / r.width / .082, 11), y = rund(p.y + (e.clientY - z.y) / r.height / .113, 7);
  if (!P.some((q, j) => j !== z.i && Math.abs(q.x - x) < 1 && Math.abs(q.y - y) < 1)) { p.x = x; p.y = y; sichere() } male();
};
R.onpointercancel = () => { zug = null; male() };
R.onkeydown = e => { const t = e.target.closest('.platz'); if (t && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); const i = +t.dataset.i; klick(i); $(`[data-i="${i}"]`, R)?.focus() } };
$('#druck').onclick = () => { an = -1; male(); print() };
namenFeld(ta, weg => { if (weg) { P = []; an = -1; $('#meld').textContent = '' } male() });
pa.value = merke.lies('paare', ''); pa.oninput = () => merke.setz('paare', pa.value);
male();
}
