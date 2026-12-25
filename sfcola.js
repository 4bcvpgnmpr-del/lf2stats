/* ScoutFlow · cambios sin conexión
   Lo que se crea o se cambia sin internet se guarda en el aparato (IndexedDB) y se sube solo cuando vuelve la red.
   Reglas para no perder nada ni pisar lo de otro aparato:
   - Lo nuevo se sube tal cual.
   - Si algo que editaste sin internet cambió mientras tanto en otro aparato, tu versión se sube como COPIA («(copia sin conexión)»).
   - Si borraste algo que alguien cambió en otro aparato, no se borra.
   - Ajustes y calendario (filas «_…» de archivos): se fusionan elemento a elemento; si chocan, gana lo que ya estaba en la nube.
   Lo usan entrenador.html y pizarra.html (editor y Modo partido). */
(function () {
  if (window.SFCOLA) return;
  var TABLAS = { jugadas: 1, playbooks: 1, ejercicios: 1, planes: 1, archivos: 1, carpetas: 1 };
  var CON_FECHA = { jugadas: 1, playbooks: 1, ejercicios: 1, planes: 1 };
  var ESCRIBE = { insert: 1, upsert: 1, update: 1, delete: 1 };
  var S = window.SFCOLA = { _cli: null, _orig: null, onCambio: null, onVaciada: null, version: 1 };

  /* ---------- utilidades ---------- */
  function email() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        var k = localStorage.key(i);
        if (/^sb-.*-auth-token$/.test(k)) {
          var o = JSON.parse(localStorage.getItem(k) || "null"), u = o && (o.user || (o.currentSession && o.currentSession.user));
          if (u && u.email) return String(u.email).toLowerCase();
        }
      }
    } catch (e) { /* nada */ }
    try { return String(localStorage.getItem("sf_ult_email") || "").toLowerCase(); } catch (e2) { return ""; }
  }
  var KC = function () { return "cola|" + email(); }, KS = function () { return "entrenador|" + email(); };
  var esRed = S.esRed = function (m) { return /failed to fetch|networkerror|load failed|network request failed|network connection|internet|abort|timeout|timed out|fetch failed|offline|err_/i.test(String(m && m.message || m || "")); };
  function estable(v) { if (v === null || typeof v !== "object") return JSON.stringify(v === undefined ? null : v); if (Array.isArray(v)) return "[" + v.map(estable).join(",") + "]"; return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + estable(v[k]); }).join(",") + "}"; }
  var igual = function (a, b) { return estable(a) === estable(b); };
  var clonar = function (x) { return x === undefined ? undefined : JSON.parse(JSON.stringify(x)); };
  var idDe = function (t, r) { return t === "carpetas" ? (r.tipo + "|" + r.nombre) : String(r.id); };
  var ms = function (s) { var n = Date.parse(s); return isNaN(n) ? 0 : n; };

  /* ---------- IndexedDB (la misma base que usan las dos páginas) ---------- */
  function db() {
    return S._p || (S._p = new Promise(function (ok, no) {
      try { var r = indexedDB.open("scoutflow-offline", 1); r.onupgradeneeded = function () { r.result.createObjectStore("kv"); }; r.onsuccess = function () { ok(r.result); }; r.onerror = function () { no(r.error); }; } catch (e) { no(e); }
    }));
  }
  /* leer-cambiar-escribir en una sola transacción: seguro aunque la pizarra y Entrenador escriban a la vez */
  function rmw(key, fn) {
    return db().then(function (d) {
      return new Promise(function (ok, no) {
        var t = d.transaction("kv", "readwrite"), s = t.objectStore("kv"), g = s.get(key), res;
        g.onsuccess = function () { try { res = fn(g.result); if (res !== undefined) s.put(res, key); } catch (e) { try { t.abort(); } catch (x) { /* nada */ } no(e); } };
        t.oncomplete = function () { ok(res); }; t.onerror = function () { no(t.error); };
      });
    });
  }
  function leer(key) { return db().then(function (d) { return new Promise(function (ok, no) { var q = d.transaction("kv").objectStore("kv").get(key); q.onsuccess = function () { ok(q.result); }; q.onerror = function () { no(q.error); }; }); }).catch(function () { return undefined; }); }
  S.leer = leer; S.email = email;

  /* ---------- copia local de las tablas (lo que se ve sin internet) ---------- */
  var coincide = function (r, f) { for (var i = 0; i < f.length; i++) if (String(r[f[i].c]) !== String(f[i].v)) return false; return true; };
  function aplicarSnap(t, accion) {
    /* accion: {k:'up', rows:[..]} o {k:'del', filtros:[..], ids:[..]} ; devuelve las filas que había antes */
    var antes = [], em = email(), claves = [];
    var cambiar = function (lista) {
      lista = (lista || []).slice();
      if (accion.k === "up") {
        accion.rows.forEach(function (r) { var i = -1, id = idDe(t, r); for (var n = 0; n < lista.length; n++) if (idDe(t, lista[n]) === id) { i = n; break; } if (i >= 0) lista[i] = Object.assign({}, lista[i], r); else lista.unshift(Object.assign({}, r)); });
      } else {
        lista = lista.filter(function (r) { return !(accion.filtros ? coincide(r, accion.filtros) : accion.ids.indexOf(idDe(t, r)) >= 0); });
      }
      return lista;
    };
    var p = rmw(KS(), function (snap) {
      if (!snap) return undefined;
      var lista = snap[t] || [];
      lista.forEach(function (r) { var id = idDe(t, r), tocada = accion.k === "up" ? accion.rows.some(function (x) { return idDe(t, x) === id; }) : (accion.filtros ? coincide(r, accion.filtros) : accion.ids.indexOf(id) >= 0); if (tocada) antes.push(clonar(r)); });
      snap[t] = cambiar(lista); return snap;
    });
    if (t === "jugadas") {
      /* el Modo partido guarda su propia copia de las jugadas */
      p = p.then(function () { return Promise.all(["partido_jugadas", "partido_jugadas@" + em].map(function (k) { return rmw(k, function (l) { if (l === undefined && accion.k !== "up") return undefined; return cambiar(l || []); }); })); });
    }
    return p.then(function () { return antes; });
  }
  /* para consultar lo que hay: tabla a partir de la copia (la usan el editor y el Modo partido) */
  S.filas = function (t) { return leer(KS()).then(function (s) { return s && s[t] ? s[t] : null; }); };
  S.perfil = function () { return leer(KS()).then(function (s) { return s ? s.perfil || null : null; }); };

  /* ---------- la cola ---------- */
  var enviando = false;
  function aviso() { try { S.contar().then(function (n) { if (S.onCambio) S.onCambio(n); pildora(n); try { if (S._bc) S._bc.postMessage("c"); } catch (e) { /* nada */ } }); } catch (e) { /* nada */ } }
  S.pendientes = function () { return leer(KC()).then(function (c) { return c || []; }); };
  S.contar = function () { return S.pendientes().then(function (c) { return c.length; }); };

  function meter(entrada) {
    return rmw(KC(), function (c) {
      c = c || []; var k = entrada.t + "|" + (entrada.id || ""), i = -1;
      if (entrada.id) for (var n = 0; n < c.length; n++) if (c[n].t + "|" + (c[n].id || "") === k) { i = n; break; }
      if (entrada.k === "up") {
        if (i >= 0) { entrada.base = c[i].base; c[i] = Object.assign({}, entrada, { n: c[i].n }); } else c.push(entrada);
      } else if (entrada.k === "del") {
        if (i >= 0) { if (c[i].k === "up" && c[i].base === null) c.splice(i, 1); else { entrada.base = c[i].base; c[i] = Object.assign({}, entrada, { n: c[i].n }); } }
        else c.push(entrada);
      } else c.push(entrada);
      return c;
    });
  }
  var nn = 0; var nuevoN = function () { return Date.now() + "." + (nn++) + Math.random().toString(36).slice(2, 5); };
  var baseDe = function (t, r) { if (!r) return null; if (CON_FECHA[t]) return r.actualizada || null; if (t === "archivos" && String(r.id).charAt(0) === "_") return typeof r.nombre === "string" ? r.nombre : null; return null; };

  function filtrosDe(log) {
    var f = [];
    for (var i = 1; i < log.length; i++) {
      var m = log[i][0], a = log[i][1];
      if (m === "eq") f.push({ c: a[0], v: a[1] });
      else if (m === "match") Object.keys(a[0] || {}).forEach(function (c) { f.push({ c: c, v: a[0][c] }); });
      else if (m === "select" || m === "single" || m === "maybeSingle" || m === "abortSignal" || m === "limit" || m === "order") { /* no cambian lo que se escribe */ }
      else return null;   /* un filtro que no sabemos repetir sin internet */
    }
    return f;
  }

  function encolar(t, log) {
    var metodo = log[0][0], args = log[0][1], ts = new Date().toISOString(), ok = { data: null, error: null, status: 201, statusText: "Created", count: null };
    if (metodo === "insert" || metodo === "upsert") {
      var rows = [].concat(args[0] || []).map(clonar);
      if (!rows.length) return Promise.resolve(ok);
      return aplicarSnap(t, { k: "up", rows: rows }).then(function (antes) {
        var previo = {}; antes.forEach(function (r) { previo[idDe(t, r)] = r; });
        return Promise.all(rows.map(function (r) { return meter({ n: nuevoN(), k: "up", t: t, id: idDe(t, r), row: r, base: baseDe(t, previo[idDe(t, r)]), ts: ts }); }));
      }).then(function () { aviso(); return ok; });
    }
    var filtros = filtrosDe(log);
    if (!filtros || !filtros.length) return Promise.resolve({ data: null, error: { message: "Failed to fetch (sin conexión)" } });
    if (metodo === "update") {
      var patch = clonar(args[0] || {});
      return leer(KS()).then(function (snap) {
        var lista = (snap && snap[t]) || [], hay = lista.filter(function (r) { return coincide(r, filtros); });
        if (!hay.length) return meter({ n: nuevoN(), k: "raw", t: t, patch: patch, filtros: filtros, ts: ts });
        var rows = hay.map(function (r) { return Object.assign({}, clonar(r), patch); });
        return aplicarSnap(t, { k: "up", rows: rows }).then(function () {
          return Promise.all(rows.map(function (r, i) { return meter({ n: nuevoN(), k: "up", t: t, id: idDe(t, r), row: r, base: baseDe(t, hay[i]), ts: ts }); }));
        });
      }).then(function () { aviso(); return ok; });
    }
    if (metodo === "delete") {
      return aplicarSnap(t, { k: "del", filtros: filtros }).then(function (antes) {
        if (!antes.length) return meter({ n: nuevoN(), k: "rawdel", t: t, filtros: filtros, ts: ts });
        return Promise.all(antes.map(function (r) { return meter({ n: nuevoN(), k: "del", t: t, id: idDe(t, r), filtros: t === "carpetas" ? filtros : null, base: baseDe(t, r), ts: ts }); }));
      }).then(function () { aviso(); return ok; });
    }
    return Promise.resolve({ data: null, error: { message: "Failed to fetch (sin conexión)" } });
  }

  /* lo que se guarda bien con internet también se anota en la copia local, para que sin internet se vea al día */
  function localSolo(t, log) {
    try {
      var m = log[0][0], a = log[0][1];
      if (m === "insert" || m === "upsert") return aplicarSnap(t, { k: "up", rows: [].concat(a[0] || []).map(clonar) });
      var f = filtrosDe(log); if (!f || !f.length) return Promise.resolve();
      if (m === "delete") return aplicarSnap(t, { k: "del", filtros: f });
      if (m === "update") return leer(KS()).then(function (s) {
        var rows = ((s && s[t]) || []).filter(function (r) { return coincide(r, f); }).map(function (r) { return Object.assign({}, clonar(r), clonar(a[0] || {})); });
        return rows.length ? aplicarSnap(t, { k: "up", rows: rows }) : undefined;
      });
    } catch (e) { /* nada */ }
    return Promise.resolve();
  }

  /* ---------- el «envoltorio» que se pone al cliente de Supabase ---------- */
  function envolver(real, t, log) {
    return new Proxy(real, {
      get: function (obj, p) {
        if (p === "then") {
          if (typeof obj.then !== "function") return undefined;
          if (!log.length || !ESCRIBE[log[0][0]]) return obj.then.bind(obj);
          return function (ok, ko) { return escribir(obj, t, log).then(ok, ko); };
        }
        var v = obj[p]; if (typeof v !== "function") return v;
        return function () {
          var a = Array.prototype.slice.call(arguments), r = v.apply(obj, a);
          return (r && typeof r === "object") ? envolver(r, t, log.concat([[p, a]])) : r;
        };
      }
    });
  }
  function escribir(obj, t, log) {
    var sinRed = (typeof navigator !== "undefined" && navigator.onLine === false) || S.forzarCola;
    return S.contar().then(function (pend) {
      if (sinRed || pend > 0) { var r0 = encolar(t, log); r0.then(function () { programar(2500); }); return r0; }
      var ac = typeof AbortController !== "undefined" ? new AbortController() : null, tm = null;
      if (ac && typeof obj.abortSignal === "function") { obj.abortSignal(ac.signal); tm = setTimeout(function () { try { ac.abort(); } catch (e) { /* nada */ } }, 9000); }
      return Promise.resolve(obj).then(function (res) { return res; }, function (e) { return { data: null, error: { message: String(e && e.message || e) } }; }).then(function (res) {
        if (tm) clearTimeout(tm);
        if (res && res.error && esRed(res.error)) { var r1 = encolar(t, log); r1.then(function () { programar(8000); }); return r1; }
        if (res && !res.error) localSolo(t, log).catch(function () { /* nada */ });
        return res;
      });
    });
  }

  /* ---------- fusionar ajustes y calendario ---------- */
  var esObj = function (x) { return x && typeof x === "object" && !Array.isArray(x); };
  var conIds = function (a) { return Array.isArray(a) && a.every(function (x) { return esObj(x) && x.id !== undefined && x.id !== null; }); };
  function merge3(base, ours, remote, info) {
    if (igual(ours, base)) return remote;
    if (igual(remote, base)) return ours;
    if (igual(ours, remote)) return ours;
    if (esObj(ours) && esObj(remote) && (esObj(base) || base === undefined || base === null)) {
      var b = base || {}, out = {}, keys = {}; [b, ours, remote].forEach(function (o) { Object.keys(o).forEach(function (k) { keys[k] = 1; }); });
      Object.keys(keys).forEach(function (k) {
        var inO = k in ours, inR = k in remote, inB = k in b;
        if (inO && inR) out[k] = merge3(b[k], ours[k], remote[k], info);
        else if (inO && !inR) { if (inB && igual(ours[k], b[k])) { /* borrado en la nube: se queda borrado */ } else out[k] = ours[k]; }
        else if (!inO && inR) { if (inB && igual(remote[k], b[k])) { /* lo borramos nosotros */ } else { out[k] = remote[k]; if (inB) info.conflictos++; } }
      });
      return out;
    }
    if ((conIds(ours) || ours.length === 0) && (conIds(remote) || remote.length === 0) && Array.isArray(ours) && Array.isArray(remote) && (Array.isArray(base) || base == null)) {
      var B = {}, O = {}, R = {}; (base || []).forEach(function (x) { B[x.id] = x; }); ours.forEach(function (x) { O[x.id] = x; }); remote.forEach(function (x) { R[x.id] = x; });
      var res = [];
      remote.forEach(function (x) {
        var id = x.id;
        if (id in B && !(id in O)) { if (igual(x, B[id])) return; info.conflictos++; res.push(x); return; }   /* lo borramos: se borra si nadie lo tocó */
        if (id in O && id in B && !igual(O[id], B[id])) { res.push(merge3(B[id], O[id], x, info)); return; }
        res.push(x);
      });
      ours.forEach(function (x) { if (!(x.id in R)) { if (x.id in B) { if (!igual(x, B[x.id])) res.push(x); } else res.push(x); } });   /* nuevo nuestro, o borrado en la nube pero editado aquí */
      return res;
    }
    info.conflictos++; return remote;   /* dos cambios distintos al mismo dato: gana lo que ya estaba en la nube */
  }
  S._merge3 = merge3;

  /* ---------- subir la cola ---------- */
  function vaciarBloqueado(resumen) {
    var orig = S._orig, cli = S._cli;
    if (!orig || !cli) return Promise.resolve(resumen);
    var seguir = function () {
      return S.pendientes().then(function (cola) {
        var e = cola[0]; if (!e) return resumen;
        return procesar(e, orig, resumen).then(function () {
          return rmw(KC(), function (c) { c = c || []; var i = c.findIndex(function (x) { return x.n === e.n; }); if (i >= 0) c.splice(i, 1); return c; });
        }, function (err) {
          if (esRed(err)) { resumen.red = true; return Promise.reject({ red: true }); }
          /* error que no es de red (por ejemplo, sin permiso): se aparta para no atascar la cola */
          resumen.fallos.push({ t: e.t, id: e.id || "", msg: String(err && err.message || err) });
          return rmw("colafallos|" + email(), function (f) { f = f || []; f.push(Object.assign({ error: String(err && err.message || err), cuando: new Date().toISOString() }, e)); return f; }).then(function () {
            return rmw(KC(), function (c) { c = c || []; var i = c.findIndex(function (x) { return x.n === e.n; }); if (i >= 0) c.splice(i, 1); return c; });
          });
        });
      }).then(function (r) { return r === resumen ? resumen : seguir(); });
    };
    return seguir().then(function (r) { return r; }, function (e) { if (e && e.red) return resumen; throw e; });
  }
  function chk(r) { if (r && r.error) { var e = new Error(r.error.message || "error"); e.code = r.error.code; throw e; } return r; }
  function procesar(e, orig, R) {
    var t = e.t;
    if (e.k === "raw") { var q = orig(t).update(e.patch); e.filtros.forEach(function (f) { q = q.eq(f.c, f.v); }); return q.then(chk).then(function () { R.subidos++; }); }
    if (e.k === "rawdel") { var q2 = orig(t).delete(); e.filtros.forEach(function (f) { q2 = q2.eq(f.c, f.v); }); return q2.then(chk).then(function () { R.subidos++; }); }
    if (e.k === "del") {
      if (CON_FECHA[t]) {
        return orig(t).select("id,actualizada").eq("id", e.id).limit(1).then(chk).then(function (r) {
          var rem = r.data && r.data[0]; if (!rem) return;
          if (e.base && ms(rem.actualizada) > ms(e.base)) { R.omitidos++; return; }   /* lo cambió otro aparato: no se borra */
          return orig(t).delete().eq("id", e.id).then(chk).then(function () { R.subidos++; });
        });
      }
      var q3 = orig(t).delete(); (e.filtros || [{ c: "id", v: e.id }]).forEach(function (f) { q3 = q3.eq(f.c, f.v); }); return q3.then(chk).then(function () { R.subidos++; });
    }
    /* e.k === "up" */
    var row = e.row;
    if (CON_FECHA[t]) {
      return orig(t).select("id,actualizada").eq("id", e.id).limit(1).then(chk).then(function (r) {
        var rem = r.data && r.data[0];
        if (!rem || (e.base && ms(rem.actualizada) <= ms(e.base))) return orig(t).upsert(row).then(chk).then(function () { R.subidos++; });
        /* otro aparato lo cambió mientras tanto: tu versión se guarda como copia */
        var c = Object.assign({}, clonar(row)), nid = String(e.id) + "-sc" + Math.random().toString(36).slice(2, 6);
        c.id = nid; if (c.nombre !== undefined) c.nombre = String(c.nombre || "") + " (copia sin conexión)";
        if (c.data && typeof c.data === "object" && c.data.nombre !== undefined) { c.data = clonar(c.data); c.data.nombre = c.nombre; c.data.id = nid; }
        return orig(t).upsert(c).then(chk).then(function () { R.copias++; });
      });
    }
    if (t === "archivos" && String(e.id).charAt(0) === "_") {
      return orig(t).select("id,nombre").eq("id", e.id).limit(1).then(chk).then(function (r) {
        var rem = r.data && r.data[0];
        if (!rem || rem.nombre === row.nombre || (e.base !== null && e.base !== undefined && rem.nombre === e.base)) return orig(t).upsert(row).then(chk).then(function () { R.subidos++; });
        var pj = function (s) { try { return JSON.parse(s); } catch (x) { return undefined; } };
        var B = e.base ? pj(e.base) : undefined, O = pj(row.nombre), M = pj(rem.nombre);
        if (O === undefined || M === undefined) { R.omitidos++; return; }
        var info = { conflictos: 0 }, fus = merge3(B, O, M, info);
        R.conflictos += info.conflictos;
        return orig(t).upsert(Object.assign({}, row, { nombre: JSON.stringify(fus) })).then(chk).then(function () { R.fusionados++; });
      });
    }
    return orig(t).upsert(row).then(chk).then(function () { R.subidos++; });
  }
  S.vaciar = function () {
    var R = { subidos: 0, copias: 0, omitidos: 0, fusionados: 0, conflictos: 0, fallos: [], red: false };
    if (enviando) return Promise.resolve(R);
    var correr = function () {
      enviando = true;
      return S.contar().then(function (n) {
        if (!n) return R;
        return vaciarBloqueado(R);
      }).then(function (r) { enviando = false; return r; }, function (e) { enviando = false; throw e; });
    };
    var p;
    if (navigator.locks && navigator.locks.request) p = navigator.locks.request("sfcola-vaciar", { ifAvailable: true }, function (lock) { return lock ? correr() : R; });
    else p = correr();
    return p.then(function (r) {
      aviso();
      if ((r.subidos || r.copias || r.fusionados || r.omitidos || r.fallos.length) && S.onVaciada) { try { S.onVaciada(r); } catch (e) { /* nada */ } }
      if (r.subidos || r.copias || r.fusionados || r.omitidos || r.fallos.length) mostrarResultado(r);
      return r;
    }).catch(function () { enviando = false; return R; });
  };

  /* ---------- cuándo se sube ---------- */
  var tmr = null;
  function programar(ms0) { clearTimeout(tmr); tmr = setTimeout(intentar, ms0 || 1500); }
  function intentar() {
    if (!S._cli) return;
    S.contar().then(function (n) {
      if (!n) return;
      if (navigator.onLine === false) return programar(20000);
      S.vaciar().then(function () { return S.contar(); }).then(function (m) { if (m) programar(20000); });
    });
  }
  S.intentar = intentar;
  /* ¿se puede leer de la nube sin que se pierdan los cambios pendientes? (si hay pendientes, primero se suben) */
  S.preparar = function () {
    return S.contar().then(function (n) { if (!n) return true; if (navigator.onLine === false) return false; return S.vaciar().then(function () { return S.contar(); }).then(function (m) { return m === 0; }); });
  };

  /* ---------- avisos en pantalla (solo en la ventana principal) ---------- */
  var elPil = null, tOk = null;
  function pildora(n, texto) {
    try {
      if (window.top !== window) return;
      if (!document.body) { document.addEventListener("DOMContentLoaded", function () { pildora(n, texto); }); return; }
      if (!elPil) {
        elPil = document.createElement("div"); elPil.id = "sfColaPil";
        elPil.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:2147483000;background:#fff4d6;border:1px solid #f0c24b;color:#7a5a00;border-radius:999px;padding:7px 14px;font:700 13px system-ui,sans-serif;box-shadow:0 2px 10px rgba(0,0,0,.18);display:none;cursor:pointer;max-width:90vw;";
        elPil.onclick = function () { if (navigator.onLine !== false) { elPil.textContent = "⏳ Subiendo…"; S.vaciar(); } };
        document.body.appendChild(elPil);
      }
      if (texto) { elPil.style.display = "block"; elPil.style.background = "#e6f6ea"; elPil.style.borderColor = "#7cc68f"; elPil.style.color = "#1f6b34"; elPil.textContent = texto; clearTimeout(tOk); tOk = setTimeout(function () { aviso(); }, 6000); return; }
      if (n > 0) { elPil.style.display = "block"; elPil.style.background = "#fff4d6"; elPil.style.borderColor = "#f0c24b"; elPil.style.color = "#7a5a00"; elPil.textContent = (navigator.onLine === false ? "📴 " : "⏳ ") + n + " cambio" + (n === 1 ? "" : "s") + " sin subir" + (navigator.onLine === false ? " · se subirán solos al volver internet" : ""); }
      else elPil.style.display = "none";
    } catch (e) { /* nada */ }
  }
  function mostrarResultado(r) {
    var partes = [];
    if (r.subidos + r.fusionados) partes.push("✓ Cambios sin conexión subidos");
    if (r.copias) partes.push(r.copias + " como copia (los cambió otro aparato)");
    if (r.omitidos) partes.push(r.omitidos + " sin aplicar (otro aparato lo había cambiado)");
    if (r.fallos.length) partes.push(r.fallos.length + " no se pudieron subir");
    if (partes.length) pildora(0, partes.join(" · "));
  }

  S.instalar = function (cli) {
    if (!cli || cli.__sfcola) return cli; cli.__sfcola = true;
    var orig = cli.from.bind(cli); S._orig = orig; S._cli = cli;
    cli.from = function (t) { return TABLAS[t] ? envolver(orig(t), t, []) : orig(t); };
    try { if (typeof BroadcastChannel !== "undefined") { S._bc = new BroadcastChannel("sfcola"); S._bc.onmessage = function () { S.contar().then(function (n) { if (S.onCambio) S.onCambio(n); pildora(n); }); }; } } catch (e) { /* nada */ }
    window.addEventListener("online", function () { programar(800); aviso(); });
    window.addEventListener("offline", function () { aviso(); });
    document.addEventListener("visibilitychange", function () { if (!document.hidden) programar(1200); });
    setInterval(intentar, 30000);
    setTimeout(function () { aviso(); intentar(); }, 1500);
    return cli;
  };
})();
