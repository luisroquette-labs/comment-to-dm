import { requireLogin } from "@/lib/auth";
import Link from "next/link";
import { notFound } from "next/navigation";
import { db, type Campaign, type Capture, type Lead } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { listMedia, explainError } from "@/lib/instagram";
import { funnel } from "@/lib/stats";
import { ui } from "@/lib/ui-text";
import { DEFAULT_CAMPAIGN_TEXT } from "@/lib/i18n";
import { deleteCampaignAction, savePostsAction, updateCampaignAction } from "@/app/actions";
import { CampaignForm } from "@/components/campaign-form";
import { FunnelRow } from "@/components/funnel";
import { Notice } from "@/components/notice";

const fmt = (d: string | null) => (d ? new Date(d).toLocaleString() : "");

export default async function CampaignPage({ params, searchParams }: PageProps<"/campaigns/[id]">) {
  await requireLogin();
  const { id } = await params;
  const sp = await searchParams;
  const s = await getSettings();
  const tx = ui(s.locale);
  const { data: campaign } = await db().from("campaigns").select("*").eq("id", id).maybeSingle<Campaign>();
  if (!campaign) notFound();

  const [f, postsRes, leadsRes, capturesRes, media] = await Promise.all([
    funnel(id),
    db().from("campaign_posts").select("media_id").eq("campaign_id", id),
    db().from("leads").select("*").eq("campaign_id", id).order("created_at", { ascending: false }).limit(100),
    db().from("captures").select("*").eq("campaign_id", id).order("created_at", { ascending: false }).limit(100),
    s.ig_access_token ? listMedia(s.ig_access_token, s.ig_user_id ?? "") : Promise.resolve(null),
  ]);
  const attached = new Set((postsRes.data ?? []).map((p) => p.media_id));
  const leads = (leadsRes.data ?? []) as Lead[];
  const captures = (capturesRes.data ?? []) as Capture[];
  const error = sp.error ? (sp.error === "slug_taken" ? tx.error_slug_taken : String(sp.error)) : null;

  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{campaign.name}</h1>
        <div className="flex gap-2">
          <Link href={`/c/${campaign.slug}`} target="_blank" className="btn-ghost">{tx.open_vault}</Link>
          <a href={`/api/campaigns/${id}/export`} className="btn-ghost">{tx.export_csv}</a>
        </div>
      </div>
      {sp.saved && <Notice kind="ok">{tx.saved}</Notice>}
      {error && <Notice kind="error">{error}</Notice>}
      <FunnelRow f={f} tx={tx} />

      <section className="card space-y-3">
        <h2 className="font-semibold">{tx.posts_title}</h2>
        <p className="text-sm text-zinc-600">{tx.posts_hint}</p>
        {media && !media.ok && <Notice kind="error">{tx.posts_error} {media.error}</Notice>}
        {media?.ok && (
          <form action={savePostsAction.bind(null, id)} className="space-y-3">
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {media.data.data.map((m) => (
                <label key={m.id} className="block cursor-pointer rounded-lg border border-zinc-200 p-2 has-[:checked]:border-zinc-900 has-[:checked]:ring-2 has-[:checked]:ring-zinc-900/20">
                  <input type="checkbox" name="media" value={m.id} defaultChecked={attached.has(m.id)} className="mb-1" />
                  <input type="hidden" name={`meta_${m.id}`} value={JSON.stringify({ permalink: m.permalink, caption: (m.caption ?? "").slice(0, 300), thumbnail_url: m.thumbnail_url ?? m.media_url ?? "" })} />
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={m.thumbnail_url ?? m.media_url} alt={(m.caption ?? "").slice(0, 80)} className="aspect-square w-full rounded object-cover" />
                  <span className="mt-1 line-clamp-2 block text-xs text-zinc-600">{m.caption}</span>
                </label>
              ))}
            </div>
            <button className="btn">{tx.save_posts}</button>
          </form>
        )}
      </section>

      <section className="card overflow-x-auto">
        <h2 className="mb-3 font-semibold">{tx.leads_title}</h2>
        {leads.length === 0 ? <p className="text-sm text-zinc-500">{tx.empty}</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-zinc-500"><tr><th className="py-1">{tx.col_user}</th><th>{tx.col_comment}</th><th>{tx.col_status}</th><th>{tx.col_error}</th><th>{tx.col_date}</th></tr></thead>
            <tbody>
              {leads.map((l) => (
                <tr key={l.id} className="border-t border-zinc-100 align-top">
                  <td className="py-2">@{l.commenter_username ?? l.commenter_id}</td>
                  <td>{l.comment_text}</td>
                  <td>{l.status}{l.opened_at ? " · 👁" : ""}</td>
                  <td className="max-w-xs text-xs text-red-700">{l.last_error}{explainError(l.last_error?.replace(/^private_reply: /, "") ?? null) && <span className="block text-zinc-600">{explainError(l.last_error!.replace(/^private_reply: /, ""))}</span>}</td>
                  <td className="whitespace-nowrap text-xs">{fmt(l.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className="card overflow-x-auto">
        <h2 className="mb-3 font-semibold">{tx.captures_title}</h2>
        {captures.length === 0 ? <p className="text-sm text-zinc-500">{tx.empty}</p> : (
          <table className="w-full text-left text-sm">
            <thead className="text-xs text-zinc-500"><tr><th className="py-1">{tx.col_name}</th><th>{tx.col_email}</th><th>{tx.col_whatsapp}</th><th>{tx.col_email_status}</th><th>{tx.col_webhook}</th><th>{tx.col_date}</th></tr></thead>
            <tbody>
              {captures.map((c) => (
                <tr key={c.id} className="border-t border-zinc-100 align-top">
                  <td className="py-2">{c.name}</td>
                  <td>{c.email}</td>
                  <td>{c.whatsapp}</td>
                  <td>{c.email_status}{c.email_error && <span className="block text-xs text-red-700">{c.email_error}</span>}</td>
                  <td>{c.webhook_status}{c.webhook_error && <span className="block text-xs text-red-700">{c.webhook_error}</span>}</td>
                  <td className="whitespace-nowrap text-xs">{fmt(c.created_at)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <CampaignForm action={updateCampaignAction.bind(null, id)} campaign={campaign} defaults={DEFAULT_CAMPAIGN_TEXT[s.locale === "en" ? "en" : "pt"]} tx={tx} submit={tx.save} />
      <form action={deleteCampaignAction.bind(null, id)}><button className="text-sm text-red-700 hover:underline">{tx.delete_campaign}</button></form>
    </main>
  );
}
