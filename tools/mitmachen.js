// Schülergerät: PIN, dann Name aus der Liste oder ein eigener. Danach läuft die Original-Ansicht der Library.
state.profile = {role:'student', displayName:''};
var mm = {pin:'', namen:[], weg:{}, fertig:'', drin:false, was:'Quiz'};
function mmGeheim(pin){ var k = 'sd_raum_' + pin, g = ''; try{ g = sessionStorage.getItem(k) || ''; }catch(e){} if(!g){ g = Array.from(crypto.getRandomValues(new Uint8Array(16)), function(b){ return b.toString(16).padStart(2, '0'); }).join(''); try{ sessionStorage.setItem(k, g); }catch(e){} } return g; }
function mmPin(meldung){
  renderChrome('<form class="sd-mm" id="mmF"><h1>Mitmachen</h1><label for="mmPin">PIN vom Beamer</label><input id="mmPin" inputmode="numeric" autocomplete="off" maxlength="7" placeholder="123 456" value="' + esc(mm.pin) + '"><p class="sd-fehler" role="alert">' + esc(meldung || '') + '</p><button class="btn btn-primary">Weiter</button></form>');
  document.getElementById('mmF').onsubmit = function(e){ e.preventDefault(); var p = document.getElementById('mmPin').value.replace(/\D/g, ''); if(p.length !== 6) return mmPin('Die PIN hat 6 Ziffern.'); mmRein(p); };
  document.getElementById('mmPin').focus();
}
function mmRein(pin){
  mm.pin = pin; renderChrome('<div class="sd-mm"><h1>Einen Moment …</h1></div>');
  Raum.verbinde(pin, 'sus', mmGeheim(pin)).then(function(uid){
    state.user.uid = uid;
    stopQuizWatcher(); startQuizWatcher();
    return getDoc(doc(quizPlayersCol(), uid));
  }).then(function(snap){
    if(snap.exists()){ state.profile.displayName = snap.data().name; return mmLos(); }   // nach einem Neuladen gleich weiter
    Raum.hoer('namen', function(d){ mm.namen = (d && d.l) || []; mmName(); });
    Raum.hoer('spieler', function(l){ mm.weg = {}; l.forEach(function(x){ mm.weg[String(x.d.name).toLowerCase()] = 1; }); if(mm.namen.length) mmName(); });
  }).catch(function(e){ mmPin(e.message); });
}
function mmName(meldung){
  if(state.route.name === 'quizplay' || mm.fertig || mm.drin) return;
  if(meldung != null) mm.meld = meldung;
  var alt = document.getElementById('mmName'), wert = alt ? alt.value : '', fokus = alt && document.activeElement === alt;
  renderChrome('<form class="sd-mm" id="mmF"><h1>Wer bist du?</h1>' + (mm.namen.length ? '<div class="sd-namen">' + mm.namen.map(function(n, i){ return '<button type="button" class="btn btn-ghost" data-nm="' + i + '"' + (mm.weg[n.toLowerCase()] ? ' disabled' : '') + '>' + esc(n) + '</button>'; }).join('') + '</div><label for="mmName">Oder ein eigener Name</label>' : '<label for="mmName">Dein Name im Spiel</label>') +
    '<input id="mmName" maxlength="20" autocomplete="off"><p class="sd-fehler" role="alert">' + esc(mm.meld || '') + '</p><button class="btn btn-primary">Mitspielen</button><p>Dein Name und deine Punkte werden nach dem Spiel gelöscht.</p></form>');
  var f = document.getElementById('mmName'); f.value = wert; if(fokus || !mm.namen.length) f.focus();
  document.getElementById('mmF').onsubmit = function(e){ e.preventDefault(); mmNimm(f.value.trim()); };
  Array.prototype.forEach.call(document.querySelectorAll('[data-nm]'), function(b){ b.onclick = function(){ mmNimm(mm.namen[+b.dataset.nm]); }; });
}
function mmNimm(n){
  if(!n) return mmName('Bitte gib einen Namen ein.');
  setDoc(doc(quizPlayersCol(), state.user.uid), {name:n, score:0, correct:0}).then(function(){ return getDoc(doc(quizPlayersCol(), state.user.uid)); })
    .then(function(s){ state.profile.displayName = s.data().name; mmLos(); }).catch(function(e){ mmName(e.message); });
}
function mmLos(){ mm.drin = true; startLspWatcher(); if(quizIsRunning(quizLive.session)) joinQuiz(); else if(lspLaeuft(lsp.session)){ mm.was = 'Spiel'; if(!lsp.offen) openLspS(); app.innerHTML = ''; } else setTimeout(function(){ if(!mm.fertig) mmLos(); }, 400); }
function mmEnde(t, p){ if(mm.fertig) return; mm.fertig = t; state.route = {name:''}; lsp.offen = false; clearInterval(lsp.sTick); lsp.sTick = null; if(lsp.unsub){ lsp.unsub(); lsp.unsub = null; } closeModal(); try{ sessionStorage.removeItem('sd_raum_' + mm.pin); }catch(e){} try{ if(document.fullscreenElement) document.exitFullscreen(); }catch(e){} Raum.trenne(); renderChrome('<div class="sd-mm"><h1>' + esc(t) + '</h1><p>' + esc(p) + '</p><button class="btn btn-primary" id="mmNeu" type="button">Neue PIN eingeben</button></div>'); document.getElementById('mmNeu').onclick = function(){ mm = {pin:'', namen:[], weg:{}, fertig:'', drin:false, was:'Quiz'}; history.replaceState(null, '', location.pathname); mmPin(); }; }
Raum.ende = function(grund){ if(grund === 'raus') mmEnde('Du bist nicht mehr dabei', 'Deine Lehrperson hat deinen Namen entfernt. Du kannst mit einem anderen Namen wieder mitmachen.'); else mmEnde('Das ' + mm.was + ' ist zu Ende', 'Dein Name und deine Punkte sind gelöscht.'); };
closeModal = (function(alt){ return function(){ if(!lsp.offen) alt(); }; })(closeModal);   // ein Tipp neben das Spiel schliesst es nicht
window.sdSeite = function(){ if(state.route.name === 'quizplay') return renderQuizPlay(); if(quizIsRunning(quizLive.session)) mmEnde('Du hast das Quiz verlassen', 'Mit derselben PIN kannst du neu einsteigen.'); else if(Raum.zu || !quizLive.session) mmEnde('Das Quiz ist zu Ende', 'Dein Name und deine Punkte sind gelöscht.'); else mmEnde('Das Quiz ist zu Ende', 'Dein Name und deine Punkte sind gelöscht.'); };
(function(){ var p = location.hash.replace(/\D/g, ''); if(p.length === 6) mmRein(p); else mmPin(); })();
