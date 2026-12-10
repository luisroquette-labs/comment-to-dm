import type { Campaign } from "@/lib/db";
import type { UiText } from "@/lib/ui-text";

type Defaults = Pick<Campaign, "dm_text" | "reply_ok" | "reply_fail" | "email_subject" | "email_body">;

function Field({ name, label, value, area, type = "text", required = true, pattern }: { name: string; label: string; value?: string | null; area?: boolean; type?: string; required?: boolean; pattern?: string }) {
  return (
    <div>
      <label className="label" htmlFor={name}>{label}</label>
      {area ? (
        <textarea className="input min-h-24" id={name} name={name} defaultValue={value ?? ""} required={required} />
      ) : (
        <input className="input" id={name} name={name} type={type} defaultValue={value ?? ""} required={required} pattern={pattern} />
      )}
    </div>
  );
}

export function CampaignForm({ action, campaign, defaults, tx, submit }: { action: (fd: FormData) => Promise<void>; campaign?: Campaign; defaults: Defaults; tx: UiText; submit: string }) {
  const c = campaign;
  return (
    <form action={action} className="card space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="name" label={tx.campaign_name} value={c?.name} />
        <Field name="slug" label={tx.slug} value={c?.slug} pattern="[a-z0-9\-]{3,60}" />
        <Field name="keyword" label={tx.keyword} value={c?.keyword ?? "EU QUERO"} />
        <div>
          <label className="label" htmlFor="match_mode">{tx.match_mode}</label>
          <select className="input" id="match_mode" name="match_mode" defaultValue={c?.match_mode ?? "exact"}>
            <option value="exact">{tx.mm_exact}</option>
            <option value="contains">{tx.mm_contains}</option>
            <option value="contains_or_short_request">{tx.mm_short}</option>
          </select>
        </div>
      </div>
      <Field name="dm_text" label={tx.dm_text} value={c?.dm_text ?? defaults.dm_text} area />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="reply_ok" label={tx.reply_ok} value={c?.reply_ok ?? defaults.reply_ok} />
        <Field name="reply_fail" label={tx.reply_fail} value={c?.reply_fail ?? defaults.reply_fail} />
      </div>
      <Field name="prize_url" label={tx.prize_url} value={c?.prize_url} type="url" />
      <Field name="email_subject" label={tx.email_subject} value={c?.email_subject ?? defaults.email_subject} />
      <Field name="email_body" label={tx.email_body} value={c?.email_body ?? defaults.email_body} area />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="vault_title" label={tx.vault_title} value={c?.vault_title} />
        <div>
          <label className="label" htmlFor="brand_color">{tx.brand_color}</label>
          <input className="input h-10 p-1" id="brand_color" name="brand_color" type="color" defaultValue={c?.brand_color ?? "#111827"} />
        </div>
      </div>
      <Field name="vault_description" label={tx.vault_description} value={c?.vault_description} area required={false} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field name="webhook_url" label={tx.webhook_url} value={c?.webhook_url} type="url" required={false} />
        <label className="flex items-center gap-2 text-sm sm:col-span-2">
          <input type="checkbox" name="ask_whatsapp" defaultChecked={c?.ask_whatsapp ?? true} />
          {tx.ask_whatsapp}
        </label>
        <div>
          <label className="label" htmlFor="status">{tx.status}</label>
          <select className="input" id="status" name="status" defaultValue={c?.status ?? "active"}>
            <option value="active">{tx.active}</option>
            <option value="paused">{tx.paused}</option>
          </select>
        </div>
      </div>
      <button className="btn">{submit}</button>
    </form>
  );
}
