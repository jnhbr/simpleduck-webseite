// Duke fliegt beim Scrollen mit: hebt oben vom Platz vor der Karte ab, sucht sich einen Weg über freie Stellen und landet im Fuss.
// Der Weg wird beim Laden und bei Grössenänderung einmal berechnet (plane), pro Bild werden nur transform/opacity gesetzt (bild).
// Bilder: duke-flug-bilder.py. Ohne JavaScript oder mit «Bewegung reduzieren» bleibt die Seite, wie sie ist.
(() => {
const ruhig = matchMedia('(prefers-reduced-motion:reduce)'), held = document.querySelector('#start img'), fuss = document.querySelector('footer');
if (!held || !fuss || !window.ResizeObserver) return;
const root = document.documentElement, klemm = (x, a, b) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, glatt = (a, b, x) => { x = klemm((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x) };
// Masse in Bruchteilen der Posenbreite. Die Standposen sind 476×511; das Flugbild ist so gelegt, dass Kopf und Körper deckungsgleich sind.
const PH = 511 / 476, FB = 848 * .6 / 476, FH = 748 * .6 / 476, FX = (64 * .6 - 97) / 476, FY = (118 * .6 - 57) / 476, SOHLE = 501 / 476;
const DAUER = [.9, .8, 1, 1, 1, .8, .7, .9, 1, 1, .8, 1, 1, .9, 1, .9], SUMME = DAUER.reduce((a, b) => a + b);
const BASIS = 260;   // Posenbreite, in der die Ebenen gerastert werden

const stil = document.createElement('style');
stil.textContent = `#duke{position:fixed;left:0;top:0;width:0;height:0;z-index:4;pointer-events:none;visibility:hidden;will-change:transform}
#duke div,#duke img{position:absolute;max-width:none;will-change:transform,opacity}
html.duke-weg #start img{opacity:0}html.duke-weg #duke{visibility:visible}
@media(max-width:860px){html.duke-da footer{padding-bottom:150px}}
@media print{#duke{display:none}html.duke-weg #start img{opacity:1}}`;
const duke = document.createElement('div'); duke.id = 'duke'; duke.setAttribute('aria-hidden', 'true');
duke.innerHTML = `<div class="k"><div class="f" style="left:${FX * BASIS}px;top:${FY * BASIS}px;width:${FB * BASIS}px;height:${FH * BASIS}px;overflow:hidden"><img alt="" style="left:0;top:0;width:400%;height:400%"></div><img alt="" style="left:0;top:0;width:${BASIS}px;height:${PH * BASIS}px"><img alt="" style="left:0;top:0;width:${BASIS}px;height:${PH * BASIS}px"></div>`;
const koerper = duke.firstChild, flug = koerper.children[0], streifen = flug.firstChild, auf = koerper.children[1], steh = koerper.children[2];

let W, H, seite, max, heldP, weg = null, DS, land, bereit = false, lauf = 0, zuletzt = 0;
const z = {S: 0, vS: 0, x: 0, y: 0, vx: 0, vy: 0, p: 0, ox: 0, oy: 0, op: 0, q: 1, ort: 'oben', hocke: 0, sq: 0, vsq: 0, blick: 1, seite: 0, f: 1, neig: 0, takt: 0, rate: 1.2, zeit: 0, vis: false};

// ---- Flugweg: für jede Scrollstelle ein Platz im Fenster, an dem möglichst kein Text und kein Knopf liegt ----
function hindernisse() {
  const sy = scrollY, L = [], dazu = (r, g, rand = 0) => { if (r.width > 1 && r.height > 1 && r.right > 0 && r.left < W) L.push([r.left - rand, r.top + sy - rand, r.right + rand, r.bottom + sy + rand, g]) };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, {acceptNode: n => !n.data.trim() || n.parentElement.closest('nav,script,style,dialog,#duke') ? 2 : 1}), b = document.createRange();
  while (w.nextNode()) { b.selectNodeContents(w.currentNode); for (const r of b.getClientRects()) dazu(r, 30, 6) }
  document.querySelectorAll('.knopf,#filter button').forEach(e => dazu(e.getBoundingClientRect(), 30, 6));
  document.querySelectorAll('#gemeinde .k').forEach(e => dazu(e.getBoundingClientRect(), .6));
  document.querySelectorAll('.bild,#mehr .b img').forEach(e => { const r = e.getBoundingClientRect(); dazu(r, .7); if (e.className) { const x = r.left + r.width / 2, y = r.top + r.height / 2; dazu({left: x - 34, right: x + 34, top: y - 34, bottom: y + 34, width: 68, height: 68}, 3) } });
  return L.sort((a, b) => a[1] - b[1]);
}
const deckt = (L, x, y, w, h) => { let k = 0; for (const r of L) { if (r[1] > y + h) break; const b = Math.min(x + w, r[2]) - Math.max(x, r[0]); if (b <= 0) continue; const t = Math.min(y + h, r[3]) - Math.max(y, r[1]); if (t > 0) k += b * t * r[4] } return k / (w * h) };

function plane() {
  W = root.clientWidth; H = innerHeight; max = Math.max(1, root.scrollHeight - H);
  const r = held.getBoundingClientRect(), sy = scrollY; heldP = r.width; const hero = {x: r.left + r.width / 2, y: r.top + sy + r.height / 2};
  const L = hindernisse(), gross = klemm(W * .108, 66, 168), klein = gross * .72;
  // Landeplatz: freie Stelle ganz unten im schwarzen Fuss
  const fr = fuss.getBoundingClientRect(), unten = fr.bottom + sy - 16, lp = klemm(W * .12, 96, 172), lh = lp * SOHLE, soll = W > 860 ? W * .3 : W * .5; let best = null;
  for (const g of [1, .85, .7, .55]) { for (let x = lp / 2 + 12; x < W - lp / 2 - 12; x += 8) { const p = lp * g; if (deckt(L, x - p * .5, unten - p * SOHLE, p, p * SOHLE) > 0) continue; const k = Math.abs(x - soll); if (!best || k < best.k) best = {k, x, p} } if (best) break }
  land = best || {x: W - lp * .35, p: lp * .55}; land.sohle = unten; land.y = unten - land.p * (SOHLE - PH / 2);
  if (max < H * .6) { weg = null; return }   // zu kurze Seite: kein Flug
  // Rasterplätze und günstigster Gesamtweg (dynamische Programmierung)
  DS = Math.max(28, max / 260); const n = Math.ceil(max / DS); DS = max / n;
  const nx = W < 600 ? 9 : 15, ny = 6, Z = [];
  for (const p of [gross * 1.28, gross, klein]) for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const rx = p * .53 + 3; Z.push([mix(rx, W - rx, i / (nx - 1)), mix(64 + p * .55, H - p * .6, j / (ny - 1)), p]) }
  if (W < 700) for (let j = 0; j < 9; j++) Z.push([W - klein * .3, mix(64 + klein * .55, H - klein * .6, j / 8), klein]);   // Handy: notfalls halb hinter den Rand, statt auf den Text
  const m = Z.length, anf = [hero.x, hero.y, heldP], end = [land.x, land.y - max, land.p], auslauf = H * .42;
  const gr = (s, p) => mix(mix(heldP, p, glatt(0, H * .4, s)), land.p, glatt(max - auslauf, max, s));
  let C = new Float64Array(m); const von = [];
  for (let k = 1; k < n; k++) {
    const s = k * DS, N = new Float64Array(m), V = new Uint16Array(m), wx = mix(W * (W > 860 ? .5 + .44 * Math.cos(s / H * 1.5) : .74 + .2 * Math.cos(s / H * 1.5)), land.x, glatt(max - H * 1.5, max - H * .6, s)), wy = H * (.42 + .1 * Math.sin(s / H * 2.9));
    for (let a = 0; a < m; a++) {
      const A = Z[a], p = gr(s, A[2]); let c = deckt(L, A[0] - p * .5, A[1] + s - p * .5, p, p * .96) * 9;
      c += ((A[0] - wx) / W) ** 2 * (W > 1100 ? 2 : .7) + ((A[1] - wy) / H) ** 2 * .7 + (A[2] === klein ? .08 : A[2] === gross ? .03 : 0);
      let bk = 1e9, bi = 0;
      if (k === 1) bk = weite(anf, A); else for (let b = 0; b < m; b++) { const q = C[b] + weite(Z[b], A); if (q < bk) { bk = q; bi = b } }
      N[a] = bk + c; V[a] = bi;
    }
    C = N; von.push(V);
  }
  function weite(a, b) { const dx = (a[0] - b[0]) / DS, dy = (a[1] - b[1]) / DS; return (dx * dx * .05 + dy * dy * .13) + (a[2] !== b[2] ? .25 : 0) }
  let e = 0; for (let a = 1; a < m; a++) if (C[a] + weite(Z[a], end) < C[e] + weite(Z[e], end)) e = a;
  let P = [end]; for (let k = n - 2; k >= 0; k--) { P.unshift(Z[e].slice()); e = von[k][e] } P.unshift(anf);
  // Ecken ausrunden; Anfang und Ende bleiben fest
  for (let t = 0; t < 3; t++) P = P.map((q, i) => i && i < n ? q.map((v, j) => (P[i - 1][j] + 2 * v + P[i + 1][j]) / 4) : q);
  weg = {P, n, hero, gr};
}
// kubischer B-Spline durch die Stützstellen: weich in Tempo und Beschleunigung
function stelle(S) {
  const u = klemm(S / max * weg.n, 0, weg.n), i = Math.min(weg.n - 1, Math.floor(u)), t = u - i, P = weg.P, n = weg.n, g = k => k < 0 ? P[0].map((v, j) => 2 * v - P[-k][j]) : k > n ? P[n].map((v, j) => 2 * v - P[2 * n - k][j]) : P[k];
  const a = g(i - 1), b = g(i), c = g(i + 1), d = g(i + 2), t2 = t * t, t3 = t2 * t, w = [(1 - 3 * t + 3 * t2 - t3) / 6, (4 - 6 * t2 + 3 * t3) / 6, (1 + 3 * t + 3 * t2 - 3 * t3) / 6, t3 / 6];
  const f = j => a[j] * w[0] + b[j] * w[1] + c[j] * w[2] + d[j] * w[3], x = f(0);
  return {x, y: f(1), p: weg.gr(S, f(2)), dx: (-((1 - t) ** 2) * a[0] + (3 * t2 - 4 * t) * b[0] + (1 + 2 * t - 3 * t2) * c[0] + t2 * d[0]) / 2 / DS};
}
const platz = sy => z.ort === 'oben' ? {x: weg.hero.x, y: weg.hero.y - sy, p: heldP, dx: 0} : z.ort === 'unten' ? {x: land.x, y: land.y - sy, p: land.p, dx: 0} : null;
// kritisch gedämpfte Feder, exakt gelöst und darum unabhängig von der Bildrate
function feder(x, v, ziel, om, dt) { const e = Math.exp(-om * dt), d = x - ziel, c = v + om * d; return [ziel + (d + c * dt) * e, (v - om * c * dt) * e] }

function bild(jetzt) {
  lauf = 0; if (!weg || document.hidden) return;
  const dt = klemm((jetzt - zuletzt) / 1000, .001, .05), sy = scrollY; zuletzt = jetzt; z.zeit += dt;
  [z.S, z.vS] = feder(z.S, z.vS, klemm(sy, 0, max), 11, dt);
  const tempo = Math.abs(z.vS) / H;
  // abheben und landen
  const vorher = z.ort; z.hocke = z.ort !== 'luft' && (z.ort === 'oben' ? sy > 3 : sy < max - 3) ? z.hocke + dt : 0;
  if (z.ort === 'oben' && z.hocke > .15 && (z.S > 24 || z.hocke > .5 && sy > 24)) z.ort = 'luft';
  else if (z.ort === 'unten' && z.hocke > .15 && z.S < max - 24) z.ort = 'luft';
  else if (z.ort === 'luft' && z.S < 10 && sy < 20) z.ort = 'oben';
  else if (z.ort === 'luft' && z.S > max - 16 && sy > max - 20) z.ort = 'unten';
  const ziel = platz(sy) || stelle(z.S + klemm(z.vS * .3, -H * .4, H * .4));   // etwas vorausschauen, damit er dem Weg nicht hinterherhinkt
  if (z.ort === 'luft') {
    if (vorher !== 'luft') { z.vx = z.vy = 0; z.vsq = -2.6 }
    [z.x, z.vx] = feder(z.x, z.vx, ziel.x, 13, dt); [z.y, z.vy] = feder(z.y, z.vy, ziel.y, 13, dt); z.p += (ziel.p - z.p) * (1 - Math.exp(-10 * dt));
  } else {
    if (vorher === 'luft') { z.ox = z.x - ziel.x; z.oy = z.y - ziel.y; z.op = z.p - ziel.p; z.vsq = 0; z.auf = false }
    const k = Math.exp(-11 * dt); z.ox *= k; z.oy *= k; z.op *= k; z.x = ziel.x + z.ox; z.y = ziel.y + z.oy; z.p = ziel.p + z.op;
  }
  const luft = z.ort === 'luft';
  // Blickrichtung: dorthin, wo er hinfliegt; am Rand schaut er zur Seite hinein
  if (z.ort === 'oben') z.blick = 1; else if (luft) {
    const will = Math.abs(ziel.dx) > .12 ? (tempo > .04 ? Math.sign(ziel.dx * z.vS) : 0) : z.x > W * .78 ? -1 : z.x < W * .22 ? 1 : 0;
    z.seite += (will - z.seite) * (1 - Math.exp(-9 * dt)); if (Math.abs(z.seite) > .6) z.blick = Math.sign(z.seite);   // erst drehen, wenn die Richtung anhält
  }
  z.f += (z.blick - z.f) * (1 - Math.exp(-15 * dt));
  const schraeg = luft ? klemm(3 + Math.abs(z.vx) * .02, 0, 15) + klemm(z.vS * .006, -9, 9) : 0; z.neig += (schraeg - z.neig) * (1 - Math.exp(-7 * dt));
  // Flügelschlag: nach Zeit, schneller bei schnellem Scrollen; zum Landen erst bis «Flügel oben» fertig schlagen
  const wunsch = luft ? klemm(1.15 + tempo * .9, 0, 2.9) + (z.q > .01 ? 1 : 0) : 2.8; z.rate += (wunsch - z.rate) * (1 - Math.exp(-6 * dt));
  const oben = z.takt < .1 || z.takt > .9, qz = z.ort === 'oben' ? 1 : z.ort === 'unten' ? 2 : 0;
  if (luft ? z.q < .5 : !oben && z.q < .01) z.takt = (z.takt + dt * z.rate) % 1; else if (z.q > .5) z.takt = 0;
  if (luft || oben || z.q > .01) { const w = z.q; z.q = z.q < qz ? Math.min(qz, z.q + dt * 5) : Math.max(qz, z.q - dt * (z.q > 1 ? 9 : 7)); if (!luft && w < .9 && z.q >= .9) z.vsq = 2.4 }
  let t = z.takt * SUMME, b = 0; while (t > DAUER[b] && b < 15) t -= DAUER[b++];
  // in die Knie / strecken: leicht schwingende Feder
  const sz = z.hocke > 0 ? .17 : 0; z.vsq += ((sz - z.sq) * 420 - z.vsq * 24) * dt; z.sq = klemm(z.sq + z.vsq * dt, -.14, .18);
  const flieg = 1 - klemm(z.q, 0, 1), hub = flieg * z.p * (.04 * Math.sin(z.takt * 6.283 - 1) + .035 * Math.sin(z.zeit * 1.3)), seit = flieg * z.p * .03 * Math.sin(z.zeit * .9 + 1);
  // ausgeben
  const g = z.p / BASIS, X = BASIS / 2, Y = PH * BASIS / 2, F = SOHLE * BASIS;
  duke.style.transform = `translate3d(${(z.x + seit).toFixed(2)}px,${(z.y + hub).toFixed(2)}px,0) scale(${g.toFixed(4)})`;
  koerper.style.transform = `translate(${-X}px,${-Y}px) translate(${X}px,${F}px) scale(${(z.f * (1 + z.sq * .6)).toFixed(4)},${(1 - z.sq).toFixed(4)}) translate(0,${Y - F}px) rotate(${z.neig.toFixed(2)}deg) translate(${-X}px,${-Y}px)`;
  streifen.style.transform = `translate(${-(b % 4) * 25}%,${-(b >> 2) * 25}%)`;
  const u = glatt(0, 1, z.q), v = glatt(1, 2, z.q); flug.style.opacity = klemm(2 - 2 * u, 0, 1); auf.style.opacity = z.q <= 1 ? klemm(2 * u, 0, 1) : klemm(2 - 2 * v, 0, 1); steh.style.opacity = klemm(2 * v, 0, 1);
  // am Boden und ruhig: anhalten
  const still = !luft && !z.hocke && z.q === qz && Math.abs(z.ox) + Math.abs(z.oy) + Math.abs(z.op) < .3 && Math.abs(z.vS) < 2 && Math.abs(z.sq) < .002 && Math.abs(z.vsq) < .02 && Math.abs(z.neig) < .1 && Math.abs(z.f - z.blick) < .005;
  zeige(!(still && z.ort === 'oben')); if (!still) los(true);
}
const zeige = an => { if (an !== z.vis) { z.vis = an; root.classList.toggle('duke-weg', an) } };
function los(weiter) { if (!bereit || lauf || document.hidden || ruhig.matches) return; if (weiter !== true) zuletzt = performance.now() - 16; lauf = requestAnimationFrame(bild) }

function neu() {
  if (ruhig.matches) { cancelAnimationFrame(lauf); lauf = 0; zeige(false); root.classList.remove('duke-da'); return }
  root.classList.add('duke-da'); const alt = weg, hoch = root.scrollHeight, breit = root.clientWidth;
  // nichts Wesentliches geändert (z. B. Adressleiste am Handy ein- oder ausgefahren): Weg behalten
  if (bereit && alt && breit === W && hoch === seite && Math.abs(innerHeight - H) < 140) { max = Math.max(1, hoch - innerHeight); return los() }
  seite = hoch; plane(); if (!bereit) return; if (!weg) { zeige(false); return }
  if (!alt) { z.S = klemm(scrollY, 0, max); z.vS = 0; z.ort = z.S < 10 ? 'oben' : z.S > max - 10 ? 'unten' : 'luft'; z.q = {oben: 1, unten: 2, luft: 0}[z.ort]; Object.assign(z, platz(scrollY) || stelle(z.S), {vx: 0, vy: 0}) }
  los();
}
let warte; const spaeter = () => { clearTimeout(warte); warte = setTimeout(neu, 140) };
async function start() {
  if (ruhig.matches) { ruhig.addEventListener('change', start, {once: true}); return }
  document.head.append(stil); root.classList.add('duke-da');
  streifen.src = 'bilder/duke_flug.webp?v=2'; steh.src = 'bilder/duke_steht.webp'; auf.src = held.src;
  try { await Promise.all([streifen.decode(), steh.decode(), auf.decode(), held.decode()]); await document.fonts.ready } catch { root.classList.remove('duke-da'); return }
  document.body.append(duke); bereit = true; neu();
  addEventListener('scroll', los, {passive: true}); addEventListener('resize', spaeter); document.addEventListener('visibilitychange', los); ruhig.addEventListener('change', neu);
  new ResizeObserver(spaeter).observe(document.body);
}
const gleich = () => (window.requestIdleCallback || setTimeout)(start);
document.readyState === 'complete' ? gleich() : addEventListener('load', gleich);
})();
