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
    var bPlay = btn("Pausa"), bRe = btn("⟲ Repetir"), bVel = btn("×1");
    var rango = document.createElement("input"); rango.type = "range"; rango.min = 0; rango.max = (N - 1) * 100; rango.value = 0; rango.style.cssText = "flex:1;min-width:140px;max-width:520px;accent-color:#e8590c;";
    pie.appendChild(bPlay); pie.appendChild(bRe); pie.appendChild(bVel); pie.appendChild(rango);
    raiz.appendChild(cab); raiz.appendChild(lienzo); raiz.appendChild(pie); document.body.appendChild(raiz);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    function btn(t) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "border:0;border-radius:12px;padding:10px 16px;min-height:42px;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;color:#fff;background:#1d3248;"; return b; }

    /* escudos */
    var imgs = {};
    eq.forEach(function (e) { if (e.escudo) { var im = new Image(); im.onload = function () { im._ok = true; }; im.src = e.escudo; imgs[e.nombre] = im; } });

    var cx = lienzo.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var pos = 0, pausa = false, velOpc = [1, 2, 4], vi = 0, vel = 1, raf = 0, vivo = true, ultimo = 0, arrastra = false, mioN = String(op.mio || "").toLowerCase();
    var TPJ = 1.35; /* segundos por jornada */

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
      var n = eq.length, mT = 8, mB = 8, filas = H - mT - mB, rh = Math.min(54, filas / n), bh = rh * 0.72;
      var izq = Math.min(170, W * 0.34), der = 54, x0 = 34 + izq * 0, anchoMax = W - izq - der - 40;
      var maxPts = 1; eq.forEach(function (e) { e.serie.forEach(function (s) { if (s.pts > maxPts) maxPts = s.pts; }); }); maxPts = Math.max(maxPts, 4);
      /* jornada grande de fondo */
      var jn = Math.min(N - 1, Math.round(pos)), jl = jor[jn] || ("J" + (jn + 1));
      cx.textAlign = "right"; cx.fillStyle = "rgba(255,255,255,.07)"; cx.font = "900 " + Math.min(H * 0.34, W * 0.42) + "px Inter,system-ui,sans-serif"; cx.fillText(jl, W - 10, H - 18);
      /* línea de corte */
      if (top > 0 && top < n) { var yc = mT + top * rh; cx.setLineDash([6, 6]); cx.strokeStyle = "rgba(70,220,140,.55)"; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(8, yc); cx.lineTo(W - 8, yc); cx.stroke(); cx.setLineDash([]);
        cx.fillStyle = "rgba(70,220,140,.8)"; cx.font = "700 10px Inter,system-ui,sans-serif"; cx.textAlign = "left"; cx.fillText("TOP " + top, 10, yc - 3); }
      var L = eq.map(function (e) { return { e: e, s: interp(e, pos) }; }).sort(function (a, b) { return b.s.pos - a.s.pos; });
      L.forEach(function (o) {
        var e = o.e, s = o.s, y = mT + (s.pos - 1) * rh, h = hue(e), mio = mioN && e.nombre.toLowerCase() === mioN;
        var w = Math.max(6, anchoMax * (s.pts / maxPts)), x = izq + 6;
        /* nombre */
        cx.textAlign = "right"; cx.font = (mio ? "800 " : "600 ") + Math.max(10, Math.min(14, rh * 0.36)) + "px Inter,system-ui,sans-serif"; cx.fillStyle = mio ? "#ffd27a" : "#dfe8f2";
        var nm = e.nombre, maxW = izq - 30; while (cx.measureText(nm).width > maxW && nm.length > 4) nm = nm.slice(0, -2); if (nm !== e.nombre) nm += "…";
        cx.fillText(nm, izq, y + rh / 2 + 4);
        /* número de puesto */
        cx.textAlign = "left"; cx.font = "800 " + Math.max(10, rh * 0.3) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "rgba(255,255,255,.55)"; cx.fillText(String(Math.round(s.pos)), 10, y + rh / 2 + 4);
        /* barra */
        var g = cx.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, "hsl(" + h + ",65%,38%)"); g.addColorStop(1, "hsl(" + h + ",75%,55%)");
        cx.fillStyle = g; rr(x, y + (rh - bh) / 2, w, bh, bh / 2); cx.fill();
        if (mio) { cx.strokeStyle = "#ffd27a"; cx.lineWidth = 2; rr(x, y + (rh - bh) / 2, w, bh, bh / 2); cx.stroke(); }
        if (s.sube || s.baja) { cx.fillStyle = s.sube ? "rgba(70,230,140,.9)" : "rgba(255,100,80,.9)"; cx.font = "800 " + Math.max(10, rh * 0.34) + "px Inter,system-ui,sans-serif"; cx.textAlign = "right"; cx.fillText(s.sube ? "▲" : "▼", x + w - bh - 8, y + rh / 2 + 4); }
        /* escudo al final de la barra */
        var im = imgs[e.nombre], er = bh * 0.5, ex = x + w, ey = y + rh / 2;
        cx.beginPath(); cx.arc(ex, ey, er, 0, TAU); cx.fillStyle = "#fff"; cx.fill();
        if (im && im._ok) { try { cx.save(); cx.beginPath(); cx.arc(ex, ey, er - 1.5, 0, TAU); cx.clip(); var r = Math.min(2 * (er - 2) / im.width, 2 * (er - 2) / im.height); cx.drawImage(im, ex - im.width * r / 2, ey - im.height * r / 2, im.width * r, im.height * r); cx.restore(); } catch (x2) { cx.restore(); } }
        else { cx.fillStyle = "hsl(" + h + ",60%,35%)"; cx.font = "800 " + (er * 0.9) + "px Inter,system-ui,sans-serif"; cx.textAlign = "center"; cx.fillText(iniciales(e.nombre), ex, ey + er * 0.3); }
        /* puntos */
        cx.textAlign = "left"; cx.font = "800 " + Math.max(11, Math.min(16, rh * 0.4)) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#fff"; cx.fillText(Math.round(s.pts) + " pts", ex + er + 6, y + rh / 2 + 5);
      });
      /* etiqueta de jornada */
      cx.textAlign = "left"; cx.font = "800 15px Inter,system-ui,sans-serif"; cx.fillStyle = "#ffd27a"; cx.fillText(jl + " / " + (jor[N - 1] || ("J" + N)), 10, H - 12);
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
    bVel.onclick = function () { vi = (vi + 1) % velOpc.length; vel = velOpc[vi]; bVel.textContent = "×" + vel; };
    rango.addEventListener("pointerdown", function () { arrastra = true; }); rango.addEventListener("pointerup", function () { arrastra = false; });
    rango.addEventListener("input", function () { pos = Math.round(+rango.value / 100 * 1) ; pos = +rango.value / 100; pausa = true; bPlay.textContent = "▶ Seguir"; });
    medir(); raf = requestAnimationFrame(function (t) { ultimo = t; bucle(t); });
    return { cerrar: fin, _pos: function (p) { pos = p; pausa = true; }, _estado: function () { return { pos: pos, N: N }; } };
  }
  window.Carrera = { abrir: abrir };
})();
