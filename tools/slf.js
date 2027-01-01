{
const K = 'Fluss oder See,Tier,Pflanze,Beruf,Vorname,Sportart,Marke,Essen,Getränk,Fahrzeug,Kleidungsstück,Körperteil,Hobby,Etwas im Schulzimmer,Musikinstrument,Obst oder Gemüse,Süssigkeit,Werkzeug,Sprache,Berg oder Gebirge,Pizzabelag,Vogel,Wassertier,Krabbeltier,Baum oder Blume,Küchengerät,Möbelstück,Hauptstadt,Insel,Material,Schulfach,Märchenfigur,Backzutat,Gebäude,Sportgerät,Spielzeug,Landschaft,Tanz,Etwas im Badezimmer'.split(',');
const ALLE = [...'ABCDEFGHIJKLMNOPRSTUVWZ'];
let kat = ['Stadt', 'Land', ...mische(K).slice(0, 3)], weg = [], sek = 120, uhr = 0, dreht = 0;
const male = () => {
  $('#kat').innerHTML = kat.map((k, i) => `<li><span>${esc(k)}</span>${i > 1 ? `<button data-i="${i}" aria-label="${esc(k)} austauschen">andere</button>` : ''}</li>`).join('');
  $('#weg').textContent = weg.length ? 'Schon gespielt: ' + weg.join(' ') : 'Q, X und Y kommen nicht vor.';
};
$('#kat').onclick = e => { const i = e.target.dataset.i; if (!i) return; kat[i] = mische(K.filter(k => !kat.includes(k)))[0]; male() };
$('#drei').onclick = () => { kat = ['Stadt', 'Land', ...mische(K.filter(k => !kat.includes(k))).slice(0, 3)]; male() };
$('#eig').oninput = e => { zeilen(e.target.value.replace(/,/g, '\n')).slice(0, 3).forEach((k, i) => kat[i + 2] = k); male() };
const stopp = t => { clearInterval(uhr); uhr = 0; $('#stopp').disabled = true; $('#zieh').disabled = false; if (t) $('#zeit').textContent = t };
$('#zieh').onclick = () => {
  stopp(); let r = ALLE.filter(b => !weg.includes(b)); if (!r.length) { weg = []; r = ALLE }
  const ziel = r[zufall(r.length)]; let n = 0; $('#zieh').disabled = true; $('#zeit').textContent = mmss(sek); clearInterval(dreht);
  dreht = setInterval(() => {
    $('#bu').textContent = r[zufall(r.length)]; if (++n < 22) return;
    clearInterval(dreht); $('#bu').textContent = ziel; weg.push(ziel); male(); ton(784, .5, .3); $('#zieh').disabled = false; $('#stopp').disabled = false;
    const ende = Date.now() + sek * 1000; let l = 99;
    uhr = setInterval(() => { const s = Math.max(0, Math.ceil((ende - Date.now()) / 1000)); $('#zeit').textContent = mmss(s);
      if (s <= 5 && s && s < l) { l = s; ton(440, .12, .12) } if (!s) { gong(); stopp('Stopp!') } }, 200);
  }, 70);
};
$('#stopp').onclick = () => { gong(); stopp('Stopp!') };
$('#alle').onclick = () => { weg = []; male() };
$('#dauer').onchange = e => { sek = +e.target.value; if (!uhr) $('#zeit').textContent = mmss(sek) };
const blatt = () => $('#blatt').innerHTML = `<h2>Stadt Land Fluss</h2><p style="margin:5mm 0 4mm">Name: ________________________________</p><table><tr><th></th>${kat.map(k => `<th>${esc(k)}</th>`).join('')}<th>Punkte</th></tr>${('<tr>' + '<td></td>'.repeat(7) + '</tr>').repeat(8)}</table>`;
$('#druck').onclick = () => { blatt(); document.body.classList.add('blatt'); print() };
addEventListener('afterprint', () => document.body.classList.remove('blatt'));
addEventListener('keydown', e => { if (e.key === ' ' && !tippt(e)) { e.preventDefault(); $(uhr ? '#stopp' : '#zieh').click() } });
male();
}
