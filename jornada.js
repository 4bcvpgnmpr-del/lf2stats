/* ScoutFlow · Resumen de la jornada
   Se abre solo al pulsar el botón. Muestra, jornada a jornada: los resultados, los partidos destacados,
   la jugadora de la jornada y cómo se movió la tabla.
   Uso: Jornada.abrir({ titulo, mio, inicial, jornadas:[{ j, etq, partidos:[{l,v,pl,pv,fecha,lE,vE}],
        mejor:{nombre,equipo,foto,val,stats:[{l,v}]}|null,
        tabla:[{equipo, escudo, pos, antes, pts}] }] }) */
(function () {
  "use strict";
  if (window.Jornada) return;
  var CSS = "@keyframes jrUp{from{opacity:0;transform:translateY(14px)}to{opacity:1;transform:none}}" +
    "#jrRaiz .jr-b{animation:jrUp .45s ease-out both}" +
    "#jrRaiz button{font-family:inherit}" +
    "@media (prefers-reduced-motion:reduce){#jrRaiz .jr-b{animation:none}}";
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ini(n) { var p = String(n || "").split(/[\s,]+/).filter(Boolean); return ((p[0] || "?")[0] + ((p[1] || "")[0] || "")).toUpperCase(); }
  function esc2(u) { return u ? '<img src="' + esc(u) + '" alt="" style="width:22px;height:22px;object-fit:contain;vertical-align:middle;margin-right:6px;" onerror="this.style.display=\'none\'">' : ""; }

  function abrir(op) {
    op = op || {}; var J = op.jornadas || [];
    if (!J.length) { alert("Todavía no hay jornadas jugadas para el resumen."); return null; }
    if (document.getElementById("jrRaiz")) return null;
    if (!document.getElementById("jrCss")) { var st = document.createElement("style"); st.id = "jrCss"; st.textContent = CSS; document.head.appendChild(st); }
    var raiz = document.createElement("div"); raiz.id = "jrRaiz";
    raiz.setAttribute("role", "dialog"); raiz.setAttribute("aria-label", "Resumen de la jornada");
    raiz.style.cssText = "position:fixed;inset:0;z-index:100000;background:#0d1522;color:#fff;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden;";
    document.body.appendChild(raiz); var prevOv = document.body.style.overflow; document.body.style.overflow = "hidden";
    var idx = J.length - 1;
    if (op.inicial != null) { for (var k = 0; k < J.length; k++) if (J[k].j === op.inicial) idx = k; }
    var mio = String(op.mio || "").toLowerCase();

    function cerrar() { document.removeEventListener("keydown", tecla); document.body.style.overflow = prevOv; raiz.remove(); }
    function tecla(e) { if (e.key === "Escape") cerrar(); else if (e.key === "ArrowLeft" && idx > 0) { idx--; pintar(); } else if (e.key === "ArrowRight" && idx < J.length - 1) { idx++; pintar(); } }
    document.addEventListener("keydown", tecla);

    function pintar() {
      var d = J[idx], h = "";
      h += '<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;border-bottom:1px solid #223048;flex:0 0 auto;">' +
        '<div style="flex:1;min-width:0;"><div style="font-size:12px;letter-spacing:.12em;color:#f2b457;font-weight:800;">RESUMEN DE LA JORNADA</div>' +
        '<div style="font-size:18px;font-weight:900;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(op.titulo || "") + '</div></div>' +
        '<button id="jrX" aria-label="Cerrar" style="background:#1b2a40;border:1px solid #2f4466;color:#fff;border-radius:10px;padding:8px 14px;font-weight:800;cursor:pointer;">✕ Cerrar</button></div>';
      h += '<div style="display:flex;gap:6px;overflow-x:auto;padding:10px 14px;flex:0 0 auto;">' + J.map(function (x, i) {
        return '<button data-i="' + i + '" style="flex:0 0 auto;border-radius:999px;padding:7px 14px;font-weight:800;cursor:pointer;border:1px solid ' + (i === idx ? "#f2b457" : "#2f4466") + ';background:' + (i === idx ? "#f2b457" : "#16233a") + ';color:' + (i === idx ? "#2b1d00" : "#cfe0f5") + ';">' + esc(x.etq || ("J" + x.j)) + '</button>'; }).join("") + '</div>';
      h += '<div style="flex:1;overflow:auto;padding:4px 14px 24px;"><div style="max-width:760px;margin:0 auto;">';

      /* resultados */
      h += '<div class="jr-b"><div style="font-weight:900;margin:10px 0 8px;font-size:15px;">Resultados</div>';
      d.partidos.forEach(function (p) {
        var gl = p.pl > p.pv, esMio = mio && (String(p.l).toLowerCase() === mio || String(p.v).toLowerCase() === mio);
        h += '<div style="display:grid;grid-template-columns:1fr auto 1fr;gap:8px;align-items:center;background:' + (esMio ? "#1d2f4d" : "#142036") + ';border:1px solid ' + (esMio ? "#f2b457" : "#223048") + ';border-radius:12px;padding:10px 12px;margin-bottom:6px;">' +
          '<div style="text-align:right;font-weight:' + (gl ? 900 : 500) + ';opacity:' + (gl ? 1 : .72) + ';">' + esc(p.l) + esc2(p.lE).replace("margin-right:6px", "margin-left:6px") + '</div>' +
          '<div style="font-weight:900;font-size:18px;background:#0b1424;border-radius:8px;padding:3px 10px;white-space:nowrap;">' + esc(p.pl) + ' - ' + esc(p.pv) + '</div>' +
          '<div style="font-weight:' + (!gl ? 900 : 500) + ';opacity:' + (!gl ? 1 : .72) + ';">' + esc2(p.vE) + esc(p.v) + '</div></div>';
      });
      h += '</div>';

      /* destacados */
      var ps = d.partidos.slice(), amplia = null, igualado = null;
      ps.forEach(function (p) { var df = Math.abs(p.pl - p.pv); if (!amplia || df > amplia.df) amplia = { p: p, df: df }; if (!igualado || df < igualado.df) igualado = { p: p, df: df }; });
      if (ps.length > 1 && amplia && igualado) {
        var t = function (p) { return esc(p.l) + ' ' + esc(p.pl) + '-' + esc(p.pv) + ' ' + esc(p.v); };
        h += '<div class="jr-b" style="animation-delay:.1s;display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:8px;margin-top:12px;">' +
          '<div style="background:#142036;border:1px solid #223048;border-radius:12px;padding:10px 12px;"><div style="font-size:12px;color:#8fb0d6;font-weight:800;">VICTORIA MÁS AMPLIA</div><div style="font-weight:800;margin-top:3px;">' + t(amplia.p) + '</div><div style="color:#f2b457;font-weight:900;">+' + amplia.df + ' puntos</div></div>' +
          '<div style="background:#142036;border:1px solid #223048;border-radius:12px;padding:10px 12px;"><div style="font-size:12px;color:#8fb0d6;font-weight:800;">FINAL MÁS IGUALADO</div><div style="font-weight:800;margin-top:3px;">' + t(igualado.p) + '</div><div style="color:#f2b457;font-weight:900;">' + igualado.df + (igualado.df === 1 ? ' punto' : ' puntos') + ' de diferencia</div></div></div>';
      }

      /* jugadora de la jornada */
      if (d.mejor) {
        var m = d.mejor;
        h += '<div class="jr-b" style="animation-delay:.2s;margin-top:14px;"><div style="font-weight:900;margin:0 0 8px;font-size:15px;">Jugadora de la jornada</div>' +
          '<div style="display:flex;gap:14px;align-items:center;background:linear-gradient(120deg,#2b2410,#142036);border:1px solid #f2b457;border-radius:14px;padding:12px;">' +
          (m.foto ? '<img src="' + esc(m.foto) + '" alt="" style="width:84px;height:84px;border-radius:50%;object-fit:cover;object-position:top;border:3px solid #f2b457;flex:0 0 auto;" onerror="this.outerHTML=\'<div style=&quot;width:84px;height:84px;border-radius:50%;background:#1b2a40;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:26px;flex:0 0 auto;&quot;>' + esc(ini(m.nombre)) + '</div>\'">'
            : '<div style="width:84px;height:84px;border-radius:50%;background:#1b2a40;display:flex;align-items:center;justify-content:center;font-weight:900;font-size:26px;flex:0 0 auto;">' + esc(ini(m.nombre)) + '</div>') +
          '<div style="min-width:0;flex:1;"><div style="font-size:19px;font-weight:900;">' + esc(m.nombre) + '</div><div style="color:#9fb2c6;font-size:13px;">' + esc(m.equipo) + '</div>' +
          '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px;">' + [{ l: "VAL", v: m.val }].concat(m.stats || []).map(function (s, i) {
            return '<div style="background:#0b1424;border-radius:8px;padding:4px 10px;text-align:center;"><div style="font-weight:900;font-size:' + (i ? 16 : 20) + 'px;color:' + (i ? "#fff" : "#f2b457") + ';">' + esc(s.v) + '</div><div style="font-size:10px;color:#8fb0d6;font-weight:800;">' + esc(s.l) + '</div></div>'; }).join("") + '</div></div></div></div>';
      }

      /* tabla */
      if (d.tabla && d.tabla.length) {
        h += '<div class="jr-b" style="animation-delay:.3s;margin-top:14px;"><div style="font-weight:900;margin:0 0 8px;font-size:15px;">Cómo quedó la tabla</div>' +
          d.tabla.map(function (t) {
            var dif = t.antes ? t.antes - t.pos : 0, fl = dif > 0 ? '<span style="color:#4ade80;font-weight:900;">▲ ' + dif + '</span>' : dif < 0 ? '<span style="color:#f87171;font-weight:900;">▼ ' + (-dif) + '</span>' : '<span style="color:#6b7f99;">=</span>';
            var esMio = mio && String(t.equipo).toLowerCase() === mio;
            return '<div style="display:grid;grid-template-columns:30px 1fr 56px 52px;gap:6px;align-items:center;padding:7px 10px;border-radius:10px;margin-bottom:4px;background:' + (esMio ? "#1d2f4d" : "#142036") + ';border:1px solid ' + (t.pos <= 4 ? "#2f6b4a" : "#223048") + ';">' +
              '<div style="font-weight:900;text-align:center;border-radius:6px;background:' + (t.pos <= 4 ? "#1f6b45" : "#223048") + ';">' + t.pos + '</div>' +
              '<div style="font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">' + esc2(t.escudo) + esc(t.equipo) + '</div>' +
              '<div style="text-align:right;font-weight:900;">' + t.pts + ' pts</div><div style="text-align:right;">' + fl + '</div></div>'; }).join("") +
          '<div style="color:#8fb0d6;font-size:12px;margin-top:6px;">Las flechas comparan con la jornada anterior. En verde, la zona de los 4 primeros.</div></div>';
      }
      h += '</div></div>';
      raiz.innerHTML = h;
      raiz.querySelector("#jrX").addEventListener("click", cerrar);
      raiz.querySelectorAll("button[data-i]").forEach(function (b) { b.addEventListener("click", function () { idx = +b.getAttribute("data-i"); pintar(); }); });
      var act = raiz.querySelector('button[data-i="' + idx + '"]'); if (act && act.scrollIntoView) act.scrollIntoView({ inline: "center", block: "nearest" });
    }
    pintar();
    return { cerrar: cerrar };
  }
  window.Jornada = { abrir: abrir };
})();
