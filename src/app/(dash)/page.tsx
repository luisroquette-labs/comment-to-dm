import { requireLogin } from "@/lib/auth";
import Link from "next/link";
import { db, type Campaign } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { funnel, undeliveredAlert } from "@/lib/stats";
import { ui } from "@/lib/ui-text";
import { runQueueAction } from "@/app/actions";
import { FunnelRow } from "@/components/funnel";
import { Notice } from "@/components/notice";

export default async function Home({ searchParams }: PageProps<"/">) {
  await requireLogin();
  const sp = await searchParams;
  const s = await getSettings();
  const tx = ui(s.locale);
  const configured = !!(s.ig_user_id && s.meta_app_secret);
  const { data } = await db().from("campaigns").select("*").order("created_at", { ascending: false });
  const campaigns = (data ?? []) as Campaign[];
  const funnels = await Promise.all(campaigns.map((c) => funnel(c.id)));
  const alert = await undeliveredAlert();
  return (
    <main className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{tx.campaigns_title}</h1>
        <div className="flex gap-2">
          <form action={runQueueAction}><button className="btn-ghost">{tx.run_queue}</button></form>
          {configured && <Link href="/campaigns/new" className="btn">{tx.new_campaign}</Link>}
        </div>
      </div>
      {sp.queue && <Notice kind="ok">{tx.queue_done}: <code className="text-xs">{String(sp.queue)}</code></Notice>}
      {!configured && (
        <Notice kind="warn">
          {tx.not_configured} <Link href="/setup" className="font-medium underline">{tx.go_setup}</Link>
        </Notice>
      )}
      {alert > 0 && <Notice kind="error">{tx.alert_undelivered.replace("{n}", String(alert))}</Notice>}
      {campaigns.length === 0 && configured && <p className="text-sm text-zinc-500">{tx.no_campaigns}</p>}
      <ul className="space-y-4">
        {campaigns.map((c, i) => (
          <li key={c.id} className="card space-y-3">
            <div className="flex items-center justify-between">
              <Link href={`/campaigns/${c.id}`} className="font-semibold hover:underline">{c.name}</Link>
              <span className="text-xs text-zinc-500">“{c.keyword}” · {c.status === "active" ? tx.active : tx.paused}</span>
            </div>
            <FunnelRow f={funnels[i]} tx={tx} />
          </li>
        ))}
      </ul>
    </main>
  );
}
