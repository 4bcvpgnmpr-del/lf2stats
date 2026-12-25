/* ScoutFlow · Mapa de la liga
   Mapa de España dibujado a mano (funciona sin internet). Se arrastra, se hace zoom con los botones, la rueda o los dos dedos.
   Los equipos cercanos se agrupan en una burbuja con su número; al acercar el mapa se separan.
   Uso: Mapa.abrir({ titulo, equipos:[{nombre, ciudad, lat, lon, escudo, mio}] }) */
(function () {
  "use strict";
  if (window.Mapa) return;
  var K = Math.cos(40.2 * Math.PI / 180), LON0 = -9.6, LAT0 = 44.0, W = 13.3 * K * 100, H = 8.4 * 100; /* 1 grado de latitud = 100 unidades */
  function px(lon) { return (lon - LON0) * K * 100; }
  function py(lat) { return (LAT0 - lat) * 100; }
  var ESP = [[-9.30, 43.05], [-8.90, 43.35], [-8.40, 43.37], [-7.70, 43.75], [-6.80, 43.57], [-5.85, 43.67], [-4.50, 43.40], [-3.80, 43.47], [-3.00, 43.40], [-1.78, 43.37], [-1.30, 43.05], [-0.30, 42.85], [0.65, 42.80], [1.45, 42.60], [1.75, 42.50], [2.95, 42.45], [3.30, 42.32], [3.18, 41.95], [2.78, 41.65], [2.18, 41.38], [1.25, 41.10], [0.85, 40.72], [0.30, 40.20], [-0.30, 39.45], [-0.15, 38.85], [0.23, 38.73], [-0.45, 38.35], [-0.70, 37.60], [-1.85, 36.95], [-2.15, 36.72], [-2.45, 36.83], [-3.60, 36.72], [-4.42, 36.72], [-5.35, 36.15], [-5.60, 36.00], [-6.30, 36.50], [-6.40, 36.90], [-7.40, 37.20], [-7.45, 37.75], [-7.00, 38.15], [-7.25, 38.75], [-6.90, 39.05], [-7.35, 39.65], [-7.00, 39.95], [-6.85, 40.45], [-6.95, 41.00], [-6.55, 41.55], [-6.20, 41.55], [-6.90, 41.95], [-8.10, 41.85], [-8.20, 42.15], [-8.88, 41.88], [-8.85, 42.20], [-8.90, 42.55], [-9.25, 42.95]];
  var ISLAS = [[[2.40, 39.55], [3.00, 39.90], [3.45, 39.75], [3.20, 39.45], [2.70, 39.35]], [[1.15, 38.95], [1.60, 39.10], [1.55, 38.85], [1.30, 38.85]], [[3.80, 40.00], [4.30, 40.00], [4.20, 39.85], [3.85, 39.85]], [[3.10, 39.02], [3.30, 39.15], [3.25, 38.95]]];
  var CAN = [[-17.85, 28.70, 0.30, 0.38], [-16.60, 28.30, 0.55, 0.30], [-15.60, 27.95, 0.32, 0.28], [-14.00, 28.40, 0.45, 0.50], [-13.60, 29.03, 0.32, 0.26], [-17.15, 28.10, 0.16, 0.16], [-18.00, 27.75, 0.14, 0.12]]; /* lon, lat, radio x, radio y (grados) */
  var CAN_BOX = { lon0: -18.6, lon1: -13.0, lat0: 27.4, lat1: 29.4 };

  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function km(a, b) { var R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * R * Math.asin(Math.sqrt(x)); }

  function abrir(op) {
    op = op || {}; if (document.getElementById("mpRaiz")) return null;
    var eqs = (op.equipos || []).filter(function (e) { return isFinite(e.lat) && isFinite(e.lon); });
    var raiz = document.createElement("div"); raiz.id = "mpRaiz";
    raiz.style.cssText = "position:fixed;inset:0;z-index:100000;background:radial-gradient(ellipse at 50% 20%,#17304a 0%,#0a121c 75%);color:#fff;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;";
    raiz.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;"><div style="font-weight:800;font-size:16px;flex:1;">' + esc(op.titulo || "Mapa de la liga") + '</div><button id="mpX" type="button" style="border:0;border-radius:12px;padding:10px 16px;min-height:42px;font:700 14px Inter,system-ui,sans-serif;color:#fff;background:rgba(255,255,255,.14);cursor:pointer;">✕ Cerrar</button></div>'
      + '<div id="mpMapa" style="flex:1 1 0;min-height:0;overflow:hidden;position:relative;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;"><svg id="mpSvg" style="position:absolute;inset:0;width:100%;height:100%;display:block;"></svg>'
      + '<div style="position:absolute;right:12px;top:10px;display:flex;flex-direction:column;gap:6px;"><button class="mpB" id="mpMas" type="button">+</button><button class="mpB" id="mpMenos" type="button">−</button><button class="mpB" id="mpCentro" type="button" style="font-size:14px;">⌂</button></div></div>'
      + '<div id="mpPie" style="flex:0 0 auto;max-height:34vh;overflow:auto;padding:8px 14px 14px;background:rgba(6,12,20,.55);"></div>';
    var st = document.createElement("style"); st.textContent = "#mpRaiz .mpB{width:42px;height:42px;border:0;border-radius:12px;background:rgba(255,255,255,.16);color:#fff;font:800 22px Inter,system-ui,sans-serif;cursor:pointer;} #mpRaiz .mpF{display:flex;align-items:center;gap:10px;padding:8px 4px;border-bottom:1px solid rgba(255,255,255,.1);} #mpRaiz .mpF:last-child{border:0;} #mpRaiz .mpF b{flex:1;min-width:0;} #mpRaiz .mpF small{opacity:.7;display:block;font-weight:500;} #mpRaiz .mpF .km{font-weight:800;color:#ffd27a;white-space:nowrap;}";
    raiz.appendChild(st); document.body.appendChild(raiz);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    var cont = raiz.querySelector("#mpMapa"), svg = raiz.querySelector("#mpSvg"), pie = raiz.querySelector("#mpPie");
    var vw = 0, vh = 0, zoom = 1, cx = W / 2, cy = H / 2, sel = null, escalaBase = 1;
    var mio = eqs.filter(function (e) { return e.mio; })[0] || null;

    function medir() { vw = cont.clientWidth; vh = cont.clientHeight; escalaBase = Math.min(vw / (W + 40), vh / (H + 40)); }
    function aPant(x, y) { var s = escalaBase * zoom; return [vw / 2 + (x - cx) * s, vh / 2 + (y - cy) * s]; }
    function aMapa(sx, sy) { var s = escalaBase * zoom; return [cx + (sx - vw / 2) / s, cy + (sy - vh / 2) / s]; }
    function ruta(pts) { return pts.map(function (p, i) { var q = aPant(px(p[0]), py(p[1])); return (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1); }).join(" ") + "Z"; }

    function grupos() { /* agrupa los equipos que quedan a menos de 30 px unos de otros */
      var gs = [];
      eqs.forEach(function (e) {
        var p = aPant(px(e.lon), py(e.lat)); e._p = p; var g = null;
        for (var i = 0; i < gs.length; i++) { if (Math.hypot(gs[i].x - p[0], gs[i].y - p[1]) < 30) { g = gs[i]; break; } }
        if (!g) { g = { x: p[0], y: p[1], l: [] }; gs.push(g); }
        g.l.push(e); var n = g.l.length; g.x = (g.x * (n - 1) + p[0]) / n; g.y = (g.y * (n - 1) + p[1]) / n;
      });
      return gs;
    }
    function dibujar() {
      var h = '<defs><linearGradient id="mpT" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3b5d7d"/><stop offset="1" stop-color="#25415c"/></linearGradient></defs>';
      h += '<path d="' + ruta(ESP) + '" fill="url(#mpT)" stroke="#8fb4d6" stroke-width="1.6" stroke-linejoin="round"/>';
      ISLAS.forEach(function (i) { h += '<path d="' + ruta(i) + '" fill="url(#mpT)" stroke="#8fb4d6" stroke-width="1.4"/>'; });
      /* Canarias: recuadro propio abajo a la izquierda */
      var bw = Math.min(vw * 0.36, 190), bh = bw * 0.46, bx = 12, by = vh - bh - 12;
      h += '<rect x="' + bx + '" y="' + by + '" width="' + bw + '" height="' + bh + '" rx="10" fill="rgba(8,16,26,.6)" stroke="#8fb4d6" stroke-opacity=".5"/><text x="' + (bx + 8) + '" y="' + (by + 14) + '" font-size="10" fill="#9db3c9" font-weight="700">CANARIAS</text>';
      var cs = bw / (CAN_BOX.lon1 - CAN_BOX.lon0);
      function cp(lon, lat) { return [bx + (lon - CAN_BOX.lon0) * cs, by + 18 + (CAN_BOX.lat1 - lat) * cs * 1.15]; }
      CAN.forEach(function (c) { var p = cp(c[0], c[1]); h += '<ellipse cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" rx="' + (c[2] * cs).toFixed(1) + '" ry="' + (c[3] * cs).toFixed(1) + '" fill="#3b5d7d" stroke="#8fb4d6" stroke-width="1.2"/>'; });
      var gs = [];
      var norm = eqs.filter(function (e) { return !(e.lon < -12.5 && e.lat < 30); }), can = eqs.filter(function (e) { return e.lon < -12.5 && e.lat < 30; });
      var bak = eqs; eqs = norm; gs = grupos(); eqs = bak;
      var gc = []; can.forEach(function (e) { var p = cp(e.lon, e.lat), g = null; for (var i = 0; i < gc.length; i++) if (Math.hypot(gc[i].x - p[0], gc[i].y - p[1]) < 20) { g = gc[i]; break; } if (!g) { g = { x: p[0], y: p[1], l: [] }; gc.push(g); } g.l.push(e); });
      var todos = gs.concat(gc);
      /* línea de viaje desde mi equipo a la selección */
      var selG = sel ? todos.filter(function (g) { return g.l.length === sel.l.length && g.l.every(function (e, i) { return sel.l[i] === e; }); })[0] : null;
      if (selG) sel = selG;
      if (mio && sel && !(sel.l.length === 1 && sel.l[0].mio)) {
        var gm = todos.filter(function (g) { return g.l.indexOf(mio) >= 0; })[0];
        if (gm && gm !== sel) h += '<line x1="' + gm.x.toFixed(1) + '" y1="' + gm.y.toFixed(1) + '" x2="' + sel.x.toFixed(1) + '" y2="' + sel.y.toFixed(1) + '" stroke="#ffd27a" stroke-width="2.5" stroke-dasharray="7 6"/>';
      }
      todos.forEach(function (g, k) {
        var tieneMio = g.l.some(function (e) { return e.mio; }), on = sel && sel.l.every(function (e, i) { return g.l[i] === e; }) && sel.l.length === g.l.length;
        var col = tieneMio ? "#ff7a1a" : "#2f8de4", r = g.l.length > 1 ? 17 : 14;
        h += '<g data-g="' + k + '" style="cursor:pointer;">';
        if (on) h += '<circle cx="' + g.x.toFixed(1) + '" cy="' + g.y.toFixed(1) + '" r="' + (r + 8) + '" fill="none" stroke="#ffd27a" stroke-width="3"/>';
        h += '<circle cx="' + g.x.toFixed(1) + '" cy="' + g.y.toFixed(1) + '" r="' + r + '" fill="' + col + '" stroke="#fff" stroke-width="2.5"/>';
        if (g.l.length > 1) h += '<text x="' + g.x.toFixed(1) + '" y="' + (g.y + 5.5).toFixed(1) + '" text-anchor="middle" font-size="15" font-weight="800" fill="#fff">' + g.l.length + '</text>';
        else h += '<text x="' + g.x.toFixed(1) + '" y="' + (g.y + 5).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#fff">🏀</text>';
        h += '</g>';
      });
      svg.innerHTML = h; svg._gs = todos;
    }
    function ficha(e) {
      var d = mio && !e.mio ? Math.round(km(mio, e) / 10) * 10 : null;
      return '<div class="mpF"><div style="width:10px;height:10px;border-radius:50%;background:' + (e.mio ? "#ff7a1a" : "#2f8de4") + ';flex:0 0 auto;"></div><b>' + esc(e.nombre) + '<small>' + esc(e.ciudad) + (e.mio ? " · tu equipo" : "") + '</small></b>' + (d !== null ? '<span class="km">' + (d < 5 ? "misma zona" : "≈ " + d + " km") + '</span>' : "") + '</div>';
    }
    function lista() {
      if (sel) { pie.innerHTML = '<div style="font-weight:800;margin-bottom:4px;">' + (sel.l.length > 1 ? sel.l.length + " equipos en esta zona" : esc(sel.l[0].ciudad)) + '</div>' + sel.l.map(ficha).join("") + '<div style="opacity:.6;font-size:12px;margin-top:6px;">Toca un hueco vacío del mapa para ver toda la liga.</div>'; return; }
      var orden = eqs.slice().sort(function (a, b) { return (mio ? km(mio, a) - km(mio, b) : a.nombre.localeCompare(b.nombre, "es")); });
      pie.innerHTML = '<div style="font-weight:800;margin-bottom:4px;">' + (mio ? "Viajes desde " + esc(mio.ciudad) + " (en línea recta, de más cerca a más lejos)" : "Equipos de la liga") + '</div>' + orden.map(ficha).join("")
        + (op.sinCiudad && op.sinCiudad.length ? '<div style="opacity:.65;font-size:12px;margin-top:8px;">Sin ciudad todavía: ' + esc(op.sinCiudad.join(", ")) + '</div>' : "");
    }
    function pinta() { dibujar(); lista(); }
    function zoomA(f) { zoom = Math.max(1, Math.min(14, zoom * f)); pinta(); }
    raiz.querySelector("#mpMas").onclick = function () { zoomA(1.6); }; raiz.querySelector("#mpMenos").onclick = function () { zoomA(1 / 1.6); };
    raiz.querySelector("#mpCentro").onclick = function () { zoom = 1; cx = W / 2; cy = H / 2; sel = null; pinta(); };
    cont.addEventListener("wheel", function (e) { e.preventDefault(); zoomA(e.deltaY < 0 ? 1.2 : 1 / 1.2); }, { passive: false });
    var pts = {}, d0 = 0, z0 = 1, movido = 0;
    cont.addEventListener("pointerdown", function (e) { if (e.target.closest(".mpB")) return; cont.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; movido = 0; var ids = Object.keys(pts); if (ids.length === 2) { d0 = Math.hypot(pts[ids[0]].x - pts[ids[1]].x, pts[ids[0]].y - pts[ids[1]].y); z0 = zoom; } cont.style.cursor = "grabbing"; });
    cont.addEventListener("pointermove", function (e) {
      var p = pts[e.pointerId]; if (!p) return; var ids = Object.keys(pts);
      if (ids.length === 2) { pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var d = Math.hypot(pts[ids[0]].x - pts[ids[1]].x, pts[ids[0]].y - pts[ids[1]].y); if (d0) { zoom = Math.max(1, Math.min(14, z0 * d / d0)); pinta(); } movido = 99; return; }
      var dx = e.clientX - p.x, dy = e.clientY - p.y; movido += Math.abs(dx) + Math.abs(dy); if (movido < 6) return;
      var s = escalaBase * zoom; cx -= dx / s; cy -= dy / s; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; pinta();
    });
    function suelta(e) {
      var era = pts[e.pointerId]; delete pts[e.pointerId]; cont.style.cursor = "grab";
      if (era && movido < 6 && !Object.keys(pts).length) {
        var g = e.target.closest("[data-g]");
        if (g) { var gr = svg._gs[+g.getAttribute("data-g")]; sel = gr; if (gr.l.length > 1 && zoom < 12 && gr.l.every(function (x) { return x._p; })) { /* un toque en una burbuja la abre; con doble toque se acerca */ } }
        else sel = null;
        pinta();
      }
    }
    cont.addEventListener("pointerup", suelta); cont.addEventListener("pointercancel", function (e) { delete pts[e.pointerId]; });
    cont.addEventListener("dblclick", function (e) { var r = cont.getBoundingClientRect(), m = aMapa(e.clientX - r.left, e.clientY - r.top); cx = m[0]; cy = m[1]; zoomA(2); });
    function fin() { window.removeEventListener("resize", re); document.removeEventListener("keydown", tecla); document.body.style.overflow = prev; if (raiz.parentNode) raiz.parentNode.removeChild(raiz); }
    function tecla(e) { if (e.key === "Escape") fin(); }
    function re() { medir(); pinta(); }
    raiz.querySelector("#mpX").onclick = fin; document.addEventListener("keydown", tecla); window.addEventListener("resize", re);
    lista(); medir(); pinta(); requestAnimationFrame(re);
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { re(); }); ro.observe(cont); }
    return { cerrar: fin };
  }
  window.Mapa = { abrir: abrir };
})();
