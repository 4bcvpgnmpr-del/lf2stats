/* ScoutFlow · Presentación del quinteto
   Se abre solo al pulsar el botón. Eliges 5 jugadoras y salen una a una a pantalla completa (foto, dorsal,
   nombre y estadísticas); al final, el quinteto completo, que se puede guardar como imagen.
   Uso: Quinteto.abrir({ equipo, escudo, rival, candidatas:[{nombre, foto, dorsal, min, stats:[{l,v}]}] }) */
(function () {
  "use strict";
  if (window.Quinteto) return;
  var TAU = Math.PI * 2;
  var CSS = "@keyframes qtUp{from{opacity:0;transform:translateY(70px) scale(.9)}to{opacity:1;transform:none}}" +
    "@keyframes qtNum{from{opacity:0;transform:scale(1.5)}to{opacity:1;transform:scale(1)}}" +
    "@keyframes qtIn{from{opacity:0;letter-spacing:.5em}to{opacity:1;letter-spacing:.04em}}" +
    "@keyframes qtFade{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}" +
    "@keyframes qtLuz{0%,100%{opacity:.55}50%{opacity:.9}}";
  function esc(t) { return String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ini(n) { var p = String(n || "").split(/[\s,]+/).filter(Boolean); return ((p[0] || "?")[0] + ((p[1] || "")[0] || "")).toUpperCase(); }
  function num(t) { var m = String(t).replace(",", ".").match(/^-?\d+(\.\d+)?$/); return m ? parseFloat(m[0]) : null; }
  function decim(t) { var m = String(t).match(/[.,](\d+)$/); return m ? m[1].length : 0; }

  /* imágenes que se puedan exportar (igual que en la tarjeta) */
  function intento(src, cors) { return new Promise(function (ok) { var im = new Image(); if (cors) im.crossOrigin = "anonymous"; im.onload = function () { ok(im); }; im.onerror = function () { ok(null); }; im.src = src; }); }
  function cargar(src) {
    if (!src) return Promise.resolve(null);
    if (/^(data|blob):/.test(src)) return intento(src, false).then(function (im) { return im ? { img: im, ok: true } : null; });
    return intento(src, true).then(function (im) {
      if (im) return { img: im, ok: true };
      return intento("https://wsrv.nl/?url=" + encodeURIComponent(src.replace(/^https?:\/\//, "")), true).then(function (im2) {
        if (im2) return { img: im2, ok: true };
        return intento(src, false).then(function (im3) { return im3 ? { img: im3, ok: false } : null; });
      });
    });
  }

  function abrir(op) {
    op = op || {}; if (document.getElementById("qtRaiz")) return null;
    var cand = (op.candidatas || []).slice();
    if (cand.length < 5) { alert("Hacen falta al menos 5 jugadoras con datos para armar el quinteto."); return null; }
    if (!document.getElementById("qtCss")) { var st = document.createElement("style"); st.id = "qtCss"; st.textContent = CSS; document.head.appendChild(st); }
    var raiz = document.createElement("div"); raiz.id = "qtRaiz";
    raiz.style.cssText = "position:fixed;inset:0;z-index:100000;background:#070d15;color:#fff;font-family:Inter,system-ui,sans-serif;display:flex;flex-direction:column;overflow:hidden;";
    document.body.appendChild(raiz); var prev = document.body.style.overflow; document.body.style.overflow = "hidden";
    var sel = cand.slice(0, 5).map(function (c) { return c.nombre; }), rival = op.rival || "";
    var vivo = true, timer = 0, idx = 0, auto = true, equipo5 = [], contadores = [];
    function btn(t, col) { return '<button type="button" data-a="' + t[0] + '" style="border:0;border-radius:12px;padding:10px 16px;min-height:42px;font:700 14px Inter,system-ui,sans-serif;cursor:pointer;color:#fff;background:' + (col || "#1d3248") + ';">' + t[1] + '</button>'; }

    /* ---------- 1. elegir las cinco ---------- */
    function pantallaElegir() {
      clearTimeout(timer);
      var h = '<div style="display:flex;align-items:center;gap:10px;padding:12px 14px;"><div style="font-weight:800;font-size:16px;flex:1;">Quinteto · ' + esc(op.equipo || "") + '</div>' + btn(["x", "✕ Cerrar"]) + '</div>'
        + '<div style="padding:0 14px 8px;font-size:13px;opacity:.8;">Elige 5 jugadoras (' + sel.length + '/5). Aparecen ya marcadas las 5 con más minutos; cámbialas si quieres.</div>'
        + '<div style="padding:0 14px 8px;"><input id="qtRiv" placeholder="Rival (opcional): «vs …»" value="' + esc(rival) + '" style="width:100%;max-width:420px;padding:10px 12px;border-radius:10px;border:1px solid #2b4259;background:#0f1d2b;color:#fff;font:600 14px Inter,system-ui,sans-serif;"></div>'
        + '<div style="flex:1;overflow:auto;padding:0 14px;display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:10px;align-content:start;">';
      cand.forEach(function (c) {
        var on = sel.indexOf(c.nombre) >= 0;
        h += '<div data-n="' + esc(c.nombre) + '" style="cursor:pointer;border-radius:14px;padding:8px;background:' + (on ? "#1b3a57" : "#0f1d2b") + ';border:2px solid ' + (on ? "#ff8a3d" : "#1d3248") + ';display:flex;gap:8px;align-items:center;">'
          + (c.foto ? '<img src="' + esc(c.foto) + '" referrerpolicy="no-referrer" onerror="this.style.visibility=\'hidden\'" style="width:46px;height:46px;border-radius:50%;object-fit:cover;object-position:top;background:#1d3248;flex:none;">' : '<div style="width:46px;height:46px;border-radius:50%;background:#1d3248;display:flex;align-items:center;justify-content:center;font-weight:800;flex:none;">' + esc(ini(c.nombre)) + '</div>')
          + '<div style="min-width:0;"><div style="font:700 13px Inter,system-ui,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">' + esc(c.nombre) + '</div><div style="font:600 11px Inter,system-ui,sans-serif;opacity:.7;">' + (c.dorsal ? "#" + esc(c.dorsal) + " · " : "") + esc(c.min || "") + '</div></div></div>';
      });
      h += '</div><div style="padding:12px 14px 16px;display:flex;gap:8px;justify-content:center;">' + btn(["p", "▶ Presentar"], "#e8590c") + '</div>';
      raiz.innerHTML = h;
      raiz.querySelectorAll("[data-n]").forEach(function (d) { d.onclick = function () { var n = d.getAttribute("data-n"), i = sel.indexOf(n); if (i >= 0) sel.splice(i, 1); else if (sel.length < 5) sel.push(n); rival = document.getElementById("qtRiv").value; pantallaElegir(); }; });
      raiz.querySelector('[data-a="x"]').onclick = fin;
      raiz.querySelector('[data-a="p"]').onclick = function () { rival = document.getElementById("qtRiv").value.trim(); if (sel.length !== 5) { alert("Elige exactamente 5 jugadoras."); return; } equipo5 = sel.map(function (n) { return cand.filter(function (c) { return c.nombre === n; })[0]; }); idx = 0; auto = true; presenta(); };
    }

    /* ---------- 2. presentación ---------- */
    function presenta() {
      clearTimeout(timer);
      if (idx >= equipo5.length) return final();
      var c = equipo5[idx], porc = (idx + 1) + " / 5";
      var stats = (c.stats || []).slice(0, 4);
      raiz.innerHTML = '<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 35%,#24415f 0%,#0b1624 60%,#05090f 100%);"></div>'
        + '<div style="position:absolute;left:0;right:0;top:50%;transform:translateY(-62%);text-align:center;font:900 min(62vw,52vh) Inter,system-ui,sans-serif;color:transparent;-webkit-text-stroke:3px rgba(255,255,255,.13);animation:qtNum .8s ease-out both;line-height:1;pointer-events:none;">' + esc(c.dorsal || "") + '</div>'
        + '<div style="position:relative;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:12px 14px;"><div style="font:800 13px Inter,system-ui,sans-serif;letter-spacing:.12em;opacity:.8;">QUINTETO INICIAL · ' + porc + '</div>' + btn(["x", "✕"]) + '</div>'
        + '<div style="position:relative;z-index:2;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2.2vh;padding:0 16px;">'
        + '<div style="height:min(46vh,62vw*1.25);aspect-ratio:4/5;border-radius:26px;overflow:hidden;border:3px solid rgba(255,255,255,.75);box-shadow:0 0 60px rgba(255,138,61,.35),0 30px 60px rgba(0,0,0,.6);background:#12202f;animation:qtUp .75s cubic-bezier(.2,.9,.3,1) both;position:relative;">'
        + (c.foto ? '<img src="' + esc(c.foto) + '" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'" style="width:100%;height:100%;object-fit:cover;object-position:top;">' : '')
        + '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 min(24vw,120px) Inter,system-ui,sans-serif;opacity:.25;z-index:0;">' + (c.foto ? "" : esc(ini(c.nombre))) + '</div>'
        + '<div style="position:absolute;left:0;right:0;bottom:0;height:35%;background:linear-gradient(transparent,rgba(5,9,15,.85));"></div></div>'
        + '<div style="text-align:center;animation:qtIn .8s .25s ease-out both;"><div style="font:900 min(8.5vw,44px) Inter,system-ui,sans-serif;text-transform:uppercase;">' + esc(c.nombre) + '</div>'
        + '<div style="font:700 15px Inter,system-ui,sans-serif;color:#ffb27a;margin-top:2px;">' + (c.dorsal ? "#" + esc(c.dorsal) + " · " : "") + esc(op.equipo || "") + '</div></div>'
        + '<div id="qtSt" style="display:flex;gap:min(4vw,22px);animation:qtFade .6s .6s ease-out both;">'
        + stats.map(function (s, k) { return '<div style="text-align:center;min-width:56px;"><div data-v="' + esc(s.v) + '" style="font:900 min(9vw,40px) Inter,system-ui,sans-serif;">' + esc(s.v) + '</div><div style="font:800 12px Inter,system-ui,sans-serif;color:#ffb27a;letter-spacing:.08em;">' + esc(s.l) + '</div></div>'; }).join("")
        + '</div></div>'
        + '<div style="position:relative;z-index:2;display:flex;gap:8px;justify-content:center;align-items:center;padding:8px 14px 16px;">' + btn(["b", "◀"]) + btn(["pa", auto ? "⏸ Pausa" : "▶ Seguir"]) + btn(["n", "▶"]) + '</div>';
      raiz.querySelector('[data-a="x"]').onclick = fin;
      raiz.querySelector('[data-a="b"]').onclick = function () { idx = Math.max(0, idx - 1); presenta(); };
      raiz.querySelector('[data-a="n"]').onclick = function () { idx++; presenta(); };
      raiz.querySelector('[data-a="pa"]').onclick = function () { auto = !auto; presenta(); };
      /* números que suben */
      var ini0 = performance.now();
      raiz.querySelectorAll("#qtSt [data-v]").forEach(function (el) {
        var tv = el.getAttribute("data-v"), v = num(tv); if (v === null) return; var d = decim(tv);
        (function paso(t) { if (!vivo || !el.isConnected) return; var k = Math.min(1, Math.max(0, (t - ini0 - 700) / 1100)), e = 1 - Math.pow(1 - k, 3); el.textContent = (v * e).toFixed(d).replace(".", ","); if (k < 1) requestAnimationFrame(paso); else el.textContent = tv; })(performance.now());
      });
      if (auto) timer = setTimeout(function () { idx++; presenta(); }, 4200);
    }

    /* ---------- 3. quinteto completo ---------- */
    function final() {
      clearTimeout(timer);
      var h = '<div style="position:absolute;inset:0;background:radial-gradient(ellipse at 50% 20%,#24415f 0%,#0b1624 65%,#05090f 100%);"></div>'
        + '<div style="position:relative;z-index:2;display:flex;justify-content:flex-end;padding:12px 14px;">' + btn(["x", "✕ Cerrar"]) + '</div>'
        + '<div style="position:relative;z-index:2;flex:1;min-height:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh;padding:0 10px;">'
        + (op.escudo ? '<img src="' + esc(op.escudo) + '" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'" style="height:min(11vh,80px);animation:qtFade .6s both;">' : '')
        + '<div style="font:900 min(7vw,34px) Inter,system-ui,sans-serif;letter-spacing:.08em;animation:qtFade .6s .1s both;">QUINTETO INICIAL</div>'
        + (rival ? '<div style="font:700 min(4.4vw,20px) Inter,system-ui,sans-serif;color:#ffb27a;animation:qtFade .6s .2s both;">vs ' + esc(rival) + '</div>' : '')
        + '<div style="display:flex;gap:min(1.6vw,12px);width:100%;max-width:900px;justify-content:center;">';
      equipo5.forEach(function (c, k) {
        h += '<div style="flex:1;min-width:0;max-width:170px;animation:qtUp .7s ' + (0.25 + k * 0.13) + 's cubic-bezier(.2,.9,.3,1) both;"><div style="aspect-ratio:3/4;border-radius:14px;overflow:hidden;border:2px solid rgba(255,255,255,.7);background:#12202f;position:relative;">'
          + (c.foto ? '<img src="' + esc(c.foto) + '" referrerpolicy="no-referrer" onerror="this.style.display=\'none\'" style="width:100%;height:100%;object-fit:cover;object-position:top;">' : '<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:900 28px Inter,system-ui,sans-serif;opacity:.5;">' + esc(ini(c.nombre)) + '</div>')
          + (c.dorsal ? '<div style="position:absolute;left:6px;top:6px;background:rgba(5,9,15,.85);border-radius:8px;padding:2px 7px;font:900 14px Inter,system-ui,sans-serif;">' + esc(c.dorsal) + '</div>' : '') + '</div>'
          + '<div style="text-align:center;font:800 min(2.6vw,13px) Inter,system-ui,sans-serif;margin-top:6px;text-transform:uppercase;line-height:1.15;">' + esc(c.nombre) + '</div></div>';
      });
      h += '</div></div><div style="position:relative;z-index:2;display:flex;gap:8px;justify-content:center;flex-wrap:wrap;padding:8px 14px 16px;">' + btn(["r", "⟲ Repetir"]) + btn(["e", "✎ Cambiar jugadoras"]) + btn(["g", "⬇ Guardar imagen"], "#e8590c") + (navigator.share ? btn(["c", "📤 Compartir"]) : "") + '</div><div id="qtMsg" style="position:relative;z-index:2;text-align:center;font-size:12px;opacity:.7;padding-bottom:10px;min-height:14px;"></div>';
      raiz.innerHTML = h;
      raiz.querySelector('[data-a="x"]').onclick = fin;
      raiz.querySelector('[data-a="r"]').onclick = function () { idx = 0; auto = true; presenta(); };
      raiz.querySelector('[data-a="e"]').onclick = pantallaElegir;
      raiz.querySelector('[data-a="g"]').onclick = function () { exportar(false); };
      var cb = raiz.querySelector('[data-a="c"]'); if (cb) cb.onclick = function () { exportar(true); };
    }

    /* ---------- imagen para compartir ---------- */
    function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
    function cartel(recursos, solo_ok) {
      var cv = document.createElement("canvas"), W = 1080, H = 1160; cv.width = W; cv.height = H; var c = cv.getContext("2d");
      var g = c.createRadialGradient(W / 2, 260, 40, W / 2, 420, 1100); g.addColorStop(0, "#24415f"); g.addColorStop(0.6, "#0b1624"); g.addColorStop(1, "#05090f"); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.globalAlpha = 0.06; c.strokeStyle = "#fff"; c.lineWidth = 3; for (var k = -H; k < W; k += 22) { c.beginPath(); c.moveTo(k, H); c.lineTo(k + H, 0); c.stroke(); } c.globalAlpha = 1;
      var esc0 = recursos.escudo; if (esc0 && (!solo_ok || esc0.ok)) { var r0 = Math.min(150 / esc0.img.width, 150 / esc0.img.height); c.drawImage(esc0.img, W / 2 - esc0.img.width * r0 / 2, 52, esc0.img.width * r0, esc0.img.height * r0); }
      c.textAlign = "center"; c.fillStyle = "#fff"; c.font = "900 78px Inter,system-ui,sans-serif"; c.fillText("QUINTETO INICIAL", W / 2, 272);
      c.fillStyle = "#ffb27a"; var MAXW = W - 80, linea = (op.equipo || "") + (rival ? "  ·  vs " + rival : ""), tf = 36;
      function ajusta(txt, tam, min) { do { c.font = "700 " + tam + "px Inter,system-ui,sans-serif"; if (c.measureText(txt).width <= MAXW) break; tam -= 2; } while (tam >= min); return tam; }
      tf = ajusta(linea, 36, 26);
      if (c.measureText(linea).width <= MAXW) c.fillText(linea, W / 2, 326);
      else { ajusta(op.equipo || "", 34, 20); c.fillText(op.equipo || "", W / 2, 312); ajusta("vs " + rival, 30, 18); c.fillText("vs " + rival, W / 2, 352); }
      var cw = 190, gap = 14, x0 = (W - (5 * cw + 4 * gap)) / 2, y0 = 380, ch = 420;
      equipo5.forEach(function (p, i) {
        var x = x0 + i * (cw + gap); c.save(); rr(c, x, y0, cw, ch, 20); c.fillStyle = "#12202f"; c.fill(); c.clip();
        var f = recursos.fotos[i]; if (f && (!solo_ok || f.ok)) { var r = Math.max(cw / f.img.width, ch / f.img.height); c.drawImage(f.img, x + (cw - f.img.width * r) / 2, y0 + Math.min(0, (ch - f.img.height * r) * 0.1), f.img.width * r, f.img.height * r); }
        else { c.fillStyle = "rgba(255,255,255,.3)"; c.font = "900 64px Inter,system-ui,sans-serif"; c.fillText(ini(p.nombre), x + cw / 2, y0 + ch / 2 + 22); }
        var v = c.createLinearGradient(0, y0 + ch * 0.6, 0, y0 + ch); v.addColorStop(0, "rgba(5,9,15,0)"); v.addColorStop(1, "rgba(5,9,15,.9)"); c.fillStyle = v; c.fillRect(x, y0, cw, ch); c.restore();
        c.lineWidth = 4; c.strokeStyle = "rgba(255,255,255,.75)"; rr(c, x, y0, cw, ch, 20); c.stroke();
        if (p.dorsal) { c.fillStyle = "rgba(5,9,15,.88)"; rr(c, x + 10, y0 + 10, 62, 44, 12); c.fill(); c.fillStyle = "#fff"; c.font = "900 30px Inter,system-ui,sans-serif"; c.fillText(String(p.dorsal), x + 41, y0 + 43); }
        var nm = String(p.nombre).toUpperCase().split(/\s+/); var l1 = nm.slice(0, Math.ceil(nm.length / 2)).join(" "), l2 = nm.slice(Math.ceil(nm.length / 2)).join(" ");
        c.fillStyle = "#fff"; var t = 26; do { c.font = "900 " + t + "px Inter,system-ui,sans-serif"; t -= 2; } while (Math.max(c.measureText(l1).width, c.measureText(l2).width) > cw - 12 && t > 12);
        c.fillText(l1, x + cw / 2, y0 + ch + 44); if (l2) c.fillText(l2, x + cw / 2, y0 + ch + 44 + t + 12);
      });
      c.fillStyle = "rgba(255,255,255,.55)"; c.font = "700 26px Inter,system-ui,sans-serif"; c.fillText("ScoutFlow", W / 2, H - 44);
      return cv;
    }
    var cache = null;
    function recursosCartel() {
      if (cache) return Promise.resolve(cache);
      return Promise.all([cargar(op.escudo)].concat(equipo5.map(function (c) { return cargar(c.foto); }))).then(function (r) { cache = { escudo: r[0], fotos: r.slice(1) }; return cache; });
    }
    function exportar(compartir) {
      var msg = document.getElementById("qtMsg");
      recursosCartel().then(function (R) {
        var intentar = function (cv, falla) { try { cv.toBlob(function (b) { if (b) fin2(b); else falla(); }, "image/png"); } catch (e) { falla(); } };
        var fin2 = function (b) {
          var nombre = "quinteto-" + String(op.equipo || "equipo").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^A-Za-z0-9]+/g, "-").toLowerCase() + ".png";
          if (compartir && navigator.share) { var f = new File([b], nombre, { type: "image/png" }); var d = { files: [f], title: "Quinteto inicial" }; if (!navigator.canShare || navigator.canShare(d)) { navigator.share(d).catch(function () { }); return; } }
          var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = nombre; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
        };
        intentar(cartel(R, false), function () { if (msg) msg.textContent = "Alguna foto no permite guardarse: esas jugadoras saldrán con sus iniciales."; intentar(cartel(R, true), function () { if (msg) msg.textContent = "No se pudo crear la imagen."; }); });
      });
    }

    function fin() { vivo = false; clearTimeout(timer); document.removeEventListener("keydown", tecla); document.body.style.overflow = prev; if (raiz.parentNode) raiz.parentNode.removeChild(raiz); }
    function tecla(e) { if (e.key === "Escape") fin(); else if (e.key === "ArrowRight" && equipo5.length && idx < equipo5.length) { idx++; presenta(); } else if (e.key === "ArrowLeft" && equipo5.length && idx > 0 && idx <= equipo5.length) { idx--; presenta(); } }
    document.addEventListener("keydown", tecla);
    pantallaElegir();
    return { cerrar: fin, _go: function () { raiz.querySelector('[data-a="p"]').click(); }, _final: function () { idx = 5; presenta(); } };
  }
  window.Quinteto = { abrir: abrir };
})();
