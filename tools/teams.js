{
let art = 'anzahl', erg = null, zahl = 4;
const ta = $('#namen'), pa = $('#paare');
// möglichst gleich grosse Teams; bei «pro Team» bleibt niemand allein
const groessen = n => { const g = Math.max(1, Math.min(art === 'anzahl' ? zahl : Math.round(n / zahl) || 1, Math.floor(n / 2) || 1)), a = Math.floor(n / g), r = n % g; return Array.from({length: g}, (_, i) => a + (i < r ? 1 : 0)) };
function info() {
  $('#zahl').textContent = zahl; const n = zeilen(ta.value).length;
  if (n < 2) return $('#info').textContent = n ? 'Trage mindestens zwei Namen ein.' : '';
  const m = new Map(); groessen(n).forEach(x => m.set(x, (m.get(x) || 0) + 1));
  $('#info').textContent = `${n} Namen ergeben ` + [...m].map(([g, c]) => `${c} ${c === 1 ? 'Team' : 'Teams'} zu ${g}`).join(' und ') + '.';
}
$('#art').onclick = e => { const b = e.target.closest('[data-a]'); if (!b) return; art = b.dataset.a; $$('#art [data-a]').forEach(x => x.setAttribute('aria-pressed', x === b)); zahl = art === 'anzahl' ? 4 : 3; info() };
$('#mehr').onclick = () => { zahl = Math.min(20, zahl + 1); info() };
$('#minder').onclick = () => { zahl = Math.max(2, zahl - 1); info() };
$('#los').onclick = () => {
  const n = zeilen(ta.value), m = $('#meld'); m.textContent = '';
  if (n.length < 2) return m.textContent = 'Trage zuerst die Namen ein, einen pro Zeile.';
  const d = doppelt(n); if (d) return m.textContent = MELD.doppelt(d);
  const p = paare(pa.value, n); if (p.fehl.length) m.textContent = MELD.paar(p.fehl[0]);
  const s = groessen(n.length); let bf = Infinity;
  for (let v = 0; v < 3000 && bf; v++) {
    const l = mische(n), wo = {}; let i = 0; const g = s.map((k, gi) => { const t = l.slice(i, i += k); t.forEach(x => wo[x] = gi); return t });
    const f = p.ok.filter(([a, b]) => wo[a] === wo[b]).length; if (f < bf) { bf = f; erg = g }
  }
  if (bf) m.textContent = MELD.geht;
  $('#aus').innerHTML = erg.map((g, i) => `<section><h2>Team ${i + 1}</h2><ul>${g.map(x => `<li>${esc(x)}</li>`).join('')}</ul></section>`).join('');
  $('#leer').hidden = true; $('#kop').disabled = false; $('#los').textContent = 'Neu losen'; ton(660, .25, .2);
};
$('#kop').onclick = async () => {
  try { await navigator.clipboard.writeText(erg.map((g, i) => `Team ${i + 1}: ${g.join(', ')}`).join('\n')); $('#kop').textContent = 'Kopiert' } catch { $('#kop').textContent = 'Geht hier nicht' }
  setTimeout(() => $('#kop').textContent = 'Liste kopieren', 1600);
};
namenFeld(ta, weg => { if (weg) { erg = null; $('#aus').innerHTML = ''; $('#leer').hidden = false; $('#kop').disabled = true; $('#los').textContent = 'Losen' } info() });
pa.value = merke.lies('paare', ''); pa.oninput = () => merke.setz('paare', pa.value);
info();
}
