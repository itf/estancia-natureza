(function () {
  'use strict';
  var $ = function (id) { return document.getElementById(id); }, tela = $('tela'), ctx = tela.getContext('2d');
  var m, larg, alt, L = 0, A = 0, dpr = 1;      // map data, picture size, view size in CSS pixels
  var esc = 0, cx = 0, cy = 0, minimo, maximo;  // CSS pixels per picture pixel, picture point at the centre of the view
  var blocos = {}, pedido = 0;

  function limitar() {
    esc = Math.min(maximo, Math.max(minimo, esc));
    var mx = L / 2 / esc, my = A / 2 / esc;     // keep the picture filling the view, or centred when it is smaller
    cx = larg <= 2 * mx ? larg / 2 : Math.min(larg - mx, Math.max(mx, cx));
    cy = alt <= 2 * my ? alt / 2 : Math.min(alt - my, Math.max(my, cy));
    $('mais').disabled = esc >= maximo; $('menos').disabled = esc <= minimo;
  }
  function medir() {
    var l = tela.clientWidth, a = tela.clientHeight; if (!l || !a) return;
    var primeira = !L; L = l; A = a; dpr = Math.min(3, window.devicePixelRatio || 1);
    tela.width = Math.round(L * dpr); tela.height = Math.round(A * dpr);
    minimo = Math.min(L / larg, A / alt); maximo = Math.max(1.5, minimo);
    // on a narrow screen the whole map would be a thin strip, so start closer, on the central area
    if (primeira) { esc = Math.min(Math.max(L / larg, A / alt), minimo * 3.5); cx = larg * .55; cy = alt * .45; }
    limitar(); pintar();
  }
  function zoom(f, x, y) {                      // keeps the point under the finger in place
    if (x == null) { x = L / 2; y = A / 2; }
    var px = cx + (x - L / 2) / esc, py = cy + (y - A / 2) / esc;
    esc = Math.min(maximo, Math.max(minimo, esc * f));
    cx = px - (x - L / 2) / esc; cy = py - (y - A / 2) / esc; limitar(); pintar();
  }

  function bloco(z, x, y, agora) {
    var k = z + '-' + x + '-' + y, b = blocos[k];
    if (!b) {
      b = blocos[k] = new Image(); b.onload = pintar;
      b.onerror = function () { setTimeout(function () { delete blocos[k]; pintar(); }, 4000); };
      b.src = 'blocos/' + m.v + '/' + k + '.webp';
    }
    b.uso = agora; return b.complete && b.naturalWidth ? b : null;
  }
  function pintar() { if (!pedido) pedido = requestAnimationFrame(desenhar); }
  function desenhar() {
    var agora = pedido; pedido = 0; if (!m || !L) return;
    var s = esc * dpr, ox = tela.width / 2 - cx * s, oy = tela.height / 2 - cy * s, alvo = m.niveis.length - 1;
    while (alvo > 0 && m.niveis[alvo - 1][0] >= larg * s * .95) alvo--;
    ctx.fillStyle = '#f9f4ee'; ctx.fillRect(0, 0, tela.width, tela.height); ctx.imageSmoothingQuality = 'high';
    [0, alvo].forEach(function (z, i) {         // the smallest picture stays below while sharper blocks load
      if (i && !z) return;
      var n = m.niveis[z], fx = larg / n[0] * s, fy = alt / n[1] * s, t = m.bloco, x, y;
      for (y = Math.max(0, Math.floor(-oy / fy / t)); y * t < n[1] && oy + y * t * fy < tela.height; y++)
        for (x = Math.max(0, Math.floor(-ox / fx / t)); x * t < n[0] && ox + x * t * fx < tela.width; x++) {
          var b = bloco(z, x, y, agora); if (!b) continue;
          var x0 = Math.round(ox + x * t * fx), y0 = Math.round(oy + y * t * fy);   // whole pixels, so no seams show
          ctx.drawImage(b, x0, y0, Math.round(ox + (x * t + b.naturalWidth) * fx) - x0, Math.round(oy + (y * t + b.naturalHeight) * fy) - y0);
        }
    });
    var ks = Object.keys(blocos);               // forget old blocks so the phone's memory does not fill up
    if (ks.length > 90) ks.sort(function (a, b) { return blocos[a].uso - blocos[b].uso; }).slice(0, ks.length - 70).forEach(function (k) { if (blocos[k].uso !== agora) { blocos[k].onload = blocos[k].onerror = null; delete blocos[k]; } });
    if (pos && pos.dentro) ponto(ox + pos.x * s, oy + pos.y * s, pos.raio * s);
  }
  function ponto(x, y, r) {
    var cor = pos.velha ? '#6b6b6b' : '#1463c4';
    ctx.lineWidth = 1.5 * dpr; ctx.strokeStyle = cor; ctx.fillStyle = pos.velha ? 'rgba(107,107,107,.15)' : 'rgba(20,99,196,.18)';
    ctx.beginPath(); ctx.arc(x, y, Math.max(r, 9 * dpr), 0, 7); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, y, 9 * dpr, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.beginPath(); ctx.arc(x, y, 6.5 * dpr, 0, 7); ctx.fillStyle = cor; ctx.fill();
  }

  // fingers, mouse, wheel and keyboard
  var dedos = {}, toque = null, ultimo = null;
  function lista() { return Object.keys(dedos).map(function (k) { return dedos[k]; }); }
  function onde(e) { var r = tela.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; }
  function gesto() {
    var d = lista(); if (!d.length) return null; if (d.length < 2) return [d[0][0], d[0][1], 0];
    return [(d[0][0] + d[1][0]) / 2, (d[0][1] + d[1][1]) / 2, Math.hypot(d[0][0] - d[1][0], d[0][1] - d[1][1])];
  }
  tela.addEventListener('pointerdown', function (e) {
    if (!m || (e.pointerType === 'mouse' && e.button)) return;
    dedos[e.pointerId] = onde(e); try { tela.setPointerCapture(e.pointerId); } catch (x) { /* the finger is already up */ }
    toque = lista().length === 1 ? { t: e.timeStamp, p: onde(e) } : null; tela.classList.add('move');
  });
  tela.addEventListener('pointermove', function (e) {
    if (!dedos[e.pointerId]) return;
    var p = onde(e); if (toque && Math.hypot(p[0] - toque.p[0], p[1] - toque.p[1]) < 8) return;   // a shaky tap is not a drag
    var a = gesto(); dedos[e.pointerId] = p; var b = gesto(); toque = null;
    soltar(); cx -= (b[0] - a[0]) / esc; cy -= (b[1] - a[1]) / esc;
    if (a[2] && b[2]) zoom(b[2] / a[2], b[0], b[1]); else { limitar(); pintar(); }
  });
  function fim(e) {
    if (!dedos[e.pointerId]) return;
    delete dedos[e.pointerId]; if (!lista().length) tela.classList.remove('move');
    if (e.type === 'pointerup' && toque && e.timeStamp - toque.t < 400) {
      var p = toque.p;
      if (ultimo && e.timeStamp - ultimo.t < 350 && Math.hypot(p[0] - ultimo.p[0], p[1] - ultimo.p[1]) < 40) { soltar(); zoom(2, p[0], p[1]); ultimo = null; }
      else ultimo = { t: e.timeStamp, p: p };
    }
    toque = null;
  }
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (t) { tela.addEventListener(t, fim); });
  tela.addEventListener('wheel', function (e) { if (!m) return; e.preventDefault(); var p = onde(e); soltar(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? 30 : 1) * (e.ctrlKey ? .01 : .0016)), p[0], p[1]); }, { passive: false });
  tela.addEventListener('keydown', function (e) {
    var s = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!m || e.ctrlKey || e.metaKey) return;
    if (s) { soltar(); cx += s[0] * 80 / esc; cy += s[1] * 80 / esc; limitar(); pintar(); }
    else if (e.key === '+' || e.key === '=') zoom(1.5); else if (e.key === '-') zoom(1 / 1.5); else return;
    e.preventDefault();
  });
  $('mais').onclick = function () { if (m) zoom(1.6); };
  $('menos').onclick = function () { if (m) zoom(1 / 1.6); };

  // location: asked for only when the button is tapped, and never sent anywhere
  var pos = null, vigia = null, ligado = false, seguindo = false;
  function avisar(t) { var a = $('aviso'); if (a.textContent !== t) a.textContent = t; a.hidden = !t; }
  function botao() { $('local').textContent = !ligado ? 'Minha localização' : !pos ? 'Procurando… (parar)' : seguindo || !pos.dentro ? 'Parar localização' : 'Voltar para mim'; $('local').setAttribute('aria-pressed', String(ligado)); }
  function soltar() { if (seguindo) { seguindo = false; botao(); } }
  function numero(n) { return n < 950 ? Math.max(1, n < 20 ? Math.round(n) : Math.round(n / 10) * 10) + ' m' : (n / 1000).toLocaleString('pt-BR', { maximumFractionDigits: n < 10000 ? 1 : 0 }) + ' km'; }
  function pixel(lat, lon) {                    // latitude and longitude to a point of the picture
    var R = 6378137, g = Math.PI / 180, dx = lon * g * R - m.origem[0], dy = R * Math.log(Math.tan(Math.PI / 4 + lat * g / 2)) - m.origem[1];
    return [m.matriz[0][0] * dx + m.matriz[0][1] * dy, m.matriz[1][0] * dx + m.matriz[1][1] * dy];
  }
  function achou(g) {
    if (!ligado) return;
    var c = g.coords, p = pixel(c.latitude, c.longitude), nova = !pos || !pos.dentro;
    var fora = Math.hypot(Math.max(0, -p[0], p[0] - larg), Math.max(0, -p[1], p[1] - alt)) * m.metros;
    pos = { x: p[0], y: p[1], raio: c.accuracy / m.metros, dentro: !fora };
    if (fora) { avisar('Você está fora da área deste mapa, a cerca de ' + numero(fora) + ' dele.'); }
    else {
      avisar(c.accuracy > 100 ? 'A posição ainda está imprecisa: você pode estar a cerca de ' + numero(c.accuracy) + ' do ponto azul.' : 'Você está perto do ponto azul. Precisão do GPS: cerca de ' + numero(c.accuracy) + '.');
      if (seguindo) { if (nova) esc = Math.max(esc, .45); cx = pos.x; cy = pos.y; limitar(); }
    }
    botao(); pintar();
  }
  function falhou(e) {
    if (!ligado) return;
    if (e.code === 1) { desligar(); avisar('A localização está bloqueada para este site. Libere a localização nas configurações do navegador ou do celular e toque de novo.'); return; }
    if (pos) { pos.velha = true; pintar(); }
    avisar((e.code === 2 ? 'Não foi possível achar sua localização. Confira se o GPS do celular está ligado.' : 'O sinal do GPS está demorando. Tente em um lugar aberto, longe de árvores altas.') + (pos && pos.dentro ? ' O ponto cinza é a última posição.' : ''));
  }
  function vigiar() { if (vigia == null) vigia = navigator.geolocation.watchPosition(achou, falhou, { enableHighAccuracy: true, maximumAge: 1000, timeout: 20000 }); }
  function pausar() { if (vigia != null) navigator.geolocation.clearWatch(vigia); vigia = null; }
  function desligar() { pausar(); ligado = seguindo = false; pos = null; avisar(''); botao(); pintar(); }
  $('local').onclick = function () {
    if (!m) return;
    if (ligado && pos && pos.dentro && !seguindo) { seguindo = true; esc = Math.max(esc, .45); cx = pos.x; cy = pos.y; limitar(); botao(); pintar(); return; }
    if (ligado) { desligar(); return; }
    if (!window.isSecureContext) { avisar('A localização só funciona no endereço seguro do site, que começa com https.'); return; }
    if (!navigator.geolocation) { avisar('Este navegador não mostra a localização.'); return; }
    ligado = seguindo = true; avisar('Procurando sua localização…'); botao(); vigiar();
  };
  // the GPS rests while the page is hidden, to save battery
  document.addEventListener('visibilitychange', function () { if (!ligado) return; if (document.hidden) pausar(); else vigiar(); });

  // save every block on the device, a few at a time; anything missing is tried again on the next visit or when the signal is back
  var salvando = false, salvo = false;
  function offline() {
    if (!('serviceWorker' in navigator) || !window.caches) { $('offline').textContent = 'Este navegador não salva o mapa. Ele só abre com internet.'; return; }
    if (salvando || salvo) return; salvando = true;
    var p = $('offline'), nome = 'mapa-blocos-' + m.v, todos = [], feitos = 0, falhas = 0, fila, mb = (m.bytes / 1e6).toLocaleString('pt-BR', { maximumFractionDigits: 1 });
    m.niveis.forEach(function (n, z) { for (var y = 0; y * m.bloco < n[1]; y++) for (var x = 0; x * m.bloco < n[0]; x++) todos.push(new URL('blocos/' + m.v + '/' + z + '-' + x + '-' + y + '.webp', location.href).href); });
    navigator.serviceWorker.register('sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function () { return caches.open(nome); }).then(function (c) {
      return c.keys().then(function (ks) {
        var tem = {}; ks.forEach(function (k) { tem[k.url] = 1; });
        fila = todos.filter(function (u) { return !tem[u]; }); feitos = todos.length - fila.length;
        function proximo() {
          if (!fila.length) return;
          p.textContent = 'Salvando para usar sem internet: ' + Math.floor(100 * feitos / todos.length) + '% de ' + mb + ' MB.';
          return c.add(fila.shift()).then(function () { feitos++; }, function () { falhas++; }).then(function () { if (falhas < 6) return proximo(); });
        }
        return Promise.all([1, 2, 3, 4].map(proximo));
      });
    }).then(function () {
      salvando = false;
      if (feitos < todos.length) { p.textContent = 'O mapa ainda não foi todo salvo para usar sem internet. Abra de novo quando tiver sinal.'; return; }
      salvo = true; p.textContent = '✓ Mapa salvo. Pronto para usar sem internet neste aparelho.';
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      return caches.keys().then(function (ks) { ks.forEach(function (k) { if (k.indexOf('mapa-blocos-') === 0 && k !== nome) caches.delete(k); }); });
    }).catch(function () { salvando = false; p.textContent = 'Não foi possível salvar o mapa para usar sem internet.'; });
  }
  window.addEventListener('online', function () { if (m) offline(); });

  fetch('mapa.json').then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
    m = d; var n = d.niveis[d.niveis.length - 1]; larg = n[0]; alt = n[1];
    medir(); if (window.ResizeObserver) new ResizeObserver(medir).observe(tela); else window.addEventListener('resize', medir);
    offline();
  }).catch(function () { avisar('Não foi possível carregar o mapa. Verifique a internet e recarregue a página.'); });
})();
