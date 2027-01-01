{
let dauer = 300, rest = 300, ende = 0, uhr;
const U = $('#timer'), titel = document.title;
const male = () => { $('#zeit').textContent = mmss(rest); $('#los').textContent = ende ? 'Pause' : rest && rest < dauer ? 'Weiter' : 'Start'; document.title = ende ? mmss(rest) + ' Timer' : titel };
const halt = () => { clearInterval(uhr); ende = 0 };
const setz = s => { halt(); dauer = rest = s; U.classList.remove('aus'); male() };
$('#vor').onclick = e => { const m = e.target.dataset.m; if (m) setz(m * 60) };
$('#plus').onclick = () => { rest = Math.min(5940, rest + 60); if (ende) ende += 60000; dauer = Math.max(dauer, rest); U.classList.remove('aus'); male() };
$('#los').onclick = () => {
  if (ende) { rest = Math.max(0, Math.ceil((ende - Date.now()) / 1000)); halt() }
  else { if (!rest) rest = dauer; U.classList.remove('aus'); ton(1, .01, .001); ende = Date.now() + rest * 1000;
    uhr = setInterval(() => { rest = Math.max(0, Math.ceil((ende - Date.now()) / 1000)); if (!rest) { halt(); U.classList.add('aus'); gong() } male() }, 200) }
  male();
};
$('#null').onclick = () => setz(dauer);
addEventListener('keydown', e => { if (e.key === ' ' && !tippt(e) && !U.hidden) { e.preventDefault(); $('#los').click() } });
male();

// Lärmampel: es wird nur der Pegel gerechnet, nichts aufgenommen
let strom, raf, pegel = 0, zahl = 0, seit = 0;
const L = $$('.licht i'), FA = ['r', 'g', 'gr'], licht = n => L.forEach((x, i) => x.className = i === n ? FA[i] : '');
const aus = () => { strom?.getTracks().forEach(t => t.stop()); strom = null; cancelAnimationFrame(raf); pegel = 0; licht(-1); $('#mik').textContent = 'Mikrofon einschalten'; $('#peg').style.transform = 'scaleX(0)'; $('#zust').textContent = 'Ausgeschaltet' };
$('#mik').onclick = async () => {
  if (strom) return aus();
  if (!navigator.mediaDevices) return $('#zust').textContent = 'Dieser Browser gibt das Mikrofon nicht frei.';
  try { strom = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: false, noiseSuppression: false, autoGainControl: false}}) }
  catch { return $('#zust').textContent = 'Kein Zugriff. Erlaube das Mikrofon in der Adresszeile.' }
  AC ??= new AudioContext(); await AC.resume();
  const a = AC.createAnalyser(), d = new Float32Array(a.fftSize = 2048); AC.createMediaStreamSource(strom).connect(a); $('#mik').textContent = 'Mikrofon ausschalten';
  let st = 2;
  const lauf = () => {
    a.getFloatTimeDomainData(d); const db = 20 * Math.log10(Math.sqrt(d.reduce((s, x) => s + x * x, 0) / d.length) + 1e-7), v = Math.min(1, Math.max(0, (db + 65) / 55));
    pegel += (v - pegel) * (v > pegel ? .1 : .03); $('#peg').style.transform = `scaleX(${pegel})`;
    const g = $('#gr').value / 100, n = pegel > g ? 0 : pegel > g * .78 ? 1 : 2, t = Date.now();
    if (!n && st && t - seit > 3000) { seit = t; $('#mal').textContent = `${++zahl}-mal zu laut`; if ($('#piep').checked) ton(300, .5, .2) }
    st = n; licht(n); $('#zust').textContent = ['Zu laut', 'Etwas leiser', 'Gut so'][n]; raf = requestAnimationFrame(lauf);
  }; lauf();
};
const marke = () => $('#marke').style.left = $('#gr').value + '%'; $('#gr').oninput = marke; marke();
$('#nulll').onclick = () => { zahl = 0; $('#mal').textContent = '0-mal zu laut' };
document.addEventListener('reiter', e => { if (e.detail !== 'ampel' && strom) aus() });
reiter();
}
