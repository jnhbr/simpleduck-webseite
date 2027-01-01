// Turnierplan: jeder gegen jeden für 3 bis 8 Teams. Alles bleibt im Browser (sd_turnier).
(function(){
  var FARBEN = ['#ffe066','#74c0fc','#8ce99a','#ffb366','#dda0f5','#ff9c9c','#a5e8e8','#d3ef86'], KEY = 'turnier', ABC = 'ABCDEFGH';
  var S = Object.assign({anz:4, felder:2, dauer:8, pause:2, start:'', doppel:'0', pkt:'3', titel:'', namen:[], erg:{}}, sdLies(KEY, {}));
  var ganz = function(v, a, b, d){ v = Math.round(+v); return isFinite(v) ? Math.max(a, Math.min(b, v)) : d; };
  S.anz = ganz(S.anz, 3, 8, 4); S.felder = ganz(S.felder, 1, 6, 2); S.dauer = ganz(S.dauer, 1, 60, 8); S.pause = ganz(S.pause, 0, 30, 2);
  if(!Array.isArray(S.namen)) S.namen = []; if(!sdObj(S.erg)) S.erg = {}; if(!/^\d\d:\d\d$/.test(S.start)) S.start = '';
  var sichern = function(){ sdSetz(KEY, S); }, $ = function(i){ return document.getElementById(i); }, at = function(x){ return esc(String(x == null ? '' : x)).replace(/"/g, '&quot;'); };
  var name = function(i){ return String(S.namen[i] || '').trim() || 'Team ' + ABC[i]; }, tag = function(i){ return '<span class="tp-team" style="background:' + FARBEN[i] + '">' + esc(name(i)) + '</span>'; };
  function runden(n){   // Kreismethode: bei ungerader Zahl hat pro Runde ein Team frei
    var t = [], out = []; for(var i = 0; i < n; i++) t.push(i); if(n % 2) t.push(-1);
    for(var m = t.length, r = 0; r < m - 1; r++){
      var sp = [], frei = null;
      for(var k = 0; k < m / 2; k++){ var a = t[k], b = t[m - 1 - k]; if(a < 0) frei = b; else if(b < 0) frei = a; else sp.push(r % 2 && !k ? [b, a] : [a, b]); }
      out.push({spiele:sp, frei:frei}); t.splice(1, 0, t.pop());
    }
    return out;
  }
  function plan(){
    var rs = runden(S.anz), slots = [];
    if(S.doppel === '1') rs = rs.concat(rs.map(function(r){ return {spiele:r.spiele.map(function(x){ return [x[1], x[0]]; }), frei:r.frei}; }));
    rs.forEach(function(r, ri){ for(var i = 0; i < r.spiele.length; i += S.felder){
      var jetzt = r.spiele.slice(i, i + S.felder), dran = [].concat.apply([], jetzt), pause = [];
      for(var t = 0; t < S.anz; t++) if(dran.indexOf(t) < 0) pause.push(t);
      slots.push({runde:ri + 1, spiele:jetzt.map(function(x, k){ return {a:x[0], b:x[1], id:'r' + ri + '_' + (i + k)}; }), pause:pause});
    } });
    return slots;
  }
  function zeit(k, ende){ var p = S.start.split(':'), min = +p[0] * 60 + +p[1] + k * (S.dauer + S.pause) - (ende ? S.pause : 0); return String(Math.floor(min / 60) % 24).padStart(2, '0') + '.' + String(min % 60).padStart(2, '0'); }
  var gespielt = function(){ return Object.keys(S.erg).some(function(k){ return S.erg[k].a !== '' || S.erg[k].b !== ''; }); };
  function zeichnen(){
    var sl = plan(), felder = Math.min(S.felder, Math.floor(S.anz / 2));
    var feld = function(m, s, n){ return '<input class="tp-tor" type="number" inputmode="numeric" min="0" max="999" data-s="' + m.id + '|' + s + '" aria-label="Tore ' + at(name(n)) + '" value="' + at((S.erg[m.id] || {})[s]) + '">'; };
    $('tpPlan').innerHTML = '<table class="tp-t"><thead><tr><th>Runde</th>' + (S.start ? '<th>Zeit</th>' : '') + Array.from({length:felder}, function(_, k){ return '<th>Feld ' + (k + 1) + '</th>'; }).join('') + (sl.some(function(s){ return s.pause.length; }) ? '<th>Pause</th>' : '') + '</tr></thead><tbody>' + sl.map(function(s, k){
      return '<tr><td data-l="Runde">' + s.runde + '</td>' + (S.start ? '<td data-l="Zeit">' + zeit(k) + '</td>' : '') + Array.from({length:felder}, function(_, f){ var m = s.spiele[f]; return m ? '<td data-l="Feld ' + (f + 1) + '"><div class="tp-spiel">' + tag(m.a) + feld(m, 'a', m.a) + '<b>:</b>' + feld(m, 'b', m.b) + tag(m.b) + '</div></td>' : '<td class="tp-leer"></td>'; }).join('') + (s.pause.length ? '<td data-l="Pause">' + s.pause.map(tag).join(' ') + '</td>' : sl.some(function(x){ return x.pause.length; }) ? '<td class="tp-leer"></td>' : '') + '</tr>';
    }).join('') + '</tbody></table>';
    var n = sl.reduce(function(a, s){ return a + s.spiele.length; }, 0), d = sl.length * (S.dauer + S.pause) - S.pause;
    $('tpInfo').textContent = n + ' Spiele, zusammen ' + (d >= 60 ? Math.floor(d / 60) + ' Std. ' + (d % 60 ? d % 60 + ' Min.' : '') : d + ' Min.') + (S.start ? ' Das Turnier endet um ' + zeit(sl.length, true) + ' Uhr.' : '') + (S.felder > felder ? ' Mit ' + S.anz + ' Teams sind höchstens ' + felder + ' Felder gleichzeitig besetzt.' : '');
    $('tpTitelP').textContent = S.titel || 'Spielplan'; rang(sl);
  }
  function rang(sl){
    var T = []; for(var i = 0; i < S.anz; i++) T.push({i:i, sp:0, s:0, u:0, n:0, tp:0, tg:0, pk:0});
    sl.forEach(function(s){ s.spiele.forEach(function(m){
      var e = S.erg[m.id]; if(!e || e.a === '' || e.b === '' || e.a == null || e.b == null) return;
      var a = T[m.a], b = T[m.b], x = +e.a, y = +e.b; a.sp++; b.sp++; a.tp += x; a.tg += y; b.tp += y; b.tg += x;
      if(x > y){ a.s++; b.n++; a.pk += +S.pkt; } else if(x < y){ b.s++; a.n++; b.pk += +S.pkt; } else { a.u++; b.u++; a.pk++; b.pk++; }
    }); });
    var v = function(x, y){ return y.pk - x.pk || (y.tp - y.tg) - (x.tp - x.tg) || y.tp - x.tp; }; T.sort(function(x, y){ return v(x, y) || x.i - y.i; });
    $('tpRang').innerHTML = '<table class="tp-t tp-rang"><thead><tr><th>Rang</th><th>Team</th><th>Spiele</th><th class="tp-breit">Siege</th><th class="tp-breit">Unent.</th><th class="tp-breit">Niederl.</th><th>Tore</th><th>Punkte</th></tr></thead><tbody>' + T.map(function(t, k){
      t.r = k && !v(T[k - 1], t) ? T[k - 1].r : k + 1;
      return '<tr><td>' + t.r + '.</td><td>' + tag(t.i) + '</td><td>' + t.sp + '</td><td class="tp-breit">' + t.s + '</td><td class="tp-breit">' + t.u + '</td><td class="tp-breit">' + t.n + '</td><td>' + t.tp + ':' + t.tg + '</td><td><b>' + t.pk + '</b></td></tr>'; }).join('') + '</tbody></table>';
  }
  function einst(){
    ['anz', 'felder', 'dauer', 'pause', 'start', 'doppel', 'pkt', 'titel'].forEach(function(k){ $('tp_' + k).value = S[k]; });
    $('tpNamen').innerHTML = Array.from({length:S.anz}, function(_, i){ return '<input data-nm="' + i + '" maxlength="24" value="' + at(S.namen[i]) + '" placeholder="Team ' + ABC[i] + '" aria-label="Name von Team ' + ABC[i] + '" style="border-left-color:' + FARBEN[i] + '">'; }).join('');
  }
  var zahl = function(k, t, a, b){ return '<label>' + t + '<input id="tp_' + k + '" type="number" inputmode="numeric" min="' + a + '" max="' + b + '"></label>'; }, wahl = function(k, t, o){ return '<label>' + t + '<select id="tp_' + k + '">' + o.map(function(x){ return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('') + '</select></label>'; };
  app.innerHTML = '<section class="tp-kasten tp-ein"><h2>Einstellungen</h2><div class="tp-werte">' + wahl('anz', 'Teams', [3, 4, 5, 6, 7, 8].map(function(n){ return [n, n]; })) + wahl('felder', 'Felder', [1, 2, 3, 4].map(function(n){ return [n, n]; })) + zahl('dauer', 'Minuten pro Spiel', 1, 60) + zahl('pause', 'Minuten Wechsel', 0, 30) + '<label>Beginn<input id="tp_start" type="time"></label>' + wahl('doppel', 'Rückrunde', [[0, 'nein'], [1, 'ja']]) + wahl('pkt', 'Punkte für einen Sieg', [[3, 3], [2, 2]]) + '<label class="tp-lang">Titel für den Ausdruck<input id="tp_titel" maxlength="60" placeholder="Spielturnier 2a"></label></div><h3>Teamnamen</h3><div id="tpNamen"></div></section>' +
    '<section class="tp-kasten"><div class="tp-zeile"><h2 id="tpTitelP"></h2><div class="tp-kn"><button class="btn btn-ghost" id="tpLoe" type="button">Ergebnisse löschen</button><button class="btn btn-primary" id="tpDr" type="button">Drucken</button></div></div><p id="tpInfo"></p><div id="tpPlan"></div></section><section class="tp-kasten"><h2>Rangliste</h2><p class="tp-ein">Bei gleich vielen Punkten zählt die Tordifferenz, danach die Zahl der Tore.</p><div id="tpRang"></div></section>';
  app.addEventListener('input', function(e){
    var t = e.target;
    if(t.dataset.nm){ S.namen[+t.dataset.nm] = t.value; sichern(); zeichnen(); }
    else if(t.dataset.s){ var a = t.dataset.s.split('|'); S.erg[a[0]] = S.erg[a[0]] || {a:'', b:''}; S.erg[a[0]][a[1]] = t.value === '' ? '' : ganz(t.value, 0, 999, ''); sichern(); rang(plan()); }
    else if(t.id === 'tp_titel'){ S.titel = t.value; sichern(); zeichnen(); }
  });
  app.addEventListener('change', function(e){
    var k = e.target.id.replace('tp_', ''), v = e.target.value; if(!(k in S) || k === 'titel' || e.target.id === k) return;
    var los = function(weg){ S[k] = k === 'anz' ? ganz(v, 3, 8, 4) : k === 'felder' ? ganz(v, 1, 6, 2) : k === 'dauer' ? ganz(v, 1, 60, 8) : k === 'pause' ? ganz(v, 0, 30, 2) : v; if(weg) S.erg = {}; sichern(); einst(); zeichnen(); };
    if((k === 'anz' || k === 'doppel') && gespielt()){ einst(); uiConfirm('Neuen Spielplan erstellen?', 'Die eingetragenen Ergebnisse passen nicht mehr zum neuen Plan und werden gelöscht.', 'Neu erstellen', function(){ los(true); }, true); } else los(k === 'anz' || k === 'doppel');
  });
  $('tpDr').onclick = function(){ window.print(); };
  $('tpLoe').onclick = function(){ if(!gespielt()) return toast('Es sind noch keine Ergebnisse eingetragen.'); uiConfirm('Ergebnisse löschen?', 'Der Spielplan und die Teamnamen bleiben.', 'Löschen', function(){ S.erg = {}; sichern(); zeichnen(); }, true); };
  einst(); zeichnen();
})();
