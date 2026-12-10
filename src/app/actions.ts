"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { checkPassword, endSession, requireLogin, startSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { setSettings } from "@/lib/settings";
import { getMe, subscribeApp } from "@/lib/instagram";
import { runMaintenance } from "@/lib/maintenance";

export async function loginAction(formData: FormData) {
  if (!checkPassword(String(formData.get("password") ?? ""))) {
    await new Promise((r) => setTimeout(r, 1500));
    redirect("/login?error=1");
  }
  await startSession();
  redirect("/");
}

export async function logoutAction() {
  await endSession();
  redirect("/login");
}

export async function saveSetupAction(formData: FormData) {
  await requireLogin();
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  const values: Record<string, string> = {};
  for (const k of ["meta_app_secret", "ig_access_token", "resend_api_key"]) if (get(k)) values[k] = get(k);
  for (const k of ["email_from", "owned_handles", "locale"]) values[k] = get(k);

  let message = "saved";
  if (values.ig_access_token) {
    const me = await getMe(values.ig_access_token);
    if (!me.ok) {
      redirect(`/setup?error=${encodeURIComponent(`Instagram token: ${me.error}`)}`);
    }
    values.ig_user_id = me.data.user_id;
    values.ig_username = me.data.username;
    values.ig_token_refreshed_at = new Date().toISOString();
    const sub = await subscribeApp(values.ig_access_token, me.data.user_id);
    if (sub.ok) values.ig_subscribed_at = new Date().toISOString();
    else message = `subscribe failed: ${sub.error}`;
  }
  await setSettings(values);
  revalidatePath("/setup");
  redirect(`/setup?${message === "saved" ? "saved=1" : `error=${encodeURIComponent(message)}`}`);
}

function campaignFields(formData: FormData) {
  const get = (k: string) => String(formData.get(k) ?? "").trim();
  return {
    name: get("name"),
    slug: get("slug").toLowerCase(),
    keyword: get("keyword"),
    match_mode: get("match_mode"),
    dm_text: get("dm_text"),
    reply_ok: get("reply_ok"),
    reply_fail: get("reply_fail"),
    prize_url: get("prize_url"),
    email_subject: get("email_subject"),
    email_body: get("email_body"),
    vault_title: get("vault_title"),
    vault_description: get("vault_description"),
    brand_color: get("brand_color") || "#111827",
    webhook_url: get("webhook_url") || null,
    ask_whatsapp: formData.get("ask_whatsapp") === "on",
    status: get("status") || "active",
  };
}

function dbErrorMessage(e: { code?: string; message: string }): string {
  if (e.code === "23505") return "slug_taken";
  if (e.code === "23514") return `invalid field: ${e.message}`;
  return e.message;
}

export async function createCampaignAction(formData: FormData) {
  await requireLogin();
  const fields = campaignFields(formData);
  if (!fields.dm_text.includes("{link}")) redirect(`/campaigns/new?error=${encodeURIComponent("DM text must contain {link}")}`);
  const { data, error } = await db().from("campaigns").insert(fields).select("id").single();
  if (error) redirect(`/campaigns/new?error=${encodeURIComponent(dbErrorMessage(error))}`);
  redirect(`/campaigns/${data.id}`);
}

export async function updateCampaignAction(id: string, formData: FormData) {
  await requireLogin();
  const fields = campaignFields(formData);
  if (!fields.dm_text.includes("{link}")) redirect(`/campaigns/${id}?error=${encodeURIComponent("DM text must contain {link}")}`);
  const { error } = await db().from("campaigns").update(fields).eq("id", id);
  if (error) redirect(`/campaigns/${id}?error=${encodeURIComponent(dbErrorMessage(error))}`);
  revalidatePath(`/campaigns/${id}`);
  redirect(`/campaigns/${id}?saved=1`);
}

export async function deleteCampaignAction(id: string) {
  await requireLogin();
  await db().from("campaigns").delete().eq("id", id);
  redirect("/");
}

export async function savePostsAction(id: string, formData: FormData) {
  await requireLogin();
  const picked = formData.getAll("media").map(String);
  const meta = new Map<string, { permalink: string; caption: string; thumbnail_url: string }>();
  for (const m of picked) {
    const raw = formData.get(`meta_${m}`);
    if (raw) meta.set(m, JSON.parse(String(raw)));
  }
  const { data: taken } = await db().from("campaign_posts").select("media_id,campaign_id").in("media_id", picked.length ? picked : ["-"]);
  const conflict = (taken ?? []).find((t) => t.campaign_id !== id);
  if (conflict) redirect(`/campaigns/${id}?error=${encodeURIComponent("A post can belong to only one campaign")}`);
  if (picked.length) {
    const { error } = await db()
      .from("campaign_posts")
      .upsert(picked.map((media_id) => ({ media_id, campaign_id: id, ...(meta.get(media_id) ?? {}) })));
    if (error) redirect(`/campaigns/${id}?error=${encodeURIComponent(error.message)}`);
  }
  let unselected = db().from("campaign_posts").delete().eq("campaign_id", id);
  if (picked.length) unselected = unselected.not("media_id", "in", `(${picked.map((m) => `"${m}"`).join(",")})`);
  await unselected;
  revalidatePath(`/campaigns/${id}`);
  redirect(`/campaigns/${id}?saved=1`);
}

export async function runQueueAction() {
  await requireLogin();
  const h = await headers();
  const proto = h.get("x-forwarded-proto") ?? "https";
  const result = await runMaintenance(`${proto}://${h.get("host")}`);
  redirect(`/?queue=${encodeURIComponent(JSON.stringify(result))}`);
}
