/* ScoutFlow · Radar de jugadora (comparación animada)
   Se abre solo al pulsar el botón. Cada eje va de 0 a 100 (percentil en la liga: 100 = la mejor).
   Uso: Radar.abrir({ titulo, ejes:["PTS","REB",...], series:[{nombre,color,vals:[..],etq:[..]}],
                      nombres:[...], elegir:(nombre)=>serie|null }) */
(function () {
  "use strict";
  if (window.Radar) return;
  var TAU = Math.PI * 2, ease = function (t) { t = Math.max(0, Math.min(1, t)); return 1 - Math.pow(1 - t, 3); };
  var COLORES = ["#ff8a3d", "#37c8ff", "#9be15d"];

  function abrir(op) {
    op = op || {}; if (document.getElementById("rdRaiz")) return null;
    var ejes = op.ejes || [], series = (op.series || []).slice();
    var raiz = document.createElement("div"); raiz.id = "rdRaiz";
    raiz.style.cssText = "position:fixed;inset:0;z-index:100000;background:radial-gradient(ellipse at 50% 20%,#1b2a3d 0%,#0a121c 75%);color:#fff;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;";
    var cab = document.createElement("div"); cab.style.cssText = "display:flex;align-items:center;gap:10px;padding:10px 14px;flex-wrap:wrap;";
    var tit = document.createElement("div"); tit.style.cssText = "font-weight:800;font-size:16px;flex:1;min-width:150px;"; tit.textContent = op.titulo || "Radar";
    var cerrar = btn("✕ Cerrar"); cab.appendChild(tit); cab.appendChild(cerrar);
    var barra = document.createElement("div"); barra.style.cssText = "display:flex;gap:8px;padding:0 14px 6px;align-items:center;flex-wrap:wrap;";
    var inp = document.createElement("input"); inp.setAttribute("list", "rdNombres"); inp.placeholder = "Comparar con otra jugadora…"; inp.style.cssText = "flex:1;min-width:180px;max-width:360px;padding:10px 12px;border-radius:10px;border:1px solid #2b4259;background:#0f1d2b;color:#fff;font:600 14px Inter,system-ui,sans-serif;";
    var dl = document.createElement("datalist"); dl.id = "rdNombres"; (op.nombres || []).forEach(function (n) { var o = document.createElement("option"); o.value = n; dl.appendChild(o); });
    var bMed = btn("Mediana de la liga"), bQuita = btn("Quitar"); barra.appendChild(inp); barra.appendChild(dl); barra.appendChild(bMed); barra.appendChild(bQuita);
    var lienzo = document.createElement("canvas"); lienzo.style.cssText = "flex:1;width:100%;min-height:0;display:block;";
    var nota = document.createElement("div"); nota.style.cssText = "padding:6px 14px 14px;font-size:12px;opacity:.7;text-align:center;"; nota.textContent = "Cada punta es el percentil en la liga (100 = la mejor). Entre paréntesis, el dato real.";
    raiz.appendChild(cab); raiz.appendChild(barra); raiz.appendChild(lienzo); raiz.appendChild(nota); document.body.appendChild(raiz);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    function btn(t) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "border:0;border-radius:10px;padding:10px 14px;min-height:42px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer;color:#fff;background:#1d3248;"; return b; }

    var cx = lienzo.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), t0 = performance.now(), raf = 0, vivo = true;
    function medir() { W = lienzo.clientWidth; H = lienzo.clientHeight; lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); }
    function reiniciar() { t0 = performance.now(); }
    function punto(i, v, R, cx0, cy0) { var a = -Math.PI / 2 + i * TAU / ejes.length; return [cx0 + Math.cos(a) * R * v / 100, cy0 + Math.sin(a) * R * v / 100]; }

    function dibujar(ahora) {
      var k = ease((ahora - t0) / 1000);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, W, H);
      var n = ejes.length; if (n < 3) return;
      var cx0 = W / 2, cy0 = H / 2 + 4, R = Math.max(60, Math.min(W * 0.34, H * 0.36));
      /* rejilla */
      cx.lineWidth = 1;
      for (var r = 1; r <= 5; r++) {
        cx.beginPath(); for (var i = 0; i < n; i++) { var p = punto(i, r * 20, R, cx0, cy0); if (i) cx.lineTo(p[0], p[1]); else cx.moveTo(p[0], p[1]); } cx.closePath();
        cx.strokeStyle = r === 5 ? "rgba(255,255,255,.35)" : "rgba(255,255,255,.13)"; cx.stroke();
      }
      for (var j = 0; j < n; j++) { var q = punto(j, 100, R, cx0, cy0); cx.beginPath(); cx.moveTo(cx0, cy0); cx.lineTo(q[0], q[1]); cx.strokeStyle = "rgba(255,255,255,.15)"; cx.stroke(); }
      cx.fillStyle = "rgba(255,255,255,.35)"; cx.font = "600 10px Inter,system-ui,sans-serif"; cx.textAlign = "left";
      [50].forEach(function (v) { var p = punto(0, v, R, cx0, cy0); cx.fillText(String(v), p[0] + 4, p[1] + 3); });
      /* series */
      series.forEach(function (s, si) {
        var col = s.color || COLORES[si % COLORES.length], kk = ease((ahora - t0 - si * 180) / 1000);
        cx.beginPath(); for (var i2 = 0; i2 < n; i2++) { var p2 = punto(i2, (s.vals[i2] || 0) * kk, R, cx0, cy0); if (i2) cx.lineTo(p2[0], p2[1]); else cx.moveTo(p2[0], p2[1]); } cx.closePath();
        cx.fillStyle = hexA(col, 0.28); cx.fill(); cx.strokeStyle = col; cx.lineWidth = 2.5; cx.stroke();
        for (var i3 = 0; i3 < n; i3++) { var p3 = punto(i3, (s.vals[i3] || 0) * kk, R, cx0, cy0); cx.beginPath(); cx.arc(p3[0], p3[1], 4, 0, TAU); cx.fillStyle = col; cx.fill(); }
      });
      /* etiquetas de los ejes */
      cx.textAlign = "center"; cx.fillStyle = "#fff";
      for (var e = 0; e < n; e++) {
        var a = -Math.PI / 2 + e * TAU / n, lx = cx0 + Math.cos(a) * (R + 26), ly = cy0 + Math.sin(a) * (R + 26);
        cx.font = "800 14px Inter,system-ui,sans-serif"; cx.fillStyle = "#fff"; cx.fillText(ejes[e], lx, ly + 4);
        series.forEach(function (s, si) { if (s.etq && s.etq[e] != null) { cx.font = "700 11px Inter,system-ui,sans-serif"; cx.fillStyle = s.color || COLORES[si % COLORES.length]; cx.fillText("(" + s.etq[e] + ")", lx, ly + 4 + 14 * (si + 1)); } });
      }
      /* leyenda */
      cx.textAlign = "left"; cx.font = "800 14px Inter,system-ui,sans-serif";
      series.forEach(function (s, si) { var y = 22 + si * 22; cx.fillStyle = s.color || COLORES[si % COLORES.length]; cx.fillRect(14, y - 10, 14, 14); cx.fillStyle = "#fff"; cx.fillText(s.nombre, 36, y + 2); });
    }
    function hexA(h, a) { var m = /^#?([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(h); return m ? "rgba(" + parseInt(m[1], 16) + "," + parseInt(m[2], 16) + "," + parseInt(m[3], 16) + "," + a + ")" : h; }
    function bucle(t) { if (!vivo) return; dibujar(t); raf = requestAnimationFrame(bucle); }

    function fin() { vivo = false; cancelAnimationFrame(raf); window.removeEventListener("resize", medir); document.removeEventListener("keydown", tecla); document.body.style.overflow = prev; if (raiz.parentNode) raiz.parentNode.removeChild(raiz); }
    function tecla(e) { if (e.key === "Escape") fin(); }
    cerrar.onclick = fin; document.addEventListener("keydown", tecla); window.addEventListener("resize", medir);
    function quitarExtra() { series = series.slice(0, 1); }
    inp.addEventListener("change", function () { var s = op.elegir ? op.elegir(inp.value) : null; if (s) { quitarExtra(); s.color = COLORES[1]; series.push(s); reiniciar(); nota.textContent = "Cada punta es el percentil en la liga (100 = la mejor). Entre paréntesis, el dato real."; } else if (inp.value) nota.textContent = "No encuentro esa jugadora; elige una de la lista."; });
    bMed.onclick = function () { quitarExtra(); series.push({ nombre: "Mediana de la liga", color: "#9aa7b5", vals: ejes.map(function () { return 50; }) }); reiniciar(); inp.value = ""; };
    bQuita.onclick = function () { quitarExtra(); reiniciar(); inp.value = ""; };
    medir(); raf = requestAnimationFrame(function (t) { t0 = t; bucle(t); });
    return { cerrar: fin };
  }
  window.Radar = { abrir: abrir };
})();
