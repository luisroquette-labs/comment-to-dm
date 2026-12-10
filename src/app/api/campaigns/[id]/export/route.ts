import { isLoggedIn } from "@/lib/auth";
import { db } from "@/lib/db";

const cell = (v: unknown) => {
  const s = v == null ? "" : String(v);
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  if (!(await isLoggedIn())) return new Response("unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const { data } = await db().from("captures").select("name,email,whatsapp,consent_at,email_status,webhook_status,utm,created_at,leads(commenter_username)").eq("campaign_id", id).order("created_at");
  const header = ["name", "email", "whatsapp", "instagram", "consent_at", "email_status", "webhook_status", "utm", "created_at"];
  const rows = (data ?? []).map((r) => {
    const lead = (r as { leads?: { commenter_username?: string } | null }).leads;
    return [r.name, r.email, r.whatsapp, lead?.commenter_username, r.consent_at, r.email_status, r.webhook_status, JSON.stringify(r.utm), r.created_at].map(cell).join(",");
  });
  return new Response([header.join(","), ...rows].join("\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="leads-${id}.csv"` },
  });
}
