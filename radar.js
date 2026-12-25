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
    var nota = document.createElement("div"); nota.style.cssText = "padding:6px 14px 14px;font-size:12px;opacity:.7;text-align:center;"; nota.textContent = "Percentil: 100 = la mejor de la liga, 50 = la mediana. «Puesto» es el lugar que ocupa en ese ranking.";
    lienzo.style.minHeight = "230px"; lienzo.style.flex = "1.1";
    var panel = document.createElement("div"); panel.style.cssText = "flex:1;min-height:0;max-height:44vh;overflow:auto;padding:0 14px 6px;";
    raiz.appendChild(cab); raiz.appendChild(barra); raiz.appendChild(lienzo); raiz.appendChild(panel); raiz.appendChild(nota); document.body.appendChild(raiz);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    function btn(t) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "border:0;border-radius:10px;padding:10px 14px;min-height:42px;font:700 13px Inter,system-ui,sans-serif;cursor:pointer;color:#fff;background:#1d3248;"; return b; }

    var cx = lienzo.getContext("2d"), W = 0, H = 0, dpr = Math.min(2, window.devicePixelRatio || 1), t0 = performance.now(), raf = 0, vivo = true;
    function medir() { W = lienzo.clientWidth; H = lienzo.clientHeight; lienzo.width = Math.round(W * dpr); lienzo.height = Math.round(H * dpr); }
    function pintaTabla() {
      var cols = series.map(function (s, si) { return s.color || COLORES[si % COLORES.length]; });
      var indice = series.map(function (s) { var t = 0; s.vals.forEach(function (v) { t += v || 0; }); return Math.round(t / Math.max(1, s.vals.length)); });
      var h = '<div style="display:flex;gap:10px;margin:4px 0 12px;flex-wrap:wrap;">';
      series.forEach(function (s, si) {
        var foto = s.foto ? '<img src="' + esc(s.foto) + '" alt="" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'" style="width:58px;height:58px;border-radius:50%;object-fit:cover;object-position:top;border:3px solid ' + cols[si] + ';background:#1d3248;flex:none;">' : '<div style="width:58px;height:58px;border-radius:50%;border:3px solid ' + cols[si] + ';background:#1d3248;display:flex;align-items:center;justify-content:center;font:800 20px Inter,system-ui,sans-serif;flex:none;">' + esc(ini(s.nombre)) + '</div>';
        h += '<div style="flex:1;min-width:150px;background:#0f1d2b;border:2px solid ' + cols[si] + ';border-radius:16px;padding:10px 12px;display:flex;align-items:center;gap:12px;">' + foto
          + '<div style="min-width:0;"><div style="font:800 14px Inter,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(s.nombre) + '</div>'
          + '<div style="font:900 34px Inter,system-ui,sans-serif;color:' + cols[si] + ';line-height:1.05;">' + indice[si] + '<span style="font:700 12px Inter,system-ui,sans-serif;opacity:.75;color:#fff;white-space:nowrap;"> /100</span></div>'
          + '<div style="font:600 11px Inter,system-ui,sans-serif;opacity:.75;">Índice global</div></div></div>';
      });
      h += '</div><table style="width:100%;border-collapse:collapse;font-family:Inter,system-ui,sans-serif;"><thead><tr style="font-size:11px;opacity:.7;text-align:center;"><th style="text-align:left;padding:4px 0;">Apartado</th>';
      series.forEach(function (s, si) { h += '<th style="padding:4px 0;color:' + cols[si] + ';">' + esc(s.nombre.split(" ")[0]) + '</th>'; });
      h += '</tr></thead><tbody>';
      ejes.forEach(function (e, i) {
        h += '<tr style="border-top:1px solid rgba(255,255,255,.12);"><td style="padding:9px 4px 9px 0;font-weight:900;font-size:15px;">' + esc(e) + '</td>';
        series.forEach(function (s, si) {
          var v = Math.round(s.vals[i] || 0), real = s.etq && s.etq[i] != null ? s.etq[i] : "—", rk = s.rank && s.rank[i] ? s.rank[i] : "";
          h += '<td style="text-align:center;padding:6px 2px;"><div style="font:900 22px Inter,system-ui,sans-serif;color:' + cols[si] + ';line-height:1.1;">' + esc(real) + '</div>'
            + '<div style="font:700 12px Inter,system-ui,sans-serif;opacity:.9;">Percentil ' + v + '</div>' + (rk ? '<div style="font:600 11px Inter,system-ui,sans-serif;opacity:.65;">Puesto ' + esc(rk.replace("/", " de ")) + '</div>' : '') + '</td>';
        });
        h += '</tr>';
      });
      panel.innerHTML = h + '</tbody></table>';
    }
    function ini(n) { var p = String(n || "").split(/\s+/).filter(Boolean); return ((p[0] || "?")[0] + ((p[1] || "")[0] || "")).toUpperCase(); }
    function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
    function reiniciar() { t0 = performance.now(); pintaTabla(); }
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
        for (var i3 = 0; i3 < n; i3++) {
          var p3 = punto(i3, (s.vals[i3] || 0) * kk, R, cx0, cy0); cx.beginPath(); cx.arc(p3[0], p3[1], 4, 0, TAU); cx.fillStyle = col; cx.fill();
          if (kk > 0.85) { var a3 = -Math.PI / 2 + i3 * TAU / n, sg = si ? -0.9 : 1, tx = p3[0] + Math.cos(a3) * 15 * sg, ty = p3[1] + Math.sin(a3) * 15 * sg + 4;
            cx.font = "800 12px Inter,system-ui,sans-serif"; cx.textAlign = "center"; cx.lineWidth = 3.5; cx.strokeStyle = "rgba(6,12,20,.9)"; cx.strokeText(String(Math.round(s.vals[i3] || 0)), tx, ty); cx.fillStyle = col; cx.fillText(String(Math.round(s.vals[i3] || 0)), tx, ty); }
        }
      });
      /* etiquetas de los ejes */
      cx.textAlign = "center"; cx.fillStyle = "#fff";
      for (var e = 0; e < n; e++) {
        var a = -Math.PI / 2 + e * TAU / n, lx = cx0 + Math.cos(a) * (R + 26), ly = cy0 + Math.sin(a) * (R + 26);
        cx.font = "800 14px Inter,system-ui,sans-serif"; cx.fillStyle = "#fff"; cx.fillText(ejes[e], lx, ly + 4);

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
    inp.addEventListener("change", function () { var s = op.elegir ? op.elegir(inp.value) : null; if (s) { quitarExtra(); s.color = COLORES[1]; series.push(s); reiniciar(); nota.textContent = "Percentil: 100 = la mejor de la liga, 50 = la mediana. «Puesto» es el lugar que ocupa en ese ranking."; } else if (inp.value) nota.textContent = "No encuentro esa jugadora; elige una de la lista."; });
    bMed.onclick = function () { quitarExtra(); series.push({ nombre: "Mediana de la liga", color: "#9aa7b5", vals: ejes.map(function () { return 50; }) }); reiniciar(); inp.value = ""; };
    bQuita.onclick = function () { quitarExtra(); reiniciar(); inp.value = ""; };
    medir(); pintaTabla(); raf = requestAnimationFrame(function (t) { t0 = t; bucle(t); });
    return { cerrar: fin };
  }
  window.Radar = { abrir: abrir };
})();
