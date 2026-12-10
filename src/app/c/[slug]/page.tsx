import { db, type Campaign } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { t } from "@/lib/i18n";
import { VaultForm } from "./vault-form";

export const dynamic = "force-dynamic";

export default async function VaultPage({ params, searchParams }: PageProps<"/c/[slug]">) {
  const { slug } = await params;
  const sp = await searchParams;
  const s = await getSettings();
  const dict = t(s.locale);
  const { data: campaign } = await db()
    .from("campaigns")
    .select("id,slug,vault_title,vault_description,brand_color,ask_whatsapp")
    .eq("slug", slug)
    .eq("status", "active")
    .maybeSingle<Pick<Campaign, "id" | "slug" | "vault_title" | "vault_description" | "brand_color" | "ask_whatsapp">>();
  if (!campaign) {
    return <main className="flex min-h-screen items-center justify-center p-6 text-zinc-600">{dict.not_found}</main>;
  }
  const leadId = typeof sp.l === "string" && /^[0-9a-f-]{36}$/i.test(sp.l) ? sp.l : null;
  if (leadId) {
    await db().from("leads").update({ opened_at: new Date().toISOString() }).eq("id", leadId).eq("campaign_id", campaign.id).is("opened_at", null);
  }
  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) if (typeof sp[k] === "string") utm[k] = sp[k] as string;
  if (leadId && !utm.utm_source) Object.assign(utm, { utm_source: "instagram", utm_medium: "dm", utm_campaign: campaign.slug });
  return (
    <main className="flex min-h-screen items-center justify-center p-6" style={{ background: `linear-gradient(160deg, ${campaign.brand_color}22, #fafafa 60%)` }}>
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-sm ring-1 ring-zinc-200">
        <div className="mb-4 text-4xl" aria-hidden>🎁</div>
        <h1 className="text-2xl font-semibold">{campaign.vault_title}</h1>
        {campaign.vault_description && <p className="mt-2 whitespace-pre-line text-zinc-600">{campaign.vault_description}</p>}
        <VaultForm slug={campaign.slug} leadId={leadId} utm={utm} color={campaign.brand_color} askWhatsapp={campaign.ask_whatsapp} dict={dict} />
      </div>
    </main>
  );
}
