// Supabase Edge Function "alertas_in" — recibe los mensajes de los chats de alertas de WhatsApp Web
// (los manda el script tools/whatsapp-alertas.user.js de Tampermonkey) y los deja en config 'al_inbox'.
// La app de GDC los levanta, los interpreta y los vigila en Arbitraje → 📲 Alertas.
// Seguridad: solo acepta pedidos con el token secreto ALERTAS_TOKEN (Supabase → Edge Functions → Secrets).
const SB = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const TOKEN = Deno.env.get("ALERTAS_TOKEN") || "";
const H = { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json" };
const CORS = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type" };
const MAX = 300;

async function getCfg(k: string) {
  const r = await fetch(`${SB}/rest/v1/config?key=eq.${encodeURIComponent(k)}&select=value`, { headers: H });
  const d = await r.json(); let v = d?.[0]?.value;
  if (typeof v === "string") { try { v = JSON.parse(v); } catch { /* */ } }
  return v ?? null;
}
async function setCfg(k: string, v: unknown) {
  const r = await fetch(`${SB}/rest/v1/config?on_conflict=key`, { method: "POST", headers: { ...H, Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify({ key: k, value: v, updated_at: new Date().toISOString() }) });
  if (!r.ok) throw new Error("config " + r.status);
}
function hash(s: string) { let h = 0; for (let i = 0; i < s.length; i++) h = ((h << 5) - h + s.charCodeAt(i)) | 0; return "w" + (h >>> 0).toString(36); }
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: CORS });
  if (req.method !== "POST") return json({ ok: false, error: "usar POST" }, 405);
  let b: any = {}; try { b = await req.json(); } catch { return json({ ok: false, error: "JSON inválido" }, 400); }
  if (!TOKEN || b.token !== TOKEN) return json({ ok: false, error: "token incorrecto" }, 401);
  const inbox: any = (await getCfg("al_inbox")) || { items: [], ping: 0 };
  if (!Array.isArray(inbox.items)) inbox.items = [];
  const ya = new Set(inbox.items.map((x: any) => x.id));
  let nuevos = 0;
  for (const m of (Array.isArray(b.msgs) ? b.msgs : []).slice(0, 100)) {
    const chat = String(m.chat || "").slice(0, 80), pre = String(m.pre || "").slice(0, 120), txt = String(m.txt || "").slice(0, 2000);
    if (!txt.trim()) continue;
    const id = hash(chat + "|" + pre + "|" + txt);
    if (ya.has(id)) continue;
    ya.add(id); nuevos++;
    inbox.items.push({ id, chat, pre, txt, via: String(m.via || "").slice(0, 10), ts: Date.now() });
  }
  inbox.items = inbox.items.slice(-MAX);
  inbox.ping = Date.now();
  if (b.version) inbox.script = String(b.version).slice(0, 20);
  await setCfg("al_inbox", inbox);
  return json({ ok: true, nuevos, total: inbox.items.length });
});
