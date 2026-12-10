import { requireLogin } from "@/lib/auth";
import { getSettings } from "@/lib/settings";
import { ui } from "@/lib/ui-text";
import { DEFAULT_CAMPAIGN_TEXT } from "@/lib/i18n";
import { createCampaignAction } from "@/app/actions";
import { CampaignForm } from "@/components/campaign-form";
import { Notice } from "@/components/notice";

export default async function NewCampaign({ searchParams }: PageProps<"/campaigns/new">) {
  await requireLogin();
  const sp = await searchParams;
  const s = await getSettings();
  const tx = ui(s.locale);
  const error = sp.error ? (sp.error === "slug_taken" ? tx.error_slug_taken : String(sp.error)) : null;
  return (
    <main className="space-y-4">
      <h1 className="text-2xl font-semibold">{tx.new_campaign}</h1>
      {error && <Notice kind="error">{error}</Notice>}
      <CampaignForm action={createCampaignAction} defaults={DEFAULT_CAMPAIGN_TEXT[s.locale === "en" ? "en" : "pt"]} tx={tx} submit={tx.create} />
    </main>
  );
}
