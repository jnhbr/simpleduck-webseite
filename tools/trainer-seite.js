// Übersicht der Übungstrainer. Jeder Trainer hat eine eigene Adresse (#mt_1x1), die man der Klasse geben kann. Der Übungsstand bleibt auf dem Gerät.
var TR_FACH = [['mathe', 'Mathematik'], ['deutsch', 'Deutsch'], ['englisch', 'Englisch'], ['franzoesisch', 'Französisch'], ['geografie', 'Geografie'], ['geschichte', 'Geschichte'], ['biologie', 'Biologie'], ['chemie', 'Chemie'], ['physik', 'Physik'], ['informatik', 'Informatik'], ['musik', 'Musik'], ['wah', 'Wirtschaft, Arbeit, Haushalt']];
var trListe = document.getElementById('trListe'), trKopf = document.querySelector('.sd-kopf'), trFach = '', trTitel = document.title, darfAuswertenApp = nein;
function goResource(r){ location.hash = r.mtHub ? '' : r.id; }
function goSubject(){ location.hash = ''; }
function trUebersicht(){
  var kachel = function(t){ return '<a class="mt-kachel" href="#' + t.id + '"><span class="mt-kachel-icon" style="background:' + t.grad + '">' + esc(t.icon) + '</span><span class="mt-kachel-text"><b>' + esc(t.name) + '</b><small>' + esc(t.kurz) + '</small><small class="mt-kachel-lv">' + t.levels.length + ' Level</small></span></a>'; };
  trListe.innerHTML = '<div class="sd-filter" role="group" aria-label="Fach wählen">' + [['', 'Alle Fächer']].concat(TR_FACH).map(function(f){ return '<button type="button" data-tf="' + f[0] + '" aria-pressed="' + (f[0] === trFach) + '">' + esc(f[1]) + '</button>'; }).join('') + '</div>' +
    TR_FACH.filter(function(f){ return !trFach || f[0] === trFach; }).map(function(f){ return '<h2 class="sd-fach">' + esc(f[1]) + '</h2><div class="mt-kacheln">' + mtFachTrainer(f[0]).map(kachel).join('') + '</div>'; }).join('');
}
trListe.addEventListener('click', function(e){ var b = e.target.closest('[data-tf]'); if(b){ trFach = b.dataset.tf; trUebersicht(); } });
function trTeilen(t){
  var u = location.origin + location.pathname.replace(/\.html$/, /localhost|127/.test(location.hostname) ? '.html' : '') + '#' + t.id, q = qrcode(0, 'M'); q.addData(u); q.make();
  openModal('<h3>' + esc(t.name) + ' mit der Klasse üben</h3><div class="sd-teil"><div class="sd-qr">' + q.createSvgTag({cellSize:4, margin:2, scalable:true}) + '</div><div><p>QR-Code am Beamer zeigen oder den Link verschicken. Alle üben auf ihrem eigenen Gerät, ohne Anmeldung. Ergebnisse sieht nur, wer übt.</p><input class="modal-input" id="trLink" readonly aria-label="Link zum Trainer"></div></div><div class="modal-actions"><button class="btn btn-ghost btn-sm" id="modalCancel" type="button">Schliessen</button><button class="btn btn-primary btn-sm" id="trKop" type="button">Link kopieren</button></div>', 'modal-wide');
  var l = document.getElementById('trLink'); l.value = u;
  document.getElementById('modalCancel').onclick = closeModal;
  document.getElementById('trKop').onclick = function(){ l.select(); (navigator.clipboard ? navigator.clipboard.writeText(u) : Promise.reject()).catch(function(){ document.execCommand('copy'); }).then(function(){ toast('Link kopiert'); }); };
}
function trZeigen(){
  var t = mtDef(location.hash.slice(1));
  trKopf.hidden = trListe.hidden = !!t; app.hidden = !t; closeModal();
  document.title = t ? t.name + ' | Simple Duck' : trTitel;
  if(!t){ mtT = null; app.innerHTML = ''; return trUebersicht(); }
  renderMtTrainer(mtRes(t));
  var b = document.createElement('button'); b.type = 'button'; b.className = 'btn btn-ghost btn-sm'; b.textContent = 'An die Klasse geben'; b.onclick = function(){ trTeilen(t); };
  app.querySelector('.back-row').appendChild(b); window.scrollTo(0, 0);
}
window.addEventListener('hashchange', trZeigen); trZeigen();
