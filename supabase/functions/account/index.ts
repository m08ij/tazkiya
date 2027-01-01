// حسابات بلا بريد: طلب تسجيل، واسترجاع برمز، وحذف، وعمليات المسؤولين. كل إجراء يتحقق من هوية صاحبه هنا.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const cors = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "POST, OPTIONS" };
const out = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json" } });
const fail = (error: string, status = 400) => out({ error }, status);

const ABC = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const newCode = () => [...crypto.getRandomValues(new Uint8Array(16))].map((b) => ABC[b % 31]).join("");
const clean = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, "");
const sha = async (s: string) => [...new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)))].map((b) => b.toString(16).padStart(2, "0")).join("");

async function limited(key: string, max: number, minutes: number) {
  const since = new Date(Date.now() - minutes * 60000).toISOString();
  const { count, error } = await db.from("hits").select("*", { count: "exact", head: true }).eq("key", key).gte("at", since);
  if (error) throw error;
  if ((count ?? 0) >= max) return true;
  await db.from("hits").insert({ key });
  if (Math.random() < 0.05) await db.from("hits").delete().lt("at", new Date(Date.now() - 86400000).toISOString());
  return false;
}
async function setCode(id: string) {
  const code = newCode();
  const { error } = await db.from("recovery").upsert({ user_id: id, hash: await sha(code) });
  if (error) throw error;
  return code.match(/.{4}/g)!.join("-");
}
const me = async (req: Request) => {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!t) return null;
  const { data } = await db.auth.getUser(t);
  return data.user;
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return fail("method", 405);
  try {
    const b = await req.json().catch(() => ({}));
    const ip = await sha("ip" + (req.headers.get("x-forwarded-for") || "").split(",")[0].trim());
    const email = String(b.email || "").trim().toLowerCase(), password = String(b.password || "");
    const okPass = password.length >= 8 && password.length <= 72;

    if (b.action === "signup") {
      const name = String(b.name || "").trim().slice(0, 60);
      if (!name) return fail("name");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail("email");
      if (!okPass) return fail("password");
      // قاعة كاملة قد تسجّل من شبكة واحدة
      if (await limited("new:" + ip, 80, 60)) return fail("slow", 429);
      const join = clean(String(b.join || "")).slice(0, 20), slug = String(b.org || "").toLowerCase();
      const c = join ? (await db.from("cohorts").select("org_id").eq("code", join).maybeSingle()).data : null;
      const q = db.from("orgs").select("slug,open"), { data: org } = await (c ? q.eq("id", c.org_id) : q.eq("slug", /^[a-z0-9-]{2,30}$/.test(slug) ? slug : "main")).maybeSingle();
      if (!org?.open) return fail("org_closed");
      const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name, join, org: org.slug } });
      if (error) return fail(error.code === "email_exists" ? "exists" : error.code === "weak_password" ? "password" : "signup", 400);
      return out({ code: await setCode(data.user.id) });
    }

    if (b.action === "reset") {
      if (!okPass) return fail("password");
      if (await limited("rip:" + ip, 20, 60) || await limited("rem:" + await sha(email), 10, 60)) return fail("slow", 429);
      const { data: r } = await db.from("recovery").select("user_id").eq("hash", await sha(clean(String(b.code || "")))).maybeSingle();
      if (!r) return fail("code");
      const { data: u } = await db.auth.admin.getUserById(r.user_id);
      if (u.user?.email !== email) return fail("code");
      const { error } = await db.auth.admin.updateUserById(r.user_id, { password });
      if (error) return fail(error.code === "weak_password" ? "password" : "server");
      return out({ code: await setCode(r.user_id) });
    }

    const user = await me(req);
    if (!user) return fail("auth", 401);
    if (b.action === "newcode") return out({ code: await setCode(user.id) });
    const { data: my } = await db.from("profiles").select("name,role,super,org_id").eq("id", user.id).single();
    const boss = my?.role === "developer" || my?.super === true, staff = boss || my?.role === "manager";

    // المسؤول يدير حسابات جهته، والمشرف العام والمطوّر كل الجهات. رمز المشرف العام يصدره المطوّر وحده. كل إجراء يُسجَّل.
    if (b.action === "staff_code" || b.action === "staff_delete") {
      if (!staff) return fail("not_staff", 403);
      const { data: t } = await db.from("profiles").select("id,name,role,approved,super,org_id").eq("id", String(b.user || "")).maybeSingle();
      const isCode = b.action === "staff_code";
      const mine = t && t.id !== user.id && (boss || t.org_id === my!.org_id);
      const can = mine && (t.role === "trainee" || (isCode && t.role !== "developer" && (t.super ? my!.role === "developer" : t.role === "trainer" || boss)));
      if (!can) return fail("not_allowed", 403);
      const { error } = await db.from("admin_log").insert({ admin_name: my!.name, action: isCode ? "code" : t.approved ? "delete" : "reject", target: t.name, org_id: t.org_id });
      if (error) throw error;
      if (isCode) return out({ code: await setCode(t.id) });
      const r = await db.auth.admin.deleteUser(t.id);
      return r.error ? fail("server", 500) : out({ ok: true });
    }
    if (b.action === "delete") {
      if (my?.role !== "trainee") return fail("staff_self");
      const { error } = await db.auth.admin.deleteUser(user.id);
      return error ? fail("server", 500) : out({ ok: true });
    }
    return fail("action");
  } catch (e) {
    console.error(e);
    return fail("server", 500);
  }
});
