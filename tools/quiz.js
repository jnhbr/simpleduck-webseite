{
let set = 'mix', anz = 10, sek = 20, nt = 4, spiel = null, uhr;
const namen = merke.lies('quizteams', []);
const wahl = (id, werte, jetzt, setz) => { const f = $(id);
  f.innerHTML = werte.map(([w, t]) => `<button class="w" data-w="${w}" aria-pressed="${w === jetzt}">${t}</button>`).join('');
  f.onclick = e => { const b = e.target.closest('button'); if (!b) return; $$('button', f).forEach(x => x.setAttribute('aria-pressed', x === b)); setz(+b.dataset.w) } };
let fach = '';
$('#sets').innerHTML = [{id: 'mix', fach: 'Gemischt', titel: 'Alles gemischt'}, ...FRAGEN].map(q => `${q.fach !== fach ? `<h3>${fach = q.fach}</h3>` : ''}<button class="w" data-id="${q.id}" aria-pressed="${q.id === set}">${esc(q.titel)}</button>`).join('');
$('#sets').onclick = e => { const b = e.target.closest('button'); if (!b) return; set = b.dataset.id; $$('#sets button').forEach(x => x.setAttribute('aria-pressed', x === b)) };
const teamfelder = () => $('#tn').innerHTML = Array.from({length: nt}, (_, i) => `<input type="text" maxlength="24" aria-label="Name von Team ${i + 1}" placeholder="Team ${i + 1}" value="${esc(namen[i] || '')}">`).join('');
$('#tn').oninput = () => { $$('#tn input').forEach((x, i) => namen[i] = x.value.trim()); merke.setz('quizteams', namen) };
wahl('#anz', [[10, '10'], [20, '20'], [30, '30']], anz, w => anz = w);
wahl('#sek', [[0, 'Ohne'], [15, '15 s'], [20, '20 s'], [30, '30 s'], [45, '45 s']], sek, w => sek = w);
wahl('#nt', [2, 3, 4, 5, 6, 7, 8].map(n => [n, n]), nt, w => { nt = w; teamfelder() });
teamfelder();
const zeig = id => ['start', 'runde', 'ende'].forEach(x => $('#' + x).hidden = x !== id);
$('#los').onclick = () => {
  const alle = (set === 'mix' ? FRAGEN : FRAGEN.filter(q => q.id == set)).flatMap(q => q.fragen.map((f, i) => ({k: q.id + '-' + i, f})));
  // zuerst Fragen, die auf diesem Gerät noch nicht dran waren
  let war = new Set(merke.lies('quizwar', [])), neu = alle.filter(x => !war.has(x.k));
  if (neu.length < anz) { const alt = mische(alle.filter(x => war.has(x.k))); alle.forEach(x => war.delete(x.k)); neu = [...neu, ...alt.slice(0, anz - neu.length)] }
  merke.setz('quizwar', [...war]);
  spiel = {i: 0, teams: Array.from({length: nt}, (_, i) => ({n: namen[i] || 'Team ' + (i + 1), p: 0})),
    fr: mische(neu).slice(0, anz).map(({k, f: [q, a, c]}) => { const o = a.length === 2 && a.includes('Wahr') ? ['Wahr', 'Falsch'] : mische(a); return {k, q, a: o, c: o.indexOf(a[c])} })};
  zeig('runde'); frage();
};
function frage() {
  const f = spiel.fr[spiel.i]; spiel.auf = false; spiel.rein = new Set();
  merke.setz('quizwar', [...new Set([...merke.lies('quizwar', []), f.k])]);
  $('#nr').textContent = `Frage ${spiel.i + 1} von ${spiel.fr.length}`; $('#fr').textContent = f.q;
  $('#antw').innerHTML = f.a.map((a, i) => `<div><b>${'ABCD'[i]}</b><span>${esc(a)}</span></div>`).join('');
  $('#weiter').textContent = 'Auflösen'; $('#hin').textContent = 'Beratet euch. Jedes Team legt sich auf einen Buchstaben fest.';
  teams(); zeit();
}
function teams() { $('#teams').innerHTML = spiel.teams.map((t, i) => `<button ${spiel.auf ? '' : 'disabled'} aria-pressed="${spiel.rein.has(i)}">${esc(t.n)}<b>${t.p + (spiel.rein.has(i) ? 1 : 0)}</b></button>`).join('') }
function zeit() {
  clearInterval(uhr); const b = $('#bal'); b.parentNode.hidden = !sek; if (!sek) return;
  const ende = performance.now() + sek * 1000; let l = 99;
  const tick = () => { const r = Math.max(0, ende - performance.now()), s = Math.ceil(r / 1000); b.style.transform = `scaleX(${r / sek / 1000})`;
    if (s <= 3 && s && s < l) { l = s; ton(440, .12, .12) }
    if (!r) { clearInterval(uhr); ton(330, .7, .25); $('#hin').textContent = 'Zeit um! Zeigt eure Buchstaben.' } };
  tick(); uhr = setInterval(tick, 100);
}
function aufloesen() {
  const f = spiel.fr[spiel.i]; spiel.auf = true; clearInterval(uhr); $('#bal').parentNode.hidden = true;
  $$('#antw div').forEach((d, i) => d.className = i === f.c ? 'ja' : 'nein');
  $('#hin').textContent = 'Welche Teams hatten recht? Antippen gibt einen Punkt.';
  $('#weiter').textContent = spiel.i + 1 < spiel.fr.length ? 'Nächste Frage' : 'Rangliste'; teams();
}
const buche = () => { spiel.rein.forEach(i => spiel.teams[i].p++); spiel.rein = new Set() };
function weiter() { if (!spiel.auf) return aufloesen(); buche(); ++spiel.i < spiel.fr.length ? frage() : ende() }
function ende() {
  clearInterval(uhr); const l = [...spiel.teams].sort((a, b) => b.p - a.p);
  $('#rang').innerHTML = l.map(t => { const r = 1 + l.filter(x => x.p > t.p).length; return `<li class="${r === 1 ? 'eins' : ''}"><span>${r}. ${esc(t.n)}</span><b>${t.p} ${t.p === 1 ? 'Punkt' : 'Punkte'}</b></li>` }).join(''); zeig('ende');
}
const um = i => { if (!spiel?.auf || i >= spiel.teams.length) return; spiel.rein.has(i) ? spiel.rein.delete(i) : spiel.rein.add(i); teams() };
$('#teams').onclick = e => { const b = e.target.closest('button'); if (b) um($$('#teams button').indexOf(b)) };
$('#weiter').onclick = weiter;
$('#ab').onclick = () => { clearInterval(uhr); buche(); spiel.teams.some(t => t.p) ? ende() : zeig('start') };
$('#neu').onclick = () => zeig('start');
addEventListener('keydown', e => { if ($('#runde').hidden || e.repeat) return;
  if (e.key === ' ' && !tippt(e)) { e.preventDefault(); weiter() } else if (/^[1-8]$/.test(e.key)) um(e.key - 1) });
}
