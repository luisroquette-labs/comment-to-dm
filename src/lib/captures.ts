import "server-only";
import { db, type Campaign, type Capture } from "./db";
import { ensureGeneratedSecrets, getSettings, type SettingKey } from "./settings";
import { hmacHex, render } from "./crypto";

const MAX_ATTEMPTS = 10;

export type CaptureInput = { name: string; email: string; whatsapp: string; leadId: string | null; utm: Record<string, string> };

export function validateCapture(body: unknown, askWhatsapp = true): { ok: true; value: CaptureInput } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const name = str(b.name, 80);
  const email = str(b.email, 120).toLowerCase();
  const whatsapp = str(b.whatsapp, 25).replace(/[^\d+]/g, "");
  if (name.length < 2) return { ok: false, error: "name" };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: "email" };
  if (askWhatsapp && whatsapp.replace(/\D/g, "").length < 10) return { ok: false, error: "whatsapp" };
  if (b.consent !== true) return { ok: false, error: "consent" };
  const leadId = typeof b.l === "string" && /^[0-9a-f-]{36}$/i.test(b.l) ? b.l : null;
  const utmIn = (b.utm ?? {}) as Record<string, unknown>;
  const utm: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"]) {
    if (typeof utmIn[k] === "string") utm[k] = (utmIn[k] as string).slice(0, 100);
  }
  return { ok: true, value: { name, email, whatsapp, leadId, utm } };
}

export async function sendPrizeEmail(capture: Capture, campaign: Campaign, s: Partial<Record<SettingKey, string>>): Promise<void> {
  if (!s.resend_api_key || !s.email_from) {
    await db().from("captures").update({ email_status: "pending", email_error: "email not configured" }).eq("id", capture.id);
    return;
  }
  const vars = { name: capture.name.split(" ")[0], link: campaign.prize_url };
  const text = render(campaign.email_body, vars);
  const html = `<div style="font-family:system-ui,sans-serif;font-size:16px;line-height:1.5;white-space:pre-wrap">${escapeHtml(text).replace(
    escapeHtml(campaign.prize_url),
    `<a href="${escapeHtml(campaign.prize_url)}">${escapeHtml(campaign.prize_url)}</a>`,
  )}</div>`;
  let error: string | null = null;
  let id: string | null = null;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${s.resend_api_key}`, "Content-Type": "application/json", "Idempotency-Key": `prize-${capture.id}-${capture.email_attempts}` },
      body: JSON.stringify({ from: s.email_from, to: [capture.email], subject: render(campaign.email_subject, vars), text, html }),
      signal: AbortSignal.timeout(15000),
    });
    const body = await res.json().catch(() => ({}));
    if (res.ok && body.id) id = body.id;
    else error = `${res.status}: ${body.message ?? body.name ?? "send failed"}`;
  } catch (err) {
    error = `network: ${(err as Error).message}`;
  }
  const attempts = capture.email_attempts + 1;
  await db()
    .from("captures")
    .update(id ? { email_status: "sent", email_id: id, email_error: null, email_attempts: attempts } : { email_status: attempts >= MAX_ATTEMPTS ? "failed" : "pending", email_error: error?.slice(0, 500), email_attempts: attempts })
    .eq("id", capture.id);
}

export async function sendDestinationWebhook(capture: Capture, campaign: Campaign, settings: Partial<Record<SettingKey, string>>): Promise<void> {
  if (!campaign.webhook_url) return;
  const s = settings.webhook_signing_secret ? settings : await ensureGeneratedSecrets();
  const { data: lead } = capture.lead_id
    ? await db().from("leads").select("commenter_username").eq("id", capture.lead_id).maybeSingle()
    : { data: null };
  const body = JSON.stringify({
    event: "lead.captured",
    campaign: { id: campaign.id, slug: campaign.slug, name: campaign.name },
    lead: {
      name: capture.name,
      email: capture.email,
      whatsapp: capture.whatsapp,
      instagram_username: lead?.commenter_username ?? null,
      consent_text: capture.consent_text,
      consent_at: capture.consent_at,
      utm: capture.utm,
    },
    captured_at: capture.created_at,
  });
  let error: string | null = null;
  try {
    const res = await fetch(campaign.webhook_url, {
      method: "POST",
      headers: { "Content-Type": "application/json", "X-Comment-To-DM-Signature": `sha256=${hmacHex(s.webhook_signing_secret!, body)}` },
      body,
      signal: AbortSignal.timeout(15000),
    });
    if (!res.ok) error = `HTTP ${res.status}`;
  } catch (err) {
    error = `network: ${(err as Error).message}`;
  }
  const attempts = capture.webhook_attempts + 1;
  await db()
    .from("captures")
    .update(error ? { webhook_status: attempts >= MAX_ATTEMPTS ? "failed" : "pending", webhook_error: error, webhook_attempts: attempts } : { webhook_status: "sent", webhook_error: null, webhook_attempts: attempts })
    .eq("id", capture.id);
}

const IP_LIMIT = 5;
const IP_WINDOW_MS = 10 * 60 * 1000;

const CAMPAIGN_HOURLY_CAP = 300;

export async function campaignOverLimit(campaignId: string): Promise<boolean> {
  const since = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await db().from("captures").select("id", { count: "exact", head: true }).eq("campaign_id", campaignId).gte("created_at", since);
  return (count ?? 0) >= CAMPAIGN_HOURLY_CAP;
}

export async function ipOverLimit(ipHash: string): Promise<boolean> {
  const since = new Date(Date.now() - IP_WINDOW_MS).toISOString();
  const { count } = await db().from("captures").select("id", { count: "exact", head: true }).eq("ip_hash", ipHash).gte("created_at", since);
  return (count ?? 0) >= IP_LIMIT;
}

export async function createCapture(campaign: Campaign, input: CaptureInput, consentText: string, ipHash: string | null): Promise<void> {
  const { data: existing } = await db().from("captures").select("*").eq("campaign_id", campaign.id).eq("email", input.email).maybeSingle<Capture>();
  const s = await getSettings();
  if (existing) {
    if (existing.email_status !== "sent") await sendPrizeEmail(existing, campaign, s);
    return;
  }
  const leadId = input.leadId
    ? ((await db().from("leads").select("id").eq("id", input.leadId).eq("campaign_id", campaign.id).maybeSingle()).data?.id ?? null)
    : null;
  const { data: capture, error } = await db()
    .from("captures")
    .insert({
      campaign_id: campaign.id,
      lead_id: leadId,
      name: input.name,
      email: input.email,
      whatsapp: input.whatsapp,
      consent_text: consentText,
      utm: input.utm,
      ip_hash: ipHash,
      webhook_status: campaign.webhook_url ? "pending" : "none",
    })
    .select("*")
    .single<Capture>();
  if (error) {
    if (error.code === "23505") return;
    throw new Error(`capture insert: ${error.message}`);
  }
  await Promise.all([sendPrizeEmail(capture, campaign, s), sendDestinationWebhook(capture, campaign, s)]);
}

export async function retryPendingCaptures(limit = 20): Promise<{ emails: number; webhooks: number }> {
  const s = await getSettings();
  const { data: rows } = await db()
    .from("captures")
    .select("*, campaigns(*)")
    .or("email_status.eq.pending,webhook_status.eq.pending")
    .order("created_at", { ascending: true })
    .limit(limit);
  let emails = 0;
  let webhooks = 0;
  for (const row of rows ?? []) {
    const { campaigns: campaign, ...capture } = row as Capture & { campaigns: Campaign };
    if (capture.email_status === "pending") {
      await sendPrizeEmail(capture as Capture, campaign, s);
      emails++;
    }
    if (capture.webhook_status === "pending") {
      await sendDestinationWebhook(capture as Capture, campaign, s);
      webhooks++;
    }
  }
  return { emails, webhooks };
}

function escapeHtml(s: string): string {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}
