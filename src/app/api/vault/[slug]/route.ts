import { db, type Campaign } from "@/lib/db";
import { campaignOverLimit, createCapture, ipOverLimit, validateCapture } from "@/lib/captures";
import { hmacHex } from "@/lib/crypto";
import { getSettings } from "@/lib/settings";
import { t } from "@/lib/i18n";

export async function POST(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const body = await req.json().catch(() => null);
  if (body && typeof body === "object" && (body as { website?: string }).website) return Response.json({ ok: true });
  const { data: campaign } = await db().from("campaigns").select("*").eq("slug", slug).eq("status", "active").maybeSingle<Campaign>();
  if (!campaign) return Response.json({ ok: false, error: "not_found" }, { status: 404 });
  const v = validateCapture(body, campaign.ask_whatsapp);
  if (!v.ok) return Response.json({ ok: false, error: v.error }, { status: 400 });
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const ipHash = ip ? hmacHex(process.env.SUPABASE_SERVICE_ROLE_KEY ?? "", ip).slice(0, 32) : null;
  if ((ipHash && (await ipOverLimit(ipHash))) || (await campaignOverLimit(campaign.id))) return Response.json({ ok: false, error: "rate_limited" }, { status: 429 });
  const s = await getSettings();
  const dict = t(s.locale);
  await createCapture(campaign, v.value, campaign.ask_whatsapp ? dict.consent : dict.consent_email, ipHash);
  return Response.json({ ok: true });
}
