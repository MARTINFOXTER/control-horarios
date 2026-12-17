/**
 * Buscador para "Evento / lugar": convierte el <select id="evento"> en un campo donde se escribe
 * y aparecen los eventos que coinciden (igual que el buscador de nombres).
 *
 * El <select> original sigue existiendo (oculto) y es el que guarda el valor, así que el resto de
 * la página no cambia: sigue leyendo y escribiendo $('evento').value y rellenando sus <option>.
 * Este archivo solo mantiene el campo de búsqueda sincronizado con él.
 */
(function () {
  var sel = document.getElementById('evento');
  if (!sel || sel.getAttribute('data-buscador')) return;
  sel.setAttribute('data-buscador', '1');

  var desc = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  function valorReal() { return desc.get.call(sel); }
  function fijarReal(v) { desc.set.call(sel, v); }

  var caja = document.createElement('div');
  caja.className = 'combo';
  var inp = document.createElement('input');
  inp.type = 'text'; inp.id = 'eventoBuscar'; inp.autocomplete = 'off'; inp.spellcheck = false;
  inp.setAttribute('autocapitalize', 'none');
  inp.setAttribute('aria-label', 'Evento o lugar');
  var ul = document.createElement('ul');
  ul.className = 'lista'; ul.id = 'eventoLista';
  caja.appendChild(inp); caja.appendChild(ul);
  sel.parentNode.insertBefore(caja, sel.nextSibling);
  sel.style.display = 'none';

  var estilo = document.createElement('style');
  estilo.textContent = '#eventoBuscar{width:100%;min-height:54px;padding:12px;font-size:17px;border:1.5px solid #d8cba0;border-radius:10px;background:#fff;font-family:inherit;color:#16130a;box-sizing:border-box}' +
    '#eventoBuscar.ok{border-color:#2e7d32;background:#f3faf3;font-weight:600}' +
    '#eventoBuscar:disabled{background:#f4f1e8;color:#8a8270}' +
    '#eventoLista li.act{background:#f6efd2}';
  document.head.appendChild(estilo);

  function plano(s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim(); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function opciones() {
    var o = [];
    for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value !== '') o.push(sel.options[i].value);
    return o;
  }
  function avisar() {
    var ev; try { ev = new Event('change', { bubbles: true }); } catch (e) { ev = document.createEvent('Event'); ev.initEvent('change', true, true); }
    sel.dispatchEvent(ev);
  }

  var activo = -1, mostrados = [];
  function cerrar() { ul.style.display = 'none'; activo = -1; }
  function pintar() {
    var q = plano(inp.value), partes = q ? q.split(' ') : [];
    var todas = opciones();
    mostrados = todas.filter(function (n) { var p = plano(n); return partes.every(function (w) { return p.indexOf(w) >= 0; }); });
    activo = mostrados.length && q ? 0 : -1;
    ul.innerHTML = mostrados.length
      ? mostrados.map(function (n, i) { return '<li data-i="' + i + '"' + (i === activo ? ' class="act"' : '') + '>' + esc(n) + '</li>'; }).join('')
      : '<li class="none">No aparece. Avisa al administrador.</li>';
    ul.style.display = 'block';
  }
  function elegir(v) {
    fijarReal(v);
    inp.value = v; inp.classList.add('ok');
    cerrar();
    avisar();
  }

  // Cuando la página cambia el select (al elegir tipo, restaurar un borrador, recargar listas…)
  function sincronizar() {
    inp.disabled = sel.disabled;
    var v = valorReal();
    if (v) { inp.value = v; inp.classList.add('ok'); }
    else if (inp.classList.contains('ok') || sel.disabled) { inp.value = ''; inp.classList.remove('ok'); }
    var primera = sel.options.length ? sel.options[0] : null;
    inp.placeholder = sel.disabled && primera ? primera.text : 'Escribe para buscar el evento o lugar…';
    if (sel.disabled) cerrar();
  }
  Object.defineProperty(sel, 'value', {
    configurable: true,
    get: function () { return valorReal(); },
    set: function (v) { fijarReal(v); sincronizar(); }
  });
  if (window.MutationObserver) {
    new MutationObserver(sincronizar).observe(sel, { childList: true, subtree: true, attributes: true, attributeFilter: ['disabled'] });
  }

  inp.addEventListener('focus', function () { if (!inp.classList.contains('ok')) pintar(); });
  inp.addEventListener('click', function () { if (inp.classList.contains('ok')) { inp.select(); } pintar(); });
  inp.addEventListener('input', function () {
    if (valorReal() !== '') { fijarReal(''); avisar(); }
    inp.classList.remove('ok');
    pintar();
  });
  inp.addEventListener('keydown', function (e) {
    if (ul.style.display !== 'block') return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!mostrados.length) return;
      activo = (activo + (e.key === 'ArrowDown' ? 1 : -1) + mostrados.length) % mostrados.length;
      Array.prototype.forEach.call(ul.children, function (li, i) { li.classList.toggle('act', i === activo); });
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (activo >= 0 && mostrados[activo]) elegir(mostrados[activo]);
    } else if (e.key === 'Escape') { cerrar(); }
  });
  // mousedown (y no click) para elegir antes de que el campo pierda el foco
  ul.addEventListener('mousedown', function (e) {
    var li = e.target.closest ? e.target.closest('li[data-i]') : null;
    if (!li) return;
    e.preventDefault();
    elegir(mostrados[+li.getAttribute('data-i')]);
  });
  ul.addEventListener('click', function (e) {
    var li = e.target.closest ? e.target.closest('li[data-i]') : null;
    if (li && mostrados[+li.getAttribute('data-i')] && valorReal() !== mostrados[+li.getAttribute('data-i')]) elegir(mostrados[+li.getAttribute('data-i')]);
  });
  inp.addEventListener('blur', function () {
    setTimeout(function () {
      cerrar();
      if (valorReal()) return;
      // Si lo escrito coincide exactamente con un evento (sin tildes ni mayúsculas), se elige solo
      var q = plano(inp.value);
      if (!q) return;
      var igual = opciones().filter(function (n) { return plano(n) === q; });
      if (igual.length === 1) elegir(igual[0]);
    }, 150);
  });
  document.addEventListener('click', function (e) { if (!caja.contains(e.target)) cerrar(); });

  sincronizar();
})();
