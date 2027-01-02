// يقرأ أسماء الملفات في مجلد البطاقات العام على Drive، ويعيد رقم كل بطاقة ومعرّف ملفها. لا مفتاح ولا بيانات شخصية.
import { createClient } from "npm:@supabase/supabase-js@2";

const ROOT = "1rv0jjd9j20WP_znoKugCshdZoq9cxmrh", HOURS = 6;
const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, "Content-Type": "application/json", "Cache-Control": "no-store" } });

type Map_ = { d: Record<string, string>; w: Record<string, string>; m: Record<string, string>; p: Record<string, string>; y?: string; py?: string };
async function list(id: string) {
  const r = await fetch(`https://drive.google.com/embeddedfolderview?id=${id}#list`, { signal: AbortSignal.timeout(15000) });
  if (!r.ok) throw new Error("drive " + r.status);
  return [...(await r.text()).matchAll(/id="entry-([\w-]+)"[\s\S]*?href="([^"]+)"[\s\S]*?flip-entry-title">([^<]*)</g)].map((x) => ({ id: x[1], dir: x[2].includes("/folders/"), name: x[3].trim() }));
}
// الترتيب من اسم الملف: 001.jpg يوم، Week_01 أسبوع، 01_Jan_Month_Card شهر، Year_Card سنة
async function read(): Promise<Map_> {
  const M: Map_ = { d: {}, w: {}, m: {}, p: {} };
  const walk = async (id: string, depth: number): Promise<void> => {
    const L = await list(id);
    for (const f of L) {
      if (f.dir) continue;
      const n = f.name; let x;
      if ((x = n.match(/^(\d{1,3})\.(jpe?g|png|webp)$/i)) && +x[1] >= 1 && +x[1] <= 366) M.d[+x[1]] = f.id;
      else if ((x = n.match(/^Week_(\d{1,2})\./i))) M.w[+x[1]] = f.id;
      else if ((x = n.match(/^(\d{1,2})_\w+_Month_Card\./i))) M.m[+x[1]] = f.id;
      else if ((x = n.match(/^(\d{1,2})_\w+_Print\.pdf$/i))) M.p[+x[1]] = f.id;
      else if (/^Year_Card/i.test(n)) M.y = f.id;
      else if (/Year_Print\.pdf$/i.test(n)) M.py = f.id;
    }
    if (depth < 5) await Promise.all(L.filter((f) => f.dir).map((f) => walk(f.id, depth + 1)));
  };
  await walk(ROOT, 0);
  return M;
}
async function refresh() {
  await db.from("drive_cards").update({ tried: new Date().toISOString() }).eq("id", 1);
  const map = await read(), now = new Date().toISOString();
  if (!Object.keys(map.d).length) throw new Error("empty folder"); // مجلد أُغلقت مشاركته لا يمحو الفهرس
  const { error } = await db.from("drive_cards").upsert({ id: 1, map, at: now, tried: now }); if (error) throw error;
  return { map, at: now };
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });
  try {
    // للمسجّلين فقط، والزائر يكتفي بالفهرس المحفوظ في الموقع
    const { data: { user } } = await db.auth.getUser((req.headers.get("Authorization") || "").replace(/^Bearer /, ""));
    if (!user) return out({ error: "auth" }, 401);
    const force = (await req.json().catch(() => ({}))).action === "refresh";
    if (force) { const { data: p } = await db.from("profiles").select("role").eq("id", user.id).single(); if (!p || p.role === "trainee") return out({ error: "forbidden" }, 403); }
    const { data: row } = await db.from("drive_cards").select("map,at,tried").eq("id", 1).maybeSingle(), age = (t: string) => Date.now() - +new Date(t);
    if (!row) return out(await refresh());
    // التحديث اليدوي للمدرّب ومن فوقه، مرة في الدقيقة على الأكثر
    if (force) { if (age(row.tried) < 60000) return out({ map: row.map, at: row.at, wait: true }); return out(await refresh()); }
    if (age(row.at) > HOURS * 3600000 && age(row.tried) > 600000) (globalThis as any).EdgeRuntime?.waitUntil(refresh().catch((e) => console.warn(String(e))));
    return out({ map: row.map, at: row.at });
  } catch (e) { console.error(String(e)); return out({ error: "drive" }, 502); }
});
