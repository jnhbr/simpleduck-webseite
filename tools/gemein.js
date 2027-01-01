// Gemeinsames aller Tools. Alles bleibt im Browser: keine Anfragen, nur localStorage auf diesem Gerät.
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
const merke = {
  lies(k, d) { try { return JSON.parse(localStorage.getItem('sd_' + k)) ?? d } catch { return d } },
  setz(k, v) { try { localStorage.setItem('sd_' + k, JSON.stringify(v)) } catch {} },
  weg(k) { try { localStorage.removeItem('sd_' + k) } catch {} }
};
const zufall = n => { const a = new Uint32Array(1), g = Math.floor(4294967296 / n) * n; do crypto.getRandomValues(a); while (a[0] >= g); return a[0] % n };
const mische = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = zufall(i + 1); [l[i], l[j]] = [l[j], l[i]] } return l };
const zeilen = t => t.split(/[\n;]+/).map(s => s.trim()).filter(Boolean);
const mmss = s => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
let AC;
const ton = (f = 660, d = .5, v = .25, wann = 0) => { try {
  AC ??= new AudioContext(); AC.resume();
  const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime + wann;
  o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g).connect(AC.destination); o.start(t); o.stop(t + d) } catch {} };
const gong = () => { ton(523, 1.6, .35); ton(659, 1.6, .3, .25); ton(784, 2.2, .3, .5) };
// Eine Namensliste für Teams, Tischordnung und Glücksrad
function namenFeld(ta, aend) {
  ta.value = merke.lies('namen', '');
  ta.oninput = () => { merke.setz('namen', ta.value); aend(false) };
  $('#namenweg').onclick = () => { ta.value = ''; ['namen', 'paare', 'plan'].forEach(merke.weg); const p = $('#paare'); if (p) p.value = ''; aend(true) };
}
// Pro Zeile Namen, die getrennt sein sollen («Mia / Leo») → Paare; Unbekanntes wird gemeldet
function paare(text, namen) {
  const ok = [], fehl = [];
  for (const z of zeilen(text)) {
    const t = z.split(/\s*[\/+,–—]\s*|\s+-\s+/).filter(Boolean), f = t.map(x => namen.find(n => n.toLowerCase() === x.toLowerCase()));
    if (t.length < 2 || f.includes(undefined)) fehl.push(z);
    else f.forEach((a, i) => f.slice(i + 1).forEach(b => a !== b && ok.push([a, b])));
  }
  return {ok, fehl};
}
const doppelt = n => n.find((x, i) => n.indexOf(x) !== i);
const MELD = {
  doppelt: d => `«${d}» steht zweimal da. Ergänze einen Buchstaben, zum Beispiel «${d} B.».`,
  paar: z => `Nicht verstanden: «${z}». Schreibe zwei Namen aus der Liste, zum Beispiel «Mia / Leo».`,
  geht: 'Alle Trennungen zusammen gehen nicht auf. Das ist die beste Lösung.'
};
const voll = $('#voll');
if (voll) {
  voll.hidden = !document.fullscreenEnabled;
  voll.onclick = () => document.fullscreenElement ? document.exitFullscreen() : $('#tool').requestFullscreen();
  document.addEventListener('fullscreenchange', () => voll.textContent = document.fullscreenElement ? 'Vollbild beenden' : 'Vollbild');
}
function reiter() {
  const b = $$('[data-reiter]');
  const zeig = n => { b.forEach(x => { x.setAttribute('aria-pressed', x.dataset.reiter === n); $('#' + x.dataset.reiter).hidden = x.dataset.reiter !== n });
    document.dispatchEvent(new CustomEvent('reiter', {detail: n})) };
  b.forEach(x => x.onclick = () => { zeig(x.dataset.reiter); history.replaceState(null, '', '#' + x.dataset.reiter) });
  zeig(b.find(x => '#' + x.dataset.reiter === location.hash)?.dataset.reiter || b[0].dataset.reiter);
}
const tippt = e => /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target.tagName);
