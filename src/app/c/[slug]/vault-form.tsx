"use client";

import { useState } from "react";
import type { Dict } from "@/lib/i18n";

export function VaultForm({
  slug,
  leadId,
  utm,
  color,
  askWhatsapp,
  dict,
}: {
  slug: string;
  leadId: string | null;
  utm: Record<string, string>;
  color: string;
  askWhatsapp: boolean;
  dict: Dict;
}) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    setState("sending");
    setError(null);
    const res = await fetch(`/api/vault/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: fd.get("name"),
        email: fd.get("email"),
        whatsapp: fd.get("whatsapp"),
        consent: fd.get("consent") === "on",
        website: fd.get("website"),
        l: leadId,
        utm,
      }),
    }).catch(() => null);
    const body = await res?.json().catch(() => null);
    if (res?.ok && body?.ok) return setState("done");
    const key = `error_${body?.error}` as keyof Dict;
    setError(key in dict ? dict[key] : dict.error_generic);
    setState("idle");
  }

  if (state === "done") {
    return (
      <div role="status" className="mt-6 rounded-xl bg-green-50 p-4 text-green-900">
        <p className="font-semibold">{dict.success_title}</p>
        <p className="mt-1 text-sm">{dict.success_body}</p>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} className="mt-6 space-y-3" noValidate>
      <div>
        <label className="label" htmlFor="name">{dict.name}</label>
        <input className="input" id="name" name="name" autoComplete="name" required minLength={2} />
      </div>
      <div>
        <label className="label" htmlFor="email">{dict.email}</label>
        <input className="input" id="email" name="email" type="email" autoComplete="email" required />
      </div>
      {askWhatsapp && (
        <div>
          <label className="label" htmlFor="whatsapp">{dict.whatsapp}</label>
          <input className="input" id="whatsapp" name="whatsapp" type="tel" autoComplete="tel" inputMode="tel" required />
        </div>
      )}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      <label className="flex items-start gap-2 text-sm text-zinc-600">
        <input type="checkbox" name="consent" className="mt-1" required />
        <span>{askWhatsapp ? dict.consent : dict.consent_email}</span>
      </label>
      {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
      <button className="btn w-full py-3 text-base" style={{ background: color }} disabled={state === "sending"}>
        {state === "sending" ? dict.sending : dict.vault_cta}
      </button>
    </form>
  );
}
