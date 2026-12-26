/* ScoutFlow · Worker de IA (Cloudflare). Guarda la clave secreta y solo atiende a tus cuentas.
   Variables que hay que crear en Cloudflare (Settings → Variables and Secrets):
     ANTHROPIC_KEY  (tipo Secret)  → tu clave de console.anthropic.com
     PERMITIDOS     (tipo Text)    → tu email (varios separados por comas)
     MODELO         (opcional)     → por defecto claude-sonnet-5-5
*/
const SUPABASE_URL = "https://tizmzblksovdqqnlxpli.supabase.co";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InRpem16Ymxrc292ZHFxbmx4cGxpIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTA5NDQxMjMsImV4cCI6MjEwNjUyMDEyM30.eXScUQYTkSxtnNb4TO-FJUsdKpnkTk5z-1QLPjxHAGo";   /* la misma «anon» que ya está en pizarra.html (SB.anon) */
const ORIGENES = ["https://scoutflow.es", "https://www.scoutflow.es"];

function cors(req) {
  const o = req.headers.get("Origin") || "";
  return { "Access-Control-Allow-Origin": ORIGENES.includes(o) ? o : ORIGENES[0], "Access-Control-Allow-Headers": "Authorization, Content-Type", "Access-Control-Allow-Methods": "GET, POST, OPTIONS", "Vary": "Origin" };
}
const json = (req, obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: Object.assign({ "Content-Type": "application/json" }, cors(req)) });

async function quienEs(req) {
  const a = req.headers.get("Authorization") || "";
  if (!/^Bearer .{20,}/.test(a)) return "";
  const r = await fetch(SUPABASE_URL + "/auth/v1/user", { headers: { apikey: SUPABASE_ANON, Authorization: a } });
  if (!r.ok) return "";
  const u = await r.json();
  return String(u.email || "").toLowerCase();
}

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors(req) });
    const url = new URL(req.url), email = await quienEs(req);
    const ok = !!email && String(env.PERMITIDOS || "").toLowerCase().split(",").map(s => s.trim()).filter(Boolean).includes(email);
    if (url.pathname === "/ok") return json(req, { ok });
    if (url.pathname === "/jugada" && req.method === "POST") {
      if (!ok) return json(req, { error: "Esta cuenta no tiene permiso" }, 403);
      let b; try { b = await req.json(); } catch (e) { return json(req, { error: "Petición no válida" }, 400); }
      const sistema = String(b.sistema || "").slice(0, 60000), usuario = String(b.usuario || "").slice(0, 3000);
      if (!usuario) return json(req, { error: "Falta el texto" }, 400);
      const r = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: { "content-type": "application/json", "x-api-key": env.ANTHROPIC_KEY, "anthropic-version": "2023-06-01" },
        body: JSON.stringify({ model: env.MODELO || "claude-sonnet-5-5", max_tokens: 6000, system: sistema, messages: [{ role: "user", content: usuario }] })
      });
      const d = await r.json().catch(() => ({}));
      if (!r.ok) return json(req, { error: (d.error && d.error.message) || ("La IA respondió " + r.status) }, 502);
      const texto = (d.content || []).filter(c => c.type === "text").map(c => c.text).join("");
      return json(req, { texto });
    }
    return json(req, { error: "No existe" }, 404);
  }
};
