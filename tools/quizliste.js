// Auswahl der Quizze: geprüfte Fragen (fragen.js) und eigene Quizze dieses Geräts. Spiel, Editor und Textimport sind die Originale.
function loadQuizList(){
  getDocs(kcol('quizzes')).then(function(snap){
    var eigene = [], fertige = FRAGEN.map(function(q){ return {id:'sd' + q.id, title:q.titel, fach:q.fach, questions:q.fragen.map(function(f){ return {q:f[0], a:f[1], c:f[2], fix:f[1].length === 2, sec:25}; })}; });
    snap.forEach(function(d){ if(!d.data().art) eigene.push(Object.assign({id:d.id}, d.data())); });
    eigene.sort(function(a, b){ return (b.createdAt || 0) - (a.createdAt || 0); });
    var karte = function(q, eigen){ var n = q.questions.length; return '<div class="card qz-row"><div class="qz-row-body"><h3>' + esc(q.title) + '</h3><div class="qz-row-meta">' + n + ' Frage' + (n === 1 ? '' : 'n') + '</div></div><div class="qz-row-actions">' +
      '<button class="btn btn-primary btn-sm" data-sp="' + esc(q.id) + '" type="button">▶︎ Spielen</button>' + (eigen ? '<button class="btn btn-ghost btn-sm" data-ed="' + esc(q.id) + '" type="button">Bearbeiten</button><button class="btn btn-danger btn-sm" data-del="' + esc(q.id) + '" type="button">Löschen</button>' : '') + '</div></div>'; };
    var faecher = []; fertige.forEach(function(q){ if(faecher.indexOf(q.fach) < 0) faecher.push(q.fach); });
    document.getElementById('qzList').innerHTML = (eigene.length ? '<h2 class="sd-fach">Eigene Quizze</h2><div class="sd-quizze">' + eigene.map(function(q){ return karte(q, true); }).join('') + '</div>' : '') +
      faecher.map(function(f){ return '<h2 class="sd-fach">' + esc(f) + '</h2><div class="sd-quizze">' + fertige.filter(function(q){ return q.fach === f; }).map(function(q){ return karte(q); }).join('') + '</div>'; }).join('');
    var finde = function(id){ return eigene.concat(fertige).filter(function(q){ return q.id === id; })[0]; };
    document.getElementById('qzList').onclick = function(e){
      var b = e.target.closest('button'); if(!b) return;
      if(b.dataset.sp){ var q = finde(b.dataset.sp); sdQuizId = q.id; spielWahl(q.title, q.questions); }
      else if(b.dataset.ed) openQuizEditor(finde(b.dataset.ed));
      else if(b.dataset.del) uiConfirm('Quiz löschen?', 'Das Quiz wird auf diesem Gerät entfernt.', 'Löschen', function(){ deleteDoc(kdoc('quizzes', b.dataset.del)).then(loadQuizList); }, true);
    };
  });
}
document.getElementById('qzNew').onclick = function(){ openQuizEditor(null); };
document.getElementById('qzImport').onclick = function(){ openQuizImport(); };
loadQuizList();
