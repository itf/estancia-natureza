(function () {
  'use strict';
  var raiz = document.getElementById('guia'), base = raiz.dataset.base, $ = function (id) { return document.getElementById(id); };
  var CHAVE = 'estancia-aves-vistas';
  var CORES = { p: ['Preto', '#1d1d1f'], b: ['Branco', '#fff'], c: ['Cinza', '#9a9da1'], m: ['Marrom', '#8a5a33'], a: ['Amarelo', '#f4c81f'], l: ['Laranja', '#ea7f22'], r: ['Vermelho', '#d3222a'], s: ['Rosa', '#ef8fa8'], v: ['Verde', '#3f9a45'], z: ['Azul', '#2d78c8'] };
  var TAM = ['Menor que um pardal', 'Como um pardal', 'Como um bem-te-vi', 'Como uma pomba', 'Maior que uma pomba'];
  // well-known birds, from small to large, used to show the size of the others
  var CONHECIDAS = [['pardal', 'pardal', 'um'], ['bem-te-vi', 'bem-te-vi', 'um'], ['pombo-domestico', 'pomba', 'uma'], ['urubu-preto', 'urubu', 'um']];
  var ONDE = { A: 'Na água ou na beira', C: 'Campo e pasto', M: 'Mata e árvores', Q: 'Perto de casas', V: 'Voando no alto' };
  var ONDE_CURTO = { A: 'Água', C: 'Campo', M: 'Mata', Q: 'Casas', V: 'Voando' };
  var DET = { T: 'Topete', L: 'Cauda comprida', K: 'Bico comprido', U: 'Bico curvado', R: 'Listras ou pintas', N: 'Ativa à noite' };
  var aves = [], por = {}, grupos = {}, vistas = ler(), guarda = true, versao = '';
  var f = { c: [], t: [], o: [], d: [], g: [], e: [], v: [] };

  function ler() { try { var x = JSON.parse(localStorage.getItem(CHAVE)); return x && typeof x === 'object' ? x : {}; } catch (e) { return {}; } }
  function marcar(id, sim) {
    vistas = ler0();                       // another tab may have changed the list
    if (sim) vistas[id] = new Date().toISOString().slice(0, 10); else delete vistas[id];
    try { localStorage.setItem(CHAVE, JSON.stringify(vistas)); } catch (e) { guarda = false; }
  }
  function ler0() { return guarda ? ler() : vistas; }
  // "bem te vi", "bem-te-vi", "bentevi" and "BEMTEVI" all become the same text
  function norm(s) { return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '').replace(/m(?=[^aeiou])/g, 'n'); }
  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function nome(a) { return a.pop ? a.n + ' (' + a.pop + ')' : a.n; }
  function imagem(a) { return base + 'img/' + a.id + '.webp?v=' + versao; }
  function foto(a, cls) { var i = el('img', cls); i.src = imagem(a); i.alt = ''; i.width = a.w; i.height = a.h; i.loading = 'lazy'; return i; }
  // pictures of the young or the female, when they look different from the main drawing
  function outra(v) { var i = el('img'); i.src = base + 'img/' + v.i; i.alt = ''; i.width = v.w; i.height = v.h; i.loading = 'lazy'; return i; }
  function maiuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
  function quadro(img, txt) { var s = el('span', 'quadro'); s.append(img, el('small', '', txt)); return s; }
  function caixa(a) {
    var l = el('label', 'vi'), c = el('input'); c.type = 'checkbox'; c.checked = !!vistas[a.id]; c.dataset.id = a.id; c.setAttribute('aria-label', 'Já vi: ' + a.n);
    l.append(c, 'Já vi'); return l;
  }
  function cartao(a) {
    var d = el('div', 'ave' + (vistas[a.id] ? ' vista' : '')), b = el('button', 'abre'); b.type = 'button'; b.dataset.ficha = a.id; d.dataset.ave = a.id;
    if (a.va) { var p = el('span', 'par'), o = el('span', a.va.length > 1 ? 'outras varias' : 'outras'); a.va.forEach(function (v) { o.append(quadro(outra(v), maiuscula(v.t))); }); p.append(foto(a), o); b.append(p); } else b.append(foto(a));
    b.append(el('b', '', nome(a)), el('i', '', a.sci)); d.append(b, caixa(a)); return d;
  }

  function nota(a, q) {                     // lower is better; -1 = no match
    var melhor = -1, fim = /.m$/.test(q) ? q.slice(0, -1) + 'n' : '';   // "bem" is the start of "bentevi" (see norm)
    a.k.forEach(function (k, i) { var p = k.indexOf(q); if (p < 0 && fim) p = k.indexOf(fim); if (p < 0) return; var n = (k === q ? 0 : p === 0 ? 1 : 2) + (i > 1 ? 3 : 0); if (melhor < 0 || n < melhor) melhor = n; });
    return melhor;
  }
  function passa(a) {
    var tem = function (lista, valores) { return valores.some(function (x) { return lista.indexOf(x) >= 0; }); };
    // the colours may be those of the main drawing or those of the young or female
    var cores = [a.c].concat((a.va || []).map(function (v) { return v.c; }));
    return cores.some(function (c) { return f.c.every(function (x) { return c.indexOf(x) >= 0; }); }) && f.d.every(function (x) { return a.d.indexOf(x) >= 0; }) &&
      (!f.t.length || f.t.indexOf(String(a.t)) >= 0) && (!f.o.length || tem(a.o, f.o)) && (!f.g.length || f.g.indexOf(a.g) >= 0) &&
      (!f.e.length || a.e) && (!f.v.length || f.v.indexOf(vistas[a.id] ? 's' : 'n') >= 0);
  }
  function secao(titulo, lista) { var s = el('section'), g = el('div', 'grade'); if (titulo) s.append(el('h2', '', titulo)); lista.forEach(function (a) { g.append(cartao(a)); }); s.append(g); return s; }

  function mostrar() {
    var q = norm($('q').value), alvo = $('lista'), ok = aves.filter(passa), achadas = ok, n = Object.keys(f).reduce(function (s, k) { return s + f[k].length; }, 0);
    alvo.textContent = '';
    if (q) {
      achadas = ok.map(function (a, i) { return [nota(a, q), i, a]; }).filter(function (x) { return x[0] >= 0; }).sort(function (x, y) { return x[0] - y[0] || x[1] - y[1]; }).map(function (x) { return x[2]; });
      if (achadas.length) {
        alvo.append(secao(achadas.length > 1 ? 'Encontradas' : 'Encontrada', achadas));
        // look-alikes of the best match, without repeating what is already above; filters do not hide them
        if (q.length > 2 && (achadas.length <= 8 || nota(achadas[0], q) === 0)) {
          var par = achadas[0].s.map(function (id) { return por[id]; }).filter(function (a) { return achadas.indexOf(a) < 0; });
          if (par.length) alvo.append(secao('Parecidas com ' + nome(achadas[0]), par));
        }
      }
    } else if (n) { if (ok.length) alvo.append(secao('', ok)); }
    else Object.keys(grupos).forEach(function (g) { alvo.append(secao(grupos[g], ok.filter(function (a) { return a.g === g; }))); });
    if (!achadas.length) alvo.append(el('p', '', 'Nenhuma ave encontrada. Tente outro nome ou tire algum filtro.'));
    $('abrir').textContent = n ? 'Filtros (' + n + ')' : 'Filtros';
    resumo(achadas.length, q || n);
    $('ver').textContent = achadas.length === 1 ? 'Ver 1 ave' : 'Ver ' + achadas.length + ' aves';
  }
  function resumo(n, filtrado) {
    var r = $('resumo'), v = aves.filter(function (a) { return vistas[a.id]; }).length; r.dataset.n = n; r.dataset.f = filtrado ? 1 : '';
    r.textContent = (filtrado ? n + (n === 1 ? ' ave encontrada. ' : ' aves encontradas. ') : aves.length + ' aves. ') + 'Você já viu ' + v + '.' + (guarda ? '' : ' Este navegador não deixa salvar a lista.');
    if (filtrado) { var b = el('button', '', 'Limpar busca'); b.type = 'button'; b.onclick = function () { $('q').value = ''; Object.keys(f).forEach(function (k) { f[k] = []; }); document.querySelectorAll('.op').forEach(function (o) { o.setAttribute('aria-pressed', 'false'); }); mostrar(); }; r.append(b); }
  }

  // the drawings have no scale of their own: bc is the distance from beak to tail, in % of the longest side
  function escala(a) { return a.cm / (Math.max(a.w, a.h) * a.bc / 100); }
  // two digits are enough for an approximate weight: 6 kg, 1,2 kg, 350 g, 26 g
  function peso(g) { var n = Number(g.toPrecision(2)); return (n < 1000 ? n + ' g' : n / 1000 + ' kg').replace('.', ','); }
  function igualCm(a, b) { return Math.abs(a.cm - b.cm) <= b.cm * .1; }
  // the bird next to the two well-known birds closest in size, all in the same scale
  function comparacao(a) {
    var NS = 'http://www.w3.org/2000/svg', L = 320, ALT = 120, fig = el('figure', 'tamanho');
    var refs = CONHECIDAS.map(function (c) { return { a: por[c[0]], n: c[1], um: c[2] + ' ' + c[1] }; }).filter(function (r) { return r.a && r.a !== a; });
    var i = refs.filter(function (r) { return r.a.cm < a.cm; }).length, de = Math.min(Math.max(i - 1, 0), refs.length - 2);
    var menor = refs[i - 1], maior = refs[i], igual = refs.filter(function (r) { return igualCm(a, r.a); })[0];
    var itens = refs.slice(de, de + 2).concat({ a: a, n: a.n, eu: 1 }).sort(function (x, y) { return igualCm(x.a, y.a) ? x.a.p - y.a.p : x.a.cm - y.a.cm; });   // same length: the lighter one first
    var s = ALT / Math.max.apply(null, itens.map(function (t) { return t.a.h * escala(t.a); }));
    function larguras() { return itens.map(function (t) { return Math.max(t.a.w * escala(t.a) * s, t.eu ? 130 : 60) + 8; }); }
    function soma(l) { return l.reduce(function (x, y) { return x + y; }, 0); }
    while (soma(larguras()) > L) s *= .97;
    var ls = larguras(), x = (L - soma(ls)) / 2, h = Math.max.apply(null, itens.map(function (t) { return t.a.h * escala(t.a) * s; })), svg = document.createElementNS(NS, 'svg');
    function no(tag, at) { var e = document.createElementNS(NS, tag); Object.keys(at).forEach(function (k) { e.setAttribute(k, at[k]); }); svg.append(e); return e; }
    svg.setAttribute('viewBox', '0 0 ' + L + ' ' + (h + 22)); svg.setAttribute('aria-hidden', 'true');
    itens.forEach(function (t, j) {
      var w = t.a.w * escala(t.a) * s, hh = t.a.h * escala(t.a) * s, meio = x + ls[j] / 2; x += ls[j];
      no('image', { href: imagem(t.a), x: meio - w / 2, y: h - hh, width: w, height: hh });
      no('text', { x: meio, y: h + 16, 'text-anchor': 'middle', 'class': t.eu ? 'eu' : '' }).textContent = t.eu && t.n.length > 17 ? 'esta ave' : t.n;
    });
    var frase = igual ? 'Mais ou menos do comprimento de ' + igual.um + (a.p < igual.a.p * .75 ? ', mas mais leve' : a.p > igual.a.p * 1.33 ? ', mas mais pesada' : '') : menor && a.p < menor.a.p * .75 ? 'Mais comprida que ' + menor.um + ', mas mais leve' : menor && maior ? 'Maior que ' + menor.um + ' e menor que ' + maior.um : menor ? 'Maior que ' + menor.um : 'Menor que ' + maior.um;
    fig.append(svg, el('figcaption', '', frase + '.')); return fig;
  }

  function filtros() {
    var caixaF = $('filtros'), corpo = el('div', 'corpo'); caixaF.append(corpo);
    function grupo(titulo, chave, ops, cls, onde) {
      var fs = el('fieldset'), d = el('div', 'ops' + (cls ? ' ' + cls : '')); fs.append(el('legend', '', titulo));
      ops.forEach(function (o) {
        var b = el('button', 'op'); b.type = 'button'; b.setAttribute('aria-pressed', 'false');
        if (o[2]) { var c = el('span', 'cor'); c.style.background = o[2]; b.append(c); }
        if (o[3]) { var m = foto(o[3]); m.style.height = o[3].h * escala(o[3]) * 1.5 + 'px'; m.style.width = 'auto'; b.append(m); }
        b.append(o[1]); if (o[4]) b.setAttribute('aria-label', o[4]);
        var ch = o[5] || chave;
        b.onclick = function () { var i = f[ch].indexOf(o[0]); if (i < 0) f[ch].push(o[0]); else f[ch].splice(i, 1); b.setAttribute('aria-pressed', String(i < 0)); mostrar(); };
        d.append(b);
      }); fs.append(d); (onde || corpo).append(fs);
    }
    var pares = function (o) { return Object.keys(o).map(function (k) { return [k, o[k]]; }); };
    grupo('Cores (a ave tem todas as escolhidas)', 'c', Object.keys(CORES).map(function (k) { return [k, CORES[k][0], CORES[k][1]]; }), 'cinco cores');
    grupo('Tamanho', 't', TAM.map(function (t, i) { var c = CONHECIDAS[i - 1]; return i > 0 && i < 4 ? [String(i), c[1], '', por[c[0]], t] : [String(i), i ? 'maior que pomba' : 'menor que pardal', '', null, t]; }), 'cinco tam');
    grupo('Onde você viu', 'o', Object.keys(ONDE).map(function (k) { return [k, ONDE_CURTO[k], '', null, ONDE[k]]; }), 'cinco');
    grupo('Detalhes', 'd', pares(DET));
    grupo('Listas', 'e', [['e', 'Da Estância'], ['s', 'Já vi', '', null, '', 'v'], ['n', 'Ainda não vi', '', null, '', 'v']]);
    var tipos = el('details'); tipos.append(el('summary', '', 'Tipo de ave')); corpo.append(tipos);
    grupo('Tipo de ave', 'g', pares(grupos), '', tipos);
    var ver = el('button', 'ver'); ver.type = 'button'; ver.id = 'ver'; ver.onclick = function () { $('abrir').click(); topo(); }; caixaF.append(ver);
    var barra = document.querySelector('.busca');
    function topo() { window.scrollTo(0, $('resumo').offsetTop - barra.offsetHeight - 14); }   // first results, just below the search bar
    $('abrir').onclick = function () {
      var h = caixaF.hidden; caixaF.hidden = !h; this.setAttribute('aria-expanded', String(h)); raiz.classList.toggle('filtrando', h);
      if (h && barra.getBoundingClientRect().top > 0) topo();   // keep the search bar above the panel
    };
  }

  function ficha(id) {
    var a = por[id], d = $('ficha'); if (!a) return;
    d.textContent = ''; var x = el('button', 'fechar', 'Fechar'); x.type = 'button'; x.onclick = function () { d.close(); };
    var h = el('h2', '', nome(a)); h.id = 'ficha-nome'; var dl = el('dl');
    [['Nome científico', a.sci, 'i'], ['Em inglês', a.en], ['Comprimento', 'cerca de ' + Math.round(a.cm) + ' cm, do bico à ponta da cauda' + (a.est ? ' (estimado)' : '')], ['Peso', 'cerca de ' + peso(a.p)], ['Cores', a.c.map(function (c) { return CORES[c][0].toLowerCase(); }).join(', ')],
     ['Onde', a.o.map(function (o) { return ONDE[o]; }).join('; ')], ['Detalhes', a.d.map(function (o) { return DET[o]; }).join(', ')], ['Tipo', grupos[a.g]],
     ['Lista', a.e ? 'Estância Natureza' : 'Lins']].forEach(function (l) { if (!l[1]) return; var dd = el('dd'); dd.append(l[2] ? el(l[2], '', l[1]) : l[1]); dl.append(el('dt', '', l[0]), dd); });
    var m = el('div', 'mini'); a.s.forEach(function (s) { var b = el('button'); b.type = 'button'; b.dataset.ficha = s; b.append(foto(por[s]), nome(por[s])); m.append(b); });
    // WikiAves addresses are the Portuguese name without accents, the same as our id
    var pe = el('div', 'links'); [['WikiAves', 'fotos e sons', 'https://www.wikiaves.com.br/wiki/' + a.id], ['eBird', 'mapa e registros', 'https://ebird.org/species/' + a.eb],
     ['Wikipédia', 'artigo', a.wp && 'https://pt.wikipedia.org/wiki/' + encodeURIComponent(a.wp.replace(/ /g, '_'))], ['xeno-canto', 'cantos e chamados', a.xc && 'https://xeno-canto.org/species/' + a.xc]].forEach(function (s) {
      if (!s[2]) return;
      var l = el('a', '', s[0]); l.append(el('small', '', s[1])); l.href = s[2]; l.target = '_blank'; l.rel = 'noopener'; pe.append(l);
    });
    var img = foto(a, 'foto'); img.loading = 'eager';
    if (!a.va) d.append(x, img, h); else {
      // the main drawing and the young or female in the same size, to compare
      var vs = el('div', 'variantes'), f0 = el('figure'), l0 = el('figcaption'); l0.append(el('b', '', maiuscula(a.va[0].p))); f0.append(img, l0); vs.append(f0);
      a.va.forEach(function (v) {
        var fig = el('figure'), leg = el('figcaption'), l = el('a', '', v.a ? 'Foto: ' + v.a : 'Foto'); l.href = v.u; l.target = '_blank'; l.rel = 'noopener';
        var lic = el('a', '', v.l); lic.href = v.l === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/deed.pt-br' : 'https://creativecommons.org/licenses/by/4.0/deed.pt-br'; lic.target = '_blank'; lic.rel = 'noopener';
        leg.append(el('b', '', maiuscula(v.t)), l, ', ', lic, ', editada (fundo removido)'); var i = outra(v); i.className = 'foto'; i.loading = 'eager'; fig.append(i, leg); vs.append(fig);
      }); d.append(x, h, vs);
    }
    if (a.txt) d.append(el('p', '', a.txt)); d.append(comparacao(a), dl, caixa(a));
    if (a.f) {
      var fs = el('div', 'fotos'); a.f.forEach(function (ft) {
        var fig = el('figure'), l = el('a'), i = el('img'), leg = [ft[1], ft[2] && 'Foto: ' + ft[2]].filter(Boolean).join('. ');
        l.href = base + 'fotos/' + ft[0]; l.target = '_blank'; i.src = l.href; i.width = ft[3]; i.height = ft[4]; i.loading = 'lazy'; i.alt = 'Foto de ' + a.n + (ft[1] ? ', ' + ft[1] : '');
        l.append(i); fig.append(l); if (leg) fig.append(el('figcaption', '', leg)); fs.append(fig);
      }); d.append(el('h2', '', 'Fotos'), fs);
    }
    d.append(el('h2', '', 'Para saber mais'), pe, el('h2', '', 'Aves parecidas'), m);
    if (!d.open) d.showModal(); d.scrollTop = 0;
  }
  // each bird has its own address (#bem-te-vi), so it can be shared and the Back button closes it
  function rota() { var id = decodeURIComponent(location.hash.slice(1)); if (por[id]) ficha(id); else if ($('ficha').open) $('ficha').close(); }

  // save every picture on the device, a few at a time; anything missing is tried again on the next visit
  function offline() {
    if (!('serviceWorker' in navigator) || !window.caches) return;
    var p = $('offline'), nome = 'aves-img-' + versao, feitas = 0, falhas = 0, fila, todas = [];
    aves.forEach(function (a) { todas.push(imagem(a)); (a.va || []).forEach(function (v) { todas.push(base + 'img/' + v.i); }); });
    navigator.serviceWorker.register(base + 'sw.js').then(function () { return navigator.serviceWorker.ready; }).then(function () { return caches.open(nome); }).then(function (c) {
      return c.keys().then(function (ks) {
        var tem = {}; ks.forEach(function (k) { tem[k.url] = 1; });
        fila = todas.map(function (u) { return new URL(u, location.href).href; }).filter(function (u) { return !tem[u]; }); feitas = todas.length - fila.length;
        function proxima() {
          if (!fila.length) return;
          p.textContent = 'Salvando para usar sem internet: ' + feitas + ' de ' + todas.length + '.';
          return c.add(fila.shift()).then(function () { feitas++; }, function () { falhas++; }).then(function () { if (falhas < 6) return proxima(); });
        }
        return Promise.all([1, 2, 3, 4].map(proxima));
      });
    }).then(function () {
      if (feitas < todas.length) { p.textContent = 'O guia ainda não foi todo salvo para usar sem internet. Abra de novo quando tiver sinal.'; return; }
      p.textContent = 'Pronto para usar sem internet neste aparelho.';
      if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(function () {});
      return caches.keys().then(function (ks) { ks.forEach(function (k) { if (k.indexOf('aves-img-') === 0 && k !== nome) caches.delete(k); }); });
    }).catch(function () { p.textContent = ''; });
  }

  document.addEventListener('click', function (e) { var b = e.target.closest('[data-ficha]'); if (b) { if ($('ficha').open) history.replaceState(null, '', '#' + b.dataset.ficha), rota(); else location.hash = b.dataset.ficha; } else if (e.target === $('ficha')) $('ficha').close(); });
  $('ficha').addEventListener('close', function () { if (location.hash) history.replaceState(null, '', location.pathname + location.search); });
  document.addEventListener('change', function (e) {
    var id = e.target.dataset && e.target.dataset.id; if (!id) return; marcar(id, e.target.checked);
    document.querySelectorAll('[data-id="' + id + '"]').forEach(function (c) { c.checked = e.target.checked; });
    document.querySelectorAll('[data-ave="' + id + '"]').forEach(function (c) { c.classList.toggle('vista', e.target.checked); });
    resumo(+$('resumo').dataset.n, $('resumo').dataset.f);
  });
  window.addEventListener('storage', function (e) { if (e.key === CHAVE && aves.length) { vistas = ler(); mostrar(); } });
  window.addEventListener('hashchange', rota);
  $('q').addEventListener('input', mostrar);

  fetch(base + 'aves.json').then(function (r) { if (!r.ok) throw r.status; return r.json(); }).then(function (d) {
    grupos = {}; d.aves.forEach(function (a) { grupos[a.g] = d.grupos[a.g]; a.k = [a.n, a.pop, a.sci, a.en].map(norm); por[a.id] = a; }); aves = d.aves; versao = d.v;
    filtros(); mostrar(); rota(); offline();
  }).catch(function () { $('lista').textContent = 'Não foi possível carregar as aves. Verifique a internet e recarregue a página. Os guias em PDF também estão disponíveis acima.'; });
})();
