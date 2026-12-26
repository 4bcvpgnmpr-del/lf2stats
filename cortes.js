/* ScoutFlow · Cortes del partido (solo para el dueño / quien tiene «videopro»)
   Eliges un partido + su vídeo (enlace o archivo) y la app marca los momentos
   de una jugadora / equipo / tipo de jugada. Además: botones rápidos Fondo / Banda / sistemas.
   Se guarda en la galería como lista de marcas (no copia el vídeo). */
(function () {
  "use strict";
  var FILA = "_meta_cortes", CLAVE_BTN = "sf_cortes_btns";
  var CHIPS = [
    ["pts", "Puntos", function (a) { return +a.pts > 0; }],
    ["t3", "Triples", function (a) { return /^Triple anotado/i.test(a.acc); }],
    ["c2", "Canastas de 2", function (a) { return /^Canasta de 2/i.test(a.acc); }],
    ["tl", "Tiros libres", function (a) { return /^Tiro libre/i.test(a.acc); }],
    ["fal", "Tiros fallados", function (a) { return /fallado/i.test(a.acc) && !/libre/i.test(a.acc); }],
    ["asi", "Asistencias", function (a) { return /^Asistencia/i.test(a.acc); }],
    ["reb", "Rebotes", function (a) { return /^Rebote/i.test(a.acc); }],
    ["per", "Pérdidas", function (a) { return /^P[ée]rdida/i.test(a.acc); }],
    ["rob", "Robos", function (a) { return /^Robo/i.test(a.acc); }],
    ["tap", "Tapones", function (a) { return /^Tap[óo]n/i.test(a.acc); }],
    ["flt", "Faltas", function (a) { return /^Falta/i.test(a.acc); }]
  ];
  var S = null; /* estado de la pantalla abierta */

  function e(t) { return typeof esc === "function" ? esc(t) : String(t == null ? "" : t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function av(t) { if (typeof aviso === "function") aviso(t); }
  function fmt(t) { t = Math.max(0, Math.round(t)); var h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ":" + String(m).padStart(2, "0") : m) + ":" + String(s).padStart(2, "0"); }
  function lsGet(k, d) { try { var v = JSON.parse(localStorage.getItem(typeof LSK === "function" ? LSK(k) : k)); return v == null ? d : v; } catch (x) { return d; } }
  function lsSet(k, v) { try { localStorage.setItem(typeof LSK === "function" ? LSK(k) : k, JSON.stringify(v)); } catch (x) { /* nada */ } }
  function cargaScript(src, listo, fallo) { if (document.querySelector('script[data-cx="' + src + '"]')) { listo(); return; } var s = document.createElement("script"); s.src = src; s.dataset.cx = src; s.onload = listo; s.onerror = function () { if (fallo) fallo(); else av("No se pudo cargar el reproductor (¿sin internet?)"); }; document.head.appendChild(s); }

  /* ---------- galería guardada ---------- */
  function leer() { var r = (D.archivos || []).find(function (a) { return a.id === FILA; }); try { var x = JSON.parse((r && r.nombre) || "[]"); return Array.isArray(x) ? x : []; } catch (x2) { return []; } }
  async function escribir(L) {
    var fila = { id: FILA, nombre: JSON.stringify(L), tipo: "ajustes", ruta: "", mime: "", tamano: 0 };
    if (await guardarFila("archivos", fila)) { var i = D.archivos.findIndex(function (x) { return x.id === FILA; }); if (i >= 0) D.archivos[i] = Object.assign({}, D.archivos[i], fila); else D.archivos.push(fila); return true; }
    return false;
  }

  /* ---------- datos del partido ---------- */
  var ACC = null; /* todas las filas de Acciones_Partido */
  async function cargarAcciones() {
    if (ACC) return ACC;
    var tem = "2026"; try { tem = localStorage.getItem(LSK("lf2_temporada")) || "2026"; } catch (x) { /* nada */ }
    var suf = tem === "2025" ? "" : "_" + tem;
    var f = await calHoja("Acciones_Partido" + suf);
    ACC = f.map(function (r) { return { pid: r.PartidoID, n: +r.Num || 0, q: +r.Cuarto || 1, rel: r.Reloj || "", seg: +String(r.Seg).replace(",", ".") || 0, eq: r.Equipo || "", jug: r.Jugadora || "", acc: r.Accion || "", pts: +r.Puntos || 0, txt: r.Texto || "" }; });
    return ACC;
  }
  function accionesDe(op) {
    var cal = (CAL.feb || []).find(function (p) { return p.fecha + "|" + calNorm(p.local) + "|" + calNorm(p.visitante) === op.k; });
    var pid = cal && cal.pid;
    var l = pid ? ACC.filter(function (a) { return String(a.pid) === String(pid); }) : [];
    if (!l.length) { /* sin PartidoID: busca el grupo cuyos equipos coinciden */
      var g = {}; ACC.forEach(function (a) { (g[a.pid] = g[a.pid] || []).push(a); });
      Object.keys(g).some(function (k) { var eqs = g[k].map(function (a) { return a.eq; }); if (eqs.some(function (q) { return calMismo(q, op.local); }) && eqs.some(function (q) { return calMismo(q, op.visitante); })) { l = g[k]; return true; } return false; });
    }
    return l.slice().sort(function (a, b) { return a.seg - b.seg || a.n - b.n; });
  }

  /* ---------- sincronía vídeo ↔ reloj ---------- */
  var RITMO = 1.4; /* segundos de vídeo por segundo de reloj, si aún no hay marcas */
  function mapT(seg) {
    var A = S.anchors.slice().sort(function (a, b) { return a.seg - b.seg; });
    if (!A.length) return seg * RITMO;
    if (A.length === 1) return A[0].t + (seg - A[0].seg) * RITMO;
    function pend(i) { var d = A[i + 1].seg - A[i].seg; var p = d > 0 ? (A[i + 1].t - A[i].t) / d : RITMO; return Math.min(2.4, Math.max(0.9, p)); }
    if (seg <= A[0].seg) return A[0].t + (seg - A[0].seg) * pend(0);
    for (var i = 0; i < A.length - 1; i++) if (seg <= A[i + 1].seg) return A[i].t + (seg - A[i].seg) * ((A[i + 1].t - A[i].t) / ((A[i + 1].seg - A[i].seg) || 1));
    var k = A.length - 2; return A[k + 1].t + (seg - A[k + 1].seg) * pend(k);
  }
  function calcular(c) { if (c.man) return; var t = c.tf != null ? c.tf : mapT(c.seg); c.ini = Math.max(0, t - S.padA + (c.aj || 0)); c.fin = t + S.padB + (c.aj || 0); }

  /* ---------- reproductor (mismo manejo para YouTube, Vimeo y archivo) ---------- */
  function montarPlayer(fuente, archivoUrl) {
    var cont = S.q("#cxVid"); cont.innerHTML = ""; S.pl = null; S.tAct = 0;
    function api(o) { S.pl = o; }
    if (fuente.tipo === "archivo" || fuente.tipo === "url") {
      var v = document.createElement("video"); v.controls = true; v.playsInline = true; v.src = archivoUrl || fuente.url; v.style.cssText = "width:100%;height:100%;background:#000";
      cont.appendChild(v);
      api({ t: function () { return v.currentTime || 0; }, ir: function (t) { v.currentTime = Math.max(0, t); }, play: function () { v.play(); }, pause: function () { v.pause(); }, vel: function (x) { v.playbackRate = x; } });
    } else if (fuente.tipo === "yt") {
      var d = document.createElement("div"); d.id = "cxYT"; cont.appendChild(d);
      var crear = function () { var p = new YT.Player("cxYT", { videoId: fuente.id, width: "100%", height: "100%", playerVars: { playsinline: 1, rel: 0, modestbranding: 1 }, events: { onReady: function () { api({ t: function () { try { return p.getCurrentTime() || 0; } catch (x) { return 0; } }, ir: function (t) { p.seekTo(Math.max(0, t), true); }, play: function () { p.playVideo(); }, pause: function () { p.pauseVideo(); }, vel: function (x) { p.setPlaybackRate(x); } }); } } }); };
      if (window.YT && YT.Player) crear(); else { window.onYouTubeIframeAPIReady = crear; cargaScript("https://www.youtube.com/iframe_api", function () { }); }
    } else if (fuente.tipo === "vimeo") {
      var d2 = document.createElement("div"); d2.style.cssText = "width:100%;height:100%"; cont.appendChild(d2);
      cargaScript("https://player.vimeo.com/api/player.js", function () {
        var p = new Vimeo.Player(d2, { id: fuente.id, responsive: false, width: 640 }); var cache = 0;
        p.on("timeupdate", function (x) { cache = x.seconds; });
        api({ t: function () { return cache; }, ir: function (t) { p.setCurrentTime(Math.max(0, t)); }, play: function () { p.play(); }, pause: function () { p.pause(); }, vel: function (x) { p.setPlaybackRate(x); } });
      });
    }
  }
  function leerEnlace(u) {
    u = String(u || "").trim(); if (!u) return null;
    var y = /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(u); if (y) return { tipo: "yt", id: y[1], url: u };
    var v = /vimeo\.com\/(?:video\/)?(\d+)/.exec(u); if (v) return { tipo: "vimeo", id: v[1], url: u };
    if (/^https?:\/\//.test(u)) return { tipo: "url", url: u };
    return null;
  }


  /* ---------- leer el reloj del marcador que sale en el vídeo (sincronía automática) ---------- */
  var OCR = { w: null };
  function segDe(q, rest) { return q <= 4 ? (q - 1) * 600 + (600 - rest) : 2400 + (q - 5) * 300 + (300 - rest); }
  function ocrWorker() {
    if (OCR.w) return OCR.w;
    var C = window.SF_TESS || {};
    OCR.w = new Promise(function (res, rej) {
      cargaScript(C.script || "https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js", function () {
        var o = {}; if (C.workerPath) o.workerPath = C.workerPath; if (C.corePath) o.corePath = C.corePath; if (C.langPath) { o.langPath = C.langPath; o.gzip = false; }
        Tesseract.createWorker("eng", 1, o).then(function (w) { return w.setParameters({ tessedit_char_whitelist: "0123456789:.", tessedit_pageseg_mode: "7" }).then(function () { res(w); }); }).catch(rej);
      }, function () { rej(new Error("sin internet")); });
    }).catch(function (x) { OCR.w = null; throw x; });
    return OCR.w;
  }
  function buscar(v, t) {
    return new Promise(function (res) {
      var h = function () { v.removeEventListener("seeked", h); clearTimeout(to); res(); }, to = setTimeout(function () { v.removeEventListener("seeked", h); res(); }, 6000);
      v.addEventListener("seeked", h); v.currentTime = Math.max(0, Math.min(t, (v.duration || 1e9) - 0.05));
    }).then(function () { /* espera a que el fotograma nuevo esté pintado */
      return new Promise(function (res) { if (!v.requestVideoFrameCallback) { setTimeout(res, 120); return; } var to = setTimeout(res, 400); v.requestVideoFrameCallback(function () { clearTimeout(to); res(); }); });
    });
  }
  function esperaVideo(v) { return new Promise(function (res, rej) { if (v.readyState >= 1) { res(); return; } v.onloadedmetadata = function () { res(); }; v.onerror = function () { rej(new Error("vídeo")); }; }); }
  async function leerReloj(v, t, box) {
    await buscar(v, t);
    var W = v.videoWidth, H = v.videoHeight; if (!W) return null;
    var sx = box.x * W, sy = box.y * H, sw = Math.max(8, box.w * W), sh = Math.max(8, box.h * H), k = Math.max(1, 200 / sh);
    var cv = document.createElement("canvas"); cv.width = Math.round(sw * k); cv.height = Math.round(sh * k);
    var cx = cv.getContext("2d", { willReadFrequently: true }); cx.drawImage(v, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
    var im = cx.getImageData(0, 0, cv.width, cv.height), d = im.data, n = d.length / 4, g = new Uint8Array(n), hist = new Array(256).fill(0), i;
    for (i = 0; i < n; i++) { g[i] = (d[i * 4] * 0.3 + d[i * 4 + 1] * 0.59 + d[i * 4 + 2] * 0.11) | 0; hist[g[i]]++; }
    /* umbral de Otsu: separa números y fondo aunque cambie la luz */
    var tot = n, sum = 0, sB = 0, wB = 0, mx = -1, th = 127; for (i = 0; i < 256; i++) sum += i * hist[i];
    for (i = 0; i < 256; i++) { wB += hist[i]; if (!wB) continue; var wF = tot - wB; if (!wF) break; sB += i * hist[i]; var mB = sB / wB, mF = (sum - sB) / wF, vb = wB * wF * (mB - mF) * (mB - mF); if (vb > mx) { mx = vb; th = i; } }
    var claros = 0; for (i = 0; i < n; i++) if (g[i] > th) claros++;
    var textoClaro = claros < n / 2; /* los números son la clase con menos píxeles */
    for (i = 0; i < n; i++) { var esTexto = textoClaro ? g[i] > th : g[i] <= th, neg = esTexto ? 0 : 255; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = neg; d[i * 4 + 3] = 255; }
    cx.putImageData(im, 0, 0);
    var w = await ocrWorker(), r = await w.recognize(cv), tx = (r && r.data && r.data.text || "").trim();
    var a = /(\d{1,2})\s*:\s*(\d{2})/.exec(tx); if (a) { var x = +a[1] * 60 + +a[2]; return x <= 600 ? x : null; }
    var b = /(\d{1,2})\s*[.,]\s*(\d)/.exec(tx); if (b) { var y = +b[1] + (+b[2]) / 10; return y < 60 ? y : null; }
    return null;
  }
  async function videoLector() {
    if (S.vOCR && S.vOCR.src === S.obj) return S.vOCR;
    var v = document.createElement("video"); v.muted = true; v.preload = "auto"; v.playsInline = true; v.src = S.obj; await esperaVideo(v); S.vOCR = v; return v;
  }
  async function leerTodo(box, q0, prog) {
    var v = await videoLector(), D = v.duration || 0, paso = window.SF_PASO || 20, lect = [], t, r;
    for (t = 2; t < D - 1; t += paso) { r = await leerReloj(v, t, box); if (r != null) lect.push({ t: t, rest: r }); prog(Math.round(t / D * 100), lect.length); }
    var q = q0, prev = null, ok = [];
    lect.forEach(function (l) {
      if (prev) {
        var umbral = q >= 4 ? 240 : 420;
        if (l.rest >= umbral && l.rest > prev.rest + 90) q++;
        else if (l.rest > prev.rest + 2) return;
        else if (prev.rest - l.rest > (l.t - prev.t) * 1.3 + 8) return;
      }
      var p = { q: q, rest: l.rest, t: l.t }; ok.push(p); prev = l;
    });
    /* si el reloj se queda parado, vale la primera lectura de ese valor */
    /* entre cuartos (descanso) el vídeo avanza sin que corra el reloj: se ponen puntos de cierre para que no se estire */
    var B = [], i; ok = ok.filter(function (p, j) { return !j || !(ok[j - 1].q === p.q && ok[j - 1].rest === p.rest); });
    for (i = 0; i < ok.length; i++) {
      var p0 = ok[i], p1 = ok[i + 1]; B.push({ seg: segDe(p0.q, p0.rest), t: p0.t, auto: 1 });
      if (p1 && p1.q !== p0.q) { B.push({ seg: segDe(p0.q, 0), t: p0.t + p0.rest * 1.15, auto: 1 }); B.push({ seg: segDe(p1.q, 600 > 0 ? (p1.q <= 4 ? 600 : 300) : 0), t: Math.max(p0.t + p0.rest * 1.15 + 1, p1.t - (( p1.q <= 4 ? 600 : 300) - p1.rest)), auto: 1 }); }
    }
    return B;
  }
  async function afinar(c, box) {
    var v = await videoLector(), t = mapT(c.seg), i, r, sr, d;
    for (i = 0; i < 3; i++) {
      r = await leerReloj(v, t, box); if (r == null) return false;
      sr = segDe(c.q, r); d = c.seg - sr; if (Math.abs(d) > 150) return false; if (Math.abs(d) <= 0.7) break; t += d;
    }
    if (Math.abs(d) > 3) return false;
    /* reloj parado (falta, tiempo muerto…): la jugada es el principio de la parada */
    var r2 = await leerReloj(v, t + 1.5, box);
    if (r2 != null && Math.abs(r2 - r) <= 0.7) { for (i = 0; i < 8; i++) { var r3 = await leerReloj(v, t - 2, box); if (r3 != null && Math.abs(r3 - r) <= 0.7) t -= 2; else break; } }
    c.tf = Math.max(0, t); return true;
  }


  /* ---------- ventana para marcar dónde está el reloj ---------- */
  function pedirCaja() {
    var vid = S.q("#cxVid video"); if (!vid || !vid.videoWidth) { av("Primero carga el vídeo"); return; }
    var m = document.createElement("div"); m.style.cssText = "position:absolute;inset:0;z-index:5;background:rgba(0,0,0,.88);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;padding:14px;overflow:auto";
    m.innerHTML = "<div style='max-width:900px;width:100%'><b>Dibuja un recuadro alrededor del reloj del partido</b><div class='gr'>Pon antes el vídeo en un momento donde se vea el marcador. Arrastra con el dedo o el ratón.</div></div><div style='position:relative;max-width:900px;width:100%'><canvas id='cxCv' style='width:100%;border-radius:8px;touch-action:none;cursor:crosshair'></canvas></div><div class='fi' style='max-width:900px;width:100%'><span class='gr'>El vídeo empieza en el cuarto</span><select id='cxQ0' style='flex:0'><option>1</option><option>2</option><option>3</option><option>4</option></select><button id='cxLee' class='n'>Leer el vídeo entero</button><button id='cxNo'>Cancelar</button></div><div class='gr' id='cxPr' style='max-width:900px;width:100%'></div>";
    S.cap.appendChild(m);
    var cv = m.querySelector("#cxCv"); cv.width = vid.videoWidth; cv.height = vid.videoHeight; var cx = cv.getContext("2d"); cx.drawImage(vid, 0, 0);
    var box = S.box, ini = null; m.querySelector("#cxQ0").value = String(S.q0 || 1);
    function pinta() { cx.drawImage(vid, 0, 0); if (box) { cx.lineWidth = Math.max(3, cv.width / 300); cx.strokeStyle = "#f26a21"; cx.strokeRect(box.x * cv.width, box.y * cv.height, box.w * cv.width, box.h * cv.height); } }
    pinta();
    function pos(e) { var r = cv.getBoundingClientRect(); return { x: Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), y: Math.min(1, Math.max(0, (e.clientY - r.top) / r.height)) }; }
    cv.onpointerdown = function (e) { ini = pos(e); cv.setPointerCapture(e.pointerId); };
    cv.onpointermove = function (e) { if (!ini) return; var p = pos(e); box = { x: Math.min(ini.x, p.x), y: Math.min(ini.y, p.y), w: Math.abs(p.x - ini.x), h: Math.abs(p.y - ini.y) }; pinta(); };
    cv.onpointerup = function () { ini = null; };
    m.querySelector("#cxNo").onclick = function () { m.remove(); };
    m.querySelector("#cxLee").onclick = async function () {
      if (!box || box.w < 0.01 || box.h < 0.01) { av("Dibuja primero el recuadro del reloj"); return; }
      S.box = box; lsSet("sf_cortes_box", box); S.q0 = +m.querySelector("#cxQ0").value; this.disabled = true;
      var pr = m.querySelector("#cxPr");
      try {
        pr.textContent = "Preparando el lector (la primera vez baja un poco de internet)…"; await ocrWorker();
        var B = await leerTodo(box, S.q0, function (p, n) { pr.textContent = "Leyendo el reloj… " + p + " % · " + n + " lecturas"; });
        if (B.length < 3) { pr.textContent = "No he podido leer el reloj. Prueba a dibujar el recuadro un poco más grande y solo sobre los números."; this.disabled = false; return; }
        S.anchors = B; S.auto = B.length; S.clips.forEach(function (c) { delete c.tf; }); recalcula(); m.remove(); pintaPanel(); av("✓ Sincronizado: " + B.length + " puntos");
      } catch (x) { pr.textContent = "No se pudo: " + (x && x.message || x); this.disabled = false; }
    };
  }

  /* ---------- reproducción de cortes ---------- */
  function reproducir(i, seguir) {
    if (!S.pl) { av("Primero carga el vídeo"); return; }
    var c = S.clips[i]; if (!c) return;
    S.act = i; S.seguir = !!seguir; S.pl.ir(c.ini); S.pl.play(); pintaLista();
    var el = S.q('[data-i="' + i + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }
  function bucle() {
    clearInterval(S.iv);
    S.iv = setInterval(function () {
      if (!S.pl) return; var c = S.clips[S.act]; S.tAct = S.pl.t();
      var rel = S.q("#cxT"); if (rel) rel.textContent = fmt(S.tAct);
      if (!c || S.act < 0) return;
      if (S.tAct >= c.fin) { if (S.seguir && S.act < S.clips.length - 1) reproducir(S.act + 1, true); else { S.pl.pause(); S.act = -1; S.seguir = false; pintaLista(); } }
    }, 250);
  }

  /* ---------- pantalla ---------- */
  var CSS = "#capaCortes{position:fixed;inset:0;z-index:10045;background:#0b0f14;color:#e6ebf1;display:flex;flex-direction:column;font:14px Inter,system-ui,sans-serif}" +
    "#capaCortes *{box-sizing:border-box}#capaCortes .cxc{display:flex;align-items:center;gap:10px;padding:10px 14px;border-bottom:1px solid #2c3744;background:#121a23}#capaCortes .cxc h2{margin:0;font-size:17px;flex:1}" +
    "#capaCortes .cxm{flex:1;min-height:0;display:grid;grid-template-columns:minmax(0,1.25fr) minmax(320px,1fr)}#capaCortes .cxi{padding:12px;overflow:auto;display:flex;flex-direction:column;gap:10px}#capaCortes .cxd{border-left:1px solid #2c3744;overflow:auto;padding:12px;background:#10161d}" +
    "#capaCortes #cxVid{aspect-ratio:16/9;background:#000;border-radius:10px;overflow:hidden;display:flex;align-items:center;justify-content:center;color:#8794a3;text-align:center;padding:10px;width:100%}#capaCortes #cxVid iframe{width:100%;height:100%;border:0}" +
    "#capaCortes button{font:inherit;cursor:pointer;border:1px solid #34414f;background:#1b2530;color:#e6ebf1;border-radius:8px;padding:7px 11px;font-weight:600}#capaCortes button:hover{background:#243243}#capaCortes button.n{background:#f26a21;border-color:#f26a21;color:#fff}#capaCortes button.on{background:#f26a21;border-color:#f26a21;color:#fff}#capaCortes button.p{padding:3px 8px;font-size:12px}" +
    "#capaCortes input,#capaCortes select{font:inherit;background:#0b0f14;color:#e6ebf1;border:1px solid #34414f;border-radius:8px;padding:7px 9px;min-width:0}#capaCortes .fi{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:6px 0}#capaCortes .fi>input,#capaCortes .fi>select{flex:1;min-width:130px}" +
    "#capaCortes h4{margin:14px 0 4px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#f59a63}#capaCortes .gr{color:#8794a3;font-size:12px}" +
    "#capaCortes .cl{display:flex;flex-direction:column;gap:5px;margin-top:8px}#capaCortes .cr{display:flex;align-items:center;gap:8px;background:#19222c;border:1px solid #2c3744;border-radius:9px;padding:7px 9px}#capaCortes .cr.act{border-color:#f26a21;background:#2a1d14}#capaCortes .cr .tx{flex:1;min-width:0;cursor:pointer}#capaCortes .cr b{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    "#capaCortes .eti{display:inline-block;background:#f26a21;color:#fff;border-radius:99px;padding:1px 8px;font-size:11px;font-weight:700;margin-right:5px}#capaCortes .tb{display:flex;gap:6px;flex-wrap:wrap}#capaCortes .gal{background:#19222c;border:1px solid #2c3744;border-radius:10px;padding:10px;margin-bottom:8px}" +
    "@media(max-width:860px){#capaCortes .cxm{grid-template-columns:1fr;grid-template-rows:auto 1fr;overflow:auto;display:block}#capaCortes .cxd{border-left:0;border-top:1px solid #2c3744;overflow:visible}#capaCortes .cxi{overflow:visible}}";

  function botonesRapidos() { return lsGet(CLAVE_BTN, ["Fondo", "Banda"]); }

  function abrir() {
    if (document.getElementById("capaCortes")) return;
    var cap = document.createElement("div"); cap.id = "capaCortes";
    cap.innerHTML = "<style>" + CSS + "</style>" +
      '<div class="cxc"><h2>✂ Cortes del partido</h2><button id="cxTabC" class="on">Crear</button><button id="cxTabG">📚 Galería</button><button id="cxX">Cerrar ✕</button></div>' +
      '<div class="cxm"><div class="cxi"><div id="cxVid">Elige un partido y carga su vídeo (enlace o archivo) en el panel de la derecha ›</div>' +
      '<div class="tb"><span class="gr" style="align-self:center">Tiempo: <b id="cxT">0:00</b></span><button data-v="0.5">0.5×</button><button data-v="1">1×</button><button data-v="1.5">1.5×</button><button data-v="2">2×</button><button id="cxMenos">◀ 5 s</button><button id="cxMas">5 s ▶</button><button id="cxPP">⏯</button></div>' +
      '<div><div class="gr">Botones rápidos mientras ves el partido (guardan un corte en ese momento):</div><div class="tb" id="cxRap" style="margin-top:6px"></div></div>' +
      '</div><div class="cxd" id="cxPanel"></div></div>';
    document.body.appendChild(cap);
    S = { cap: cap, q: function (s) { return cap.querySelector(s); }, ops: [], op: null, fuente: null, anchors: [], clips: [], padA: 10, padB: 6, chips: { pts: true }, eq: "", jug: "", act: -1, seguir: false, pl: null, tab: "crear", nombre: "", setId: "", box: lsGet("sf_cortes_box", null), afinar: true, q0: 1 };
    S.q("#cxX").onclick = cerrar;
    S.q("#cxTabC").onclick = function () { S.tab = "crear"; pintaPanel(); }; S.q("#cxTabG").onclick = function () { S.tab = "gal"; pintaPanel(); };
    cap.querySelectorAll("[data-v]").forEach(function (b) { b.onclick = function () { if (S.pl) S.pl.vel(+b.dataset.v); }; });
    S.q("#cxMenos").onclick = function () { if (S.pl) S.pl.ir(S.pl.t() - 5); }; S.q("#cxMas").onclick = function () { if (S.pl) S.pl.ir(S.pl.t() + 5); };
    var pausado = false; S.q("#cxPP").onclick = function () { if (!S.pl) return; pausado = !pausado; if (pausado) S.pl.pause(); else S.pl.play(); };
    pintaRapidos(); pintaPanel(); bucle();
    partidosOpciones().then(function (o) { S.ops = o; pintaPanel(); });
  }
  function cerrar() { if (S) { clearInterval(S.iv); try { if (S.pl) S.pl.pause(); } catch (x) { /* nada */ } if (S.obj) URL.revokeObjectURL(S.obj); S.vOCR = null; S.cap.remove(); S = null; } }

  function pintaRapidos() {
    var box = S.q("#cxRap"), L = botonesRapidos();
    box.innerHTML = L.map(function (n, i) { return '<button data-r="' + i + '" class="n">' + e(n) + "</button>"; }).join("") + '<button id="cxNuevoR">＋ sistema</button><button id="cxQuitaR" class="p">✎</button>';
    box.querySelectorAll("[data-r]").forEach(function (b) { b.onclick = function () { rapido(L[+b.dataset.r]); }; });
    S.q("#cxNuevoR").onclick = function () { var n = (prompt("Nombre del botón (por ejemplo: Sistema 1, Presión, Zona 2-3)") || "").trim(); if (!n) return; L.push(n); lsSet(CLAVE_BTN, L); pintaRapidos(); };
    S.q("#cxQuitaR").onclick = function () { var n = (prompt("Escribe el nombre exacto del botón que quieres quitar:\n" + L.join(", ")) || "").trim(); var i = L.indexOf(n); if (i >= 0) { L.splice(i, 1); lsSet(CLAVE_BTN, L); pintaRapidos(); } };
  }
  function rapido(etq) {
    if (!S.pl) { av("Primero carga el vídeo"); return; }
    var t = S.pl.t(); S.clips.push({ man: true, etq: etq, ini: Math.max(0, t - 8), fin: t + 6, jug: "", eq: "", acc: "", q: 0, rel: "" });
    S.clips.sort(function (a, b) { return a.ini - b.ini; }); av("✓ " + etq + " guardado en " + fmt(t)); pintaLista();
  }

  function pintaPanel() {
    var P = S.q("#cxPanel"); S.q("#cxTabC").classList.toggle("on", S.tab === "crear"); S.q("#cxTabG").classList.toggle("on", S.tab === "gal");
    if (S.tab === "gal") { galeria(P); return; }
    var h = "";
    h += "<h4>1 · Partido</h4><select id='cxPar' style='width:100%'><option value=''>— elige el partido —</option>" + S.ops.map(function (o) { return "<option value='" + e(o.k) + "'" + (S.op && S.op.k === o.k ? " selected" : "") + ">" + e(o.txt) + "</option>"; }).join("") + "</select>";
    h += "<h4>2 · Vídeo</h4><div class='fi'><input id='cxUrl' placeholder='Enlace de YouTube / Vimeo / mp4' value='" + e(S.fuente && S.fuente.url && S.fuente.tipo !== "archivo" ? S.fuente.url : "") + "'><button id='cxCargaU'>Cargar</button></div><div class='fi'><button id='cxArch'>📁 Archivo de este aparato</button><input type='file' id='cxFile' accept='video/*' hidden><span class='gr'>" + (S.fuente && S.fuente.tipo === "archivo" ? e(S.fuente.nombre) : "") + "</span></div>";
    h += "<h4>3 · Sincronía (para que acierte el momento)</h4><div class='gr'>Pon el vídeo donde empieza cada cuarto y pulsa su botón. Con uno ya vale; con los cuatro es más exacto.</div><div class='tb' style='margin-top:6px'>";
    [1, 2, 3, 4].forEach(function (q) { var a = S.anchors.find(function (x) { return x.seg === (q - 1) * 600 && x.q; }); h += "<button data-q='" + q + "'" + (a ? " class='on'" : "") + ">Q" + q + (a ? " · " + fmt(a.t) : " aquí") + "</button>"; });
    h += "<button id='cxLimpia' class='p'>Borrar marcas</button></div>";
    if (S.fuente && S.fuente.tipo === "archivo") h += "<div class='fi' style='margin-top:8px'><button id='cxAuto' class='n'>🕒 Sincronizar solo (lee el reloj del vídeo)</button><label class='gr'><input type='checkbox' id='cxAf'" + (S.afinar ? " checked" : "") + " style='min-width:0'> Afinar cada corte</label></div><div class='gr' id='cxAutoMsg'>" + (S.auto ? "✓ Sincronizado con " + S.auto + " lecturas del reloj." : "Solo con vídeo de archivo (no con enlace de YouTube).") + "</div>";
    var accs = S.op ? (S.accs || []) : [], eqs = [], jugs = [];
    accs.forEach(function (a) { if (a.eq && eqs.indexOf(a.eq) < 0) eqs.push(a.eq); });
    accs.forEach(function (a) { if (a.jug && (!S.eq || a.eq === S.eq) && jugs.indexOf(a.jug) < 0) jugs.push(a.jug); }); jugs.sort(function (a, b) { return a.localeCompare(b, "es"); });
    h += "<h4>4 · Qué quieres ver</h4>";
    if (S.op && !accs.length) h += "<div class='gr'>No hay jugada a jugada de este partido (aún no está en la hoja «Acciones_Partido»). Puedes usar los botones rápidos igualmente.</div>";
    h += "<div class='fi'><select id='cxEq'><option value=''>Los dos equipos</option>" + eqs.map(function (q) { return "<option" + (S.eq === q ? " selected" : "") + ">" + e(q) + "</option>"; }).join("") + "</select><select id='cxJug'><option value=''>Todas las jugadoras</option>" + jugs.map(function (q) { return "<option" + (S.jug === q ? " selected" : "") + ">" + e(q) + "</option>"; }).join("") + "</select></div>";
    h += "<div class='tb'>" + CHIPS.map(function (c) { return "<button data-c='" + c[0] + "'" + (S.chips[c[0]] ? " class='on'" : "") + ">" + c[1] + "</button>"; }).join("") + "</div>";
    h += "<div class='fi'><span class='gr'>Segundos antes</span><input id='cxPA' type='number' min='0' max='60' value='" + S.padA + "' style='max-width:70px;flex:0'><span class='gr'>y después</span><input id='cxPB' type='number' min='0' max='60' value='" + S.padB + "' style='max-width:70px;flex:0'><button id='cxGen' class='n'>Generar cortes</button></div>";
    h += "<h4>Cortes (<span id='cxN'>" + S.clips.length + "</span>)</h4><div class='tb'><button id='cxTodos'>▶ Reproducir todos</button><button id='cxGuarda' class='n'>💾 Guardar en la galería</button><button id='cxVacia' class='p'>Vaciar</button></div><div class='cl' id='cxLista'></div>";
    P.innerHTML = h; ata(P); pintaLista();
  }

  function ata(P) {
    var q = function (s) { return P.querySelector(s); };
    q("#cxPar").onchange = async function () {
      var o = S.ops.find(function (x) { return x.k === this.value; }, this); S.op = o || null; S.eq = ""; S.jug = ""; S.accs = [];
      if (S.op) { try { await cargarAcciones(); S.accs = accionesDe(S.op); } catch (x) { av("No se pudo leer la hoja de acciones"); } }
      pintaPanel();
    };
    q("#cxCargaU").onclick = function () { var f = leerEnlace(q("#cxUrl").value); if (!f) { av("Pega un enlace válido"); return; } S.fuente = f; montarPlayer(f); pintaPanel(); };
    q("#cxArch").onclick = function () { q("#cxFile").click(); };
    q("#cxFile").onchange = function () { var f = this.files[0]; if (!f) return; if (S.obj) URL.revokeObjectURL(S.obj); S.obj = URL.createObjectURL(f); S.fuente = { tipo: "archivo", nombre: f.name }; montarPlayer(S.fuente, S.obj); pintaPanel(); };
    P.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () {
      if (!S.pl) { av("Primero carga el vídeo"); return; } var n = +b.dataset.q, seg = (n - 1) * 600;
      S.anchors = S.anchors.filter(function (a) { return a.seg !== seg; }); S.anchors.push({ seg: seg, t: S.pl.t(), q: n }); recalcula(); pintaPanel(); av("Marcado el inicio de Q" + n);
    }; });
    q("#cxLimpia").onclick = function () { S.anchors = []; S.auto = 0; S.clips.forEach(function (c) { delete c.tf; }); recalcula(); pintaPanel(); };
    if (q("#cxAuto")) { q("#cxAuto").onclick = pedirCaja; q("#cxAf").onchange = function () { S.afinar = this.checked; }; }
    q("#cxEq").onchange = function () { S.eq = this.value; S.jug = ""; pintaPanel(); };
    q("#cxJug").onchange = function () { S.jug = this.value; };
    P.querySelectorAll("[data-c]").forEach(function (b) { b.onclick = function () { S.chips[b.dataset.c] = !S.chips[b.dataset.c]; b.classList.toggle("on"); }; });
    q("#cxGen").onclick = function () {
      S.padA = Math.max(0, +q("#cxPA").value || 0); S.padB = Math.max(0, +q("#cxPB").value || 0);
      if (!S.op || !S.accs.length) { av("Elige un partido con jugada a jugada"); return; }
      var fs = CHIPS.filter(function (c) { return S.chips[c[0]]; }).map(function (c) { return c[2]; });
      if (!fs.length) { av("Marca al menos un tipo de jugada"); return; }
      var man = S.clips.filter(function (c) { return c.man; });
      var nuevos = S.accs.filter(function (a) { return (!S.eq || a.eq === S.eq) && (!S.jug || a.jug === S.jug) && fs.some(function (f) { return f(a); }); }).map(function (a) { return { seg: a.seg, q: a.q, rel: a.rel, jug: a.jug, eq: a.eq, acc: a.acc, pts: a.pts, aj: 0 }; });
      nuevos.forEach(calcular); S.clips = man.concat(nuevos).sort(function (a, b) { return a.ini - b.ini; }); S.act = -1; pintaLista();
      if (S.afinar && S.box && S.obj && S.fuente && S.fuente.tipo === "archivo" && nuevos.length <= 150) {
        var gb = q("#cxGen"), tot = nuevos.length, hechos = 0, bien = 0; gb.disabled = true;
        (async function () {
          try { for (var i = 0; i < nuevos.length; i++) { gb.textContent = "Afinando " + (i + 1) + "/" + tot + "…"; if (await afinar(nuevos[i], S.box)) { bien++; calcular(nuevos[i]); } hechos++; if (!S) return; }
            S.clips.sort(function (a, b) { return a.ini - b.ini; }); pintaLista(); av(bien + " de " + tot + " cortes afinados con el reloj"); }
          catch (x) { av("No se pudo leer el reloj: " + (x && x.message || x)); }
          finally { if (S) { gb.disabled = false; gb.textContent = "Generar cortes"; } }
        })();
      } else av(nuevos.length + " cortes");
    };
    q("#cxTodos").onclick = function () { if (S.clips.length) reproducir(0, true); };
    q("#cxVacia").onclick = function () { if (S.clips.length && confirm("¿Quitar todos los cortes de la lista?")) { S.clips = []; pintaLista(); } };
    q("#cxGuarda").onclick = guardar;
  }
  function recalcula() { S.clips.forEach(calcular); S.clips.sort(function (a, b) { return a.ini - b.ini; }); pintaLista(); }

  function pintaLista() {
    var L = S.q("#cxLista"); if (!L) return; var n = S.q("#cxN"); if (n) n.textContent = S.clips.length;
    L.innerHTML = S.clips.map(function (c, i) {
      var tit = c.etq ? '<span class="eti">' + e(c.etq) + "</span>" + (c.jug ? e(c.jug) : "") : e(c.jug || "—") + " · " + e(c.acc);
      var sub = (c.q ? "Q" + c.q + " " + e(c.rel) + " · " : "") + (c.eq ? e(c.eq) + " · " : "") + "vídeo " + fmt(c.ini) + "–" + fmt(c.fin);
      return '<div class="cr' + (i === S.act ? " act" : "") + '" data-i="' + i + '"><div class="tx" data-p="' + i + '"><b>' + tit + '</b><span class="gr">' + sub + '</span></div><button class="p" data-a="' + i + ':-2">◀</button><button class="p" data-a="' + i + ':2">▶</button>' + (c.seg != null && !c.etq ? '<button class="p" data-s="' + i + '" title="Sincronizar: el vídeo está justo en esta jugada">📍</button>' : "") + '<button class="p" data-d="' + i + '">✕</button></div>';
    }).join("") || '<div class="gr">Todavía no hay cortes. Elige jugadora y jugadas y pulsa «Generar cortes», o usa los botones rápidos.</div>';
    L.querySelectorAll("[data-p]").forEach(function (b) { b.onclick = function () { reproducir(+b.dataset.p, false); }; });
    L.querySelectorAll("[data-a]").forEach(function (b) { b.onclick = function () { var p = b.dataset.a.split(":"), c = S.clips[+p[0]], d = +p[1]; c.aj = (c.aj || 0) + d; c.ini = Math.max(0, c.ini + d); c.fin += d; pintaLista(); reproducir(+p[0], false); }; });
    L.querySelectorAll("[data-d]").forEach(function (b) { b.onclick = function () { S.clips.splice(+b.dataset.d, 1); S.act = -1; pintaLista(); }; });
    L.querySelectorAll("[data-s]").forEach(function (b) { b.onclick = function () { /* el vídeo está en el momento exacto de esta jugada: nueva marca de sincronía */
      if (!S.pl) return; var c = S.clips[+b.dataset.s]; S.anchors = S.anchors.filter(function (a) { return Math.abs(a.seg - c.seg) > 20 || a.q; }); S.anchors.push({ seg: c.seg, t: S.pl.t() }); c.aj = 0;
      S.clips.forEach(function (x) { x.aj = 0; delete x.tf; }); recalcula(); av("Sincronizado con esta jugada"); }; });
  }

  async function guardar() {
    if (!S.clips.length) { av("No hay cortes que guardar"); return; }
    var nom = prompt("Nombre para este conjunto de cortes:", S.nombre || (S.op ? S.op.local + " - " + S.op.visitante + (S.jug ? " · " + S.jug : "") : "Cortes")); if (!nom) return;
    S.nombre = nom; var L = leer(), id = S.setId || "c" + Date.now().toString(36);
    var set = { id: id, nombre: nom, fecha: new Date().toISOString().slice(0, 10), partido: S.op ? { k: S.op.k, txt: S.op.txt } : null, fuente: S.fuente ? { tipo: S.fuente.tipo, id: S.fuente.id || "", url: S.fuente.tipo === "archivo" ? "" : (S.fuente.url || ""), nombre: S.fuente.nombre || "" } : null, anchors: S.anchors, box: S.box, padA: S.padA, padB: S.padB, clips: S.clips };
    var i = L.findIndex(function (x) { return x.id === id; }); if (i >= 0) L[i] = set; else L.unshift(set);
    S.setId = id; if (await escribir(L)) av("✓ Guardado en la galería"); else av("No se pudo guardar");
  }

  function galeria(P) {
    var L = leer();
    P.innerHTML = "<h4>Mi galería de cortes</h4>" + (L.length ? L.map(function (s) { return "<div class='gal'><b>" + e(s.nombre) + "</b><div class='gr'>" + e(s.partido ? s.partido.txt : "") + " · " + (s.clips || []).length + " cortes · " + e(s.fecha || "") + (s.fuente && s.fuente.tipo === "archivo" ? " · archivo: " + e(s.fuente.nombre) : "") + "</div><div class='tb' style='margin-top:6px'><button data-o='" + e(s.id) + "' class='n'>Abrir</button><button data-x='" + e(s.id) + "' class='p'>Borrar</button></div></div>"; }).join("") : "<div class='gr'>Aún no has guardado nada. En «Crear», genera cortes y pulsa «Guardar en la galería».</div>");
    P.querySelectorAll("[data-o]").forEach(function (b) { b.onclick = function () { abrirSet(L.find(function (x) { return x.id === b.dataset.o; })); }; });
    P.querySelectorAll("[data-x]").forEach(function (b) { b.onclick = async function () { if (!confirm("¿Borrar este conjunto de cortes?")) return; var N = leer().filter(function (x) { return x.id !== b.dataset.x; }); if (await escribir(N)) galeria(P); }; });
  }
  async function abrirSet(s) {
    if (!s) return;
    S.tab = "crear"; S.setId = s.id; S.nombre = s.nombre; S.anchors = s.anchors || []; S.box = s.box || S.box; S.clips = s.clips || []; S.padA = s.padA || 10; S.padB = s.padB || 6; S.act = -1;
    S.op = s.partido ? (S.ops.find(function (o) { return o.k === s.partido.k; }) || null) : null; S.accs = []; S.fuente = s.fuente || null;
    if (S.op) { try { await cargarAcciones(); S.accs = accionesDe(S.op); } catch (x) { /* nada */ } }
    if (s.fuente && s.fuente.tipo !== "archivo") montarPlayer(s.fuente);
    else if (s.fuente) { S.q("#cxVid").innerHTML = "Este conjunto usa el archivo «" + e(s.fuente.nombre) + "». Selecciónalo otra vez (📁 Archivo) para verlo."; S.pl = null; }
    pintaPanel();
  }

  window.Cortes = { abrir: abrir };
})();
