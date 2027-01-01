// Verbindung zum Quiz-Raum. Der Raum lebt nur im Arbeitsspeicher des Servers und verschwindet nach dem Quiz.
var RAUM_ADRESSE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? 'http://localhost:8750' : 'https://simpleduck-raum.jnhbr97.workers.dev';
var Raum = {ws:null, pin:'', rolle:'', geheim:'', uid:'', nr:0, warten:{}, hoerer:{}, zu:true, begonnen:false, versuch:0,
  verbinde:function(pin, rolle, geheim){
    Raum.trenne(); Object.assign(Raum, {pin:pin, rolle:rolle, geheim:geheim, zu:false, begonnen:false, versuch:0, hoerer:{}});
    return new Promise(function(ok, nein){ Raum.auf(ok, nein); });
  },
  auf:function(ok, nein){
    var ws = Raum.ws = new WebSocket(RAUM_ADRESSE.replace(/^http/, 'ws') + '/raum/' + Raum.pin), fertig = false;
    ws.onopen = function(){ ws.send(JSON.stringify({a:'hallo', rolle:Raum.rolle, geheim:Raum.geheim})); };
    ws.onmessage = function(e){
      var m = JSON.parse(e.data);
      if(m.hallo){ fertig = true; Raum.versuch = 0; Raum.uid = m.hallo; Object.keys(Raum.hoerer).forEach(function(p){ ws.send(JSON.stringify({a:'hoer', p:p})); }); if(ok) ok(m.hallo); return; }
      if(m.n){ var w = Raum.warten[m.n]; delete Raum.warten[m.n]; if(w){ if(m.f) w[1](new Error(m.f)); else w[0](m.d); } return; }
      if(m.p === 's' && m.d && m.d.lebt) m.d.lebt = Date.now();   // eigene Uhr: fremde Geräte-Uhren gehen oft falsch
      if(m.p === 'spielantworten') m.d.forEach(function(x){ var t = x.d.at; x.d.at = {toMillis:function(){ return t; }, valueOf:function(){ return t; }}; });   // die Spiele erwarten die Zeit des Servers in dieser Form
      (Raum.hoerer[m.p] || []).forEach(function(f){ f(m.d); });
    };
    ws.onclose = function(e){
      if(ws !== Raum.ws) return;
      Object.keys(Raum.warten).forEach(function(n){ Raum.warten[n][1](new Error('Verbindung unterbrochen')); }); Raum.warten = {};
      if(e.code >= 4000){ Raum.zu = true; if(!fertig && nein) nein(new Error(e.reason)); else if(Raum.ende) Raum.ende(e.reason); return; }
      if(!fertig && nein && Raum.versuch > 1){ Raum.zu = true; nein(new Error('Der Quiz-Server ist nicht erreichbar.')); return; }
      if(!Raum.zu) setTimeout(function(){ if(!Raum.zu && ws === Raum.ws) Raum.auf(ok && !fertig ? ok : null, fertig ? null : nein); }, Math.min(8000, 500 * Math.pow(2, Raum.versuch++)));
    };
  },
  ruf:function(a, p, d, m){
    if(!Raum.ws || Raum.ws.readyState !== 1) return Promise.reject(new Error('Keine Verbindung'));
    var n = ++Raum.nr; return new Promise(function(ok, f){ Raum.warten[n] = [ok, f]; Raum.ws.send(JSON.stringify({n:n, a:a, p:p, d:d, m:m})); });
  },
  setz:function(p, d, misch){
    if(Raum.zu) return Promise.resolve();
    var r = Raum.ruf('setz', p, d, misch);
    if((p === 's' && d.state === 'lobby') || (p === 'spiel' && d.phase === 'lobby')) Raum.begonnen = true;
    if(((p === 's' && d.state === 'idle') || (p === 'spiel' && d.aktiv === false)) && Raum.begonnen) r = r.then(function(){ return Raum.ruf('ende'); }).catch(nichts).then(Raum.trenne);   // Quiz beendet: Raum sofort löschen
    return r;
  },
  hoer:function(p, f){
    if(!Raum.hoerer[p]) Raum.hoerer[p] = [];
    Raum.hoerer[p].push(f); if(Raum.ws && Raum.ws.readyState === 1 && Raum.uid) Raum.ws.send(JSON.stringify({a:'hoer', p:p}));
    return function(){ Raum.hoerer[p] = (Raum.hoerer[p] || []).filter(function(x){ return x !== f; }); };
  },
  trenne:function(){ Raum.zu = true; Raum.uid = ''; var w = Raum.ws; Raum.ws = null; if(w) try{ w.close(); }catch(e){} }
};
// Lehrgerät: neuen Raum öffnen. Die Klassenliste geht nur mit, wenn das die Lehrperson so gewählt hat.
function sdRaumAuf(){
  if(RAUM_ADRESSE.indexOf('http') !== 0) return Promise.reject(new Error('Quiz-Server fehlt'));
  return fetch(RAUM_ADRESSE + '/neu', {method:'POST'}).then(function(r){ if(!r.ok) throw new Error('Server ' + r.status); return r.json(); }).then(function(r){
    stopQuizWatcher();
    return Raum.verbinde(r.pin, 'lp', r.geheim);
  }).then(function(){ startQuizWatcher(); if(lsp.unsub !== undefined){ if(lsp.unsub) lsp.unsub(); lsp.unsub = null; lsp.session = null; startLspWatcher(); } return sdLies('namen_zeigen', false) ? Raum.ruf('setz', 'namen', {l:sdRoster(false).map(function(s){ return s.displayName; })}) : null; });
}
Raum.ende = function(grund){ if(Raum.rolle === 'lp' && quizLive.overlay){ toast('Der Raum wurde geschlossen: ' + grund, 'fehler'); quizLive.overlay.close(); } else if(Raum.rolle === 'lp' && lsp.overlay){ toast('Der Raum wurde geschlossen: ' + grund, 'fehler'); lsp.overlay.close(); } };
function raumEinladung(){
  var u = location.origin + (/localhost|127/.test(location.hostname) ? '/mitmachen.html' : '/mitmachen'), q = qrcode(0, 'M');
  q.addData(u + '#' + Raum.pin); q.make();
  return '</p><div class="sd-ein"><div class="sd-qr">' + q.createSvgTag({cellSize:4, margin:2, scalable:true}) + '</div><div><span>' + esc(u.replace(/^https?:\/\//, '')) + '</span><b>' + Raum.pin.replace(/(...)/, '$1 ') + '</b>' +
    '<button type="button" class="btn btn-ghost btn-sm" data-sdnamen>' + (sdLies('namen_zeigen', false) ? '✓ Namen aus der Klassenliste zum Antippen' : 'Namen aus der Klassenliste anbieten') + '</button></div></div><p class="qh-sub">';
}
document.addEventListener('click', function(e){
  var b = e.target.closest && e.target.closest('[data-sdweg],[data-sdnamen]'); if(!b) return;
  if(b.hasAttribute('data-sdweg')) return Raum.ruf('raus', b.getAttribute('data-sdweg')).catch(nichts);
  if(!sdNamen().length){ toast('Bitte zuerst eine Klassenliste eingeben (Knopf 👥 auf der Quiz-Seite).'); return; }
  var an = !sdLies('namen_zeigen', false); sdSetz('namen_zeigen', an);
  Raum.ruf('setz', 'namen', {l:an ? sdRoster(false).map(function(s){ return s.displayName; }) : []}).then(function(){ quizLive.sig = null; if(lsp.overlay){ lsp.sig = null; lspPaintHost(); } });
});
window.addEventListener('beforeunload', function(e){ if(Raum.rolle === 'lp' && Raum.begonnen && !Raum.zu) e.preventDefault(); });
if(RAUM_ADRESSE.indexOf('http') !== 0) ['quiz', 'bingo', 'buzzer'].forEach(function(k){ delete SPIEL_ARTEN[k]; });   // noch kein Server: nur die Spiele am Beamer
