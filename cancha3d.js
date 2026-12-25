/* ScoutFlow · Cancha de tiro en 3D
   Abre una cancha en perspectiva (se gira con el dedo o el ratón) con tres vistas:
   · Repetición: los tiros salen uno a uno, el balón vuela al aro y deja su marca.
   · Mapa: todos los tiros marcados en el suelo.
   · Zonas: columnas 3D (altura = nº de tiros, color = % de acierto).
   Uso:  Cancha3D.abrir({ tiros:[{mx,my,anotado,dist,jugadora}], zonas:[{nombre,mx,my,i,a}], titulo:"..." })
   mx = metros desde el fondo, my = metros a lo ancho (0..15). Sin librerías externas: funciona también sin internet. */
(function () {
  "use strict";
  if (window.Cancha3D) return;
  var ANCHO = 15, FONDO = 14, ARO_Y = 1.575, ARO_Z = 3.05, R_ARO = 0.225, TAU = Math.PI * 2;
  var ARO_X = 0;

  function aleat(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mezcla(a, b, t) { return [Math.round(a[0] + (b[0] - a[0]) * t), Math.round(a[1] + (b[1] - a[1]) * t), Math.round(a[2] + (b[2] - a[2]) * t)]; }
  function colorFg(p) { /* 25 % rojo → 42 % amarillo → 60 % verde, igual que la carta plana */
    var t = Math.max(0, Math.min(1, (p - 25) / 35)), r = [192, 57, 43], a = [242, 210, 122], v = [46, 150, 90];
    return t < 0.5 ? mezcla(r, a, t * 2) : mezcla(a, v, (t - 0.5) * 2);
  }
  function rgb(c, k) { k = k == null ? 1 : k; return "rgb(" + Math.round(c[0] * k) + "," + Math.round(c[1] * k) + "," + Math.round(c[2] * k) + ")"; }
  var ease = function (t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); };

  var SERIE = ["#ff9a3c", "#3cc8ff"];
  function abrir(op) {
    op = op || {};
    var tiros = (op.tiros || []).filter(function (t) { return t && isFinite(t.mx) && isFinite(t.my); }).map(function (t, k) {
      var d = isFinite(t.dist) ? +t.dist : Math.hypot(t.mx - ARO_Y, t.my - ANCHO / 2);
      return { x: ANCHO / 2 - t.my, y: t.mx, ok: !!t.anotado, d: d, tres: d >= 6.75 || (Math.abs(t.my - ANCHO / 2) > 5.5 && t.mx < 4.5), jug: t.jugadora || "", s: t.serie == null ? -1 : +t.serie, k: k };
    });
    var todosTiros = tiros.slice(), ver = -1, fotosD = [null, null];
    (op.fotos || []).forEach(function (u, i) { if (!u || i > 1) return; var im = new Image(); im.onload = function () { fotosD[i] = im; }; im.src = u; });
    var zonas = (op.zonas || []).filter(function (z) { return z && z.i > 0; });
    if (document.getElementById("c3dRaiz")) return;

    /* ---------- elementos ---------- */
    var raiz = document.createElement("div"); raiz.id = "c3dRaiz";
    raiz.style.cssText = "position:fixed;inset:0;z-index:100000;background:radial-gradient(ellipse at 50% 30%,#1b2a3d 0%,#0a121c 70%);color:#fff;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;touch-action:none;user-select:none;-webkit-user-select:none;";
    var cab = document.createElement("div"); cab.style.cssText = "display:flex;align-items:center;gap:10px;padding:10px 14px;flex-wrap:wrap;";
    var tit = document.createElement("div"); tit.style.cssText = "font-weight:800;font-size:16px;flex:1;min-width:140px;";
    tit.textContent = op.titulo || "Cancha de tiro";
    var cerrar = mkBtn("✕ Cerrar", true); cerrar.style.marginLeft = "auto";
    cab.appendChild(tit); cab.appendChild(cerrar);
    var lienzo = document.createElement("canvas"); lienzo.style.cssText = "flex:1;width:100%;min-height:0;display:block;cursor:grab;";
    var pie = document.createElement("div"); pie.style.cssText = "display:flex;gap:8px;padding:10px 14px 14px;flex-wrap:wrap;align-items:center;justify-content:center;";
    raiz.appendChild(cab); raiz.appendChild(lienzo); raiz.appendChild(pie);
    document.body.appendChild(raiz);
    var prevOverflow = document.body.style.overflow; document.body.style.overflow = "hidden";

    function mkBtn(txt, suave) {
      var b = document.createElement("button"); b.type = "button"; b.textContent = txt;
      b.style.cssText = "border:0;border-radius:12px;padding:10px 16px;min-height:42px;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;color:#fff;background:" + (suave ? "rgba(255,255,255,.14)" : "#1d3248") + ";";
      return b;
    }
    var bModos = {}, modo = tiros.length ? "rep" : (zonas.length ? "zon" : "mapa");
    [["rep", "▶ Repetición"], ["mapa", "📍 Mapa"], ["zon", "📊 Zonas"]].forEach(function (m) {
      var b = mkBtn(m[1]); b.onclick = function () { poner(m[0]); }; bModos[m[0]] = b; pie.appendChild(b);
    });
    var bVer = [];
    if (op.duo) { var rot = [["Las dos", -1], ["Solo " + String(op.duo[0]).split(" ")[0], 0], ["Solo " + String(op.duo[1]).split(" ")[0], 1]];
      rot.forEach(function (r, i) { var b = mkBtn(r[0]); b.onclick = function () { ver = r[1]; tiros = r[1] < 0 ? todosTiros.slice() : todosTiros.filter(function (t) { return t.s === r[1]; }); bVer.forEach(function (x, j) { x.style.background = j === i ? "#2b6cb0" : "#1d3248"; }); if (modo === "rep") reiniciar(); else { marcados = tiros.slice(); } }; bVer.push(b); pie.appendChild(b); });
      bVer[0].style.background = "#2b6cb0"; }
    var bPlay = mkBtn("Pausa"), bRe = mkBtn("⟲ Repetir"), bVel = mkBtn("×1");
    bPlay.title = "Pausa / seguir"; bRe.title = "Volver a empezar"; bVel.title = "Velocidad";
    pie.appendChild(bPlay); pie.appendChild(bRe); pie.appendChild(bVel);

    /* ---------- estado ---------- */
    var cx = lienzo.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1);
    var yaw = 0, pitch = 0.62, zoom = 1, toqueY = 0, toqueP = 0, arrastrado = false;
    var velOpc = [1, 3, 8], vi = tiros.length > 60 ? 2 : (tiros.length > 25 ? 1 : 0), vel = velOpc[vi];
    bVel.textContent = "×" + vel;
    var pausa = false, cur = 0, tTiro = 0, marcados = [], fx = [], barras = 0, t0 = performance.now(), ultimo = t0, reloj = 0, raf = 0, vivo = true;
    var stat = { n: 0, a: 0, d2: 0, a2: 0, d3: 0, a3: 0, pts: 0 };

    function poner(m) {
      modo = m; barras = 0; if (!tocado) pitch = m === "zon" ? 0.9 : 0.62;
      Object.keys(bModos).forEach(function (k) { bModos[k].style.background = k === m ? "#e8590c" : "#1d3248"; bModos[k].style.display = (k === "zon" && !zonas.length) || (k !== "zon" && !tiros.length) ? "none" : ""; });
      var rep = m === "rep"; bPlay.style.display = bRe.style.display = bVel.style.display = rep ? "" : "none";
      if (rep) reiniciar(); else { marcados = tiros.slice(); fx = []; }
    }
    function reiniciar() { cur = 0; tTiro = 0; marcados = []; fx = []; stat = { n: 0, a: 0, d2: 0, a2: 0, d3: 0, a3: 0, pts: 0 }; pausa = false; bPlay.textContent = "Pausa"; }

    /* ---------- cámara ---------- */
    var CX = 0, CY = 5.2, CZ = 0.9, DIST = 17.5;
    var F = 1, sY, cY, sP, cP;
    function cam() {
      sY = Math.sin(yaw); cY = Math.cos(yaw); sP = Math.sin(pitch); cP = Math.cos(pitch);
      F = Math.min(W * 1.02, H * 1.7) * zoom;
    }
    function P(x, y, z) {
      var x0 = x - CX, y0 = y - CY, z0 = z - CZ;
      var xr = x0 * cY - y0 * sY, yr = x0 * sY + y0 * cY;
      var prof = DIST - (yr * cP + z0 * sP);
      var k = F / Math.max(0.5, prof);
      return { x: W / 2 + xr * k, y: H * 0.54 - (-yr * sP + z0 * cP) * k, k: k, d: prof };
    }

    /* ---------- dibujo de la cancha ---------- */
    function linea(pts, z, color, ancho, cerrado) {
      cx.beginPath();
      for (var i = 0; i < pts.length; i++) { var p = P(pts[i][0], pts[i][1], z || 0); if (i) cx.lineTo(p.x, p.y); else cx.moveTo(p.x, p.y); }
      if (cerrado) cx.closePath();
      cx.strokeStyle = color; cx.lineWidth = ancho; cx.stroke();
    }
    function poligono(pts, z, relleno) {
      cx.beginPath();
      for (var i = 0; i < pts.length; i++) { var p = P(pts[i][0], pts[i][1], z || 0); if (i) cx.lineTo(p.x, p.y); else cx.moveTo(p.x, p.y); }
      cx.closePath(); cx.fillStyle = relleno; cx.fill();
    }
    function arco(x, y, r, a0, a1, n) { var o = []; for (var i = 0; i <= n; i++) { var a = a0 + (a1 - a0) * i / n; o.push([x + r * Math.sin(a), y + r * Math.cos(a)]); } return o; }
    var ARC3 = (function () {
      var R = 6.75, xb = ANCHO / 2 - 0.9, am = Math.asin(xb / R), yE = ARO_Y + Math.sqrt(R * R - xb * xb), o = [[-xb, 0], [-xb, yE]];
      return o.concat(arco(0, ARO_Y, R, -am, am, 48)).concat([[xb, yE], [xb, 0]]);
    })();

    function suelo() {
      var E = 1.6;
      /* sombra y borde */
      poligono([[-ANCHO / 2 - E, -E], [ANCHO / 2 + E, -E], [ANCHO / 2 + E, FONDO + 0.2], [-ANCHO / 2 - E, FONDO + 0.2]], -0.02, "#0b1520");
      /* parqué */
      var a = P(0, 0, 0), b = P(0, FONDO, 0);
      var g = cx.createLinearGradient(0, a.y, 0, b.y); g.addColorStop(0, "#a8682f"); g.addColorStop(1, "#d79b5a");
      poligono([[-ANCHO / 2, 0], [ANCHO / 2, 0], [ANCHO / 2, FONDO], [-ANCHO / 2, FONDO]], 0, g);
      cx.save(); cx.globalAlpha = 0.16;
      for (var x = -ANCHO / 2 + 0.5; x < ANCHO / 2; x += 0.5) linea([[x, 0], [x, FONDO]], 0, "#5a3414", 1);
      cx.restore();
      /* pintura */
      poligono([[-2.45, 0], [2.45, 0], [2.45, 5.8], [-2.45, 5.8]], 0, "rgba(226,84,36,.55)");
      poligono(arco(0, 5.8, 1.8, -Math.PI / 2, Math.PI / 2, 30).map(function (p) { return [p[0], 5.8 - (p[1] - 5.8)]; }).reverse(), 0, "rgba(226,84,36,.35)");
      var L = "rgba(255,255,255,.92)", w = Math.max(1.5, F / 420);
      linea([[-ANCHO / 2, 0], [ANCHO / 2, 0], [ANCHO / 2, FONDO], [-ANCHO / 2, FONDO], [-ANCHO / 2, 0]], 0, L, w);
      linea(ARC3, 0, L, w * 1.15);
      linea([[-2.45, 0], [-2.45, 5.8], [2.45, 5.8], [2.45, 0]], 0, L, w);
      linea(arco(0, 5.8, 1.8, -Math.PI, Math.PI, 40), 0, L, w);
      linea(arco(0, ARO_Y, 1.25, -Math.PI / 2, Math.PI / 2, 24), 0, L, w);
      linea(arco(0, FONDO, 1.8, -Math.PI / 2, Math.PI / 2, 24).map(function (p) { return [p[0], FONDO - (p[1] - FONDO)]; }), 0, L, w);
    }

    function aroYTablero(pos) {
      /* soporte */
      var s0 = P(0, -1.1, 0), s1 = P(0, -1.1, 3.35), s2 = P(0, 1.2, 3.35);
      cx.strokeStyle = "#8a96a3"; cx.lineWidth = Math.max(2, s0.k * 0.12); cx.lineCap = "round";
      cx.beginPath(); cx.moveTo(s0.x, s0.y); cx.lineTo(s1.x, s1.y); cx.lineTo(s2.x, s2.y); cx.stroke();
      /* tablero */
      var q = [[-0.9, 1.2, 2.9], [0.9, 1.2, 2.9], [0.9, 1.2, 3.95], [-0.9, 1.2, 3.95]].map(function (v) { return P(v[0], v[1], v[2]); });
      cx.beginPath(); q.forEach(function (p, i) { if (i) cx.lineTo(p.x, p.y); else cx.moveTo(p.x, p.y); }); cx.closePath();
      cx.fillStyle = "rgba(220,235,255,.22)"; cx.fill(); cx.strokeStyle = "rgba(255,255,255,.85)"; cx.lineWidth = Math.max(1.5, q[0].k * 0.03); cx.stroke();
      var c = [[-0.295, 1.2, 3.05], [0.295, 1.2, 3.05], [0.295, 1.2, 3.52], [-0.295, 1.2, 3.52]].map(function (v) { return P(v[0], v[1], v[2]); });
      cx.beginPath(); c.forEach(function (p, i) { if (i) cx.lineTo(p.x, p.y); else cx.moveTo(p.x, p.y); }); cx.closePath(); cx.strokeStyle = "rgba(255,255,255,.7)"; cx.lineWidth = Math.max(1, q[0].k * 0.02); cx.stroke();
      /* red */
      var n = 12, s = pos || 0;
      cx.strokeStyle = "rgba(255,255,255,.55)"; cx.lineWidth = Math.max(1, q[0].k * 0.015);
      for (var i = 0; i < n; i++) {
        var a = i / n * TAU, a2 = (i + 1.5) / n * TAU;
        var p1 = P(R_ARO * Math.sin(a), ARO_Y + R_ARO * Math.cos(a), ARO_Z), p2 = P(0.12 * Math.sin(a2) + s * 0.02, ARO_Y + 0.12 * Math.cos(a2), ARO_Z - 0.42 + s * 0.05);
        cx.beginPath(); cx.moveTo(p1.x, p1.y); cx.lineTo(p2.x, p2.y); cx.stroke();
      }
      /* aro */
      var pts = []; for (var j = 0; j <= 40; j++) { var t = j / 40 * TAU; pts.push([R_ARO * Math.sin(t), ARO_Y + R_ARO * Math.cos(t)]); }
      linea(pts, ARO_Z, "#ff7a1a", Math.max(2, q[0].k * 0.05), true);
    }

    function marca(t, e) { /* marca en el suelo: círculo verde (dentro) o aspa roja (fuera) */
      var p = P(t.x, t.y, 0), r = Math.max(2.5, p.k * 0.22) * (e == null ? 1 : e);
      if (t.s >= 0) { /* modo comparar: A = círculo, B = rombo; lleno = dentro, hueco = fuera */
        if (ver >= 0 && t.s !== ver) return;
        var col = SERIE[t.s % 2], rr = Math.max(3, p.k * 0.19) * (e == null ? 1 : e), ry = rr * Math.max(0.45, sP);
        cx.beginPath();
        if (t.s === 0) cx.ellipse(p.x, p.y, rr, ry, 0, 0, TAU);
        else { rr *= 1.2; ry *= 1.2; cx.moveTo(p.x, p.y - ry); cx.lineTo(p.x + rr, p.y); cx.lineTo(p.x, p.y + ry); cx.lineTo(p.x - rr, p.y); cx.closePath(); }
        if (t.ok) { cx.fillStyle = col; cx.fill(); cx.strokeStyle = "#fff"; cx.lineWidth = 1.4; cx.stroke(); }
        else { cx.fillStyle = "rgba(8,16,26,.35)"; cx.fill(); cx.strokeStyle = col; cx.globalAlpha = 0.85; cx.lineWidth = Math.max(1.6, rr * 0.28); cx.stroke(); cx.globalAlpha = 1; }
        return;
      }
      if (t.ok) {
        cx.beginPath(); cx.ellipse(p.x, p.y, r * 1.1, r * 1.1 * sP + 1, 0, 0, TAU); cx.fillStyle = "rgba(46,200,120,.85)"; cx.fill();
        cx.strokeStyle = "rgba(255,255,255,.9)"; cx.lineWidth = 1.2; cx.stroke();
      } else {
        var rx = r * 0.9, ry = r * 0.9 * Math.max(0.35, sP);
        cx.strokeStyle = "rgba(240,70,50,.95)"; cx.lineWidth = Math.max(2, r * 0.38); cx.lineCap = "round";
        cx.beginPath(); cx.moveTo(p.x - rx, p.y - ry); cx.lineTo(p.x + rx, p.y + ry); cx.moveTo(p.x + rx, p.y - ry); cx.lineTo(p.x - rx, p.y + ry); cx.stroke();
      }
    }

    function balon(x, y, z, resalte) {
      var s = P(x, y, 0), b = P(x, y, z), r = Math.max(4, b.k * 0.17);
      cx.beginPath(); cx.ellipse(s.x, s.y, r * 0.95, r * 0.95 * Math.max(0.3, sP), 0, 0, TAU); cx.fillStyle = "rgba(0,0,0," + (0.35 * Math.max(0.25, 1 - z / 5)).toFixed(2) + ")"; cx.fill();
      if (resalte) { cx.beginPath(); cx.arc(b.x, b.y, r * 2.1, 0, TAU); cx.fillStyle = resalte; cx.fill(); }
      var g = cx.createRadialGradient(b.x - r * 0.3, b.y - r * 0.3, r * 0.1, b.x, b.y, r);
      g.addColorStop(0, "#ffa44a"); g.addColorStop(1, "#c4521a");
      cx.beginPath(); cx.arc(b.x, b.y, r, 0, TAU); cx.fillStyle = g; cx.fill();
      cx.strokeStyle = "rgba(60,20,0,.75)"; cx.lineWidth = Math.max(1, r * 0.1);
      cx.beginPath(); cx.arc(b.x, b.y, r, 0, TAU); cx.stroke();
      cx.beginPath(); cx.moveTo(b.x - r, b.y); cx.lineTo(b.x + r, b.y); cx.moveTo(b.x, b.y - r); cx.lineTo(b.x, b.y + r); cx.stroke();
    }

    /* ---------- trayectoria del balón ---------- */
    function dur(t) { return 0.75 + t.d * 0.045; }
    var T_BOTE = 0.9, T_PAUSA = 0.25;
    function tramo(a, b, pico, u) { return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, z: a.z + (b.z - a.z) * u + 4 * pico * u * (1 - u) }; }
    function posBalon(t, tt) {
      var df = dur(t), ini = { x: t.x, y: t.y, z: 2.15 }, aro = { x: ARO_X, y: ARO_Y, z: ARO_Z };
      if (tt < df) return { p: tramo(ini, aro, 1.1 + t.d * 0.07, tt / df), fase: 0 };
      var s = tt - df;
      if (t.ok) {
        if (s < 0.4) return { p: { x: 0, y: ARO_Y, z: ARO_Z - (ARO_Z - 0.12) * (s / 0.4) * (s / 0.4) }, fase: 1 };
        var u = (s - 0.4) / 0.4; if (u < 1) return { p: { x: 0.05 * u, y: ARO_Y + 0.55 * u, z: 0.12 + 4 * 0.5 * u * (1 - u) }, fase: 2 };
        return { p: { x: 0.05, y: ARO_Y + 0.55, z: 0.12 }, fase: 3 };
      }
      var ang = aleat(t.k + 3) * TAU, dist = 1.1 + aleat(t.k + 9) * 1.5, out = { x: Math.sin(ang) * dist, y: Math.max(0.6, ARO_Y + Math.abs(Math.cos(ang)) * dist), z: 0.12 };
      if (s < 0.5) return { p: tramo(aro, out, 1.1, s / 0.5), fase: 1 };
      var u2 = (s - 0.5) / 0.4; if (u2 < 1) { var o2 = { x: out.x * 1.35, y: out.y + 0.9, z: 0.12 }; return { p: tramo(out, o2, 0.45, u2), fase: 2 }; }
      return { p: { x: out.x * 1.35, y: out.y + 0.9, z: 0.12 }, fase: 3 };
    }

    /* ---------- bucle de animación ---------- */
    function paso(dt) {
      if (modo !== "rep" || pausa || cur >= tiros.length) return;
      var t = tiros[cur], ant = tTiro; tTiro += dt * vel;
      var df = dur(t);
      if (ant < df && tTiro >= df) { /* llega al aro */
        marcados.push(t); stat.n++; if (t.tres) stat.d3++; else stat.d2++;
        if (t.ok) { stat.a++; stat.pts += t.tres ? 3 : 2; if (t.tres) stat.a3++; else stat.a2++; fx.push({ t: reloj, x: t.x, y: t.y, ok: true, tx: t.tres ? "+3" : "+2" }); }
        else fx.push({ t: reloj, x: t.x, y: t.y, ok: false, tx: "" });
      }
      if (tTiro >= df + T_BOTE + T_PAUSA) { cur++; tTiro = 0; }
    }
    function efectos() {
      for (var i = fx.length - 1; i >= 0; i--) {
        var f = fx[i], e = (reloj - f.t) / 0.9; if (e > 1) { fx.splice(i, 1); continue; }
        var p = P(f.x, f.y, 0), r = (6 + e * 34) * Math.max(0.6, p.k / 40);
        cx.beginPath(); cx.ellipse(p.x, p.y, r, r * Math.max(0.3, sP), 0, 0, TAU); cx.strokeStyle = (f.ok ? "rgba(70,230,140," : "rgba(255,90,70,") + (0.8 * (1 - e)).toFixed(2) + ")"; cx.lineWidth = 2.5; cx.stroke();
        if (f.tx) { var q = P(f.x, f.y, 0.4 + e * 1.8); cx.font = "800 " + Math.max(14, q.k * 0.45) + "px Inter,system-ui,sans-serif"; cx.textAlign = "center"; cx.fillStyle = "rgba(120,255,170," + (1 - e).toFixed(2) + ")"; cx.fillText(f.tx, q.x, q.y); }
      }
    }

    /* ---------- columnas de zonas ---------- */
    function columnas() {
      var maxI = Math.max.apply(null, zonas.map(function (z) { return z.i; }).concat([1]));
      var lista = zonas.map(function (z) {
        var pc = z.i ? z.a / z.i * 100 : 0, h = (0.3 + 2.2 * z.i / maxI) * ease(barras - (z.y > 6 ? 0.15 : 0)), x = ANCHO / 2 - z.my, y = z.mx;
        return { z: z, pc: pc, h: h, x: x, y: y, d: P(x, y, 0).d };
      }).sort(function (a, b) { return b.d - a.d; });
      var m = 0.52;
      lista.forEach(function (b) {
        var c = colorFg(b.pc), x0 = b.x - m, x1 = b.x + m, y0 = b.y - m, y1 = b.y + m;
        var caras = [
          { v: [[x0, y0], [x1, y0]], k: 0.7 }, { v: [[x1, y0], [x1, y1]], k: 0.55 }, { v: [[x1, y1], [x0, y1]], k: 0.8 }, { v: [[x0, y1], [x0, y0]], k: 0.6 }
        ];
        var vis = caras.map(function (f) { var a = P(f.v[0][0], f.v[0][1], 0), q = P(f.v[1][0], f.v[1][1], 0); return { f: f, d: (a.d + q.d) / 2 }; }).sort(function (a, b) { return b.d - a.d; });
        vis.forEach(function (o) {
          var f = o.f, A = P(f.v[0][0], f.v[0][1], 0), B = P(f.v[1][0], f.v[1][1], 0), C = P(f.v[1][0], f.v[1][1], b.h), D = P(f.v[0][0], f.v[0][1], b.h);
          cx.beginPath(); cx.moveTo(A.x, A.y); cx.lineTo(B.x, B.y); cx.lineTo(C.x, C.y); cx.lineTo(D.x, D.y); cx.closePath(); cx.fillStyle = rgb(c, f.k); cx.fill();
        });
        var T = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(function (v) { return P(v[0], v[1], b.h); });
        cx.beginPath(); T.forEach(function (p, i) { if (i) cx.lineTo(p.x, p.y); else cx.moveTo(p.x, p.y); }); cx.closePath(); cx.fillStyle = rgb(c, 1.12 > 1 ? 1 : 1); cx.fill(); cx.strokeStyle = "rgba(255,255,255,.55)"; cx.lineWidth = 1; cx.stroke();
      });
      lista.forEach(function (b) {
        if (barras > 0.7) {
          var l = P(b.x, b.y, b.h + 0.35), fs = Math.max(11, Math.min(26, l.k * 0.5));
          cx.textAlign = "center"; cx.font = "800 " + fs + "px Inter,system-ui,sans-serif"; cx.lineWidth = 3.5; cx.strokeStyle = "rgba(0,0,0,.75)";
          var tx = Math.round(b.pc) + "%"; cx.strokeText(tx, l.x, l.y); cx.fillStyle = "#fff"; cx.fillText(tx, l.x, l.y);
          cx.font = "600 " + Math.max(9, fs * 0.6) + "px Inter,system-ui,sans-serif"; var tx2 = b.z.a + "/" + b.z.i; cx.strokeText(tx2, l.x, l.y + fs * 0.75); cx.fillStyle = "#dfe8f2"; cx.fillText(tx2, l.x, l.y + fs * 0.75);
        }
      });
    }

    /* ---------- fotograma ---------- */
    function hudDuo(fs) {
      var nom = op.duo || ["A", "B"], rh = Math.max(54, fs * 3), y0 = 10, TS = Math.round(rh * 0.78);
      for (var q = 0; q < 2; q++) {
        var lista = (modo === "rep" ? marcados : tiros).filter(function (t) { return t.s === q; }), a = lista.filter(function (t) { return t.ok; }).length, d3 = lista.filter(function (t) { return t.tres; }), pts = 0;
        lista.forEach(function (t) { if (t.ok) pts += t.tres ? 3 : 2; });
        var y = y0 + q * rh, cxF = 14 + TS / 2, cyF = y + TS / 2, off = ver >= 0 && ver !== q ? 0.35 : 1;
        cx.save(); cx.globalAlpha = off;
        cx.beginPath(); cx.arc(cxF, cyF, TS / 2 + 3, 0, TAU); cx.fillStyle = SERIE[q]; cx.fill();
        cx.save(); cx.beginPath(); cx.arc(cxF, cyF, TS / 2, 0, TAU); cx.clip(); cx.fillStyle = "#14263a"; cx.fillRect(cxF - TS / 2, cyF - TS / 2, TS, TS);
        var im = fotosD[q];
        if (im && im.width) { var sc = Math.max(TS / im.width, TS / im.height); cx.drawImage(im, cxF - im.width * sc / 2, cyF - TS / 2, im.width * sc, im.height * sc); }
        else { cx.fillStyle = "#fff"; cx.font = "800 " + (TS * 0.4) + "px Inter,system-ui,sans-serif"; cx.textAlign = "center"; cx.fillText(String(nom[q]).split(/\s+/).map(function (w) { return w[0] || ""; }).slice(0, 2).join("").toUpperCase(), cxF, cyF + TS * 0.14); }
        cx.restore();
        var tx = 14 + TS + 12; cx.textAlign = "left"; cx.font = "800 " + fs + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#fff"; cx.fillText(String(nom[q]).slice(0, 24), tx, y + fs * 0.95);
        cx.font = "600 " + (fs * 0.86) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#cfe0f2";
        cx.fillText(a + "/" + lista.length + " (" + (lista.length ? Math.round(a / lista.length * 100) : 0) + "%) · 3P " + d3.filter(function (t) { return t.ok; }).length + "/" + d3.length + " · " + pts + " pts", tx, y + fs * 2.05);
        cx.restore();
      }
      cx.textAlign = "left"; cx.font = "600 " + (fs * 0.82) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#9db3c9"; cx.fillText("naranja ● círculo  ·  azul ◆ rombo  ·  lleno = dentro, hueco = fuera", 14, y0 + 2 * rh + fs * 0.4);
    }
    function hud() {
      var fs = Math.max(13, Math.min(18, W / 38));
      if (op.duo && modo !== "zon") { hudDuo(fs); if (modo === "rep" && cur >= tiros.length) { cx.textAlign = "center"; cx.font = "800 " + (fs * 1.3) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#ffd27a"; cx.fillText("Fin · pulsa «Repetir»", W / 2, H - 14); } return; }
      cx.textAlign = "left"; cx.font = "800 " + fs + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#fff";
      if (modo === "rep") {
        var pc = stat.n ? Math.round(stat.a / stat.n * 100) : 0, t = tiros[Math.min(cur, tiros.length - 1)];
        cx.fillText("Tiro " + Math.min(cur + 1, tiros.length) + " / " + tiros.length + (t && t.jug ? " · " + t.jug : ""), 14, 8 + fs);
        cx.font = "600 " + (fs * 0.92) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#cfe0f2";
        cx.fillText(stat.a + "/" + stat.n + " (" + pc + "%) · 2P " + stat.a2 + "/" + stat.d2 + " · 3P " + stat.a3 + "/" + stat.d3 + " · " + stat.pts + " pts", 14, 8 + fs * 2.2);
        if (cur >= tiros.length) { cx.textAlign = "center"; cx.font = "800 " + (fs * 1.3) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#ffd27a"; cx.fillText("Fin · pulsa «Repetir»", W / 2, H - 14); }
      } else if (modo === "mapa") {
        var a = tiros.filter(function (t) { return t.ok; }).length;
        cx.fillText(tiros.length + " tiros · " + a + " anotados (" + Math.round(a / Math.max(1, tiros.length) * 100) + "%)", 14, 8 + fs);
        cx.font = "600 " + (fs * 0.9) + "px Inter,system-ui,sans-serif"; cx.fillStyle = "#cfe0f2"; cx.fillText("● verde: dentro   ✕ rojo: fuera", 14, 8 + fs * 2.2);
      } else {
        cx.fillText("Altura = nº de tiros · color = % de acierto", 14, 8 + fs);
        var g = cx.createLinearGradient(14, 0, 14 + 140, 0); g.addColorStop(0, rgb(colorFg(25))); g.addColorStop(0.5, rgb(colorFg(42))); g.addColorStop(1, rgb(colorFg(60)));
        cx.fillStyle = g; cx.fillRect(14, 8 + fs * 1.5, 140, 8); cx.font = "600 11px Inter,system-ui,sans-serif"; cx.fillStyle = "#cfe0f2"; cx.fillText("25 %", 14, 8 + fs * 1.5 + 22); cx.textAlign = "right"; cx.fillText("60 %", 154, 8 + fs * 1.5 + 22);
      }
    }
    function dibujar() {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      cam();
      suelo();
      if (modo === "mapa") tiros.forEach(function (t) { marca(t); });
      else if (modo === "rep") marcados.forEach(function (t) { marca(t); });
      efectos();
      var balonAdelante = false, bl = null;
      if (modo === "rep" && cur < tiros.length) bl = posBalon(tiros[cur], tTiro);
      var ph = P(0, ARO_Y, ARO_Z), pb = bl ? P(bl.p.x, bl.p.y, bl.p.z) : null;
      balonAdelante = !!pb && pb.d <= ph.d + 0.01;
      var sway = bl && bl.fase === 1 && tiros[cur].ok ? Math.sin(tTiro * 18) * Math.max(0, 1 - (tTiro - dur(tiros[cur])) * 2.5) : 0;
      if (bl && !balonAdelante) balon(bl.p.x, bl.p.y, bl.p.z);
      if (modo === "zon") { aroYTablero(0); columnas(); } else aroYTablero(sway);
      if (bl && balonAdelante) balon(bl.p.x, bl.p.y, bl.p.z, bl.fase === 1 && tiros[cur].ok ? "rgba(120,255,170,.18)" : null);
      hud();
    }
    function bucle(ahora) {
      if (!vivo) return;
      var dt = Math.min(0.05, (ahora - ultimo) / 1000); ultimo = ahora; reloj += dt;
      if (modo === "zon") barras = Math.min(1.3, barras + dt * 0.9);
      if (!arrastrado) { var ob = (modo === "rep" ? 0.07 : 0.1) * Math.sin(reloj * 0.35); if (!tocado) yaw += (ob - yaw) * Math.min(1, dt * 0.8); }
      paso(dt); dibujar(); raf = requestAnimationFrame(bucle);
    }

    /* ---------- tamaño y toques ---------- */
    function medir() {
      W = lienzo.clientWidth; H = lienzo.clientHeight; if (!W || !H) return;
      lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr);
    }
    var tocado = false, punteros = {}, dist0 = 0, zoom0 = 1;
    lienzo.addEventListener("pointerdown", function (e) {
      lienzo.setPointerCapture(e.pointerId); punteros[e.pointerId] = { x: e.clientX, y: e.clientY }; arrastrado = true; tocado = true; lienzo.style.cursor = "grabbing";
      var ids = Object.keys(punteros); if (ids.length === 2) { var a = punteros[ids[0]], b = punteros[ids[1]]; dist0 = Math.hypot(a.x - b.x, a.y - b.y); zoom0 = zoom; }
    });
    lienzo.addEventListener("pointermove", function (e) {
      var p = punteros[e.pointerId]; if (!p) return;
      var ids = Object.keys(punteros);
      if (ids.length === 2) {
        punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
        var a = punteros[ids[0]], b = punteros[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y); if (dist0) zoom = Math.max(0.6, Math.min(2.6, zoom0 * d / dist0)); return;
      }
      yaw += (e.clientX - p.x) * 0.006; pitch = Math.max(0.2, Math.min(1.3, pitch + (e.clientY - p.y) * 0.005));
      yaw = Math.max(-1.6, Math.min(1.6, yaw)); punteros[e.pointerId] = { x: e.clientX, y: e.clientY };
    });
    function soltar(e) { delete punteros[e.pointerId]; if (!Object.keys(punteros).length) { arrastrado = false; lienzo.style.cursor = "grab"; } }
    lienzo.addEventListener("pointerup", soltar); lienzo.addEventListener("pointercancel", soltar);
    lienzo.addEventListener("wheel", function (e) { e.preventDefault(); zoom = Math.max(0.6, Math.min(2.6, zoom * (e.deltaY < 0 ? 1.08 : 0.92))); }, { passive: false });
    lienzo.addEventListener("dblclick", function () { yaw = 0; pitch = 0.62; zoom = 1; tocado = false; });

    function fin() {
      vivo = false; cancelAnimationFrame(raf); window.removeEventListener("resize", medir); document.removeEventListener("keydown", tecla);
      document.body.style.overflow = prevOverflow; if (raiz.parentNode) raiz.parentNode.removeChild(raiz);
    }
    function tecla(e) { if (e.key === "Escape") fin(); else if (e.key === " " && modo === "rep") { e.preventDefault(); bPlay.click(); } }
    cerrar.onclick = fin; document.addEventListener("keydown", tecla); window.addEventListener("resize", medir);
    bPlay.onclick = function () { if (cur >= tiros.length) reiniciar(); else { pausa = !pausa; bPlay.textContent = pausa ? "▶ Seguir" : "Pausa"; } };
    bRe.onclick = reiniciar;
    bVel.onclick = function () { vi = (vi + 1) % velOpc.length; vel = velOpc[vi]; bVel.textContent = "×" + vel; };

    medir(); poner(modo);
    raf = requestAnimationFrame(function (t) { ultimo = t; bucle(t); });
    return { cerrar: fin, _estado: function () { return { modo: modo, cur: cur, n: tiros.length, marcados: marcados.length, stat: stat }; }, _poner: poner };
  }
  window.Cancha3D = { abrir: abrir };
})();
