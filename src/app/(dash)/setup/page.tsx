import { requireLogin } from "@/lib/auth";
import { headers } from "next/headers";
import { ensureGeneratedSecrets } from "@/lib/settings";
import { ui } from "@/lib/ui-text";
import { saveSetupAction } from "@/app/actions";
import { Notice } from "@/components/notice";

function Check({ ok, label }: { ok: boolean; label: string }) {
  return (
    <li className="flex items-center gap-2 text-sm">
      <span aria-hidden className={ok ? "text-green-600" : "text-zinc-400"}>{ok ? "●" : "○"}</span>
      <span className={ok ? "" : "text-zinc-500"}>{label}</span>
      <span className="sr-only">{ok ? "OK" : "pending"}</span>
    </li>
  );
}

function Copy({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <span className="label">{label}</span>
      <input className="input font-mono" readOnly value={value} />
    </div>
  );
}

export default async function SetupPage({ searchParams }: PageProps<"/setup">) {
  await requireLogin();
  const sp = await searchParams;
  const s = await ensureGeneratedSecrets();
  const tx = ui(s.locale);
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "https"}://${h.get("host")}`;
  const set = (v?: string) => (v ? "••••••••  (salvo / saved)" : "");
  return (
    <main className="space-y-6">
      <h1 className="text-2xl font-semibold">{tx.setup_title}</h1>
      <p className="text-sm text-zinc-600">{tx.setup_intro}</p>
      {sp.saved && <Notice kind="ok">{tx.saved}</Notice>}
      {sp.error && <Notice kind="error">{String(sp.error)}</Notice>}
      {s.webhook_last_rejected_at && (!s.webhook_last_received_at || s.webhook_last_rejected_at > s.webhook_last_received_at) && (
        <Notice kind="error">{tx.ck_rejected}</Notice>
      )}

      <section className="card">
        <h2 className="mb-3 font-semibold">{tx.check_title}</h2>
        <ul className="space-y-1">
          <Check ok={!!s.ig_user_id} label={`${tx.ck_token}${s.ig_username ? ` (@${s.ig_username})` : ""}`} />
          <Check ok={!!s.ig_subscribed_at} label={tx.ck_subscribed} />
          <Check ok={!!s.webhook_verified_at} label={tx.ck_verified} />
          <Check ok={!!s.webhook_last_received_at} label={`${tx.ck_received}${s.webhook_last_received_at ? ` (${new Date(s.webhook_last_received_at).toLocaleString()})` : ""}`} />
          <Check ok={!!(s.resend_api_key && s.email_from)} label={tx.ck_email} />
        </ul>
      </section>

      <form action={saveSetupAction} className="space-y-6">
        <section className="card space-y-4">
          <h2 className="font-semibold">{tx.step_meta}</h2>
          <div>
            <label className="label" htmlFor="meta_app_secret">{tx.meta_app_secret}</label>
            <input className="input" id="meta_app_secret" name="meta_app_secret" type="password" placeholder={set(s.meta_app_secret)} autoComplete="off" />
          </div>
          <div>
            <label className="label" htmlFor="ig_access_token">{tx.ig_token}</label>
            <input className="input" id="ig_access_token" name="ig_access_token" type="password" placeholder={set(s.ig_access_token)} autoComplete="off" />
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="font-semibold">{tx.step_webhook}</h2>
          <Copy label={tx.callback_url} value={`${origin}/api/webhooks/instagram`} />
          <Copy label={tx.verify_token} value={s.webhook_verify_token ?? ""} />
          <p className="text-sm text-zinc-600">{tx.webhook_hint}</p>
        </section>

        <section className="card space-y-4">
          <h2 className="font-semibold">{tx.step_email}</h2>
          <div>
            <label className="label" htmlFor="resend_api_key">{tx.resend_key}</label>
            <input className="input" id="resend_api_key" name="resend_api_key" type="password" placeholder={set(s.resend_api_key)} autoComplete="off" />
          </div>
          <div>
            <label className="label" htmlFor="email_from">{tx.email_from}</label>
            <input className="input" id="email_from" name="email_from" defaultValue={s.email_from ?? ""} />
            <p className="mt-1 text-xs text-zinc-500">{tx.email_hint}</p>
          </div>
        </section>

        <section className="card space-y-4">
          <h2 className="font-semibold">{tx.step_extra}</h2>
          <div>
            <label className="label" htmlFor="owned_handles">{tx.owned_handles}</label>
            <input className="input" id="owned_handles" name="owned_handles" defaultValue={s.owned_handles ?? ""} placeholder="minhaoutraconta, @marca" />
          </div>
          <div>
            <label className="label" htmlFor="locale">{tx.locale}</label>
            <select className="input" id="locale" name="locale" defaultValue={s.locale ?? "pt"}>
              <option value="pt">Português</option>
              <option value="en">English</option>
            </select>
          </div>
          <Copy label={tx.ck_signing} value={s.webhook_signing_secret ?? ""} />
        </section>

        <button className="btn">{tx.save}</button>
      </form>
    </main>
  );
}
