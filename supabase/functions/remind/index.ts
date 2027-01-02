// تذكيرات الورد: إشعار فارغ بلا نص، والجهاز نفسه يختار الكلام. لا يمرّ عبر خدمة الإشعارات شيء عن العبادة.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const b64 = (b: Uint8Array) => btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
const txt = (o: unknown) => b64(new TextEncoder().encode(JSON.stringify(o)));
const EC = { name: "ECDSA", namedCurve: "P-256" };

async function keys() {
  let { data, error } = await db.rpc("push_keys", { p_pub: null, p_priv: null }); if (error) throw error;
  if (!data[0].pub) {
    const k = await crypto.subtle.generateKey(EC, true, ["sign", "verify"]);
    ({ data, error } = await db.rpc("push_keys", { p_pub: b64(new Uint8Array(await crypto.subtle.exportKey("raw", k.publicKey))), p_priv: await crypto.subtle.exportKey("jwk", k.privateKey) })); if (error) throw error;
  }
  return data[0] as { pub: string; priv: JsonWebKey };
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return out({ error: "method" }, 405);
  try {
    const b = await req.json().catch(() => ({}));
    if (b.action === "key") return out({ key: (await keys()).pub });
    if (b.action !== "run") return out({ error: "action" }, 400);
    const { data, error } = await db.rpc("push_claim", { p_token: req.headers.get("x-token") || "" });
    if (error) return out({ error: "auth" }, 401);
    const k = await keys(), key = await crypto.subtle.importKey("jwk", k.priv, EC, false, ["sign"]), jwt: Record<string, string> = {};
    const sign = async (aud: string) => jwt[aud] ??= await (async () => {
      const h = txt({ typ: "JWT", alg: "ES256" }) + "." + txt({ aud, exp: Math.floor(Date.now() / 1000) + 43200, sub: "https://m08ij.github.io/tazkiya/" });
      return h + "." + b64(new Uint8Array(await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, key, new TextEncoder().encode(h))));
    })();
    const L = (data as { endpoint: string }[]).map((x) => x.endpoint), res: Record<string, number> = {};
    for (let i = 0; i < L.length; i += 25) await Promise.all(L.slice(i, i + 25).map(async (u) => {
      try {
        const r = await fetch(u, { method: "POST", redirect: "error", headers: { TTL: "1800", Urgency: "high", Authorization: `vapid t=${await sign(new URL(u).origin)}, k=${k.pub}` }, signal: AbortSignal.timeout(8000) });
        res[r.status] = (res[r.status] || 0) + 1; await r.body?.cancel();
        if (r.status === 404 || r.status === 410) await db.from("push_subs").delete().eq("endpoint", u);
      } catch { res.fail = (res.fail || 0) + 1; }
    }));
    if (Object.keys(res).some((s) => !/^20/.test(s))) console.warn("push", res);
    return out(res);
  } catch (e) { console.error(e); return out({ error: "server" }, 500); }
});
