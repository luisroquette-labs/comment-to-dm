import "server-only";
import { db, type Campaign, type Lead } from "./db";
import { getSettings, ownedHandles } from "./settings";
import { matchesTrigger } from "./trigger";
import { render } from "./crypto";
import { replyToComment, sendPrivateReply } from "./instagram";

export const PRIVATE_REPLY_WINDOW_MS = 7 * 24 * 60 * 60 * 1000;
const RESERVATION_MS = 2 * 60 * 1000;
const MAX_ATTEMPTS = 30;

export type CommentEvent = {
  igUserId: string;
  commentId: string;
  mediaId: string;
  text: string;
  fromId: string;
  fromUsername?: string;
};

export function vaultLink(baseUrl: string, campaign: Pick<Campaign, "slug">, leadId: string): string {
  return `${baseUrl}/c/${campaign.slug}?l=${leadId}`;
}

export async function handleComment(ev: CommentEvent, baseUrl: string): Promise<string> {
  const s = await getSettings();
  if (!s.ig_user_id || ev.igUserId !== s.ig_user_id) return "ignored:other_account";
  if (ev.fromId === s.ig_user_id) return "ignored:own_comment";
  if (ev.fromUsername && ownedHandles(s).includes(ev.fromUsername.toLowerCase())) return "ignored:owned_handle";

  const { data: post } = await db().from("campaign_posts").select("campaign_id").eq("media_id", ev.mediaId).maybeSingle();
  if (!post) return "ignored:not_a_campaign_post";
  const { data: campaign } = await db().from("campaigns").select("*").eq("id", post.campaign_id).eq("status", "active").maybeSingle<Campaign>();
  if (!campaign) return "ignored:campaign_paused";
  if (!matchesTrigger(ev.text, campaign.keyword, campaign.match_mode)) return "ignored:no_trigger";

  const { data: inserted, error } = await db()
    .from("leads")
    .upsert(
      {
        campaign_id: campaign.id,
        commenter_id: ev.fromId,
        commenter_username: ev.fromUsername ?? null,
        comment_id: ev.commentId,
        comment_text: ev.text.slice(0, 500),
        media_id: ev.mediaId,
      },
      { onConflict: "campaign_id,commenter_id", ignoreDuplicates: true },
    )
    .select("*");
  if (error) throw new Error(`lead insert: ${error.message}`);
  const lead = inserted?.[0] as Lead | undefined;
  if (!lead) return "ignored:already_a_lead";

  return deliver(lead, campaign, baseUrl);
}

async function reserve(leadId: string): Promise<Lead | null> {
  const cutoff = new Date(Date.now() - RESERVATION_MS).toISOString();
  const { data } = await db()
    .from("leads")
    .update({ reserved_at: new Date().toISOString() })
    .eq("id", leadId)
    .eq("status", "commented")
    .or(`reserved_at.is.null,reserved_at.lt.${cutoff}`)
    .select("*");
  return (data?.[0] as Lead | undefined) ?? null;
}

export async function deliver(leadIn: Lead, campaign: Campaign, baseUrl: string): Promise<string> {
  const s = await getSettings();
  const token = s.ig_access_token;
  if (!token || !s.ig_user_id) return "skipped:not_configured";

  const lead = await reserve(leadIn.id);
  if (!lead) return "skipped:reserved_or_done";

  const text = render(campaign.dm_text, { link: vaultLink(baseUrl, campaign, lead.id), username: lead.commenter_username ?? "" });
  const res = await sendPrivateReply(token, s.ig_user_id, lead.comment_id, text);

  if (res.ok && res.data.message_id) {
    await db()
      .from("leads")
      .update({ status: "delivered", delivered_message_id: res.data.message_id, delivered_at: new Date().toISOString(), reserved_at: null, last_error: null, attempts: lead.attempts + 1 })
      .eq("id", lead.id);
    if (!lead.public_reply_done) {
      const r = await replyToComment(token, lead.comment_id, campaign.reply_ok);
      if (r.ok) await db().from("leads").update({ public_reply_done: true }).eq("id", lead.id);
    }
    return "delivered";
  }

  const error = res.ok ? "no message_id returned" : res.error;
  const attempts = lead.attempts + 1;
  const expired = Date.now() - new Date(lead.created_at).getTime() > PRIVATE_REPLY_WINDOW_MS;
  await db()
    .from("leads")
    .update({
      status: expired || attempts >= MAX_ATTEMPTS ? "failed" : "commented",
      reserved_at: null,
      attempts,
      last_error: `private_reply: ${error}`.slice(0, 500),
    })
    .eq("id", lead.id);
  if (!lead.public_reply_done) {
    const r = await replyToComment(token, lead.comment_id, campaign.reply_fail);
    if (r.ok) await db().from("leads").update({ public_reply_done: true }).eq("id", lead.id);
  }
  return `failed: ${error}`;
}

export async function retryPendingLeads(baseUrl: string, limit = 10): Promise<{ retried: number; expired: number }> {
  const windowStart = new Date(Date.now() - PRIVATE_REPLY_WINDOW_MS).toISOString();
  const { data: expiredRows } = await db()
    .from("leads")
    .update({ status: "failed", last_error: "private_reply_window_expired" })
    .eq("status", "commented")
    .lt("created_at", windowStart)
    .select("id");

  const cooldown = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { data: rows } = await db()
    .from("leads")
    .select("*, campaigns(*)")
    .eq("status", "commented")
    .gte("created_at", windowStart)
    .lt("updated_at", cooldown)
    .order("updated_at", { ascending: true })
    .limit(limit);

  let retried = 0;
  for (const row of rows ?? []) {
    const { campaigns: campaign, ...lead } = row as Lead & { campaigns: Campaign };
    if (campaign?.status !== "active") continue;
    await deliver(lead as Lead, campaign, baseUrl);
    retried++;
  }
  return { retried, expired: expiredRows?.length ?? 0 };
}
