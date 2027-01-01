// Ersatzschicht für die Original-Werkzeuge aus der Library: Was dort Firebase und die Schulklassen liefern, kommt hier aus dem Browser dieses Geräts.
// Einzige Ausnahme ist das Klassen-Quiz: Es läuft über einen Raum mit PIN (raum.js), der nach dem Quiz gelöscht wird.
var db = {}, app = document.getElementById('app'), AKT_FENSTER = false, AKT_ZIEL = null, KLASSEN = [], SP_MAEDCHEN = [], lsp = {offen:false, session:null}, mio = {}, akt = {}, mit = {}, verlauf = {};
var debtHoverActive = false, debtLoadToken = 0, coinHover = {reset:function(){}};
var sdLies = function(k, d){ try{ var v = JSON.parse(localStorage.getItem('sd_' + k)); return v == null ? d : v; }catch(e){ return d; } };
var sdSetz = function(k, v){ try{ localStorage.setItem('sd_' + k, JSON.stringify(v)); return true; }catch(e){ return false; } };
var klasseRoster = {list:[], loaded:true};
var kzmNachAenderung = function(){}, kzmLoad = function(){ return Promise.resolve([]); }, liveZielInfoHtml = function(){ return ''; };
var nichts = function(){}, nein = function(){ return false; };
var clearOverviewWatchers = nichts, clearSubjectWatchers = nichts, aktFertig = nichts, aktMelden = nichts, aktBelegen = nichts, aktFreigeben = nichts, undoMerken = nichts, kzmAblageVerdrahten = nichts;
var aktIstBuehne = nein, isLeitung = nein, alsSchueler = nein, klasseWriteGuard = nein, istJan = function(){ return true; }, aktBuehnen = function(){ return []; };
var gastFach = function(){ return ''; }, ohneGaeste = function(l){ return l || []; }, loadMeineGruppen = function(){ return Promise.resolve([]); };
var kzmAblageHtml = function(){ return ''; }, kzmAblageLesen = function(){ return null; }, fehlerText = function(e){ return (e && e.message) || 'Unbekannter Fehler'; };
var listenerFehler = function(was, err){ console.error(was, err); };
function bildIconHtml(s, emoji, px){ return '<img class="bild-icon" src="assets/icons/' + s + '.webp" alt="" style="width:' + px + 'px;height:' + px + 'px">'; }

/* ---------- Klassenlisten: nur auf diesem Gerät ---------- */
var sdK = sdLies('klassen', null);
if(!sdK || !sdK.listen){   // Namen aus der ersten Fassung der Tools übernehmen
  sdK = {aktiv:'Meine Klasse', listen:{'Meine Klasse':String(sdLies('namen', '') || '').split(/[\n;]+/).map(function(x){ return x.trim(); }).filter(Boolean)}, weg:[]};
}
var state = {user:{uid:'ich'}, profile:{role:'gast', displayName:'Lehrperson'}, klasse:sdK.aktiv, route:{name:''}};
function klasseLabel(){ return state.klasse; }
function sdNamen(){ return sdK.listen[sdK.aktiv] || []; }
function sdRoster(alle){
  return sdNamen().map(function(n){ return {uid:'n_' + n.toLowerCase().replace(/[^a-zà-ÿ0-9]+/g, '-'), displayName:n, username:n, klasse:sdK.aktiv}; })
    .filter(function(s){ return alle || sdK.weg.indexOf(s.uid) < 0; }).sort(function(a, b){ return a.displayName.localeCompare(b.displayName, 'de'); });
}
function loadStudentRoster(){ return Promise.resolve(sdRoster(true)); }
function mitRoster(){ return Promise.resolve(sdRoster(false)); }
function mitKurz(){ var n = sdNamen().length; return n ? sdK.aktiv + (sdK.weg.length ? ' − ' + sdK.weg.length : '') : 'Namen eingeben'; }
function mitKnopfHtml(id){ return '<button class="kz-tab mit-knopf" id="' + id + '" type="button" title="Klassenliste eingeben oder wechseln">👥 <span>' + esc(mitKurz()) + '</span></button>'; }
function sdListe(text){
  var da = {};
  return text.split(/[\n;,\t]+/).map(function(x){ return x.trim().slice(0, 30); }).filter(function(n){ var k = n.toLowerCase(); if(!n || da[k]) return false; da[k] = 1; return true; }).slice(0, 60);
}
function mitDialog(onChange, onCancel){
  var w = JSON.parse(JSON.stringify(sdK));
  var malen = function(){
    var namen = w.listen[w.aktiv] || [], uid = function(n){ return 'n_' + n.toLowerCase().replace(/[^a-zà-ÿ0-9]+/g, '-'); };
    openModal('<h3>👥 Klassenliste</h3><p class="pr-hinweis">Die Namen bleiben auf diesem Gerät. Wir bekommen sie nie. Vornamen genügen.</p>' +
      '<label class="modal-label" for="sdKl">Klasse</label><div class="sd-reihe"><select id="sdKl" class="modal-input">' + Object.keys(w.listen).map(function(k){ return '<option' + (k === w.aktiv ? ' selected' : '') + '>' + esc(k) + '</option>'; }).join('') + '</select>' +
      '<button class="btn btn-ghost btn-sm" id="sdNeu" type="button">Neue Klasse</button><button class="btn btn-ghost btn-sm" id="sdWeg" type="button">Klasse löschen</button></div>' +
      '<label class="modal-label" for="sdNamen">Namen, einer pro Zeile</label><textarea id="sdNamen" class="fb-textarea" spellcheck="false" autocomplete="off" style="min-height:220px">' + esc(namen.join('\n')) + '</textarea>' +
      (namen.length ? '<div class="modal-label">Heute dabei (antippen = fehlt)</div><div class="mit-dabei sd-dabei">' + namen.map(function(n){ return '<button type="button" class="sd-da' + (w.weg.indexOf(uid(n)) < 0 ? '' : ' fehlt') + '" data-da="' + esc(uid(n)) + '">' + esc(n) + '</button>'; }).join('') + '</div>' : '') +
      '<div class="modal-actions"><button class="btn btn-ghost btn-sm" id="sdAbbr" type="button">Abbrechen</button><button class="btn btn-primary btn-sm" id="sdOk" type="button">Übernehmen</button></div>', 'modal-wide');
    var $ = function(i){ return document.getElementById(i); }, lesen = function(){ w.listen[w.aktiv] = sdListe($('sdNamen').value); };
    $('sdKl').onchange = function(e){ lesen(); w.aktiv = e.target.value; w.weg = []; malen(); };
    $('sdNeu').onclick = function(){ lesen(); uiPrompt('Neue Klasse', '', '', 'Anlegen', function(n){ n = n.slice(0, 24); if(!w.listen[n]) w.listen[n] = []; w.aktiv = n; w.weg = []; setTimeout(malen); }); $('modalCancel').addEventListener('click', function(){ setTimeout(malen); }); };
    $('sdWeg').onclick = function(){ delete w.listen[w.aktiv]; if(!Object.keys(w.listen).length) w.listen['Meine Klasse'] = []; w.aktiv = Object.keys(w.listen)[0]; w.weg = []; malen(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-da]'), function(b){ b.onclick = function(){ var u = b.getAttribute('data-da'), i = w.weg.indexOf(u); if(i < 0) w.weg.push(u); else w.weg.splice(i, 1); b.classList.toggle('fehlt', i < 0); }; });
    $('sdAbbr').onclick = function(){ closeModal(); if(onCancel) onCancel(); };
    $('sdOk').onclick = function(){
      lesen(); closeModal();
      Object.keys(sdK.listen).forEach(function(k){ if(!w.listen[k]) Object.keys(localStorage).forEach(function(s){ if(s.indexOf('sd_doc_k/' + k + '/') === 0) localStorage.removeItem(s); }); });   // gelöschte Klasse: auch ihren Sitzplan
      sdK = w; state.klasse = w.aktiv; sdSetz('klassen', w); try{ localStorage.removeItem('sd_namen'); }catch(e){}
      Array.prototype.forEach.call(document.querySelectorAll('.mit-knopf span'), function(el){ el.textContent = mitKurz(); });
      if(onChange) onChange();
    };
  };
  malen();
}

/* ---------- Ablage: gleiche Aufrufe wie Firestore ---------- */
var sdTeil = function(a){ return a && a.path ? a.path : typeof a === 'string' ? a : ''; };
function collection(){ return {path:Array.prototype.map.call(arguments, sdTeil).filter(Boolean).join('/')}; }
function doc(){ var r = collection.apply(null, arguments); if(arguments.length === 1) r.path += '/' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); r.id = r.path.split('/').pop(); return r; }
function kcol(){ return {path:['k', state.klasse].concat(Array.prototype.slice.call(arguments)).join('/')}; }
function kdoc(a, b){ return doc(kcol(a), b); }
kcol = (function(alt){ return function(a){ return a === 'quizzes' ? {path:'quizzes'} : alt.apply(null, arguments); }; })(kcol);   // eigene Quizze gelten für alle Klassen
function serverTimestamp(){ return Date.now(); }
function arrayUnion(){ return {__union:Array.prototype.slice.call(arguments)}; }
var sdObj = function(x){ return !!x && typeof x === 'object' && !Array.isArray(x); };
function sdMische(alt, neu, tief){
  var o = tief && sdObj(alt) ? Object.assign({}, alt) : {};
  Object.keys(neu).forEach(function(k){
    var v = neu[k];
    o[k] = sdObj(v) && v.__union ? (Array.isArray(o[k]) ? o[k] : []).concat(v.__union.filter(function(x){ return (o[k] || []).indexOf(x) < 0; })) : sdObj(v) && tief ? sdMische(o[k], v, true) : v;
  });
  return o;
}
var sdRaumPfad = function(r){ var m = /\/quizSessions\/(aktiv|spiel)(?:\/(.*))?$/.exec(r.path); return !m ? null : m[1] === 'spiel' ? (m[2] ? 'spiel' + m[2] : 'spiel') : m[2] || 's'; };   // Raum: s + spieler + antworten (Quiz), spiel + spielantworten (Live-Spiele)
var sdSnap = function(id, d){ return {id:id, ref:null, metadata:{fromCache:false}, exists:function(){ return d != null; }, data:function(){ return d; }}; };
var sdViele = function(pfad, l){ var s = l.map(function(x){ var e = sdSnap(x.id, x.d); e.ref = {path:pfad + '/' + x.id}; return e; }); return {docs:s, size:s.length, empty:!s.length, metadata:{fromCache:false}, forEach:function(f){ s.forEach(f); }}; };
function getDoc(r){ var p = sdRaumPfad(r); return p ? Raum.ruf('lies', p).then(function(d){ return sdSnap(r.id, d); }) : Promise.resolve(sdSnap(r.id, sdLies('doc_' + r.path, null))); }
function setDoc(r, d, o){
  var p = sdRaumPfad(r); if(p) return Raum.setz(p, d, !!(o && o.merge));
  return sdSetz('doc_' + r.path, sdMische(sdLies('doc_' + r.path, null), d, !!(o && o.merge))) ? Promise.resolve() : Promise.reject(new Error('Der Speicher dieses Browsers ist voll oder gesperrt.'));
}
function updateDoc(r, d){ return setDoc(r, d, {merge:true}); }
function deleteDoc(r){ var p = sdRaumPfad(r); if(p) return Raum.ruf('weg', p); try{ localStorage.removeItem('sd_doc_' + r.path); }catch(e){} return Promise.resolve(); }
function getDocs(c){
  var p = sdRaumPfad(c); if(p) return Raum.ruf('liste', p).then(function(l){ return sdViele(c.path, l); });
  var v = 'sd_doc_' + c.path + '/', l = [];
  Object.keys(localStorage).forEach(function(k){ if(k.indexOf(v) === 0 && k.slice(v.length).indexOf('/') < 0) l.push({id:k.slice(v.length), d:sdLies(k.slice(3), {})}); });
  return Promise.resolve(sdViele(c.path, l));
}
function onSnapshot(r, cb){ var p = sdRaumPfad(r); return p ? Raum.hoer(p, function(d){ cb(Array.isArray(d) ? sdViele(r.path, d) : sdSnap(r.id, d)); }) : nichts; }
function writeBatch(){ var l = []; return {set:function(r, d, o){ l.push(function(){ return setDoc(r, d, o); }); }, update:function(r, d){ l.push(function(){ return updateDoc(r, d); }); }, delete:function(r){ l.push(function(){ return deleteDoc(r); }); }, commit:function(){ return Promise.all(l.map(function(f){ return f(); })); }}; }

/* ---------- Seiten ---------- */
function renderChrome(html){ app.innerHTML = html; }
function render(){ if(window.sdSeite) window.sdSeite(); }
function liveZielLaden(){ return sdRaumAuf().then(function(){ return {klassen:[state.klasse], nur:null, liste:null, text:''}; }); }
SPIEL_ARTEN = Object.assign({quiz:{icon:'🎮', name:'Klassen-Quiz', min:1, wo:'📱 Geräte', kurz:'Alle machen mit PIN auf dem eigenen Gerät mit.'}}, {bingo:SPIEL_ARTEN.bingo, buzzer:SPIEL_ARTEN.buzzer, preis:SPIEL_ARTEN.preis, drei:SPIEL_ARTEN.drei, schiffe:SPIEL_ARTEN.schiffe});
spielStarten = function(art, titel, fragen){
  if(art === 'quiz') quizStartDialog({id:sdQuizId, title:titel, questions:fragen.map(function(f){ return Object.assign({sec:25}, f); })});
  else if(art === 'bingo') bingoSetup(titel, fragen);
  else if(art === 'buzzer') buzzerSetup(titel, fragen);
  else tspSetup(art, titel, fragen);
};
var sdQuizId = '';
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('[data-start],[data-klasse]');
  if(!b) return;
  if(b.hasAttribute('data-klasse')) return mitDialog(function(){ if(state.route.name) render(); });
  var s = b.getAttribute('data-start');
  if(s === 'slf') openSlfSpiel(); else if(s === 'gruppen') openGruppen(); else if(/^(ruhe|dran|wuerfel|rad)$/.test(s)) openBeamerTools(s);
});

/* ---------- Bühne: farbige Strahlen wie beim Quiz auch für Ruhephase, Zufall und Gruppen; jede Seite zeigt oben nur ihre eigenen Werkzeuge ---------- */
openOverlay = (function(alt){ return function(html, zu, kl){
  kl = kl || '';
  var k = document.querySelector('.sd-kopf'), f = k && /duck-\w+/.exec(k.className);
  if(/kz-overlay-beamer/.test(kl) && !/(^|\s)duck(\s|$)/.test(kl)) kl += ' duck ' + (f ? f[0] : 'duck-blau') + ' sd-buehne';
  var o = alt(html, zu, kl), ruhe = !!document.querySelector('[data-start="ruhe"]');
  Array.prototype.forEach.call(o.el.querySelectorAll('.kz-bar .kz-tab[data-tab]'), function(b){
    var t = b.getAttribute('data-tab');
    if(ruhe && t === 'ruhe'){ var s = document.createElement('div'); s.className = 'kz-bar-title'; s.textContent = '⏱ Ruhephase'; b.parentNode.insertBefore(s, b); }
    if(ruhe || t === 'ruhe') b.hidden = true;
  });
  return o;
}; })(openOverlay);
