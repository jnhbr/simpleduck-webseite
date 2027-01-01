// Sichern / Laden: schreibt alles, was die Tools auf diesem Gerät gespeichert haben, in eine Datei und liest sie auf einem anderen Gerät ein. Nichts verlässt den Browser.
(function(){
  var ERLAUBT = /^(sd_klassen|sd_namen|sd_namen_zeigen|sd_doc_.+|sd_turnier|libmt_[a-z0-9_]+|hl_dran_fair|hl_en_rekord_.+)$/, dlg;
  var lies = function(s, d){ try{ var v = JSON.parse(s); return v == null ? d : v; }catch(e){ return d; } };
  var obj = function(x){ return !!x && typeof x === 'object' && !Array.isArray(x); };
  var hole = function(){ var o = {}; try{ Object.keys(localStorage).forEach(function(k){ if(ERLAUBT.test(k)) o[k] = localStorage.getItem(k); }); }catch(e){} return o; };
  var listen = function(d){ var k = lies(d.sd_klassen, null), l = obj(k) && obj(k.listen) ? k.listen : {}; if(!Object.keys(l).length && lies(d.sd_namen, '')) l = {'Meine Klasse':String(lies(d.sd_namen, '')).split(/[\n;]+/)}; return l; };
  // Dateien können von anderen stammen: nur bekannte Felder, und HTML-Zeichen nur in Texten, die die Werkzeuge selbst entschärfen
  var putz = function(v, feld, tief){
    if(typeof v === 'string') return /^(title|q|a)$/.test(feld) ? v.slice(0, 5000) : v.replace(/[<>"`]/g, '').slice(0, 5000);
    if(Array.isArray(v)) return tief > 12 ? [] : v.map(function(x){ return putz(x, feld, tief + 1); });
    if(obj(v)){ var o = {}; if(tief < 12) Object.keys(v).forEach(function(k){ if(k !== '__proto__') o[k.replace(/[<>"`]/g, '')] = putz(v[k], k, tief + 1); }); return o; }
    return v;
  };
  function pruefe(text){
    var d = lies(text, null); if(!obj(d) || d.art !== 'simple-duck-tools' || !obj(d.daten)) throw new Error('Das ist keine Sicherung von Simple Duck.');
    if(d.version !== 1) throw new Error('Diese Sicherung ist neuer als die Seite. Lade die Seite neu und versuch es nochmals.');
    var o = {docs:{}, klassen:{}, aktiv:'', rest:{}}, l = listen(d.daten);
    Object.keys(l).slice(0, 60).forEach(function(k){
      var n = k.replace(/[<>"`]/g, '').slice(0, 24); if(!n || n === '__proto__' || !Array.isArray(l[k])) return;
      o.klassen[n] = l[k].filter(function(x){ return typeof x === 'string'; }).map(function(x){ return x.replace(/[<>"`]/g, '').trim().slice(0, 30); }).filter(Boolean).slice(0, 60);
    });
    var k = lies(d.daten.sd_klassen, {}); o.aktiv = o.klassen[k.aktiv] ? k.aktiv : Object.keys(o.klassen)[0] || '';
    Object.keys(d.daten).forEach(function(s){
      if(!ERLAUBT.test(s) || /^sd_(klassen|namen)$/.test(s)) return;
      var v = lies(d.daten[s], null); if(v == null) return;
      if(s.indexOf('sd_doc_') !== 0){ if(/^libmt_/.test(s) ? (typeof v === 'number' && v >= 0 && v < 1e6) : typeof v === 'object') o.rest[s] = JSON.stringify(putz(v, '', 0)); return; }
      if(!obj(v) || (s.indexOf('sd_doc_quizzes/') === 0 && !(typeof v.title === 'string' && Array.isArray(v.questions) && v.questions.every(function(f){ return obj(f) && typeof f.q === 'string' && (v.art === 'schaetz' ? typeof f.w === 'number' : Array.isArray(f.a)); })))) return;
      o.docs[s.replace(/[<>"`]/g, '')] = JSON.stringify(putz(v, '', 0));
    });
    return o;
  }
  function schreibe(o){
    var alt = hole(), da = listen(alt), neu = {};
    Object.keys(da).forEach(function(k){ neu[k] = da[k]; });
    if(neu['Meine Klasse'] && !neu['Meine Klasse'].length && !Object.keys(alt).some(function(s){ return s.indexOf('sd_doc_k/Meine Klasse/') === 0; })) delete neu['Meine Klasse'];
    try{
      Object.keys(o.klassen).forEach(function(k){ neu[k] = o.klassen[k]; Object.keys(alt).forEach(function(s){ if(s.indexOf('sd_doc_k/' + k + '/') === 0) localStorage.removeItem(s); }); });
      Object.keys(o.docs).forEach(function(s){ localStorage.setItem(s, o.docs[s]); });
      Object.keys(o.rest).forEach(function(s){ localStorage.setItem(s, o.rest[s]); });
      if(Object.keys(o.klassen).length){ localStorage.setItem('sd_klassen', JSON.stringify({aktiv:o.aktiv, listen:neu, weg:[]})); localStorage.removeItem('sd_namen'); }
    }catch(e){   // Speicher voll: alles wie vorher
      Object.keys(hole()).forEach(function(s){ localStorage.removeItem(s); }); Object.keys(alt).forEach(function(s){ localStorage.setItem(s, alt[s]); });
      throw new Error('Der Speicher dieses Browsers ist voll oder gesperrt. Es wurde nichts geändert.');
    }
  }
  var zahl = function(n, e, m){ return n + ' ' + (n === 1 ? e : m); };
  var inhalt = function(klassen, docs){
    var n = Object.keys(klassen).filter(function(k){ return klassen[k].length; }), q = docs.filter(function(s){ return s.indexOf('sd_doc_quizzes/') === 0; }).length, t = [];
    if(n.length) t.push(zahl(n.length, 'Klassenliste', 'Klassenlisten') + ' (' + n.join(', ') + ')'); if(q) t.push(zahl(q, 'eigenes Quiz', 'eigene Quizze'));
    if(docs.length > q) t.push('Sitzpläne, Übungsstand und Einstellungen'); return t;
  };
  var el = function(tag, text, kl){ var e = document.createElement(tag); if(text) e.textContent = text; if(kl) e.className = kl; if(tag === 'button') e.type = 'button'; return e; };
  function zeige(teile){ dlg.textContent = ''; teile.forEach(function(t){ dlg.appendChild(t); }); }
  function reihe(){ var r = el('div', '', 'sd-sreihe'); Array.prototype.forEach.call(arguments, function(b){ r.appendChild(b); }); return r; }
  function start(fehler){
    var d = hole(), t = inhalt(listen(d), Object.keys(d).filter(function(s){ return s.indexOf('sd_doc_') === 0; }));
    var sich = el('button', 'Datei sichern', 'btn btn-primary'), lad = el('button', 'Datei laden', 'btn btn-ghost'), zu = el('button', 'Schliessen', 'btn btn-ghost'), f = el('input');
    f.type = 'file'; f.accept = '.json,application/json'; f.hidden = true; f.id = 'sdDatei'; sich.disabled = !t.length;
    sich.onclick = function(){
      var j = new Date(), p = function(n){ return (n < 10 ? '0' : '') + n; }, a = el('a'), u = URL.createObjectURL(new Blob([JSON.stringify({art:'simple-duck-tools', version:1, vom:j.toISOString(), daten:hole()})], {type:'application/json'}));
      a.href = u; a.download = 'simple-duck_' + j.getFullYear() + '-' + p(j.getMonth() + 1) + '-' + p(j.getDate()) + '.json'; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function(){ URL.revokeObjectURL(u); }, 60000);
      m.textContent = 'Die Datei liegt jetzt bei deinen Downloads.'; m.className = 'sd-gut';
    };
    lad.onclick = function(){ f.click(); }; zu.onclick = function(){ dlg.close(); };
    f.onchange = function(){ var x = f.files[0]; if(!x) return; if(x.size > 6e6) return start('Diese Datei ist zu gross.'); var r = new FileReader(); r.onload = function(){ try{ frage(pruefe(r.result)); }catch(e){ start(e.message); } }; r.onerror = function(){ start('Die Datei lässt sich nicht lesen.'); }; r.readAsText(x); };
    var m = el('p', fehler || '', 'sd-fehler'); m.setAttribute('role', 'status');
    zeige([el('h2', 'Sichern und laden'), el('p', 'Sichere deine Klassenlisten, Sitzpläne und eigenen Quizze als Datei und lade sie auf einem anderen Gerät. Wir bekommen die Datei nie.'),
      el('p', t.length ? 'Auf diesem Gerät: ' + t.join(', ') + '.' : 'Auf diesem Gerät ist noch nichts gespeichert.'), reihe(sich, lad, zu), m,
      el('p', 'In der Datei stehen die Namen deiner Klasse lesbar. Bewahre sie auf wie eine Klassenliste.', 'sd-klein'),
      el('p', 'Tipp: Sichere vor den Ferien. Manche Browser, zum Beispiel Safari, löschen gespeicherte Daten, wenn du eine Seite länger nicht öffnest.', 'sd-klein'), f]);
  }
  function frage(o){
    var t = inhalt(o.klassen, Object.keys(o.docs)), da = listen(hole()), doppelt = Object.keys(o.klassen).filter(function(k){ return da[k] && da[k].length; });
    if(!t.length) return start('In dieser Datei ist nichts gespeichert.');
    var ja = el('button', doppelt.length ? 'Laden und ersetzen' : 'Laden', 'btn btn-primary'), nein = el('button', 'Abbrechen', 'btn btn-ghost');
    ja.onclick = function(){ try{ schreibe(o); }catch(e){ return start(e.message); } location.reload(); }; nein.onclick = function(){ start(); };
    zeige([el('h2', 'Diese Datei laden?'), el('p', 'Darin: ' + t.join(', ') + '.'), el('p', doppelt.length ? 'Schon auf diesem Gerät: ' + doppelt.join(', ') + '. Liste und Sitzplan werden durch die Datei ersetzt. Alles andere bleibt.' : 'Was schon auf diesem Gerät ist, bleibt erhalten.'), reihe(ja, nein)]); ja.focus();
  }
  document.addEventListener('click', function(e){
    if(!(e.target.closest && e.target.closest('[data-sichern]'))) return;
    if(!dlg){ dlg = el('dialog', '', 'sd-sichern'); dlg.setAttribute('aria-label', 'Sichern und laden'); document.body.appendChild(dlg); }
    start(); dlg.showModal();
  });
})();
