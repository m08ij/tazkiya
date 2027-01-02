// يجلب نصوص مراجع المنهج السبعة من مدوّنة OpenITI المفتوحة (CC BY-NC-SA 4.0) إلى القاعدة مرة واحدة، بأرقام صفحات المطبوع.
// المصادر ثابتة هنا، ولا يكتب فوق صفحة موجودة، ويتوقف من نفسه إذا اكتمل الكتاب.
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false, autoRefreshToken: false } });
const out = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { "Content-Type": "application/json" } });
const IQ = (w: string, v: string) => `0775AH/master/data/0751IbnQayyimJawziyya/0751IbnQayyimJawziyya.${w}/0751IbnQayyimJawziyya.${w}.${v}-ara1`;
const SRC: Record<string, string> = {
  ihya: "0525AH/master/data/0505Ghazali/0505Ghazali.IhyaCulumDin/0505Ghazali.IhyaCulumDin.Shamela0009472-ara1.completed",
  daa: IQ("DaWaDawa", "Shamela0000158"), madarij: IQ("MadarijSalikin", "Shamela0008370"), ruh: IQ("RuhFiKalam", "Shamela0006462"),
  fawaid: IQ("Fawaid", "Shamela0006832"), ighatha: IQ("IghathatLahfan", "Shamela0011688"), tuhfa: IQ("TuhfatMawdud", "Shamela0006266") };

/* توحيد الكلمات نفسه الذي في المساعد */
const plain = (s: string) => s.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/ؤ/g, "و").replace(/ئ/g, "ي");
const STOP = new Set("من في على الى عن ما ماذا هل كيف لماذا متى اين هو هي هذا هذه ذلك تلك التي الذي الذين ان او ثم لا لم لن قد كان كانت يكون مع كل بين اي اذا عند بعد قبل حتى انا نحن انت له لها به بها فيه فيها شو ليش ايش وش يعني بس عشان شيء اريد ممكن قال قول حديث ايه اشرح معني الفرق فرق اليوم اكتب سعر".split(" "));
const stem = (w: string) => { let s = w.replace(/^(وال|بال|فال|كال|لل|ال)(?=.{3})/, ""); s = s.replace(/^[وفبلك](?=.{4})/, ""); return s.replace(/(هما|كما|هم|ها|نا|ات|ون|ين|ه|ي|ك)$/, (m, _g, i) => i >= 3 ? "" : m); };
const words = (s: string) => plain(s).split(/[^\u0621-\u064Aa-zA-Z0-9]+/).filter((w) => w.length > 1 && !STOP.has(w)).map(stem).filter((w) => w.length > 1 && !STOP.has(w));

const tidy = (s: string) => s.replace(/\r/g, "").replace(/\n~~/g, " ").replace(/ms[A-Z]?\d+/g, "").replace(/^### [|$ ]+/gm, "## ").replace(/^# ?/gm, "").replace(/%~%/g, " ... ").replace(/[ \t]+/g, " ").replace(/ *\n\s*/g, "\n").trim();
export const split = (raw: string) => {
  const P = raw.slice(raw.indexOf("#META#Header#End#") + 17).split(/PageV(\w+)P(\d+)/), one = !P.some((v, i) => i % 3 === 1 && +v > 1), L: { n: number; label: string; body: string }[] = [], at = new Map<string, number>();
  for (let i = 0; i + 2 < P.length; i += 3) {
    const body = tidy(P[i]), label = one ? String(+P[i + 2]) : `${+P[i + 1]}/${+P[i + 2]}`; if (!body || !+P[i + 2]) continue;
    if (at.has(label)) { L[at.get(label)!].body += "\n" + body; continue; }
    at.set(label, L.length); L.push({ n: L.length + 1, label, body });
  }
  return L.map((p) => ({ ...p, body: p.body.slice(0, 8000) }));
};

Deno.serve(async (req) => {
  try {
    const { core, from = 0 } = await req.json().catch(() => ({})), path = SRC[core]; if (!path) return out({ error: "core" }, 400);
    const { data: r } = await db.from("refs").select("id,pages,total").eq("core", core).single(); if (!r) return out({ error: "ref" }, 404);
    if (r.total && r.pages >= r.total) return out({ done: true, pages: r.pages });
    const res = await fetch("https://raw.githubusercontent.com/OpenITI/" + path); if (!res.ok) return out({ error: res.status }, 502);
    const all = split(await res.text()), rows = all.slice(+from | 0, (+from | 0) + 120).map((p) => ({ ref_id: r.id, ...p, words: [...new Set(words(p.body))].slice(0, 1500) }));
    if (rows.length) { const { error } = await db.from("ref_pages").upsert(rows, { ignoreDuplicates: true }); if (error) throw error; }
    const { count } = await db.from("ref_pages").select("n", { count: "exact", head: true }).eq("ref_id", r.id);
    await db.from("refs").update({ pages: count, total: all.length }).eq("id", r.id);
    return out({ core, from, pages: count, total: all.length });
  } catch (e) { console.error(e); return out({ error: "server" }, 500); }
});
