/* ScoutFlow · Mapa de la liga
   Mapa de España dibujado a mano (funciona sin internet). Se arrastra y se acerca con los botones, la rueda o dos dedos.
   Cada equipo es un escudo sobre su ciudad; los cercanos se agrupan en una burbuja que se abre al acercar o al tocarla.
   Desde tu equipo salen arcos hacia los rivales con los kilómetros del viaje.
   Uso: Mapa.abrir({ titulo, equipos:[{nombre, ciudad, lat, lon, escudo, mio}], sinCiudad:[] }) */
(function () {
  "use strict";
  if (window.Mapa) return;
  var K = Math.cos(40.2 * Math.PI / 180), LON0 = -10.4, LAT0 = 44.3, W = 15 * K * 100, H = 8.8 * 100; /* 1 grado de latitud = 100 unidades */
  function px(lon) { return (lon - LON0) * K * 100; }
  function py(lat) { return (LAT0 - lat) * 100; }
  var ESP = [[-9.27, 42.91], [-9.13, 43.20], [-8.81, 43.32], [-8.40, 43.37], [-8.33, 43.57], [-7.68, 43.79], [-7.04, 43.54], [-6.54, 43.55], [-6.15, 43.57], [-5.85, 43.66], [-5.66, 43.54], [-5.06, 43.46], [-4.75, 43.42], [-4.30, 43.39], [-3.78, 43.47], [-3.43, 43.41], [-2.93, 43.38], [-2.50, 43.37], [-1.98, 43.32], [-1.79, 43.39], [-1.70, 43.30], [-1.45, 43.30], [-1.35, 43.03], [-1.00, 43.00], [-0.73, 42.90], [-0.30, 42.80], [0.00, 42.70], [0.35, 42.80], [0.70, 42.85], [1.00, 42.80], [1.45, 42.60], [1.73, 42.50], [2.00, 42.35], [2.30, 42.40], [2.65, 42.40], [3.17, 42.43], [3.32, 42.32], [3.18, 42.25], [3.20, 42.05], [3.13, 41.85], [2.80, 41.68], [2.45, 41.55], [2.18, 41.38], [1.95, 41.27], [1.80, 41.22], [1.25, 41.11], [0.99, 41.07], [0.88, 40.72], [0.70, 40.75], [0.47, 40.47], [0.40, 40.36], [0.15, 40.09], [0.03, 39.99], [-0.20, 39.60], [-0.30, 39.45], [-0.25, 39.17], [-0.15, 38.97], [0.20, 38.80], [0.23, 38.73], [0.05, 38.64], [-0.12, 38.54], [-0.48, 38.34], [-0.55, 38.19], [-0.68, 37.97], [-0.69, 37.63], [-0.98, 37.60], [-1.31, 37.56], [-1.58, 37.40], [-1.82, 37.18], [-2.10, 36.85], [-2.19, 36.72], [-2.46, 36.83], [-3.02, 36.74], [-3.52, 36.72], [-3.87, 36.75], [-4.42, 36.72], [-4.88, 36.50], [-5.14, 36.43], [-5.35, 36.13], [-5.61, 36.01], [-5.92, 36.19], [-6.09, 36.28], [-6.30, 36.53], [-6.35, 36.78], [-6.45, 36.95], [-6.95, 37.20], [-7.42, 37.17], [-7.45, 37.55], [-7.35, 37.95], [-7.20, 38.20], [-7.30, 38.65], [-6.97, 38.88], [-7.15, 39.10], [-7.30, 39.40], [-7.35, 39.67], [-7.00, 39.95], [-6.90, 40.20], [-6.85, 40.45], [-6.80, 40.80], [-6.95, 41.00], [-6.55, 41.40], [-6.20, 41.58], [-6.60, 41.65], [-6.80, 41.95], [-7.40, 41.85], [-8.10, 41.82], [-8.20, 42.05], [-8.65, 42.05], [-8.87, 41.88], [-8.78, 42.23], [-8.90, 42.45], [-9.05, 42.55], [-9.00, 42.75], [-9.15, 42.85]];
  var PORT = [[-8.87, 41.88], [-8.75, 41.15], [-9.05, 40.20], [-9.38, 39.36], [-9.50, 38.78], [-9.20, 38.70], [-8.88, 37.95], [-8.99, 37.02], [-8.40, 37.08], [-7.42, 37.17], [-7.45, 37.55], [-7.35, 37.95], [-7.20, 38.20], [-7.30, 38.65], [-6.97, 38.88], [-7.15, 39.10], [-7.30, 39.40], [-7.35, 39.67], [-7.00, 39.95], [-6.90, 40.20], [-6.85, 40.45], [-6.80, 40.80], [-6.95, 41.00], [-6.55, 41.40], [-6.20, 41.58], [-6.60, 41.65], [-6.80, 41.95], [-7.40, 41.85], [-8.10, 41.82], [-8.20, 42.05], [-8.65, 42.05]];
  var FRA = [[-1.79, 43.39], [-1.70, 43.30], [-1.45, 43.30], [-1.35, 43.03], [-1.00, 43.00], [-0.73, 42.90], [-0.30, 42.80], [0.00, 42.70], [0.35, 42.80], [0.70, 42.85], [1.00, 42.80], [1.45, 42.60], [1.73, 42.50], [2.00, 42.35], [2.30, 42.40], [2.65, 42.40], [3.17, 42.43], [3.30, 43.10], [3.0, 44.5], [-1.9, 44.5], [-1.4, 43.5]];
  var ISLAS = [[[2.35, 39.55], [2.63, 39.70], [3.05, 39.88], [3.15, 39.95], [3.47, 39.72], [3.18, 39.45], [3.15, 39.33], [2.90, 39.50], [2.62, 39.48]], [[3.82, 40.00], [4.10, 40.05], [4.30, 39.93], [4.10, 39.83], [3.85, 39.88]], [[1.30, 39.05], [1.55, 39.10], [1.62, 38.95], [1.40, 38.85], [1.28, 38.90]], [[1.38, 38.70], [1.50, 38.73], [1.48, 38.65], [1.40, 38.64]]];
  var CAN = [[-17.85, 28.70, 0.30, 0.38], [-16.60, 28.30, 0.55, 0.30], [-15.60, 27.95, 0.32, 0.28], [-14.00, 28.40, 0.45, 0.50], [-13.60, 29.03, 0.32, 0.26], [-17.15, 28.10, 0.16, 0.16], [-18.00, 27.75, 0.14, 0.12]];
  var CAN_BOX = { lon0: -18.6, lon1: -13.0, lat0: 27.4, lat1: 29.4 };

  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function km(a, b) { var R = 6371, r = Math.PI / 180, dl = (b.lat - a.lat) * r, dn = (b.lon - a.lon) * r, x = Math.sin(dl / 2) * Math.sin(dl / 2) + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dn / 2) * Math.sin(dn / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  function ciudadCorta(c) { return String(c || "").replace(/\s*\(.*\)\s*/, ""); }
  function ini(n) { return String(n || "?").split(/\s+/).filter(Boolean).map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase(); }
  function horas(k) { var h = k * 1.3 / 85; if (h < 0.4) return "menos de media hora"; var r = Math.round(h * 2) / 2; return "≈ " + String(r).replace(".", ",") + " h en coche"; }

  function abrir(op) {
    op = op || {}; if (document.getElementById("mpRaiz")) return null;
    var eqs = (op.equipos || []).filter(function (e) { return isFinite(e.lat) && isFinite(e.lon); });
    var mio = eqs.filter(function (e) { return e.mio; })[0] || null;
    var raiz = document.createElement("div"); raiz.id = "mpRaiz";
    raiz.style.cssText = "position:fixed;inset:0;z-index:100000;background:#07101a;color:#fff;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;";
    raiz.innerHTML = '<div style="display:flex;align-items:center;gap:10px;padding:10px 14px;"><div style="font-weight:800;font-size:16px;flex:1;">🗺 ' + esc(op.titulo || "Mapa de la liga") + '</div><button id="mpX" type="button" style="border:0;border-radius:12px;padding:10px 16px;min-height:42px;font:700 14px Inter,system-ui,sans-serif;color:#fff;background:rgba(255,255,255,.14);cursor:pointer;">✕ Cerrar</button></div>'
      + '<div id="mpChips" style="display:flex;gap:6px;padding:0 14px 8px;overflow-x:auto;flex:0 0 auto;"></div>'
      + '<div id="mpMapa" style="flex:1 1 0;min-height:0;overflow:hidden;position:relative;touch-action:none;user-select:none;-webkit-user-select:none;cursor:grab;background:radial-gradient(ellipse at 40% 35%,#173a57 0%,#0c2236 55%,#07121d 100%);">'
      + '<svg id="mpSvg" style="position:absolute;inset:0;width:100%;height:100%;display:block;"></svg>'
      + '<div style="position:absolute;right:12px;top:10px;display:flex;flex-direction:column;gap:6px;"><button class="mpB" id="mpMas" type="button">+</button><button class="mpB" id="mpMenos" type="button">−</button><button class="mpB" id="mpCentro" type="button" style="font-size:15px;">⌂</button></div>'
      + '<div id="mpPop" class="mpP" style="position:absolute;left:50%;transform:translateX(-50%);bottom:12px;width:min(94%,440px);display:none;"></div></div>'
      + '<div id="mpPie" style="flex:0 0 auto;max-height:26vh;overflow:auto;padding:8px 14px 14px;background:#0a1622;border-top:1px solid rgba(255,255,255,.08);"></div>';
    var st = document.createElement("style");
    st.textContent = "#mpRaiz .mpB{width:42px;height:42px;border-radius:12px;background:rgba(10,22,34,.8);border:1px solid rgba(255,255,255,.2);color:#fff;font:800 22px Inter,system-ui,sans-serif;cursor:pointer;}"
      + "#mpRaiz .chip{flex:0 0 auto;background:rgba(10,22,34,.82);border:1px solid rgba(255,255,255,.18);border-radius:12px;padding:6px 10px;font-size:12px;line-height:1.25;} #mpRaiz .chip b{display:block;font-size:13px;} #mpRaiz .chip span{opacity:.65;}"
      + "#mpRaiz .mpF{display:flex;align-items:center;gap:10px;padding:8px 2px;border-bottom:1px solid rgba(255,255,255,.08);} #mpRaiz .mpF:last-child{border:0;} #mpRaiz .mpF .t{flex:1;min-width:0;font-weight:700;} #mpRaiz .mpF small{display:block;opacity:.65;font-weight:500;} #mpRaiz .km{font-weight:800;color:#ffd27a;white-space:nowrap;text-align:right;} #mpRaiz .km small{color:#9db3c9;font-weight:500;}"
      + "#mpRaiz .av{width:34px;height:34px;border-radius:50%;background:#fff;border:2px solid #2f8de4;display:flex;align-items:center;justify-content:center;overflow:hidden;flex:0 0 auto;font-weight:800;font-size:12px;color:#1b2432;} #mpRaiz .av.m{border-color:#ff7a1a;} #mpRaiz .av img{width:100%;height:100%;object-fit:contain;}"
      + "#mpRaiz .card{background:rgba(10,22,34,.95);border:1px solid rgba(255,255,255,.2);border-radius:16px;padding:10px 12px;box-shadow:0 14px 34px rgba(0,0,0,.5);}"
      + "@keyframes mpFlujo{to{stroke-dashoffset:-26;}} @keyframes mpPulso{0%{r:18;opacity:.7;}100%{r:44;opacity:0;}} @media (prefers-reduced-motion:reduce){#mpRaiz *{animation:none !important;}}";
    raiz.appendChild(st); document.body.appendChild(raiz);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    var cont = raiz.querySelector("#mpMapa"), svg = raiz.querySelector("#mpSvg"), pie = raiz.querySelector("#mpPie"), pop = raiz.querySelector("#mpPop"), chips = raiz.querySelector("#mpChips");
    var vw = 0, vh = 0, zoom = 1, cx = W / 2, cy = H / 2, sel = null, escalaBase = 1, todos = [];

    function medir() { vw = cont.clientWidth; vh = cont.clientHeight; escalaBase = Math.min(vw / (W + 30), vh / (H + 30)); }
    function aPant(x, y) { var s = escalaBase * zoom; return [vw / 2 + (x - cx) * s, vh / 2 + (y - cy) * s]; }
    function aMapa(sx, sy) { var s = escalaBase * zoom; return [cx + (sx - vw / 2) / s, cy + (sy - vh / 2) / s]; }
    function ruta(pts) { return pts.map(function (p, i) { var q = aPant(px(p[0]), py(p[1])); return (i ? "L" : "M") + q[0].toFixed(1) + " " + q[1].toFixed(1); }).join(" ") + "Z"; }
    function avatar(e, cls) { return '<span class="av ' + (cls || "") + '">' + (e.escudo ? '<img src="' + esc(e.escudo) + '" alt="" onerror="this.replaceWith(document.createTextNode(\'' + esc(ini(e.nombre)) + '\'))">' : esc(ini(e.nombre))) + '</span>'; }

    function agrupar() {
      var gs = [], inset = [], bw = Math.min(vw * 0.4, 210), bh = bw * 0.5, bx = 12, by = vh - bh - 12;
      var cs = bw / (CAN_BOX.lon1 - CAN_BOX.lon0);
      function cp(lon, lat) { return [bx + (lon - CAN_BOX.lon0) * cs, by + 20 + (CAN_BOX.lat1 - lat) * cs * 1.15]; }
      eqs.forEach(function (e) {
        var can = e.lon < -12.5 && e.lat < 30, p = can ? cp(e.lon, e.lat) : aPant(px(e.lon), py(e.lat)), lista = can ? inset : gs, g = null;
        for (var i = 0; i < lista.length; i++) { if (Math.hypot(lista[i].x - p[0], lista[i].y - p[1]) < (can ? 24 : 36)) { g = lista[i]; break; } }
        if (!g) { g = { x: p[0], y: p[1], l: [], can: can }; lista.push(g); }
        g.l.push(e); var n = g.l.length; g.x = (g.x * (n - 1) + p[0]) / n; g.y = (g.y * (n - 1) + p[1]) / n;
      });
      return { gs: gs.concat(inset), box: { bx: bx, by: by, bw: bw, bh: bh, cs: cs, cp: cp } };
    }
    function mismo(a, b) { return a && b && a.l.length === b.l.length && a.l.every(function (e, i) { return b.l[i] === e; }); }

    function dibujar() {
      var h = '<defs><linearGradient id="mpT" x1="0" y1="0" x2="0.3" y2="1"><stop offset="0" stop-color="#4f7a9f"/><stop offset="1" stop-color="#2c4d6b"/></linearGradient>'
        + '<linearGradient id="mpP" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a4660"/><stop offset="1" stop-color="#1c3347"/></linearGradient>'
        + '<filter id="mpS" x="-30%" y="-30%" width="160%" height="160%"><feDropShadow dx="0" dy="3" stdDeviation="3" flood-color="#000" flood-opacity=".55"/></filter>'
        + '<filter id="mpG" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="6"/></filter></defs>';
      var g0 = "";
      for (var lo = -12; lo <= 6; lo += 2) { var a = aPant(px(lo), py(44.5)), b = aPant(px(lo), py(35.5)); g0 += "M" + a[0].toFixed(0) + " " + a[1].toFixed(0) + "L" + b[0].toFixed(0) + " " + b[1].toFixed(0); }
      for (var la = 36; la <= 44; la += 2) { var c = aPant(px(-12), py(la)), d = aPant(px(6), py(la)); g0 += "M" + c[0].toFixed(0) + " " + c[1].toFixed(0) + "L" + d[0].toFixed(0) + " " + d[1].toFixed(0); }
      h += '<path d="' + g0 + '" stroke="#fff" stroke-opacity=".05" stroke-width="1" fill="none"/>';
      h += '<path d="' + ruta(FRA) + '" fill="url(#mpP)" opacity=".55"/><path d="' + ruta(PORT) + '" fill="url(#mpP)" opacity=".7"/>';
      h += '<path d="' + ruta(ESP) + '" fill="#6fb3ff" opacity=".28" filter="url(#mpG)"/>';
      h += '<path d="' + ruta(ESP) + '" fill="url(#mpT)" stroke="#a9cdef" stroke-width="1.8" stroke-linejoin="round" filter="url(#mpS)"/>';
      ISLAS.forEach(function (i) { h += '<path d="' + ruta(i) + '" fill="url(#mpT)" stroke="#a9cdef" stroke-width="1.5" stroke-linejoin="round" filter="url(#mpS)"/>'; });
      var pe = aPant(px(-3.6), py(40.2)); h += '<text x="' + pe[0].toFixed(0) + '" y="' + pe[1].toFixed(0) + '" text-anchor="middle" font-size="' + Math.max(12, 15 * Math.sqrt(zoom)).toFixed(0) + '" font-weight="800" fill="#fff" fill-opacity=".18" letter-spacing="6" style="pointer-events:none;">ESPAÑA</text>';
      var pp = aPant(px(-8.0), py(39.6)); h += '<text x="' + pp[0].toFixed(0) + '" y="' + pp[1].toFixed(0) + '" text-anchor="middle" font-size="' + Math.max(9, 10 * Math.sqrt(zoom)).toFixed(0) + '" font-weight="700" fill="#fff" fill-opacity=".2" letter-spacing="3" style="pointer-events:none;">PORTUGAL</text>';
      var ag = agrupar(); todos = ag.gs; var B = ag.box;
      h += '<rect x="' + B.bx + '" y="' + B.by + '" width="' + B.bw + '" height="' + B.bh + '" rx="12" fill="rgba(7,16,26,.78)" stroke="#a9cdef" stroke-opacity=".45"/><text x="' + (B.bx + 10) + '" y="' + (B.by + 15) + '" font-size="10" fill="#9db3c9" font-weight="800" letter-spacing="1.5">CANARIAS</text>';
      CAN.forEach(function (c) { var p = B.cp(c[0], c[1]); h += '<ellipse cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" rx="' + (c[2] * B.cs).toFixed(1) + '" ry="' + (c[3] * B.cs).toFixed(1) + '" fill="url(#mpT)" stroke="#a9cdef" stroke-width="1.2"/>'; });
      var selG = sel ? todos.filter(function (g) { return mismo(g, sel); })[0] || null : null; sel = selG;
      var gm = mio ? todos.filter(function (g) { return g.l.indexOf(mio) >= 0; })[0] : null;
      if (gm && !gm.can) {
        todos.forEach(function (g) {
          if (g === gm || g.can) return;
          var on = selG === g, dx = g.x - gm.x, dy = g.y - gm.y, dist = Math.hypot(dx, dy), nx = -dy / (dist || 1), nyy = dx / (dist || 1), cvv = dist * 0.18, qx = (gm.x + g.x) / 2 + nx * cvv, qy = (gm.y + g.y) / 2 + nyy * cvv;
          h += '<path d="M' + gm.x.toFixed(1) + " " + gm.y.toFixed(1) + " Q" + qx.toFixed(1) + " " + qy.toFixed(1) + " " + g.x.toFixed(1) + " " + g.y.toFixed(1) + '" fill="none" stroke="' + (on ? "#ffd27a" : "#ffb866") + '" stroke-opacity="' + (on ? 1 : selG ? 0.12 : 0.4) + '" stroke-width="' + (on ? 3.2 : 1.6) + '" stroke-dasharray="' + (on ? "9 7" : "5 8") + '" stroke-linecap="round" style="pointer-events:none;animation:mpFlujo 1.4s linear infinite;"/>';
          if (on) { var mx = (gm.x + 2 * qx + g.x) / 4, my = (gm.y + 2 * qy + g.y) / 4, dd = Math.round(km(mio, g.l[0]) / 5) * 5; h += '<g style="pointer-events:none;"><rect x="' + (mx - 32).toFixed(1) + '" y="' + (my - 13).toFixed(1) + '" width="64" height="24" rx="12" fill="#ffd27a"/><text x="' + mx.toFixed(1) + '" y="' + (my + 4).toFixed(1) + '" text-anchor="middle" font-size="13" font-weight="800" fill="#2a1a02">' + dd + ' km</text></g>'; }
        });
      }
      todos.forEach(function (g, k) {
        var tieneMio = g.l.some(function (e) { return e.mio; }), on = selG === g, col = tieneMio ? "#ff7a1a" : "#2f8de4", multi = g.l.length > 1, r = multi ? 20 : (tieneMio ? 21 : 17);
        h += '<g data-g="' + k + '" style="cursor:pointer;">';
        if (tieneMio) h += '<circle cx="' + g.x.toFixed(1) + '" cy="' + g.y.toFixed(1) + '" r="18" fill="none" stroke="#ff7a1a" stroke-width="3" style="pointer-events:none;animation:mpPulso 2.2s ease-out infinite;"/>';
        if (on) h += '<circle cx="' + g.x.toFixed(1) + '" cy="' + g.y.toFixed(1) + '" r="' + (r + 9) + '" fill="none" stroke="#ffd27a" stroke-width="3.5"/>';
        h += '<circle cx="' + g.x.toFixed(1) + '" cy="' + (g.y + 2).toFixed(1) + '" r="' + r + '" fill="#000" opacity=".4" filter="url(#mpG)" style="pointer-events:none;"/>';
        if (multi) {
          h += '<circle cx="' + g.x.toFixed(1) + '" cy="' + g.y.toFixed(1) + '" r="' + r + '" fill="' + (tieneMio ? "#ff7a1a" : "#0f2c47") + '" stroke="#fff" stroke-width="3"/><text x="' + g.x.toFixed(1) + '" y="' + (g.y + 6).toFixed(1) + '" text-anchor="middle" font-size="17" font-weight="800" fill="#fff">' + g.l.length + '</text>';
        } else {
          var e = g.l[0], id = "mpC" + k;
          h += '<clipPath id="' + id + '"><circle cx="' + g.x.toFixed(1) + '" cy="' + g.y.toFixed(1) + '" r="' + (r - 3) + '"/></clipPath><circle cx="' + g.x.toFixed(1) + '" cy="' + g.y.toFixed(1) + '" r="' + r + '" fill="#fff" stroke="' + col + '" stroke-width="4"/>';
          if (e.escudo) h += '<image href="' + esc(e.escudo) + '" x="' + (g.x - r + 3).toFixed(1) + '" y="' + (g.y - r + 3).toFixed(1) + '" width="' + (2 * r - 6) + '" height="' + (2 * r - 6) + '" preserveAspectRatio="xMidYMid meet" clip-path="url(#' + id + ')"/>';
          else h += '<text x="' + g.x.toFixed(1) + '" y="' + (g.y + 4).toFixed(1) + '" text-anchor="middle" font-size="11" font-weight="800" fill="#1b2432" style="pointer-events:none;">' + esc(ini(e.nombre)) + '</text>';
        }
        if (zoom >= 1.5 || !multi || on) h += '<text x="' + g.x.toFixed(1) + '" y="' + (g.y + r + 15).toFixed(1) + '" text-anchor="middle" font-size="12" font-weight="800" fill="#fff" stroke="#07101a" stroke-width="3.5" paint-order="stroke" stroke-linejoin="round" style="pointer-events:none;">' + esc(ciudadCorta(g.l[0].ciudad)) + '</text>';
        h += '</g>';
      });
      svg.innerHTML = h; svg._gs = todos;
    }
    function ficha(e) {
      var d = mio && !e.mio ? Math.round(km(mio, e) / 5) * 5 : null;
      return '<div class="mpF">' + avatar(e, e.mio ? "m" : "") + '<div class="t">' + esc(e.nombre) + '<small>' + esc(e.ciudad) + (e.mio ? " · tu equipo" : "") + '</small></div>' + (d !== null ? '<div class="km">' + (d < 5 ? "misma zona" : d + " km") + (d >= 5 ? '<small>' + horas(d) + '</small>' : "") + '</div>' : "") + '</div>';
    }
    function panel() {
      if (mio) {
        var otros = eqs.filter(function (e) { return !e.mio; }).map(function (e) { return { e: e, d: km(mio, e) }; }).sort(function (a, b) { return a.d - b.d; });
        if (otros.length) {
          var lejos = otros[otros.length - 1], cerca = otros[0], media = otros.reduce(function (a, x) { return a + x.d; }, 0) / otros.length, r5 = function (v) { return Math.round(v / 5) * 5; };
          chips.innerHTML = '<div class="chip"><span>Viaje más largo</span><b>' + r5(lejos.d) + ' km · ' + esc(ciudadCorta(lejos.e.ciudad)) + '</b></div><div class="chip"><span>Más cercano</span><b>' + (cerca.d < 5 ? "misma zona" : r5(cerca.d) + " km · " + esc(ciudadCorta(cerca.e.ciudad))) + '</b></div><div class="chip"><span>Media de viaje</span><b>' + r5(media) + ' km</b></div>';
        }
      }
      if (sel) {
        var sh = sel.l.slice(0, 4);
        pop.innerHTML = '<div class="card"><div style="display:flex;align-items:center;margin-bottom:2px;"><b style="flex:1;font-size:14px;">' + (sel.l.length > 1 ? sel.l.length + " equipos en esta zona" : esc(ciudadCorta(sel.l[0].ciudad))) + '</b><button id="mpPopX" type="button" style="border:0;background:rgba(255,255,255,.14);color:#fff;border-radius:10px;width:32px;height:32px;font-size:16px;cursor:pointer;">✕</button></div>' + sh.map(ficha).join("") + (sel.l.length > 4 ? '<div style="opacity:.65;font-size:12px;padding-top:4px;">y ' + (sel.l.length - 4) + ' más (mira la lista de abajo o acerca el mapa)</div>' : "") + '</div>';
        pop.style.display = "block"; var x = pop.querySelector("#mpPopX"); if (x) x.onclick = function (ev) { ev.stopPropagation(); sel = null; pinta(); };
      } else pop.style.display = "none";
    }
    function lista() {
      var orden = eqs.slice().sort(function (a, b) { return mio ? km(mio, a) - km(mio, b) : a.nombre.localeCompare(b.nombre, "es"); });
      pie.innerHTML = '<div style="font-weight:800;margin-bottom:2px;">' + (mio ? "Tus viajes desde " + esc(ciudadCorta(mio.ciudad)) + ' <span style="opacity:.6;font-weight:500;">(en línea recta; en coche es algo más)</span>' : "Equipos de la liga") + '</div>' + orden.map(ficha).join("")
        + (op.sinCiudad && op.sinCiudad.length ? '<div style="opacity:.6;font-size:12px;margin-top:8px;">Sin ciudad todavía: ' + esc(op.sinCiudad.join(", ")) + '</div>' : "");
    }
    function pinta() { dibujar(); panel(); }
    function zoomA(f) { zoom = Math.max(1, Math.min(14, zoom * f)); pinta(); }
    raiz.querySelector("#mpMas").onclick = function () { zoomA(1.6); }; raiz.querySelector("#mpMenos").onclick = function () { zoomA(1 / 1.6); };
    raiz.querySelector("#mpCentro").onclick = function () { zoom = 1; cx = W / 2; cy = H / 2; sel = null; pinta(); };
    cont.addEventListener("wheel", function (e) { e.preventDefault(); zoomA(e.deltaY < 0 ? 1.2 : 1 / 1.2); }, { passive: false });
    var pts = {}, d0 = 0, z0 = 1, movido = 0, abajo = null;
    cont.addEventListener("pointerdown", function (e) { if (e.target.closest(".mpB,.mpP")) return; abajo = e.target.closest ? e.target.closest("[data-g]") : null; cont.setPointerCapture(e.pointerId); pts[e.pointerId] = { x: e.clientX, y: e.clientY }; movido = 0; var ids = Object.keys(pts); if (ids.length === 2) { d0 = Math.hypot(pts[ids[0]].x - pts[ids[1]].x, pts[ids[0]].y - pts[ids[1]].y); z0 = zoom; } cont.style.cursor = "grabbing"; });
    cont.addEventListener("pointermove", function (e) {
      var p = pts[e.pointerId]; if (!p) return; var ids = Object.keys(pts);
      if (ids.length === 2) { pts[e.pointerId] = { x: e.clientX, y: e.clientY }; var d = Math.hypot(pts[ids[0]].x - pts[ids[1]].x, pts[ids[0]].y - pts[ids[1]].y); if (d0) { zoom = Math.max(1, Math.min(14, z0 * d / d0)); pinta(); } movido = 99; return; }
      var dx = e.clientX - p.x, dy = e.clientY - p.y; movido += Math.abs(dx) + Math.abs(dy); if (movido < 6) return;
      var s = escalaBase * zoom; cx -= dx / s; cy -= dy / s; pts[e.pointerId] = { x: e.clientX, y: e.clientY }; pinta();
    });
    cont.addEventListener("pointerup", function (e) {
      var era = pts[e.pointerId]; delete pts[e.pointerId]; cont.style.cursor = "grab";
      if (era && movido < 6 && !Object.keys(pts).length) { var g = abajo; sel = g ? svg._gs[+g.getAttribute("data-g")] : null; pinta(); }
    });
    cont.addEventListener("pointercancel", function (e) { delete pts[e.pointerId]; });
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
