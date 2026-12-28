// Worker de Cloudflare para guardar las fotos en R2 en lugar de Supabase (opcional, ver LEEME.md).
// Necesita: el bucket R2 vinculado como FOTOS y las variables SUPABASE_URL y SUPABASE_ANON_KEY.
// Cada foto se guarda como <id de la tienda>/<nombre>. Solo sube quien puede editar esa tienda: lo decide la base.
const CORS = { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, PUT, OPTIONS", "access-control-allow-headers": "authorization, content-type", "access-control-max-age": "86400" };
const MAX = 1048576;
const say = (status, text) => new Response(text, { status, headers: CORS });

export default {
  async fetch(req, env) {
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS });
    const key = new URL(req.url).pathname.slice(1), m = /^([0-9a-f-]{36})\/[0-9a-z-]{8,64}\.(jpg|png)$/i.exec(key);
    if (!m) return say(404, "No existe");
    if (req.method === "GET") {
      const f = await env.FOTOS.get(key);
      if (!f) return say(404, "No existe");
      return new Response(f.body, { headers: { ...CORS, "content-type": m[2] === "png" ? "image/png" : "image/jpeg", "cache-control": "public, max-age=31536000, immutable", "x-content-type-options": "nosniff" } });
    }
    if (req.method !== "PUT") return say(405, "No permitido");
    const auth = req.headers.get("authorization") || "";
    const r = await fetch(`${env.SUPABASE_URL}/rest/v1/rpc/my_store_ids`, { method: "POST", headers: { apikey: env.SUPABASE_ANON_KEY, authorization: auth, "content-type": "application/json" }, body: JSON.stringify({ p_need: "editar" }) });
    const ids = r.ok ? await r.json() : [];
    if (!ids.includes(m[1])) return say(403, "No podés subir fotos a esta tienda");
    if (Number(req.headers.get("content-length")) > MAX) return say(413, "La foto pesa más de 1 MB");
    const body = await req.arrayBuffer(), b = new Uint8Array(body);
    if (body.byteLength > MAX) return say(413, "La foto pesa más de 1 MB");
    if (!(m[2] === "png" ? b[0] === 0x89 && b[1] === 0x50 : b[0] === 0xff && b[1] === 0xd8)) return say(415, "El archivo no es una foto");
    if (await env.FOTOS.head(key)) return say(409, "Ya existe");
    await env.FOTOS.put(key, body);
    return say(201, "ok");
  }
};
