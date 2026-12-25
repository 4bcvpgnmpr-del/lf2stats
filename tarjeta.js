/* ScoutFlow · Tarjeta de jugadora (estilo carta de videojuego)
   Se abre solo cuando se pulsa el botón. Se mueve con el dedo o el ratón (efecto holográfico) y se puede
   guardar o compartir como imagen.
   Uso: TarjetaJug.abrir({ nombre, equipo, foto, escudo, nivel:"oro|plata|bronce", valor:"18,2", valorEt:"VAL",
                           stats:[{l:"PTS",v:"12,4"}, ...], pie:"#12 de 140 en media" }) */
(function () {
  "use strict";
  if (window.TarjetaJug) return;
  var W = 640, H = 900, TAU = Math.PI * 2;
  var NIVELES = {
    oro: { a: "#f7d774", b: "#c8912b", c: "#7a4e0e", txt: "#2a1a02", sub: "rgba(42,26,2,.7)", brillo: "rgba(255,246,200,.55)" },
    plata: { a: "#eef2f6", b: "#a9b6c4", c: "#5b6b7c", txt: "#13202d", sub: "rgba(19,32,45,.7)", brillo: "rgba(255,255,255,.6)" },
    bronce: { a: "#e9a46a", b: "#b0652d", c: "#6a3512", txt: "#2a1304", sub: "rgba(42,19,4,.7)", brillo: "rgba(255,225,190,.5)" },
    base: { a: "#4aa3df", b: "#1f5f95", c: "#0f2f4d", txt: "#ffffff", sub: "rgba(255,255,255,.75)", brillo: "rgba(200,235,255,.45)" }
  };
  function iniciales(n) { var p = String(n || "").replace(/,/g, " ").split(/\s+/).filter(Boolean); return ((p[0] || "?")[0] + ((p[1] || "")[0] || "")).toUpperCase(); }
  /* Carga una imagen intentando que se pueda exportar: 1) directa, 2) a través de un proxy de imágenes con CORS, 3) solo para verla (entonces no se puede exportar). */
  function intento(src, cors) { return new Promise(function (ok) { var im = new Image(); if (cors) im.crossOrigin = "anonymous"; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; }); }
  function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (/^(data|blob):/.test(src)) return intento(src, false).then(function (im) { return im ? { img: im, ok: true } : null; });
    return intento(src, true).then(function (im) {
      if (im) return { img: im, ok: true };
      var prox = "https://wsrv.nl/?url=" + encodeURIComponent(src.replace(/^https?:\/\//, ""));
      return intento(prox, true).then(function (im2) {
        if (im2) return { img: im2, ok: true };
        return intento(src, false).then(function (im3) { return im3 ? { img: im3, ok: false } : null; });
      });
    });
  }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function ajusta(c, txt, maxW, tam, peso) { var t = tam; do { c.font = peso + " " + t + "px Inter,system-ui,sans-serif"; t -= 2; } while (c.measureText(txt).width > maxW && t > 18); }

  function dibujar(op, foto, escudo) {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var c = cv.getContext("2d");
    var N = NIVELES[op.nivel] || NIVELES.base, ACC = { oro: "#ffe08a", plata: "#e9f0f7", bronce: "#ffc794", base: "#8fd3ff" }[op.nivel] || "#8fd3ff";
    var ETQ = { oro: "ORO", plata: "PLATA", bronce: "BRONCE", base: "" }[op.nivel] || "";
    /* fondo: degradado, haz de luz, rayado fino y marca de agua */
    rr(c, 0, 0, W, H, 44); var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, N.a); g.addColorStop(0.45, N.b); g.addColorStop(1, N.c); c.fillStyle = g; c.fill();
    c.save(); rr(c, 0, 0, W, H, 44); c.clip();
    var haz = c.createRadialGradient(W * 0.5, 250, 10, W * 0.5, 250, 470); haz.addColorStop(0, N.brillo); haz.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = haz; c.fillRect(0, 0, W, H);
    c.globalAlpha = 0.07; c.strokeStyle = "#fff"; c.lineWidth = 2; for (var k = -H; k < W; k += 14) { c.beginPath(); c.moveTo(k, H); c.lineTo(k + H, 0); c.stroke(); } c.globalAlpha = 1;
    c.globalAlpha = 0.10; c.strokeStyle = "#fff"; c.lineWidth = 3; [150, 230, 310].forEach(function (r) { c.beginPath(); c.arc(W * 0.5, 330, r, 0, TAU); c.stroke(); }); c.globalAlpha = 1;
    /* foto */
    var fx = 56, fy = 118, fw = W - 112, fh = 470;
    c.save(); rr(c, fx, fy, fw, fh, 34); c.clip();
    if (foto) {
      var r = Math.max(fw / foto.width, fh / foto.height), dw = foto.width * r, dh = foto.height * r;
      c.fillStyle = "rgba(0,0,0,.25)"; c.fillRect(fx, fy, fw, fh);
      c.drawImage(foto, fx + (fw - dw) / 2, fy + Math.min(0, (fh - dh) * 0.15), dw, dh);
    } else {
      c.fillStyle = "rgba(10,18,28,.35)"; c.fillRect(fx, fy, fw, fh);
      c.fillStyle = "#fff"; c.globalAlpha = 0.9; c.font = "900 200px Inter,system-ui,sans-serif"; c.textAlign = "center"; c.fillText(iniciales(op.nombre), W / 2, fy + fh / 2 + 40); c.globalAlpha = 1;
    }
    var vg = c.createLinearGradient(0, fy + fh * 0.45, 0, fy + fh); vg.addColorStop(0, "rgba(8,14,22,0)"); vg.addColorStop(1, "rgba(8,14,22,.92)"); c.fillStyle = vg; c.fillRect(fx, fy, fw, fh);
    c.restore();
    c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.7)"; rr(c, fx, fy, fw, fh, 34); c.stroke();
    /* insignia de valoración (arriba izquierda) */
    c.fillStyle = "rgba(8,14,22,.82)"; rr(c, 30, 26, 150, 112, 24); c.fill(); c.lineWidth = 3; c.strokeStyle = ACC; rr(c, 30, 26, 150, 112, 24); c.stroke();
    c.textAlign = "center"; c.fillStyle = "#fff"; ajusta(c, String(op.valor || "—"), 124, 70, 900); c.fillText(String(op.valor || "—"), 105, 98);
    c.font = "800 19px Inter,system-ui,sans-serif"; c.fillStyle = ACC; c.fillText(op.valorEt || "VAL", 105, 125);
    /* escudo (arriba derecha) y nivel */
    if (escudo) { c.save(); c.beginPath(); c.arc(W - 84, 82, 52, 0, TAU); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 4; c.strokeStyle = ACC; c.stroke(); c.clip(); var rs = Math.min(80 / escudo.width, 80 / escudo.height); c.drawImage(escudo, W - 84 - escudo.width * rs / 2, 82 - escudo.height * rs / 2, escudo.width * rs, escudo.height * rs); c.restore(); }
    if (ETQ) { c.textAlign = "center"; c.font = "800 17px Inter,system-ui,sans-serif"; var tw = c.measureText(ETQ).width + 30; var bx = escudo ? W - 84 - tw / 2 : W - 30 - tw / 2; c.fillStyle = "rgba(8,14,22,.82)"; rr(c, bx - tw / 2, escudo ? 140 : 40, tw, 30, 15); c.fill(); c.fillStyle = ACC; c.fillText(ETQ, bx, (escudo ? 140 : 40) + 21); }
    c.restore();
    /* placa del nombre sobre el pie de la foto */
    c.textAlign = "center"; var nom = String(op.nombre || "").toUpperCase(); c.fillStyle = "#fff"; ajusta(c, nom, W - 130, 56, 900); c.fillText(nom, W / 2, 548);
    c.font = "700 23px Inter,system-ui,sans-serif"; c.fillStyle = ACC; c.fillText(String(op.equipo || ""), W / 2, 580);
    /* panel de estadísticas */
    var px = 36, py = 624, pw = W - 72, ph = 196;
    c.fillStyle = "rgba(8,14,22,.80)"; rr(c, px, py, pw, ph, 28); c.fill(); c.lineWidth = 2; c.strokeStyle = "rgba(255,255,255,.28)"; rr(c, px, py, pw, ph, 28); c.stroke();
    var st = (op.stats || []).slice(0, 6), cols = 3, cw = pw / cols, rh = ph / 2;
    c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 2; c.beginPath(); c.moveTo(px + 20, py + rh); c.lineTo(px + pw - 20, py + rh); for (var q = 1; q < cols; q++) { c.moveTo(px + q * cw, py + 18); c.lineTo(px + q * cw, py + ph - 18); } c.stroke();
    st.forEach(function (s, k) {
      var x = px + (k % cols) * cw + cw / 2, y = py + Math.floor(k / cols) * rh;
      c.textAlign = "center"; c.fillStyle = "#fff"; ajusta(c, String(s.v), cw - 24, 46, 900); c.fillText(String(s.v), x, y + 56);
      c.font = "800 17px Inter,system-ui,sans-serif"; c.fillStyle = ACC; c.fillText(s.l, x, y + 82);
    });
    /* pie */
    c.textAlign = "center"; c.font = "700 16px Inter,system-ui,sans-serif"; c.fillStyle = N.sub;
    c.fillText((op.pie ? op.pie + "   ·   " : "") + "ScoutFlow", W / 2, H - 30);
    rr(c, 8, 8, W - 16, H - 16, 38); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.6)"; c.stroke();
    return cv;
  }

  function dibujarDorso(op) {
    var cv = document.createElement("canvas"); cv.width = W; cv.height = H; var c = cv.getContext("2d"), R = op.reverso || {};
    var N = NIVELES[op.nivel] || NIVELES.base, ACC = { oro: "#ffe08a", plata: "#e9f0f7", bronce: "#ffc794", base: "#8fd3ff" }[op.nivel] || "#8fd3ff";
    rr(c, 0, 0, W, H, 44); var g = c.createLinearGradient(0, 0, W, H); g.addColorStop(0, "#0e1b2a"); g.addColorStop(0.55, "#16283d"); g.addColorStop(1, "#0a121c"); c.fillStyle = g; c.fill();
    c.save(); rr(c, 0, 0, W, H, 44); c.clip();
    c.globalAlpha = 0.06; c.strokeStyle = "#fff"; c.lineWidth = 2; for (var k = -H; k < W; k += 14) { c.beginPath(); c.moveTo(k, H); c.lineTo(k + H, 0); c.stroke(); } c.globalAlpha = 1;
    var haz = c.createRadialGradient(W / 2, 430, 10, W / 2, 430, 360); haz.addColorStop(0, "rgba(255,255,255,.10)"); haz.addColorStop(1, "rgba(255,255,255,0)"); c.fillStyle = haz; c.fillRect(0, 0, W, H);
    c.restore();
    c.textAlign = "center"; c.fillStyle = "#fff"; var nom = String(op.nombre || "").toUpperCase(); ajusta(c, nom, W - 100, 46, 900); c.fillText(nom, W / 2, 84);
    c.font = "700 21px Inter,system-ui,sans-serif"; c.fillStyle = ACC; c.fillText(String(op.equipo || ""), W / 2, 118);
    var ej = R.ejes || [], vl = R.vals || [], n = ej.length, cx0 = W / 2, cy0 = 430, rad = 190;
    if (n >= 3) {
      var ang = function (i) { return -Math.PI / 2 + i * TAU / n; };
      [0.25, 0.5, 0.75, 1].forEach(function (f) { c.beginPath(); for (var i = 0; i < n; i++) { var x = cx0 + Math.cos(ang(i)) * rad * f, y = cy0 + Math.sin(ang(i)) * rad * f; if (i) c.lineTo(x, y); else c.moveTo(x, y); } c.closePath(); c.strokeStyle = "rgba(255,255,255," + (f === 1 ? 0.35 : 0.14) + ")"; c.lineWidth = 2; c.stroke(); });
      for (var i = 0; i < n; i++) { c.beginPath(); c.moveTo(cx0, cy0); c.lineTo(cx0 + Math.cos(ang(i)) * rad, cy0 + Math.sin(ang(i)) * rad); c.strokeStyle = "rgba(255,255,255,.14)"; c.lineWidth = 2; c.stroke(); }
      c.beginPath(); for (var j = 0; j < n; j++) { var v = Math.max(0.03, Math.min(1, (vl[j] || 0) / 100)), x2 = cx0 + Math.cos(ang(j)) * rad * v, y2 = cy0 + Math.sin(ang(j)) * rad * v; if (j) c.lineTo(x2, y2); else c.moveTo(x2, y2); } c.closePath();
      c.fillStyle = "rgba(255,138,61,.38)"; c.fill(); c.strokeStyle = "#ff8a3d"; c.lineWidth = 5; c.lineJoin = "round"; c.stroke();
      for (var m = 0; m < n; m++) { var vv = Math.max(0.03, Math.min(1, (vl[m] || 0) / 100)); c.beginPath(); c.arc(cx0 + Math.cos(ang(m)) * rad * vv, cy0 + Math.sin(ang(m)) * rad * vv, 7, 0, TAU); c.fillStyle = "#fff"; c.fill(); c.lineWidth = 3; c.strokeStyle = "#ff8a3d"; c.stroke(); }
      c.font = "800 20px Inter,system-ui,sans-serif"; c.fillStyle = "#dbe7f3";
      for (var q = 0; q < n; q++) { var lx = cx0 + Math.cos(ang(q)) * (rad + 34), ly = cy0 + Math.sin(ang(q)) * (rad + 30) + 7; c.textAlign = Math.cos(ang(q)) > 0.3 ? "left" : Math.cos(ang(q)) < -0.3 ? "right" : "center"; c.fillText(ej[q], lx, ly); }
    }
    /* puntos fuertes */
    var top = ej.map(function (e, i) { return { e: e, v: vl[i] || 0 }; }).sort(function (a, b) { return b.v - a.v; }).slice(0, 3);
    var py = 708; c.fillStyle = "rgba(8,14,22,.8)"; rr(c, 36, py, W - 72, 150, 26); c.fill(); c.lineWidth = 2; c.strokeStyle = "rgba(255,255,255,.25)"; rr(c, 36, py, W - 72, 150, 26); c.stroke();
    c.textAlign = "left"; c.font = "800 16px Inter,system-ui,sans-serif"; c.fillStyle = ACC; c.fillText("SUS PUNTOS FUERTES (percentil en la liga)", 62, py + 34);
    top.forEach(function (t, i) { var y = py + 70 + i * 32; c.font = "800 22px Inter,system-ui,sans-serif"; c.fillStyle = "#fff"; c.textAlign = "left"; c.fillText(t.e, 62, y);
      c.fillStyle = "rgba(255,255,255,.14)"; rr(c, 180, y - 18, 310, 18, 9); c.fill(); c.fillStyle = "#ff8a3d"; rr(c, 180, y - 18, Math.max(14, 310 * t.v / 100), 18, 9); c.fill();
      c.textAlign = "right"; c.fillStyle = "#fff"; c.fillText(String(Math.round(t.v)), W - 62, y); });
    c.textAlign = "center"; c.font = "700 16px Inter,system-ui,sans-serif"; c.fillStyle = "rgba(255,255,255,.6)"; c.fillText((op.pie ? op.pie + "   ·   " : "") + "ScoutFlow", W / 2, H - 30);
    rr(c, 8, 8, W - 16, H - 16, 38); c.lineWidth = 3; c.strokeStyle = "rgba(255,255,255,.35)"; c.stroke();
    return cv;
  }

  function abrir(op) {
    if (document.getElementById("tjRaiz")) return;
    var raiz = document.createElement("div"); raiz.id = "tjRaiz";
    raiz.style.cssText = "position:fixed;inset:0;z-index:100000;background:rgba(6,12,20,.94);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;padding:14px;font-family:Inter,system-ui,sans-serif;color:#fff;touch-action:none;";
    var esc = document.createElement("div"); esc.style.cssText = "perspective:1100px;";
    var tarj = document.createElement("div"); tarj.style.cssText = "position:relative;transition:transform .15s ease-out;transform-style:preserve-3d;border-radius:5%;box-shadow:0 30px 60px rgba(0,0,0,.55);";
    var brillo = document.createElement("div"); brillo.style.cssText = "position:absolute;inset:0;border-radius:5%;pointer-events:none;mix-blend-mode:overlay;opacity:.0;transition:opacity .2s;";
    var img = document.createElement("canvas"); img.style.cssText = "display:block;height:min(72vh,86vw*1.4);width:auto;aspect-ratio:" + W + "/" + H + ";border-radius:5%;";
    var cara = document.createElement("div"); cara.style.cssText = "position:relative;backface-visibility:hidden;-webkit-backface-visibility:hidden;border-radius:5%;"; brillo.style.zIndex = "2"; cara.appendChild(img); cara.appendChild(brillo); tarj.appendChild(cara);
    var dorso = null, vuelta = 0, hayRev = !!(op.reverso && op.reverso.ejes && op.reverso.ejes.length >= 3);
    if (hayRev) { dorso = document.createElement("canvas"); dorso.width = W; dorso.height = H; dorso.style.cssText = "position:absolute;inset:0;width:100%;height:100%;border-radius:5%;backface-visibility:hidden;-webkit-backface-visibility:hidden;transform:rotateY(180deg);"; tarj.appendChild(dorso); }
    esc.appendChild(tarj);
    var fila = document.createElement("div"); fila.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;justify-content:center;";
    function btn(t, col) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.style.cssText = "border:0;border-radius:12px;padding:11px 18px;min-height:44px;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;color:#fff;background:" + (col || "#1d3248") + ";"; return b; }
    var bG = btn("⬇ Guardar imagen", "#e8590c"), bC = btn("📤 Compartir"), bX = btn("✕ Cerrar"), bV = btn("↻ Dar la vuelta");
    if (hayRev) fila.appendChild(bV); fila.appendChild(bG); if (navigator.share) fila.appendChild(bC); fila.appendChild(bX);
    var msg = document.createElement("div"); msg.style.cssText = "font-size:12px;opacity:.7;min-height:16px;text-align:center;";
    raiz.appendChild(esc); raiz.appendChild(fila); raiz.appendChild(msg); document.body.appendChild(raiz);
    var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    var cvFinal = null, sinFoto = false;
    var recursos = [null, null];
    Promise.all([cargar(op.foto), cargar(op.escudo)]).then(function (r) {
      recursos = r; var f = r[0] && r[0].img, e = r[1] && r[1].img;
      cvFinal = dibujar(op, f, e); if (dorso) dorso.getContext("2d").drawImage(dibujarDorso(op), 0, 0); img.width = W; img.height = H; img.getContext("2d").drawImage(cvFinal, 0, 0);
      if (op.foto && !r[0]) msg.textContent = "No se pudo cargar la foto: se usan las iniciales.";
      else if ((r[0] && !r[0].ok) || (r[1] && !r[1].ok)) msg.textContent = "Esta foto viene de una web que no permite guardarla en la imagen: se verá aquí, pero al guardar saldrá sin foto.";
    });
    function fin() { document.removeEventListener("keydown", tecla); document.body.style.overflow = prev; if (raiz.parentNode) raiz.parentNode.removeChild(raiz); }
    function tecla(e) { if (e.key === "Escape") fin(); }
    document.addEventListener("keydown", tecla); bX.onclick = fin; raiz.addEventListener("pointerdown", function (e) { if (e.target === raiz) fin(); });
    function mover(e) {
      var b = img.getBoundingClientRect(), x = (e.clientX - b.left) / b.width, y = (e.clientY - b.top) / b.height;
      if (x < -0.3 || x > 1.3 || y < -0.3 || y > 1.3) return reposo();
      tarj.style.transform = "rotateY(" + (vuelta + (x - 0.5) * 26 * (vuelta ? -1 : 1)).toFixed(1) + "deg) rotateX(" + ((0.5 - y) * 20).toFixed(1) + "deg)";
      brillo.style.opacity = ".85"; brillo.style.background = "radial-gradient(circle at " + (x * 100).toFixed(0) + "% " + (y * 100).toFixed(0) + "%, rgba(255,255,255,.95), rgba(255,255,255,0) 55%), linear-gradient(" + (110 + (x - 0.5) * 90).toFixed(0) + "deg, rgba(255,0,150,.35), rgba(0,220,255,.35), rgba(255,230,0,.35))";
    }
    function reposo() { tarj.style.transform = vuelta ? "rotateY(" + vuelta + "deg)" : "none"; brillo.style.opacity = "0"; }
    function girar() { if (!hayRev) return; vuelta = vuelta ? 0 : 180; tarj.style.transition = "transform .7s cubic-bezier(.2,.8,.2,1)"; reposo(); setTimeout(function () { tarj.style.transition = "transform .15s ease-out"; }, 750); }
    if (hayRev) { bV.onclick = girar; tarj.style.cursor = "pointer"; var dx0 = 0, dy0 = 0; tarj.addEventListener("pointerdown", function (e) { dx0 = e.clientX; dy0 = e.clientY; }); tarj.addEventListener("pointerup", function (e) { if (Math.hypot(e.clientX - dx0, e.clientY - dy0) < 6) girar(); }); msg.textContent = "Toca la tarjeta para darle la vuelta: detrás está su radar."; }
    raiz.addEventListener("pointermove", mover); raiz.addEventListener("pointerleave", reposo); raiz.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") reposo(); });
    function blob() { return new Promise(function (ok) {
      var f = recursos[0], e = recursos[1];
      if (vuelta && dorso) { dorso.toBlob(function (b) { ok(b); }, "image/png"); return; }
      var intentar = function (cv, siFalla) { try { cv.toBlob(function (b) { if (b) ok(b); else siFalla(); }, "image/png"); } catch (x) { siFalla(); } };
      intentar(cvFinal, function () { /* lienzo "manchado" por una imagen sin permiso: se rehace sin esa imagen */
        var cv2 = dibujar(op, f && f.ok ? f.img : null, e && e.ok ? e.img : null); intentar(cv2, function () { ok(null); });
      });
    }); }
    var nombreArch = "tarjeta-" + String(op.nombre || "jugadora").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase() + ".png";
    bG.onclick = function () { blob().then(function (b) { if (!b) { msg.textContent = "No se pudo crear la imagen."; return; } var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nombreArch; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500); }); };
    bC.onclick = function () { blob().then(function (b) { if (!b) { msg.textContent = "No se pudo crear la imagen."; return; } var f = new File([b], nombreArch, { type: "image/png" }); var d = { files: [f], title: op.nombre || "Tarjeta" }; if (navigator.canShare && !navigator.canShare(d)) { bG.click(); return; } navigator.share(d).catch(function () { /* cancelado */ }); }); };
    return { cerrar: fin, _canvas: function () { return cvFinal; } };
  }
  window.TarjetaJug = { abrir: abrir };
})();
