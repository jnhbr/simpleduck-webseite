// Live-Spiele: Auswahl der Schätz-Sets und Fragen. Spiele, Bühne und Schüleransicht sind die Originale.
var lsSets = [], lsQuizze = [];
function lsMin(art, q){ return art === 'bingo' ? bingoPool(q.questions).length >= 9 : q.questions.length >= 3; }
function lsLaden(){
  getDocs(kcol('quizzes')).then(function(snap){
    var eigene = []; snap.forEach(function(d){ eigene.push(Object.assign({id:d.id, eigen:true}, d.data())); });
    eigene.sort(function(a, b){ return (b.createdAt || 0) - (a.createdAt || 0); });
    lsSets = eigene.filter(function(q){ return q.art === 'schaetz'; }).concat(SCHAETZ.map(function(s, i){ return {id:'f' + i, title:s[0], questions:s[1].map(function(f){ return {q:f[0], w:f[1], e:f[2] || ''}; })}; }));
    lsQuizze = eigene.filter(function(q){ return !q.art; }).concat(FRAGEN.map(function(q){ return {id:'sd' + q.id, title:q.titel, fach:q.fach, questions:q.fragen.map(function(f){ return {q:f[0], a:f[1], c:f[2], fix:f[1].length === 2, sec:25}; })}; }));
    document.getElementById('lsSets').innerHTML = lsSets.map(function(q){ return '<div class="card qz-row"><div class="qz-row-body"><h3>' + esc(q.title) + '</h3><div class="qz-row-meta">' + q.questions.length + ' Schätzfragen</div></div><div class="qz-row-actions"><button class="btn btn-primary btn-sm" data-ls-start="' + esc(q.id) + '" type="button">▶︎ Spielen</button>' + (q.eigen ? '<button class="btn btn-ghost btn-sm" data-ls-ed="' + esc(q.id) + '" type="button">Bearbeiten</button><button class="btn btn-danger btn-sm" data-ls-del="' + esc(q.id) + '" type="button">Löschen</button>' : '') + '</div></div>'; }).join('');
  });
}
function lsFragen(art){   // Fragen-Set für Bingo oder Buzzer wählen
  var l = lsQuizze.filter(function(q){ return lsMin(art, q); }), faecher = [];
  l.forEach(function(q){ var f = q.eigen ? 'Eigene Quizze' : q.fach; if(faecher.indexOf(f) < 0) faecher.push(f); });
  openModal('<h3>Welche Fragen?</h3><div class="sd-wahl">' + faecher.map(function(f){ return '<h4>' + esc(f) + '</h4>' + l.filter(function(q){ return (q.eigen ? 'Eigene Quizze' : q.fach) === f; }).map(function(q){ return '<button class="btn btn-ghost" type="button" data-lsq="' + l.indexOf(q) + '">' + esc(q.title) + '<small>' + (art === 'bingo' ? bingoPool(q.questions).length + ' Begriffe' : q.questions.length + ' Fragen') + '</small></button>'; }).join(''); }).join('') + '</div><div class="modal-actions"><button class="btn btn-ghost btn-sm" id="modalCancel" type="button">Abbrechen</button></div>', 'modal-wide');
  document.getElementById('modalCancel').onclick = closeModal;
  Array.prototype.forEach.call(modalEl.querySelectorAll('[data-lsq]'), function(b){ b.onclick = function(){ var q = l[+b.dataset.lsq]; closeModal(); (art === 'bingo' ? bingoSetup : buzzerSetup)(q.title, q.questions); }; });
}
function lsZeit(titel, fragen){
  openModal('<h3>🎯 ' + esc(titel) + '</h3><p class="pr-hinweis">' + (fragen.length ? fragen.length + ' Fragen. ' : 'Du tippst Frage und Lösung selbst ein. ') + 'Alle schätzen auf ihrem Gerät. Am nächsten dran gibt 3 Punkte, dann 2, dann 1.</p><label class="modal-label" for="lsSek">Zeit pro Frage</label><select id="lsSek" class="modal-input">' + [15, 20, 30, 45, 60].map(function(x){ return '<option value="' + x + '"' + (x === 30 ? ' selected' : '') + '>' + x + ' Sekunden</option>'; }).join('') + '</select><div class="modal-actions"><button class="btn btn-ghost btn-sm" id="modalCancel" type="button">Abbrechen</button><button class="btn btn-primary btn-sm" id="lsGo" type="button">▶︎ Spiel starten</button></div>', 'modal-wide');
  document.getElementById('modalCancel').onclick = closeModal;
  document.getElementById('lsGo').onclick = function(){ var s = +document.getElementById('lsSek').value; closeModal(); schaetzStart(titel, fragen, s); };
}
document.querySelector('.sd-main').addEventListener('click', function(e){
  var b = e.target.closest('button'); if(!b) return; var d = b.dataset, f = function(id){ return lsSets.filter(function(q){ return q.id === id; })[0]; };
  if(d.lsStart){ var q = f(d.lsStart); lsZeit(q.title, q.questions); }
  else if(d.lsEd) openSchaetzEditor(f(d.lsEd), null, lsLaden);
  else if(d.lsDel) uiConfirm('Schätz-Set löschen?', 'Das Set wird auf diesem Gerät entfernt.', 'Löschen', function(){ deleteDoc(kdoc('quizzes', d.lsDel)).then(lsLaden); }, true);
  else if(d.ls2 === 'neu') openSchaetzEditor(null, null, lsLaden);
  else if(d.ls2 === 'spontan') lsZeit('Schätzmeister', []);
  else if(d.ls2 === 'muendlich') buzzerSetup('Buzzer', []);
  else if(d.ls2) lsFragen(d.ls2);
});
lsLaden();
