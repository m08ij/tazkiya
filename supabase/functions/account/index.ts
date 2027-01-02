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

// عنوان الشبكة لا يُحفظ، بل بصمة بسرّ الخادم لا يمكن عكسها
const SALT = crypto.subtle.importKey("raw", new TextEncoder().encode(Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
const mark = async (s: string) => [...new Uint8Array(await crypto.subtle.sign("HMAC", await SALT, new TextEncoder().encode(s)))].slice(0, 16).map((b) => b.toString(16).padStart(2, "0")).join("");
// كلمات المرور المكشوفة في تسريبات عامة: يُرسل أول خمسة أحرف من بصمتها فقط. إن تعطلت الخدمة لا نمنع أحدًا
async function leaked(p: string) {
  try {
    const h = [...new Uint8Array(await crypto.subtle.digest("SHA-1", new TextEncoder().encode(p)))].map((b) => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    const r = await fetch("https://api.pwnedpasswords.com/range/" + h.slice(0, 5), { headers: { "Add-Padding": "true" }, signal: AbortSignal.timeout(2500) });
    if (!r.ok) return false;
    const x = (await r.text()).split("\n").find((l) => l.startsWith(h.slice(5) + ":"));
    return !!x && +x.split(":")[1] >= 20;
  } catch { return false; }
}
async function rows(t: string, cols = "*") {
  const L: any[] = [];
  for (let i = 0; ; i += 1000) { const { data, error } = await db.from(t).select(cols).range(i, i + 999); if (error) throw error; L.push(...data); if (data.length < 1000) return L; }
}

async function limited(key: string, max: number, minutes: number) {
  const since = new Date(Date.now() - minutes * 60000).toISOString();
  const { count, error } = await db.from("hits").select("*", { count: "exact", head: true }).eq("key", key).gte("at", since);
  if (error) throw error;
  if ((count ?? 0) >= max) return true;
  await db.from("hits").insert({ key });
  return false;
}
async function setCode(id: string, by?: string | null) {
  const code = newCode();
  const { error } = await db.from("recovery").upsert({ user_id: id, hash: await sha(code), ...(by === undefined ? {} : { by_name: by, at: new Date().toISOString() }) });
  if (error) throw error;
  return code.match(/.{4}/g)!.join("-");
}
const me = async (req: Request) => {
  const t = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  if (!t) return null;
  const { data } = await db.auth.getUser(t);
  if (!data.user) return null;
  // الرمز متحقَّق منه في السطر السابق. من فعّل التحقق بخطوتين ولم يُكمله لا ينفّذ شيئًا هنا
  const aal = (() => { try { return JSON.parse(atob(t.split(".")[1].replace(/-/g, "+").replace(/_/g, "/"))).aal; } catch { return ""; } })();
  return { ...data.user, weak: aal !== "aal2" && !!data.user.factors?.some((f) => f.status === "verified") };
};

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  if (req.method !== "POST") return fail("method", 405);
  try {
    const b = await req.json().catch(() => ({}));
    const ip = await mark("ip" + (req.headers.get("x-forwarded-for") || "").split(",")[0].trim());
    const email = String(b.email || "").trim().toLowerCase(), password = String(b.password || "");
    const okPass = password.length >= 8 && password.length <= 72;

    if (b.action === "signup") {
      const name = String(b.name || "").trim().slice(0, 60);
      if (!name) return fail("name");
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail("email");
      if (!okPass) return fail("password");
      // قاعة كاملة قد تسجّل من شبكة واحدة
      if (await limited("new:" + ip, 80, 60) || await limited("new:all", 400, 1440)) return fail("slow", 429);
      if (await leaked(password)) return fail("common");
      await db.rpc("tidy", { p_email: email });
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
      if (await limited("rip:" + ip, 20, 60) || await limited("rem:" + await mark(email), 10, 60)) return fail("slow", 429);
      if (await leaked(password)) return fail("common");
      const { data: r } = await db.from("recovery").select("user_id").eq("hash", await sha(clean(String(b.code || "")))).maybeSingle();
      if (!r) return fail("code");
      const { data: u } = await db.auth.admin.getUserById(r.user_id);
      if (u.user?.email !== email) return fail("code");
      const { error } = await db.auth.admin.updateUserById(r.user_id, { password });
      if (error) return fail(error.code === "weak_password" ? "password" : "server");
      const end = await db.rpc("end_sessions", { p_user: r.user_id }); if (end.error) console.error(end.error);
      return out({ code: await setCode(r.user_id) });
    }

    const user = await me(req);
    if (!user) return fail("auth", 401);
    if (user.weak) return fail("mfa", 403);
    if (b.action === "newcode") return out({ code: await setCode(user.id, null) });
    if (b.action === "checkpass") return await limited("chk:" + user.id, 30, 60) ? fail("slow", 429) : !okPass ? fail("password") : await leaked(password) ? fail("common") : out({ ok: true });
    const { data: my } = await db.from("profiles").select("name,role,super,org_id").eq("id", user.id).single();
    const boss = my?.role === "developer" || my?.super === true, staff = boss || my?.role === "manager";

    // المسؤول يدير حسابات جهته، والمشرف العام والمطوّر كل الجهات. رمز المشرف العام يصدره المطوّر وحده. كل إجراء يُسجَّل.
    if (b.action === "staff_code" || b.action === "staff_delete" || b.action === "staff_mfa") {
      if (!staff) return fail("not_staff", 403);
      const { data: t } = await db.from("profiles").select("id,name,role,approved,super,org_id").eq("id", String(b.user || "")).maybeSingle();
      const isCode = b.action !== "staff_delete", isMfa = b.action === "staff_mfa";
      const mine = t && t.id !== user.id && (boss || t.org_id === my!.org_id);
      const can = mine && (t.role === "trainee" || (isCode && t.role !== "developer" && (t.super ? my!.role === "developer" : t.role === "trainer" || boss)));
      if (!can) return fail("not_allowed", 403);
      const { error } = await db.from("admin_log").insert({ admin_name: my!.name, action: isMfa ? "mfa_off" : isCode ? "code" : t.approved ? "delete" : "reject", target: t.name, org_id: t.org_id });
      if (error) throw error;
      const factors = isCode ? (await db.auth.admin.mfa.listFactors({ userId: t.id })).data?.factors ?? [] : [];
      if (isMfa) { for (const f of factors) { const r = await db.auth.admin.mfa.deleteFactor({ id: f.id, userId: t.id }); if (r.error) throw r.error; } return out({ ok: true }); }
      if (isCode) return out({ code: await setCode(t.id, my!.name), mfa: factors.some((f) => f.status === "verified") });
      const r = await db.auth.admin.deleteUser(t.id);
      return r.error ? fail("server", 500) : out({ ok: true });
    }
    if (b.action === "delete") {
      if (my?.role !== "trainee") return fail("staff_self");
      const { error } = await db.auth.admin.deleteUser(user.id);
      if (error) return fail("server", 500);
      // لا يبقى اسم من حذف حسابه في سجل الإدارة
      await db.from("admin_log").update({ target: "حساب محذوف" }).eq("target", my.name).eq("org_id", my.org_id);
      return out({ ok: true });
    }
    // نسخة احتياطية للمطوّر وحده، لأن الخطة المجانية بلا نسخ. دفاتر المحاسبة والأوراد لا تدخل فيها
    if (b.action === "export") {
      if (my?.role !== "developer") return fail("not_allowed", 403);
      const [orgs, profiles, cohorts, members, submissions, certs, reports, resources, progress] = await Promise.all([rows("orgs"), rows("profiles"), rows("cohorts"), rows("members"), rows("submissions"), rows("certs"), rows("reports"), rows("resources"), rows("progress")]);
      const emails: Record<string, string> = {};
      for (let page = 1; ; page++) { const { data, error } = await db.auth.admin.listUsers({ page, perPage: 1000 }); if (error) throw error; for (const u of data.users) emails[u.id] = u.email || ""; if (data.users.length < 1000) break; }
      for (const p of progress) if (p.data) { delete p.data.weeks; delete p.data.wird; }
      const { error } = await db.from("admin_log").insert({ admin_name: my.name, action: "export", target: "بيانات المنصة", org_id: my.org_id }); if (error) throw error;
      return out({ at: new Date().toISOString(), emails, orgs, profiles, cohorts, members, submissions, certs, reports, resources, progress });
    }
    return fail("action");
  } catch (e) {
    console.error(e);
    return fail("server", 500);
  }
});
