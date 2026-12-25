/* ScoutFlow · Carrera de la clasificación
   Una animación jornada a jornada: los equipos suben y bajan de puesto, las barras crecen con los puntos.
   Uso: Carrera.abrir({ titulo, jornadas:["J1","J2",...], top:4, mio:"Nombre",
                        equipos:[{ nombre, escudo:"url", serie:[{ pos:1, pts:4, v:2, d:0 }, ...] }] })
   serie[k] = situación de ese equipo al terminar la jornada k (pos empieza en 1). Sin librerías: funciona sin internet. */
(function () {
  "use strict";
  if (window.Carrera) return;
  var TAU = Math.PI * 2;
  var ease = function (t) { t = Math.max(0, Math.min(1, t)); return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; };
  function tono(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h % 360; }
  function iniciales(n) { var p = String(n || "").replace(/[^A-Za-zÁÉÍÓÚÑáéíóúñ0-9 ]/g, " ").split(/\s+/).filter(function (x) { return x.length > 1 && !/^(CB|BC|CD|DE|DEL|LA|EL|CLUB)$/i.test(x); }); return ((p[0] || "?")[0] + ((p[1] || "")[0] || "")).toUpperCase(); }

  function abrir(op) {
    op = op || {};
    var eq = (op.equipos || []).filter(function (e) { return e && e.serie && e.serie.length; });
    var jor = op.jornadas || [];
    var N = Math.min.apply(null, eq.map(function (e) { return e.serie.length; }).concat([jor.length || 999]));
    if (!eq.length || N < 2 || document.getElementById("carRaiz")) return null;
    var top = op.top == null ? 4 : op.top;

    var raiz = document.createElement("div"); raiz.id = "carRaiz";
    raiz.style.cssText = "position:fixed;inset:0;z-index:100000;background:radial-gradient(ellipse at 50% 0%,#1b2a3d 0%,#0a121c 75%);color:#fff;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;touch-action:manipulation;user-select:none;-webkit-user-select:none;";
    var cab = document.createElement("div"); cab.style.cssText = "display:flex;align-items:center;gap:10px;padding:10px 14px;";
    var tit = document.createElement("div"); tit.style.cssText = "font-weight:800;font-size:16px;flex:1;"; tit.textContent = op.titulo || "Carrera de la clasificación";
    var cerrar = btn("✕ Cerrar"); cab.appendChild(tit); cab.appendChild(cerrar);
    var lienzo = document.createElement("canvas"); lienzo.style.cssText = "flex:1;width:100%;min-height:0;display:block;";
    var pie = document.createElement("div"); pie.style.cssText = "display:flex;gap:8px;padding:8px 14px 14px;align-items:center;flex-wrap:wrap;justify-content:center;";
    var bPlay = btn("Pausa"), bRe = btn("⟲ Repetir"), bVel = btn("Velocidad ×1");
    var rango = document.createElement("input"); rango.type = "range"; rango.min = 0; rango.max = (N - 1) * 100; rango.value = 0; rango.style.cssText = "flex:1;min-width:140px;max-width:520px;accent-color:#e8590c;";
    pie.appendChild(bPlay); pie.appendChild(bRe); pie.appendChild(bVel); pie.appendChild(rango);
    raiz.appendChild(cab); raiz.appendChild(lienzo); raiz.appendChild(pie); document.body.appendChild(raiz);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    function btn(t) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "border:0;border-radius:12px;padding:10px 16px;min-height:42px;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;color:#fff;background:#1d3248;"; return b; }

    /* escudos */
    var imgs = {};
    eq.forEach(function (e) { if (e.escudo) { var im = new Image(); im.onload = function () { im._ok = true; }; im.src = e.escudo; imgs[e.nombre] = im; } });

    var cx = lienzo.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var pos = 0, pausa = false, velOpc = [0.5, 1, 2], vi = 1, vel = 1, raf = 0, vivo = true, ultimo = 0, arrastra = false, mioN = String(op.mio || "").toLowerCase();
    var TPJ = 3.0; /* segundos por jornada: despacio para poder seguir la tabla */

    function medir() { W = lienzo.clientWidth; H = lienzo.clientHeight; lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); }
    function interp(e, p) {
      var i = Math.min(N - 2, Math.floor(p)), f = p - i;
      /* mitad del tiempo quieta, mitad moviéndose */
      var g = ease((f - 0.35) / 0.55), a = e.serie[i], b = e.serie[i + 1];
      if (p >= N - 1) { a = b = e.serie[N - 1]; g = 0; }
      return { pos: a.pos + (b.pos - a.pos) * g, pts: a.pts + (b.pts - a.pts) * g, v: g > 0.5 ? b.v : a.v, d: g > 0.5 ? b.d : a.d, sube: b.pos < a.pos && g > 0 && g < 1, baja: b.pos > a.pos && g > 0 && g < 1 };
    }
    function dibujar() {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      var n = eq.length, cab0 = 30, pieH = 58, mT = cab0 + 4, filas = H - mT - pieH, rh = Math.min(60, filas / n), bh = rh * 0.62;
      var colV = W - 14, colP = W - (W < 520 ? 84 : 106), izq = Math.min(210, W * 0.4), xBar = izq + 12, er = bh * 0.5;
      var anchoMax = colP - 26 - xBar - er * 2, fsN = Math.max(11, Math.min(16, rh * 0.36));
      var maxPts = 1; eq.forEach(function (e) { e.serie.forEach(function (s) { if (s.pts > maxPts) maxPts = s.pts; }); }); maxPts = Math.max(maxPts, 4);
      var jn = Math.min(N - 1, Math.round(pos)), jl = jor[jn] || ("J" + (jn + 1));
      /* jornada grande de fondo */
      cx.textAlign = "right"; cx.fillStyle = "rgba(255,255,255,.06)"; cx.font = "900 " + Math.min(H * 0.34, W * 0.42) + "px Inter,system-ui,sans-serif"; cx.fillText(jl, W - 10, H - 52);
      /* cabecera de la tabla */
      cx.font = "800 11px Inter,system-ui,sans-serif"; cx.fillStyle = "rgba(255,255,255,.6)"; cx.textAlign = "left"; cx.fillText("Nº", 16, 20); cx.fillText("EQUIPO", 48, 20);
      cx.textAlign = "right"; cx.fillText("PUNTOS", colP + 28, 20); cx.fillText("V-D", colV, 20);
      cx.strokeStyle = "rgba(255,255,255,.18)"; cx.lineWidth = 1; cx.beginPath(); cx.moveTo(8, cab0); cx.lineTo(W - 8, cab0); cx.stroke();
      /* línea de corte */
      if (top > 0 && top < n) { var yc = mT + top * rh; cx.setLineDash([6, 6]); cx.strokeStyle = "rgba(70,220,140,.6)"; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(8, yc); cx.lineTo(W - 8, yc); cx.stroke(); cx.setLineDash([]);
        cx.fillStyle = "rgba(70,220,140,.9)"; cx.font = "800 10px Inter,system-ui,sans-serif"; cx.textAlign = "right"; cx.fillText("▲ ZONA TOP " + top, W - 10, yc - 4); }
      var L = eq.map(function (e) { return { e: e, s: interp(e, pos) }; }).sort(function (a, b) { return b.s.pos - a.s.pos; });
      L.forEach(function (o) {
        var e = o.e, s = o.s, y = mT + (s.pos - 1) * rh, h = hue(e), mio = mioN && e.nombre.toLowerCase() === mioN, ym = y + rh / 2, pp = Math.round(s.pos);
        if (mio) { cx.fillStyle = "rgba(255,210,122,.12)"; cx.fillRect(4, y + 2, W - 8, rh - 4); }
        /* puesto */
        cx.beginPath(); cx.arc(24, ym, Math.min(15, rh * 0.36), 0, TAU); cx.fillStyle = pp <= top ? "rgba(46,200,120,.9)" : "rgba(255,255,255,.14)"; cx.fill();
        cx.textAlign = "center"; cx.fillStyle = "#fff"; cx.font = "900 " + Math.max(12, rh * 0.32) + "px Inter,system-ui,sans-serif"; cx.fillText(String(pp), 24, ym + rh * 0.11);
        /* nombre */
        cx.textAlign = "left"; cx.font = (mio ? "900 " : "700 ") + fsN + "px Inter,system-ui,sans-serif"; cx.fillStyle = mio ? "#ffd27a" : "#fff";
        var nm = e.nombre, maxW = izq - 52; while (cx.measureText(nm).width > maxW && nm.length > 4) nm = nm.slice(0, -2); if (nm !== e.nombre) nm += "…";
        cx.fillText(nm, 48, ym + fsN * 0.35);
        /* barra */
        var w = Math.max(8, anchoMax * (s.pts / maxPts)), x = xBar;
        var g = cx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "hsl(" + h + ",60%,36%)"); g.addColorStop(1, "hsl(" + h + ",75%,52%)");
        cx.fillStyle = g; rr(x, ym - bh / 2, w, bh, bh / 2); cx.fill();
        if (s.sube || s.baja) { cx.fillStyle = s.sube ? "#6dffb0" : "#ff8a78"; cx.font = "900 " + Math.max(11, rh * 0.34) + "px Inter,system-ui,sans-serif"; cx.textAlign = "right"; cx.fillText(s.sube ? "▲" : "▼", colP + 2, ym + rh * 0.12); }
        var im = imgs[e.nombre], ex = x + w, ey = ym;
        cx.beginPath(); cx.arc(ex, ey, er, 0, TAU); cx.fillStyle = "#fff"; cx.fill();
        if (im && im._ok) { try { cx.save(); cx.beginPath(); cx.arc(ex, ey, er - 1.5, 0, TAU); cx.clip(); var r = Math.min(2 * (er - 2) / im.width, 2 * (er - 2) / im.height); cx.drawImage(im, ex - im.width * r / 2, ey - im.height * r / 2, im.width * r, im.height * r); cx.restore(); } catch (x2) { cx.restore(); } }
        else { cx.fillStyle = "hsl(" + h + ",60%,35%)"; cx.font = "800 " + (er * 0.9) + "px Inter,system-ui,sans-serif"; cx.textAlign = "center"; cx.fillText(iniciales(e.nombre), ex, ey + er * 0.3); }
        /* columnas fijas: puntos y victorias-derrotas */
        cx.textAlign = "right"; cx.fillStyle = "#fff"; cx.font = "900 " + Math.max(15, Math.min(22, rh * 0.5)) + "px Inter,system-ui,sans-serif"; cx.fillText(String(Math.round(s.pts)), colP + 28, ym + rh * 0.16);
        cx.font = "700 " + Math.max(11, Math.min(15, rh * 0.34)) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#cfe0f2"; cx.fillText(s.v + "-" + s.d, colV, ym + rh * 0.14);
      });
      /* pie: jornada y cómo se calcula */
      cx.textAlign = "left"; cx.font = "900 17px Inter,system-ui,sans-serif"; cx.fillStyle = "#ffd27a"; cx.fillText("Jornada " + jl.replace(/^J/, "") + " de " + String(jor[N - 1] || ("J" + N)).replace(/^J/, ""), 10, H - 40);
      cx.font = "600 11px Inter,system-ui,sans-serif"; cx.fillStyle = "rgba(255,255,255,.7)"; cx.fillText("Puntos: 2 por victoria y 1 por derrota.", 10, H - 22); cx.fillText("V-D: victorias y derrotas · Desempata la diferencia de puntos.", 10, H - 7);
    }
    function hue(e) { return e.tono != null ? e.tono : tono(e.nombre); }
    function rr(x, y, w, h, r) { r = Math.min(r, w / 2, h / 2); cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }

    function bucle(t) {
      if (!vivo) return; var dt = Math.min(0.05, (t - ultimo) / 1000); ultimo = t;
      if (!pausa && !arrastra && pos < N - 1) { pos = Math.min(N - 1, pos + dt * vel / TPJ); if (pos >= N - 1) { pausa = true; bPlay.textContent = "▶ Otra vez"; } }
      if (!arrastra) rango.value = pos * 100;
      dibujar(); raf = requestAnimationFrame(bucle);
    }
    function fin() { vivo = false; cancelAnimationFrame(raf); window.removeEventListener("resize", medir); document.removeEventListener("keydown", tecla); document.body.style.overflow = prev; if (raiz.parentNode) raiz.parentNode.removeChild(raiz); }
    function tecla(e) { if (e.key === "Escape") fin(); else if (e.key === " ") { e.preventDefault(); bPlay.click(); } }
    cerrar.onclick = fin; document.addEventListener("keydown", tecla); window.addEventListener("resize", medir);
    bPlay.onclick = function () { if (pos >= N - 1) { pos = 0; pausa = false; bPlay.textContent = "Pausa"; } else { pausa = !pausa; bPlay.textContent = pausa ? "▶ Seguir" : "Pausa"; } };
    bRe.onclick = function () { pos = 0; pausa = false; bPlay.textContent = "Pausa"; };
    bVel.onclick = function () { vi = (vi + 1) % velOpc.length; vel = velOpc[vi]; bVel.textContent = "Velocidad ×" + vel; };
    rango.addEventListener("pointerdown", function () { arrastra = true; }); rango.addEventListener("pointerup", function () { arrastra = false; });
    rango.addEventListener("input", function () { pos = Math.round(+rango.value / 100 * 1) ; pos = +rango.value / 100; pausa = true; bPlay.textContent = "▶ Seguir"; });
    medir(); raf = requestAnimationFrame(function (t) { ultimo = t; bucle(t); });
    return { cerrar: fin, _pos: function (p) { pos = p; pausa = true; }, _estado: function () { return { pos: pos, N: N }; } };
  }
  window.Carrera = { abrir: abrir };
})();
