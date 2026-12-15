/**
 * Botón «Registrar incidencia» para Control de Horarios JL.
 *
 * Abre el registro de incidencias de JL (servidor propio con Tailscale, NO Google) con el nombre del trabajador
 * y el servicio/evento ya escritos, para que solo tenga que decir qué ha pasado y, si quiere, hacer una foto.
 *
 * ▼▼▼ ÚNICO DATO QUE DEBES CAMBIAR ▼▼▼
 * Pega aquí el enlace de incidencias que te da la oficina (Incidencias → Servicios y QR → «Copiar enlace»).
 * Recomendado: un servicio llamado «General · Control de horarios».
 */
var INCIDENCIAS_URL = 'https://jefeseguridad.tail062562.ts.net:8443/registrar/vK174TIkGCYT';
/* ▲▲▲ ÚNICO DATO QUE DEBES CAMBIAR ▲▲▲ */

(function () {
  function $(id) { return document.getElementById(id); }

  // Con la jornada en marcha, los datos buenos son los de la jornada abierta (panel «Jornada activa»)
  function datoJornada(etiqueta) {
    var p = $('panelActiva');
    if (!p || p.style.display === 'none') return '';
    var filas = document.querySelectorAll('#detalle .r');
    for (var i = 0; i < filas.length; i++) {
      var sp = filas[i].querySelector('span'), b = filas[i].querySelector('b');
      if (sp && b && sp.textContent.trim().toLowerCase() === etiqueta) return b.textContent.trim();
    }
    return '';
  }

  function nombreActual() {
    var j = datoJornada('nombre');
    if (j) return j;
    var oculto = $('nombre');
    if (oculto && oculto.value) return oculto.value;
    var b = $('nombreBuscar');
    return (b && b.classList.contains('ok')) ? b.value.trim() : '';
  }

  function lugarActual() {
    var ev0 = datoJornada('evento'), sv0 = datoJornada('servicio');
    if (ev0 || sv0) return [ev0, sv0].filter(Boolean).join(' · ').slice(0, 120);
    var partes = [];
    var ev = $('evento');
    if (ev && ev.value && ev.offsetParent !== null) partes.push(ev.options[ev.selectedIndex] ? ev.options[ev.selectedIndex].text : ev.value);
    var on = document.querySelectorAll('#servicio button.on');
    for (var i = 0; i < on.length; i++) partes.push(on[i].textContent.trim());
    return partes.join(' · ').slice(0, 120);
  }

  function abrir() {
    if (!INCIDENCIAS_URL) {
      alert('Falta configurar el enlace de incidencias (archivo incidencias.js). Avisa a la oficina.');
      return;
    }
    var url;
    try { url = new URL(INCIDENCIAS_URL); } catch (e) { alert('El enlace de incidencias no es válido.'); return; }
    var n = nombreActual(), l = lugarActual();
    if (n) url.searchParams.set('nombre', n);
    if (l) url.searchParams.set('lugar', l);
    url.searchParams.set('origen', 'horarios');
    // Siempre en pestaña nueva: esta página (y el contador de la jornada) se queda tal cual.
    var w = window.open(url.href, '_blank');
    if (w) { try { w.opener = null; } catch (e) {} return; }
    // Si el móvil bloquea la pestaña nueva, NO salimos de la jornada: mostramos un enlace para tocar.
    var a = $('incEnlace');
    if (!a) {
      a = document.createElement('a');
      a.id = 'incEnlace'; a.target = '_blank'; a.rel = 'noopener';
      a.style.cssText = 'display:block;margin-top:10px;color:#e8cd6a;font-weight:700;text-align:center;width:100%';
      $('btnIncidencia').parentNode.appendChild(a);
    }
    a.href = url.href; a.textContent = 'Toca aquí para abrir el formulario de incidencia →';
  }

  function insertar() {
    var wrap = document.querySelector('.wrap');
    if (!wrap || $('btnIncidencia')) return;
    var st = document.createElement('style');
    st.textContent =
      '.inc-card{display:flex;align-items:center;gap:12px;background:#1a1405;border:2px solid var(--gold,#c9a227);border-radius:14px;padding:12px 14px;margin-bottom:12px;box-shadow:0 2px 8px rgba(0,0,0,.12)}' +
      '.inc-card .ic{flex:none;width:44px;height:44px;border-radius:50%;background:#c62828;color:#fff;display:flex;align-items:center;justify-content:center;font-size:24px;font-weight:800}' +
      '.inc-card .tx{flex:1;color:#f2e6bf;font-size:14px;line-height:1.3}.inc-card .tx b{display:block;color:var(--gold2,#e8cd6a);font-size:17px;letter-spacing:.5px}' +
      '#btnIncidencia{flex:none;min-height:52px;padding:0 16px;border:0;border-radius:12px;background:var(--gold,#c9a227);color:#111;font-family:inherit;font-weight:800;font-size:17px;cursor:pointer}' +
      '#btnIncidencia:active{transform:scale(.97)}' +
      '@media(max-width:430px){.inc-card{flex-wrap:wrap}.inc-card .tx{flex-basis:calc(100% - 56px)}#btnIncidencia{width:100%}}';
    document.head.appendChild(st);
    var card = document.createElement('div');
    card.className = 'inc-card';
    card.innerHTML = '<div class="ic" aria-hidden="true">!</div>' +
      '<div class="tx"><b>¿Ha pasado algo?</b>Avería, falta de material, llaves, accidente… avisa a la oficina en 1 minuto.</div>' +
      '<button type="button" id="btnIncidencia">⚠ Registrar incidencia</button>';
    wrap.insertBefore(card, wrap.firstChild);
    $('btnIncidencia').addEventListener('click', abrir);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', insertar);
  else insertar();
})();
